
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import API from "../services/api";
import AdminSidebar from "../components/AdminSidebar";
import socket from "../services/socket";

import Papa from "papaparse";
import { saveAs } from "file-saver";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState("");

  const fetchStats = async () => {
    try {
      const res = await API.get("/admin/dashboard");
      setStats(res.data);
      setError("");
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || "Failed to load dashboard"
      );
    }
  };

  useEffect(() => {
    fetchStats();

    const handleNewClaim = () => {
      setNotification("A new family claim has been submitted.");
      fetchStats();
    };

    const handleCaseAccepted = () => {
      setNotification("A volunteer has accepted a rescue case.");
      fetchStats();
    };

    const handleShelterAssigned = () => {
      setNotification("A shelter has been assigned to a case.");
      fetchStats();
    };

    socket.on("newClaim", handleNewClaim);
    socket.on("caseAccepted", handleCaseAccepted);
    socket.on("shelterAssigned", handleShelterAssigned);

    return () => {
      socket.off("newClaim", handleNewClaim);
      socket.off("caseAccepted", handleCaseAccepted);
      socket.off("shelterAssigned", handleShelterAssigned);
    };
  }, []);

  const exportCases = async () => {
    try {
      const res = await API.get("/admin/cases");
      const csv = Papa.unparse(res.data);

      const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;",
      });

      saveAs(blob, "nishulk-sewa-cases.csv");
    } catch (err) {
      console.error(err);
      alert("Unable to export cases. Please try again.");
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen bg-[#EBF4F4]">
        <AdminSidebar />
        <main className="flex-1 p-8">
          <p className="text-red-600">{error}</p>
          <button
            onClick={fetchStats}
            className="mt-4 rounded-lg bg-[#2B6166] px-5 py-2 text-white"
          >
            Try again
          </button>
        </main>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex min-h-screen bg-[#EBF4F4]">
        <AdminSidebar />
        <main className="flex-1 p-8 text-[#667F7E]">
          Loading your dashboard...
        </main>
      </div>
    );
  }

  const overviewCards = [
    {
      title: "Total Users",
      value: stats.totalUsers,
      description: "Registered platform users",
      destination: "/admin/users",
      symbol: "01",
      color: "green",
    },
    {
      title: "Volunteers",
      value: stats.totalVolunteers,
      description: "People helping in rescues",
      destination: "/admin/volunteers",
      symbol: "02",
      color: "orange",
    },
    {
      title: "Total Cases",
      value: stats.totalCases,
      description: "All reported cases",
      destination: "/admin/cases",
      symbol: "03",
      color: "green",
    },
    {
      title: "Unclaimed Cases",
      value: stats.unclaimedCases,
      description: "Waiting for a volunteer",
      destination: "/admin/cases?status=unclaimed",
      symbol: "04",
      color: "orange",
    },
    {
      title: "Assigned Cases",
      value: stats.assignedCases,
      description: "Rescue operations underway",
      destination: "/admin/cases?status=assigned",
      symbol: "05",
      color: "blue",
    },
    {
      title: "Sheltered Cases",
      value: stats.shelteredCases,
      description: "Currently in shelters",
      destination: "/admin/cases?status=sheltered",
      symbol: "06",
      color: "purple",
    },
    {
      title: "Reunited Cases",
      value: stats.reunitedCases,
      description: "Families brought together",
      destination: "/admin/cases?status=reunited",
      symbol: "07",
      color: "green",
    },
    {
      title: "Claims",
      value: stats.totalClaims || 0,
      description: "Submitted family claims",
      destination: "/admin/claims",
      symbol: "09",
      color: "blue",
    },
    {
      title: "Pending Claims",
      value: stats.pendingClaims || 0,
      description: "Claims awaiting review",
      destination: "/admin/pending-claims",
      symbol: "10",
      color: "orange",
    },
    {
      title: "Shelters",
      value: stats.totalShelters || 0,
      description: "Registered shelter facilities",
      destination: "/admin/shelter-list",
      symbol: "11",
    },
  ];

  return (
    <div className="flex min-h-screen bg-[#EBF4F4]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 px-5 py-8 md:px-9">

        {/* HEADER */}
        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#9C5B0D]">
              Nishulk Sewa / Administration
            </p>

            <h1 className="font-serif text-4xl font-medium text-[#204144] md:text-5xl">
              Welcome back.
            </h1>

            <p className="mt-2 text-sm text-[#667F7E]">
              Here's what's happening across your rescue network.
            </p>
          </div>

          <button
            onClick={exportCases}
            className="rounded-lg bg-[#2B6166] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1F4E53]"
          >
            ↓ Export Cases CSV
          </button>
        </header>

        {/* LIVE NOTIFICATION */}
        {notification && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-[#C9DADC] bg-[#E8F1F2] px-5 py-3">
            <p className="text-sm text-[#2B6166]">
              {notification}
            </p>
            <button
              onClick={() => setNotification("")}
              className="ml-3 text-[#418288]"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        )}

        {/* RESCUE OVERVIEW */}
        <section className="mb-10">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">
                At a glance
              </p>
              <h2 className="mt-1 font-serif text-2xl text-[#204144]">
                Platform overview
              </h2>
            </div>

            <span className="text-xs text-[#799392]">
              Live statistics
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {overviewCards.map((card) => (
              <Link
                key={card.title}
                to={card.destination}
                className="group relative rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#4C979E] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#4C979E]"
              >
                <div className="flex items-start justify-between">
                  <span className="text-[10px] font-semibold tracking-[0.15em] text-[#A18A70]">
                    {card.symbol}
                  </span>

                  <span className="text-lg text-[#9C5B0D] transition group-hover:translate-x-1 group-hover:-translate-y-1">
                    ↗
                  </span>
                </div>

                <p className="mt-4 text-sm text-[#667F7E]">
                  {card.title}
                </p>

                <p className="mt-1 font-serif text-4xl font-medium text-[#204144]">
                  {card.value ?? 0}
                </p>

                <p className="mt-2 text-xs text-[#799392]">
                  {card.description}
                </p>

                <div className="mt-4 h-[2px] w-0 bg-[#4C979E] transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </div>
        </section>

        {/* QUICK ACTIONS */}
        <section className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">
            Administration
          </p>

          <h2 className="mb-5 mt-1 font-serif text-2xl text-[#204144]">
            Quick access
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Manage users",
                description: "View and manage registered users",
                to: "/admin/users",
              },
              {
                title: "Volunteer management",
                description: "Review and manage volunteers",
                to: "/admin/volunteers",
              },
              {
                title: "Shelter approvals",
                description: "Review registered shelters",
                to: "/admin/shelters",
              },
              {
                title: "Family claims",
                description: "Review submitted claims",
                to: "/admin/claims",
              },
              {
                title: "Awaiting family claims",
                description: "Review sheltered cases",
                to: "/admin/pending-claims",
              },
              {
                title: "Volunteer performance",
                description: "View rescue performance",
                to: "/admin/performance",
              },
            ].map((item) => (
              <Link
                key={item.title}
                to={item.to}
                className="flex items-center justify-between rounded-xl border border-[#CFE5E4] bg-[#E1EFEE] p-4 transition hover:border-[#4C979E] hover:bg-[#E5EEEF]"
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#295256]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6A8583]">
                    {item.description}
                  </p>
                </div>

                <span className="text-lg text-[#418288]">→</span>
              </Link>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
};

export default AdminDashboard;
