import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import API from "../services/api";
import AuthLayout from "../components/AuthLayout";
import IdProofFields from "../components/IdProofFields";
import PasswordInput from "../components/PasswordInput";
import { AlertCircleIcon, CheckIcon } from "../components/Icons";

const ROLES = [
  { value: "public", label: "General Public / Family Member" },
  { value: "volunteer", label: "Ground Rescue Volunteer" },
  { value: "ngo", label: "NGO / Shelter Partner" },
];

const Register = () => {
  const [searchParams] = useSearchParams();
  const [idType, setIdType] = useState("");
  const [idProof, setIdProof] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    organizationName: "",
    role: ["volunteer", "ngo"].includes(searchParams.get("role"))
      ? searchParams.get("role")
      : "public",
  });

  const isVolunteer = formData.role === "volunteer";
  const isNgo = formData.role === "ngo";

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (isVolunteer && !idProof) {
      setError("Please choose your ID proof.");
      return;
    }

    setLoading(true);

    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => data.append(key, value));

      if (isVolunteer) {
        data.append("idType", idType);
        data.append("idProof", idProof);
      }

      const res = await API.post("/auth/register", data);
      setMessage(res.data.message || "Registration completed successfully!");
      setFormData({
        name: "",
        phone: "",
        email: "",
        password: "",
        organizationName: "",
        role: "public",
      });
      setIdType("");
      setIdProof(null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Please check your details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      brandNote="Join Our Network"
      title="Create an Account"
      subtitle="Select your role to help or track a family member"
      footnote="Non-profit initiative. Free service for every life."
    >
      {message ? (
        <div role="status" className="rounded-lg bg-river-soft p-6">
          <h2 className="flex items-center gap-2 text-xl font-semibold text-river-deep">
            <CheckIcon className="h-6 w-6" />
            Registration Successful!
          </h2>
          <p className="mt-2 text-ink">{message}</p>
          <Link to="/login" className="btn-river mt-5">
            Proceed to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleRegister} className="space-y-5">
          <fieldset>
            <legend className="label">Register As</legend>
            <div className="divide-y divide-line overflow-hidden rounded-lg border border-[#A9BFBC]">
              {ROLES.map((role) => (
                <label
                  key={role.value}
                  className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-river-mist has-[:checked]:bg-river-soft has-[:checked]:font-semibold"
                >
                  <input
                    type="radio"
                    name="role"
                    value={role.value}
                    checked={formData.role === role.value}
                    onChange={handleChange}
                    className="h-5 w-5 accent-river"
                  />
                  {role.label}
                </label>
              ))}
            </div>
            <p className="hint">
              Volunteers and NGOs receive real-time alerts for lost elders found nearby.
            </p>
            {isVolunteer && (
              <p className="mt-3 rounded-lg bg-marigold-soft px-4 py-3">
                Volunteers need an ID proof and the admin's approval. Already have an account?{" "}
                <Link to="/become-volunteer" className="link">
                  Use it to become a volunteer
                </Link>
              </p>
            )}
            {isNgo && (
              <p className="mt-3 rounded-lg bg-marigold-soft px-4 py-3">
                An admin checks every NGO. Once approved, you can log in, add your shelters and
                manage your own volunteers.
              </p>
            )}
          </fieldset>

          {isNgo && (
            <div>
              <label htmlFor="organizationName" className="label">
                NGO / Shelter Name
              </label>
              <input
                id="organizationName"
                type="text"
                name="organizationName"
                autoComplete="organization"
                value={formData.organizationName}
                onChange={handleChange}
                maxLength={150}
                required
                className="field"
              />
            </div>
          )}

          <div>
            <label htmlFor="name" className="label">
              {isNgo ? "Your Full Name (NGO Admin)" : "Full Name"}
            </label>
            <input
              id="name"
              type="text"
              name="name"
              autoComplete="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. Ramesh Kumar"
              required
              className="field"
            />
          </div>

          <div>
            <label htmlFor="phone" className="label">
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              name="phone"
              autoComplete="tel-national"
              value={formData.phone}
              onChange={handleChange}
              placeholder="10-digit mobile number"
              maxLength={10}
              pattern="[0-9]{10}"
              required
              className="field"
            />
          </div>

          <div>
            <label htmlFor="email" className="label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="name@example.com"
              required
              className="field"
            />
          </div>

          <div>
            <label htmlFor="password" className="label">
              Create Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              placeholder="At least 6 characters"
              minLength={6}
              required
            />
          </div>

          {isVolunteer && (
            <IdProofFields
              idType={idType}
              onTypeChange={setIdType}
              file={idProof}
              onFileChange={(file) => {
                setIdProof(file);
                setError("");
              }}
            />
          )}

          {error && (
            <div role="alert" className="notice-error">
              <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-river w-full">
            {loading ? "Registering..." : "Complete Registration"}
          </button>
        </form>
      )}

      <p className="mt-8 text-ink-soft">
        Already have an account?{" "}
        <Link to="/login" className="link">
          Log in here
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
