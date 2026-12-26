import { useState } from "react";

const PasswordInput = (props) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className="field pr-20"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-1 right-1 rounded-md px-3.5 text-[15px] font-semibold text-river hover:bg-river-mist"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
};

export default PasswordInput;
