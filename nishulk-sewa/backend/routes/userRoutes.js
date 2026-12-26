import express from "express";

import protect from "../middleware/authMiddleware.js";
import adminOnly from "../middleware/adminMiddleware.js";
import {
  updateLocation,
  getMe,
  getMyLocation,
  getAllVolunteerLocations,
} from "../controllers/userController.js";


const router = express.Router();


// UPDATE LOCATION
router.put(
  "/location",
  protect,
  updateLocation
);

router.get(
  "/me",
  protect,
  getMe
);

router.get(
  "/my-location",
  protect,
  getMyLocation
);

router.get(
  "/volunteer-locations",
  protect,
  adminOnly,
  getAllVolunteerLocations
);


export default router;