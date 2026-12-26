
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    organizationName: {
      type: String,
      trim: true,
      required: function () {
        return this.role === "ngo";
      },
    },

    phone: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
    },

    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["public", "volunteer", "ngo", "ngo_volunteer", "admin"],
      default: "public",
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    latitude: {
      type: Number,
    },

    longitude: {
      type: Number,
    },

    isApproved: {
      type: Boolean,
      default: false,
    },

    isBlocked: {
      type: Boolean,
      default: false,
    },

    // VOLUNTEER REQUEST
    volunteerStatus: {
      type: String,
      enum: ["none", "pending", "approved", "rejected"],
      default: "none",
    },
    volunteerAppliedAt: { type: Date },
    volunteerReviewedAt: { type: Date },
    volunteerRejectReason: { type: String, trim: true },
    idProofType: { type: String },
    // File name inside backend/private/id-proofs, left out of normal queries
    idProofFile: { type: String, select: false },

    // PASSWORD RESET (select: false keeps these out of every normal query)
    resetOtpHash: { type: String, select: false },
    resetOtpExpires: { type: Date, select: false },
    resetOtpAttempts: { type: Number, select: false },
    resetOtpSentAt: { type: Date, select: false },
    resetOtpWindowStart: { type: Date, select: false },
    resetOtpCount: { type: Number, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },

    // Logins from before this moment stop working
    passwordChangedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
