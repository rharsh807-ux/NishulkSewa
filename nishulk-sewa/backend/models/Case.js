import mongoose from "mongoose";

const caseSchema =
new mongoose.Schema(

  {
    elderlyPhoto: {
      type: String,
      required: true,
    },

    name: {
      type: String,
      default: "Unknown",
    },

    approximateAge: {
      type: Number,
    },

    gender: {
      type: String,
    },

    specialMarks: {
      type: String,
    },

    foundLocation: {
      type: String,
      required: true,
    },

    description: {
      type: String,
    },

    latitude: {
      type: Number,
    },

    longitude: {
      type: Number,
    },

    status: {
      type: String,

      enum: [
        "unclaimed",
        "assigned",
        "sheltered",
        "family_verified",
        "reunited",
      ],

      default: "unclaimed",
    },

    reportedBy: {
      type:
      mongoose.Schema.Types.ObjectId,

      ref: "User",
    },

    assignedVolunteer: {
      type:
      mongoose.Schema.Types.ObjectId,

      ref: "User",
    },

    acceptedAt: {
      type: Date,
    },
    shelterAssigned: {

      type: mongoose.Schema.Types.ObjectId,

      ref: "Shelter",
    },
    reachedAt: {
      type: Date,
    },

    shelteredAt: {
      type: Date,
    },

    familyVerifiedAt: {
      type: Date,
    },

    reunitedAt: {
      type: Date,
    }
  },

  {
    timestamps: true,
  }
);

const Case =
mongoose.model(
  "Case",
  caseSchema
);

export default Case;