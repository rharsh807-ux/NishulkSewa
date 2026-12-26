import { Link, useLocation } from "react-router-dom";

// Sending a report or claim needs an account, so say it before the form is filled in.
const SignInNotice = ({ children }) => {
  const location = useLocation();

  if (localStorage.getItem("token")) return null;

  return (
    <div className="mb-8 flex flex-col gap-3 rounded-lg bg-marigold-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-base text-ink">{children}</p>
      <div className="flex shrink-0 gap-5">
        <Link to="/login" state={{ from: location.pathname }} className="link">
          Log in
        </Link>
        <Link to="/register" className="link">
          Register
        </Link>
      </div>
    </div>
  );
};

export default SignInNotice;
