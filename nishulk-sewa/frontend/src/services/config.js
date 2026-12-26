// Where the backend runs. Set VITE_API_URL in frontend/.env before building
// for your real site. Without it, the built site expects the backend at its
// own address.
const address =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:3000" : window.location.origin);

const clean = address.trim().replace(/\/+$/, "");

// Some hosts give only a name, such as my-api.onrender.com
export const SERVER_URL = /^https?:\/\//.test(clean) ? clean : `https://${clean}`;
