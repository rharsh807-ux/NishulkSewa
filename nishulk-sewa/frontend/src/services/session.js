import API from "./api";

export const getStoredUser = () => {
  try {
    return localStorage.getItem("token")
      ? JSON.parse(localStorage.getItem("user") || "null")
      : null;
  } catch {
    return null;
  }
};

// Picks up changes made by an admin, such as an approved volunteer request
export const refreshStoredUser = async () => {
  const stored = getStoredUser();
  if (!stored) return null;

  const token = localStorage.getItem("token");
  const res = await API.get("/users/me");

  // Logged out, or in as someone else, while waiting
  if (localStorage.getItem("token") !== token) return getStoredUser();

  const user = { ...stored, ...res.data };
  localStorage.setItem("user", JSON.stringify(user));
  return user;
};
