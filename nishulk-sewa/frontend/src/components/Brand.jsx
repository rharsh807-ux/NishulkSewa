import { Link } from "react-router-dom";

const Brand = ({ note, light = false }) => (
  <Link to="/" className="flex items-center gap-3">
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-white">
      <img
        src="/logo.png"
        alt="Nishulk Sewa Logo"
        className="h-full w-full object-contain"
      />
    </span>
    <span className="leading-tight">
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className={`text-[22px] font-bold ${light ? "text-white" : "text-river-deep"}`}>
          Nishulk Sewa
        </span>
        <span lang="hi" className={`text-[15px] font-semibold ${light ? "text-marigold" : "text-river"}`}>
          नि:शुल्क सेवा
        </span>
      </span>
      {note && (
        <span className={`block text-sm ${light ? "text-river-soft" : "text-ink-soft"}`}>
          {note}
        </span>
      )}
    </span>
  </Link>
);

export default Brand;
