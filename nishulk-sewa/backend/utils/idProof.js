import {
  deletePrivateFile,
  isAllowedFile,
  savePrivateFile,
  sendPrivateFile,
} from "./privateFiles.js";

const FOLDER = "id-proofs";

export const ID_TYPES = [
  "Aadhaar Card",
  "Voter ID",
  "Driving Licence",
  "PAN Card",
  "Passport",
];

// Returns a message for the person, or null when everything is fine
export const checkIdProof = (idType, file) => {
  if (!ID_TYPES.includes(idType)) return "Please choose the type of ID proof";
  if (!file) return "Please upload your ID proof";
  if (!isAllowedFile(file)) return "ID proof must be a JPG, PNG or PDF file";
  return null;
};

export const saveIdProof = (file) => savePrivateFile(FOLDER, file);

export const deleteIdProof = (name) => deletePrivateFile(FOLDER, name);

export const sendIdProof = (res, name) => sendPrivateFile(res, FOLDER, name);
