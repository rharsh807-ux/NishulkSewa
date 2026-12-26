import User from "../models/User.js";
import Case from "../models/Case.js";
import Claim from "../models/Claim.js";
import Shelter from "../models/Shelter.js";
import { deleteIdProof } from "../utils/idProof.js";

// ===============================
// DASHBOARD STATS
// ===============================
export const getDashboardStats =
async (req, res) => {

  try {

    const totalUsers =
      await User.countDocuments();

    const totalVolunteers =
      await User.countDocuments({
        role: "volunteer",
      });

    const totalNGOs =
      await User.countDocuments({
        role: "ngo",
      });

    const totalCases =
      await Case.countDocuments();

    const unclaimedCases =
      await Case.countDocuments({
        status: "unclaimed",
      });

    const assignedCases =
      await Case.countDocuments({
        status: "assigned",
      });

    const shelteredCases =
      await Case.countDocuments({
        status: "sheltered",
      });

    const reunitedCases =
      await Case.countDocuments({
        status: "reunited",
      });

    const totalClaims =
      await Claim.countDocuments();

    const pendingClaims =
      await Claim.countDocuments({
        status: "pending",
      });

    const totalShelters =
      await Shelter.countDocuments();

    res.status(200).json({

      totalUsers,

      totalVolunteers,

      totalNGOs,

      totalCases,

      unclaimedCases,

      assignedCases,

      shelteredCases,

      reunitedCases,

      totalClaims,

      pendingClaims,

      totalShelters,
    });

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
};


// ===============================
// GET ALL USERS
// ===============================
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .populate("ngoId", "name organizationName")
      .sort({ createdAt: -1 });

    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// ===============================
// GET ALL VOLUNTEERS
// ===============================
export const getAllVolunteers =
async (req, res) => {

  try {

    const volunteers =
      await User.find({
        $or: [
          { role: "volunteer" },
          // Existing users who asked to become volunteers
          { volunteerStatus: "pending" },
        ],
      })
      .select("-password +idProofFile")
      .sort({
        createdAt: -1,
      })
      .lean();

    // Send only whether a file exists, not where it is stored
    res.status(200).json(
      volunteers.map(({ idProofFile, ...volunteer }) => ({
        ...volunteer,
        hasIdProof: Boolean(idProofFile),
      }))
    );

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
};


// ===============================
// GET ALL CASES
// ===============================
export const getAllCasesAdmin =
async (req, res) => {

  try {

    const cases =
      await Case.find()

      .populate(
        "reportedBy",
        "name phone"
      )

      .populate(
        "assignedVolunteer",
        "name phone"
      )

      .populate({
        path: "shelterAssigned",
        select: "name address phone ngoId",
        populate: {
          path: "ngoId",
          select: "name organizationName",
        },
      })

      .sort({
        createdAt: -1,
      });

    res.status(200).json(
      cases
    );

  } catch (error) {

    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
};


// BLOCK VOLUNTEER
export const blockVolunteer = async (req, res) => {
  try {
    const volunteer = await User.findOne({
      _id: req.params.id,
      role: "volunteer",
    });

    if (!volunteer) {
      return res.status(404).json({
        message: "Volunteer not found",
      });
    }

    volunteer.isBlocked = true;
    await volunteer.save();

    res.status(200).json({
      message: "Volunteer blocked successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UNBLOCK VOLUNTEER
export const unblockVolunteer = async (req, res) => {
  try {
    const volunteer = await User.findOne({
      _id: req.params.id,
      role: "volunteer",
    });

    if (!volunteer) {
      return res.status(404).json({
        message: "Volunteer not found",
      });
    }

    volunteer.isBlocked = false;
    await volunteer.save();

    res.status(200).json({
      message: "Volunteer unblocked successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};



// ===============================
// DELETE USER
// ===============================
export const deleteUser =
async (req, res) => {

  try {

    const user =
      await User.findById(
        req.params.id
      );

    if (!user) {

      return res.status(404).json({
        message:
          "User not found",
      });
    }

    const deleted = await User.findByIdAndDelete(
      req.params.id
    ).select("+idProofFile");

    await deleteIdProof(deleted?.idProofFile);

    res.status(200).json({

      message:
        "User deleted successfully",
    });

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
};


// ===============================
// DELETE CASE
// ===============================
export const deleteCase =
async (req, res) => {

  try {

    const caseData =
      await Case.findById(
        req.params.id
      );

    if (!caseData) {

      return res.status(404).json({
        message:
          "Case not found",
      });
    }

    await Case.findByIdAndDelete(
      req.params.id
    );

    res.status(200).json({

      message:
        "Case deleted successfully",
    });

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
};

export const getMapData = async (req, res) => {

  try {

    const volunteers = await User.find({
        role: "volunteer",
        latitude: { $exists: true },
        longitude: { $exists: true },
      })
        .select(
            "name latitude longitude isApproved"
        );

    const cases = await Case.find({
        status: {
            $ne: "reunited",
        },
        latitude: { $exists: true },
        longitude: { $exists: true },
    })
        .select(
            "name latitude longitude status"
        );

    res.status(200).json({
      volunteers,
      cases,
    });

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
};

export const assignShelter = async (
  req,
  res
) => {

  try {

    const { shelterId } =
      req.body;

    const caseData =
      await Case.findById(
        req.params.id
      );

    if (!caseData) {

      return res.status(404).json({
        message: "Case not found",
      });
    }

    caseData.shelterAssigned =
      shelterId;

    caseData.status =
      "sheltered";

    await caseData.save();

    res.status(200).json({
      message:
        "Shelter assigned",
    });

  } catch (error) {

    res.status(500).json({
      message:
        error.message,
    });
  }
};

export const getAwaitingClaims =
async (req, res) => {

  try {

    const cases =
      await Case.find({

        shelterAssigned: {
          $exists: true,
        },

        status: "sheltered",
      })

      .populate({
        path: "shelterAssigned",
        populate: {
          path: "ngoId",
          select: "name organizationName email phone",
        },
      })

      .populate(
        "reportedBy",
        "name phone"
      ).sort({ createdAt: -1 });

    res.status(200).json(
      cases
    );

  } catch (error) {

    res.status(500).json({
      message:
        error.message,
    });
  }
};

export const getVolunteerPerformance =
async (req, res) => {

  try {

    const volunteers =
      await User.find({
        role: "volunteer",
      });

    const performance =
      await Promise.all(

        volunteers.map(
          async (volunteer) => {

            const acceptedCases =
              await Case.countDocuments({

                assignedVolunteer:
                  volunteer._id,
              });

            const shelteredCases =
              await Case.countDocuments({

                assignedVolunteer:
                  volunteer._id,

                status:
                  "sheltered",
              });

            const reunitedCases =
              await Case.countDocuments({

                assignedVolunteer:
                  volunteer._id,

                status:
                  "reunited",
              });

            const successRate =
              acceptedCases > 0

                ? (
                    reunitedCases /
                    acceptedCases
                  ) * 100

                : 0;

            return {

              _id:
                volunteer._id,

              name:
                volunteer.name,

              phone:
                volunteer.phone,

              acceptedCases,

              shelteredCases,

              reunitedCases,

              successRate:
                successRate.toFixed(1),
            };
          }
        )
      );

    const sortedPerformance =
      performance.sort(
        (a, b) =>
          b.successRate -
          a.successRate
      );

      res.status(200).json(
        sortedPerformance
      );

  } catch (error) {

    res.status(500).json({
      message:
        error.message,
    });
  }
};