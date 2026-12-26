import bcrypt from "bcryptjs";
import User from "../models/User.js";
import {
  checkIdProof,
  deleteIdProof,
  saveIdProof,
  sendIdProof,
} from "../utils/idProof.js";

// =====================================
// EXISTING USER ASKS TO BECOME A VOLUNTEER
// =====================================
export const becomeVolunteer = async (req, res) => {
  let savedFile;

  try {
    const { identifier, password, idType } = req.body || {};

    if (
      typeof identifier !== "string" ||
      typeof password !== "string" ||
      !identifier.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Phone/email and password are required",
      });
    }

    const cleanIdentifier = identifier.trim();

    const user = await User.findOne({
      $or: [
        { phone: cleanIdentifier },
        { email: cleanIdentifier.toLowerCase() },
      ],
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: "Invalid phone/email or password",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        message:
          "Your account has been blocked. Please contact the administrator.",
      });
    }

    if (user.role === "volunteer" && user.isApproved) {
      return res.status(409).json({
        message: "You are already a volunteer. Please log in.",
      });
    }

    if (!["public", "volunteer"].includes(user.role)) {
      return res.status(403).json({
        message: "This type of account cannot apply to be a volunteer.",
      });
    }

    if (user.volunteerStatus === "pending") {
      return res.status(409).json({
        message: "Your request is already with the admin. Please wait for approval.",
      });
    }

    const problem = checkIdProof(idType, req.file);
    if (problem) {
      return res.status(400).json({ message: problem });
    }

    savedFile = await saveIdProof(req.file);

    // The role does not change here. Only an admin's approval does that.
    const before = await User.findOneAndUpdate(
      { _id: user._id, volunteerStatus: { $ne: "pending" } },
      {
        $set: {
          volunteerStatus: "pending",
          volunteerAppliedAt: new Date(),
          idProofType: idType,
          idProofFile: savedFile,
        },
        $unset: { volunteerRejectReason: 1, volunteerReviewedAt: 1 },
      }
    ).select("+idProofFile");

    if (!before) {
      await deleteIdProof(savedFile);
      return res.status(409).json({
        message: "Your request is already with the admin. Please wait for approval.",
      });
    }

    await deleteIdProof(before.idProofFile);

    return res.status(200).json({
      message:
        "Your request has been sent. An admin will check your ID proof, and you become a volunteer once it is approved.",
      volunteerStatus: "pending",
    });
  } catch (error) {
    await deleteIdProof(savedFile);
    console.error("Become Volunteer Error:", error);
    return res.status(500).json({
      message: "Could not send your request. Please try again.",
    });
  }
};

// =====================================
// ADMIN: APPROVE
// =====================================
export const approveVolunteer = async (req, res) => {
  try {
    const volunteer = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: { $in: ["public", "volunteer"] },
        volunteerStatus: "pending",
        idProofFile: { $type: "string" },
      },
      {
        $set: {
          role: "volunteer",
          isApproved: true,
          volunteerStatus: "approved",
          volunteerReviewedAt: new Date(),
        },
      },
      { returnDocument: "after" }
    );

    if (!volunteer) {
      const exists = await User.exists({ _id: req.params.id });
      return res.status(exists ? 400 : 404).json({
        message: exists
          ? "This person has no ID proof waiting for approval. Ask them to submit it on the Become a Volunteer page."
          : "Volunteer not found",
      });
    }

    return res.status(200).json({
      message: "Volunteer approved successfully",
      volunteer: {
        _id: volunteer._id,
        name: volunteer.name,
        phone: volunteer.phone,
        role: volunteer.role,
        isApproved: volunteer.isApproved,
        isBlocked: volunteer.isBlocked,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// =====================================
// ADMIN: REJECT
// =====================================
export const rejectVolunteer = async (req, res) => {
  try {
    const reason =
      typeof req.body?.reason === "string"
        ? req.body.reason.trim().slice(0, 300)
        : "";

    if (!reason) {
      return res.status(400).json({
        message: "Please write a reason, so the person knows what to correct",
      });
    }

    const before = await User.findOneAndUpdate(
      { _id: req.params.id, volunteerStatus: "pending" },
      {
        $set: {
          volunteerStatus: "rejected",
          volunteerRejectReason: reason,
          volunteerReviewedAt: new Date(),
        },
        // They must send a new one to apply again
        $unset: { idProofFile: 1, idProofType: 1 },
      }
    ).select("+idProofFile");

    if (!before) {
      return res.status(404).json({
        message: "No pending request found for this person",
      });
    }

    await deleteIdProof(before.idProofFile);

    return res.status(200).json({ message: "Request rejected" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// =====================================
// ADMIN: OPEN AN ID PROOF
// =====================================
export const getIdProof = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("+idProofFile");

    return sendIdProof(res, user?.idProofFile);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
