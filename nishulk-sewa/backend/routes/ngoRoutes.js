
import express from "express";

import protect from "../middleware/authMiddleware.js";
import ngoAdminOnly from "../middleware/ngoAdminMiddleware.js";

import {
  createNgoVolunteer,
  getMyNgoVolunteers,
  updateNgoVolunteerStatus,
  removeNgoVolunteer,
} from "../controllers/ngoController.js";

const router = express.Router();

// NGO VOLUNTEER MANAGEMENT

// Create a volunteer
router.post(
  "/volunteers",
  protect,
  ngoAdminOnly,
  createNgoVolunteer
);

// Get volunteers belonging to the logged-in NGO
router.get(
  "/volunteers",
  protect,
  ngoAdminOnly,
  getMyNgoVolunteers
);

// Block or unblock a volunteer
router.patch(
  "/volunteers/:id/status",
  protect,
  ngoAdminOnly,
  updateNgoVolunteerStatus
);

// Remove a volunteer
router.delete(
  "/volunteers/:id",
  protect,
  ngoAdminOnly,
  removeNgoVolunteer
);

export default router;
