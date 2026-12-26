
import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import AdminSidebar from "../components/AdminSidebar";

const AdminShelterList = () => {
  const [shelters, setShelters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const fetchShelters = async () => {
    try {
      setError("");
      const res = await API.get("/shelters/admin/all");
      setShelters(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || "Failed to load shelters."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShelters();
  }, []);

  const filteredShelters = useMemo(() => {
    return shelters.filter((shelter) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "verified" && shelter.isVerified) ||
        (filter === "pending" && !shelter.isVerified) ||
        (filter === "active" && shelter.isActive) ||
        (filter === "inactive" && !shelter.isActive);

      const query = search.trim().toLowerCase();

      const matchesSearch = !query || [
        shelter.name,
        shelter.address,
        shelter.phone,
        shelter.ngoId?.name,
        shelter.ngoId?.organizationName,
      ].some(value => value?.toLowerCase().includes(query));

      return matchesFilter && matchesSearch;
    });
  }, [shelters, filter, search]);

  const totalBeds = shelters.reduce(
    (sum, shelter) => sum + (shelter.capacity || 0),
    0
  );

  const availableBeds = shelters.reduce(
    (sum, shelter) => sum + (shelter.availableBeds || 0),
    0
  );

  const occupiedBeds = totalBeds - availableBeds;

  return (
    <div className="flex min-h-screen bg-[#EBF4F4]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 px-5 py-8 md:px-9">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#9C5B0D]">
              Nishulk Sewa / Administration
            </p>

            <h1 className="font-serif text-4xl text-[#204144]">
              Shelter Directory
            </h1>

            <p className="mt-2 text-sm text-[#667F7E]">
              All registered shelter facilities across the network.
            </p>
          </div>

          <button
            onClick={() => {
              setLoading(true);
              fetchShelters();
            }}
            className="rounded-lg bg-[#2B6166] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1F4E53]"
          >
            Refresh
          </button>
        </header>

        {/* SUMMARY */}
        <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            ["Total shelters", shelters.length],
            ["Verified", shelters.filter(s => s.isVerified).length],
            ["Available beds", availableBeds],
            ["Occupied beds", occupiedBeds],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-5"
            >
              <p className="text-sm text-[#667F7E]">{label}</p>
              <p className="mt-2 font-serif text-3xl text-[#204144]">
                {value}
              </p>
            </div>
          ))}
        </section>

        {/* SEARCH AND FILTER */}
        <section className="mb-8 flex flex-col gap-3 sm:flex-row">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search shelter, NGO or location..."
            className="min-w-0 flex-1 rounded-lg border border-[#C7DEDD] bg-[#FFFFFF] px-4 py-3 text-sm outline-none focus:border-[#4C979E]"
          />

          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="rounded-lg border border-[#C7DEDD] bg-[#FFFFFF] px-4 py-3 text-sm outline-none"
          >
            <option value="all">All shelters</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending verification</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </section>

        {loading ? (
          <p className="py-16 text-center text-[#667F7E]">
            Loading registered shelters...
          </p>
        ) : error ? (
          <div className="rounded-xl bg-red-50 p-5 text-red-700">
            {error}
          </div>
        ) : filteredShelters.length === 0 ? (
          <div className="rounded-xl border border-[#CFE5E4] bg-white p-10 text-center">
            <h2 className="font-serif text-2xl text-[#204144]">
              No shelters found
            </h2>
            <p className="mt-2 text-sm text-[#667F7E]">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredShelters.map(shelter => {
              const occupied = Math.max(
                0,
                (shelter.capacity || 0) -
                (shelter.availableBeds || 0)
              );

              return (
                <article
                  key={shelter._id}
                  className="rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-xl text-[#204144]">
                        {shelter.name}
                      </h2>
                      <p className="mt-1 text-xs text-[#799392]">
                        {shelter.ngoId?.organizationName ||
                          shelter.ngoId?.name ||
                          "NGO unavailable"}
                      </p>
                    </div>

                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                      shelter.isVerified
                        ? "bg-[#E4EFF0] text-[#2E797F]"
                        : "bg-[#F8EBD6] text-[#94652B]"
                    }`}>
                      {shelter.isVerified ? "Verified" : "Pending"}
                    </span>
                  </div>

                  <div className="space-y-3 border-t border-[#DDEDEC] py-4 text-sm text-[#576D6C]">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7C9A98]">
                        Address
                      </p>
                      <p className="mt-1">{shelter.address}</p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7C9A98]">
                        Contact
                      </p>
                      <p className="mt-1">{shelter.phone}</p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7C9A98]">
                        NGO administrator
                      </p>
                      <p className="mt-1">
                        {shelter.ngoId?.name || "Not available"}
                      </p>
                      <p className="text-xs text-[#799392]">
                        {shelter.ngoId?.email || ""}
                      </p>
                    </div>
                  </div>

                  {/* BED CAPACITY */}
                  <div className="rounded-lg bg-[#E8F2F2] p-4">
                    <div className="mb-3 flex justify-between">
                      <span className="text-xs font-semibold text-[#295256]">
                        Bed occupancy
                      </span>
                      <span className="text-xs text-[#667F7E]">
                        {occupied}/{shelter.capacity || 0}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#CCDEDD]">
                      <div
                        className="h-full rounded-full bg-[#4C979E]"
                        style={{
                          width: `${
                            shelter.capacity > 0
                              ? Math.min(
                                  100,
                                  (occupied / shelter.capacity) * 100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="font-semibold text-[#204144]">
                          {shelter.capacity || 0}
                        </p>
                        <p className="text-[10px] text-[#799392]">Total</p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#397C82]">
                          {shelter.availableBeds || 0}
                        </p>
                        <p className="text-[10px] text-[#799392]">Available</p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#9C5B0D]">
                          {occupied}
                        </p>
                        <p className="text-[10px] text-[#799392]">Occupied</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className={
                      shelter.isActive
                        ? "font-medium text-[#397C82]"
                        : "font-medium text-[#9C5B0D]"
                    }>
                      {shelter.isActive ? "● Active" : "● Inactive"}
                    </span>

                    <span className="text-[#799392]">
                      {Number.isFinite(shelter.latitude) &&
                      Number.isFinite(shelter.longitude)
                        ? `${shelter.latitude.toFixed(4)}, ${shelter.longitude.toFixed(4)}`
                        : "Coordinates unavailable"}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminShelterList;
