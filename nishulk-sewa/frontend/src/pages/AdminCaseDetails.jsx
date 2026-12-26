
import { useEffect, useState } from "react";
import { SERVER_URL } from "../services/config";
import { useNavigate, useParams } from "react-router-dom";
import API from "../services/api";
import { useNotification } from "../context/NotificationContext";
import AdminSidebar from "../components/AdminSidebar";

const steps = [
  { status: "unclaimed", label: "Case reported" },
  { status: "assigned", label: "Volunteer assigned" },
  { status: "sheltered", label: "Reached shelter" },
  { status: "family_verified", label: "Family verified" },
  { status: "reunited", label: "Family reunited" },
];

const AdminCaseDetails = () => {
  const { ask } = useNotification();
  const { id } = useParams();
  const navigate = useNavigate();

  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reuniting, setReuniting] = useState(false);

  const fetchCase = async () => {
    try {
      setError("");
      const response = await API.get("/admin/cases");

      const found = Array.isArray(response.data)
        ? response.data.find(item => item._id === id)
        : null;

      if (!found) {
        setError("This case could not be found.");
      } else {
        setCaseData(found);
      }
    } catch (err) {
      console.error("Failed to load case:", err);
      setError(
        err.response?.data?.message || "Unable to load case details."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCase();
  }, [id]);

  const handleReunite = async () => {
    const confirmed = await ask({
      title: "Mark as reunited?",
      message: "Confirm that this family has been reunited.",
      confirmText: "Yes, reunited",
    });

    if (!confirmed) return;

    try {
      setReuniting(true);
      await API.put(`/cases/reunite/${id}`);
      await fetchCase();
      alert("Case successfully marked as reunited.");
    } catch (err) {
      console.error("Reunion failed:", err);
      alert(
        err.response?.data?.message || "Failed to update case."
      );
    } finally {
      setReuniting(false);
    }
  };

  const photo = caseData?.elderlyPhoto
    ? caseData.elderlyPhoto.startsWith("http")
      ? caseData.elderlyPhoto
      : `${SERVER_URL}/${caseData.elderlyPhoto.replace(/^\/+/, "")}`
    : null;

  const currentStep = steps.findIndex(
    step => step.status === caseData?.status
  );

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[#EBF4F4]">
        <AdminSidebar />
        <main className="flex-1 p-10 text-[#667F7E]">
          Loading case details...
        </main>
      </div>
    );
  }

  if (error || !caseData) {
    return (
      <div className="flex min-h-screen bg-[#EBF4F4]">
        <AdminSidebar />
        <main className="flex-1 p-8">
          <button
            onClick={() => navigate("/admin/cases")}
            className="mb-8 text-sm font-semibold text-[#2B6166]"
          >
            ← Back to all cases
          </button>

          <div className="rounded-xl border border-[#CFE5E4] bg-white p-8 text-[#667F7E]">
            {error || "Case not found"}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#EBF4F4]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 px-5 py-8 md:px-9">

        {/* BACK AND HEADER */}
        <button
          onClick={() => navigate("/admin/cases")}
          className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-[#418288] transition hover:text-[#204144]"
        >
          <span>←</span>
          Back to all cases
        </button>

        <div className="mb-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#9C5B0D]">
            Case record / {caseData._id.slice(-8).toUpperCase()}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-serif text-4xl font-medium text-[#204144] md:text-5xl">
              {caseData.name || "Unknown Elderly"}
            </h1>

            <span className="rounded-full bg-[#E7EFF0] px-4 py-2 text-sm font-semibold text-[#2B6166]">
              {caseData.status.replaceAll("_", " ")}
            </span>
          </div>

          <p className="mt-2 text-sm text-[#667F7E]">
            Reported location: {caseData.foundLocation || "Not specified"}
          </p>
        </div>

        {/* PHOTO AND PERSONAL INFORMATION */}
        <section className="grid grid-cols-1 gap-7 xl:grid-cols-[1.05fr_1fr]">

          <div className="overflow-hidden rounded-2xl border border-[#CFE5E4] bg-white p-3 shadow-sm">
            <div className="overflow-hidden rounded-xl bg-[#DDEDEC]">
              {photo ? (
                <img
                  src={photo}
                  alt={caseData.name || "Reported elderly person"}
                  className="max-h-[520px] min-h-[280px] w-full object-cover"
                />
              ) : (
                <div className="flex min-h-[320px] items-center justify-center text-[#799392]">
                  Photograph unavailable
                </div>
              )}
            </div>

            <div className="p-3">
              <p className="text-xs uppercase tracking-wider text-[#A18A70]">
                Reported location
              </p>
              <p className="mt-1 font-serif text-xl text-[#204144]">
                {caseData.foundLocation || "Location not specified"}
              </p>
            </div>
          </div>

          <div className="space-y-6">

            <section className="border-b border-[#C7DEDD] pb-6">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">
                Personal information
              </p>

              <div className="grid grid-cols-2 gap-x-5 gap-y-6">
                <Detail label="Name" value={caseData.name || "Unknown"} />
                <Detail label="Approximate age" value={caseData.approximateAge ?? "Not specified"} />
                <Detail label="Gender" value={caseData.gender || "Not specified"} />
                <Detail label="Special marks" value={caseData.specialMarks || "Not specified"} />
              </div>
            </section>

            <section className="border-b border-[#C7DEDD] pb-6">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">
                Case description
              </p>

              <p className="text-sm leading-7 text-[#576D6C]">
                {caseData.description || "No additional description was provided."}
              </p>
            </section>

            <section>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">
                Report information
              </p>

              <div className="grid grid-cols-2 gap-5">
                <Detail label="Reported by" value={caseData.reportedBy?.name || "Unknown"} />
                <Detail label="Contact number" value={caseData.reportedBy?.phone || "Unavailable"} />
              </div>
            </section>

          </div>
        </section>

        {/* RESCUE PROGRESS */}
        <section className="mt-10 rounded-2xl border border-[#CFE5E4] bg-white p-6 md:p-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">
            Journey progress
          </p>

          <h2 className="mb-7 font-serif text-2xl text-[#204144]">
            From report to reunion
          </h2>

          <div className="space-y-5">
            {steps.map((step, index) => {
              const completed = currentStep >= index;
              const current = currentStep === index;

              return (
                <div key={step.status} className="flex items-center gap-4">
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                    completed
                      ? "bg-[#2B6166] text-white"
                      : "bg-[#E1EFEE] text-[#799392]"
                  }`}>
                    {completed ? "✓" : index + 1}
                  </div>

                  <div className="flex-1">
                    <p className={`text-sm ${
                      completed ? "font-semibold text-[#2B6166]" : "text-[#799392]"
                    }`}>
                      {step.label}
                    </p>
                    {current && (
                      <p className="mt-1 text-xs text-[#9C5B0D]">
                        Current stage
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* VOLUNTEER AND SHELTER */}
        <section className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2">

          <div className="rounded-2xl border border-[#CFE5E4] bg-white p-6">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">
              Rescue volunteer
            </p>

            <h3 className="font-serif text-2xl text-[#204144]">
              {caseData.assignedVolunteer?.name || "Not assigned"}
            </h3>

            <p className="mt-2 text-sm text-[#667F7E]">
              {caseData.assignedVolunteer?.phone || "No contact available"}
            </p>
          </div>

          <div className="rounded-2xl border border-[#CFE5E4] bg-white p-6">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">
              Assigned shelter
            </p>

            {caseData.shelterAssigned ? (
              <>
                <h3 className="font-serif text-2xl text-[#204144]">
                  {caseData.shelterAssigned.name || "Shelter"}
                </h3>

                <p className="mt-2 text-sm text-[#667F7E]">
                  {caseData.shelterAssigned.address || "Address unavailable"}
                </p>

                <p className="mt-2 text-xs text-[#667F7E]">
                  NGO: {
                    caseData.shelterAssigned.ngoId?.organizationName ||
                    caseData.shelterAssigned.ngoId?.name ||
                    "Not available"
                  }
                </p>
              </>
            ) : (
              <p className="text-sm text-[#799392]">
                No shelter assigned yet.
              </p>
            )}
          </div>

        </section>

        {/* ADMIN ACTION */}
        {caseData.status === "family_verified" && (
          <section className="mt-8 rounded-2xl border border-[#C9DADC] bg-[#E8F1F2] p-6 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#418288]">
              Final step
            </p>

            <h2 className="mt-2 font-serif text-2xl text-[#204144]">
              The family is ready to reunite.
            </h2>

            <p className="mt-2 text-sm text-[#5F7675]">
              Family verification has been approved. Confirm the reunion
              to complete this case and release the shelter bed.
            </p>

            <button
              onClick={handleReunite}
              disabled={reuniting}
              className="mt-5 rounded-lg bg-[#2B6166] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#1F4E53] disabled:opacity-60"
            >
              {reuniting ? "Processing..." : "Mark as reunited"}
            </button>
          </section>
        )}

        {caseData.status === "reunited" && (
          <div className="mt-8 rounded-xl border border-[#C9DADC] bg-[#E8F1F2] p-6 text-center">
            <h2 className="font-serif text-2xl text-[#2B6166]">
              Family reunited successfully.
            </h2>
            <p className="mt-2 text-sm text-[#5F7675]">
              This rescue journey has been completed.
            </p>
          </div>
        )}

      </main>
    </div>
  );
};

const Detail = ({ label, value }) => (
  <div>
    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#7C9A98]">
      {label}
    </p>
    <p className="break-words text-sm text-[#295256]">
      {value}
    </p>
  </div>
);

export default AdminCaseDetails;
