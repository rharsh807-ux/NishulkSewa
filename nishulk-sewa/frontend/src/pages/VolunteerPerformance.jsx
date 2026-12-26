
import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import AdminSidebar from "../components/AdminSidebar";

const VolunteerPerformance = () => {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const fetchPerformance = async () => {
    try {
      setRefreshing(true);

      const res = await API.get("/admin/volunteer-performance");
      setVolunteers(res.data);

    } catch (error) {
      console.error("Fetch Performance Error:", error);
      alert(error.response?.data?.message || "Failed to refresh data");
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerformance();
  }, []);

  const stats = useMemo(() => {
    const totalAccepted = volunteers.reduce(
      (sum, v) => sum + Number(v.acceptedCases || 0), 0
    );

    const totalSheltered = volunteers.reduce(
      (sum, v) => sum + Number(v.shelteredCases || 0), 0
    );

    const totalReunited = volunteers.reduce(
      (sum, v) => sum + Number(v.reunitedCases || 0), 0
    );

    const averageSuccess = volunteers.length
      ? volunteers.reduce(
          (sum, v) => sum + Number(v.successRate || 0), 0
        ) / volunteers.length
      : 0;

    return {
      totalVolunteers: volunteers.length,
      totalAccepted,
      totalSheltered,
      totalReunited,
      averageSuccess
    };
  }, [volunteers]);

  const rankedVolunteers = useMemo(() => {
    return [...volunteers].sort(
      (a, b) =>
        Number(b.successRate || 0) -
        Number(a.successRate || 0)
    );
  }, [volunteers]);

  const topThree = rankedVolunteers.slice(0, 3);

  const filteredVolunteers = rankedVolunteers.filter((volunteer) => {
    const query = search.toLowerCase();

    return (
      volunteer.name?.toLowerCase().includes(query) ||
      volunteer.phone?.toString().includes(query)
    );
  });

  const getSuccessColor = (rate) => {
    const value = Number(rate || 0);

    if (value >= 70) return "bg-[#4D989F]";
    if (value >= 40) return "bg-[#9C5B0D]";
    return "bg-[#9C5B0D]";
  };

  const getRankLabel = (index) => {
    if (index === 0) return "01 · Top performer";
    if (index === 1) return "02 · Second place";
    if (index === 2) return "03 · Third place";
    return `#${index + 1}`;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[#EBF4F4]">
        <AdminSidebar />
        <main className="flex-1 p-8">
          <p className="text-[#667F7E]">Loading volunteer analytics...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#EBF4F4]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 p-5 md:p-8">

        {/* HEADER */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#9C5B0D]">
              Nishulk Sewa / Administration
            </p>

            <h1 className="font-serif text-3xl font-semibold text-[#204144] md:text-4xl">
              Volunteer Performance
            </h1>

            <p className="mt-2 text-sm text-[#708B8A]">
              Recognising the people making every rescue possible.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchPerformance}
            disabled={refreshing}
            className="rounded-xl bg-[#2B6166] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1F4E53] disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "↻ Refresh data"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={fetchPerformance}
              className="ml-3 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* SUMMARY CARDS */}
        <section className="mb-9 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total volunteers"
            value={stats.totalVolunteers}
            note="Volunteers in the directory"
            icon="♙"
          />

          <StatCard
            label="Cases accepted"
            value={stats.totalAccepted}
            note="Rescue assignments taken"
            icon="♡"
          />

          <StatCard
            label="Elders reunited"
            value={stats.totalReunited}
            note="Successful family reunions"
            icon="✦"
          />

          <StatCard
            label="Average success"
            value={`${stats.averageSuccess.toFixed(1)}%`}
            note="Average volunteer success rate"
            icon="↗"
          />
        </section>

        {/* LEADERBOARD */}
        <section className="mb-10">
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9C5B0D]">
              Recognition
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#204144]">
              Top performing volunteers
            </h2>
            <p className="mt-1 text-sm text-[#708B8A]">
              Ranked by successful reunifications relative to accepted cases.
            </p>
          </div>

          {topThree.length === 0 ? (
            <EmptyState message="No volunteer performance records available yet." />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {topThree.map((volunteer, index) => (
                <div
                  key={volunteer._id}
                  className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
                    index === 0
                      ? "border-[#C8A46C]"
                      : "border-[#D4E8E7]"
                  }`}
                >
                  <div className="mb-5 flex items-start justify-between">
                    <span className="rounded-lg bg-[#E9F3F3] px-3 py-1.5 text-xs font-bold text-[#8B745B]">
                      {getRankLabel(index)}
                    </span>

                    <span className="text-2xl text-[#9C5B0D]">
                      {index === 0 ? "✦" : index === 1 ? "◇" : "○"}
                    </span>
                  </div>

                  <h3 className="text-xl font-semibold text-[#204144]">
                    {volunteer.name}
                  </h3>

                  <p className="mt-1 text-sm text-[#708B8A]">
                    {volunteer.phone || "No phone available"}
                  </p>

                  <div className="mt-5 flex items-end justify-between">
                    <div>
                      <p className="text-xs text-[#708B8A]">
                        Success rate
                      </p>
                      <p className="mt-1 font-serif text-3xl text-[#2B6166]">
                        {Number(volunteer.successRate || 0).toFixed(1)}%
                      </p>
                    </div>

                    <div className="text-right text-xs text-[#708B8A]">
                      <p>{volunteer.reunitedCases || 0} reunited</p>
                      <p>{volunteer.acceptedCases || 0} accepted</p>
                    </div>
                  </div>

                  <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#E2EEED]">
                    <div
                      className={`h-full rounded-full ${getSuccessColor(volunteer.successRate)}`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, Number(volunteer.successRate || 0))
                        )}%`
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* PERFORMANCE DIRECTORY */}
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9C5B0D]">
                Directory
              </p>

              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#204144]">
                All volunteers
              </h2>

              <p className="mt-1 text-sm text-[#708B8A]">
                Compare rescue activity and individual performance.
              </p>
            </div>

            <div className="w-full sm:w-72">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or phone..."
                className="w-full rounded-xl border border-[#CEE5E4] bg-white px-4 py-3 text-sm text-[#204144] outline-none transition placeholder:text-[#94AAA9] focus:border-[#4D989F] focus:ring-2 focus:ring-[#4D989F]/10"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#D4E8E7] bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left">
                <thead>
                  <tr className="border-b border-[#D8EAE9] bg-[#F0F7F7] text-xs uppercase tracking-wider text-[#708B8A]">
                    <th className="px-5 py-4">Volunteer</th>
                    <th className="px-5 py-4">Accepted</th>
                    <th className="px-5 py-4">Sheltered</th>
                    <th className="px-5 py-4">Reunited</th>
                    <th className="px-5 py-4">Success rate</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredVolunteers.map((volunteer, index) => (
                    <tr
                      key={volunteer._id}
                      className="border-b border-[#E3F0EF] transition hover:bg-[#F4F9F9]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E7EFF0] font-semibold text-[#2B6166]">
                            {volunteer.name?.charAt(0)?.toUpperCase() || "V"}
                          </div>

                          <div>
                            <p className="font-semibold text-[#204144]">
                              {volunteer.name}
                            </p>
                            <p className="text-xs text-[#809A98]">
                              {volunteer.phone || "No phone"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-[#5C7271]">
                        {volunteer.acceptedCases || 0}
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-[#5C7271]">
                        {volunteer.shelteredCases || 0}
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-[#2B6166]">
                        {volunteer.reunitedCases || 0}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-[#E2EEED]">
                            <div
                              className={`h-full rounded-full ${getSuccessColor(volunteer.successRate)}`}
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, Number(volunteer.successRate || 0))
                                )}%`
                              }}
                            />
                          </div>

                          <span className="text-sm font-semibold text-[#2B6166]">
                            {Number(volunteer.successRate || 0).toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredVolunteers.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-5 py-12 text-center">
                        <p className="font-medium text-[#5C7271]">
                          No matching volunteers found.
                        </p>
                        <p className="mt-1 text-sm text-[#94AAA9]">
                          Try another name or phone number.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#D8EAE9] bg-[#F0F7F7] px-5 py-3 text-xs text-[#708B8A]">
              Showing {filteredVolunteers.length} of {volunteers.length} volunteers
            </div>
          </div>
        </section>

        <footer className="mt-8 border-t border-[#CEE5E4] pt-5 text-xs text-[#94AAA9]">
          Nishulk Sewa · Volunteer Performance & Analytics
        </footer>
      </main>
    </div>
  );
};

const StatCard = ({ label, value, note, icon }) => (
  <div className="rounded-2xl border border-[#D4E8E7] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-[#708B8A]">{label}</p>
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F3F3] text-lg text-[#9C5B0D]">
        {icon}
      </span>
    </div>

    <p className="mt-4 font-serif text-3xl font-semibold text-[#204144]">
      {value}
    </p>

    <p className="mt-1 text-xs text-[#94AAA9]">{note}</p>
  </div>
);

const EmptyState = ({ message }) => (
  <div className="rounded-2xl border border-[#D4E8E7] bg-white p-10 text-center text-sm text-[#708B8A]">
    {message}
  </div>
);

export default VolunteerPerformance;
