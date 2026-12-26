

import { useEffect, useState } from "react";

import API from "../services/api";
import { useNotification } from "../context/NotificationContext";
import AdminSidebar from "../components/AdminSidebar";

const AdminShelters = () => {
  const { ask } = useNotification();
  const [shelters, setShelters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verifyingId, setVerifyingId] = useState(null);
  const [selectedShelter, setSelectedShelter] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  
const fetchPendingShelters = async () => {
  if (refreshing) return;

  try {
    setRefreshing(true);
    setLoading(true);
    setError("");

    const res = await API.get("/shelters/admin/pending");

    setShelters(Array.isArray(res.data) ? res.data : []);

    window.dispatchEvent(
      new Event("shelterApprovalsUpdated")
    );

  } catch (err) {
    console.error("Fetch Pending Shelters Error:", err);

    setError(
      err.response?.data?.message ||
      "Failed to load pending shelters."
    );

  } finally {
    setLoading(false);
    setRefreshing(false);
  }
};


  useEffect(() => {
    fetchPendingShelters();
  }, []);

  const handleVerify = async (shelterId) => {
    const confirmed = await ask({
      title: "Verify this shelter?",
      message: "It will become available for rescue operations.",
      confirmText: "Verify shelter",
    });

    if (!confirmed) return;

    try {
      setVerifyingId(shelterId);

      await API.put(`/shelters/admin/verify/${shelterId}`);

      setShelters(previous =>
        previous.filter(s => s._id !== shelterId)
      );

      setSelectedShelter(null);

      window.dispatchEvent(
        new Event("shelterApprovalsUpdated")
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Failed to verify shelter."
      );
    } finally {
      setVerifyingId(null);
    }
  };

  const totalBeds = shelters.reduce(
    (sum, shelter) => sum + (shelter.capacity || 0),
    0
  );

  const availableBeds = shelters.reduce(
    (sum, shelter) => sum + (shelter.availableBeds || 0),
    0
  );

  const occupiedBeds = Math.max(0, totalBeds - availableBeds);

  const occupancy = (shelter) => {
    if (!shelter.capacity) return 0;

    return Math.min(
      100,
      Math.max(
        0,
        ((shelter.capacity - shelter.availableBeds) /
          shelter.capacity) * 100
      )
    );
  };

  return (
    <div className="flex min-h-screen bg-[#EBF4F4]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 px-5 py-8 md:px-9">

        {/* HEADER */}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#9C5B0D]">
              Nishulk Sewa / Administration
            </p>

            <h1 className="font-serif text-4xl text-[#204144]">
              Shelter Approvals
            </h1>

            <p className="mt-2 text-sm text-[#667F7E]">
              Review facilities before adding them to the rescue network.
            </p>
          </div>

          
            <button
              onClick={fetchPendingShelters}
              disabled={refreshing}
              className="rounded-lg bg-[#2B6166] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1F4E53] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {refreshing ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin">↻</span>
                  Refreshing...
                </span>
              ) : (
                "↻ Refresh"
              )}
            </button>

        </header>

        {/* SUMMARY */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Awaiting review"
            value={shelters.length}
            note="Shelter registrations"
          />

          <SummaryCard
            label="Total capacity"
            value={totalBeds}
            note="Beds across pending shelters"
          />

          <SummaryCard
            label="Available beds"
            value={availableBeds}
            note={`${occupiedBeds} currently occupied`}
          />
        </section>

        {/* ERROR */}
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={fetchPendingShelters}
              className="font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* LOADING */}
        {loading && (
          <div className="rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-12 text-center">
            <p className="text-[#667F7E]">
              Loading shelter registrations...
            </p>
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && shelters.length === 0 && (
          <div className="rounded-2xl border border-[#CFE5E4] bg-[#FFFFFF] px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E7EFF0] text-3xl text-[#2B6166]">
              ✓
            </div>

            <h2 className="mt-5 font-serif text-2xl text-[#204144]">
              All caught up
            </h2>

            <p className="mt-2 text-sm text-[#667F7E]">
              There are no pending shelter registrations to review.
            </p>
          </div>
        )}

        {/* SHELTER CARDS */}
        {!loading && shelters.length > 0 && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl text-[#204144]">
                  Registration queue
                </h2>
                <p className="mt-1 text-xs text-[#799392]">
                  Select a shelter to review its information.
                </p>
              </div>

              <span className="rounded-full bg-[#F5E8DF] px-3 py-1.5 text-xs font-semibold text-[#9C5B0D]">
                {shelters.length} pending
              </span>
            </div>

            <section className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
              {shelters.map(shelter => (
                <article
                  key={shelter._id}
                  className="flex flex-col rounded-2xl border border-[#CFE5E4] bg-[#FFFFFF] p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#A6BABC] hover:shadow-md"
                >
                  {/* CARD HEADER */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9C5B0D]">
                        Shelter facility
                      </p>

                      <h3 className="mt-2 font-serif text-xl leading-snug text-[#204144]">
                        {shelter.name}
                      </h3>

                      <p className="mt-1 text-sm text-[#758A89]">
                        {shelter.ngoId?.organizationName ||
                          shelter.ngoId?.name ||
                          "NGO not available"}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-[#FBEDDA] px-3 py-1.5 text-xs font-semibold text-[#9C5B0D]">
                      Pending
                    </span>
                  </div>

                  <div className="my-5 border-t border-[#DDEDEC]" />

                  {/* DETAILS */}
                  <div className="space-y-3 text-sm">
                    <Detail
                      label="Address"
                      value={shelter.address}
                    />

                    <Detail
                      label="Contact"
                      value={shelter.phone}
                    />

                    <Detail
                      label="NGO administrator"
                      value={shelter.ngoId?.name}
                    />

                    <Detail
                      label="Email"
                      value={shelter.ngoId?.email}
                    />
                  </div>

                  {/* BED OCCUPANCY */}
                  <div className="mt-5 rounded-xl bg-[#E8F3F2] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#4F6362]">
                        Bed occupancy
                      </p>

                      <p className="text-xs text-[#667F7E]">
                        {shelter.capacity - shelter.availableBeds || 0}/
                        {shelter.capacity || 0}
                      </p>
                    </div>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#CCDEDD]">
                      <div
                        className="h-full rounded-full bg-[#4C979E] transition-all"
                        style={{
                          width: `${occupancy(shelter)}%`,
                        }}
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      <BedStat
                        value={shelter.capacity || 0}
                        label="Total"
                      />

                      <BedStat
                        value={shelter.availableBeds || 0}
                        label="Available"
                        color="text-[#44868C]"
                      />

                      <BedStat
                        value={Math.max(
                          0,
                          (shelter.capacity || 0) -
                            (shelter.availableBeds || 0)
                        )}
                        label="Occupied"
                        color="text-[#9C5B0D]"
                      />
                    </div>
                  </div>

                  {/* COORDINATES */}
                  <p className="mt-4 text-xs text-[#799392]">
                    <span className="font-semibold text-[#596E6D]">
                      Location coordinates:
                    </span>{" "}
                    {shelter.latitude}, {shelter.longitude}
                  </p>

                  {/* ACTIONS */}
                  <div className="mt-auto flex gap-3 pt-5">
                    <button
                      onClick={() => setSelectedShelter(shelter)}
                      className="flex-1 rounded-lg border border-[#C4D9D8] py-3 text-sm font-semibold text-[#4F6362] transition hover:bg-[#E8F3F2]"
                    >
                      View details
                    </button>

                    <button
                      onClick={() => handleVerify(shelter._id)}
                      disabled={verifyingId === shelter._id}
                      className="flex-1 rounded-lg bg-[#2B6166] py-3 text-sm font-semibold text-white transition hover:bg-[#1F4E53] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {verifyingId === shelter._id
                        ? "Verifying..."
                        : "Verify shelter"}
                    </button>
                  </div>
                </article>
              ))}
            </section>
          </>
        )}

        {/* DETAIL MODAL */}
        {selectedShelter && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#132527]/50 p-4 backdrop-blur-sm"
            onClick={() => setSelectedShelter(null)}
          >
            <div
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-[#FFFFFF] p-6 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#9C5B0D]">
                    Registration details
                  </p>
                  <h2 className="mt-2 font-serif text-3xl text-[#204144]">
                    {selectedShelter.name}
                  </h2>
                </div>

                <button
                  onClick={() => setSelectedShelter(null)}
                  className="rounded-full bg-[#E8F3F2] px-3 py-2 text-[#4F6362] hover:bg-[#E7EFF0]"
                  aria-label="Close details"
                >
                  ✕
                </button>
              </div>

              <div className="my-6 border-t border-[#DDEDEC]" />

              <div className="space-y-4">
                <Detail label="NGO" value={
                  selectedShelter.ngoId?.organizationName ||
                  selectedShelter.ngoId?.name
                } />
                <Detail label="Administrator" value={selectedShelter.ngoId?.name} />
                <Detail label="Email" value={selectedShelter.ngoId?.email} />
                <Detail label="Contact" value={selectedShelter.phone} />
                <Detail label="Address" value={selectedShelter.address} />
                <Detail label="Capacity" value={selectedShelter.capacity} />
                <Detail label="Available beds" value={selectedShelter.availableBeds} />
                <Detail
                  label="Coordinates"
                  value={`${selectedShelter.latitude}, ${selectedShelter.longitude}`}
                />
              </div>

              <div className="mt-7 flex gap-3">
                <button
                  onClick={() => setSelectedShelter(null)}
                  className="flex-1 rounded-lg border border-[#C4D9D8] py-3 text-sm font-semibold text-[#4F6362]"
                >
                  Close
                </button>

                <button
                  onClick={() => handleVerify(selectedShelter._id)}
                  disabled={verifyingId === selectedShelter._id}
                  className="flex-1 rounded-lg bg-[#2B6166] py-3 text-sm font-semibold text-white hover:bg-[#1F4E53] disabled:opacity-50"
                >
                  {verifyingId === selectedShelter._id
                    ? "Verifying..."
                    : "Verify shelter"}
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
};

const SummaryCard = ({ label, value, note }) => (
  <div className="rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-5 shadow-sm">
    <p className="text-sm text-[#758A89]">{label}</p>
    <p className="mt-2 font-serif text-3xl text-[#204144]">
      {value}
    </p>
    <p className="mt-1 text-xs text-[#8CA4A3]">{note}</p>
  </div>
);

const Detail = ({ label, value }) => (
  <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-4">
    <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-[#8CA4A3]">
      {label}
    </span>
    <span className="break-words text-sm text-[#4F6362] sm:text-right">
      {value || "Not provided"}
    </span>
  </div>
);

const BedStat = ({ value, label, color = "text-[#295256]" }) => (
  <div>
    <p className={`text-lg font-semibold ${color}`}>{value}</p>
    <p className="text-[10px] text-[#799392]">{label}</p>
  </div>
);

export default AdminShelters;
