// Clears all test data and keeps ONE admin account.
// Run from the backend folder:  node clearDummyData.js
//
// Nothing is deleted until you type DELETE. A backup is saved first in
// backend/private/backups (never uploaded to Git).

import fs from "fs/promises";
import path from "path";
import readline from "readline/promises";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";

import User from "./models/User.js";
import Case from "./models/Case.js";
import Claim from "./models/Claim.js";
import FamilyVerification from "./models/FamilyVerification.js";
import Shelter from "./models/Shelter.js";

const BACKEND = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(BACKEND, ".env"), quiet: true });

const FILE_FOLDERS = [
  "uploads",
  "private/id-proofs",
  "private/claim-proofs",
  "private/verification-evidence",
];

const listFiles = async (folder) => {
  try {
    const entries = await fs.readdir(path.join(BACKEND, folder), { withFileTypes: true });
    return entries.filter((e) => e.isFile() && !e.name.startsWith(".")).map((e) => e.name);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const chooseAdmin = async () => {
  const admins = await User.find({ role: "admin" }).select("name email phone isBlocked");

  if (admins.length === 0) {
    throw new Error("No admin account found, so nothing was deleted.");
  }

  if (admins.length === 1) return admins[0];

  console.log("\nThere is more than one admin account:");
  admins.forEach((a, i) => console.log(`  ${i + 1}. ${a.name}, ${a.email}, ${a.phone}`));

  const answer = (await rl.question("Number of the one to KEEP: ")).trim();
  const admin = /^\d+$/.test(answer) ? admins[Number(answer) - 1] : null;
  if (!admin) throw new Error("That is not one of the numbers, so nothing was deleted.");
  return admin;
};

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log(`\nDatabase: ${mongoose.connection.name}`);

  const admin = await chooseAdmin();

  const targets = [
    ["Users", User, { _id: { $ne: admin._id } }],
    ["Cases", Case, {}],
    ["Claims", Claim, {}],
    ["Family verifications", FamilyVerification, {}],
    ["Shelters", Shelter, {}],
  ];

  console.log("\nWILL BE KEPT");
  console.log(`  Admin: ${admin.name}, ${admin.email}, ${admin.phone}`);
  if (admin.isBlocked) console.log("  Warning: this admin account is blocked and cannot log in.");

  console.log("\nWILL BE DELETED");
  for (const [label, Model, filter] of targets) {
    console.log(`  ${label}: ${await Model.countDocuments(filter)}`);
  }

  const files = [];
  for (const folder of FILE_FOLDERS) {
    for (const name of await listFiles(folder)) files.push({ folder, name });
  }
  console.log(`  Uploaded photos and documents: ${files.length}`);

  const answer = await rl.question("\nType DELETE to continue, or press Enter to cancel: ");
  if (answer.trim() !== "DELETE") {
    console.log("Cancelled. Nothing was deleted.");
    return;
  }

  // BACKUP FIRST: if this fails, nothing has been deleted yet
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backup = path.join(BACKEND, "private", "backups", stamp);
  await fs.mkdir(backup, { recursive: true, mode: 0o700 });

  for (const [, Model] of targets) {
    // Read directly, so hidden fields are included too
    const docs = await Model.collection.find({}).toArray();
    await fs.writeFile(
      path.join(backup, `${Model.collection.name}.json`),
      mongoose.mongo.BSON.EJSON.stringify(docs, null, 2),
      { mode: 0o600 }
    );
  }
  console.log(`\nBackup saved in ${path.relative(process.cwd(), backup) || backup}`);

  for (const [label, Model, filter] of targets) {
    const { deletedCount } = await Model.deleteMany(filter);
    console.log(`  ${label} deleted: ${deletedCount}`);
  }

  for (const { folder, name } of files) {
    const destination = path.join(backup, "files", folder);
    await fs.mkdir(destination, { recursive: true });
    await fs.rename(path.join(BACKEND, folder, name), path.join(destination, name));
  }
  console.log(`  Files moved into the backup: ${files.length}`);

  const kept = await User.findById(admin._id);
  console.log(
    kept
      ? `\nDone. Log in with ${kept.email || kept.phone} and the same password as before.`
      : "\nSomething is wrong: the admin account is missing. Use the backup to restore it."
  );
};

run()
  .catch((error) => {
    console.error("\nStopped:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await mongoose.disconnect();
  });
