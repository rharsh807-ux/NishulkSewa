import { useState } from "react";

const LENGTH = 6;

// One real input drawn as six boxes, so typing, pasting, screen readers and
// the phone's "code from email" suggestion all work normally.
const OtpInput = ({ value, onChange, onComplete, disabled }) => {
  const [focused, setFocused] = useState(false);

  const handleChange = (e) => {
    const code = e.target.value.replace(/\D/g, "").slice(0, LENGTH);
    onChange(code);
    if (code.length === LENGTH && code !== value) onComplete?.(code);
  };

  return (
    <div className="relative">
      <div aria-hidden="true" className="grid grid-cols-6 gap-2 sm:gap-3">
        {Array.from({ length: LENGTH }, (_, index) => {
          const current = focused && index === Math.min(value.length, LENGTH - 1);
          return (
            <span
              key={index}
              className={`flex h-16 items-center justify-center rounded-lg border text-3xl font-semibold tabular-nums ${
                current ? "border-river ring-[3px] ring-river/20" : "border-[#A9BFBC]"
              }`}
            >
              {value[index] || ""}
            </span>
          );
        })}
      </div>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label="6-digit code"
        value={value}
        readOnly={disabled}
        autoFocus
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 h-full w-full cursor-text text-base opacity-0"
      />
    </div>
  );
};

export default OtpInput;
