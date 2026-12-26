
import express from "express";

import idProofUpload, { evidenceUpload } from "../middleware/idProofUpload.js";

import {
  submitClaim,
  getClaimIdProof,
  getVerificationEvidence,
  getAllClaims,
  approveClaim,
  rejectClaim,
  getPendingClaims,
  getNgoPendingClaims,
  approveNgoClaim,
  rejectNgoClaim,
  getNgoVolunteerTasks,
  submitFamilyVerification,
  getNgoVerifications,
  approveNgoVerification,
  rejectNgoVerification,
  getMyFamilyVerifications,
} from "../controllers/claimController.js";

import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import ngoAdminOnly from "../middleware/ngoAdminMiddleware.js";
import ngoVolunteerOnly from "../middleware/ngoVolunteerMiddleware.js";


const router = express.Router();

// FAMILY SUBMITS CLAIM
router.post(
  "/",
  protect,
  idProofUpload,
  submitClaim
);

// CENTRAL ADMIN CLAIM MANAGEMENT
router.get(
  "/",
  protect,
  adminOnly,
  getAllClaims
);

// router.put(
//   "/approve/:id",
//   protect,
//   adminOnly,
//   approveClaim
// );

// router.put(
//   "/reject/:id",
//   protect,
//   adminOnly,
//   rejectClaim
// );

router.get(
  "/pending",
  protect,
  adminOnly,
  getPendingClaims
);


// NGO ADMIN CLAIM MANAGEMENT
router.get(
  "/ngo/pending",
  protect,
  ngoAdminOnly,
  getNgoPendingClaims
);

router.put(
  "/ngo/reject/:id",
  protect,
  ngoAdminOnly,
  rejectNgoClaim
);

// PRIVATE FILES
router.get(
  "/:id/id-proof",
  protect,
  adminOnly,
  getClaimIdProof
);

router.get(
  "/verifications/:id/evidence/:index",
  protect,
  getVerificationEvidence
);

// NGO VOLUNTEER TASKS
router.get(
  "/volunteer/tasks",
  protect,
  ngoVolunteerOnly,
  getNgoVolunteerTasks
);

router.get(
  "/ngo/verifications",
  protect,
  ngoAdminOnly,
  getNgoVerifications
);

// NGO VOLUNTEER SUBMITS FAMILY VERIFICATION
router.post(
  "/volunteer/submit/:id",
  protect,
  ngoVolunteerOnly,
  evidenceUpload,
  submitFamilyVerification
);

// NGO ADMIN APPROVES VERIFICATION
router.put(
  "/ngo/verification/approve/:id",
  protect,
  ngoAdminOnly,
  approveNgoVerification
);

// NGO ADMIN REJECTS VERIFICATION
router.put(
  "/ngo/verification/reject/:id",
  protect,
  ngoAdminOnly,
  rejectNgoVerification
);

// NGO VOLUNTEER: VIEW OWN SUBMITTED REPORTS
router.get(
  "/volunteer/my-verifications",
  protect,
  ngoVolunteerOnly,
  getMyFamilyVerifications
);


export default router;
