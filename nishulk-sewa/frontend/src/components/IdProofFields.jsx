import { useEffect, useState } from "react";
import { CameraIcon, XIcon } from "./Icons";

const ID_TYPES = [
  "Aadhaar Card",
  "Voter ID",
  "Driving Licence",
  "PAN Card",
  "Passport",
];

const ACCEPTED = ["image/jpeg", "image/png", "application/pdf"];
const MAX_BYTES = 5 * 1024 * 1024;

const IdProofFields = ({ idType, onTypeChange, file, onFileChange }) => {
  const [preview, setPreview] = useState("");
  const [problem, setProblem] = useState("");

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const choose = (next) => {
    if (!next) return;
    if (!ACCEPTED.includes(next.type)) {
      setProblem("Choose a JPG, PNG or PDF file.");
      return;
    }
    if (next.size > MAX_BYTES) {
      setProblem("This file is over 5MB. Choose a smaller one.");
      return;
    }
    setProblem("");
    setPreview(next.type.startsWith("image/") ? URL.createObjectURL(next) : "");
    onFileChange(next);
  };

  const remove = () => {
    setPreview("");
    onFileChange(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="idType" className="label">
          Type of ID proof
        </label>
        <select
          id="idType"
          value={idType}
          onChange={(e) => onTypeChange(e.target.value)}
          required
          className="field"
        >
          <option value="">Select ID proof</option>
          {ID_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
        {idType === "Aadhaar Card" && (
          <p className="hint">You may cover the first 8 digits of your Aadhaar number.</p>
        )}
      </div>

      <div>
        <p className="label">Photo or scan of your ID</p>
        {file ? (
          <div className="flex items-center gap-4 rounded-lg border border-[#A9BFBC] p-3">
            {preview ? (
              <img src={preview} alt="Your ID proof" className="h-20 w-28 rounded-md object-cover" />
            ) : (
              <span className="flex h-20 w-28 shrink-0 items-center justify-center rounded-md bg-river-soft font-semibold text-river">
                PDF
              </span>
            )}
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <button
              type="button"
              onClick={remove}
              aria-label="Remove ID proof"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-river-mist"
            >
              <XIcon className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              choose(e.dataTransfer.files?.[0]);
            }}
            className="flex cursor-pointer items-center gap-4 rounded-lg border-2 border-dashed border-[#A9BFBC] px-5 py-5 transition-colors focus-within:border-river hover:border-river hover:bg-river-mist"
          >
            <CameraIcon className="h-8 w-8 shrink-0 text-river" />
            <span>
              <span className="block font-semibold">Choose your ID proof</span>
              <span className="text-[15px] text-ink-soft">JPG, PNG or PDF, up to 5MB</span>
            </span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={(e) => {
                choose(e.target.files?.[0]);
                e.target.value = "";
              }}
              className="sr-only"
            />
          </label>
        )}
        {problem ? (
          <p role="alert" className="mt-1.5 text-[15px] text-[#7F231F]">
            {problem}
          </p>
        ) : (
          <p className="hint">Only the admin can see this. It is used to check who you are.</p>
        )}
      </div>
    </div>
  );
};

export default IdProofFields;
