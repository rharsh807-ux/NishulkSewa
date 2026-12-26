
import User from "../models/User.js";
import bcrypt from "bcryptjs";

import Case from "../models/Case.js";
import FamilyVerification from "../models/FamilyVerification.js";

// GET PENDING NGO ACCOUNTS
export const getPendingNgos = async (req, res) => {
  try {
    const ngos = await User.find({
      role: "ngo",
      isApproved: false,
      isBlocked: false,
    })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json(ngos);
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// APPROVE NGO ACCOUNT
export const approveNgo = async (req, res) => {
  try {
    const ngo = await User.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "ngo",
        isApproved: false,
        isBlocked: false,
      },
      {
        $set: {
          isApproved: true,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!ngo) {
      return res.status(404).json({
        message: "Pending NGO account not found",
      });
    }

    return res.status(200).json({
      message: "NGO account approved successfully",
      ngo,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};


// CREATE NGO ADMIN ACCOUNT
export const createNgoAdmin = async (req, res) => {
  try {
    const {
      name,
      organizationName,
      phone,
      email,
      password,
    } = req.body;

    // VALIDATION
    if (
      !name?.trim() ||
      !organizationName?.trim() ||
      !phone?.trim() ||
      !email?.trim() ||
      !password
    ) {
      return res.status(400).json({
        message:
          "Admin name, NGO name, phone, email and password are required",
      });
    }

    const cleanPhone = phone.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Enter a valid 10-digit phone number",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Enter a valid email address",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    // CHECK DUPLICATES
    const existingUser = await User.findOne({
      $or: [
        { phone: cleanPhone },
        { email: normalizedEmail },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Phone number or email already registered",
      });
    }

    // HASH PASSWORD
    const hashedPassword = await bcrypt.hash(password, 10);

    // CREATE NGO ADMIN
    const ngoAdmin = await User.create({
      name: name.trim(),
      organizationName: organizationName.trim(),
      phone: cleanPhone,
      email: normalizedEmail,
      password: hashedPassword,
      role: "ngo",
      isApproved: false,
      isBlocked: false,
    });

    return res.status(201).json({
      message: "NGO Admin account created successfully",

      ngo: {
        _id: ngoAdmin._id,
        name: ngoAdmin.name,
        organizationName: ngoAdmin.organizationName,
        phone: ngoAdmin.phone,
        email: ngoAdmin.email,
        role: ngoAdmin.role,
        isApproved: ngoAdmin.isApproved,
      },
    });

  } catch (error) {
    console.error("Create NGO Admin Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Phone number or email already registered",
      });
    }

    return res.status(500).json({
      message: "Unable to create NGO Admin account",
    });
  }
};


// CREATE NGO VOLUNTEER
export const createNgoVolunteer = async (req, res) => {
  try {
    const { name, phone, email, password } = req.body;

    if (
      !name?.trim() ||
      !phone?.trim() ||
      !email?.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Name, phone, email and password are required",
      });
    }

    const cleanPhone = phone.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!/^\d{10}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: "Enter a valid 10-digit phone number",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { phone: cleanPhone },
        { email: normalizedEmail },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Phone number or email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const volunteer = await User.create({
      name: name.trim(),
      phone: cleanPhone,
      email: normalizedEmail,
      password: hashedPassword,
      role: "ngo_volunteer",
      ngoId: req.user._id,
      isApproved: true,
      isBlocked: false,
    });

    return res.status(201).json({
      message: "NGO Volunteer account created successfully",
      volunteer: {
        _id: volunteer._id,
        name: volunteer.name,
        phone: volunteer.phone,
        email: volunteer.email,
        role: volunteer.role,
        ngoId: volunteer.ngoId,
      },
    });

  } catch (error) {
    console.error("Create NGO Volunteer Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Phone number or email already registered",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};


// GET VOLUNTEERS BELONGING TO THIS NGO
export const getMyNgoVolunteers = async (req, res) => {
  try {
    const volunteers = await User.find({
      role: "ngo_volunteer",
      ngoId: req.user._id,
    })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json(volunteers);

  } catch (error) {
    console.error("Get NGO Volunteers Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// BLOCK / UNBLOCK AN NGO VOLUNTEER
export const updateNgoVolunteerStatus = async (req, res) => {
  try {
    const { isBlocked } = req.body;

    if (typeof isBlocked !== "boolean") {
      return res.status(400).json({
        message: "isBlocked must be true or false",
      });
    }

    const volunteer = await User.findOne({
      _id: req.params.id,
      role: "ngo_volunteer",
      ngoId: req.user._id,
    });

    if (!volunteer) {
      return res.status(404).json({
        message: "NGO Volunteer not found",
      });
    }

    // Do not block a volunteer who currently has an active rescue.
    if (isBlocked) {
      const activeCase = await Case.findOne({
        assignedVolunteer: volunteer._id,
        status: { $in: ["assigned", "sheltered"] },
      });

      if (activeCase) {
        return res.status(409).json({
          message:
            "This volunteer has an active rescue case. Complete or reassign it before blocking the account.",
        });
      }
    }

    volunteer.isBlocked = isBlocked;
    await volunteer.save();

    return res.status(200).json({
      message: isBlocked
        ? "Volunteer blocked successfully"
        : "Volunteer unblocked successfully",
      volunteer: {
        _id: volunteer._id,
        name: volunteer.name,
        email: volunteer.email,
        phone: volunteer.phone,
        isBlocked: volunteer.isBlocked,
      },
    });
  } catch (error) {
    console.error("Update NGO Volunteer Status Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};


// REMOVE AN NGO VOLUNTEER
export const removeNgoVolunteer = async (req, res) => {
  try {
    const volunteer = await User.findOne({
      _id: req.params.id,
      role: "ngo_volunteer",
      ngoId: req.user._id,
    });

    if (!volunteer) {
      return res.status(404).json({
        message: "NGO Volunteer not found",
      });
    }

    // Prevent deletion while the volunteer has an active rescue.
    const activeCase = await Case.findOne({
      assignedVolunteer: volunteer._id,
      status: { $in: ["assigned", "sheltered"] },
    });

    if (activeCase) {
      return res.status(409).json({
        message:
          "This volunteer has an active rescue case. Complete or reassign it before removing the account.",
      });
    }

    // Preserve verification history and its submitter reference.
    const verification = await FamilyVerification.findOne({
      submittedBy: volunteer._id,
    });

    if (verification) {
      return res.status(409).json({
        message:
          "This volunteer has submitted family-verification records. Block the account instead to preserve the audit history.",
      });
    }

    await User.deleteOne({
      _id: volunteer._id,
      role: "ngo_volunteer",
      ngoId: req.user._id,
    });

    return res.status(200).json({
      message: "NGO Volunteer removed successfully",
      volunteerId: volunteer._id,
    });
  } catch (error) {
    console.error("Remove NGO Volunteer Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};