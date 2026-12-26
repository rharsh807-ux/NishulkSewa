import { useEffect, useRef, useState } from "react";
import API from "../services/api";
import { XIcon } from "./Icons";

// The ID proof sits next to the decision, so it is always seen before approving.
const VolunteerReview = ({ person, onClose, onDone }) => {
  const dialogRef = useRef(null);
  const [proof, setProof] = useState(null);
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();

    let url;
    let closed = false;

    // Fetched with the admin's login, because the file has no public link
    API.get(`/admin/volunteers/${person._id}/id-proof`, { responseType: "blob" })
      .then((res) => {
        if (closed) return;
        url = URL.createObjectURL(res.data);
        setProof({ url, isPdf: res.data.type === "application/pdf" });
      })
      .catch(() => !closed && setError("Could not open the ID proof."));

    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [person._id]);

  const decide = async (action, body) => {
    try {
      setSaving(true);
      setError("");
      await API.put(`/admin/volunteers/${action}/${person._id}`, body);
      onDone(
        action === "approve"
          ? `${person.name} is now a volunteer.`
          : `${person.name}'s request was rejected.`
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your decision. Please try again.");
      setSaving(false);
    }
  };

  const details = [
    ["Phone", person.phone],
    ["Email", person.email],
    ["ID proof", person.idProofType],
    [
      "Request sent",
      person.volunteerAppliedAt &&
        new Date(person.volunteerAppliedAt).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }),
    ],
    ["Account", person.role === "public" ? "Existing user" : "New registration"],
  ];

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label={`Volunteer request from ${person.name}`}
      className="m-auto max-h-[92vh] w-[min(1000px,94vw)] overflow-y-auto rounded-xl bg-white p-0 text-ink"
    >
      <div className="grid md:grid-cols-[3fr_2fr]">
        <div className="flex min-h-[280px] items-center justify-center bg-river-mist p-4 md:min-h-[520px]">
          {proof?.isPdf ? (
            <iframe title="ID proof" src={proof.url} className="h-[70vh] w-full bg-white" />
          ) : proof ? (
            <a href={proof.url} target="_blank" rel="noreferrer" title="Open full size">
              <img src={proof.url} alt={`ID proof of ${person.name}`} className="max-h-[75vh] object-contain" />
            </a>
          ) : (
            <p className="text-ink-soft">{error ? "No preview" : "Opening ID proof..."}</p>
          )}
        </div>

        <div className="flex flex-col p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-2xl font-semibold leading-tight">{person.name}</h2>
            <button
              onClick={() => dialogRef.current.close()}
              aria-label="Close"
              className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-river-mist"
            >
              <XIcon className="h-6 w-6" />
            </button>
          </div>

          <dl className="my-5 space-y-3">
            {details.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-ink-soft">{label}</dt>
                <dd className="break-words">{value || "Not provided"}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-auto space-y-3">
            {error && (
              <p role="alert" className="notice-error">
                {error}
              </p>
            )}

            {person.volunteerStatus !== "pending" ? (
              <p className="text-ink-soft">This person is already an approved volunteer.</p>
            ) : rejecting ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  decide("reject", { reason });
                }}
                className="space-y-3"
              >
                <div>
                  <label htmlFor="reason" className="label">
                    Reason for rejecting
                  </label>
                  <textarea
                    id="reason"
                    rows={3}
                    maxLength={300}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. The photo is blurred. Please send a clear one."
                    required
                    autoFocus
                    className="field"
                  />
                  <p className="hint">The person will see this. Their ID proof will be deleted.</p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn w-full bg-border-red text-white hover:bg-[#7F231F]"
                >
                  {saving ? "Saving..." : "Reject request"}
                </button>
                <button type="button" onClick={() => setRejecting(false)} className="btn-line w-full">
                  Go back
                </button>
              </form>
            ) : (
              <>
                <button
                  onClick={() => decide("approve")}
                  disabled={saving || !proof}
                  className="btn-river w-full"
                >
                  {saving ? "Saving..." : "Approve Volunteer"}
                </button>
                <button onClick={() => setRejecting(true)} disabled={saving} className="btn-line w-full">
                  Reject
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default VolunteerReview;
