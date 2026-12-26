import { useEffect, useRef, useState } from "react";

// "Are you sure?" window. `answer` gets false when cancelled, true when
// confirmed, or the typed text when the question asks for a reason.
const ConfirmDialog = ({ question, answer }) => {
  const dialogRef = useRef(null);
  const [text, setText] = useState("");
  const { title, message, confirmText = "Yes", danger = false, inputLabel } = question;

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
    // Start on the safe choice: Cancel when the action is destructive
    dialogRef.current.querySelector("[data-first]")?.focus();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        answer(false);
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) answer(false);
      }}
      className="m-auto w-[min(440px,92vw)] rounded-xl bg-white p-0 text-ink shadow-2xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          answer(inputLabel ? text.trim() : true);
        }}
        className="p-6 sm:p-7"
      >
        <h2 id="confirm-title" className="text-2xl font-semibold leading-tight">
          {title}
        </h2>
        {message && <p className="mt-2 text-base leading-relaxed text-ink-soft">{message}</p>}

        {inputLabel && (
          <div className="mt-5">
            <label htmlFor="confirm-text" className="label">
              {inputLabel}
            </label>
            <textarea
              id="confirm-text"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              data-first
              className="field"
            />
          </div>
        )}

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => answer(false)}
            data-first={danger && !inputLabel ? "" : undefined}
            className="btn-line"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={Boolean(inputLabel) && !text.trim()}
            data-first={!danger && !inputLabel ? "" : undefined}
            className={danger ? "btn bg-border-red text-white hover:bg-[#7F231F]" : "btn-river"}
          >
            {confirmText}
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default ConfirmDialog;
