import Case from "../models/Case.js";

import { io } from "../server.js";

import User from "../models/User.js";

import {
  calculateDistance,
} from "../utils/distance.js";

import Shelter from "../models/Shelter.js";

import Claim from "../models/Claim.js";

// REPORT CASE
export const reportCase =
async (req, res) => {

  try {

    const {
      name,
      approximateAge,
      gender,
      specialMarks,
      foundLocation,
      description,
      latitude,
      longitude,
    } = req.body;


    // IMAGE PATH
    const elderlyPhoto =
      req.file.path;


    // CREATE CASE
    const newCase =
      await Case.create({

        elderlyPhoto,

        name,

        approximateAge,

        gender,

        specialMarks,

        foundLocation,

        description,

        latitude,

        longitude,

        reportedBy:
          req.user.id,
      });


    
    // FIND VOLUNTEERS
  const volunteers =
    await User.find({
    role: "volunteer",
  });


// FILTER NEARBY
const nearbyVolunteers =
  volunteers.filter(
    (volunteer) => {

      if (
        !volunteer.latitude ||
        !volunteer.longitude
      ) {
        return false;
      }

      const distance =
        calculateDistance(

          latitude,
          longitude,

          volunteer.latitude,
          volunteer.longitude
        );

      return distance <= 5;
    }
  );

    console.log(
      "Nearby Volunteers:",
        nearbyVolunteers.length
    );

    // SEND ALERT ONLY
    // TO NEARBY VOLUNTEERS

    nearbyVolunteers.forEach(
      (volunteer) => {

      io.to(
        volunteer._id.toString()
      ).emit(
        "newNearbyCase",
        newCase
      );
      }
    );


    res.status(201).json({

      message:
        "Case reported successfully",

      newCase,
    });

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
};



// GET ALL CASES
export const getAllCases =
async (req, res) => {

  try {

    const cases =
      await Case.find()

      // This list is public, so it must not say who reported the case.
      // Admins get those details from /api/admin/cases.
      .select("-reportedBy")

      .populate(
        "assignedVolunteer",
        "name"
      )

      .sort({
        createdAt: -1,
      });

    res.status(200).json(
      cases
    );

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
};



// ACCEPT CASE
// ACCEPT CASE – ATOMIC ASSIGNMENT
export const acceptCase = async (req, res) => {
  try {
    const caseId = req.params.id;
    const volunteerId = req.user._id;

    // ATOMICALLY ASSIGN ONLY AN UNCLAIMED CASE
    const updatedCase = await Case.findOneAndUpdate(
      {
        _id: caseId,
        status: "unclaimed",
        assignedVolunteer: null,
      },
      {
        $set: {
          assignedVolunteer: volunteerId,
          status: "assigned",
          acceptedAt: new Date(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    // CASE NOT UPDATED: CHECK WHY
    if (!updatedCase) {
      const existingCase = await Case.findById(caseId);

      if (!existingCase) {
        return res.status(404).json({
          message: "Case not found",
        });
      }

      return res.status(400).json({
        message: `This case is not available for acceptance. Current status: ${existingCase.status}`,
      });
    }

    // REAL-TIME EVENT
    io.emit("caseAccepted", updatedCase);

    return res.status(200).json({
      message: "Case accepted successfully",
      existingCase: updatedCase,
    });

  } catch (error) {
    console.error("Accept Case Error:", error);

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


// UPDATE STATUS

export const updateCaseStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const caseId = req.params.id;

    // Only volunteers can use this endpoint
    if (!["volunteer", "ngo_volunteer"].includes(req.user.role)) {
      return res.status(403).json({
        message: "Only volunteers can update rescue status",
      });
    }

    // Volunteer can only move a case to sheltered
    if (status !== "sheltered") {
      return res.status(403).json({
        message: "You are not authorized to perform this status update",
      });
    }

    // Find a case assigned to this volunteer
    const existingCase = await Case.findOne({
      _id: caseId,
      assignedVolunteer: req.user._id,
    });

    if (!existingCase) {
      return res.status(404).json({
        message: "Case not found or not assigned to you",
      });
    }

    // Must be assigned and must have reached destination
    if (
      existingCase.status !== "assigned" ||
      !existingCase.reachedAt
    ) {
      return res.status(400).json({
        message: "Mark the destination as reached before moving the case to shelter",
      });
    }
    if (!existingCase.shelterAssigned) {
      return res.status(400).json({
        message: "Please select a shelter before completing the shelter handover",
      });
    }

    // Update status
    existingCase.status = "sheltered";
    existingCase.shelteredAt = new Date();

    await existingCase.save();

    // REAL-TIME EVENT
    io.emit("statusUpdated", existingCase);

    return res.status(200).json({
      message: "Case successfully moved to shelter",
      existingCase,
    });

  } catch (error) {
    console.error("Update Case Status Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};




// GET VOLUNTEER CASES
export const getVolunteerCases =
async (req, res) => {

  try {

    const volunteerId =
      req.user.id;

    const assignedCases =
      await Case.find({

        assignedVolunteer:
          volunteerId,
      });


    res.status(200).json(
      assignedCases
    );

  } catch (error) {

    res.status(500).json({
      message: error.message,
    });
  }
};


// MARK CASE REUNITED AND RELEASE SHELTER BED

export const markReunited = async (req, res) => {
  let updatedCase = null;
  let releasedShelter = null;
  let completedClaim = null;

  try {
    const caseId = req.params.id;

    // Find case
    const existingCase = await Case.findById(caseId);

    if (!existingCase) {
      return res.status(404).json({
        message: "Case not found",
      });
    }

    // Only NGO-verified cases can be reunited
    if (existingCase.status !== "family_verified") {
      return res.status(400).json({
        message: "Case must be family verified before reunification",
      });
    }

    if (!existingCase.shelterAssigned) {
      return res.status(400).json({
        message: "No shelter is assigned to this case",
      });
    }

    const shelterId = existingCase.shelterAssigned;
    const reunitedAt = new Date();

    // Find approved claim
    const approvedClaim = await Claim.findOne({
      caseId: existingCase._id,
      status: "approved",
    });

    if (!approvedClaim) {
      return res.status(400).json({
        message: "No approved family claim found for this case",
      });
    }

    // 1. Atomically mark case as reunited
    updatedCase = await Case.findOneAndUpdate(
      {
        _id: caseId,
        status: "family_verified",
        shelterAssigned: shelterId,
      },
      {
        $set: {
          status: "reunited",
          reunitedAt,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedCase) {
      return res.status(409).json({
        message: "Case has already been processed",
      });
    }

    // 2. Release one shelter bed
    releasedShelter = await Shelter.findOneAndUpdate(
      {
        _id: shelterId,
        $expr: {
          $lt: ["$availableBeds", "$capacity"],
        },
      },
      {
        $inc: {
          availableBeds: 1,
        },
      },
      {
        new: true,
      }
    );

    if (!releasedShelter) {
      throw new Error(
        "Shelter bed could not be released"
      );
    }

    // 3. Mark approved claim as completed
    completedClaim = await Claim.findOneAndUpdate(
      {
        _id: approvedClaim._id,
        status: "approved",
      },
      {
        $set: {
          status: "completed",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!completedClaim) {
      throw new Error(
        "Claim could not be marked completed"
      );
    }

    // Real-time updates
    io.emit("caseReunited", updatedCase);
    io.emit("statusUpdated", updatedCase);

    return res.status(200).json({
      message: "Reunification completed successfully",
      caseData: updatedCase,
      claim: completedClaim,
      availableBeds: releasedShelter.availableBeds,
    });

  } catch (error) {
    console.error("Mark Reunited Error:", error);

    // COMPENSATING ROLLBACK
    try {
      if (completedClaim) {
        await Claim.updateOne(
          {
            _id: completedClaim._id,
            status: "completed",
          },
          {
            $set: {
              status: "approved",
            },
          }
        );
      }

      if (releasedShelter) {
        await Shelter.updateOne(
          {
            _id: releasedShelter._id,
          },
          {
            $inc: {
              availableBeds: -1,
            },
          }
        );
      }

      if (updatedCase) {
        await Case.updateOne(
          {
            _id: updatedCase._id,
            status: "reunited",
          },
          {
            $set: {
              status: "family_verified",
            },
            $unset: {
              reunitedAt: "",
            },
          }
        );
      }
    } catch (rollbackError) {
      console.error(
        "Reunification rollback failed:",
        rollbackError
      );
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};



export const getNearbyCases = async (req, res) => {
  try {
    const { latitude, longitude } = req.user;

    // Require a valid, recently stored volunteer location
    if (
      latitude === undefined ||
      latitude === null ||
      longitude === undefined ||
      longitude === null ||
      !Number.isFinite(Number(latitude)) ||
      !Number.isFinite(Number(longitude)) ||
      Number(latitude) < -90 ||
      Number(latitude) > 90 ||
      Number(longitude) < -180 ||
      Number(longitude) > 180
    ) {
      return res.status(400).json({
        message: "Please update your current location before viewing nearby cases",
      });
    }

    const cases = await Case.find({
      status: "unclaimed",
    }).sort({ createdAt: -1 });

    const nearbyCases = cases
      .map((caseData) => {
        if (
          caseData.latitude === undefined ||
          caseData.latitude === null ||
          caseData.longitude === undefined ||
          caseData.longitude === null
        ) {
          return null;
        }

        const distance = calculateDistance(
          Number(latitude),
          Number(longitude),
          Number(caseData.latitude),
          Number(caseData.longitude)
        );

        if (distance > 5) return null;

        return {
          ...caseData.toObject(),
          distanceKm: Number(distance.toFixed(2)),
        };
      })
      .filter(Boolean);

    return res.status(200).json({
      count: nearbyCases.length,
      cases: nearbyCases,
    });
  } catch (error) {
    console.error("Get Nearby Cases Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// MARK REACHED

export const markReached = async (req, res) => {
  try {
    if (!["volunteer", "ngo_volunteer"].includes(req.user.role)) {
      return res.status(403).json({
        message: "Only volunteers can mark arrival",
      });
    }

    const existingCase = await Case.findOne({
      _id: req.params.id,
      assignedVolunteer: req.user._id,
    });

    if (!existingCase) {
      return res.status(404).json({
        message: "Case not found or not assigned to you",
      });
    }

    if (existingCase.status !== "assigned") {
      return res.status(400).json({
        message: "This case is not awaiting arrival",
      });
    }

    if (existingCase.reachedAt) {
      return res.status(400).json({
        message: "Destination has already been marked as reached",
      });
    }

    existingCase.reachedAt = new Date();

    await existingCase.save();

    io.emit("caseReached", existingCase);

    return res.status(200).json({
      message: "Volunteer reached destination",
      existingCase,
    });

  } catch (error) {
    console.error("Mark Reached Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};



// ASSIGN SHELTER AND RESERVE ONE BED
export const assignShelter = async (req, res) => {
  let reservedShelterId = null;
  let reservationCommitted = false;

  try {
    const { shelterId } = req.body;
    const caseId = req.params.id;

    if (!shelterId) {
      return res.status(400).json({
        message: "Please select a shelter",
      });
    }

    if (!["volunteer", "ngo_volunteer"].includes(req.user.role)) {
      return res.status(403).json({
        message: "Only volunteers can assign shelters",
      });
    }

    const caseData = await Case.findOne({
      _id: caseId,
      assignedVolunteer: req.user._id,
    });

    if (!caseData) {
      return res.status(404).json({
        message: "Case not found or not assigned to you",
      });
    }

    if (caseData.status !== "assigned") {
      return res.status(400).json({
        message: "Shelter can only be selected for an active rescue",
      });
    }

    if (!caseData.reachedAt) {
      return res.status(400).json({
        message: "Reach the elderly person before selecting a shelter",
      });
    }

    if (caseData.shelterAssigned) {
      return res.status(409).json({
        message: "A shelter has already been assigned to this case",
      });
    }

    // NGO VOLUNTEERS CAN USE ONLY THEIR OWN NGO'S SHELTERS
if (req.user.role === "ngo_volunteer") {
  if (!req.user.ngoId) {
    return res.status(403).json({
      message: "Your account is not linked to an NGO",
    });
  }

  const ngoShelter = await Shelter.findOne({
        _id: shelterId,
        ngoId: req.user.ngoId,
        isVerified: true,
        isActive: true,
      }).select("_id");

      if (!ngoShelter) {
        return res.status(403).json({
          message: "You can only assign shelters belonging to your NGO",
        });
      }
    }

    // ATOMICALLY RESERVE ONE AVAILABLE BED
    const shelter = await Shelter.findOneAndUpdate(
      {
        _id: shelterId,
        isVerified: true,
        isActive: true,
        availableBeds: { $gt: 0 },
      },
      {
        $inc: {
          availableBeds: -1,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!shelter) {
      return res.status(400).json({
        message: "Shelter is unavailable or has no available beds",
      });
    }

    reservedShelterId = shelter._id;

    // ATOMICALLY ASSIGN THE SHELTER TO THIS CASE
    const updatedCase = await Case.findOneAndUpdate(
      {
        _id: caseId,
        assignedVolunteer: req.user._id,
        status: "assigned",
        reachedAt: { $ne: null },
        shelterAssigned: null,
      },
      {
        $set: {
          shelterAssigned: shelter._id,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).populate("shelterAssigned");

    if (!updatedCase) {
      return res.status(409).json({
        message: "This case has already been assigned a shelter or is no longer available",
      });
    }

    reservationCommitted = true;

    io.emit("shelterAssigned", updatedCase);

    return res.status(200).json({
      message: "Shelter assigned and one bed reserved successfully",
      caseData: updatedCase,
      remainingBeds: shelter.availableBeds,
    });

  } catch (error) {
    console.error("Assign Shelter Error:", error);

    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid case or shelter ID",
      });
    }

    return res.status(500).json({
      message: error.message,
    });

  } finally {
    // ROLLBACK BED RESERVATION IF CASE ASSIGNMENT FAILED
    if (reservedShelterId && !reservationCommitted) {
      try {
        await Shelter.updateOne(
          { _id: reservedShelterId },
          {
            $inc: {
              availableBeds: 1,
            },
          }
        );
      } catch (rollbackError) {
        console.error(
          "Shelter bed rollback failed:",
          rollbackError
        );
      }
    }
  }
};


export const updateMyLocation = async (req, res) => {
  try {
    const { latitude, longitude } = req.body;

    if (
      latitude === undefined ||
      longitude === undefined ||
      !Number.isFinite(Number(latitude)) ||
      !Number.isFinite(Number(longitude)) ||
      Number(latitude) < -90 ||
      Number(latitude) > 90 ||
      Number(longitude) < -180 ||
      Number(longitude) > 180
    ) {
      return res.status(400).json({
        message: "Valid latitude and longitude are required",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        latitude: Number(latitude),
        longitude: Number(longitude),
      },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "Location updated successfully",
      latitude: user.latitude,
      longitude: user.longitude,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update location",
      error: error.message,
    });
  }
};

// GET ELDERLY RESIDENTS STAYING IN NGO SHELTERS
export const getNgoShelterResidents = async (req, res) => {
  try {
    // Only NGO Admins can access this endpoint
    if (req.user.role !== "ngo") {
      return res.status(403).json({
        message: "Only NGO Admins can view their shelter residents",
      });
    }

    // Find active shelters belonging to the logged-in NGO
    const ngoShelters = await Shelter.find({
      ngoId: req.user._id,
      isActive: true,
    }).select("_id");

    const shelterIds = ngoShelters.map(
      (shelter) => shelter._id
    );

    // If NGO has no active shelters
    if (shelterIds.length === 0) {
      return res.status(200).json({
        count: 0,
        residents: [],
      });
    }

    // Find elderly people currently staying in those shelters
    const residents = await Case.find({
      shelterAssigned: { $in: shelterIds },
      status: {
        $in: ["sheltered", "family_verified"],
      },
    })
      .populate(
        "shelterAssigned",
        "name address phone"
      )
      .populate(
        "assignedVolunteer",
        "name phone email"
      )
      .sort({
        shelteredAt: -1,
        createdAt: -1,
      });

    return res.status(200).json({
      count: residents.length,
      residents,
    });

  } catch (error) {
    console.error(
      "Get NGO Shelter Residents Error:",
      error
    );

    return res.status(500).json({
      message: "Unable to fetch shelter residents",
      error: error.message,
    });
  }
};