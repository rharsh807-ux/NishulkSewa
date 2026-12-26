
const ngoAdminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (req.user.role !== "ngo") {
    return res.status(403).json({
      message: "Only NGO Admins can access this resource",
    });
  }

  if (req.user.isBlocked) {
    return res.status(403).json({
      message: "Your account has been blocked",
    });
  }

  if (!req.user.isApproved) {
    return res.status(403).json({
      message: "Your NGO account is awaiting approval",
    });
  }

  return next();
};

export default ngoAdminOnly;
