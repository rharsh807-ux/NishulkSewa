import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import readline from "readline";
import User from "./models/User.js";

dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) =>
  new Promise((resolve) => rl.question(question, resolve));

const resetAdminPassword = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    // Enter your existing Central Admin email or phone
    const identifier = await ask("Enter admin email or phone: ");

    const newPassword = await ask("Enter new password: ");

    if (newPassword.length < 6) {
      throw new Error("Password must contain at least 6 characters");
    }

    const admin = await User.findOne({
      $or: [
        { email: identifier.trim().toLowerCase() },
        { phone: identifier.trim() },
      ],
      role: "admin",
    });

    if (!admin) {
      console.log("Central Admin account not found.");
      return;
    }

    admin.password = await bcrypt.hash(newPassword, 10);

    await admin.save();

    console.log("Central Admin password updated successfully!");
    console.log("Admin email:", admin.email);
    console.log("Admin name:", admin.name);

  } catch (error) {
    console.error("Password reset failed:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect();
  }
};

resetAdminPassword();