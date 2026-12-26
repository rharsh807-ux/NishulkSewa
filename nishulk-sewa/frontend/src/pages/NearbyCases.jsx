import { useEffect, useState } from "react";
import { SERVER_URL } from "../services/config";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useNotification } from "../context/NotificationContext";
import {
  HeartIcon,
  LocationPinIcon,
  UserIcon,
  ArrowRightIcon,
  AlertCircleIcon,
  CheckIcon,
} from "../components/Icons";

const NearbyCases = () => {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const { notifySuccess, notifyError } = useNotification();

  const fetchCases = async () => {
    try {
      setLoading(true);
      const res = await API.get("/cases/unclaimed");
      const list = Array.isArray(res.data) ? res.data : (res.data.cases || []);
      setCases(list);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const acceptCase = async (id) => {
    try {
      setAcceptingId(id);
      await API.put(`/cases/accept/${id}`);
      notifySuccess("Case accepted! You have been assigned to this rescue.", "Mission Assigned");
      setTimeout(() => {
        navigate("/dashboard");
      }, 1000);
    } catch (error) {
      console.error(error);
      notifyError(error.response?.data?.message || "Unable to accept case.");
    } finally {
      setAcceptingId(null);
    }
  };

  const getPhotoUrl = (photo) => {
    if (!photo) return null;
    return photo.startsWith("http")
      ? photo
      : `${SERVER_URL}/${photo.replace(/^\/+/, "")}`;
  };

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
              Nearby Unclaimed Cases
            </h1>
          </div>

          <span className="px-3.5 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] text-xs font-bold">
            {cases.length} Urgent Rescue{cases.length === 1 ? "" : "s"}
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 md:p-8">
        {message && (
          <div className="mb-6 p-4 rounded-2xl bg-[#E7EFF0] border border-[#C9DADC] text-[#1F6268] text-sm font-semibold flex items-center gap-2">
            <CheckIcon className="w-5 h-5 text-[#2B6166]" />
            <span>{message}</span>
          </div>
        )}

        {loading ? (
          <div className="text-center py-24 text-[#5B706F]">
            <p className="font-serif text-xl">Scanning nearby territory...</p>
          </div>
        ) : cases.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-12 text-center max-w-md mx-auto shadow-soft my-12">
            <div className="w-14 h-14 rounded-full bg-[#E7EFF0] text-[#2B6166] flex items-center justify-center mx-auto mb-4">
              <CheckIcon className="w-7 h-7" />
            </div>
            <h3 className="font-serif text-xl font-bold text-[#1A3437]">
              No Unclaimed Cases Nearby
            </h3>
            <p className="text-xs text-[#5B706F] mt-2">
              All reported elders in your area have been assigned to volunteers or sheltered safely.
            </p>
            <Link
              to="/dashboard"
              className="mt-6 inline-block bg-[#2B6166] text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-[#1B4447] transition"
            >
              Return to Dashboard
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {cases.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-3xl border border-[#D5E9E8] shadow-soft overflow-hidden flex flex-col hover:shadow-card transition duration-300"
              >
                <div className="w-full aspect-[4/3] bg-[#E1EFEE] overflow-hidden relative">
                  {getPhotoUrl(item.elderlyPhoto) ? (
                    <img
                      src={getPhotoUrl(item.elderlyPhoto)}
                      alt={item.name || "Elderly person"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8CA4A3]">
                      <UserIcon className="w-12 h-12" />
                    </div>
                  )}

                  <div className="absolute top-3 left-3">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] shadow-sm">
                      Urgent · Awaiting Volunteer
                    </span>
                  </div>
                </div>

                <div className="p-5 flex flex-col flex-1">
                  <h3 className="font-serif text-xl font-bold text-[#1A3437]">
                    {item.name || "Unidentified Elder"}
                  </h3>
                  <p className="text-xs text-[#5B706F] mt-0.5">
                    Approx. {item.approximateAge || "Unknown"} years · {item.gender || "Gender unspecified"}
                  </p>

                  <div className="mt-3.5 pt-3 border-t border-[#E1EFEE]">
                    <div className="flex items-start gap-1.5 text-xs text-[#2F3C3B]">
                      <LocationPinIcon className="w-4 h-4 text-[#9C5B0D] shrink-0 mt-0.5" />
                      <span className="font-medium line-clamp-2">{item.foundLocation || "Location unspecified"}</span>
                    </div>
                  </div>

                  {item.specialMarks && (
                    <p className="text-xs text-[#5B706F] mt-2 line-clamp-2 bg-[#F5FAFA] p-2 rounded-xl">
                      {item.specialMarks}
                    </p>
                  )}

                  <div className="mt-auto pt-5">
                    <button
                      onClick={() => acceptCase(item._id)}
                      disabled={acceptingId === item._id}
                      className="w-full bg-[#9C5B0D] hover:bg-[#9C5B0D] text-white py-3 rounded-2xl text-xs font-bold shadow-soft transition flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {acceptingId === item._id ? "Accepting Case..." : "Accept This Rescue Mission"}
                      {!acceptingId && <ArrowRightIcon className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default NearbyCases;
