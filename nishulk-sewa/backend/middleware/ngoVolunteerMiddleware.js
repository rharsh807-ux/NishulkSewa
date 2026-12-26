
const ngoVolunteerOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (req.user.role !== "ngo_volunteer") {
    return res.status(403).json({
      message: "Only NGO Volunteers can access this resource",
    });
  }

  if (req.user.isBlocked) {
    return res.status(403).json({
      message: "Your account has been blocked",
    });
  }

  if (!req.user.ngoId) {
    return res.status(403).json({
      message: "Your account is not linked to an NGO",
    });
  }

  return next();
};

export default ngoVolunteerOnly;
