
const approvedVolunteerOnly = (req, res, next) => {
  // CHECK USER EXISTS
  if (!req.user) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  // ALLOW REGULAR AND NGO VOLUNTEERS
  const allowedRoles = ["volunteer", "ngo_volunteer"];

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      message: "Only approved volunteers can perform rescue operations",
    });
  }

  // CHECK IF VOLUNTEER IS BLOCKED
  if (req.user.isBlocked) {
    return res.status(403).json({
      message: "Your account has been blocked",
    });
  }

  // CHECK ADMIN APPROVAL
  if (!req.user.isApproved) {
    return res.status(403).json({
      message: "Your account is awaiting approval",
    });
  }

  next();
};

export default approvedVolunteerOnly;
