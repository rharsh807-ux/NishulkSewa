
import { checkLogin } from "../utils/session.js";

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];

      const { user, message } = await checkLogin(token);

      if (!user) {
        return res.status(401).json({ message });
      }

      req.user = user;

      return next();

    } catch (error) {
      return res.status(401).json({
        message: "Not authorized. Please log in again.",
      });
    }
  }

  return res.status(401).json({
    message: "No token provided",
  });
};

export default protect;
