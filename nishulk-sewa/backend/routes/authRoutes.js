import express from "express";

import {
  registerUser,
  loginUser,
} from "../controllers/authController.js";

import {
  forgotPassword,
  verifyResetOtp,
  resetPassword,
} from "../controllers/passwordResetController.js";

import { becomeVolunteer } from "../controllers/volunteerController.js";

import idProofUpload from "../middleware/idProofUpload.js";

const router = express.Router();


// REGISTER
router.post("/register", idProofUpload, registerUser);


// EXISTING USER ASKS TO BECOME A VOLUNTEER
router.post("/become-volunteer", idProofUpload, becomeVolunteer);


// LOGIN
router.post("/login", loginUser);


// FORGOT PASSWORD
router.post("/forgot-password", forgotPassword);

router.post("/verify-reset-otp", verifyResetOtp);

router.post("/reset-password", resetPassword);


export default router;