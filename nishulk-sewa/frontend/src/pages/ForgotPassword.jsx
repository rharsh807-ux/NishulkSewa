import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import API from "../services/api";
import AuthLayout from "../components/AuthLayout";
import OtpInput from "../components/OtpInput";
import PasswordInput from "../components/PasswordInput";
import { AlertCircleIcon } from "../components/Icons";

const COPY = {
  email: {
    title: "Forgot your password?",
    subtitle: "Enter the email you registered with. We will send you a 6-digit code.",
  },
  code: {
    title: "Check your email",
  },
  password: {
    title: "Choose a new password",
    subtitle: "You will use it the next time you log in.",
  },
};

const ForgotPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [step, setStep] = useState("email");
  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // RESEND COUNTDOWN
  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const run = async (request, fallback) => {
    setError("");
    setLoading(true);
    try {
      return await request();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (err.response ? fallback : "Cannot reach the server. Check your connection and try again.")
      );
      return null;
    } finally {
      setLoading(false);
    }
  };

  const sendCode = async (e) => {
    e?.preventDefault();
    const res = await run(
      () => API.post("/auth/forgot-password", { email }),
      "Could not send the code. Please try again."
    );
    if (!res) return;
    setOtp("");
    setWait(res.data.resendAfter || 60);
    setStep("code");
  };

  const verifyCode = async (code) => {
    const res = await run(
      () => API.post("/auth/verify-reset-otp", { email, otp: code }),
      "Could not check the code. Please try again."
    );
    if (!res) {
      setOtp("");
      return;
    }
    setResetToken(res.data.resetToken);
    setStep("password");
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    const res = await run(
      () => API.post("/auth/reset-password", { email, resetToken, password }),
      "Could not change the password. Please try again."
    );
    if (!res) return;
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", {
      replace: true,
      state: { notice: res.data.message, email: email.trim() },
    });
  };

  const startAgain = () => {
    setError("");
    setOtp("");
    setPassword("");
    setConfirm("");
    setResetToken("");
    setStep("email");
  };

  return (
    <AuthLayout
      brandNote="Rescue & Reunion"
      title={COPY[step].title}
      subtitle={
        step === "code" ? (
          <>
            If <strong className="break-words text-ink">{email.trim()}</strong> is registered with
            us, a 6-digit code is on its way. It works for 10 minutes.
          </>
        ) : (
          COPY[step].subtitle
        )
      }
    >
      {error && (
        <div role="alert" className="notice-error mb-6">
          <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === "email" && (
        <form onSubmit={sendCode} className="space-y-5">
          <div>
            <label htmlFor="email" className="label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              autoFocus
              className="field"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-river w-full">
            {loading ? "Sending code..." : "Send code"}
          </button>
        </form>
      )}

      {step === "code" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verifyCode(otp);
          }}
          className="space-y-6"
        >
          <OtpInput value={otp} onChange={setOtp} onComplete={verifyCode} disabled={loading} />

          <button type="submit" disabled={loading || otp.length < 6} className="btn-river w-full">
            {loading ? "Checking code..." : "Verify code"}
          </button>

          <div className="space-y-2 text-ink-soft">
            <p>
              No email? Check your spam folder, or{" "}
              {wait > 0 ? (
                <span className="tabular-nums">send a new code in {wait}s</span>
              ) : (
                <button type="button" onClick={sendCode} disabled={loading} className="link">
                  send a new code
                </button>
              )}
              .
            </p>
            <p>
              <button type="button" onClick={startAgain} className="link">
                Use a different email
              </button>
            </p>
          </div>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={savePassword} className="space-y-5">
          <div>
            <label htmlFor="new-password" className="label">
              New password
            </label>
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              minLength={6}
              required
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="label">
              Type it again
            </label>
            <PasswordInput
              id="confirm-password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              minLength={6}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-river w-full">
            {loading ? "Saving..." : "Save new password"}
          </button>
          <button type="button" onClick={startAgain} className="link">
            Request a new code
          </button>
        </form>
      )}

      <p className="mt-8 text-ink-soft">
        Remembered it?{" "}
        <Link to="/login" className="link">
          Log in here
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ForgotPassword;
