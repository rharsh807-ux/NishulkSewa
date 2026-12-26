import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import API from "../services/api";
import CaseCard from "../components/CaseCard";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import socket from "../services/socket";
import { SearchIcon, XIcon } from "../components/Icons";

const CASES_PER_PAGE = 9;

const PublicCases = () => {
  const [cases, setCases] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [genderFilter, setGenderFilter] = useState("all");

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // READ QUERY PARAMS IF ANY
  useEffect(() => {
    const urlStatus = searchParams.get("status");
    if (urlStatus) setStatusFilter(urlStatus);
    const urlQuery = searchParams.get("q");
    if (urlQuery) setSearch(urlQuery);
  }, [searchParams]);

  // FETCH CASES
  const fetchCases = useCallback(async () => {
    try {
      const res = await API.get("/cases");
      setCases(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error("Error fetching cases:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // SOCKET.IO AND INITIAL FETCH
  useEffect(() => {
    fetchCases();

    const handleNewCase = (newCase) => {
      setCases((prev) => [
        newCase,
        ...prev.filter((item) => item._id !== newCase._id),
      ]);
      setCurrentPage(1);
    };

    const handleCaseUpdate = (updatedCase) => {
      setCases((prev) =>
        prev.map((item) =>
          item._id === updatedCase._id ? updatedCase : item
        )
      );
    };

    socket.on("newCase", handleNewCase);
    socket.on("caseAccepted", handleCaseUpdate);
    socket.on("statusUpdated", handleCaseUpdate);

    return () => {
      socket.off("newCase", handleNewCase);
      socket.off("caseAccepted", handleCaseUpdate);
      socket.off("statusUpdated", handleCaseUpdate);
    };
  }, [fetchCases]);

  // FILTERED CASES
  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      // Status filter
      if (statusFilter !== "all" && item.status?.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }

      // Gender filter
      if (genderFilter !== "all" && item.gender?.toLowerCase() !== genderFilter.toLowerCase()) {
        return false;
      }

      // Search query
      if (search.trim()) {
        const query = search.trim().toLowerCase();
        const matchesName = item.name?.toLowerCase().includes(query);
        const matchesLocation = item.foundLocation?.toLowerCase().includes(query);
        const matchesMarks = item.specialMarks?.toLowerCase().includes(query);
        const matchesDesc = item.description?.toLowerCase().includes(query);
        return matchesName || matchesLocation || matchesMarks || matchesDesc;
      }

      return true;
    });
  }, [cases, search, statusFilter, genderFilter]);

  // PAGINATION
  const totalPages = Math.ceil(filteredCases.length / CASES_PER_PAGE);
  const startIndex = (currentPage - 1) * CASES_PER_PAGE;
  const displayedCases = filteredCases.slice(
    startIndex,
    startIndex + CASES_PER_PAGE
  );

  const changePage = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const statusOptions = [
    { id: "all", label: "All Cases" },
    { id: "unclaimed", label: "Awaiting Rescue" },
    { id: "sheltered", label: "In Safe Shelters" },
    { id: "family_verified", label: "Family Verified" },
    { id: "reunited", label: "Reunited" },
  ];

  const countFor = (id) =>
    id === "all"
      ? cases.length
      : cases.filter((item) => item.status?.toLowerCase() === id).length;

  const isFiltered = search || statusFilter !== "all" || genderFilter !== "all";

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setGenderFilter("all");
    setCurrentPage(1);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <section className="bg-river-mist">
        <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8 lg:pt-14">
          <p className="font-semibold text-river">Elder Directory</p>
          <h1 className="headline mt-1 text-4xl sm:text-[52px]">Find Lost & Sheltered Elders</h1>
          <p className="mt-4 max-w-3xl text-lg text-ink-soft">
            Every profile below represents an elder waiting to be identified or reunited. If you
            recognize someone or suspect they are your family member, click to submit a claim.
          </p>

          <div className="mt-8 flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Search elders"
                placeholder="Search by elder's name, city, clothes, identifying marks..."
                className="field pl-11 pr-12"
              />
              {search && (
                <button
                  onClick={() => {
                    setSearch("");
                    setCurrentPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute inset-y-1 right-1 flex w-10 items-center justify-center rounded-md text-ink-soft hover:bg-river-mist"
                >
                  <XIcon className="h-5 w-5" />
                </button>
              )}
            </div>
            <select
              value={genderFilter}
              onChange={(e) => {
                setGenderFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Gender"
              className="field md:w-48"
            >
              <option value="all">All Genders</option>
              <option value="male">Male Elders</option>
              <option value="female">Female Elders</option>
            </select>
            <button onClick={() => navigate("/report")} className="btn-marigold shrink-0">
              Report an Elder
            </button>
          </div>

          <div role="group" aria-label="Status" className="-mx-4 mt-7 flex gap-7 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {statusOptions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  setStatusFilter(opt.id);
                  setCurrentPage(1);
                }}
                aria-pressed={statusFilter === opt.id}
                className="shrink-0 border-b-[3px] border-transparent py-3 text-[17px] font-medium text-ink-soft transition-colors hover:text-river aria-pressed:border-river aria-pressed:text-ink"
              >
                {opt.label}
                {!loading && (
                  <span className="ml-1.5 font-normal text-ink-faint">{countFor(opt.id)}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <p aria-live="polite" className="text-ink-soft">
            {!loading && (
              <>
                Showing {filteredCases.length} elderly{" "}
                {filteredCases.length === 1 ? "record" : "records"}
              </>
            )}
          </p>
          {isFiltered && (
            <button onClick={resetFilters} className="link">
              Reset all filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-20 text-center">
            <div className="mx-auto mb-5 h-10 w-10 animate-spin rounded-full border-4 border-river/20 border-t-river" />
            <p className="text-xl font-semibold">Loading records...</p>
            <p className="text-ink-soft">Connecting to shelter database</p>
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="max-w-2xl py-10">
            <h2 className="headline text-3xl">No Matching Cases Found</h2>
            <p className="mt-3 text-lg text-ink-soft">
              We couldn't find any records matching your search or filters. If you are searching for
              a missing elder, please register a report so our volunteer network is alerted.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => navigate("/report")} className="btn-marigold">
                Report Missing Elder
              </button>
              <button onClick={resetFilters} className="btn-line">
                Clear Filters
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {displayedCases.map((item) => (
                <CaseCard key={item._id} item={item} navigate={navigate} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Pages"
                className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line pt-6 sm:flex-row"
              >
                <p className="text-ink-soft">
                  Showing {startIndex + 1}–
                  {Math.min(startIndex + CASES_PER_PAGE, filteredCases.length)} of{" "}
                  {filteredCases.length} cases
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    onClick={() => changePage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="btn-line"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => changePage(page)}
                      aria-current={currentPage === page ? "page" : undefined}
                      className="h-12 min-w-12 rounded-lg px-2 font-semibold hover:bg-river-mist aria-[current]:bg-river aria-[current]:text-white"
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => changePage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="btn-line"
                  >
                    Next
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default PublicCases;
