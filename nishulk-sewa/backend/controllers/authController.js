
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { checkIdProof, deleteIdProof, saveIdProof } from "../utils/idProof.js";

// =====================================
// GENERATE JWT TOKEN
// =====================================
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET,
    {
      expiresIn: "30d",
    }
  );
};

// =====================================
// REGISTER USER
// =====================================
export const registerUser = async (req, res) => {
  let idProofFile;

  try {
    const {
      name,
      phone,
      email,
      password,
      role,
      latitude,
      longitude,
      idType,
      organizationName,
    } = req.body || {};

    // CHECK REQUIRED FIELDS
    if (!name || !password || (!phone && !email)) {
      return res.status(400).json({
        message: "Name, password and either phone or email are required",
      });
    }

    // VALIDATE NAME
    if (!name.trim()) {
      return res.status(400).json({
        message: "Name cannot be empty",
      });
    }

    // VALIDATE PHONE
    const cleanPhone = String(phone).trim();

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Enter a valid 10-digit phone number",
      });
    }

    // VALIDATE EMAIL
    const normalizedEmail = String(email)
      .trim()
      .toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address",
      });
    }

    // VALIDATE PASSWORD
    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    // ALLOWED PUBLIC REGISTRATION ROLES
    const allowedRoles = [
      "public",
      "volunteer",
      "ngo",
    ];

    const selectedRole = role || "public";

    // PREVENT ADMIN SELF-REGISTRATION
    if (!allowedRoles.includes(selectedRole)) {
      return res.status(403).json({
        message: "Invalid registration role",
      });
    }

    // NGOS MUST SAY WHICH ORGANISATION THEY ARE
    const isNgo = selectedRole === "ngo";
    const cleanOrganization = isNgo
      ? String(organizationName || "").trim().slice(0, 150)
      : undefined;

    if (isNgo && !cleanOrganization) {
      return res.status(400).json({
        message: "Please enter the name of your NGO or shelter",
      });
    }

    // VOLUNTEERS MUST SEND ID PROOF
    const isVolunteer = selectedRole === "volunteer";

    if (isVolunteer) {
      const problem = checkIdProof(idType, req.file);

      if (problem) {
        return res.status(400).json({
          message: problem,
        });
      }
    }

    // CHECK EXISTING PHONE
    const existingPhone = await User.findOne({
      phone: cleanPhone,
    });

    if (existingPhone) {
      return res.status(409).json({
        message: "Phone number already registered",
      });
    }

    // CHECK EXISTING EMAIL
    const existingEmail = await User.findOne({
      email: normalizedEmail,
    });

    if (existingEmail) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    // HASH PASSWORD
    const hashedPassword = await bcrypt.hash(
      password,
      10
    );

    if (isVolunteer) {
      idProofFile = await saveIdProof(req.file);
    }

    // CREATE USER
    const user = await User.create({
      name: name.trim(),
      phone: cleanPhone,
      email: normalizedEmail,
      password: hashedPassword,
      role: selectedRole,
      organizationName: cleanOrganization,
      latitude,
      longitude,

      // VOLUNTEERS AND NGOS REQUIRE ADMIN APPROVAL
      isApproved: !isVolunteer && !isNgo,

      isBlocked: false,

      ...(isVolunteer && {
        volunteerStatus: "pending",
        volunteerAppliedAt: new Date(),
        idProofType: idType,
        idProofFile,
      }),
    });

    // The account now owns the file, so a later error must not remove it
    idProofFile = undefined;

    // REGISTRATION DOES NOT AUTOMATICALLY LOG IN
    return res.status(201).json({
      message:
        isVolunteer || isNgo
          ? "Registration successful! Please wait for admin approval before logging in."
          : "Registration successful! Please log in using your phone number and password.",

      user: {
        _id: user._id,
        name: user.name,
        organizationName: user.organizationName,
        phone: user.phone,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
      },
    });

  } catch (error) {
    await deleteIdProof(idProofFile);
    console.error("Registration Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Phone number or email already registered",
      });
    }

    return res.status(500).json({
      message: "Registration failed. Please try again.",
    });
  }
};

// =====================================
// LOGIN USER
// =====================================
export const loginUser = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        message: "Phone/email and password are required",
      });
    }

    // FIND USER USING PHONE OR EMAIL
    const cleanIdentifier = identifier.trim();

    const user = await User.findOne({
      $or: [
        { phone: cleanIdentifier },
        { email: cleanIdentifier.toLowerCase() },
      ],
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid phone/email or password",
      });
    }

    // CHECK PASSWORD
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid phone number or password",
      });
    }

    // CHECK BLOCKED ACCOUNT
    if (user.isBlocked) {
      return res.status(403).json({
        message:
          "Your account has been blocked. Please contact the administrator.",
      });
    }

    // CHECK REJECTED VOLUNTEER REQUEST
    if (
      user.role === "volunteer" &&
      !user.isApproved &&
      user.volunteerStatus === "rejected"
    ) {
      return res.status(403).json({
        message: `Your volunteer request was not approved. Reason: ${user.volunteerRejectReason} You can apply again from the Become a Volunteer page.`,
      });
    }

    // CHECK VOLUNTEER APPROVAL
    if (
      user.role === "volunteer" &&
      !user.isApproved
    ) {
      return res.status(403).json({
        message:
          "Your volunteer account is awaiting admin approval.",
      });
    }

    // CHECK NGO APPROVAL
    if (
      user.role === "ngo" &&
      !user.isApproved
    ) {
      return res.status(403).json({
        message:
          "Your NGO account is awaiting Central Admin approval.",
      });
    }

    // GENERATE TOKEN
    const token = generateToken(user._id);

    // LOGIN SUCCESSFUL
    return res.status(200).json({
      message: "Login successful",

      token,

      user: {
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        latitude: user.latitude,
        longitude: user.longitude,
        isApproved: user.isApproved,
        ngoId: user.ngoId,
        volunteerStatus: user.volunteerStatus,
      },
    });

  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      message: "Login failed. Please try again.",
    });
  }
};
