
import Shelter from "../models/Shelter.js";
import { calculateDistance } from "../utils/distance.js";

// ===============================
// REGISTER SHELTER
// ===============================

export const registerShelter = async (req, res) => {
  try {
    const {
      name,
      address,
      phone,
      latitude,
      longitude,
      capacity,
      availableBeds,
    } = req.body;

    if (
      !name?.trim() ||
      !address?.trim() ||
      !phone?.trim() ||
      latitude === undefined ||
      longitude === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all required shelter details",
      });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    const totalCapacity = Number(capacity ?? 0);
    const bedsAvailable = Number(availableBeds ?? 0);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        message: "Invalid shelter coordinates",
      });
    }

    if (
      !Number.isInteger(totalCapacity) ||
      !Number.isInteger(bedsAvailable) ||
      totalCapacity < 0 ||
      bedsAvailable < 0 ||
      bedsAvailable > totalCapacity
    ) {
      return res.status(400).json({
        message: "Please provide valid shelter capacity and available beds",
      });
    }

    const shelter = await Shelter.create({
      name: name.trim(),
      address: address.trim(),
      phone: phone.trim(),
      latitude: lat,
      longitude: lng,
      capacity: totalCapacity,
      availableBeds: bedsAvailable,

      // Automatically associate with logged-in NGO
      ngoId: req.user._id,
      createdBy: req.user._id,

      // Central Admin must verify this shelter
      isVerified: false,
      isActive: true,
    });

    return res.status(201).json({
      message: "Shelter registered successfully. Awaiting Central Admin verification.",
      shelter,
    });

  } catch (error) {
    console.error("Register Shelter Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// GET ALL SHELTERS FOR LOGGED-IN NGO

export const getMyShelters = async (req, res) => {
  try {
    const shelters = await Shelter.find({
      ngoId: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json(shelters);

  } catch (error) {
    console.error("Get NGO Shelters Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// GET PENDING SHELTERS FOR CENTRAL ADMIN

export const getPendingShelters = async (req, res) => {
  try {
    const shelters = await Shelter.find({
      isVerified: false,
    })
      .populate("ngoId", "name organizationName email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json(shelters);

  } catch (error) {
    console.error("Get Pending Shelters Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};



// GET ALL SHELTERS FOR CENTRAL ADMIN
export const getAllSheltersAdmin = async (req, res) => {
  try {
    const shelters = await Shelter.find()
      .populate("ngoId", "name organizationName email phone")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json(shelters);
  } catch (error) {
    console.error("Get All Shelters Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};



// VERIFY SHELTER FOR CENTRAL ADMIN

export const verifyShelter = async (req, res) => {
  try {
    const shelter = await Shelter.findOneAndUpdate(
      {
        _id: req.params.id,
        isVerified: false,
      },
      {
        $set: {
          isVerified: true,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("ngoId", "name organizationName");

    if (!shelter) {
      return res.status(404).json({
        message: "Pending shelter not found",
      });
    }

    return res.status(200).json({
      message: "Shelter verified successfully",
      shelter,
    });

  } catch (error) {
    console.error("Verify Shelter Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid shelter ID",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};



// GET NEARBY VERIFIED SHELTERS
export const getNearbyShelters = async (req, res) => {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    const radius = Number(req.query.radius || 10);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        message: "Valid latitude and longitude are required",
      });
    }

    if (!Number.isFinite(radius) || radius <= 0 || radius > 50) {
      return res.status(400).json({
        message: "Radius must be greater than 0 and no more than 50 km",
      });
    }

    const shelters = await Shelter.find({
      isVerified: true,
      isActive: true,
      availableBeds: { $gt: 0 },
    })
      .populate("ngoId", "name")
      .lean();

    const nearbyShelters = shelters
      .map((shelter) => {
        const distance = calculateDistance(
          latitude,
          longitude,
          shelter.latitude,
          shelter.longitude
        );

        return {
          ...shelter,
          distance: Number(distance.toFixed(2)),
        };
      })
      .filter((shelter) => shelter.distance <= radius)
      .sort((a, b) => a.distance - b.distance);

    return res.status(200).json(nearbyShelters);

  } catch (error) {
    console.error("Nearby Shelters Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};
