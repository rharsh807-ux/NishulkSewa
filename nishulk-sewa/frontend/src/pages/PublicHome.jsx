import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import CaseCard from "../components/CaseCard";
import ThenNow from "../components/ThenNow";
import { SearchIcon, PhoneIcon } from "../components/Icons";

const STEPS = [
  {
    title: "Spot & Report",
    text: "Anyone can report a wandering elder using their phone. Take a clear photo, describe their clothes, and drop a location pin on the map.",
    note: "Takes less than 2 minutes",
  },
  {
    title: "Sanctuary & Safety",
    text: "Local volunteers dispatch to the scene. The elder is provided with food, water, immediate medical evaluation, and safe lodging at a verified shelter.",
    note: "Protected round-the-clock",
  },
  {
    title: "Verification & Reunion",
    text: "Family claims are cross-checked by our NGO verification officers to ensure safety before bringing the elder home with celebration and care.",
    note: "Safe, verified handovers",
  },
];

const PublicHome = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [recentCases, setRecentCases] = useState([]);
  const [loadingCases, setLoadingCases] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    reunited: 0,
    sheltered: 0,
  });

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const res = await API.get("/cases");
        const allCases = Array.isArray(res.data) ? res.data : [];
        
        // Take 3 most recent cases for preview
        setRecentCases(allCases.slice(0, 3));

        setStats({
          total: allCases.length,
          reunited: allCases.filter((c) => c.status === "reunited").length,
          sheltered: allCases.filter((c) => c.status === "sheltered").length,
        });
      } catch (err) {
        console.error("Error fetching homepage cases:", err);
      } finally {
        setLoadingCases(false);
      }
    };

    fetchHomeData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const text = query.trim();
    navigate(text ? `/cases?q=${encodeURIComponent(text)}` : "/cases");
  };

  const figures = [
    { value: stats.total, label: "Elders Reported" },
    { value: stats.reunited, label: "Families Reunited" },
    { value: stats.sheltered, label: "Currently Sheltered" },
    { value: "100%", label: "Free & Selfless" },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* HERO */}
      <section className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[6fr_5fr] lg:gap-14 lg:px-8 lg:py-14">
        <div>
          <h1 className="headline text-[40px] sm:text-6xl">
            Every lost elder has a family praying for their safe return.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft sm:text-xl">
            Nishulk Sewa is a selfless, volunteer-powered network helping lost, wandering, and
            shelter-bound elderly citizens reunite with their loved ones. 100% free of cost, driven
            purely by empathy.
          </p>

          <form onSubmit={handleSearch} role="search" className="mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search by elder's name, city, clothes, identifying marks"
                placeholder="Elder's name, city, clothes..."
                className="field pl-11"
              />
            </div>
            <button type="submit" className="btn-river">
              Search Elder Directory
            </button>
          </form>

          <p className="mt-6 flex items-center gap-2 font-semibold">
            <PhoneIcon className="h-5 w-5 text-border-red" />
            Need Urgent Help?
          </p>
          <p className="mt-1 text-ink-soft">
            National Elderline:{" "}
            <a href="tel:14567" className="link">
              14567
            </a>
          </p>
        </div>

        <ThenNow className="aspect-square w-full max-w-[540px] rounded-xl lg:justify-self-end" />
      </section>

      {/* TWO WAYS IN */}
      <section className="grid md:grid-cols-2">
        <div className="flex bg-marigold md:justify-end">
          <div className="flex w-full flex-col items-start px-4 py-12 sm:px-6 lg:max-w-[640px] lg:px-8 lg:py-16 lg:pr-14">
            <p className="font-medium">Good Samaritans & Public</p>
            <h2 className="headline mt-1 text-3xl sm:text-4xl">Found an Elder Wandering?</h2>
            <p className="mb-8 mt-4 max-w-[50ch] text-lg leading-relaxed">
              Spot someone elderly who looks lost, confused, or alone on the streets? Upload a photo
              and GPS location in 2 minutes. Our nearby volunteers and partner shelters respond
              immediately.
            </p>
            <button onClick={() => navigate("/report")} className="btn mt-auto bg-ink text-white hover:bg-river-deep">
              Report an Elder in Need
            </button>
          </div>
        </div>

        <div className="flex bg-river text-white">
          <div className="flex w-full flex-col items-start px-4 py-12 sm:px-6 lg:max-w-[640px] lg:px-8 lg:py-16 lg:pl-14">
            <p className="font-medium text-river-soft">Family Members & Guardians</p>
            <h2 className="headline mt-1 text-3xl !text-white sm:text-4xl">
              Looking for a Lost Family Member?
            </h2>
            <p className="mb-8 mt-4 max-w-[50ch] text-lg leading-relaxed text-river-mist">
              Browse our real-time database of reported and sheltered elders. Search by appearance,
              clothes, and last-seen locations, and submit an instant family claim to begin the
              reunion.
            </p>
            <button onClick={() => navigate("/cases")} className="btn mt-auto bg-white text-ink hover:bg-river-soft">
              Search Elder Directory
            </button>
          </div>
        </div>
      </section>

      {/* RECENT ELDERS */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mb-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-semibold text-border-red">Urgent Attention Needed</p>
            <h2 className="headline mt-1 text-3xl sm:text-[44px]">
              Can You Recognize Any of These Elders?
            </h2>
            <p className="mt-4 text-lg text-ink-soft">
              These elderly citizens were recently found disoriented or wandering. Every share brings
              them one step closer to their home.
            </p>
          </div>
          <Link to="/cases" className="link text-lg">
            View all cases
          </Link>
        </div>

        {loadingCases ? (
          <p className="py-16 text-lg text-ink-soft">Loading recent records...</p>
        ) : recentCases.length === 0 ? (
          <div className="rounded-xl bg-river-mist px-6 py-10 sm:px-10">
            <h3 className="text-2xl font-semibold">All Known Cases Sheltered</h3>
            <p className="mt-2 text-lg text-ink-soft">
              If you come across anyone in need, please submit a report immediately.
            </p>
            <Link to="/report" className="btn-river mt-6">
              Report a New Case
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentCases.map((item) => (
              <CaseCard key={item._id} item={item} navigate={navigate} />
            ))}
          </div>
        )}
      </section>

      {/* FIGURES: real counts only, hidden until there is a first case */}
      {stats.total > 0 && (
      <section className="border-y border-line">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
          {figures.map((figure) => (
            <div key={figure.label} className="flex flex-col-reverse">
              <dt className="text-lg text-ink-soft">{figure.label}</dt>
              <dd className="headline text-5xl !text-river">{figure.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      )}

      {/* HOW IT WORKS */}
      <section className="bg-river-mist">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <p className="font-semibold text-river">Simple & Humane</p>
          <h2 className="headline mt-1 max-w-2xl text-3xl sm:text-[44px]">
            How Nishulk Sewa Reunites Families
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">
            We bridge the gap between compassionate citizens, verified old-age shelters, and frantic
            families searching for their parents.
          </p>

          <ol className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-0">
            {STEPS.map((step, index) => (
              <li key={step.title} className="relative pl-16 lg:pl-0 lg:pr-10">
                {/* the walk home: a dotted path between map pins */}
                {index < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-[-40px] left-[21px] top-14 border-l-[3px] border-dotted border-river/50 lg:bottom-auto lg:left-14 lg:right-2 lg:top-6 lg:border-l-0 lg:border-t-[3px]"
                  />
                )}
                <span className="absolute left-0 top-0 lg:static">
                  <svg viewBox="0 0 44 54" className="h-[54px] w-11" aria-hidden="true">
                    <path
                      d="M22 1C10.4 1 1 10.3 1 21.8 1 36.500 22 53 22 53s21-16.500 21-31.200C43 10.300 33.600 1 22 1z"
                      className={index === STEPS.length - 1 ? "fill-marigold" : "fill-river"}
                    />
                    <text
                      x="22"
                      y="29"
                      textAnchor="middle"
                      className={`text-[20px] font-bold ${index === STEPS.length - 1 ? "fill-ink" : "fill-white"}`}
                    >
                      {index + 1}
                    </text>
                  </svg>
                </span>
                <h3 className="text-2xl font-semibold lg:mt-5">{step.title}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-ink-soft">{step.text}</p>
                <p className="mt-3 font-semibold text-river">{step.note}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* WHY IT MATTERS */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[7fr_5fr] lg:gap-16 lg:px-8 lg:py-24">
          <blockquote className="headline text-3xl sm:text-5xl">
            “No elder should spend their twilight years lost in fear on a cold pavement.”
          </blockquote>
          <div>
            <p className="text-lg leading-relaxed text-ink-soft">
              Many elders suffering from Alzheimer’s, dementia, or memory fatigue wander away from
              home unable to recall their address or phone number. They aren’t abandoned—they are
              simply lost. With your vigilance, we can guide them home.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/become-volunteer" className="btn-river">
                Become a Volunteer
              </Link>
              <Link to="/cases" className="btn-line">
                Browse Missing Elders
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default PublicHome;
