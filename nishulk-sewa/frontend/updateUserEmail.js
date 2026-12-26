
import mongoose from "mongoose";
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

const updateEmail = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected!");

    const phone = (await ask("Enter account phone number: ")).trim();
    const email = (await ask("Enter email address: "))
      .trim()
      .toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Invalid email address");
    }

    const user = await User.findOne({ phone });

    if (!user) {
      throw new Error("User not found");
    }

    const duplicate = await User.findOne({
      email,
      _id: { $ne: user._id },
    });

    if (duplicate) {
      throw new Error("This email is already used by another account");
    }

    user.email = email;
    await user.save();

    console.log("\nEmail updated successfully!");
    console.log("Name:", user.name);
    console.log("Role:", user.role);
    console.log("Email:", user.email);

  } catch (error) {
    console.error("\nError:", error.message);
  } finally {
    await mongoose.disconnect();
    rl.close();
  }
};

updateEmail();
