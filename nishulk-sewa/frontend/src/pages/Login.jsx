import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import API from "../services/api";
import AuthLayout from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";
import { AlertCircleIcon, CheckIcon } from "../components/Icons";

const Login = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const notice = location.state?.notice;
  const returnTo = location.state?.from;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await API.post("/auth/login", {
        identifier,
        password,
      });

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      if (returnTo) {
        navigate(returnTo);
      } else if (res.data.user.role === "admin") {
        navigate("/admin");
      } else if (res.data.user.role === "volunteer") {
        navigate("/dashboard");
      } else if (res.data.user.role === "public") {
        navigate("/public-home");
      } else if (res.data.user.role === "ngo") {
        navigate("/ngo");
      } else if (res.data.user.role === "ngo_volunteer") {
        navigate("/ngo-volunteer");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed. Please verify your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      brandNote="Rescue & Reunion"
      title="Welcome Back"
      subtitle="Sign in to manage rescue operations or track family claims"
      footnote="Secure volunteer & community access"
    >
      {notice && !error && (
        <div role="status" className="mb-6 flex items-start gap-2.5 rounded-lg bg-river-soft px-4 py-3 text-river-deep">
          <CheckIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="notice-error mb-6">
          <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-5">
        <div>
          <label htmlFor="identifier" className="label">
            Phone Number or Email
          </label>
          <input
            id="identifier"
            type="text"
            autoComplete="username"
            placeholder="e.g. 9876543210 or yourname@gmail.com"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            className="field"
          />
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="password" className="label">
              Password
            </label>
            <Link
              to="/forgot-password"
              state={{ email: identifier.includes("@") ? identifier.trim() : "" }}
              className="link text-[15px]"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
        </div>

        <button type="submit" disabled={loading} className="btn-river w-full">
          {loading ? "Signing in..." : "Log In to Account"}
        </button>
      </form>

      <p className="mt-8 text-ink-soft">
        Don't have an account yet?{" "}
        <Link to="/register" className="link">
          Register here
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
