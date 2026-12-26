import { useState } from "react";

// Two paintings of one family, years apart. Dragging moves between them.
const ThenNow = ({ className = "" }) => {
  const [split, setSplit] = useState(50);
  const [touched, setTouched] = useState(false);

  return (
    <div
      className={`then-now relative select-none overflow-hidden ${className}`}
      data-intro={!touched}
      style={touched ? { "--split": `${split}%` } : undefined}
    >
      <img
        src="/login-right.jpg"
        alt="A grown son walking hand in hand with his elderly parents at sunset"
        className="absolute inset-0 h-full w-full object-cover"
        draggable={false}
      />
      <img
        src="/login-left.jpg"
        alt="Young parents walking hand in hand with their small child at sunset"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ clipPath: "inset(0 calc(100% - var(--split)) 0 0)" }}
        draggable={false}
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#2b1206]/85 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between gap-6 p-5 text-lg font-semibold leading-snug text-white sm:p-7 sm:text-2xl">
        <p className="max-w-[9em] text-balance">Once they held our hands</p>
        <p className="max-w-[8em] text-balance text-right">Now we hold theirs</p>
      </div>

      <input
        type="range"
        min="0"
        max="100"
        value={split}
        onPointerDown={() => setTouched(true)}
        onChange={(e) => {
          setTouched(true);
          setSplit(Number(e.target.value));
        }}
        aria-label="Move between the two pictures"
        className="absolute inset-0 z-10 m-0 h-full w-full cursor-ew-resize"
      />

      <div
        className="handle pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white"
        style={{ left: "var(--split)" }}
      >
        <span className="absolute left-1/2 top-[42%] flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-river shadow-lg">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
          </svg>
        </span>
      </div>
    </div>
  );
};

export default ThenNow;
