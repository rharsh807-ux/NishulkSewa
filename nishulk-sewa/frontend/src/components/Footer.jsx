import { Link } from "react-router-dom";
import Brand from "./Brand";

const LINKS = [
  { to: "/", label: "Home & Overview" },
  { to: "/cases", label: "Browse Reported Cases" },
  { to: "/report", label: "Report a Missing / Found Elder" },
  { to: "/login", label: "Volunteer & NGO Login" },
  { to: "/register?role=volunteer", label: "Join as Community Volunteer" },
];

const Footer = () => (
  <footer className="mt-auto">
    <div className="bg-marigold">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-9 sm:px-6 lg:flex-row lg:items-center lg:px-8">
        <div>
          <h2 className="headline text-2xl sm:text-[28px]">
            Spot an Elder Looking Lost or Distressed?
          </h2>
          <p className="mt-2 max-w-2xl text-[17px] text-ink">
            Don't look away. Call the National Elderline immediately.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
          <a href="tel:14567" className="btn bg-white text-ink hover:bg-marigold-soft">
            National Elderline: 14567
          </a>
          <Link to="/report" className="btn-river">
            Report Found Elder Now
          </Link>
        </div>
      </div>
    </div>

    <div className="bg-river-deep text-river-soft">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[5fr_3fr_4fr] lg:px-8">
        <div className="md:col-span-2 lg:col-span-1">
          <Brand note="Pure Selfless Service" light />
          <p className="mt-5 max-w-md leading-relaxed">
            A community-driven, non-profit rescue network dedicated to finding wandering, lost, or
            sheltered elderly citizens and reuniting them safely with their families. No charges, no
            commercial motive—only human compassion.
          </p>
          <p className="mt-4 text-white">Verified Shelter Network & Local Volunteer Action</p>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-white">Quick Links</h3>
          <ul className="mt-3">
            {LINKS.map((link) => (
              <li key={link.to}>
                <Link to={link.to} className="block py-1.5 underline-offset-4 hover:text-white hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-white">What To Do If You Spot Someone</h3>
          <ol className="mt-4 list-decimal space-y-3 pl-5 marker:font-semibold marker:text-marigold">
            <li>
              <strong className="text-white">Speak Gently:</strong> Ask their name or home town in a
              calm, welcoming tone.
            </li>
            <li>
              <strong className="text-white">Check Pockets:</strong> Many elders carry contact chits,
              IDs, or wrist tags.
            </li>
            <li>
              <strong className="text-white">Snap a Photo:</strong> Upload it to Nishulk Sewa with GPS
              coordinates.
            </li>
          </ol>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-6 text-[15px] sm:px-6 md:flex-row lg:px-8">
        <p>© {new Date().getFullYear()} Nishulk Sewa. Dedicated to our elders with love and reverence.</p>
        <p>Community Care. Free of Cost. Always.</p>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
