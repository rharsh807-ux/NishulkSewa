
import mongoose from "mongoose";

const familyVerificationSchema = new mongoose.Schema(
  {
    // Family claim being verified
    claimId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Claim",
      required: true,
      unique: true,
    },

    // Elderly person's case
    caseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Case",
      required: true,
    },

    // NGO responsible for this verification
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // NGO Volunteer who submitted the report
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    visitDate: {
      type: Date,
      default: null,
    },

    findings: {
      type: String,
      trim: true,
      default: "",
    },

    relationshipConfirmed: {
      type: Boolean,
      default: false,
    },

    // Uploaded photographs or supporting documents
    evidenceFiles: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: ["available", "submitted", "approved", "rejected"],
      default: "available",
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    reviewNotes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model(
  "FamilyVerification",
  familyVerificationSchema
);
