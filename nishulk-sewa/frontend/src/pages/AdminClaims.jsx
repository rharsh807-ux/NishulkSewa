

import { useEffect, useMemo, useState } from "react";
import PrivateFile from "../components/PrivateFile";
import API from "../services/api";
import { useNotification } from "../context/NotificationContext";
import AdminSidebar from "../components/AdminSidebar";


const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const statusStyle = (status) => {
  const styles = {
    pending: "bg-amber-100 text-amber-800",
    submitted: "bg-blue-100 text-blue-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
    completed: "bg-emerald-100 text-emerald-800",
    reunited: "bg-emerald-100 text-emerald-800",
    family_verified: "bg-green-100 text-green-800",
    sheltered: "bg-blue-100 text-blue-800",
    assigned: "bg-orange-100 text-orange-800",
    unclaimed: "bg-gray-100 text-gray-700",
  };

  return styles[status?.toLowerCase()] || "bg-gray-100 text-gray-700";
};

const Status = ({ value }) => (
  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle(value)}`}>
    {(value || "unknown").replace(/_/g, " ")}
  </span>
);

const AdminClaims = () => {
  const { ask } = useNotification();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [reuniting, setReuniting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  

  
const fetchClaims = async () => {
    if (refreshing) return;

    try {
      setRefreshing(true);
      setLoading(true);
      
      const res = await API.get("/claims");
      setClaims(Array.isArray(res.data) ? res.data : []);

    } catch (error) {
      console.error("Fetch Claims Error:", error);
      setError(
        error.response?.data?.message || "Failed to load claims"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };


  useEffect(() => {
    fetchClaims();
  }, []);

  const filteredClaims = useMemo(() => {
    return claims.filter((claim) => {
      const caseData = claim.caseId || {};

      const matchesSearch = [
        claim.claimantName,
        claim.phone,
        claim.relation,
        caseData.name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        claim.status?.toLowerCase() === filter;

      return matchesSearch && matchesFilter;
    });
  }, [claims, search, filter]);

  const stats = useMemo(() => ({
    total: claims.length,
    pending: claims.filter(c => c.status === "pending").length,
    approved: claims.filter(c => c.status === "approved").length,
    completed: claims.filter(c => c.status === "completed").length,
  }), [claims]);

  const reuniteCase = async (claim) => {
    const caseData = claim.caseId;

    if (!caseData?._id) {
      alert("Associated case not found.");
      return;
    }

    if (
      claim.status !== "approved" ||
      caseData.status !== "family_verified"
    ) {
      alert("This claim is not eligible for reunification.");
      return;
    }

    const confirmed = await ask({
      title: "Confirm the handover?",
      message:
        "Confirm that the elderly person has been safely handed over to the verified family.",
      confirmText: "Yes, handed over",
    });

    if (!confirmed) return;

    try {
      setReuniting(true);

      const res = await API.put(`/cases/reunite/${caseData._id}`);

      alert(res.data.message || "Reunification completed successfully.");

      setSelectedClaim(null);
      await fetchClaims();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to complete reunification."
      );
    } finally {
      setReuniting(false);
    }
  };

  const getVerificationLabel = (reports) => {
    if (!reports?.length) return "Not submitted";

    if (reports.some(r => r.status === "approved")) return "Approved";
    if (reports.some(r => r.status === "rejected")) return "Rejected";
    if (reports.some(r => r.status === "submitted")) return "Awaiting NGO review";

    return "Available";
  };

  return (
    <div className="flex min-h-screen bg-[#EDF6F5]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 p-5 md:p-8">

        {/* HEADER */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-[#9C5B0D]">
              NISHULK SEWA / ADMINISTRATION
            </p>

            <h1 className="mt-2 text-3xl font-semibold text-[#204144]">
              Family Claims
            </h1>

            <p className="mt-2 text-sm text-[#708B8A]">
              Review family claims and inspect physical verification records.
            </p>
          </div>

          <button
            onClick={fetchClaims}
            className="rounded-xl bg-[#2B6166] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1F4E53]"
          >
            Refresh claims
          </button>
        </div>

        {/* STATISTICS */}
        <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Total claims", stats.total],
            ["Pending claims", stats.pending],
            ["Approved claims", stats.approved],
            ["Completed claims", stats.completed],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl border border-[#D5E9E8] bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-[#708B8A]">{label}</p>
              <p className="mt-2 text-3xl font-semibold text-[#204144]">
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* SEARCH AND FILTER */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search claimant, phone or elderly person..."
            className="min-w-0 flex-1 rounded-xl border border-[#D2E5E4] bg-white px-4 py-3 text-sm outline-none focus:border-[#4D989F]"
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-[#D2E5E4] bg-white px-4 py-3 text-sm text-[#455756] outline-none"
          >
            <option value="all">All claims</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* CLAIM CARDS */}
        {loading ? (
          <div className="rounded-2xl bg-white p-10 text-center text-[#708B8A]">
            Loading family claims...
          </div>
        ) : filteredClaims.length === 0 ? (
          <div className="rounded-2xl border border-[#D5E9E8] bg-white p-12 text-center">
            <h2 className="text-xl font-semibold text-[#204144]">
              No claims found
            </h2>
            <p className="mt-2 text-sm text-[#708B8A]">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {filteredClaims.map((claim) => {
              const caseData = claim.caseId || {};
              const reports = claim.verificationReports || [];

              const canReunite =
                claim.status === "approved" &&
                caseData.status === "family_verified";

              return (
                <article
                  key={claim._id}
                  className="rounded-2xl border border-[#D5E9E8] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#A58B72]">
                        Family claimant
                      </p>

                      <h2 className="mt-1 text-xl font-semibold text-[#204144]">
                        {claim.claimantName}
                      </h2>

                      <p className="mt-1 text-sm text-[#708B8A]">
                        {claim.phone}
                      </p>
                    </div>

                    <Status value={claim.status} />
                  </div>

                  <div className="my-5 grid grid-cols-2 gap-4 border-y border-[#DEEEED] py-4">
                    <div>
                      <p className="text-xs text-[#8CA4A3]">Elderly person</p>
                      <p className="mt-1 font-semibold text-[#2A5357]">
                        {caseData.name || "Unknown"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[#8CA4A3]">Relationship</p>
                      <p className="mt-1 font-semibold capitalize text-[#2A5357]">
                        {claim.relation || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[#8CA4A3]">Case status</p>
                      <div className="mt-1">
                        <Status value={caseData.status} />
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-[#8CA4A3]">Physical verification</p>
                      <p className="mt-1 text-sm font-semibold text-[#2A5357]">
                        {getVerificationLabel(reports)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#8CA4A3]">
                      Submitted {formatDate(claim.createdAt)}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setSelectedClaim(claim)}
                        className="rounded-lg border border-[#D8E2E3] px-4 py-2 text-sm font-semibold text-[#2B6166] hover:bg-[#E7EFF0]"
                      >
                        View details
                      </button>

                      {canReunite && (
                        <button
                          onClick={() => reuniteCase(claim)}
                          disabled={reuniting}
                          className="rounded-lg bg-[#2B6166] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1F4E53] disabled:opacity-50"
                        >
                          Reunite
                        </button>
                      )}

                      {caseData.status === "reunited" && (
                        <span className="rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-800">
                          ✓ Reunited
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* CLAIM DETAILS PANEL */}
      {selectedClaim && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 md:p-6"
          onClick={() => setSelectedClaim(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Family claim details"
            className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-[#F4F9F9] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#D5E9E8] bg-[#F4F9F9] px-6 py-5">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#9C5B0D]">
                  CLAIM REVIEW
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-[#204144]">
                  {selectedClaim.claimantName}
                </h2>
              </div>

              <button
                onClick={() => setSelectedClaim(null)}
                className="rounded-full bg-white px-4 py-2 text-xl text-[#617877] hover:bg-[#DEEEED]"
                aria-label="Close details"
              >
                ×
              </button>
            </div>

            <div className="space-y-6 p-6">

              {/* CLAIM INFORMATION */}
              <section className="rounded-xl border border-[#D5E9E8] bg-white p-5">
                <h3 className="mb-4 text-lg font-semibold text-[#2B6166]">
                  Claimant information
                </h3>

                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <Detail label="Name" value={selectedClaim.claimantName} />
                  <Detail label="Phone" value={selectedClaim.phone} />
                  <Detail label="Relationship" value={selectedClaim.relation} />
                  <Detail label="Address" value={selectedClaim.address} />
                  <Detail label="Claim submitted" value={formatDate(selectedClaim.createdAt)} />
                  <Detail label="Claim status" value={selectedClaim.status} />
                </div>

                <div className="mt-4">
                  <Detail label="Reason for claim" value={selectedClaim.reason} />
                </div>

                {selectedClaim.idProof && (
                  <div className="mt-5 border-t border-[#DEEEED] pt-4">
                    <p className="mb-2 text-sm font-semibold text-[#2A5357]">
                      Claimant identity proof
                    </p>

                    <PrivateFile
                      key={selectedClaim._id}
                      path={`/claims/${selectedClaim._id}/id-proof`}
                      label="View ID proof ↗"
                      asLink
                      className="inline-flex rounded-lg bg-[#E7EFF0] px-4 py-2 text-sm font-semibold text-[#2B6166] hover:bg-[#DCE8E9]"
                    />
                  </div>
                )}
              </section>

              {/* CASE INFORMATION */}
              <section className="rounded-xl border border-[#D5E9E8] bg-white p-5">
                <h3 className="mb-4 text-lg font-semibold text-[#2B6166]">
                  Elderly person / case
                </h3>

                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <Detail label="Name" value={selectedClaim.caseId?.name} />
                  <Detail label="Age" value={selectedClaim.caseId?.approximateAge} />
                  <Detail label="Gender" value={selectedClaim.caseId?.gender} />
                  <Detail label="Found location" value={selectedClaim.caseId?.foundLocation} />
                  <Detail label="Case status" value={selectedClaim.caseId?.status} />
                  <Detail
                    label="Shelter"
                    value={
                      selectedClaim.caseId?.shelterAssigned?.name ||
                      "Not available"
                    }
                  />
                </div>
              </section>

              {/* PHYSICAL VERIFICATION */}
              <section className="rounded-xl border border-[#D5E9E8] bg-white p-5">
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-[#2B6166]">
                    Physical verification report
                  </h3>
                  <p className="mt-1 text-sm text-[#708B8A]">
                    Evidence and findings submitted by the NGO Volunteer.
                  </p>
                </div>

                {(selectedClaim.verificationReports || []).length === 0 ? (
                  <div className="rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
                    No physical verification report has been submitted yet.
                    Reunification is unavailable until the NGO verification process is completed.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {selectedClaim.verificationReports.map((report) => (
                      <div
                        key={report._id}
                        className="rounded-xl border border-[#DEEEED] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="font-semibold text-[#2A5357]">
                              Verification report
                            </p>
                            <p className="mt-1 text-xs text-[#708B8A]">
                              Visit date: {formatDate(report.visitDate)}
                            </p>
                          </div>

                          <Status value={report.status} />
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <Detail
                            label="Submitted by"
                            value={report.submittedBy?.name || "Not available"}
                          />

                          <Detail
                            label="Relationship confirmed"
                            value={
                              report.relationshipConfirmed ? "Yes" : "No"
                            }
                          />

                          <Detail
                            label="Reviewed by"
                            value={report.reviewedBy?.name || "Not reviewed"}
                          />

                          <Detail
                            label="Reviewed at"
                            value={formatDate(report.reviewedAt)}
                          />
                        </div>

                        <div className="mt-4">
                          <Detail
                            label="Volunteer findings"
                            value={report.findings || "No findings provided"}
                          />
                        </div>

                        {report.reviewNotes && (
                          <div className="mt-4 rounded-lg bg-red-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                              NGO Admin review notes
                            </p>
                            <p className="mt-2 text-sm text-red-800">
                              {report.reviewNotes}
                            </p>
                          </div>
                        )}

                        <div className="mt-5">
                          <p className="mb-3 text-sm font-semibold text-[#2A5357]">
                            Physical verification evidence
                          </p>

                          {report.evidenceFiles?.length ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                              {report.evidenceFiles.map((file, index) => (
                                <div
                                  key={`${file}-${index}`}
                                  className="overflow-hidden rounded-xl border border-[#D5E9E8] bg-[#F0F7F7]"
                                >
                                  <PrivateFile
                                    path={`/claims/verifications/${report._id}/evidence/${index}`}
                                    label={`Verification evidence ${index + 1}`}
                                    className="h-36 w-full object-cover"
                                  />
                                  <p className="p-2 text-center text-xs text-[#5C7271]">
                                    Evidence {index + 1}
                                  </p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                              No evidence files were attached to this report.
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* FINAL ACTION */}
              <section className="rounded-xl border border-[#D5E9E8] bg-white p-5">
                <h3 className="font-semibold text-[#2B6166]">
                  Central Admin action
                </h3>

                {selectedClaim.status === "completed" ||
                selectedClaim.caseId?.status === "reunited" ? (
                  <div className="mt-3 rounded-lg bg-green-50 p-4 text-sm font-semibold text-green-800">
                    ✓ This elderly person has already been reunited with family.
                  </div>
                ) : selectedClaim.status === "approved" &&
                  selectedClaim.caseId?.status === "family_verified" ? (
                  <div className="mt-3">
                    <p className="text-sm text-[#5C7271]">
                      The NGO verification process is complete. You can now confirm the final handover.
                    </p>

                    <button
                      onClick={() => reuniteCase(selectedClaim)}
                      disabled={reuniting}
                      className="mt-4 rounded-xl bg-[#2B6166] px-6 py-3 font-semibold text-white hover:bg-[#1F4E53] disabled:opacity-50"
                    >
                      {reuniting ? "Processing..." : "Confirm reunification"}
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
                    Final reunification is unavailable. Wait for the NGO Volunteer and NGO Admin verification process to be completed.
                  </p>
                )}
              </section>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

const Detail = ({ label, value }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-wide text-[#8CA4A3]">
      {label}
    </p>
    <p className="mt-1 break-words text-sm text-[#2A5357]">
      {value ?? "Not available"}
    </p>
  </div>
);

export default AdminClaims;
