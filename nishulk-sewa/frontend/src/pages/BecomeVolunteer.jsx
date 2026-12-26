import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import { getStoredUser, refreshStoredUser } from "../services/session";
import AuthLayout from "../components/AuthLayout";
import IdProofFields from "../components/IdProofFields";
import PasswordInput from "../components/PasswordInput";
import { AlertCircleIcon, CheckIcon } from "../components/Icons";

const BecomeVolunteer = () => {
  const [user, setUser] = useState(getStoredUser);
  const [identifier, setIdentifier] = useState(user?.phone || user?.email || "");
  const [password, setPassword] = useState("");
  const [idType, setIdType] = useState("");
  const [idProof, setIdProof] = useState(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    refreshStoredUser()
      .then((fresh) => fresh && setUser(fresh))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!idProof) {
      setError("Please choose your ID proof.");
      return;
    }

    const data = new FormData();
    data.append("identifier", identifier);
    data.append("password", password);
    data.append("idType", idType);
    data.append("idProof", idProof);

    try {
      setLoading(true);
      const res = await API.post("/auth/become-volunteer", data);
      setSent(res.data.message);
      window.scrollTo({ top: 0 });
      refreshStoredUser().catch(() => {});
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Cannot reach the server. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const layout = { brandNote: "Join Our Network" };

  if (user?.role === "volunteer" && user.isApproved) {
    return (
      <AuthLayout
        {...layout}
        title="You are a volunteer"
        subtitle="The admin has approved your request. Thank you for joining."
      >
        <Link to="/dashboard" className="btn-river">
          Go to Dashboard
        </Link>
      </AuthLayout>
    );
  }

  if (sent || user?.volunteerStatus === "pending") {
    return (
      <AuthLayout {...layout} title="Your request is with the admin">
        <div role="status" className="flex items-start gap-3 rounded-lg bg-river-soft p-5">
          <CheckIcon className="mt-0.5 h-6 w-6 shrink-0 text-river" />
          <p className="text-lg">
            {sent ||
              "An admin will check your ID proof. You become a volunteer once it is approved."}
          </p>
        </div>
        <p className="mt-5 text-lg text-ink-soft">
          {user?.role === "public"
            ? "Until then, you can keep using your account as before."
            : "Log in after the approval to see your volunteer dashboard."}
        </p>
        <Link to="/" className="btn-river mt-6">
          Back to Home
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      {...layout}
      title="Become a Volunteer"
      subtitle="Already have an account? Confirm it is you and add your ID proof. An admin will check it before you can start."
    >
      {user?.volunteerStatus === "rejected" && (
        <div className="mb-6 rounded-lg bg-marigold-soft px-4 py-3">
          <p className="font-semibold">Your last request was not approved</p>
          <p>{user.volunteerRejectReason}</p>
          <p className="mt-1">You can correct this and send it again.</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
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
          <label htmlFor="password" className="label">
            Password
          </label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
        </div>

        <IdProofFields
          idType={idType}
          onTypeChange={setIdType}
          file={idProof}
          onFileChange={(file) => {
            setIdProof(file);
            setError("");
          }}
        />

        {error && (
          <div role="alert" className="notice-error">
            <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-river w-full">
          {loading ? "Sending request..." : "Send request to admin"}
        </button>
      </form>

      <p className="mt-8 text-ink-soft">
        Don't have an account yet?{" "}
        <Link to="/register?role=volunteer" className="link">
          Register as a volunteer
        </Link>
      </p>
    </AuthLayout>
  );
};

export default BecomeVolunteer;
