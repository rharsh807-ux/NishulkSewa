import express from "express";

import {
  reportCase,
  getAllCases,
  acceptCase,
  updateCaseStatus,
  getVolunteerCases,
  markReunited,
  getNearbyCases,
  markReached,
  assignShelter,
  updateMyLocation,
  getNgoShelterResidents,
} from "../controllers/caseController.js";

import adminOnly from "../middleware/adminMiddleware.js";
import protect from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import approvedVolunteerOnly from "../middleware/approvedVolunteerMiddleware.js";
import ngoAdminOnly from "../middleware/ngoAdminMiddleware.js";

const router = express.Router();

// REPORT CASE
router.post(
  "/report",
  protect,
  upload.single("elderlyPhoto"),
  reportCase
);

// UPDATE VOLUNTEER LOCATION
router.put(
  "/location",
  protect,
  approvedVolunteerOnly,
  updateMyLocation
);

// NGO ADMIN - VIEW ELDERLY RESIDENTS
router.get(
  "/ngo/residents",
  protect,
  ngoAdminOnly,
  getNgoShelterResidents
);

// GET ALL CASES
router.get(
  "/",
  getAllCases
);

// ACCEPT CASE
router.put(
  "/accept/:id",
  protect,
  approvedVolunteerOnly,
  acceptCase
);

// UPDATE CASE STATUS
router.put(
  "/status/:id",
  protect,
  approvedVolunteerOnly,
  updateCaseStatus
);

// VOLUNTEER CASES
router.get(
  "/volunteer",
  protect,
  approvedVolunteerOnly,
  getVolunteerCases
);

// MARK REACHED
router.put(
  "/reached/:id",
  protect,
  markReached
);

// REUNITE CASE
router.put(
  "/reunite/:id",
  protect,
  adminOnly,
  markReunited
);

// NEARBY UNCLAIMED CASES
router.get(
  "/unclaimed",
  protect,
  approvedVolunteerOnly,
  getNearbyCases
);

// ASSIGN SHELTER
router.put(
  "/:id/shelter",
  protect,
  approvedVolunteerOnly,
  assignShelter
);

export default router;