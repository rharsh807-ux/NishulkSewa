import { useEffect, useState } from "react";
import API from "../services/api";

// For files that only some logged-in people may open. A normal link cannot
// carry the login, so the file is fetched first and then shown.
const PrivateFile = ({ path, label, className = "", asLink = false }) => {
  const [file, setFile] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let url;
    let closed = false;

    API.get(path, { responseType: "blob" })
      .then((res) => {
        if (closed) return;
        url = URL.createObjectURL(res.data);
        setFile({ url, isImage: res.data.type.startsWith("image/") });
      })
      .catch(() => !closed && setFailed(true));

    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);

  if (!file) {
    return (
      <span className={`flex items-center justify-center text-sm text-ink-soft ${asLink ? "" : className}`}>
        {failed ? "File not available" : "Opening..."}
      </span>
    );
  }

  return (
    <a
      href={file.url}
      target="_blank"
      rel="noreferrer"
      className={asLink ? className : "block"}
    >
      {asLink ? (
        label
      ) : file.isImage ? (
        <img src={file.url} alt={label} className={className} />
      ) : (
        <span className={`flex items-center justify-center font-semibold text-river ${className}`}>
          View document ↗
        </span>
      )}
    </a>
  );
};

export default PrivateFile;
