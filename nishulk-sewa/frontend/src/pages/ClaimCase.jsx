import { useParams, useNavigate } from "react-router-dom";
import { SERVER_URL } from "../services/config";
import { useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SignInNotice from "../components/SignInNotice";
import { UserIcon, LocationPinIcon, AlertCircleIcon, CheckIcon } from "../components/Icons";

const ClaimCase = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [elderCase, setElderCase] = useState(null);
  
  const [formData, setFormData] = useState({
    claimantName: "",
    phone: "",
    relation: "",
    address: "",
    reason: "",
  });

  const [idProof, setIdProof] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // FETCH THE SPECIFIC CASE DETAILS
  useEffect(() => {
    const fetchCaseDetails = async () => {
      try {
        const res = await API.get("/cases");
        const allCases = Array.isArray(res.data) ? res.data : [];
        const found = allCases.find((c) => String(c._id) === String(id));
        setElderCase(found || null);
      } catch (err) {
        console.error("Failed to load case:", err);
  }
    };

    fetchCaseDetails();
  }, [id]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg("");

    try {
      setSubmitting(true);
      const data = new FormData();

      data.append("caseId", id);
      data.append("claimantName", formData.claimantName);
      data.append("phone", formData.phone);
      data.append("relation", formData.relation);
      data.append("address", formData.address);
      data.append("reason", formData.reason);

      if (idProof) {
        data.append("idProof", idProof);
      }

      await API.post("/claims", data);
      setSubmittedSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Claim Submission Error:", error);
      setErrorMsg(
        error.response?.data?.message ||
          "Failed to submit family claim. Please verify your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getElderPhoto = () => {
    if (!elderCase?.elderlyPhoto) return null;
    return elderCase.elderlyPhoto.startsWith("http")
      ? elderCase.elderlyPhoto
      : `${SERVER_URL}/${elderCase.elderlyPhoto.replace(/^\/+/, "")}`;
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <section className="bg-river-mist">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <p className="font-semibold text-river">Family Reunion Process</p>
          <h1 className="headline mt-1 text-4xl sm:text-[52px]">Claim This Elderly Family Member</h1>
          <p className="mt-4 max-w-3xl text-lg text-ink-soft">
            If you recognize this person as your parent, grandparent, or relative, please fill in
            your contact details below. Our verification team will review your report and contact you
            promptly to arrange a safe, loving reunion.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {submittedSuccess ? (
          <div role="status" className="max-w-2xl animate-fadeIn py-6">
            <CheckIcon className="h-14 w-14 rounded-full bg-river p-3 text-white" />
            <h2 className="headline mt-6 text-4xl">Claim Submitted Successfully</h2>
            <p className="mt-4 text-lg text-ink-soft">
              We have received your request. A designated NGO verification officer and volunteer
              coordinator will reach out to you at{" "}
              <strong className="text-ink">{formData.phone}</strong>.
            </p>
            <button onClick={() => navigate("/cases")} className="btn-river mt-8">
              Back to Cases
            </button>
          </div>
        ) : (
          <>
            <SignInNotice>
              You need an account to send a claim. Log in first so you don't lose what you type.
            </SignInNotice>

            <div className="grid gap-10 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-14">
              {/* THE ELDER BEING CLAIMED */}
              <aside className="self-start lg:sticky lg:top-40">
                {elderCase && (
                  <div className="flex gap-5 lg:block">
                    {getElderPhoto() ? (
                      <img
                        src={getElderPhoto()}
                        alt={elderCase.name || "Elderly person"}
                        className="h-32 w-32 shrink-0 rounded-xl object-cover lg:h-auto lg:w-full lg:aspect-square"
                      />
                    ) : (
                      <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl bg-river-soft text-river lg:aspect-square lg:h-auto lg:w-full">
                        <UserIcon className="h-16 w-16" />
                      </div>
                    )}
                    <div className="lg:mt-5">
                      <p className="text-ink-soft">Claiming Profile</p>
                      <h2 className="text-[28px] font-semibold leading-tight">
                        {elderCase.name || "Unidentified Elder"}
                      </h2>
                      <p className="text-ink-soft">
                        Approx. {elderCase.approximateAge || "Unknown"} years,{" "}
                        <span className="lowercase">
                          {elderCase.gender || "Gender not specified"}
                        </span>
                      </p>
                      <p className="mt-3 flex items-start gap-2">
                        <LocationPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-border-red" />
                        {elderCase.foundLocation || "Location on record"}
                      </p>
                    </div>
                  </div>
                )}
              </aside>

              <form onSubmit={handleSubmit} className="space-y-5">
              <h2 className="text-2xl font-semibold">Your Verification Details</h2>

              <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="claimantName" className="label">
                  Your Full Name <span className="text-border-red">*</span>
                </label>
                <input
                  id="claimantName"
                  name="claimantName"
                  type="text"
                  required
                  placeholder="Enter your name"
                  value={formData.claimantName}
                  onChange={handleChange}
                  className="field"
                />
              </div>

              <div>
                <label htmlFor="phone" className="label">
                  Contact Phone Number <span className="text-border-red">*</span>
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  placeholder="Enter 10-digit number"
                  value={formData.phone}
                  onChange={handleChange}
                  className="field"
                />
              </div>
              </div>

              <div>
                <label htmlFor="relation" className="label">
                  Relationship with the Elder <span className="text-border-red">*</span>
                </label>
                <input
                  id="relation"
                  name="relation"
                  type="text"
                  required
                  placeholder="e.g. Son, Daughter, Grandchild, Brother, Guardian"
                  value={formData.relation}
                  onChange={handleChange}
                  className="field"
                />
              </div>

              <div>
                <label htmlFor="address" className="label">
                  Your Residential Address <span className="text-border-red">*</span>
                </label>
                <textarea
                  id="address"
                  name="address"
                  rows={2}
                  required
                  placeholder="Enter full home address with city and pin code"
                  value={formData.address}
                  onChange={handleChange}
                  className="field"
                />
              </div>

              <div>
                <label htmlFor="reason" className="label">
                  Why do you believe this is your family member? <span className="text-border-red">*</span>
                </label>
                <textarea
                  id="reason"
                  name="reason"
                  rows={4}
                  required
                  placeholder="Please describe matching details: birthmarks, scars, former residence, clothes when they went missing, date of missing..."
                  value={formData.reason}
                  onChange={handleChange}
                  className="field"
                />
              </div>

              <div>
                <label htmlFor="idProof" className="label">
                  Upload Identity / Relationship Proof (Optional but helpful)
                </label>
                <input
                  id="idProof"
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf"
                  onChange={(e) => setIdProof(e.target.files?.[0] || null)}
                  className="w-full cursor-pointer rounded-lg border border-dashed border-[#A9BFBC] p-3 text-ink-soft file:mr-4 file:rounded-md file:border-0 file:bg-river-soft file:px-4 file:py-2.5 file:font-semibold file:text-river hover:border-river"
                />
                <p className="hint">
                  Aadhaar, Voter ID, family photograph, or missing person FIR copy.
                </p>
              </div>

              <div className="space-y-4 pt-2">
                {errorMsg && (
                  <div role="alert" className="notice-error">
                    <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                <button type="submit" disabled={submitting} className="btn-river min-h-[56px] w-full text-lg sm:w-auto sm:px-8">
                  {submitting ? "Submitting Claim..." : "Submit Family Claim for Verification"}
                </button>
                <p className="text-[15px] text-ink-soft">
                  All claims are verified strictly to ensure the complete safety of sheltered elders.
                </p>
              </div>
              </form>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ClaimCase;
