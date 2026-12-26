
import React, { useEffect, useState } from "react";
import PrivateFile from "../components/PrivateFile";
import API from "../services/api";
import { SERVER_URL } from "../services/config";

const initialForm = {
  visitDate: new Date().toLocaleDateString("en-CA"),
  findings: "",
  relationshipConfirmed: "true",
};

const NgoVolunteerDashboard = () => {
  // USER AND GENERAL DASHBOARD
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // FAMILY VERIFICATION
  const [tasks, setTasks] = useState([]);
  const [reports, setReports] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [evidence, setEvidence] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // RESCUE OPERATIONS
  const [nearbyCases, setNearbyCases] = useState([]);
  const [activeRescues, setActiveRescues] = useState([]);
  const [nearbyShelters, setNearbyShelters] = useState([]);
  const [selectedShelters, setSelectedShelters] = useState({});
  const [rescueLoading, setRescueLoading] = useState(false);
  const [rescueActionLoading, setRescueActionLoading] = useState("");
  const [rescueMessage, setRescueMessage] = useState("");
  const [rescueError, setRescueError] = useState("");

  // SECTION CONTROLS
  const [showNearbyCases, setShowNearbyCases] = useState(true);
  const [showActiveRescues, setShowActiveRescues] = useState(true);
  const [showTasks, setShowTasks] = useState(true);
  const [showReports, setShowReports] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    try {
      const parsedUser = JSON.parse(storedUser || "{}");

      if (
        !localStorage.getItem("token") ||
        parsedUser.role !== "ngo_volunteer"
      ) {
        window.location.href = "/login";
        return;
      }

      setUser(parsedUser);
      fetchDashboardData();
      fetchRescueData();
    } catch {
      window.location.href = "/login";
    }
  }, []);

  // Refresh nearby rescue data without reloading the page.
  useEffect(() => {
    const interval = setInterval(() => {
      fetchRescueData();
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  // ------------------------------------------------
  // FAMILY VERIFICATION DATA
  // ------------------------------------------------

  const fetchDashboardData = async () => {
    try {
      setError("");

      const [taskRes, reportRes] = await Promise.all([
        API.get("/claims/volunteer/tasks"),
        API.get("/claims/volunteer/my-verifications"),
      ]);

      const taskData = taskRes.data;
      const reportData = reportRes.data;

      setTasks(
        Array.isArray(taskData)
          ? taskData
          : taskData.tasks || []
      );

      setReports(
        Array.isArray(reportData)
          ? reportData
          : reportData.verifications || []
      );
    } catch (err) {
      console.error("Dashboard loading error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load family verification information."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFormChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleEvidenceChange = (e) => {
    const files = Array.from(e.target.files || []);

    const invalidFile = files.find(
      (file) => !file.type.startsWith("image/")
    );

    if (invalidFile) {
      setError("Only image files are allowed.");
      e.target.value = "";
      return;
    }

    const oversizedFile = files.find(
      (file) => file.size > 5 * 1024 * 1024
    );

    if (oversizedFile) {
      setError("Each image must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setEvidence((previousFiles) => {
      const combinedFiles = [...previousFiles, ...files];

      if (combinedFiles.length > 5) {
        setError("Maximum 5 images are allowed.");
        return previousFiles;
      }

      setError("");
      return combinedFiles;
    });

    e.target.value = "";
  };

  const removeEvidence = (index) => {
    setEvidence((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const handleStartVerification = (task) => {
    setSelectedTask(task);
    setForm(initialForm);
    setEvidence([]);
    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();

    if (!selectedTask) return;

    if (!form.findings.trim()) {
      setError("Please enter your verification findings.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setMessage("");

      const formData = new FormData();

      formData.append("visitDate", form.visitDate);
      formData.append("findings", form.findings.trim());
      formData.append(
        "relationshipConfirmed",
        form.relationshipConfirmed
      );

      evidence.forEach((file) => {
        formData.append("evidence", file);
      });

      const res = await API.post(
        `/claims/volunteer/submit/${selectedTask._id}`,
        formData
      );

      setMessage(
        res.data.message ||
        "Verification report submitted successfully."
      );

      setSelectedTask(null);
      setForm(initialForm);
      setEvidence([]);

      await fetchDashboardData();
    } catch (err) {
      console.error("Verification submission error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to submit verification report."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ------------------------------------------------
  // LOCATION AND RESCUE OPERATIONS
  // ------------------------------------------------

  const getCurrentCoordinates = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(
          new Error("Geolocation is not supported by this browser.")
        );
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (geoError) => reject(geoError),
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        }
      );
    });
  };

  const fetchRescueData = async () => {
    try {
      setRescueLoading(true);
      setRescueError("");

      const [nearbyRes, activeRes] = await Promise.all([
        API.get("/cases/unclaimed"),
        API.get("/cases/volunteer"),
      ]);

      const nearby = Array.isArray(nearbyRes.data)
        ? nearbyRes.data
        : nearbyRes.data.cases || [];

      const active = Array.isArray(activeRes.data)
        ? activeRes.data
        : activeRes.data.cases || [];

      setNearbyCases(nearby);

      setActiveRescues(
        active.filter((item) => item.status === "assigned")
      );
    } catch (err) {
      console.error("Rescue data error:", err);

      setRescueError(
        err.response?.data?.message ||
        "Unable to load rescue operations."
      );
    } finally {
      setRescueLoading(false);
    }
  };

  const fetchNearbyShelters = async () => {
    try {
      setRescueError("");

      const coordinates = await getCurrentCoordinates();

      // Update the volunteer's latest GPS coordinates.
      await API.put("/cases/location", coordinates);

      const res = await API.get("/shelters/nearby", {
        params: {
          ...coordinates,
          radius: 10,
        },
      });

      const shelters = Array.isArray(res.data)
        ? res.data
        : res.data.shelters || [];

      // Only display shelters belonging to this volunteer's NGO.
      const ownNgoShelters = shelters.filter((shelter) => {
        const shelterNgoId =
          typeof shelter.ngoId === "object"
            ? shelter.ngoId?._id
            : shelter.ngoId;

        return (
          !user.ngoId ||
          String(shelterNgoId) === String(user.ngoId)
        );
      });

      setNearbyShelters(ownNgoShelters);

      return ownNgoShelters;
    } catch (err) {
      console.error("Shelter loading error:", err);

      setRescueError(
        err.response?.data?.message ||
        "Unable to load your NGO shelters. Please enable location access."
      );

      return [];
    }
  };

  const handleAcceptRescue = async (caseId) => {
    try {
      setRescueActionLoading(caseId);
      setRescueError("");
      setRescueMessage("");

      const res = await API.put(`/cases/accept/${caseId}`);

      setRescueMessage(
        res.data.message || "Rescue case accepted successfully."
      );

      await fetchRescueData();
    } catch (err) {
      setRescueError(
        err.response?.data?.message ||
        "Unable to accept this rescue."
      );

      await fetchRescueData();
    } finally {
      setRescueActionLoading("");
    }
  };

  const handleMarkReached = async (caseId) => {
    try {
      setRescueActionLoading(caseId);
      setRescueError("");
      setRescueMessage("");

      const res = await API.put(`/cases/reached/${caseId}`);

      setRescueMessage(
        res.data.message || "Arrival marked successfully."
      );

      await fetchRescueData();
    } catch (err) {
      setRescueError(
        err.response?.data?.message ||
        "Unable to mark arrival."
      );
    } finally {
      setRescueActionLoading("");
    }
  };

  const handleAssignShelter = async (caseId) => {
    const shelterId = selectedShelters[caseId];

    if (!shelterId) {
      setRescueError("Please select a shelter first.");
      return;
    }

    try {
      setRescueActionLoading(caseId);
      setRescueError("");
      setRescueMessage("");

      const res = await API.put(`/cases/${caseId}/shelter`, {
        shelterId,
      });

      setRescueMessage(
        res.data.message || "Shelter assigned successfully."
      );

      await fetchRescueData();
    } catch (err) {
      setRescueError(
        err.response?.data?.message ||
        "Unable to assign shelter."
      );
    } finally {
      setRescueActionLoading("");
    }
  };

  const handleMarkSheltered = async (caseId) => {
    try {
      setRescueActionLoading(caseId);
      setRescueError("");
      setRescueMessage("");

      const res = await API.put(`/cases/status/${caseId}`, {
        status: "sheltered",
      });

      setRescueMessage(
        res.data.message || "Elderly person marked as sheltered."
      );

      await Promise.all([
        fetchRescueData(),
        fetchDashboardData(),
      ]);
    } catch (err) {
      setRescueError(
        err.response?.data?.message ||
        "Unable to update case status."
      );
    } finally {
      setRescueActionLoading("");
    }
  };

  // ------------------------------------------------
  // HELPERS
  // ------------------------------------------------

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  const submittedCount = reports.filter(
    (report) => report.status === "submitted"
  ).length;

  const reviewedCount = reports.filter(
    (report) =>
      report.status === "approved" ||
      report.status === "rejected"
  ).length;

  const getStatusStyle = (status) => {
    if (status === "approved") {
      return "bg-green-100 text-green-700";
    }

    if (status === "rejected") {
      return "bg-red-100 text-red-700";
    }

    return "bg-orange-100 text-orange-700";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading NGO Volunteer Dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">

      {/* HEADER */}
      <header className="bg-white shadow-sm px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">

          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Nishulk Sewa
            </h1>
            <p className="text-sm text-gray-500">
              NGO Volunteer Workspace
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold text-gray-800">
                {user.name || "Volunteer"}
              </p>
              <p className="text-sm text-gray-500">
                NGO Volunteer
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg"
            >
              Logout
            </button>
          </div>

        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">

        {/* GENERAL ALERTS */}
        {error && (
          <div className="bg-red-100 border border-red-300 text-red-700 p-4 rounded-lg mb-5">
            {error}
          </div>
        )}

        {message && (
          <div className="bg-green-100 border border-green-300 text-green-700 p-4 rounded-lg mb-5">
            {message}
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <p className="text-gray-500">Available Tasks</p>
            <h2 className="text-3xl font-bold text-blue-600 mt-2">
              {tasks.length}
            </h2>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <p className="text-gray-500">Reports Submitted</p>
            <h2 className="text-3xl font-bold text-orange-500 mt-2">
              {submittedCount}
            </h2>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <p className="text-gray-500">Reports Reviewed</p>
            <h2 className="text-3xl font-bold text-green-600 mt-2">
              {reviewedCount}
            </h2>
          </div>

        </div>

        {/* RESCUE OPERATIONS */}
        <section className="bg-white rounded-xl shadow-sm p-6 mb-8">

          <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                Rescue Operations
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Find nearby elderly people and manage your active rescues.
              </p>
            </div>

            <button
              onClick={async () => {
                await fetchRescueData();
                await fetchNearbyShelters();
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg"
            >
              Refresh Rescue Data
            </button>
          </div>

          {rescueMessage && (
            <div className="bg-green-100 border border-green-300 text-green-700 p-3 rounded-lg mb-4">
              {rescueMessage}
            </div>
          )}

          {rescueError && (
            <div className="bg-red-100 border border-red-300 text-red-700 p-3 rounded-lg mb-4">
              {rescueError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">

            <div className="bg-blue-50 p-5 rounded-xl">
              <p className="text-gray-600">Nearby Unclaimed Cases</p>
              <h3 className="text-3xl font-bold text-blue-700 mt-2">
                {nearbyCases.length}
              </h3>
            </div>

            <div className="bg-green-50 p-5 rounded-xl">
              <p className="text-gray-600">My Active Rescues</p>
              <h3 className="text-3xl font-bold text-green-700 mt-2">
                {activeRescues.length}
              </h3>
            </div>

          </div>

          {/* NEARBY CASES */}
          <div className="mb-10">

            <button
              onClick={() => setShowNearbyCases((prev) => !prev)}
              className="w-full flex justify-between items-center text-left mb-4"
            >
              <h3 className="text-xl font-bold text-gray-800">
                Nearby Unclaimed Elderly People
              </h3>
              <span className="text-blue-600">
                {showNearbyCases ? "Hide −" : "View +"}
              </span>
            </button>

            {showNearbyCases && (
              rescueLoading && nearbyCases.length === 0 ? (
                <p className="text-gray-500 py-5">
                  Loading nearby cases...
                </p>
              ) : nearbyCases.length === 0 ? (
                <div className="bg-gray-50 rounded-lg p-8 text-center text-gray-500">
                  No unclaimed cases found within 5 km of your current location.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                  {nearbyCases.map((item) => (
                    <div
                      key={item._id}
                      className="border rounded-xl p-4 hover:shadow-md transition"
                    >

                      <img
                        src={`${SERVER_URL}/${String(item.elderlyPhoto || "")
                          .replace(/\\/g, "/")
                          .replace(/^\/+/, "")}`}
                        alt={item.name || "Elderly person"}
                        className="w-full h-52 object-cover rounded-lg"
                      />

                      <h4 className="font-bold text-lg text-gray-800 mt-4">
                        {item.name || "Unknown"}
                      </h4>

                      <div className="text-sm text-gray-600 mt-3 space-y-2">
                        <p><strong>Age:</strong> {item.approximateAge || "Unknown"}</p>
                        <p><strong>Gender:</strong> {item.gender || "Unknown"}</p>
                        <p><strong>Location:</strong> {item.foundLocation}</p>
                        <p><strong>Special Marks:</strong> {item.specialMarks || "N/A"}</p>
                        <p><strong>Distance:</strong> {item.distanceKm ?? "N/A"} km</p>
                      </div>

                      <button
                        onClick={() => handleAcceptRescue(item._id)}
                        disabled={rescueActionLoading === item._id}
                        className="mt-5 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 rounded-lg font-semibold"
                      >
                        {rescueActionLoading === item._id
                          ? "Accepting Rescue..."
                          : "Accept Rescue"}
                      </button>

                    </div>
                  ))}

                </div>
              )
            )}

          </div>

          {/* ACTIVE RESCUES */}
          <div>

            <button
              onClick={() => setShowActiveRescues((prev) => !prev)}
              className="w-full flex justify-between items-center text-left mb-4"
            >
              <h3 className="text-xl font-bold text-gray-800">
                My Active Rescues
              </h3>
              <span className="text-blue-600">
                {showActiveRescues ? "Hide −" : "View +"}
              </span>
            </button>

            {showActiveRescues && (
              activeRescues.length === 0 ? (
                <div className="bg-gray-50 rounded-lg p-8 text-center text-gray-500">
                  You currently have no active rescue cases.
                </div>
              ) : (
                <div className="space-y-5">

                  {activeRescues.map((item) => (
                    <div
                      key={item._id}
                      className="border rounded-xl p-5"
                    >

                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-lg text-gray-800">
                            {item.name || "Unknown"}
                          </h4>
                          <p className="text-sm text-gray-500 mt-1">
                            {item.foundLocation}
                          </p>
                        </div>

                        <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold h-fit">
                          {item.status?.toUpperCase()}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-3">

                        {!item.reachedAt && (
                          <button
                            onClick={() => handleMarkReached(item._id)}
                            disabled={rescueActionLoading === item._id}
                            className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 text-white px-5 py-2 rounded-lg"
                          >
                            {rescueActionLoading === item._id
                              ? "Updating..."
                              : "Mark Reached"}
                          </button>
                        )}

                        {item.reachedAt && !item.shelterAssigned && (
                          <div className="w-full space-y-3">

                            <p className="text-sm text-green-700 font-medium">
                              Arrival confirmed. Select a shelter belonging to your NGO.
                            </p>

                            <button
                              onClick={fetchNearbyShelters}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg"
                            >
                              Load My NGO Shelters
                            </button>

                            {nearbyShelters.length > 0 && (
                              <div className="flex flex-wrap gap-3">

                                <select
                                  value={selectedShelters[item._id] || ""}
                                  onChange={(e) =>
                                    setSelectedShelters((prev) => ({
                                      ...prev,
                                      [item._id]: e.target.value,
                                    }))
                                  }
                                  className="flex-1 min-w-48 border rounded-lg p-3"
                                >
                                  <option value="">
                                    Select a verified shelter
                                  </option>

                                  {nearbyShelters.map((shelter) => (
                                    <option
                                      key={shelter._id}
                                      value={shelter._id}
                                    >
                                      {shelter.name} — {shelter.availableBeds} beds available
                                    </option>
                                  ))}
                                </select>

                                <button
                                  onClick={() => handleAssignShelter(item._id)}
                                  disabled={rescueActionLoading === item._id}
                                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-5 py-2 rounded-lg"
                                >
                                  {rescueActionLoading === item._id
                                    ? "Assigning..."
                                    : "Assign Shelter"}
                                </button>

                              </div>
                            )}

                            {nearbyShelters.length === 0 && (
                              <p className="text-sm text-gray-500">
                                No shelters loaded yet. Load your NGO shelters to continue.
                              </p>
                            )}

                          </div>
                        )}

                        {item.shelterAssigned && (
                          <div className="w-full">

                            <p className="text-sm text-green-700 font-medium mb-3">
                              Shelter assigned. Ready to complete the shelter handover?
                            </p>

                            <p className="text-sm text-gray-600 mb-3">
                              Shelter: {item.shelterAssigned.name || "Assigned"}
                            </p>

                            <button
                              onClick={() => handleMarkSheltered(item._id)}
                              disabled={rescueActionLoading === item._id}
                              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-5 py-2 rounded-lg"
                            >
                              {rescueActionLoading === item._id
                                ? "Updating..."
                                : "Mark as Sheltered"}
                            </button>

                          </div>
                        )}

                      </div>
                    </div>
                  ))}

                </div>
              )
            )}

          </div>

        </section>

        {/* FAMILY VERIFICATION FORM */}
        {selectedTask && (
          <section className="bg-white rounded-xl shadow-sm p-6 mb-8">

            <div className="flex justify-between items-center gap-3 mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  Physical Family Verification
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Submit your findings after visiting the family.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="text-gray-500 hover:text-red-600"
              >
                Cancel
              </button>
            </div>

            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <p className="font-semibold text-gray-800">
                Claimant: {selectedTask.claimantName}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Relationship: {selectedTask.relation}
              </p>
              <p className="text-sm text-gray-600">
                Phone: {selectedTask.phone}
              </p>
              <p className="text-sm text-gray-600">
                Address: {selectedTask.address}
              </p>
              <p className="text-sm text-gray-600 mt-2">
                Elderly Person: {selectedTask.caseId?.name || "Unknown"}
              </p>
              <p className="text-sm text-gray-600">
                Shelter: {selectedTask.caseId?.shelterAssigned?.name || "N/A"}
              </p>
            </div>

            <form onSubmit={handleSubmitVerification}>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                <div>
                  <label className="block font-medium mb-2">
                    Physical Visit Date
                  </label>
                  <input
                    type="date"
                    name="visitDate"
                    value={form.visitDate}
                    onChange={handleFormChange}
                    max={new Date().toLocaleDateString("en-CA")}
                    className="w-full border rounded-lg p-3"
                    required
                  />
                </div>

                <div>
                  <label className="block font-medium mb-2">
                    Was the relationship verified?
                  </label>
                  <select
                    name="relationshipConfirmed"
                    value={form.relationshipConfirmed}
                    onChange={handleFormChange}
                    className="w-full border rounded-lg p-3"
                  >
                    <option value="true">Yes, confirmed</option>
                    <option value="false">No, not confirmed</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block font-medium mb-2">
                    Physical Verification Findings
                  </label>
                  <textarea
                    name="findings"
                    value={form.findings}
                    onChange={handleFormChange}
                    placeholder="Describe the family visit, documents checked, conversations and verification observations..."
                    rows="5"
                    className="w-full border rounded-lg p-3"
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-medium mb-2">
                    Upload Supporting Evidence
                  </label>

                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    multiple
                    onChange={handleEvidenceChange}
                    className="w-full border rounded-lg p-3"
                  />

                  <p className="text-xs text-gray-500 mt-2">
                    Maximum 5 images, 5 MB per image.
                  </p>

                  {evidence.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-semibold text-green-600 mb-3">
                        {evidence.length}/5 images selected
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                        {evidence.map((file, index) => (
                          <div
                            key={`${file.name}-${index}`}
                            className="relative"
                          >
                            <img
                              src={URL.createObjectURL(file)}
                              alt={file.name}
                              className="w-full h-28 object-cover rounded-lg border"
                            />

                            <button
                              type="button"
                              onClick={() => removeEvidence(index)}
                              className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-7 h-7"
                              title="Remove image"
                            >
                              ×
                            </button>

                            <p className="text-xs text-gray-500 truncate mt-1">
                              {file.name}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50"
              >
                {submitting
                  ? "Submitting Report..."
                  : "Submit Verification Report"}
              </button>

            </form>

          </section>
        )}

        {/* AVAILABLE FAMILY VERIFICATION TASKS */}
        <section className="bg-white rounded-xl shadow-sm p-6 mb-8">

          <button
            onClick={() => setShowTasks((prev) => !prev)}
            className="w-full flex flex-wrap justify-between items-center gap-3 text-left mb-6"
          >
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                Available Family Verification Tasks
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Pending claims associated with your NGO.
              </p>
            </div>

            <span className="text-blue-600 text-sm">
              {showTasks ? "Hide −" : "View +"}
            </span>
          </button>

          {showTasks && (
            <>
              <div className="flex justify-end mb-4">
                <button
                  onClick={fetchDashboardData}
                  className="text-blue-600 hover:underline text-sm"
                >
                  Refresh Tasks
                </button>
              </div>

              {tasks.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  No pending family verification tasks available.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                  {tasks.map((task) => (
                    <div
                      key={task._id}
                      className="border rounded-xl p-5 hover:shadow-md transition"
                    >

                      <div className="flex justify-between items-start gap-3">
                        <h3 className="font-bold text-lg text-gray-800">
                          {task.claimantName}
                        </h3>

                        <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-semibold">
                          Pending
                        </span>
                      </div>

                      <div className="mt-4 space-y-2 text-sm text-gray-600">
                        <p><strong>Relationship:</strong> {task.relation}</p>
                        <p><strong>Phone:</strong> {task.phone}</p>
                        <p><strong>Address:</strong> {task.address || "N/A"}</p>
                        <p><strong>Elderly Person:</strong> {task.caseId?.name || "Unknown"}</p>
                        <p><strong>Found Location:</strong> {task.caseId?.foundLocation || "N/A"}</p>
                        <p><strong>Shelter:</strong> {task.caseId?.shelterAssigned?.name || "N/A"}</p>
                        <p><strong>Shelter Address:</strong> {task.caseId?.shelterAssigned?.address || "N/A"}</p>
                      </div>

                      <button
                        onClick={() => handleStartVerification(task)}
                        className="mt-5 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold"
                      >
                        Start Physical Verification
                      </button>

                    </div>
                  ))}

                </div>
              )}
            </>
          )}

        </section>

        {/* MY SUBMITTED VERIFICATION REPORTS */}
        <section className="bg-white rounded-xl shadow-sm p-6 mb-8">

          <button
            onClick={() => setShowReports((prev) => !prev)}
            className="w-full flex justify-between items-center gap-3 text-left"
          >
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                My Submitted Verification Reports
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Track the review status of your reports.
              </p>
            </div>

            <span className="text-blue-600 text-sm">
              {showReports ? "Hide −" : "View +"}
            </span>
          </button>

          {showReports && (
            <div className="mt-5 border-t pt-5">

              <div className="flex justify-end mb-4">
                <button
                  onClick={fetchDashboardData}
                  className="text-blue-600 hover:underline text-sm"
                >
                  Refresh Reports
                </button>
              </div>

              {reports.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  You have not submitted any verification reports yet.
                </div>
              ) : (
                <div className="space-y-5">

                  {reports.map((report) => (
                    <div
                      key={report._id}
                      className="border rounded-xl p-5"
                    >

                      <div className="flex flex-wrap justify-between items-start gap-3">

                        <div>
                          <h3 className="font-bold text-lg text-gray-800">
                            {report.claimId?.claimantName || "Family Claim"}
                          </h3>

                          <p className="text-sm text-gray-500 mt-1">
                            Elderly Person: {report.caseId?.name || "Unknown"}
                          </p>
                        </div>

                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(report.status)}`}>
                          {report.status?.toUpperCase()}
                        </span>

                      </div>

                      <div className="mt-4 space-y-2 text-sm text-gray-600">
                        <p>
                          <strong>Visit Date:</strong>{" "}
                          {report.visitDate
                            ? new Date(report.visitDate).toLocaleDateString()
                            : "N/A"}
                        </p>

                        <p>
                          <strong>Relationship Confirmed:</strong>{" "}
                          {report.relationshipConfirmed ? "Yes" : "No"}
                        </p>

                        <p>
                          <strong>Findings:</strong> {report.findings || "N/A"}
                        </p>
                      </div>

                      {report.evidenceFiles?.length > 0 && (
                        <div className="mt-4">
                          <p className="font-semibold text-sm text-gray-700 mb-3">
                            Submitted Evidence
                          </p>

                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                            {report.evidenceFiles.map((file, index) => (
                              <PrivateFile
                                key={`${file}-${index}`}
                                path={`/claims/verifications/${report._id}/evidence/${index}`}
                                label={`Evidence ${index + 1}`}
                                className="w-full h-28 object-cover rounded-lg border"
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {report.reviewNotes && (
                        <div className="mt-4 bg-gray-50 p-3 rounded-lg">
                          <p className="text-sm font-semibold text-gray-700">
                            Review Notes
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            {report.reviewNotes}
                          </p>
                        </div>
                      )}

                    </div>
                  ))}

                </div>
              )}

            </div>
          )}

        </section>

      </main>
    </div>
  );
};

export default NgoVolunteerDashboard;
