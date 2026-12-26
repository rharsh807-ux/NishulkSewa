import { useEffect, useState, useMemo } from "react";
import { SERVER_URL } from "../services/config";
import { Link } from "react-router-dom";
import API from "../services/api";
import CaseTimeline from "../components/CaseTimeline";
import {
  LocationPinIcon,
  UserIcon,
  ArrowRightIcon,
  ExternalLinkIcon,
  CheckIcon,
  XIcon,
} from "../components/Icons";

const getStatusBadge = (status) => {
  switch (status?.toLowerCase()) {
    case "assigned":
      return {
        label: "En Route",
        classes: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
      };
    case "reached":
      return {
        label: "On Site",
        classes: "bg-[#F3E8FF] text-[#6B21A8] border-[#E9D5FF]",
      };
    case "sheltered":
      return {
        label: "Sheltered",
        classes: "bg-[#E7EFF0] text-[#1F6268] border-[#C9DADC]",
      };
    case "family_verified":
      return {
        label: "Family Verified",
        classes: "bg-[#FEF9C3] text-[#854D0E] border-[#FEF08A]",
      };
    case "reunited":
      return {
        label: "Reunited",
        classes: "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]",
      };
    default:
      return {
        label: status?.replace(/_/g, " ") || "Active",
        classes: "bg-[#F0F7F7] text-[#5B706F] border-[#D5E9E8]",
      };
  }
};

const VolunteerCases = () => {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedElderDetail, setSelectedElderDetail] = useState(null);
  const [shelterFilter, setShelterFilter] = useState("all");

  const fetchCases = async () => {
    try {
      const res = await API.get("/cases/volunteer");
      setCases(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    return photo.startsWith("http")
      ? photo
      : `${SERVER_URL}/${photo.replace(/^\/+/, "")}`;
  };

  // EN ROUTE CASES (DESTINATION NOT REACHED YET) - ENLARGED CARDS
  const enRouteCases = useMemo(() => {
    return cases.filter((c) => c.status === "assigned" && !c.reachedAt);
  }, [cases]);

  // ON SITE CASES
  const onSiteCases = useMemo(() => {
    return cases.filter((c) => c.status === "assigned" && c.reachedAt);
  }, [cases]);

  // SHELTERED & REUNITED CASES - SMALL COMPACT BOXES
  const shelteredAndReunitedCases = useMemo(() => {
    return cases.filter((c) =>
      ["sheltered", "family_verified", "reunited"].includes(c.status?.toLowerCase())
    );
  }, [cases]);

  const filteredSmallBoxes = useMemo(() => {
    if (shelterFilter === "all") return shelteredAndReunitedCases;
    return shelteredAndReunitedCases.filter(
      (c) => c.status?.toLowerCase() === shelterFilter.toLowerCase()
    );
  }, [shelteredAndReunitedCases, shelterFilter]);

  return (
    <div className="min-h-screen bg-[#F0F7F7] text-[#1A3437]">
      {/* HEADER */}
      <header className="bg-white border-b border-[#D5E9E8] px-6 py-5 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="text-xs font-bold text-[#5B706F] hover:text-[#1A3437] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D5E9E8] hover:bg-[#F0F7F7] transition"
            >
              ← Back to Dashboard
            </Link>
            <h1 className="font-serif text-2xl font-bold text-[#1A3437]">
              My Assigned Rescues
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1 rounded-full bg-[#E7EFF0] text-[#1F6268] border border-[#C9DADC] text-xs font-bold">
              {cases.length} Total Case{cases.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 md:p-8 space-y-10">
        {loading ? (
          <div className="text-center py-24 text-[#5B706F]">
            <p className="font-serif text-xl">Loading your assigned cases...</p>
          </div>
        ) : cases.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-12 text-center max-w-md mx-auto shadow-soft my-12">
            <h3 className="font-serif text-xl font-bold text-[#1A3437]">
              No Assigned Cases
            </h3>
            <p className="text-xs text-[#5B706F] mt-2">
              You haven't accepted any rescue cases yet. Check nearby cases to start helping.
            </p>
            <Link
              to="/nearby-cases"
              className="mt-6 inline-block bg-[#9C5B0D] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#9C5B0D] transition shadow-soft"
            >
              Browse Nearby Cases
            </Link>
          </div>
        ) : (
          <>
            {/* ========================================================
                SECTION 1: EN ROUTE (DESTINATION NOT REACHED YET)
                Only these cases are displayed ENLARGED!
            ======================================================== */}
            <section>
              <div className="mb-5">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] animate-ping" />
                  <h2 className="font-serif text-2xl font-bold text-[#1A3437]">
                    En Route Rescues (Pending Arrival)
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-bold">
                    {enRouteCases.length} Active
                  </span>
                </div>
                <p className="text-xs text-[#5B706F] mt-0.5">
                  Rescues where you have not reached the elder's destination yet.
                </p>
              </div>

              {enRouteCases.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#D5E9E8] p-6 text-center text-xs text-[#5B706F]">
                  No pending en-route rescues at this moment. All assigned elders have been reached or sheltered.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {enRouteCases.map((item) => (
                    <div
                      key={item._id}
                      className="bg-white rounded-3xl border-2 border-[#D97706]/40 shadow-soft overflow-hidden flex flex-col hover:shadow-card transition duration-300"
                    >
                      <div className="w-full aspect-[16/10] bg-[#E1EFEE] overflow-hidden relative">
                        {getPhotoUrl(item.elderlyPhoto) ? (
                          <img
                            src={getPhotoUrl(item.elderlyPhoto)}
                            alt={item.name || "Elder"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#8CA4A3]">
                            <UserIcon className="w-12 h-12" />
                          </div>
                        )}

                        <div className="absolute top-3 left-3">
                          <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] shadow-sm flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#D97706] animate-pulse" />
                            En Route
                          </span>
                        </div>
                      </div>

                      <div className="p-5 flex flex-col flex-1">
                        <h3 className="font-serif text-xl font-bold text-[#1A3437]">
                          {item.name || "Unidentified Elder"}
                        </h3>
                        <p className="text-xs text-[#5B706F] mt-0.5">
                          Approx. {item.approximateAge || "Unknown"} years · {item.gender || "Not specified"}
                        </p>

                        <div className="mt-3 pt-3 border-t border-[#E1EFEE] text-xs text-[#2F3C3B] space-y-1.5">
                          <div className="flex items-start gap-1.5">
                            <LocationPinIcon className="w-4 h-4 text-[#9C5B0D] shrink-0 mt-0.5" />
                            <span className="font-medium line-clamp-2">{item.foundLocation || "Location unspecified"}</span>
                          </div>

                          {item.specialMarks && (
                            <p className="text-xs text-[#5B706F] line-clamp-2 bg-[#F5FAFA] p-2 rounded-xl mt-1">
                              Marks: {item.specialMarks}
                            </p>
                          )}
                        </div>

                        <div className="mt-auto pt-5">
                          <Link
                            to="/dashboard"
                            className="w-full bg-[#D97706] hover:bg-[#B45309] text-white py-2.5 rounded-2xl text-xs font-bold transition text-center block shadow-soft"
                          >
                            Open in Dashboard to Confirm Arrival
                          </Link>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* ========================================================
                SECTION 2: SHELTERED & REUNITED CASES (SMALL BOXES)
                Displayed in compact small boxes!
            ======================================================== */}
            <section className="pt-4 border-t border-[#D5E9E8]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#1A3437]">
                    Sheltered & Reunited Cases
                  </h2>
                  <p className="text-xs text-[#5B706F] mt-0.5">
                    Cases currently safe in shelters or happily reunited with their families
                  </p>
                </div>

                {/* FILTER PILLS */}
                <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-[#D5E9E8]">
                  {[
                    { id: "all", label: `All (${shelteredAndReunitedCases.length})` },
                    { id: "sheltered", label: `Sheltered (${shelteredAndReunitedCases.filter(c => c.status === "sheltered").length})` },
                    { id: "reunited", label: `Reunited (${shelteredAndReunitedCases.filter(c => c.status === "reunited").length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setShelterFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        shelterFilter === tab.id
                          ? "bg-[#2B6166] text-white shadow-soft"
                          : "text-[#5B706F] hover:text-[#1A3437]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredSmallBoxes.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#D5E9E8] p-6 text-center text-xs text-[#5B706F]">
                  No sheltered or reunited cases found.
                </div>
              ) : (
                /* COMPACT SMALL BOXES GRID */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                  {filteredSmallBoxes.map((item) => {
                    const badge = getStatusBadge(item.status);
                    return (
                      <div
                        key={item._id}
                        onClick={() => setSelectedElderDetail(item)}
                        className="bg-white rounded-2xl border border-[#D5E9E8] p-3 hover:border-[#2B6166]/50 hover:shadow-soft transition-all duration-200 cursor-pointer flex items-center gap-3 group"
                      >
                        {/* SMALL THUMBNAIL */}
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#E1EFEE] shrink-0 border border-[#D5E9E8]">
                          {getPhotoUrl(item.elderlyPhoto) ? (
                            <img
                              src={getPhotoUrl(item.elderlyPhoto)}
                              alt={item.name || "Elder"}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#5B706F]">
                              <UserIcon className="w-6 h-6" />
                            </div>
                          )}
                        </div>

                        {/* COMPACT DETAILS */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <h4 className="font-serif font-bold text-sm text-[#1A3437] truncate group-hover:text-[#2B6166] transition">
                              {item.name || "Unidentified"}
                            </h4>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.classes}`}>
                              {badge.label}
                            </span>
                          </div>

                          <p className="text-[11px] text-[#5B706F] mt-0.5 truncate">
                            Age: {item.approximateAge || "Unknown"} · {item.gender || "—"}
                          </p>

                          <p className="text-[11px] text-[#2F3C3B] truncate flex items-center gap-1 mt-1">
                            <LocationPinIcon className="w-3 h-3 text-[#9C5B0D] shrink-0" />
                            <span className="truncate">{item.foundLocation || "Location recorded"}</span>
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* MODAL: VIEW FULL DETAILS WHEN CLICKING A SMALL BOX */}
      {selectedElderDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl border border-[#D5E9E8] shadow-card max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-[#D5E9E8] flex items-center justify-between bg-[#FFFFFF]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2B6166]">
                Case Details
              </span>
              <button
                onClick={() => setSelectedElderDetail(null)}
                className="p-1.5 rounded-full hover:bg-[#F0F7F7] text-[#5B706F] transition"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#E1EFEE] shrink-0 border border-[#D5E9E8]">
                  {getPhotoUrl(selectedElderDetail.elderlyPhoto) ? (
                    <img
                      src={getPhotoUrl(selectedElderDetail.elderlyPhoto)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#5B706F]">
                      <UserIcon className="w-8 h-8" />
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#1A3437]">
                    {selectedElderDetail.name || "Unidentified Elder"}
                  </h3>
                  <p className="text-xs text-[#5B706F] mt-0.5">
                    Approx. {selectedElderDetail.approximateAge || "Unknown"} years · {selectedElderDetail.gender || "Not specified"}
                  </p>
                  <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadge(selectedElderDetail.status).classes}`}>
                    {getStatusBadge(selectedElderDetail.status).label}
                  </span>
                </div>
              </div>

              <div className="bg-[#F0F7F7] p-4 rounded-2xl space-y-2 text-xs text-[#2F3C3B]">
                <p>
                  <strong className="text-[#1A3437]">Found Location:</strong>{" "}
                  {selectedElderDetail.foundLocation || "Not specified"}
                </p>
                {selectedElderDetail.specialMarks && (
                  <p>
                    <strong className="text-[#1A3437]">Identifying Marks / Clothes:</strong>{" "}
                    {selectedElderDetail.specialMarks}
                  </p>
                )}
                {selectedElderDetail.description && (
                  <p>
                    <strong className="text-[#1A3437]">Description:</strong>{" "}
                    {selectedElderDetail.description}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <CaseTimeline caseData={selectedElderDetail} />
              </div>
            </div>

            <div className="p-4 border-t border-[#D5E9E8] bg-[#FFFFFF] text-right">
              <button
                onClick={() => setSelectedElderDetail(null)}
                className="px-5 py-2 rounded-xl bg-[#2B6166] text-white text-xs font-bold hover:bg-[#1B4447] transition"
              >
                Close View
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VolunteerCases;
