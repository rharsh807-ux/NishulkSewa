import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import AdminSidebar from "../components/AdminSidebar";
import VolunteerReview from "../components/VolunteerReview";
import { UserIcon, SearchIcon } from "../components/Icons";

const statusOf = (person) => {
  if (person.isBlocked) return "blocked";
  if (person.volunteerStatus === "pending") return "pending";
  if (person.volunteerStatus === "rejected") return "rejected";
  if (person.role === "volunteer" && person.isApproved) return "approved";
  return "missing";
};

const STATUS = {
  pending: { label: "Pending Approval", style: "bg-[#F8EBD6] text-[#7A4B00]", order: 0 },
  missing: { label: "ID proof not sent", style: "bg-[#F8E8E5] text-[#7F231F]", order: 1 },
  approved: { label: "Approved", style: "bg-[#E4EFF0] text-[#1F6268]", order: 2 },
  rejected: { label: "Rejected", style: "bg-[#F8E8E5] text-[#7F231F]", order: 3 },
  blocked: { label: "Blocked", style: "bg-[#F8E8E5] text-[#7F231F]", order: 4 },
};

const AdminVolunteers = () => {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState(null);
  const [message, setMessage] = useState("");
  const [reviewing, setReviewing] = useState(null);

  const fetchVolunteers = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/volunteers");
      setVolunteers(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVolunteers();
  }, []);

  const handleReviewed = async (text) => {
    setReviewing(null);
    setMessage(text);
    window.dispatchEvent(new Event("volunteerRequestsUpdated"));
    await fetchVolunteers();
  };

  const handleToggleBlock = async (volunteer) => {
    const isBlocked = volunteer.isBlocked;
    const endpoint = isBlocked
      ? `/admin/volunteers/unblock/${volunteer._id}`
      : `/admin/volunteers/block/${volunteer._id}`;

    try {
      setActionId(volunteer._id);
      await API.put(endpoint);
      setMessage(`Volunteer ${isBlocked ? "unblocked" : "blocked"} successfully.`);
      await fetchVolunteers();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update volunteer status.");
    } finally {
      setActionId(null);
    }
  };

  const filtered = useMemo(() => {
    return volunteers.filter((v) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        v.name?.toLowerCase().includes(q) ||
        v.phone?.includes(q) ||
        v.email?.toLowerCase().includes(q)
      );
    }).sort((a, b) => STATUS[statusOf(a)].order - STATUS[statusOf(b)].order);
  }, [volunteers, search]);

  return (
    <div className="flex min-h-screen bg-[#EBF4F4]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 px-5 py-8 md:px-9">
        <header className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#9C5B0D]">
            Nishulk Sewa / Administration
          </p>
          <h1 className="font-serif text-4xl font-medium text-[#204144]">
            Volunteer Network
          </h1>
          <p className="mt-2 text-sm text-[#667F7E]">
            Review, approve, and manage registered ground rescue volunteers.
          </p>
        </header>

        {message && (
          <div className="mb-6 p-4 rounded-xl bg-[#E7EFF0] border border-[#C9DADC] text-[#1F6268] text-sm flex items-center justify-between">
            <span>{message}</span>
            <button onClick={() => setMessage("")} className="font-bold text-xs">✕</button>
          </div>
        )}

        {/* SEARCH AND COUNTS */}
        <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <SearchIcon className="w-4 h-4 text-[#90A8A7] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone or email..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#C7DEDD] bg-[#FFFFFF] text-sm text-[#204144] outline-none focus:border-[#2B6166]"
            />
          </div>

          <span className="text-xs text-[#667F7E] font-medium">
            {filtered.length} volunteer{filtered.length === 1 ? "" : "s"} listed
          </span>
        </div>

        {loading ? (
          <div className="py-20 text-center text-[#667F7E]">
            Loading volunteer network...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center bg-[#FFFFFF] rounded-2xl border border-[#CFE5E4] p-8">
            <p className="font-serif text-lg text-[#204144]">No volunteers found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <div
                key={item._id}
                className="bg-[#FFFFFF] border border-[#CFE5E4] rounded-2xl p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#E7EFF0] text-[#2B6166] flex items-center justify-center font-bold text-sm">
                        {item.name ? item.name.charAt(0).toUpperCase() : <UserIcon className="w-5 h-5" />}
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-bold text-[#204144]">
                          {item.name || "Volunteer"}
                        </h3>
                        <p className="text-xs text-[#667F7E]">{item.phone || "No phone"}</p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS[statusOf(item)].style}`}
                    >
                      {STATUS[statusOf(item)].label}
                    </span>
                  </div>

                  {item.email && (
                    <p className="text-xs text-[#667F7E] mt-3">
                      Email: {item.email}
                    </p>
                  )}

                  {statusOf(item) === "rejected" && item.volunteerRejectReason && (
                    <p className="mt-2 text-xs text-[#667F7E]">
                      Reason: {item.volunteerRejectReason}
                    </p>
                  )}

                  {statusOf(item) === "missing" && (
                    <p className="mt-2 text-xs text-[#667F7E]">
                      Ask them to send it from the Become a Volunteer page.
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-[#E1EFEE] flex items-center gap-2">
                  {item.hasIdProof && (
                    <button
                      onClick={() => setReviewing(item)}
                      className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        item.volunteerStatus === "pending"
                          ? "bg-[#2B6166] text-white hover:bg-[#1F4E53]"
                          : "bg-[#E7EFF0] text-[#2B6166] hover:bg-[#D4E4E5]"
                      }`}
                    >
                      {item.volunteerStatus === "pending" ? "Review ID proof" : "View ID proof"}
                    </button>
                  )}

                  {item.role === "volunteer" && (
                    <button
                      onClick={() => handleToggleBlock(item)}
                      disabled={actionId === item._id}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold transition ${
                        item.isBlocked
                          ? "bg-[#E7EFF0] text-[#2B6166] hover:bg-[#D4E4E5]"
                          : "bg-[#F5E8DF] text-[#9C5B0D] hover:bg-[#EFDBCE]"
                      }`}
                    >
                      {item.isBlocked ? "Unblock" : "Block"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {reviewing && (
          <VolunteerReview
            key={reviewing._id}
            person={reviewing}
            onClose={() => setReviewing(null)}
            onDone={handleReviewed}
          />
        )}
      </main>
    </div>
  );
};

export default AdminVolunteers;
