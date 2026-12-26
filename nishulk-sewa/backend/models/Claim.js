import mongoose from "mongoose";

const claimSchema =
new mongoose.Schema({

  caseId: {

    type:
      mongoose.Schema.Types.ObjectId,

    ref: "Case",

    required: true,
  },

  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  claimantName: {

    type: String,

    required: true,
  },

  phone: {

    type: String,

    required: true,
  },

  relation: {

    type: String,

    required: true,
  },

  address: {

    type: String,
  },

  reason: {

    type: String,
  },

  idProof: {

    type: String,
  },

  status: {

    type: String,

    enum: [
      "pending",
      "approved",
      "rejected",
      "completed",
    ],

    default: "pending",
  },

}, {
  timestamps: true,
});

export default mongoose.model(
  "Claim",
  claimSchema
);