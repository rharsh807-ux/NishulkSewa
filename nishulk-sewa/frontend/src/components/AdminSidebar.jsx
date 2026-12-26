
import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import API from "../services/api";

const AdminSidebar = () => {
  const [pendingShelters, setPendingShelters] = useState(0);
  const [pendingVolunteers, setPendingVolunteers] = useState(0);
  const [pendingNgos, setPendingNgos] = useState(0);
  const location = useLocation();

  const fetchPendingCount = async () => {
    try {
      const res = await API.get("/shelters/admin/pending");
      setPendingShelters(
        Array.isArray(res.data) ? res.data.length : 0
      );
    } catch (error) {
      console.error("Failed to fetch pending shelter count:", error);
    }
  };

  const fetchVolunteerRequests = async () => {
    try {
      const res = await API.get("/admin/volunteers");
      setPendingVolunteers(
        res.data.filter((person) => person.volunteerStatus === "pending").length
      );
    } catch (error) {
      console.error("Failed to fetch volunteer requests:", error);
    }
  };

  const fetchNgoRequests = async () => {
    try {
      const res = await API.get("/admin/ngos/pending");
      setPendingNgos(res.data.length);
    } catch (error) {
      console.error("Failed to fetch NGO requests:", error);
    }
  };

  useEffect(() => {
    fetchNgoRequests();

    window.addEventListener("ngoRequestsUpdated", fetchNgoRequests);

    return () =>
      window.removeEventListener("ngoRequestsUpdated", fetchNgoRequests);
  }, []);

  useEffect(() => {
    fetchVolunteerRequests();

    window.addEventListener("volunteerRequestsUpdated", fetchVolunteerRequests);

    return () =>
      window.removeEventListener("volunteerRequestsUpdated", fetchVolunteerRequests);
  }, []);

  useEffect(() => {
    fetchPendingCount();

    const handleUpdate = () => fetchPendingCount();

    window.addEventListener(
      "shelterApprovalsUpdated",
      handleUpdate
    );

    return () => {
      window.removeEventListener(
        "shelterApprovalsUpdated",
        handleUpdate
      );
    };
  }, []);

  const navigation = [
    {
      section: "OVERVIEW",
      links: [
        { name: "Dashboard", path: "/admin", icon: "⌂" },
      ],
    },
    {
      section: "MANAGEMENT",
      links: [
        { name: "Users", path: "/admin/users", icon: "♙" },
        { name: "Volunteers", path: "/admin/users?category=volunteer", icon: "♧" },
        {
          name: "Volunteer Requests",
          path: "/admin/volunteers",
          icon: "✓",
          badge: pendingVolunteers,
        },
        {
          name: "NGO Requests",
          path: "/admin/users?category=ngo",
          icon: "⌂",
          badge: pendingNgos,
        },
        { name: "Cases", path: "/admin/cases", icon: "♡" },
        { name: "Live Map", path: "/admin/map", icon: "⌖" },
      ],
    },
    {
      section: "OPERATIONS",
      links: [
        {
          name: "Shelters",
          path: "/admin/shelter-list",
          icon: "⌂",
        },
        {
          name: "Shelter Approvals",
          path: "/admin/shelters",
          icon: "⌂",
          badge: pendingShelters,
        },
        { name: "Claims", path: "/admin/claims", icon: "▤" },
        {
          name: "Awaiting Family Claims",
          path: "/admin/pending-claims",
          icon: "♧",
        },
        {
          name: "Volunteer Performance",
          path: "/admin/performance",
          icon: "↗",
        },
      ],
    },
  ];

  const isActive = (path) => {
    if (path === "/admin") {
      return location.pathname === "/admin";
    }

    if (path.includes("?")) {
      return (
        location.pathname + location.search === path
      );
    }

    // "Users" is not highlighted when one of its own shortcuts is open
    const isShortcutOpen = navigation.some((group) =>
      group.links.some((link) => link.path === location.pathname + location.search)
    );

    return location.pathname === path && (!location.search || !isShortcutOpen);
  };

  return (
    <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-[#D5E9E8] bg-white px-4 py-6">

      {/* BRAND */}
      <Link to="/admin" className="mb-9 flex items-center gap-3 px-2">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white p-1 shadow-sm border border-[#D5E9E8] shrink-0">
          <img
            src="/logo.png"
            alt="Nishulk Sewa Logo"
            className="h-full w-full object-contain"
          />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#204144]">
            Nishulk Sewa
          </h1>
          <p className="text-xs font-medium text-[#9C5B0D]">
            Administration
          </p>
        </div>
      </Link>

      {/* NAVIGATION */}
      <nav className="flex flex-1 flex-col gap-7">

        {navigation.map((group) => (
          <div key={group.section}>

            <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.16em] text-[#8CA4A3]">
              {group.section}
            </p>

            <div className="flex flex-col gap-1">

              {group.links.map((link) => {
                const active = isActive(link.path);

                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    aria-current={active ? "page" : undefined}
                    className={`group flex items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                      active
                        ? "bg-[#E7EFF0] text-[#2B6166] shadow-sm"
                        : "text-[#5C7271] hover:bg-[#F0F7F7] hover:text-[#2B6166]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-lg ${
                        active
                          ? "bg-white text-[#2B6166]"
                          : "bg-[#F0F7F7] text-[#7B9493] group-hover:text-[#2B6166]"
                      }`}>
                        {link.icon}
                      </span>

                      {link.name}
                    </span>

                    {link.badge > 0 && (
                      <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#9C5B0D] px-2 text-xs font-bold text-white">
                        {link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}

            </div>
          </div>
        ))}

      </nav>

      {/* LIVE OPERATIONS */}
      <Link
        to="/admin-live-tracking"
        className={`mt-6 flex items-center gap-3 rounded-xl p-3 text-sm font-semibold transition ${
          location.pathname === "/admin-live-tracking"
            ? "bg-[#9C5B0D] text-white"
            : "bg-[#F5E8DF] text-[#9C5B0D] hover:bg-[#EFDBCE]"
        }`}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/70 text-lg">
          ◎
        </span>

        <span>Live Operations Center</span>
      </Link>

      {/* FOOTER */}
      <div className="mt-6 border-t border-[#D5E9E8] px-2 pt-5">
        <p className="text-xs font-medium text-[#667F7E]">
          Making a difference, one life at a time.
        </p>

        <p className="mt-2 text-[10px] text-[#94AAA9]">
          Nishulk Sewa • Admin Panel
        </p>
      </div>

    </aside>
  );
};

export default AdminSidebar;
