import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Used by both normal requests and live connections.
// Returns { user } or { message } saying why the login is not valid.
export const checkLogin = async (token) => {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  const user = await User.findById(decoded.id).select("-password");

  if (!user) {
    return { message: "User account no longer exists" };
  }

  // SIGN OUT OLD SESSIONS AFTER A PASSWORD RESET
  if (
    user.passwordChangedAt &&
    decoded.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
  ) {
    return { message: "Your password was changed. Please log in again." };
  }

  return { user };
};
