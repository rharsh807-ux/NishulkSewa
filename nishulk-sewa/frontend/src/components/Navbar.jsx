import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Brand from "./Brand";
import DemoNotice from "./DemoNotice";
import { getStoredUser, refreshStoredUser } from "../services/session";
import { PhoneIcon, MenuIcon, XIcon } from "./Icons";

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const [user, setUser] = useState(getStoredUser);
  const isAuthenticated = Boolean(user);

  // Notice when an admin has approved this person's volunteer request
  useEffect(() => {
    if (getStoredUser()?.role !== "public") return;
    refreshStoredUser()
      .then(setUser)
      .catch(() => {});
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    navigate("/login");
  };

  const getDashboardRoute = () => {
    if (!user) return "/login";
    switch (user.role) {
      case "admin":
        return "/admin";
      case "volunteer":
        return "/dashboard";
      case "ngo":
        return "/ngo";
      case "ngo_volunteer":
        return "/ngo-volunteer";
      default:
        return "/public-home";
    }
  };

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Find Lost Elders", path: "/cases" },
    ...(user?.role === "public"
      ? [
          {
            name:
              user.volunteerStatus === "pending"
                ? "Volunteer request sent"
                : "Become a Volunteer",
            path: "/become-volunteer",
          },
        ]
      : []),
  ];

  const isActive = (path) =>
    path === "/"
      ? ["/", "/public-home"].includes(location.pathname)
      : location.pathname.startsWith(path);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <>
    <DemoNotice />
    <header className="sticky top-0 z-[1100] border-b border-line bg-white">
      <div className="bg-river-deep py-2 text-[15px] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <p className="hidden md:block">
            Free 24/7 Community Rescue & Reunion Service for Wandering Elders
            <span className="hidden text-river-soft xl:inline">
              . Zero charges, pure selfless service
            </span>
          </p>
          <a
            href="tel:14567"
            className="flex items-center gap-2 font-semibold underline-offset-4 hover:underline"
          >
            <PhoneIcon className="h-4 w-4 text-marigold" />
            National Elderline: 14567
          </a>
        </div>
      </div>

      <nav aria-label="Main" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] items-center justify-between gap-6">
          <Brand note="Elderly Rescue & Family Reunion" />

          <div className="hidden items-center gap-7 lg:flex">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                aria-current={isActive(link.path) ? "page" : undefined}
                className="flex h-[72px] items-center border-b-[3px] border-transparent pt-[3px] text-[17px] font-medium text-ink-soft transition-colors hover:text-river aria-[current]:border-marigold aria-[current]:text-ink"
              >
                {link.name}
              </Link>
            ))}

            {isAuthenticated ? (
              <>
                <Link
                  to={getDashboardRoute()}
                  className="flex items-center gap-2.5 leading-tight hover:text-river"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-river-soft text-lg font-semibold text-river">
                    {(user.name || "U").charAt(0).toUpperCase()}
                  </span>
                  <span>
                    <span className="block font-semibold">{user.name || "User"}</span>
                    <span className="block text-sm capitalize text-ink-soft">
                      {user.role?.replace(/_/g, " ")}
                    </span>
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-[17px] font-medium text-ink-soft hover:text-border-red"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-[17px] font-medium text-ink-soft hover:text-river">
                  Log in
                </Link>
                <Link to="/register" className="text-[17px] font-medium text-ink-soft hover:text-river">
                  Volunteer / Register
                </Link>
              </>
            )}

            <Link to="/report" className="btn-marigold">
              Report Found/Missing
            </Link>
          </div>

          <button
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="-mr-2 flex h-12 w-12 items-center justify-center rounded-lg text-ink hover:bg-river-mist lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <XIcon className="h-7 w-7" /> : <MenuIcon className="h-7 w-7" />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="animate-fadeIn border-t border-line px-4 pb-6 pt-2 sm:px-6 lg:hidden">
          <div className="divide-y divide-line">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={closeMenu}
                aria-current={isActive(link.path) ? "page" : undefined}
                className="block py-4 text-xl font-medium aria-[current]:text-river"
              >
                {link.name}
              </Link>
            ))}
            {isAuthenticated && (
              <div className="py-4">
                <p className="text-xl font-medium">{user.name}</p>
                <p className="capitalize text-ink-soft">{user.role?.replace(/_/g, " ")}</p>
              </div>
            )}
          </div>

          <Link to="/report" onClick={closeMenu} className="btn-marigold mt-4 w-full">
            Report Found/Missing
          </Link>

          <div className="mt-3 grid grid-cols-2 gap-3">
            {isAuthenticated ? (
              <>
                <Link to={getDashboardRoute()} onClick={closeMenu} className="btn-river">
                  Go to Dashboard
                </Link>
                <button
                  onClick={() => {
                    closeMenu();
                    handleLogout();
                  }}
                  className="btn-line"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={closeMenu} className="btn-line">
                  Log In
                </Link>
                <Link to="/register" onClick={closeMenu} className="btn-river">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
    </>
  );
};

export default Navbar;
