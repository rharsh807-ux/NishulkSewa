import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import {
  canSendEmail,
  sendPasswordResetOtp,
} from "../utils/sendEmail.js";

const OTP_MINUTES = 10;
const MAX_ATTEMPTS = 5; // wrong guesses allowed per code
const RESEND_SECONDS = 60; // wait between two codes
const MAX_CODES_PER_HOUR = 5;

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const INVALID_CODE =
  "That code is incorrect or has expired. Check it, or request a new one.";

const hash = (value) =>
  crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(String(value))
    .digest("hex");

const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const CLEAR_RESET = {
  resetOtpHash: 1,
  resetOtpExpires: 1,
  resetOtpAttempts: 1,
  resetTokenHash: 1,
  resetTokenExpires: 1,
};

// Creates a code and emails it. Limits are part of the update query, so
// several requests at the same moment cannot get past them.
const issueOtp = async (email) => {
  const now = Date.now();
  const otp = String(crypto.randomInt(0, 1000000)).padStart(6, "0");

  const newCode = {
    resetOtpHash: hash(otp),
    resetOtpExpires: new Date(now + OTP_MINUTES * MINUTE),
    resetOtpAttempts: 0,
    resetOtpSentAt: new Date(now),
  };

  const cooldownOver = {
    $or: [
      { resetOtpSentAt: null },
      { resetOtpSentAt: { $lte: new Date(now - RESEND_SECONDS * 1000) } },
    ],
  };

  const hourAgo = new Date(now - HOUR);
  const unsetToken = { resetTokenHash: 1, resetTokenExpires: 1 };

  // First code in this hour
  let user = await User.findOneAndUpdate(
    {
      email,
      $and: [
        cooldownOver,
        {
          $or: [
            { resetOtpWindowStart: null },
            { resetOtpWindowStart: { $lte: hourAgo } },
          ],
        },
      ],
    },
    {
      $set: {
        ...newCode,
        resetOtpWindowStart: new Date(now),
        resetOtpCount: 1,
      },
      $unset: unsetToken,
    }
  );

  // Another code in the same hour
  if (!user) {
    user = await User.findOneAndUpdate(
      {
        email,
        ...cooldownOver,
        resetOtpWindowStart: { $gt: hourAgo },
        resetOtpCount: { $lt: MAX_CODES_PER_HOUR },
      },
      {
        $set: newCode,
        $inc: { resetOtpCount: 1 },
        $unset: unsetToken,
      }
    );
  }

  // No such account, or a limit was reached
  if (!user) return;

  try {
    await sendPasswordResetOtp({
      to: user.email,
      name: user.name,
      otp,
      minutes: OTP_MINUTES,
    });
  } catch (error) {
    // The code never arrived, so let the person ask again straight away
    await User.updateOne(
      { _id: user._id, resetOtpHash: newCode.resetOtpHash },
      {
        $unset: { ...CLEAR_RESET, resetOtpSentAt: 1 },
        $inc: { resetOtpCount: -1 }, // a failed send does not use up the hourly limit
      }
    );
    throw error;
  }
};

// =====================================
// STEP 1: EMAIL A CODE
// =====================================
export const forgotPassword = async (req, res) => {
  const email = normalizeEmail(req.body?.email);

  if (!isValidEmail(email)) {
    return res.status(400).json({
      message: "Please enter a valid email address",
    });
  }

  if (!(await canSendEmail())) {
    console.error("Password reset: email is not ready, see the message above");
    return res.status(503).json({
      message: "Password reset emails are not available right now.",
    });
  }

  // Same reply whether or not the account exists, sent before the email goes
  // out, so this form cannot be used to find out who is registered.
  res.status(200).json({
    message: `If ${email} is registered with us, a 6-digit code is on its way.`,
    resendAfter: RESEND_SECONDS,
  });

  issueOtp(email).catch((error) =>
    console.error("Password reset email failed:", error.message)
  );
};

// =====================================
// STEP 2: CHECK THE CODE
// =====================================
export const verifyResetOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";

    if (!isValidEmail(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: "Enter the 6-digit code from your email",
      });
    }

    const now = new Date();

    // Count the attempt before checking the code
    const user = await User.findOneAndUpdate(
      {
        email,
        resetOtpHash: { $type: "string" },
        resetOtpExpires: { $gt: now },
        resetOtpAttempts: { $lt: MAX_ATTEMPTS },
      },
      { $inc: { resetOtpAttempts: 1 } }
    );

    if (!user) {
      return res.status(400).json({ message: INVALID_CODE });
    }

    // The code is single use: it is swapped for a reset token
    const resetToken = crypto.randomBytes(32).toString("hex");

    const verified = await User.findOneAndUpdate(
      { _id: user._id, resetOtpHash: hash(otp) },
      {
        $set: {
          resetTokenHash: hash(resetToken),
          resetTokenExpires: new Date(now.getTime() + OTP_MINUTES * MINUTE),
        },
        $unset: {
          resetOtpHash: 1,
          resetOtpExpires: 1,
          resetOtpAttempts: 1,
        },
      }
    );

    if (!verified) {
      return res.status(400).json({ message: INVALID_CODE });
    }

    return res.status(200).json({
      message: "Code verified. Choose a new password.",
      resetToken,
    });
  } catch (error) {
    console.error("Verify OTP Error:", error);
    return res.status(500).json({
      message: "Could not check the code. Please try again.",
    });
  }
};

// =====================================
// STEP 3: SAVE THE NEW PASSWORD
// =====================================
export const resetPassword = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const { resetToken, password } = req.body || {};

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    if (!isValidEmail(email) || typeof resetToken !== "string") {
      return res.status(400).json({
        message: "This reset has expired. Please request a new code.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.findOneAndUpdate(
      {
        email,
        resetTokenHash: hash(resetToken),
        resetTokenExpires: { $gt: new Date() },
      },
      {
        $set: {
          password: hashedPassword,
          passwordChangedAt: new Date(),
        },
        $unset: CLEAR_RESET,
      }
    );

    if (!user) {
      return res.status(400).json({
        message: "This reset has expired. Please request a new code.",
      });
    }

    return res.status(200).json({
      message: "Your password has been changed. Please log in.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return res.status(500).json({
      message: "Could not change the password. Please try again.",
    });
  }
};
