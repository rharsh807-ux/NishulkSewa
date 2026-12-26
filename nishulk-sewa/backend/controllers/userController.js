import User from "../models/User.js";
import { io } from "../server.js";


// UPDATE LOCATION
export const updateLocation =
async (req, res) => {

  try {

    const latitude = Number(req.body?.latitude ?? NaN);
    const longitude = Number(req.body?.longitude ?? NaN);

    if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
      return res.status(400).json({
        message: "Valid latitude and longitude are required",
      });
    }

    const user =
      await User.findById(
        req.user.id
      );

    if (!user) {

      return res.status(404).json({
        message: "User not found",
      });
    }

    user.latitude = latitude;

    user.longitude = longitude;

    await user.save();

    // Live location goes only to admins and to the volunteer's own screens
    if (["volunteer", "ngo_volunteer"].includes(user.role)) {
      const userId = user._id.toString();

      io.to("admins").to(userId).emit("volunteerLocationChanged", {
        userId,
        latitude,
        longitude,
      });
    }

    res.status(200).json({
      message:
        "Location updated",
      latitude,
      longitude,
    });

  } catch (error) {

    res.status(500).json({
      message:
        error.message,
    });
  }
};

// CURRENT ACCOUNT (so the site notices when an admin approves someone)
export const getMe = (req, res) => {
  const {
    _id,
    name,
    phone,
    email,
    role,
    latitude,
    longitude,
    isApproved,
    ngoId,
    volunteerStatus,
    volunteerRejectReason,
  } = req.user;

  res.status(200).json({
    _id,
    name,
    phone,
    email,
    role,
    latitude,
    longitude,
    isApproved,
    ngoId,
    volunteerStatus,
    volunteerRejectReason,
  });
};

export const getMyLocation = async (req, res) => {

  try {

    const user =
      await User.findById(
        req.user.id
      );

    if (!user) {

      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({

      latitude:
        user.latitude,

      longitude:
        user.longitude,
    });

  } catch (error) {

    res.status(500).json({
      message:
        error.message,
    });
  }
};


export const getAllVolunteerLocations =
async (req, res) => {

  try {

    const volunteers =
      await User.find(
        {
          role: "volunteer",
        }
      ).select(
        "_id name latitude longitude"
      );

    res.status(200).json(
      volunteers
    );

  } catch (error) {

    res.status(500).json({
      message:
        error.message,
    });
  }
};