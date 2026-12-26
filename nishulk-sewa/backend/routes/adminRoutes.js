import express from "express";

import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import {
  getMapData,
} from "../controllers/adminController.js";

import {
  getDashboardStats,
  getAllUsers,
  getAllVolunteers,
  getAllCasesAdmin,
  blockVolunteer,
  unblockVolunteer,
  deleteUser,
  deleteCase,
  getAwaitingClaims,
  getVolunteerPerformance,
} from "../controllers/adminController.js";



import {
  assignShelter,
} from "../controllers/adminController.js";

import {
  createNgoAdmin,
  getPendingNgos,
  approveNgo,
} from "../controllers/ngoController.js";

import {
  approveVolunteer,
  rejectVolunteer,
  getIdProof,
} from "../controllers/volunteerController.js";

const router = express.Router();


// ===============================
// DASHBOARD
// ===============================
router.get(
  "/dashboard",
  protect,
  adminOnly,
  getDashboardStats
);

// ===============================
// NGO MANAGEMENT
// ===============================
router.post(
  "/ngos",
  protect,
  adminOnly,
  createNgoAdmin
);

router.get(
  "/ngos/pending",
  protect,
  adminOnly,
  getPendingNgos
);

router.put(
  "/ngos/approve/:id",
  protect,
  adminOnly,
  approveNgo
);

// ===============================
// USERS
// ===============================
router.get(
  "/users",
  protect,
  adminOnly,
  getAllUsers
);

router.delete(
  "/users/:id",
  protect,
  adminOnly,
  deleteUser
);


// ===============================
// VOLUNTEERS
// ===============================
router.get(
  "/volunteers",
  protect,
  adminOnly,
  getAllVolunteers
);

router.put(
  "/volunteers/approve/:id",
  protect,
  adminOnly,
  approveVolunteer
);

router.put(
  "/volunteers/reject/:id",
  protect,
  adminOnly,
  rejectVolunteer
);

router.get(
  "/volunteers/:id/id-proof",
  protect,
  adminOnly,
  getIdProof
);

router.put(
  "/volunteers/block/:id",
  protect,
  adminOnly,
  blockVolunteer
);

router.put(
  "/volunteers/unblock/:id",
  protect,
  adminOnly,
  unblockVolunteer
);


// ===============================
// CASES
// ===============================
router.get(
  "/cases",
  protect,
  adminOnly,
  getAllCasesAdmin
);

router.delete(
  "/cases/:id",
  protect,
  adminOnly,
  deleteCase
);

router.get(
  "/map",
  protect,
  adminOnly,
  getMapData
);


router.put(
  "/cases/assign-shelter/:id",
  protect,
  adminOnly,
  assignShelter
);

router.get(
  "/awaiting-claims",
  protect,
  adminOnly,
  getAwaitingClaims
);

router.get(
  "/volunteer-performance",
  protect,
  adminOnly,
  getVolunteerPerformance
);

export default router;