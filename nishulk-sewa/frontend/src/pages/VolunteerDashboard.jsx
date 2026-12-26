import { useEffect, useState, useMemo } from "react";
import { SERVER_URL } from "../services/config";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import socket from "../services/socket";
import LocationTracker from "../components/LocationTracker";
import CaseTimeline from "../components/CaseTimeline";
import { useNotification } from "../context/NotificationContext";
import {
  HeartIcon,
  LocationPinIcon,
  UserIcon,
  PhoneIcon,
  HomeIcon,
  CheckIcon,
  AlertCircleIcon,
  ExternalLinkIcon,
  XIcon,
} from "../components/Icons";

const getStatusBadge = (status) => {
  switch (status?.toLowerCase()) {
    case "assigned":
      return {
        label: "En Route",
        classes: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]",
        dot: "bg-[#D97706]",
      };
    case "reached":
      return {
        label: "On Site",
        classes: "bg-[#F3E8FF] text-[#6B21A8] border-[#E9D5FF]",
        dot: "bg-[#9333EA]",
      };
    case "sheltered":
      return {
        label: "Sheltered",
        classes: "bg-[#E7EFF0] text-[#1F6268] border-[#C9DADC]",
        dot: "bg-[#2B6166]",
      };
    case "family_verified":
      return {
        label: "Family Verified",
        classes: "bg-[#FEF9C3] text-[#854D0E] border-[#FEF08A]",
        dot: "bg-[#CA8A04]",
      };
    case "reunited":
      return {
        label: "Reunited",
        classes: "bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]",
        dot: "bg-[#16A34A]",
      };
    default:
      return {
        label: status?.replace(/_/g, " ") || "Active",
        classes: "bg-[#F0F7F7] text-[#5B706F] border-[#D5E9E8]",
        dot: "bg-[#5B706F]",
      };
  }
};

const VolunteerDashboard = () => {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nearbyCount, setNearbyCount] = useState(0);

  const [nearbyShelters, setNearbyShelters] = useState({});
  const [selectedShelters, setSelectedShelters] = useState({});
  const [loadingShelters, setLoadingShelters] = useState({});
  const [assigningShelters, setAssigningShelters] = useState({});

  // Compact modal for viewing sheltered/reunited elder details
  const [selectedElderDetail, setSelectedElderDetail] = useState(null);
  const [shelterFilter, setShelterFilter] = useState("all");

  const navigate = useNavigate();
  const { notifySuccess, notifyError, notifyAlert, notifyUrgent } = useNotification();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // FETCH VOLUNTEER CASES
  const fetchVolunteerCases = async () => {
    try {
      const res = await API.get("/cases/volunteer");
      setCases(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNearbyCases = async () => {
    try {
      const res = await API.get("/cases/unclaimed");
      const nearbyCases = Array.isArray(res.data) ? res.data : (res.data.cases || []);
      setNearbyCount(res.data.count ?? nearbyCases.length);
      return nearbyCases;
    } catch (error) {
      console.error(
        "Fetch nearby cases error:",
        error.response?.data || error.message
      );
      return [];
    }
  };

  // FETCH NEARBY VERIFIED SHELTERS
  const fetchNearbyShelters = async (item) => {
    try {
      setLoadingShelters((prev) => ({
        ...prev,
        [item._id]: true,
      }));

      const res = await API.get(
        `/shelters/nearby?latitude=${item.latitude}&longitude=${item.longitude}&radius=10`
      );

      setNearbyShelters((prev) => ({
        ...prev,
        [item._id]: res.data,
      }));

      if (res.data.length === 0) {
        notifyAlert("No verified shelters found within 10 km.", "Shelter Search");
      }
    } catch (error) {
      console.error(error);
      notifyError(
        error.response?.data?.message || "Failed to fetch nearby shelters."
      );
    } finally {
      setLoadingShelters((prev) => ({
        ...prev,
        [item._id]: false,
      }));
    }
  };

  // ASSIGN SHELTER AND UPDATE CASE STATUS
  const assignShelterToCase = async (caseId) => {
    const shelterId = selectedShelters[caseId];

    if (!shelterId) {
      notifyAlert("Please select a shelter from the list first.", "Shelter Required");
      return;
    }

    try {
      setAssigningShelters((prev) => ({
        ...prev,
        [caseId]: true,
      }));

      // STEP 1: Assign selected shelter
      await API.put(`/cases/${caseId}/shelter`, { shelterId });

      // STEP 2: Move case to sheltered status
      await API.put(`/cases/status/${caseId}`, { status: "sheltered" });

      notifySuccess("Shelter assigned and case updated successfully!", "Shelter Placement Confirmed");

      setSelectedShelters((prev) => ({
        ...prev,
        [caseId]: "",
      }));

      await fetchVolunteerCases();
    } catch (error) {
      console.error(error);
      notifyError(
        error.response?.data?.message || "Failed to assign shelter."
      );
      await fetchVolunteerCases();
    } finally {
      setAssigningShelters((prev) => ({
        ...prev,
        [caseId]: false,
      }));
    }
  };

  // SOCKET EVENTS
  useEffect(() => {
    fetchVolunteerCases();
    fetchNearbyCases();
    const nearbyRefresh = setInterval(() => {
      fetchNearbyCases();
    }, 15000);

    socket.on("newNearbyCase", async (newCase) => {
      await fetchNearbyCases();
      notifyUrgent(
        `Elder reported in distress nearby!\nLocation: ${newCase.foundLocation || "Nearby territory"}`,
        "🚨 Urgent Nearby Rescue Alert"
      );
    });

    socket.on("statusUpdated", () => fetchVolunteerCases());
    socket.on("caseAccepted", () => fetchVolunteerCases());
    socket.on("caseReached", () => fetchVolunteerCases());

    return () => {
      socket.off("newNearbyCase");
      socket.off("statusUpdated");
      socket.off("caseAccepted");
      socket.off("caseReached");
      clearInterval(nearbyRefresh);
    };
  }, []);

  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    return photo.startsWith("http")
      ? photo
      : `${SERVER_URL}/${photo.replace(/^\/+/, "")}`;
  };

  // ========================================================
  // CATEGORIZATION:
  // 1. En Route (Volunteer hasn't reached destination yet)
  // 2. On Site (Volunteer reached destination, awaiting shelter)
  // 3. Sheltered & Reunited (In different section as small boxes)
  // ========================================================
  const enRouteCases = useMemo(() => {
    return cases.filter((c) => c.status === "assigned" && !c.reachedAt);
  }, [cases]);

  const onSiteCases = useMemo(() => {
    return cases.filter((c) => c.status === "assigned" && c.reachedAt);
  }, [cases]);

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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F0F7F7] flex items-center justify-center text-[#1A3437]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#2B6166]/20 border-t-[#2B6166] rounded-full animate-spin mx-auto mb-4" />
          <p className="font-serif text-xl font-bold">Loading Volunteer Workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F0F7F7] text-[#1A3437]">
      {/* HIDDEN BACKGROUND LOCATION TRACKER */}
      <LocationTracker />

      {/* TOP HEADER */}
      <header className="bg-white border-b border-[#D5E9E8] px-6 py-4 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="w-12 h-12 rounded-2xl bg-white p-1 shadow-soft border border-[#D5E9E8] flex items-center justify-center shrink-0">
              <img
                src="/logo.png"
                alt="Nishulk Sewa Logo"
                className="w-full h-full object-contain"
              />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl font-bold text-[#1A3437]">
                  Volunteer Operations
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E7EFF0] text-[#1F6268] text-[11px] font-bold">
                  <span className="w-2 h-2 rounded-full bg-[#2B6166] animate-pulse" />
                  Live GPS Active
                </span>
              </div>
              <p className="text-xs text-[#5B706F]">
                Welcome back, <strong>{user.name || "Volunteer"}</strong> · On active community duty
              </p>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/my-cases"
              className="px-4 py-2 rounded-xl border border-[#D5E9E8] bg-[#FFFFFF] text-xs font-bold text-[#455655] hover:bg-[#F0F7F7] transition"
            >
              My Cases
            </Link>

            <Link
              to="/nearby-cases"
              className="relative px-4 py-2 rounded-xl bg-[#9C5B0D] hover:bg-[#9C5B0D] text-white text-xs font-bold shadow-soft transition flex items-center gap-1.5"
            >
              <span>Nearby Unclaimed</span>
              {nearbyCount > 0 && (
                <span className="bg-white text-[#9C5B0D] text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                  {nearbyCount}
                </span>
              )}
            </Link>

            <Link
              to="/my-performance"
              className="px-4 py-2 rounded-xl border border-[#D5E9E8] bg-[#FFFFFF] text-xs font-bold text-[#455655] hover:bg-[#F0F7F7] transition"
            >
              My Impact
            </Link>

            <Link
              to="/volunteer-map"
              className="px-4 py-2 rounded-xl bg-[#2B6166] hover:bg-[#1B4447] text-white text-xs font-bold shadow-soft transition"
            >
              Live Map
            </Link>

            <button
              onClick={handleLogout}
              className="text-xs font-bold text-[#5B706F] hover:text-[#9C5B0D] px-3 py-2 rounded-xl transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 md:p-8 space-y-10">
        {/* STATS OVERVIEW CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-6 shadow-soft">
            <span className="text-xs font-bold text-[#D97706] uppercase tracking-wider">
              En Route (Pending Arrival)
            </span>
            <p className="font-serif text-3xl font-bold text-[#D97706] mt-1.5">
              {enRouteCases.length}
            </p>
            <p className="text-xs text-[#718C8B] mt-0.5">Destinations not reached yet</p>
          </div>

          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-6 shadow-soft">
            <span className="text-xs font-bold text-[#2B6166] uppercase tracking-wider">
              Safely Sheltered
            </span>
            <p className="font-serif text-3xl font-bold text-[#2B6166] mt-1.5">
              {cases.filter((c) => c.status === "sheltered").length}
            </p>
            <p className="text-xs text-[#718C8B] mt-0.5">In partner shelter homes</p>
          </div>

          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-6 shadow-soft">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">
              Reunited with Family
            </span>
            <p className="font-serif text-3xl font-bold text-[#166534] mt-1.5">
              {cases.filter((c) => c.status === "reunited").length}
            </p>
            <p className="text-xs text-[#718C8B] mt-0.5">Joyous reunions celebrated</p>
          </div>
        </div>

        {/* ========================================================
            SECTION 1: EN ROUTE (DESTINATION NOT REACHED YET)
            These are the ENLARGED prominent cards!
        ======================================================== */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] animate-ping" />
                <h2 className="font-serif text-2xl font-bold text-[#1A3437]">
                  Active Missions: En Route to Destination
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-bold">
                  {enRouteCases.length} Pending Arrival
                </span>
              </div>
              <p className="text-xs text-[#5B706F] mt-1">
                Elders you are currently navigating towards. Confirm your arrival once you reach the location.
              </p>
            </div>
          </div>

          {enRouteCases.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#D5E9E8] p-8 text-center max-w-lg mx-auto shadow-soft">
              <div className="w-12 h-12 rounded-full bg-[#E7EFF0] text-[#2B6166] flex items-center justify-center mx-auto mb-3">
                <CheckIcon className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-[#1A3437]">
                No Elders Waiting for Arrival
              </h3>
              <p className="text-xs text-[#5B706F] mt-1">
                You have reached all assigned rescue locations. Check below for sheltered records or view nearby alerts.
              </p>
              <Link
                to="/nearby-cases"
                className="mt-4 inline-block bg-[#9C5B0D] hover:bg-[#9C5B0D] text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-soft transition"
              >
                Scan Nearby Unclaimed Cases ({nearbyCount})
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {enRouteCases.map((item) => (
                <div
                  key={item._id}
                  className="bg-white rounded-3xl border-2 border-[#D97706]/40 shadow-soft overflow-hidden flex flex-col hover:shadow-card transition duration-300"
                >
                  {/* PHOTO */}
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
                        Destination Not Reached
                      </span>
                    </div>
                  </div>

                  {/* DETAILS */}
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

                    {/* MAP LINK */}
                    {item.latitude != null && item.longitude != null && (
                      <a
                        href={`https://www.google.com/maps?q=${item.latitude},${item.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B6166] hover:text-[#1A3437] mt-3"
                      >
                        <ExternalLinkIcon className="w-3.5 h-3.5 text-[#2B6166]" />
                        <span>Navigate via Google Maps</span>
                      </a>
                    )}

                    {/* PRIMARY ACTION BUTTON */}
                    <div className="mt-auto pt-5">
                      <button
                        onClick={async () => {
                          try {
                            await API.put(`/cases/reached/${item._id}`);
                            notifySuccess("Arrival on site confirmed! You can now arrange verified shelter placement.", "Arrival Logged");
                            fetchVolunteerCases();
                          } catch (error) {
                            console.error(error);
                            notifyError("Failed to confirm arrival. Please check your connection and try again.");
                          }
                        }}
                        className="w-full bg-[#D97706] hover:bg-[#B45309] text-white py-3 px-4 rounded-2xl text-xs font-bold shadow-soft transition flex items-center justify-center gap-2"
                      >
                        <LocationPinIcon className="w-4 h-4" />
                        <span>Confirm Reached Destination</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ========================================================
            SECTION 1.5: ON-SITE RESCUES (ARRIVED, SHELTER NEEDED)
        ======================================================== */}
        {onSiteCases.length > 0 && (
          <section className="bg-[#FFFFFF] rounded-3xl border border-[#D5E9E8] p-6 md:p-8 shadow-soft">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-2.5 h-2.5 rounded-full bg-[#6B21A8]" />
              <h2 className="font-serif text-xl font-bold text-[#1A3437]">
                Arrived On-Site: Assign Verified Shelter
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-[#F3E8FF] text-[#6B21A8] text-xs font-bold">
                {onSiteCases.length} Awaiting Shelter
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {onSiteCases.map((item) => (
                <div key={item._id} className="bg-white rounded-2xl border border-[#D5E9E8] p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#E1EFEE] shrink-0">
                        {getPhotoUrl(item.elderlyPhoto) ? (
                          <img src={getPhotoUrl(item.elderlyPhoto)} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#5B706F]">
                            <UserIcon className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div>
                        <h4 className="font-serif text-base font-bold text-[#1A3437]">
                          {item.name || "Unidentified Elder"}
                        </h4>
                        <p className="text-xs text-[#5B706F]">
                          Reached on site · {item.foundLocation}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => fetchNearbyShelters(item)}
                      disabled={loadingShelters[item._id]}
                      className="w-full mt-2 bg-[#2B6166] hover:bg-[#1B4447] text-white py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5"
                    >
                      <HomeIcon className="w-3.5 h-3.5" />
                      <span>{loadingShelters[item._id] ? "Searching Shelters..." : "Find Nearby Shelters"}</span>
                    </button>

                    {nearbyShelters[item._id] && (
                      <div className="mt-3 space-y-2">
                        {nearbyShelters[item._id].length === 0 ? (
                          <p className="text-xs text-red-600">No verified shelters found within 10 km.</p>
                        ) : (
                          <>
                            <select
                              value={selectedShelters[item._id] || ""}
                              onChange={(e) =>
                                setSelectedShelters((prev) => ({
                                  ...prev,
                                  [item._id]: e.target.value,
                                }))
                              }
                              className="w-full p-2 rounded-xl bg-[#F0F7F7] border border-[#D5E9E8] text-xs text-[#1A3437]"
                            >
                              <option value="">Choose shelter facility...</option>
                              {nearbyShelters[item._id].map((shelter) => (
                                <option key={shelter._id} value={shelter._id} disabled={shelter.availableBeds <= 0}>
                                  {shelter.name} ({shelter.distance} km) - {shelter.availableBeds} beds
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => assignShelterToCase(item._id)}
                              disabled={!selectedShelters[item._id] || assigningShelters[item._id]}
                              className="w-full bg-[#1F6268] hover:bg-[#1A3437] disabled:opacity-50 text-white py-2 rounded-xl text-xs font-bold transition"
                            >
                              {assigningShelters[item._id] ? "Transferring..." : "Confirm Shelter Placement"}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================================
            SECTION 2: SHELTERED & REUNITED CASES (COMPACT SMALL BOXES)
            As requested: "otherwise it should be in different section
            in a small box like cases that are sheltered, reunited"
        ======================================================== */}
        <section className="pt-4 border-t border-[#D5E9E8]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#1A3437]">
                Sheltered & Reunited Cases
              </h2>
              <p className="text-xs text-[#5B706F] mt-0.5">
                Elders safely housed in shelters or joyfully reunited with their families
              </p>
            </div>

            {/* FILTER PILLS */}
            <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-[#D5E9E8] self-start sm:self-auto">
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
            <div className="bg-white rounded-3xl border border-[#D5E9E8] p-8 text-center text-xs text-[#5B706F]">
              No cases matching this category.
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
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#E1EFEE] shrink-0 border border-[#D5E9E8] relative">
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
      </main>

      {/* MODAL: VIEW FULL DETAILS WHEN CLICKING A SMALL BOX */}
      {selectedElderDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl border border-[#D5E9E8] shadow-card max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* MODAL HEADER */}
            <div className="p-5 border-b border-[#D5E9E8] flex items-center justify-between bg-[#FFFFFF]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#2B6166]">
                  Case Archive Details
                </span>
              </div>
              <button
                onClick={() => setSelectedElderDetail(null)}
                className="p-1.5 rounded-full hover:bg-[#F0F7F7] text-[#5B706F] transition"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {/* MODAL BODY */}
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

              {/* TIMELINE IN MODAL */}
              <div className="pt-2">
                <CaseTimeline caseData={selectedElderDetail} />
              </div>
            </div>

            {/* MODAL FOOTER */}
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

export default VolunteerDashboard;
