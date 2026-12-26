import multer from "multer";

const MAX_MB = 5;

// Kept in memory until the request is checked, so a stranger
// cannot fill the disk by sending files.
const memoryUpload = (maxFiles) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_MB * 1024 * 1024, files: maxFiles },
  });

const withMessages = (upload, name) => (req, res, next) =>
  upload(req, res, (error) => {
    if (!error) return next();

    return res.status(400).json({
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? `${name} must be smaller than ${MAX_MB}MB`
          : `Could not read the ${name}. Please choose it again.`,
    });
  });

const idProofUpload = withMessages(memoryUpload(1).single("idProof"), "ID proof");

export const evidenceUpload = withMessages(
  memoryUpload(5).array("evidence", 5),
  "Evidence"
);

export default idProofUpload;
