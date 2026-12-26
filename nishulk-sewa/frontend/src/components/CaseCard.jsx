import { useRef, useState } from "react";
import { SERVER_URL } from "../services/config";
import { LocationPinIcon, UserIcon, ExternalLinkIcon, ShareIcon, XIcon } from "./Icons";

const STATUS = {
  unclaimed: { label: "Awaiting Rescue", dot: "bg-marigold" },
  assigned: { label: "Volunteer Dispatched", dot: "bg-[#4F6FD0]" },
  reached: { label: "Volunteer On Site", dot: "bg-[#8A5BC2]" },
  sheltered: { label: "Safe in Shelter", dot: "bg-[#2B9AA0]" },
  family_verified: { label: "Family Verified", dot: "bg-[#B98A00]" },
  reunited: { label: "Reunited with Family", dot: "bg-[#2E8B4F]" },
};

const CaseCard = ({ item, navigate }) => {
  const dialogRef = useRef(null);
  const [photoMissing, setPhotoMissing] = useState(false);

  const imageUrl = item.elderlyPhoto
    ? (item.elderlyPhoto.startsWith("http")
        ? item.elderlyPhoto
        : `${SERVER_URL}/${item.elderlyPhoto.replace(/^\/+/, "")}`)
    : null;

  const status = item.status?.toLowerCase();
  const badge = STATUS[status] || {
    label: status?.replace(/_/g, " ") || "Reported",
    dot: "bg-ink-faint",
  };
  const canClaim = ["unclaimed", "sheltered"].includes(status);

  // WHATSAPP SHARE HELPER
  const handleShare = (e) => {
    e.stopPropagation();
    const shareText = `🚨 *Nishulk Sewa Elder Alert*\nPlease help identify this elder:\n👤 Name: ${item.name || "Unidentified"}\n📍 Location: ${item.foundLocation || "Not specified"}\n👵 Age Approx: ${item.approximateAge || "Unknown"}\n🔍 Details: ${item.specialMarks || "None"}\n🔗 View full details & claim: ${window.location.origin}/cases`;
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, "_blank");
  };

  const name = item.name || "Unidentified Elder";
  const hasMap = item.latitude != null && item.longitude != null;

  const statusLabel = (
    <span className="inline-flex items-center gap-2 font-semibold">
      <span className={`h-2.5 w-2.5 rounded-full ${badge.dot}`} />
      {badge.label}
    </span>
  );

  const ageLine = (
    <p className="text-ink-soft">
      Approx. {item.approximateAge || "Unknown"} years,{" "}
      <span className="lowercase">{item.gender || "Gender unspecified"}</span>
    </p>
  );

  const photo = (className) =>
    imageUrl && !photoMissing ? (
      <img
        src={imageUrl}
        alt={item.name || "Reported elderly citizen"}
        className={`object-cover ${className}`}
        loading="lazy"
        onError={() => setPhotoMissing(true)}
      />
    ) : (
      <span className={`flex flex-col items-center justify-center bg-river-soft text-river ${className}`}>
        <UserIcon className="mb-2 h-14 w-14" />
        <span className="font-semibold">Photo Pending Upload</span>
        <span className="text-[15px]">Case identification via marks</span>
      </span>
    );

  const mapLink = hasMap && (
    <a
      href={`https://www.google.com/maps?q=${item.latitude},${item.longitude}`}
      target="_blank"
      rel="noreferrer"
      className="link inline-flex items-center gap-1.5"
    >
      <ExternalLinkIcon className="h-4 w-4" />
      View Exact Map Coordinates
    </a>
  );

  const action = canClaim ? (
    <button onClick={() => navigate(`/claim/${item._id}`)} className="btn-river w-full">
      {status === "sheltered" ? "Claim Family Member" : "Recognize This Elder?"}
    </button>
  ) : (
    <p className="flex min-h-[48px] items-center justify-center rounded-lg bg-river-mist px-3 text-center font-semibold text-ink-soft">
      {status === "reunited"
        ? "✨ Happily Reunited with Family"
        : status === "family_verified"
        ? "🤝 Family Verification in Progress"
        : status === "assigned"
        ? "🚨 Rescue Team in Transit"
        : "Safe under volunteer supervision"}
    </p>
  );

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white">
      <button
        onClick={() => dialogRef.current?.showModal()}
        aria-label={`See full details of ${name}`}
        className="group relative block w-full overflow-hidden"
      >
        {photo("aspect-[4/3.4] w-full")}
        <span className="absolute inset-x-0 bottom-0 translate-y-full bg-river-deep/90 py-2.5 font-semibold text-white transition-transform duration-200 group-hover:translate-y-0 group-focus-visible:translate-y-0">
          See full details
        </span>
      </button>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3 text-[15px]">
          {statusLabel}
          <button
            onClick={handleShare}
            title="Share case alert on WhatsApp"
            aria-label={`Share ${name} on WhatsApp`}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-[#25D366] hover:text-ink"
          >
            <ShareIcon className="h-5 w-5" />
          </button>
        </div>

        <h3 className="mt-1 text-[26px] font-semibold leading-tight">{name}</h3>
        {ageLine}

        <p className="mt-4 flex items-start gap-2">
          <LocationPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-border-red" />
          <span className="line-clamp-2">
            <span className="sr-only">Found Location: </span>
            {item.foundLocation || "Exact location pending update"}
          </span>
        </p>

        {item.specialMarks && (
          <div className="mt-4 border-l-[3px] border-marigold pl-3">
            <p className="text-[15px] text-ink-soft">Identifying Features / Clothes</p>
            <p className="line-clamp-2">{item.specialMarks}</p>
          </div>
        )}

        {mapLink && <p className="mt-4 text-[15px]">{mapLink}</p>}

        <div className="mt-auto pt-6">{action}</div>
      </div>

      {/* FULL DETAILS */}
      <dialog
        ref={dialogRef}
        aria-label={name}
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current.close();
        }}
        className="m-auto max-h-[92vh] w-[min(920px,94vw)] overflow-y-auto rounded-xl bg-white p-0 text-ink"
      >
        <div className="grid md:grid-cols-2">
          {photo("h-72 w-full md:h-full md:min-h-[460px]")}

          <div className="flex flex-col p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              {statusLabel}
              <button
                onClick={() => dialogRef.current?.close()}
                aria-label="Close details"
                className="-mr-3 -mt-3 flex h-12 w-12 items-center justify-center rounded-full hover:bg-river-mist"
              >
                <XIcon className="h-6 w-6" />
              </button>
            </div>
            <h3 className="headline text-3xl">{name}</h3>
            <div className="mt-1 text-lg">{ageLine}</div>

            <dl className="my-6 space-y-4">
              <div>
                <dt className="text-[15px] text-ink-soft">Found Location</dt>
                <dd>{item.foundLocation || "Exact location pending update"}</dd>
                {mapLink && <dd className="mt-1">{mapLink}</dd>}
              </div>
              {item.specialMarks && (
                <div>
                  <dt className="text-[15px] text-ink-soft">Identifying Features / Clothes</dt>
                  <dd>{item.specialMarks}</dd>
                </div>
              )}
              {item.description && (
                <div>
                  <dt className="text-[15px] text-ink-soft">Condition & Observations</dt>
                  <dd className="whitespace-pre-line">{item.description}</dd>
                </div>
              )}
            </dl>

            <div className="mt-auto space-y-3">
              {action}
              <button onClick={handleShare} className="btn-line w-full">
                <ShareIcon className="h-5 w-5" />
                Share on WhatsApp
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </article>
  );
};

export default CaseCard;
