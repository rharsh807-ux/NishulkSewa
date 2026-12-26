import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "./models/User.js";
import readline from "readline";

dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) =>
  new Promise((resolve) => rl.question(question, resolve));

const resetPassword = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const phone = await ask("Enter volunteer phone number: ");
    const newPassword = await ask("Enter new password: ");

    const user = await User.findOne({
      phone: phone.trim(),
      role: "volunteer",
    });

    if (!user) {
      console.log("Volunteer account not found.");
      return;
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    console.log("Volunteer password reset successfully!");
  } catch (error) {
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
    rl.close();
  }
};

resetPassword();