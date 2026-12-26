import nodemailer from "nodemailer";

// Settings are read when an email is sent (not when this file loads),
// because dotenv runs after the imports in server.js.
export const isEmailConfigured = () =>
  Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);

// Google shows App Passwords with spaces, so accept them either way
const usesGmail = () =>
  (process.env.EMAIL_HOST || "smtp.gmail.com") === "smtp.gmail.com";

const emailPassword = () =>
  usesGmail()
    ? process.env.EMAIL_PASS.replace(/\s/g, "")
    : process.env.EMAIL_PASS;

const createTransport = () => {
  const port = Number(process.env.EMAIL_PORT) || 465;

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    auth: {
      user: process.env.EMAIL_USER,
      pass: emailPassword(),
    },
  });
};

let status = "unknown"; // "ready", "rejected" (wrong password) or "unreachable"

// Some hosts block email. Check again before saying a code was sent.
export const canSendEmail = async () => {
  if (!isEmailConfigured() || status === "rejected") return false;
  if (status !== "ready") await checkEmailSetup();
  return status === "ready";
};

// Runs when the server starts, so a wrong setting shows up in the terminal
// straight away and not only when someone needs a code.
export const checkEmailSetup = async () => {
  if (!isEmailConfigured()) {
    console.log("Email NOT ready: add EMAIL_USER and EMAIL_PASS to backend/.env");
    return;
  }

  try {
    await createTransport().verify();
    status = "ready";
    console.log("Email ready: password reset codes can be sent");
  } catch (error) {
    status = error.code === "EAUTH" ? "rejected" : "unreachable";
    console.error("Email NOT ready:", error.message);

    if (status === "rejected" && usesGmail()) {
      console.error(
        "EMAIL_PASS must be a 16-letter App Password for the EMAIL_USER account, " +
          "not the normal Gmail password. Create one at " +
          "https://myaccount.google.com/apppasswords then restart the server."
      );
    }
  }
};

const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]
  );

export const sendPasswordResetOtp = async ({ to, name, otp, minutes }) => {
  const from =
    process.env.EMAIL_FROM || `"Nishulk Sewa" <${process.env.EMAIL_USER}>`;

  await createTransport().sendMail({
    from,
    to,
    subject: "Your Nishulk Sewa password reset code",
    text: [
      `Namaste ${name},`,
      "",
      `Your password reset code is ${otp}`,
      "",
      `It works for ${minutes} minutes. Please do not share it with anyone.`,
      "If you did not ask for this, you can ignore this email. Your password has not changed.",
      "",
      "Nishulk Sewa",
    ].join("\n"),
    html: `
      <div style="background:#eef5f4;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#17302f">
        <div style="max-width:460px;margin:0 auto;background:#ffffff;border:1px solid #d5e2e0;border-radius:8px;padding:32px">
          <p style="margin:0 0 20px;font-size:20px;font-weight:bold;color:#0f5c63">Nishulk Sewa</p>
          <p style="margin:0 0 12px;font-size:16px">Namaste ${escapeHtml(name)},</p>
          <p style="margin:0 0 20px;font-size:16px;line-height:1.5">Use this code to reset your password:</p>
          <p style="margin:0 0 20px;padding:16px;background:#eef5f4;border-radius:6px;text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px">${otp}</p>
          <p style="margin:0 0 12px;font-size:14px;line-height:1.5">It works for ${minutes} minutes. Please do not share it with anyone.</p>
          <p style="margin:0;font-size:14px;line-height:1.5;color:#546866">If you did not ask for this, you can ignore this email. Your password has not changed.</p>
        </div>
      </div>`,
  });
};
