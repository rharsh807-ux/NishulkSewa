import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import { HeartIcon, ShieldCheckIcon, CheckIcon } from "../components/Icons";

const MyPerformance = () => {
  const [stats, setStats] = useState({
    totalCases: 0,
    sheltered: 0,
    reunited: 0,
    assigned: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await API.get("/cases/volunteer");
        const cases = Array.isArray(res.data) ? res.data : [];

        setStats({
          totalCases: cases.length,
          assigned: cases.filter((c) => c.status === "assigned").length,
          sheltered: cases.filter((c) => c.status === "sheltered").length,
          reunited: cases.filter((c) => c.status === "reunited").length,
        });
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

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
              My Volunteer Impact
            </h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 md:p-10">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-[#9C5B0D]">
            Selfless Contributions
          </span>
          <h2 className="font-serif text-3xl font-bold text-[#1A3437] mt-1">
            Every Life You Touched
          </h2>
          <p className="text-sm text-[#5B706F] mt-1.5">
            Thank you for being on the front lines. Your quick actions give helpless elders safety, dignity, and a second chance with their families.
          </p>
        </div>

        {/* METRICS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-6 shadow-soft">
            <span className="text-xs font-bold text-[#5B706F] uppercase tracking-wider">
              Total Missions
            </span>
            <p className="font-serif text-4xl font-bold text-[#1A3437] mt-2">
              {stats.totalCases}
            </p>
            <p className="text-xs text-[#718C8B] mt-1">Cases accepted & handled</p>
          </div>

          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-6 shadow-soft">
            <span className="text-xs font-bold text-[#9C5B0D] uppercase tracking-wider">
              Underway
            </span>
            <p className="font-serif text-4xl font-bold text-[#9C5B0D] mt-2">
              {stats.assigned}
            </p>
            <p className="text-xs text-[#718C8B] mt-1">Currently in progress</p>
          </div>

          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-6 shadow-soft">
            <span className="text-xs font-bold text-[#2B6166] uppercase tracking-wider">
              Sheltered Safely
            </span>
            <p className="font-serif text-4xl font-bold text-[#2B6166] mt-2">
              {stats.sheltered}
            </p>
            <p className="text-xs text-[#718C8B] mt-1">Housed in verified shelters</p>
          </div>

          <div className="bg-white rounded-3xl border border-[#D5E9E8] p-6 shadow-soft">
            <span className="text-xs font-bold text-[#166534] uppercase tracking-wider">
              Reunited
            </span>
            <p className="font-serif text-4xl font-bold text-[#166534] mt-2">
              {stats.reunited}
            </p>
            <p className="text-xs text-[#718C8B] mt-1">Elders back with family</p>
          </div>
        </div>

        {/* INSPIRATIONAL CARD */}
        <div className="mt-8 bg-gradient-to-br from-[#1F6268] to-[#1A3437] text-white p-8 rounded-3xl shadow-soft">
          <div className="flex items-center gap-3 mb-3">
            <HeartIcon className="w-6 h-6 text-[#E07A5F]" />
            <h3 className="font-serif text-xl font-bold">
              You are the heartbeat of Nishulk Sewa.
            </h3>
          </div>
          <p className="text-sm text-[#D5E3E4] leading-relaxed max-w-2xl">
            When an elder wanders confused without food or medicine, local volunteers like you make the difference between tragedy and a joyous family reunion. Keep up the noble work.
          </p>
        </div>
      </main>
    </div>
  );
};

export default MyPerformance;
