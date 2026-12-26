
import { useEffect, useMemo, useState } from "react";
import { SERVER_URL } from "../services/config";
import { useNavigate, useSearchParams } from "react-router-dom";
import API from "../services/api";
import AdminSidebar from "../components/AdminSidebar";

const statusStyles = {
  unclaimed: "bg-[#F8EBD6] text-[#94652B]",
  assigned: "bg-[#E5EDF6] text-[#45698C]",
  sheltered: "bg-[#EEE8F5] text-[#765A94]",
  family_verified: "bg-[#E4EFF0] text-[#2E797F]",
  reunited: "bg-[#E2EEEF] text-[#25747B]",
};

const formatStatus = (status = "") =>
  status.replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());

const AdminCases = () => {
  const navigate = useNavigate();

  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState(
    searchParams.get("status") || "all"
  );

  const fetchCases = async () => {
    try {
      setError("");
      const response = await API.get("/admin/cases");
      setCases(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to fetch cases:", err);
      setError(err.response?.data?.message || "Unable to load cases.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const filteredCases = useMemo(() => {
    return cases.filter(item => {
      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      const query = search.trim().toLowerCase();

      const matchesSearch = !query || [
        item.name,
        item.foundLocation,
        item.reportedBy?.name,
        item.assignedVolunteer?.name,
      ].some(value => value?.toLowerCase().includes(query));

      return matchesStatus && matchesSearch;
    });
  }, [cases, search, statusFilter]);

  const counts = useMemo(() => ({
    total: cases.length,
    unclaimed: cases.filter(c => c.status === "unclaimed").length,
    reunited: cases.filter(c => c.status === "reunited").length,
  }), [cases]);

  const getPhoto = (item) => {
    if (!item.elderlyPhoto) return null;

    return item.elderlyPhoto.startsWith("http")
      ? item.elderlyPhoto
      : `${SERVER_URL}/${item.elderlyPhoto.replace(/^\/+/, "")}`;
  };

  return (
    <div className="flex min-h-screen bg-[#EBF4F4]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 px-5 py-8 md:px-9">

        {/* HEADER */}
        <header className="mb-8">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#9C5B0D]">
            Community care / Case records
          </p>

          <h1 className="font-serif text-4xl font-medium text-[#204144]">
            Case Management
          </h1>

          <p className="mt-2 text-sm text-[#667F7E]">
            Every report matters. Keep track of every rescue journey.
          </p>
        </header>

        {/* SUMMARY */}
        <div className="mb-8 grid grid-cols-3 gap-3 border-y border-[#C7DEDD] py-5 md:gap-6">
          <div>
            <p className="text-xs text-[#6A8583]">Total cases</p>
            <p className="mt-1 font-serif text-3xl text-[#204144]">
              {counts.total}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#6A8583]">Awaiting rescue</p>
            <p className="mt-1 font-serif text-3xl text-[#94652B]">
              {counts.unclaimed}
            </p>
          </div>

          <div>
            <p className="text-xs text-[#6A8583]">Families reunited</p>
            <p className="mt-1 font-serif text-3xl text-[#397C82]">
              {counts.reunited}
            </p>
          </div>
        </div>

        {/* SEARCH AND FILTER */}
        <div className="mb-8 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, location or volunteer..."
            className="min-w-0 flex-1 border-b border-[#BBCACA] bg-transparent px-1 py-3 text-sm outline-none focus:border-[#2B6166]"
          />

          <select
            value={statusFilter}
            onChange={e => {
              const value = e.target.value;
              setStatusFilter(value);

              if (value === "all") {
                setSearchParams({});
              } else {
                setSearchParams({ status: value });
              }
            }}
            className="rounded-lg border border-[#C7DEDD] bg-[#FFFFFF] px-4 py-3 text-sm text-[#295256] outline-none"
          >
            <option value="all">All statuses</option>
            <option value="unclaimed">Unclaimed</option>
            <option value="assigned">Assigned</option>
            <option value="sheltered">Sheltered</option>
            <option value="family_verified">Family verified</option>
            <option value="reunited">Reunited</option>
          </select>

          <button
            onClick={() => {
              setLoading(true);
              fetchCases();
            }}
            className="rounded-lg bg-[#2B6166] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#1F4E53]"
          >
            Refresh
          </button>
        </div>

        {/* CASE COLLECTION */}
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-serif text-2xl text-[#204144]">
            Reported cases
          </h2>

          <span className="text-xs text-[#6A8583]">
            {filteredCases.length} records
          </span>
        </div>

        {loading ? (
          <div className="py-20 text-center text-[#667F7E]">
            Loading case records...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
            {error}
            <button
              onClick={() => {
                setLoading(true);
                fetchCases();
              }}
              className="ml-3 underline"
            >
              Try again
            </button>
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="py-20 text-center">
            <h3 className="font-serif text-2xl text-[#204144]">
              No cases found
            </h3>
            <p className="mt-2 text-sm text-[#667F7E]">
              Try another search or status filter.
            </p>
          </div>
        ) : (
          <div className="space-y-8 pb-10">

            {/* Every group contains six cards: three columns, two rows */}
            {Array.from(
              { length: Math.ceil(filteredCases.length / 6) },
              (_, groupIndex) => {
                const group = filteredCases.slice(
                  groupIndex * 6,
                  groupIndex * 6 + 6
                );

                return (
                  <div
                    key={groupIndex}
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
                  >
                    {group.map(item => (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => navigate(`/admin/cases/${item._id}`)}
                        className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-3 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#4C979E] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#4C979E]"
                      >
                        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#DDEDEC]">
                          {getPhoto(item) ? (
                            <img
                              src={getPhoto(item)}
                              alt={item.name || "Reported elderly person"}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-[#799392]">
                              No photo
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="truncate font-serif text-lg font-medium text-[#204144]">
                              {item.name || "Unknown Elderly"}
                            </span>
                          </div>

                          <p className="text-xs text-[#667F7E]">
                            {item.approximateAge ?? "Age unknown"} years
                            {" · "}
                            {item.gender || "Gender unknown"}
                          </p>

                          <p className="mt-1 truncate text-xs text-[#667F7E]">
                            {item.foundLocation || "Location unavailable"}
                          </p>

                          <span className={`mt-2 inline-block rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyles[item.status] || "bg-gray-100 text-gray-600"}`}>
                            {formatStatus(item.status)}
                          </span>
                        </div>

                        <span className="shrink-0 text-lg text-[#9C5B0D] transition group-hover:translate-x-1 group-hover:text-[#2B6166]">
                          →
                        </span>
                      </button>
                    ))}
                  </div>
                );
              }
            )}

          </div>
        )}
      </main>
    </div>
  );
};

export default AdminCases;
