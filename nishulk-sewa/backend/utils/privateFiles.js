import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

// Deliberately NOT inside /uploads, which anyone can open in a browser.
// These files are only sent by routes that check who is asking.
const BACKEND = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRIVATE = path.join(BACKEND, "private");

// Look at the file itself, because its name and type can be faked
const extensionOf = (buffer) => {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ".jpg";
  if (buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return ".png";
  if (buffer.subarray(0, 5).toString("latin1") === "%PDF-") return ".pdf";
  if (
    buffer.subarray(0, 4).toString("latin1") === "RIFF" &&
    buffer.subarray(8, 12).toString("latin1") === "WEBP"
  ) {
    return ".webp";
  }
  return null;
};

export const isAllowedFile = (file) => Boolean(extensionOf(file.buffer));

export const savePrivateFile = async (folder, file) => {
  const name = crypto.randomBytes(16).toString("hex") + extensionOf(file.buffer);
  await fs.mkdir(path.join(PRIVATE, folder), { recursive: true });
  await fs.writeFile(path.join(PRIVATE, folder, name), file.buffer, { mode: 0o600 });
  return name;
};

export const deletePrivateFile = async (folder, name) => {
  if (!name) return;
  try {
    await fs.unlink(path.join(PRIVATE, folder, path.basename(name)));
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Could not delete private file:", error.message);
    }
  }
};

export const sendPrivateFile = (res, folder, name) => {
  const missing = () => res.status(404).json({ message: "File not found" });

  if (!name || !/\.(jpe?g|png|webp|gif|pdf)$/i.test(name)) return missing();

  // Older claims saved their files as "uploads/..."
  const isOld = /^uploads[\\/]/.test(name);
  const file = isOld
    ? path.join(BACKEND, "uploads", path.basename(name.replace(/\\/g, "/")))
    : path.join(PRIVATE, folder, path.basename(name));

  res.set({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });

  return res.sendFile(file, { cacheControl: false }, (error) => {
    if (error && !res.headersSent) missing();
  });
};
