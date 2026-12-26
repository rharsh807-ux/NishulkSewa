// Shown only when VITE_DEMO=true, so a visitor does not mistake a
// demonstration for a working rescue service. Remove the setting to hide it.
const DemoNotice = () =>
  import.meta.env.VITE_DEMO === "true" ? (
    <p className="bg-marigold px-4 py-2 text-center text-[15px] font-medium text-ink">
      This is a demo. No rescue team is on call, so please do not upload real ID documents. In an
      emergency, call the National Elderline:{" "}
      <a href="tel:14567" className="font-semibold underline underline-offset-2">
        14567
      </a>
    </p>
  ) : null;

export default DemoNotice;
