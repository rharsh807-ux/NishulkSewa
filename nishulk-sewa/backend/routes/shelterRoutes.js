
import express from "express";

import {
  getNearbyShelters,
  registerShelter,
  getMyShelters,
  getPendingShelters,
  getAllSheltersAdmin,
  verifyShelter,
} from "../controllers/shelterController.js";

import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import ngoAdminOnly from "../middleware/ngoAdminMiddleware.js";
import approvedVolunteerOnly from "../middleware/approvedVolunteerMiddleware.js";

const router = express.Router();

// NGO ADMIN: REGISTER SHELTER
router.post(
  "/register",
  protect,
  ngoAdminOnly,
  registerShelter
);

// NGO ADMIN: VIEW OWN SHELTERS
router.get(
  "/mine",
  protect,
  ngoAdminOnly,
  getMyShelters
);

router.get(
  "/admin/all",
  protect,
  adminOnly,
  getAllSheltersAdmin
);

// CENTRAL ADMIN: VIEW PENDING SHELTERS
router.get(
  "/admin/pending",
  protect,
  adminOnly,
  getPendingShelters
);

// CENTRAL ADMIN: VERIFY SHELTER
router.put(
  "/admin/verify/:id",
  protect,
  adminOnly,
  verifyShelter
);

// APPROVED VOLUNTEER: FIND NEARBY VERIFIED SHELTERS
router.get(
  "/nearby",
  protect,
  approvedVolunteerOnly,
  getNearbyShelters
);

export default router;
