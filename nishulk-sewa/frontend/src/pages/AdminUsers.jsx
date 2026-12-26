
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import API from "../services/api";
import { useNotification } from "../context/NotificationContext";
import AdminSidebar from "../components/AdminSidebar";

const categories = [
  {
    id: "all",
    title: "All Users",
    description: "Everyone registered on Nishulk Sewa",
    role: null,
    icon: "◉",
  },
  {
    id: "ngo",
    title: "NGO Admins",
    description: "Partner organisations and their administrators",
    role: "ngo",
    icon: "⌂",
  },
  {
    id: "ngo_volunteer",
    title: "NGO Volunteers",
    description: "Volunteers associated with partner NGOs",
    role: "ngo_volunteer",
    icon: "♧",
  },
  {
    id: "volunteer",
    title: "Rescue Volunteers",
    description: "People helping with rescue operations",
    role: "volunteer",
    icon: "♡",
  },
];

const AdminUsers = () => {
  const { ask, notifySuccess } = useNotification();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("category") || "";
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [actionId, setActionId] = useState(null);

  const fetchUsers = async () => {
    try {
      setError("");
      const res = await API.get("/admin/users");
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const category = categories.find(
    item => item.id === selectedCategory
  );

  const filteredUsers = useMemo(() => {
    let result = users;

    if (category?.role) {
      result = result.filter(user => user.role === category.role);
    }

    // NGOs waiting for approval come first
    if (category?.role === "ngo") {
      result = [...result].sort((a, b) => Number(a.isApproved) - Number(b.isApproved));
    }

    const query = search.trim().toLowerCase();

    if (query) {
      result = result.filter(user =>
        [
          user.name,
          user.email,
          user.phone,
          user.organizationName,
          user.ngoId?.name,
          user.ngoId?.organizationName,
        ].some(value => value?.toLowerCase().includes(query))
      );
    }

    return result;
  }, [users, category, search]);

  const categoryCount = (id) => {
    const selected = categories.find(item => item.id === id);
    return selected?.role
      ? users.filter(user => user.role === selected.role).length
      : users.length;
  };

  const toggleBlock = async (user) => {
    const action = user.isBlocked ? "unblock" : "block";

    const confirmed = await ask({
      title: user.isBlocked ? `Unblock ${user.name}?` : `Block ${user.name}?`,
      message: user.isBlocked
        ? "They will be able to log in again."
        : "They will not be able to log in until you unblock them.",
      confirmText: user.isBlocked ? "Unblock" : "Block",
      danger: !user.isBlocked,
    });

    if (!confirmed) return;

    try {
      setActionId(user._id);
      await API.put(`/admin/volunteers/${action}/${user._id}`);
      await fetchUsers();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        `Unable to ${action} this volunteer.`
      );
    } finally {
      setActionId(null);
    }
  };

  const approveNgo = async (user) => {
    const confirmed = await ask({
      title: `Approve ${user.organizationName}?`,
      message: `${user.name} will be able to log in and manage NGO volunteers.`,
      confirmText: "Approve NGO",
    });

    if (!confirmed) return;

    try {
      setActionId(user._id);
      await API.put(`/admin/ngos/approve/${user._id}`);
      notifySuccess(`${user.name} can now log in.`, `${user.organizationName} approved`);
      window.dispatchEvent(new Event("ngoRequestsUpdated"));
      await fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to approve this NGO.");
    } finally {
      setActionId(null);
    }
  };

  const isPendingNgo = (user) => user.role === "ngo" && !user.isApproved;

  const deleteUser = async (user) => {
    const confirmed = await ask(
      isPendingNgo(user)
        ? {
            title: `Reject ${user.organizationName}?`,
            message: "This deletes the request. They can register again.",
            confirmText: "Reject",
            danger: true,
          }
        : {
            title: `Delete ${user.name}'s account?`,
            message: "This is permanent and cannot be undone.",
            confirmText: "Delete account",
            danger: true,
          }
    );

    if (!confirmed) return;

    try {
      setActionId(user._id);
      await API.delete(`/admin/users/${user._id}`);
      window.dispatchEvent(new Event("ngoRequestsUpdated"));
      await fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to delete user.");
    } finally {
      setActionId(null);
    }
  };

  const openCategory = (id) => {
    setSearch("");
    setSearchParams({ category: id });
  };

  const statusLabel = (user) => {
    if (user.isBlocked) return "Blocked";
    if (user.role === "volunteer" && !user.isApproved) return "Pending";
    if (user.role === "ngo" && !user.isApproved) return "Pending";
    return "Active";
  };

  const statusStyle = (user) => {
    const status = statusLabel(user);

    if (status === "Blocked") return "bg-red-100 text-red-700";
    if (status === "Pending") return "bg-amber-100 text-amber-700";
    return "bg-green-100 text-green-700";
  };

  return (
    <div className="flex min-h-screen bg-[#EBF4F4]">
      <AdminSidebar />

      <main className="min-w-0 flex-1 px-5 py-8 md:px-9">

        <header className="mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#9C5B0D]">
            Nishulk Sewa / Administration
          </p>

          <h1 className="font-serif text-4xl text-[#204144]">
            {category ? category.title : "People & Organisations"}
          </h1>

          <p className="mt-2 text-sm text-[#667F7E]">
            {category
              ? category.description
              : "Manage everyone contributing to the rescue network."}
          </p>
        </header>

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={fetchUsers}
              className="ml-3 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <p className="py-12 text-center text-[#667F7E]">
            Loading people and organisations...
          </p>
        ) : (
          <>
            {!selectedCategory ? (
              <>
                <section className="mb-7 grid grid-cols-2 gap-4 xl:grid-cols-4">
                  {categories.map(item => (
                    <button
                      key={item.id}
                      onClick={() => openCategory(item.id)}
                      className="group rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#4C979E] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#4C979E]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E7EFF0] text-2xl text-[#2B6166]">
                          {item.icon}
                        </span>
                        <span className="text-lg text-[#9C5B0D] transition group-hover:translate-x-1">
                          ↗
                        </span>
                      </div>

                      <p className="mt-5 font-serif text-xl text-[#204144]">
                        {item.title}
                      </p>

                      <p className="mt-2 min-h-10 text-xs leading-5 text-[#799392]">
                        {item.description}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-[#DDEDEC] pt-4">
                        <span className="text-2xl font-semibold text-[#2B6166]">
                          {categoryCount(item.id)}
                        </span>
                        <span className="text-xs text-[#9C5B0D]">
                          View directory →
                        </span>
                      </div>
                    </button>
                  ))}
                </section>

                <div className="rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-5">
                  <h2 className="font-serif text-xl text-[#204144]">
                    Account overview
                  </h2>
                  <p className="mt-1 text-sm text-[#667F7E]">
                    A quick look at the people in your network.
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
                    {categories.map(item => (
                      <div key={item.id}>
                        <p className="text-xs text-[#799392]">{item.title}</p>
                        <p className="mt-1 text-2xl font-semibold text-[#2B6166]">
                          {categoryCount(item.id)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={() => setSearchParams({})}
                  className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#418288] hover:text-[#204144]"
                >
                  ← Back to categories
                </button>

                <section className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-[#667F7E]">
                      {filteredUsers.length} accounts found
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Search name, email, phone or NGO..."
                      className="min-w-0 flex-1 rounded-lg border border-[#C7DEDD] bg-[#FFFFFF] px-4 py-3 text-sm outline-none focus:border-[#4C979E] sm:w-80"
                    />

                    <button
                      onClick={fetchUsers}
                      className="rounded-lg bg-[#2B6166] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1F4E53]"
                    >
                      Refresh
                    </button>
                  </div>
                </section>

                {filteredUsers.length === 0 ? (
                  <div className="rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-12 text-center">
                    <h2 className="font-serif text-2xl text-[#204144]">
                      No accounts found
                    </h2>
                    <p className="mt-2 text-sm text-[#667F7E]">
                      Try another search or check back later.
                    </p>
                  </div>
                ) : (
                  <section className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                    {filteredUsers.map(user => (
                      <article
                        key={user._id}
                        className="rounded-xl border border-[#CFE5E4] bg-[#FFFFFF] p-5 shadow-sm transition hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E7EFF0] font-serif text-xl text-[#2B6166]">
                              {user.name?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <div className="min-w-0">
                              <h2 className="truncate font-semibold text-[#204144]">
                                {user.name}
                              </h2>
                              <p className="text-xs text-[#799392]">
                                {user.role?.replace("_", " ")}
                              </p>
                            </div>
                          </div>

                          <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(user)}`}>
                            {statusLabel(user)}
                          </span>
                        </div>

                        <div className="my-4 space-y-2 border-t border-[#DDEDEC] pt-4 text-sm text-[#596E6D]">
                          <p>
                            <span className="font-medium text-[#295256]">Phone:</span>{" "}
                            {user.phone || "Not provided"}
                          </p>
                          <p className="break-all">
                            <span className="font-medium text-[#295256]">Email:</span>{" "}
                            {user.email || "Not provided"}
                          </p>

                          {user.role === "ngo" && (
                            <p>
                              <span className="font-medium text-[#295256]">Organisation:</span>{" "}
                              {user.organizationName || "Not provided"}
                            </p>
                          )}

                          {user.role === "ngo_volunteer" && (
                            <p>
                              <span className="font-medium text-[#295256]">Associated NGO:</span>{" "}
                              {user.ngoId?.organizationName ||
                                user.ngoId?.name ||
                                "Not linked"}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 border-t border-[#DDEDEC] pt-4">
                          {(user.volunteerStatus === "pending" ||
                            (user.role === "volunteer" && !user.isApproved)) && (
                            <Link
                              to="/admin/volunteers"
                              className="rounded-lg bg-[#2B6166] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1F4E53]"
                            >
                              Review volunteer request
                            </Link>
                          )}

                          {isPendingNgo(user) && (
                            <button
                              disabled={actionId === user._id}
                              onClick={() => approveNgo(user)}
                              className="rounded-lg bg-[#2B6166] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1F4E53] disabled:opacity-50"
                            >
                              Approve NGO
                            </button>
                          )}

                          {user.role === "volunteer" && user.isApproved && (
                            <button
                              disabled={actionId === user._id}
                              onClick={() => toggleBlock(user)}
                              className="rounded-lg border border-[#C7DEDD] px-3 py-2 text-xs font-semibold text-[#765D4B] hover:bg-[#F5E8DF] disabled:opacity-50"
                            >
                              {user.isBlocked ? "Unblock" : "Block"}
                            </button>
                          )}

                          <button
                            disabled={actionId === user._id}
                            onClick={() => deleteUser(user)}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {isPendingNgo(user) ? "Reject" : "Delete account"}
                          </button>
                        </div>
                      </article>
                    ))}
                  </section>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default AdminUsers;
