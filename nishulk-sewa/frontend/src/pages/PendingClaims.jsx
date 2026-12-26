
import { useEffect, useMemo, useState } from "react";
import { SERVER_URL } from "../services/config";
import { useNavigate } from "react-router-dom";

import API from "../services/api";
import AdminSidebar from "../components/AdminSidebar";


const getDaysWaiting = (createdAt) => {
  if (!createdAt) return 0;

  return Math.max(
    0,
    Math.floor(
      (Date.now() - new Date(createdAt).getTime()) /
        (1000 * 60 * 60 * 24)
    )
  );
};

const getPriority = (days) => {
  if (days >= 3) {
    return {
      label: "Needs attention",
      className: "bg-red-50 text-red-700",
      dot: "bg-red-500",
    };
  }

  if (days >= 1) {
    return {
      label: "Waiting",
      className: "bg-amber-50 text-amber-700",
      dot: "bg-amber-500",
    };
  }

  return {
    label: "Recently sheltered",
    className: "bg-green-50 text-green-700",
    dot: "bg-green-500",
  };
};

const getPhotoUrl = (photo) => {
  if (!photo) return null;

  if (photo.startsWith("http")) return photo;

  return `${SERVER_URL}/${photo.replace(/^\/+/, "")}`;
};

const PendingClaims = () => {
  const navigate = useNavigate();

  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedCase, setSelectedCase] = useState(null);

  const fetchCases = async () => {
    try {
      setError("");

      const res = await API.get("/admin/awaiting-claims");

      setCases(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch Awaiting Claims Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load waiting cases."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const waitingCases = useMemo(() => {
    return cases
      .map((item) => ({
        ...item,
        daysWaiting: getDaysWaiting(item.createdAt),
      }))
      .filter((item) => {
        const shelter = item.shelterAssigned || {};

        const searchText = [
          item.name,
          item.foundLocation,
          item.gender,
          shelter.name,
          shelter.address,
          shelter.ngoId?.organizationName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesSearch = searchText.includes(
          search.toLowerCase()
        );

        const matchesFilter =
          filter === "all" ||
          (filter === "urgent" && item.daysWaiting >= 3) ||
          (filter === "recent" && item.daysWaiting < 3);

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => b.daysWaiting - a.daysWaiting);
  }, [cases, search, filter]);

  const totalWaiting = cases.length;

  const urgentCases = cases.filter(
    (item) => getDaysWaiting(item.createdAt) >= 3
  ).length;

  const averageWaiting = totalWaiting
    ? Math.round(
        cases.reduce(
          (total, item) => total + getDaysWaiting(item.createdAt),
          0
        ) / totalWaiting
      )
    : 0;

  const openCase = (item) => {
    setSelectedCase(item);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeCase = () => {
    setSelectedCase(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[#EDF6F5]">
        <AdminSidebar />
        <main className="flex-1 p-8">
          <p className="text-[#667F7E]">Loading family waiting list...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#EDF6F5]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 p-5 md:p-8">

        {selectedCase ? (
          <CaseDetails
            item={selectedCase}
            onBack={closeCase}
          />
        ) : (
          <>
            {/* HEADER */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-[0.18em] text-[#9C5B0D]">
                  NISHULK SEWA / ADMINISTRATION
                </p>

                <h1 className="mt-2 text-3xl font-semibold text-[#204144]">
                  Family Waiting List
                </h1>

                <p className="mt-2 text-sm text-[#708B8A]">
                  Keep track of elderly people waiting to be reunited with their families.
                </p>
              </div>

              <button
                onClick={fetchCases}
                className="rounded-xl bg-[#2B6166] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1F4E53]"
              >
                Refresh list
              </button>
            </div>

            {/* SUMMARY */}
            <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <SummaryCard
                label="People awaiting claims"
                value={totalWaiting}
                description="Currently sheltered cases"
                icon="♧"
              />

              <SummaryCard
                label="Needs attention"
                value={urgentCases}
                description="Waiting three or more days"
                icon="!"
              />

              <SummaryCard
                label="Average waiting time"
                value={`${averageWaiting} days`}
                description="Across all waiting cases"
                icon="◷"
              />
            </div>

            {/* SEARCH */}
            <div className="mb-6 flex flex-col gap-3 md:flex-row">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, location, shelter or NGO..."
                className="min-w-0 flex-1 rounded-xl border border-[#D2E5E4] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#4D989F]"
              />

              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="rounded-xl border border-[#D2E5E4] bg-white px-4 py-3 text-sm text-[#455756] outline-none"
              >
                <option value="all">All waiting cases</option>
                <option value="urgent">Needs attention</option>
                <option value="recent">Recently sheltered</option>
              </select>
            </div>

            {error && (
              <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
                <button
                  onClick={fetchCases}
                  className="ml-3 font-semibold underline"
                >
                  Try again
                </button>
              </div>
            )}

            {/* CASE GRID */}
            {waitingCases.length === 0 ? (
              <div className="rounded-2xl border border-[#D5E9E8] bg-white p-12 text-center">
                <div className="mb-3 text-4xl">♧</div>

                <h2 className="text-xl font-semibold text-[#204144]">
                  No waiting cases found
                </h2>

                <p className="mt-2 text-sm text-[#708B8A]">
                  There are no cases matching your current search or filter.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-[#708B8A]">
                    Showing <strong>{waitingCases.length}</strong> of{" "}
                    <strong>{totalWaiting}</strong> cases
                  </p>

                  <p className="text-xs text-[#8CA4A3]">
                    Longest waiting cases first
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {waitingCases.map((item) => (
                    <CaseCard
                      key={item._id}
                      item={item}
                      onClick={() => openCase(item)}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
};

/* SUMMARY CARD */
const SummaryCard = ({ label, value, description, icon }) => (
  <div className="rounded-2xl border border-[#D5E9E8] bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between">
      <p className="text-sm font-medium text-[#708B8A]">{label}</p>

      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F2F2] text-lg font-semibold text-[#9C5B0D]">
        {icon}
      </span>
    </div>

    <p className="mt-3 text-3xl font-semibold text-[#204144]">
      {value}
    </p>

    <p className="mt-1 text-xs text-[#8CA4A3]">{description}</p>
  </div>
);

/* CASE CARD */
const CaseCard = ({ item, onClick }) => {
  const shelter = item.shelterAssigned || {};
  const priority = getPriority(item.daysWaiting);
  const photo = getPhotoUrl(item.elderlyPhoto);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full overflow-hidden rounded-2xl border border-[#D5E9E8] bg-white text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#9DB1B3] hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#4D989F]"
    >
      <div className="relative h-48 overflow-hidden bg-[#DFEEED]">
        {photo ? (
          <img
            src={photo}
            alt={item.name || "Elderly person"}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-5xl text-[#8CA4A3]">
            ♧
          </div>
        )}

        <div className="absolute right-3 top-3">
          <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${priority.className}`}>
            {priority.label}
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#204144]">
              {item.name || "Unknown Elder"}
            </h2>

            <p className="mt-1 text-sm text-[#708B8A]">
              {item.approximateAge
                ? `${item.approximateAge} years`
                : "Age unavailable"}
              {" · "}
              {item.gender || "Gender unavailable"}
            </p>
          </div>

          <span className="text-xl text-[#9C5B0D] transition group-hover:translate-x-1">
            →
          </span>
        </div>

        <div className="mt-4 space-y-3 border-t border-[#DEEEED] pt-4">
          <InfoLine label="Found at" value={item.foundLocation} />

          <InfoLine
            label="Shelter"
            value={shelter.name || "Shelter information unavailable"}
          />

          <InfoLine
            label="NGO"
            value={
              shelter.ngoId?.organizationName ||
              shelter.ngoName ||
              "Not available"
            }
          />
        </div>

        <div className="mt-5 flex items-center justify-between rounded-xl bg-[#F0F7F7] p-3">
          <span className="text-xs font-medium text-[#708B8A]">
            Waiting period
          </span>

          <span className={`text-sm font-bold ${
            item.daysWaiting >= 3 ? "text-red-600" :
            item.daysWaiting >= 1 ? "text-amber-700" :
            "text-[#2B6166]"
          }`}>
            {item.daysWaiting} {item.daysWaiting === 1 ? "day" : "days"}
          </span>
        </div>

        <p className="mt-4 text-center text-sm font-semibold text-[#2B6166]">
          View case details →
        </p>
      </div>
    </button>
  );
};

/* DETAILS VIEW */
const CaseDetails = ({ item, onBack }) => {
  const shelter = item.shelterAssigned || {};
  const priority = getPriority(getDaysWaiting(item.createdAt));
  const photo = getPhotoUrl(item.elderlyPhoto);

  return (
    <div>
      <button
        onClick={onBack}
        className="mb-6 flex items-center gap-2 text-sm font-semibold text-[#2B6166] hover:text-[#9C5B0D]"
      >
        ← Back to waiting list
      </button>

      <div className="mb-7">
        <p className="text-xs font-bold tracking-[0.18em] text-[#9C5B0D]">
          CASE DETAILS / FAMILY WAITING LIST
        </p>

        <h1 className="mt-2 text-3xl font-semibold text-[#204144]">
          {item.name || "Unknown Elder"}
        </h1>

        <p className="mt-2 text-sm text-[#708B8A]">
          Review the shelter information and waiting details for this case.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">

        <div className="xl:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-[#D5E9E8] bg-white shadow-sm">
            {photo ? (
              <img
                src={photo}
                alt={item.name || "Elderly person"}
                className="h-80 w-full object-cover"
              />
            ) : (
              <div className="flex h-80 items-center justify-center bg-[#DFEEED] text-6xl text-[#8CA4A3]">
                ♧
              </div>
            )}

            <div className="p-5">
              <h2 className="text-xl font-semibold text-[#204144]">
                {item.name || "Unknown Elder"}
              </h2>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#E8F2F2] px-3 py-1 text-xs text-[#806B56]">
                  {item.approximateAge || "Age unknown"} years
                </span>

                <span className="rounded-full bg-[#E8F2F2] px-3 py-1 text-xs capitalize text-[#806B56]">
                  {item.gender || "Gender unknown"}
                </span>

                <span className={`rounded-full px-3 py-1 text-xs ${priority.className}`}>
                  {priority.label}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5 xl:col-span-3">

          <section className="rounded-2xl border border-[#D5E9E8] bg-white p-6">
            <h2 className="mb-5 text-lg font-semibold text-[#2B6166]">
              Personal and case information
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <Detail label="Full name" value={item.name} />
              <Detail label="Approximate age" value={item.approximateAge} />
              <Detail label="Gender" value={item.gender} />
              <Detail label="Case status" value={item.status} />
              <Detail label="Found location" value={item.foundLocation} />
              <Detail label="Date reported" value={
                item.createdAt
                  ? new Date(item.createdAt).toLocaleDateString("en-IN")
                  : "Not available"
              } />
            </div>

            {item.description && (
              <div className="mt-5 border-t border-[#DEEEED] pt-5">
                <Detail label="Description" value={item.description} />
              </div>
            )}

            {item.specialMarks && (
              <div className="mt-5">
                <Detail label="Identifying marks" value={item.specialMarks} />
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#D5E9E8] bg-white p-6">
            <h2 className="mb-5 text-lg font-semibold text-[#2B6166]">
              Shelter information
            </h2>

            <div className="grid gap-5 sm:grid-cols-2">
              <Detail label="Shelter name" value={shelter.name} />
              <Detail label="Contact" value={shelter.phone} />
              <Detail label="Address" value={shelter.address} />
              <Detail
                label="NGO"
                value={
                  shelter.ngoId?.organizationName ||
                  shelter.ngoName ||
                  "Not available"
                }
              />
              <Detail label="Available beds" value={shelter.availableBeds} />
              <Detail label="Total capacity" value={shelter.capacity} />
            </div>
          </section>

          <section className="rounded-2xl border border-[#D5E9E8] bg-white p-6">
            <h2 className="mb-4 text-lg font-semibold text-[#2B6166]">
              Waiting information
            </h2>

            <div className="rounded-xl bg-[#F0F7F7] p-5">
              <p className="text-sm text-[#708B8A]">
                Time since case registration
              </p>

              <p className="mt-2 text-3xl font-semibold text-[#204144]">
                {getDaysWaiting(item.createdAt)} days
              </p>

              <p className="mt-2 text-xs text-[#708B8A]">
                This is calculated from the case creation date, not the shelter arrival date.
              </p>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};

const InfoLine = ({ label, value }) => (
  <div>
    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8CA4A3]">
      {label}
    </p>
    <p className="mt-1 line-clamp-2 text-sm text-[#4E6261]">
      {value || "Not available"}
    </p>
  </div>
);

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

export default PendingClaims;
