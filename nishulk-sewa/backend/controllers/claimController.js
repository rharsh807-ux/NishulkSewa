import Claim from "../models/Claim.js";
import Case from "../models/Case.js";
import { io } from "../server.js";
import Shelter from "../models/Shelter.js";
import User from "../models/User.js";
import FamilyVerification from "../models/FamilyVerification.js";
import {
  deletePrivateFile,
  isAllowedFile,
  savePrivateFile,
  sendPrivateFile,
} from "../utils/privateFiles.js";

const CLAIM_PROOFS = "claim-proofs";
const EVIDENCE = "verification-evidence";


// ==========================
// SUBMIT CLAIM
// ==========================

export const submitClaim = async (req, res) => {
  let idProof = "";

  try {
    const {
      caseId,
      claimantName,
      phone,
      relation,
      address,
      reason,
    } = req.body;

    // REQUIRED FIELD VALIDATION
    if (
      !caseId ||
      !claimantName ||
      !phone ||
      !relation ||
      !address ||
      !reason
    ) {
      return res.status(400).json({
        message: "Please provide all required claim details",
      });
    }

    // CHECK CASE EXISTS
    const caseData = await Case.findById(caseId);

    if (!caseData) {
      return res.status(404).json({
        message: "Elderly person case not found",
      });
    }

    // ONLY UNCLAIMED CASES CAN RECEIVE CLAIMS
    if (
      !["unclaimed", "sheltered"].includes(caseData.status)
    ) {
      return res.status(400).json({
        message: `This case is not available for claiming. Current status: ${caseData.status}`,
      });
    }

    // CHECK WHETHER THIS USER ALREADY HAS A PENDING CLAIM
    const existingClaim = await Claim.findOne({
      caseId,
      submittedBy: req.user._id,
      status: "pending",
    });

    if (existingClaim) {
      return res.status(409).json({
        message: "You have already submitted a pending claim for this person.",
        existingClaimId: existingClaim._id,
      });
    }

    // SAVE ID PROOF WHERE ONLY THE ADMIN CAN OPEN IT
    if (req.file) {
      if (!isAllowedFile(req.file)) {
        return res.status(400).json({
          message: "ID proof must be a JPG, PNG or PDF file",
        });
      }

      idProof = await savePrivateFile(CLAIM_PROOFS, req.file);
    }

    // CREATE CLAIM
    const claim = await Claim.create({
      caseId,
      submittedBy: req.user._id,
      claimantName,
      phone,
      relation,
      address,
      reason,
      idProof,
    });
    idProof = ""; // the claim owns the file now

    // REAL-TIME NOTIFICATION
    // Everyone on the site receives this, so it must not hold family details
    io.emit("newClaim", { _id: claim._id });

    return res.status(201).json({
      message: "Claim submitted successfully",
      claim,
    });

  } catch (error) {
    await deletePrivateFile(CLAIM_PROOFS, idProof);
    console.error("Submit Claim Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid case ID",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};


// ==========================
// OPEN A CLAIM'S ID PROOF (ADMIN)
// ==========================

export const getClaimIdProof = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id).select("idProof");
    return sendPrivateFile(res, CLAIM_PROOFS, claim?.idProof);
  } catch {
    return res.status(404).json({ message: "File not found" });
  }
};

// ==========================
// OPEN VERIFICATION EVIDENCE
// ==========================

export const getVerificationEvidence = async (req, res) => {
  try {
    const report = await FamilyVerification.findById(req.params.id).select(
      "ngoId submittedBy evidenceFiles"
    );

    const { _id, role } = req.user;

    // The admin, the NGO in charge, or the volunteer who sent it
    const allowed =
      report &&
      (role === "admin" ||
        (role === "ngo" && _id.equals(report.ngoId)) ||
        (role === "ngo_volunteer" && _id.equals(report.submittedBy)));

    if (!allowed) {
      return res.status(404).json({ message: "File not found" });
    }

    return sendPrivateFile(
      res,
      EVIDENCE,
      report.evidenceFiles[Number(req.params.index)]
    );
  } catch {
    return res.status(404).json({ message: "File not found" });
  }
};


// ==========================
// GET ALL CLAIMS
// ==========================

export const getAllClaims = async (req, res) => {
  try {
    const claims = await Claim.find()
      .populate("caseId")
      .sort({ createdAt: -1 });

    const claimIds = claims.map((claim) => claim._id);

    const verificationReports = await FamilyVerification.find({
      claimId: { $in: claimIds },
    })
      .populate("submittedBy", "name phone email")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 })
      .lean();

    const reportsByClaim = new Map();

    verificationReports.forEach((report) => {
      const key = report.claimId.toString();

      if (!reportsByClaim.has(key)) {
        reportsByClaim.set(key, []);
      }

      reportsByClaim.get(key).push(report);
    });

    const result = claims.map((claim) => ({
      ...claim.toObject(),
      verificationReports:
        reportsByClaim.get(claim._id.toString()) || [],
    }));

    return res.status(200).json(result);
  } catch (error) {
    console.error("Get All Claims Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};



// ==========================
// APPROVE CLAIM
// ==========================

export const approveClaim = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return res.status(404).json({
        message: "Claim not found",
      });
    }

    if (claim.status !== "pending") {
      return res.status(400).json({
        message: "This claim has already been processed",
      });
    }

    const caseData = await Case.findById(claim.caseId);

    if (!caseData) {
      return res.status(404).json({
        message: "Associated case not found",
      });
    }

    if (caseData.status !== "unclaimed") {
      return res.status(400).json({
        message: "This case is no longer available for verification",
      });
    }

    // APPROVE CLAIM
    claim.status = "approved";
    await claim.save();

    // UPDATE CASE
    caseData.status = "family_verified";
    caseData.familyVerifiedAt = new Date();

    await caseData.save();

    // REAL-TIME UPDATES
    io.emit("statusUpdated", caseData);

    return res.status(200).json({
      message: "Claim approved successfully",
      claim,
      caseData,
    });

  } catch (error) {
    console.error("Approve Claim Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};



// ==========================
// REJECT CLAIM
// ==========================

export const rejectClaim = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);

    if (!claim) {
      return res.status(404).json({
        message: "Claim not found",
      });
    }

    // A claim can only be rejected while pending
    if (claim.status !== "pending") {
      return res.status(400).json({
        message: "This claim has already been processed",
      });
    }

    claim.status = "rejected";
    await claim.save();

    return res.status(200).json({
      message: "Claim rejected successfully",
      claim,
    });

  } catch (error) {
    console.error("Reject Claim Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid claim ID",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};


// ==========================
// GET PENDING CLAIMS
// ==========================

export const getPendingClaims = async (req, res) => {
  try {
    const claims = await Claim.find({
      status: "pending",
    })
      .populate("caseId")
      .sort({ createdAt: -1 });

    return res.status(200).json(claims);

  } catch (error) {
    console.error("Get Pending Claims Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// GET PENDING CLAIMS FOR LOGGED-IN NGO
export const getNgoPendingClaims = async (req, res) => {
  try {
    // Find shelters owned by this NGO
    const ngoShelters = await Shelter.find({
      ngoId: req.user._id,
    }).select("_id");

    const shelterIds = ngoShelters.map(
      (shelter) => shelter._id
    );

    // Find sheltered cases belonging to those shelters
    const ngoCases = await Case.find({
      status: "sheltered",
      shelterAssigned: { $in: shelterIds },
    }).select("_id");

    const caseIds = ngoCases.map(
      (caseData) => caseData._id
    );

    // Find pending claims for those cases
    const claims = await Claim.find({
      caseId: { $in: caseIds },
      status: "pending",
    })
      .populate({
        path: "caseId",
        populate: {
          path: "shelterAssigned",
          select: "name address",
        },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json(claims);

  } catch (error) {
    console.error("NGO Pending Claims Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// NGO APPROVES A FAMILY CLAIM
export const approveNgoClaim = async (req, res) => {
  try {
    const claim = await Claim.findOne({
      _id: req.params.id,
      status: "pending",
    });

    if (!claim) {
      return res.status(404).json({
        message: "Pending claim not found",
      });
    }

    // Verify that this case belongs to a shelter
    // managed by the logged-in NGO.
    const caseData = await Case.findOne({
      _id: claim.caseId,
      status: "sheltered",
    }).populate("shelterAssigned");

    if (!caseData || !caseData.shelterAssigned) {
      return res.status(404).json({
        message: "Sheltered case not found",
      });
    }

    if (
      caseData.shelterAssigned.ngoId.toString() !==
      req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "This case does not belong to your NGO",
      });
    }

    // Atomically verify the case is still sheltered
    const updatedCase = await Case.findOneAndUpdate(
      {
        _id: caseData._id,
        status: "sheltered",
        shelterAssigned: caseData.shelterAssigned._id,
      },
      {
        $set: {
          status: "family_verified",
          familyVerifiedAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedCase) {
      return res.status(409).json({
        message: "Case status has changed. Refresh and try again.",
      });
    }

    // Approve only if claim is still pending
    const updatedClaim = await Claim.findOneAndUpdate(
      {
        _id: claim._id,
        status: "pending",
      },
      {
        $set: {
          status: "approved",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedClaim) {
      // Restore case status if claim approval failed
      await Case.updateOne(
        {
          _id: updatedCase._id,
          status: "family_verified",
        },
        {
          $set: {
            status: "sheltered",
          },
          $unset: {
            familyVerifiedAt: "",
          },
        }
      );

      return res.status(409).json({
        message: "Claim has already been processed",
      });
    }

    io.emit("statusUpdated", updatedCase);

    return res.status(200).json({
      message: "Family claim approved successfully",
      claim: updatedClaim,
      caseData: updatedCase,
    });

  } catch (error) {
    console.error("NGO Approve Claim Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// NGO REJECTS A FAMILY CLAIM
export const rejectNgoClaim = async (req, res) => {
  try {
    const claim = await Claim.findOne({
      _id: req.params.id,
      status: "pending",
    });

    if (!claim) {
      return res.status(404).json({
        message: "Pending claim not found",
      });
    }

    const caseData = await Case.findOne({
      _id: claim.caseId,
      status: "sheltered",
    }).populate("shelterAssigned");

    if (!caseData || !caseData.shelterAssigned) {
      return res.status(404).json({
        message: "Sheltered case not found",
      });
    }

    if (
      caseData.shelterAssigned.ngoId.toString() !==
      req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "This case does not belong to your NGO",
      });
    }

    const updatedClaim = await Claim.findOneAndUpdate(
      {
        _id: claim._id,
        status: "pending",
      },
      {
        $set: {
          status: "rejected",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedClaim) {
      return res.status(409).json({
        message: "Claim has already been processed",
      });
    }

    return res.status(200).json({
      message: "Family claim rejected successfully",
      claim: updatedClaim,
    });

  } catch (error) {
    console.error("NGO Reject Claim Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// ======================================
// GET FAMILY VERIFICATION TASKS
// FOR NGO VOLUNTEERS
// ======================================

export const getNgoVolunteerTasks = async (req, res) => {
  try {
    const ngoId = req.user.ngoId;

    // Find shelters belonging to this volunteer's NGO
    const ngoShelters = await Shelter.find({
      ngoId,
      isActive: true,
      isVerified: true,
    }).select("_id");

    const shelterIds = ngoShelters.map(
      (shelter) => shelter._id
    );

    if (shelterIds.length === 0) {
      return res.status(200).json([]);
    }

    // Find sheltered cases belonging to those shelters
    const ngoCases = await Case.find({
      status: "sheltered",
      shelterAssigned: { $in: shelterIds },
    }).select("_id");

    const caseIds = ngoCases.map(
      (caseData) => caseData._id
    );

    if (caseIds.length === 0) {
      return res.status(200).json([]);
    }
    const submittedReports = await FamilyVerification.find({
      ngoId,
      status: { $in: ["submitted", "approved", "rejected"] },
    }).select("claimId");

    const processedClaimIds = submittedReports.map(
      (report) => report.claimId
    );

    // Find pending family claims for those cases
    const claims = await Claim.find({
      caseId: { $in: caseIds },
      status: "pending",
      _id: { $nin: processedClaimIds },
    })
      .populate({
        path: "caseId",
        populate: {
          path: "shelterAssigned",
          select: "name address phone",
        },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: claims.length,
      tasks: claims,
    });

  } catch (error) {
    console.error("NGO Volunteer Tasks Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


export const submitFamilyVerification = async (req, res) => {
  let evidenceFiles = [];

  try {
    const { visitDate, findings, relationshipConfirmed } = req.body;

    if (!visitDate || !findings?.trim()) {
      return res.status(400).json({
        message: "Visit date and verification findings are required",
      });
    }

    if (!["true", "false", true, false].includes(relationshipConfirmed)) {
      return res.status(400).json({
        message: "Please specify whether the relationship was confirmed",
      });
    }

    // Find pending family claim
    const claim = await Claim.findOne({
      _id: req.params.id,
      status: "pending",
    });

    if (!claim) {
      return res.status(404).json({
        message: "Pending family claim not found",
      });
    }

    // Verify the elderly person is currently sheltered
    const caseData = await Case.findOne({
      _id: claim.caseId,
      status: "sheltered",
    }).populate("shelterAssigned");

    if (!caseData || !caseData.shelterAssigned) {
      return res.status(400).json({
        message: "This case is not currently sheltered",
      });
    }

    // Ensure the shelter belongs to this volunteer's NGO
    if (
      caseData.shelterAssigned.ngoId.toString() !==
      req.user.ngoId.toString()
    ) {
      return res.status(403).json({
        message: "This verification task does not belong to your NGO",
      });
    }

    // Save evidence where only the people on this case can open it
    const files = req.files || [];

    if (!files.every(isAllowedFile)) {
      return res.status(400).json({
        message: "Evidence must be JPG, PNG, WEBP or PDF files",
      });
    }

    for (const file of files) {
      evidenceFiles.push(await savePrivateFile(EVIDENCE, file));
    }

    // Create verification report
    const verification = await FamilyVerification.create({
      claimId: claim._id,
      caseId: caseData._id,
      ngoId: req.user.ngoId,
      submittedBy: req.user._id,
      visitDate: new Date(visitDate),
      findings: findings.trim(),
      relationshipConfirmed:
        relationshipConfirmed === true ||
        relationshipConfirmed === "true",
      evidenceFiles,
      status: "submitted",
    });

    evidenceFiles = []; // the report owns the files now

    return res.status(201).json({
      message: "Family verification report submitted successfully",
      verification,
    });

  } catch (error) {
    await Promise.all(
      evidenceFiles.map((name) => deletePrivateFile(EVIDENCE, name))
    );
    console.error("Submit Family Verification Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "A verification report has already been submitted for this claim",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};

// ======================================
// GET VERIFICATION REPORTS FOR NGO ADMIN
// ======================================

export const getNgoVerifications = async (req, res) => {
  try {
    const verifications = await FamilyVerification.find({
      ngoId: req.user._id,
    })
      .populate("claimId")
      .populate({
        path: "caseId",
        populate: {
          path: "shelterAssigned",
          select: "name address phone",
        },
      })
      .populate("submittedBy", "name phone email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: verifications.length,
      verifications,
    });

  } catch (error) {
    console.error("Get NGO Verifications Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


export const approveNgoVerification = async (req, res) => {
  try {
    // Find a submitted report belonging to this NGO
    const verification = await FamilyVerification.findOne({
      _id: req.params.id,
      ngoId: req.user._id,
      status: "submitted",
    }).populate({
      path: "caseId",
      populate: {
        path: "shelterAssigned",
      },
    });

    if (!verification) {
      return res.status(404).json({
        message: "Submitted verification report not found",
      });
    }

    const caseData = verification.caseId;

    if (!caseData || !caseData.shelterAssigned) {
      return res.status(400).json({
        message: "Associated sheltered case not found",
      });
    }

    // Verify shelter ownership
    if (
      caseData.shelterAssigned.ngoId.toString() !==
      req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "This case does not belong to your NGO",
      });
    }

    if (caseData.status !== "sheltered") {
      return res.status(409).json({
        message: "Case is no longer in sheltered status",
      });
    }

    // Lock report to prevent duplicate approvals
    const lockedReport = await FamilyVerification.findOneAndUpdate(
      {
        _id: verification._id,
        ngoId: req.user._id,
        status: "submitted",
      },
      {
        $set: {
          status: "approved",
          reviewedBy: req.user._id,
          reviewedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!lockedReport) {
      return res.status(409).json({
        message: "Verification report has already been processed",
      });
    }

    // Update case only if it is still sheltered
    const updatedCase = await Case.findOneAndUpdate(
      {
        _id: caseData._id,
        status: "sheltered",
        shelterAssigned: caseData.shelterAssigned._id,
      },
      {
        $set: {
          status: "family_verified",
          familyVerifiedAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedCase) {
      await FamilyVerification.updateOne(
        { _id: lockedReport._id, status: "approved" },
        {
          $set: {
            status: "submitted",
          },
          $unset: {
            reviewedBy: "",
            reviewedAt: "",
          },
        }
      );

      return res.status(409).json({
        message: "Case status changed. Refresh and try again.",
      });
    }

    // Approve the original family claim
    const updatedClaim = await Claim.findOneAndUpdate(
      {
        _id: verification.claimId,
        status: "pending",
      },
      {
        $set: {
          status: "approved",
        },
      },
      {
        new: true,
      }
    );

    if (!updatedClaim) {
      // Roll back case and report if claim update fails
      await Case.updateOne(
        {
          _id: updatedCase._id,
          status: "family_verified",
        },
        {
          $set: {
            status: "sheltered",
          },
          $unset: {
            familyVerifiedAt: "",
          },
        }
      );

      await FamilyVerification.updateOne(
        { _id: lockedReport._id, status: "approved" },
        {
          $set: {
            status: "submitted",
          },
          $unset: {
            reviewedBy: "",
            reviewedAt: "",
          },
        }
      );

      return res.status(409).json({
        message: "Family claim has already been processed",
      });
    }

    io.emit("statusUpdated", updatedCase);

    return res.status(200).json({
      message: "Family verification approved successfully",
      verification: lockedReport,
      claim: updatedClaim,
      caseData: updatedCase,
    });

  } catch (error) {
    console.error("Approve NGO Verification Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


export const rejectNgoVerification = async (req, res) => {
  try {
    const verification = await FamilyVerification.findOne({
      _id: req.params.id,
      ngoId: req.user._id,
      status: "submitted",
    }).populate({
      path: "caseId",
      populate: {
        path: "shelterAssigned",
      },
    });

    if (!verification) {
      return res.status(404).json({
        message: "Submitted verification report not found",
      });
    }

    const caseData = verification.caseId;

    if (
      !caseData ||
      !caseData.shelterAssigned ||
      caseData.shelterAssigned.ngoId.toString() !==
        req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "This verification does not belong to your NGO",
      });
    }

    if (caseData.status !== "sheltered") {
      return res.status(409).json({
        message: "Case status has changed",
      });
    }

    // Reject the report
    const updatedVerification =
      await FamilyVerification.findOneAndUpdate(
        {
          _id: verification._id,
          ngoId: req.user._id,
          status: "submitted",
        },
        {
          $set: {
            status: "rejected",
            reviewedBy: req.user._id,
            reviewedAt: new Date(),
            reviewNotes:
              req.body.reviewNotes || "Verification rejected by NGO Admin",
          },
        },
        { new: true }
      );

    if (!updatedVerification) {
      return res.status(409).json({
        message: "Verification report has already been processed",
      });
    }

    // Reject associated family claim
    const updatedClaim = await Claim.findOneAndUpdate(
      {
        _id: verification.claimId,
        status: "pending",
      },
      {
        $set: {
          status: "rejected",
        },
      },
      { new: true }
    );

    if (!updatedClaim) {
      // Restore report if claim could not be rejected
      await FamilyVerification.updateOne(
        {
          _id: updatedVerification._id,
          status: "rejected",
        },
        {
          $set: {
            status: "submitted",
          },
          $unset: {
            reviewedBy: "",
            reviewedAt: "",
          },
        }
      );

      return res.status(409).json({
        message: "Family claim has already been processed",
      });
    }

    return res.status(200).json({
      message: "Family verification rejected successfully",
      verification: updatedVerification,
      claim: updatedClaim,
    });

  } catch (error) {
    console.error("Reject NGO Verification Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// ======================================
// GET REPORTS SUBMITTED BY THIS NGO VOLUNTEER
// ======================================

export const getMyFamilyVerifications = async (req, res) => {
  try {
    const verifications = await FamilyVerification.find({
      submittedBy: req.user._id,
      ngoId: req.user.ngoId,
    })
      .populate("claimId")
      .populate("caseId")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: verifications.length,
      verifications,
    });
  } catch (error) {
    console.error("Get My Verifications Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};