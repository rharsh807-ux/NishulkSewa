import { useEffect, useMemo, useState } from "react";
import PrivateFile from "../components/PrivateFile";
import { SERVER_URL } from "../services/config";

import { useNavigate } from "react-router-dom";

import API from "../services/api";
import { useNotification } from "../context/NotificationContext";



const initialForm = {

  name: "",

  address: "",

  phone: "",

  latitude: "",

  longitude: "",

  capacity: "",

  availableBeds: "",

};



const initialVolunteerForm = {

  name: "",

  phone: "",

  email: "",

  password: "",

};



const NgoDashboard = () => {
  const { ask } = useNotification();

  const navigate = useNavigate();



  const [user, setUser] = useState({});

  const [shelters, setShelters] = useState([]);

  const [form, setForm] = useState(initialForm);



  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");

  const [message, setMessage] = useState("");



  // Shelter section controls

  const [showRegisterForm, setShowRegisterForm] = useState(false);

  const [showShelters, setShowShelters] = useState(false);

  const [shelterFilter, setShelterFilter] = useState("all");



  // Family verification

  const [verifications, setVerifications] = useState([]);

  const [verificationLoading, setVerificationLoading] = useState(true);

  const [verificationError, setVerificationError] = useState("");

  const [verificationMessage, setVerificationMessage] = useState("");

  const [selectedVerification, setSelectedVerification] = useState(null);

  const [reviewingId, setReviewingId] = useState(null);

  const [showVerifications, setShowVerifications] = useState(false);



  // NGO Volunteer management

  const [volunteers, setVolunteers] = useState([]);

  const [volunteerForm, setVolunteerForm] = useState(initialVolunteerForm);

  const [volunteerLoading, setVolunteerLoading] = useState(true);

  const [volunteerSubmitting, setVolunteerSubmitting] = useState(false);

  const [volunteerError, setVolunteerError] = useState("");

  const [volunteerMessage, setVolunteerMessage] = useState("");

  const [showVolunteerForm, setShowVolunteerForm] = useState(false);
  const [selectedVolunteer, setSelectedVolunteer] = useState(null);
  const [volunteerActionId, setVolunteerActionId] = useState(null);

  // ELDERLY RESIDENTS
  const [residents, setResidents] = useState([]);
  const [residentsLoading, setResidentsLoading] = useState(true);
  const [residentsError, setResidentsError] = useState("");

  const [showResidents, setShowResidents] = useState(false);
  const [residentSearch, setResidentSearch] = useState("");
  const [residentShelterFilter, setResidentShelterFilter] = useState("all");
  const [selectedResident, setSelectedResident] = useState(null);



  // --------------------------------------------------

  // AUTHENTICATION

  // --------------------------------------------------



  useEffect(() => {

    const storedUser = localStorage.getItem("user");



    if (!localStorage.getItem("token") || !storedUser) {

      navigate("/login");

      return;

    }



    try {

      const parsedUser = JSON.parse(storedUser);



      if (parsedUser.role !== "ngo") {

        navigate("/login");

        return;

      }



      setUser(parsedUser);



      fetchShelters();

      fetchVerifications();

      fetchVolunteers();
      fetchResidents();

    } catch {

      localStorage.removeItem("user");

      navigate("/login");

    }

  }, [navigate]);



  // --------------------------------------------------

  // FETCH SHELTERS

  // --------------------------------------------------



  const fetchShelters = async () => {

    try {

      setError("");



      const res = await API.get("/shelters/mine");



      setShelters(Array.isArray(res.data) ? res.data : []);

    } catch (err) {

      setError(

        err.response?.data?.message ||

        "Unable to load your shelters."

      );

    } finally {

      setLoading(false);

    }

  };



  // --------------------------------------------------

  // FETCH FAMILY VERIFICATIONS

  // --------------------------------------------------



  const fetchVerifications = async () => {

    try {

      setVerificationError("");



      const res = await API.get("/claims/ngo/verifications");



      setVerifications(res.data.verifications || []);

    } catch (err) {

      console.error("Fetch NGO Verifications:", err);



      setVerificationError(

        err.response?.data?.message ||

        "Unable to load family verification reports."

      );

    } finally {

      setVerificationLoading(false);

    }

  };



  // --------------------------------------------------

  // FETCH NGO VOLUNTEERS

  // --------------------------------------------------



  const fetchVolunteers = async () => {

    try {

      setVolunteerError("");



      const res = await API.get("/ngo/volunteers");



      setVolunteers(Array.isArray(res.data) ? res.data : res.data.volunteers || []);

    } catch (err) {

      console.error("Fetch NGO Volunteers:", err);



      setVolunteerError(

        err.response?.data?.message ||

        "Unable to load NGO volunteers."

      );

    } finally {

      setVolunteerLoading(false);

    }

  };


  // FETCH ELDERLY RESIDENTS
  const fetchResidents = async () => {
    try {
      setResidentsLoading(true);
      setResidentsError("");

      const res = await API.get("/cases/ngo/residents");

      setResidents(
        Array.isArray(res.data)
          ? res.data
          : res.data.residents || []
      );

    } catch (err) {
      console.error("Fetch NGO Residents:", err);

      setResidentsError(
        err.response?.data?.message ||
        "Unable to load elderly residents."
      );
    } finally {
      setResidentsLoading(false);
    }
  };


  // --------------------------------------------------

  // SHELTER FORM

  // --------------------------------------------------



  const handleChange = (e) => {

    setForm({

      ...form,

      [e.target.name]: e.target.value,

    });

  };



  const handleSubmit = async (e) => {

    e.preventDefault();



    setError("");

    setMessage("");

    setSubmitting(true);



    try {

      const payload = {

        ...form,

        latitude: Number(form.latitude),

        longitude: Number(form.longitude),

        capacity: Number(form.capacity || 0),

        availableBeds: Number(form.availableBeds || 0),

      };



      const res = await API.post("/shelters/register", payload);



      setMessage(

        res.data.message || "Shelter registered successfully."

      );



      setForm(initialForm);

      setShowRegisterForm(false);



      await fetchShelters();

    } catch (err) {

      setError(

        err.response?.data?.message ||

        "Shelter registration failed."

      );

    } finally {

      setSubmitting(false);

    }

  };



  // --------------------------------------------------

  // FAMILY VERIFICATION ACTIONS

  // --------------------------------------------------



  const handleApproveVerification = async (verificationId) => {

    const confirmed = await ask({
      title: "Approve this family verification?",
      message: "Check the findings and evidence before you approve.",
      confirmText: "Approve",
    });



    if (!confirmed) return;



    try {

      setReviewingId(verificationId);

      setVerificationError("");

      setVerificationMessage("");



      const res = await API.put(

        `/claims/ngo/verification/approve/${verificationId}`

      );



      setVerificationMessage(

        res.data.message || "Verification approved successfully."

      );



      setSelectedVerification(null);

      await fetchVerifications();

    } catch (err) {

      setVerificationError(

        err.response?.data?.message ||

        "Unable to approve verification."

      );

    } finally {

      setReviewingId(null);

    }

  };



  const handleRejectVerification = async (verificationId) => {

    const reviewNotes = await ask({
      title: "Reject this verification?",
      inputLabel: "Reason for rejecting",
      confirmText: "Reject",
      danger: true,
    });



    if (!reviewNotes) return;



    if (!reviewNotes.trim()) {

      setVerificationError("Please provide a rejection reason.");

      return;

    }



    try {

      setReviewingId(verificationId);

      setVerificationError("");

      setVerificationMessage("");



      const res = await API.put(

        `/claims/ngo/verification/reject/${verificationId}`,

        { reviewNotes }

      );



      setVerificationMessage(

        res.data.message || "Verification rejected successfully."

      );



      setSelectedVerification(null);

      await fetchVerifications();

    } catch (err) {

      setVerificationError(

        err.response?.data?.message ||

        "Unable to reject verification."

      );

    } finally {

      setReviewingId(null);

    }

  };



  // --------------------------------------------------

  // NGO VOLUNTEER MANAGEMENT

  // --------------------------------------------------



  const handleVolunteerChange = (e) => {

    setVolunteerForm({

      ...volunteerForm,

      [e.target.name]: e.target.value,

    });

  };



  const handleCreateVolunteer = async (e) => {

    e.preventDefault();



    setVolunteerError("");

    setVolunteerMessage("");

    setVolunteerSubmitting(true);



    try {

      const res = await API.post(

        "/ngo/volunteers",

        volunteerForm

      );



      setVolunteerMessage(

        res.data.message || "NGO Volunteer created successfully."

      );



      setVolunteerForm(initialVolunteerForm);

      setShowVolunteerForm(false);



      await fetchVolunteers();

    } catch (err) {

      setVolunteerError(

        err.response?.data?.message ||

        "Unable to create NGO Volunteer."

      );

    } finally {

      setVolunteerSubmitting(false);

    }

  };



  // --------------------------------------------------

  const handleVolunteerStatus = async (volunteer) => {
    const nextBlocked = !volunteer.isBlocked;
    const action = nextBlocked ? "block" : "unblock";
    const confirmed = await ask({
      title: nextBlocked ? `Block ${volunteer.name}?` : `Unblock ${volunteer.name}?`,
      message: nextBlocked
        ? "They will not be able to log in until you unblock them."
        : "They will be able to log in again.",
      confirmText: nextBlocked ? "Block" : "Unblock",
      danger: nextBlocked,
    });

    if (!confirmed) return;

    try {
      setVolunteerActionId(volunteer._id);
      setVolunteerError("");
      setVolunteerMessage("");
      const res = await API.patch(`/ngo/volunteers/${volunteer._id}/status`, {
        isBlocked: nextBlocked,
      });
      setVolunteerMessage(res.data.message || `Volunteer ${action}ed successfully.`);
      if (selectedVolunteer?._id === volunteer._id) {
        setSelectedVolunteer({ ...selectedVolunteer, isBlocked: nextBlocked });
      }
      await fetchVolunteers();
    } catch (err) {
      setVolunteerError(err.response?.data?.message || `Unable to ${action} volunteer.`);
    } finally {
      setVolunteerActionId(null);
    }
  };

  const handleRemoveVolunteer = async (volunteer) => {
    const confirmed = await ask({
      title: `Remove ${volunteer.name}?`,
      message: "This is permanent and cannot be undone.",
      confirmText: "Remove",
      danger: true,
    });
    if (!confirmed) return;

    try {
      setVolunteerActionId(volunteer._id);
      setVolunteerError("");
      setVolunteerMessage("");
      const res = await API.delete(`/ngo/volunteers/${volunteer._id}`);
      setVolunteerMessage(res.data.message || "Volunteer removed successfully.");
      setSelectedVolunteer(null);
      await fetchVolunteers();
    } catch (err) {
      setVolunteerError(err.response?.data?.message || "Unable to remove volunteer.");
    } finally {
      setVolunteerActionId(null);
    }
  };

  // LOGOUT

  // --------------------------------------------------



  const handleLogout = () => {

    localStorage.removeItem("token");

    localStorage.removeItem("user");

    navigate("/login");

  };



  // --------------------------------------------------

  // COUNTS AND FILTERS

  // --------------------------------------------------



  const verifiedCount = shelters.filter(

    (shelter) => shelter.isVerified

  ).length;



  const pendingCount = shelters.filter(

    (shelter) => !shelter.isVerified

  ).length;



  const pendingReports = verifications.filter(

    (item) => item.status === "submitted"

  ).length;



  const filteredShelters = useMemo(() => {

    if (shelterFilter === "verified") {

      return shelters.filter((s) => s.isVerified);

    }



    if (shelterFilter === "pending") {

      return shelters.filter((s) => !s.isVerified);

    }



    return shelters;

  }, [shelters, shelterFilter]);



  // --------------------------------------------------

  // LOADING SCREEN

  // --------------------------------------------------



  if (loading) {

    return (

      <div className="min-h-screen flex items-center justify-center">

        Loading NGO Dashboard...

      </div>

    );

  }



  // --------------------------------------------------

  // MAIN DASHBOARD

  // --------------------------------------------------



  return (

    <div className="min-h-screen bg-[#F0F7F7] text-[#204144]">



      {/* HEADER */}

      <header className="border-b border-[#D5E9E8] bg-[#FFFFFF] px-6 py-5 shadow-sm">

        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">



          <div>

            <h1 className="text-2xl font-bold tracking-tight text-[#204144]">

              Nishulk Sewa

            </h1>



            <p className="text-sm text-[#6D8786]">

              NGO Management Dashboard

            </p>

          </div>



          <div className="flex items-center gap-4">

            <div className="text-right">

              <p className="font-semibold text-[#204144]">

                {user.organizationName || user.name}

              </p>



              <p className="text-sm text-[#6D8786]">

                NGO Admin

              </p>

            </div>



            <button

              onClick={handleLogout}

              className="bg-[#9C5B0D] hover:bg-[#9C5B0D] text-white px-4 py-2 rounded-lg"

             >

              Logout

            </button>

          </div>



        </div>

      </header>



      <main className="mx-auto max-w-7xl p-6 lg:p-8">



        {/* GLOBAL ALERTS */}

        {error && (

          <div className="bg-red-100 border border-red-300 text-red-700 p-3 rounded-lg mb-4">

            {error}

          </div>

        )}



        {message && (

          <div className="bg-green-100 border border-green-300 text-green-700 p-3 rounded-lg mb-4">

            {message}

          </div>

        )}



        {/* CLICKABLE STATISTICS */}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-7">



          <button

            onClick={() => {

              setShelterFilter("all");

              setShowShelters(true);

            }}

            className="text-left bg-[#FFFFFF] p-6 rounded-2xl shadow-sm hover:shadow-md border border-[#D5E9E8] hover:border-[#9BADAF] transition"

           >

            <p className="text-[#6D8786]">Total Shelters</p>

            <h2 className="text-3xl font-bold mt-2 text-[#204144]">

              {shelters.length}

            </h2>

            <p className="text-xs text-green-700 mt-2">

              View all shelters →

            </p>

          </button>



          <button

            onClick={() => {

              setShelterFilter("verified");

              setShowShelters(true);

            }}

            className="text-left bg-[#FFFFFF] p-6 rounded-2xl shadow-sm hover:shadow-md border border-[#D5E9E8] hover:border-[#9BADAF] transition"

           >

            <p className="text-[#6D8786]">Verified Shelters</p>

            <h2 className="text-3xl font-bold text-green-600 mt-2">

              {verifiedCount}

            </h2>

            <p className="text-xs text-green-700 mt-2">

              View verified shelters →

            </p>

          </button>



          <button

            onClick={() => {

              setShelterFilter("pending");

              setShowShelters(true);

            }}

            className="text-left bg-white p-6 rounded-xl shadow-sm hover:shadow-md border border-transparent hover:border-orange-300 transition"

           >

            <p className="text-[#6D8786]">Pending Verification</p>

            <h2 className="text-3xl font-bold text-orange-500 mt-2">

              {pendingCount}

            </h2>

            <p className="text-xs text-orange-600 mt-2">

              View pending shelters →

            </p>

          </button>



        </div>



        {/* FAMILY VERIFICATION - COMPACT PANEL */}

        <section className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#D5E9E8] mb-5">



          <button

            onClick={() => setShowVerifications(!showVerifications)}

            className="w-full p-5 flex flex-wrap justify-between items-center gap-3 text-left"

           >

            <div className="flex items-center gap-3">



              <div>

                <h2 className="text-lg font-bold text-[#204144]">

                  Family Verification Reviews

                </h2>



                <p className="text-sm text-[#6D8786]">

                  Review reports submitted by your NGO Volunteers

                </p>

              </div>



              {pendingReports > 0 && (

                <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />

              )}



            </div>



            <div className="flex items-center gap-3">

              <span className="text-sm bg-gray-100 px-3 py-1 rounded-full">

                {pendingReports} pending

              </span>



              <span className="text-[#6D8786]">

                {showVerifications ? "▲" : "▼"}

              </span>

            </div>

          </button>



          {showVerifications && (

            <div className="border-t border-[#D5E9E8] p-5">



              <div className="flex justify-end mb-4">

                <button

                  onClick={fetchVerifications}

                  className="text-sm text-[#2B6166] hover:underline"

                 >

                  Refresh Reports

                </button>

              </div>



              {verificationError && (

                <p className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">

                  {verificationError}

                </p>

              )}



              {verificationMessage && (

                <p className="bg-green-100 text-green-700 p-3 rounded-lg mb-4">

                  {verificationMessage}

                </p>

              )}



              {verificationLoading ? (

                <p className="text-center text-[#6D8786] py-5">

                  Loading reports...

                </p>

              ) : verifications.length === 0 ? (

                <p className="text-center text-[#6D8786] py-6">

                  No verification reports yet.

                </p>

              ) : (

                <div className="space-y-3">



                  {verifications.map((verification) => {

                    const claim = verification.claimId || {};

                    const caseData = verification.caseId || {};

                    const volunteer = verification.submittedBy || {};



                    return (

                      <button

                        key={verification._id}

                        onClick={() => setSelectedVerification(verification)}

                        className="w-full text-left border rounded-lg p-4 hover:bg-[#EDF6F5] hover:border-green-300 transition"

                       >

                        <div className="flex justify-between items-center gap-3">



                          <div>

                            <h3 className="font-semibold text-[#204144]">

                              {claim.claimantName || "Unknown Claimant"}

                            </h3>



                            <p className="text-sm text-[#6D8786] mt-1">

                              Elderly person: {caseData.name || "Unknown"}

                            </p>



                            <p className="text-sm text-[#6D8786]">

                              Submitted by: {volunteer.name || "Unknown"}

                            </p>

                          </div>



                          <div className="flex items-center gap-2">

                            {verification.status === "submitted" && (

                              <span className="w-2.5 h-2.5 bg-red-500 rounded-full" />

                            )}



                            <span className={`text-xs px-3 py-1 rounded-full font-semibold ${

                              verification.status === "submitted"

                                ? "bg-orange-100 text-orange-700"

                                : verification.status === "approved"

                                ? "bg-green-100 text-green-700"

                                : "bg-red-100 text-red-700"

                            }`}>

                              {verification.status?.toUpperCase()}

                            </span>

                          </div>



                        </div>



                        <p className="text-xs text-[#2B6166] mt-3">

                          Click to view full report →

                        </p>

                      </button>

                    );

                  })}



                </div>

              )}



            </div>

          )}

        </section>



        {/* REGISTER SHELTER - COLLAPSIBLE */}

        <section className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#D5E9E8] mb-5">



          <button

            onClick={() => setShowRegisterForm(!showRegisterForm)}

            className="w-full p-5 flex justify-between items-center text-left"

           >

            <div>

              <h2 className="text-lg font-bold text-[#204144]">

                Register New Shelter

              </h2>



              <p className="text-sm text-[#6D8786] mt-1">

                Add an old-age home under your NGO

              </p>

            </div>



            <span className="text-[#6D8786]">

              {showRegisterForm ? "▲" : "▼"}

            </span>

          </button>



          {showRegisterForm && (

            <div className="border-t border-[#D5E9E8] p-5">



              <form onSubmit={handleSubmit}>



                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">



                  <div>

                    <label className="block font-medium mb-2">

                      Shelter Name

                    </label>



                    <input

                      name="name"

                      value={form.name}

                      onChange={handleChange}

                      placeholder="Enter shelter name"

                      className="w-full border rounded-lg p-3"

                      required

                    />

                  </div>



                  <div>

                    <label className="block font-medium mb-2">

                      Contact Number

                    </label>



                    <input

                      name="phone"

                      value={form.phone}

                      onChange={handleChange}

                      placeholder="Enter contact number"

                      className="w-full border rounded-lg p-3"

                      required

                    />

                  </div>



                  <div className="md:col-span-2">

                    <label className="block font-medium mb-2">

                      Full Address

                    </label>



                    <textarea

                      name="address"

                      value={form.address}

                      onChange={handleChange}

                      placeholder="Enter complete shelter address"

                      className="w-full border rounded-lg p-3"

                      rows="2"

                      required

                    />

                  </div>



                  <div>

                    <label className="block font-medium mb-2">

                      Latitude

                    </label>



                    <input

                      type="number"

                      step="any"

                      name="latitude"

                      value={form.latitude}

                      onChange={handleChange}

                      placeholder="Example: 12.9698"

                      className="w-full border rounded-lg p-3"

                      required

                    />

                  </div>



                  <div>

                    <label className="block font-medium mb-2">

                      Longitude

                    </label>



                    <input

                      type="number"

                      step="any"

                      name="longitude"

                      value={form.longitude}

                      onChange={handleChange}

                      placeholder="Example: 77.7500"

                      className="w-full border rounded-lg p-3"

                      required

                    />

                  </div>



                  <div>

                    <label className="block font-medium mb-2">

                      Total Capacity

                    </label>



                    <input

                      type="number"

                      min="0"

                      name="capacity"

                      value={form.capacity}

                      onChange={handleChange}

                      placeholder="Total beds"

                      className="w-full border rounded-lg p-3"

                    />

                  </div>



                  <div>

                    <label className="block font-medium mb-2">

                      Available Beds

                    </label>



                    <input

                      type="number"

                      min="0"

                      name="availableBeds"

                      value={form.availableBeds}

                      onChange={handleChange}

                      placeholder="Available beds"

                      className="w-full border rounded-lg p-3"

                    />

                  </div>



                </div>



                <button

                  type="submit"

                  disabled={submitting}

                  className="mt-5 bg-[#9C5B0D] hover:bg-[#9C5B0D] text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50"

                 >

                  {submitting ? "Registering..." : "Register Shelter"}

                </button>



              </form>

            </div>

          )}

        </section>



        {/* MY SHELTERS - COLLAPSIBLE */}

        <section className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#D5E9E8] mb-5">



          <div className="p-5 flex flex-wrap justify-between items-center gap-3">



            <button

              onClick={() => setShowShelters(!showShelters)}

              className="text-left"

             >

              <h2 className="text-lg font-bold text-[#204144]">

                My Shelter Homes

              </h2>



              <p className="text-sm text-[#6D8786] mt-1">

                {filteredShelters.length} shelters displayed

              </p>

            </button>



            <div className="flex items-center gap-4">

              <button

                onClick={fetchShelters}

                className="text-sm text-[#2B6166] hover:underline"

               >

                Refresh

              </button>



              <button

                onClick={() => setShowShelters(!showShelters)}

                className="text-[#6D8786]"

               >

                {showShelters ? "▲" : "▼"}

              </button>

            </div>



          </div>



          {showShelters && (

            <div className="border-t border-[#D5E9E8] p-5">



              <div className="flex flex-wrap gap-2 mb-5">

                {[

                  { value: "all", label: "All Shelters" },

                  { value: "verified", label: "Verified" },

                  { value: "pending", label: "Pending" },

                ].map((filter) => (

                  <button

                    key={filter.value}

                    onClick={() => setShelterFilter(filter.value)}

                    className={`px-4 py-2 rounded-lg text-sm ${

                      shelterFilter === filter.value

                        ? "bg-green-700 text-white"

                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"

                    }`}

                   >

                    {filter.label}

                  </button>

                ))}

              </div>



              {filteredShelters.length === 0 ? (

                <p className="text-center py-8 text-[#6D8786]">

                  No shelters found in this category.

                </p>

              ) : (

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">



                  {filteredShelters.map((shelter) => (

                    <div

                      key={shelter._id}

                      className="border border-[#D5E9E8] rounded-xl p-5 hover:shadow-md transition"

                     >



                      <h3 className="font-bold text-lg text-[#204144]">

                        {shelter.name}

                      </h3>



                      <p className="text-[#6D8786] text-sm mt-2">

                        {shelter.address}

                      </p>



                      <p className="text-sm mt-3">

                        <strong>Contact:</strong> {shelter.phone}

                      </p>



                      <p className="text-sm mt-1">

                        <strong>Capacity:</strong> {shelter.capacity}

                      </p>



                      <p className="text-sm mt-1">

                        <strong>Available Beds:</strong> {shelter.availableBeds}

                      </p>



                      <div className="mt-4">

                        {shelter.isVerified ? (

                          <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-semibold">

                            Verified

                          </span>

                        ) : (

                          <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-semibold">

                            Awaiting Verification

                          </span>

                        )}

                      </div>



                    </div>

                  ))}



                </div>

              )}



            </div>

          )}

        </section>

        
        {/* ELDERLY RESIDENTS SECTION */}
        <section className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#D5E9E8] mb-5">

          <button
            onClick={() => setShowResidents(!showResidents)}
            className="w-full p-5 flex flex-wrap justify-between items-center gap-3 text-left"
          >
            <div>
              <h2 className="text-lg font-bold text-[#204144]">
                Elderly Residents
              </h2>
              <p className="text-sm text-[#6D8786] mt-1">
                View elderly people currently staying in your shelter homes
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm bg-[#E9EFF0] text-[#2B6166] px-3 py-1 rounded-full font-semibold">
                {residents.length} Residents
              </span>

              <span className="text-[#6D8786]">
                {showResidents ? "▲" : "▼"}
              </span>
            </div>
          </button>

          {showResidents && (
            <div className="border-t border-[#D5E9E8] p-5">

              {/* SEARCH AND FILTER */}
              <div className="flex flex-col md:flex-row gap-3 mb-5">

                <input
                  type="text"
                  placeholder="Search by resident name or location..."
                  value={residentSearch}
                  onChange={(e) => setResidentSearch(e.target.value)}
                  className="flex-1 border border-[#D5E9E8] rounded-lg px-4 py-2.5 outline-none focus:ring-2 focus:ring-[#9BADAF]"
                />

                <select
                  value={residentShelterFilter}
                  onChange={(e) => setResidentShelterFilter(e.target.value)}
                  className="border border-[#D5E9E8] rounded-lg px-4 py-2.5 bg-white outline-none"
                >
                  <option value="all">All Shelter Homes</option>

                  {shelters.map((shelter) => (
                    <option key={shelter._id} value={shelter._id}>
                      {shelter.name}
                    </option>
                  ))}
                </select>

                <button
                  onClick={fetchResidents}
                  className="bg-[#2B6166] hover:bg-[#1F4E53] text-white px-4 py-2 rounded-lg"
                >
                  Refresh
                </button>

              </div>

              {residentsError && (
                <p className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">
                  {residentsError}
                </p>
              )}

              {residentsLoading ? (
                <p className="text-center py-8 text-[#6D8786]">
                  Loading elderly residents...
                </p>
              ) : (
                (() => {
                  const filteredResidents = residents.filter((resident) => {
                    const search = residentSearch.toLowerCase();

                    const matchesSearch =
                      (resident.name || "").toLowerCase().includes(search) ||
                      (resident.foundLocation || "").toLowerCase().includes(search) ||
                      (resident.shelterAssigned?.name || "").toLowerCase().includes(search);

                    const shelterId =
                      resident.shelterAssigned?._id ||
                      resident.shelterAssigned;

                    const matchesShelter =
                      residentShelterFilter === "all" ||
                      String(shelterId) === String(residentShelterFilter);

                    return matchesSearch && matchesShelter;
                  });

                  return (
                    <>
                      {filteredResidents.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="text-4xl mb-3">🏠</div>
                          <h3 className="font-semibold text-[#204144]">
                            No residents found
                          </h3>
                          <p className="text-sm text-[#6D8786] mt-1">
                            No elderly residents match your search or filter.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

                          {filteredResidents.map((resident) => {
                            const photo = resident.elderlyPhoto
                              ? resident.elderlyPhoto.startsWith("http")
                                ? resident.elderlyPhoto
                                : `${SERVER_URL}/${resident.elderlyPhoto.replace(/^\/+/, "")}`
                              : null;

                            return (
                              <button
                                key={resident._id}
                                onClick={() =>
                                  setSelectedResident(
                                    selectedResident?._id === resident._id
                                      ? null
                                      : resident
                                  )
                                }
                                className={`text-left bg-white border rounded-xl p-4 transition hover:shadow-md ${
                                  selectedResident?._id === resident._id
                                    ? "border-[#2B6166] ring-1 ring-[#2B6166]"
                                    : "border-[#D5E9E8]"
                                }`}
                              >

                                <div className="flex gap-4">

                                  {photo ? (
                                    <img
                                      src={photo}
                                      alt={resident.name || "Elderly resident"}
                                      className="w-20 h-20 rounded-xl object-cover"
                                    />
                                  ) : (
                                    <div className="w-20 h-20 rounded-xl bg-[#E7F1F0] flex items-center justify-center text-3xl">
                                      👴
                                    </div>
                                  )}

                                  <div className="flex-1 min-w-0">

                                    <h3 className="font-bold text-[#204144] truncate">
                                      {resident.name || "Unknown"}
                                    </h3>

                                    <p className="text-sm text-[#6D8786] mt-1">
                                      {resident.approximateAge
                                        ? `${resident.approximateAge} years`
                                        : "Age unknown"}
                                      {resident.gender
                                        ? ` · ${resident.gender}`
                                        : ""}
                                    </p>

                                    <p className="text-sm text-[#2B6166] mt-2 font-medium truncate">
                                      {resident.shelterAssigned?.name || "Shelter"}
                                    </p>

                                  </div>
                                </div>

                                <div className="mt-4 flex justify-between items-center">

                                  <span className={`text-xs px-3 py-1 rounded-full font-semibold ${
                                    resident.status === "family_verified"
                                      ? "bg-green-100 text-green-700"
                                      : "bg-orange-100 text-orange-700"
                                  }`}>
                                    {resident.status === "family_verified"
                                      ? "Family Verified"
                                      : "Awaiting Family Verification"}
                                  </span>

                                  <span className="text-xs text-[#6D8786]">
                                    {selectedResident?._id === resident._id
                                      ? "Close ↑"
                                      : "View details →"}
                                  </span>

                                </div>

                              </button>
                            );
                          })}

                        </div>
                      )}

                      {/* SELECTED RESIDENT DETAILS */}
                      {selectedResident && (
                        <div className="mt-6 bg-[#F0F7F7] border border-[#D5E9E8] rounded-xl p-5">

                          <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-lg text-[#204144]">
                              Resident Details
                            </h3>

                            <button
                              onClick={() => setSelectedResident(null)}
                              className="text-[#9C5B0D] font-semibold text-sm"
                            >
                              Close ✕
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">

                            <p>
                              <strong>Name:</strong>{" "}
                              {selectedResident.name || "Unknown"}
                            </p>

                            <p>
                              <strong>Age:</strong>{" "}
                              {selectedResident.approximateAge || "Unknown"}
                            </p>

                            <p>
                              <strong>Gender:</strong>{" "}
                              {selectedResident.gender || "Unknown"}
                            </p>

                            <p>
                              <strong>Special Marks:</strong>{" "}
                              {selectedResident.specialMarks || "Not specified"}
                            </p>

                            <p>
                              <strong>Shelter:</strong>{" "}
                              {selectedResident.shelterAssigned?.name || "Unknown"}
                            </p>

                            <p>
                              <strong>Shelter Address:</strong>{" "}
                              {selectedResident.shelterAssigned?.address || "Unknown"}
                            </p>

                            <p>
                              <strong>Assigned Volunteer:</strong>{" "}
                              {selectedResident.assignedVolunteer?.name || "Unknown"}
                            </p>

                            <p>
                              <strong>Found Location:</strong>{" "}
                              {selectedResident.foundLocation || "Unknown"}
                            </p>

                            <p>
                              <strong>Arrival Date:</strong>{" "}
                              {selectedResident.shelteredAt
                                ? new Date(selectedResident.shelteredAt).toLocaleDateString()
                                : "Not available"}
                            </p>

                            <p>
                              <strong>Status:</strong>{" "}
                              {selectedResident.status}
                            </p>

                          </div>

                          {selectedResident.description && (
                            <div className="mt-4">
                              <strong className="text-sm">Description:</strong>
                              <p className="text-sm text-[#6D8786] mt-1">
                                {selectedResident.description}
                              </p>
                            </div>
                          )}

                        </div>
                      )}
                    </>
                  );
                })()
              )}

            </div>
          )}
        </section>


        {/* NGO VOLUNTEER MANAGEMENT */}

        <section className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#D5E9E8] mb-5">



          <div className="p-5 flex flex-wrap justify-between items-center gap-3">



            <div>

              <h2 className="text-lg font-bold text-[#204144]">

                NGO Volunteer Management

              </h2>



              <p className="text-sm text-[#6D8786] mt-1">

                Manage volunteers registered under your NGO

              </p>

            </div>



            <div className="flex gap-3">

              <button

                onClick={fetchVolunteers}

                className="text-sm text-[#2B6166] hover:underline"

               >

                Refresh

              </button>



              <button

                onClick={() => setShowVolunteerForm(!showVolunteerForm)}

                className="bg-[#2B6166] hover:bg-[#1F4E53] text-white px-4 py-2 rounded-lg text-sm"

               >

                {showVolunteerForm ? "Close Form" : "+ Add Volunteer"}

              </button>

            </div>



          </div>



          <div className="border-t border-[#D5E9E8] p-5">



            {volunteerError && (

              <p className="bg-red-100 text-red-700 p-3 rounded-lg mb-4">

                {volunteerError}

              </p>

            )}



            {volunteerMessage && (

              <p className="bg-green-100 text-green-700 p-3 rounded-lg mb-4">

                {volunteerMessage}

              </p>

            )}



            {showVolunteerForm && (

              <form

                onSubmit={handleCreateVolunteer}

                className="bg-[#EDF6F5] border rounded-xl p-5 mb-6"

               >



                <h3 className="font-semibold text-[#204144] mb-4">

                  Create NGO Volunteer Account

                </h3>



                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">



                  <input

                    name="name"

                    value={volunteerForm.name}

                    onChange={handleVolunteerChange}

                    placeholder="Volunteer name"

                    className="w-full border rounded-lg p-3"

                    required

                  />



                  <input

                    name="phone"

                    value={volunteerForm.phone}

                    onChange={handleVolunteerChange}

                    placeholder="Phone number"

                    className="w-full border rounded-lg p-3"

                    required

                  />



                  <input

                    type="email"

                    name="email"

                    value={volunteerForm.email}

                    onChange={handleVolunteerChange}

                    placeholder="Email address"

                    className="w-full border rounded-lg p-3"

                    required

                  />



                  <input

                    type="password"

                    name="password"

                    value={volunteerForm.password}

                    onChange={handleVolunteerChange}

                    placeholder="Temporary password"

                    className="w-full border rounded-lg p-3"

                    required

                    minLength="6"

                  />



                </div>



                <button

                  type="submit"

                  disabled={volunteerSubmitting}

                  className="mt-4 bg-[#2B6166] hover:bg-[#1F4E53] text-white px-5 py-2 rounded-lg disabled:opacity-50"

                 >

                  {volunteerSubmitting ? "Creating..." : "Create Volunteer"}

                </button>



              </form>

            )}



            <div className="flex justify-between items-center mb-4">

              <h3 className="font-semibold text-[#204144]">

                Your NGO Volunteers

              </h3>



              <span className="text-sm bg-gray-100 px-3 py-1 rounded-full">

                {volunteers.length} accounts

              </span>

            </div>



            {volunteerLoading ? (

              <p className="text-center text-[#6D8786] py-5">

                Loading volunteers...

              </p>

            ) : volunteers.length === 0 ? (

              <p className="text-center text-[#6D8786] py-6">

                No NGO volunteers created yet.

              </p>

            ) : (

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">



                {volunteers.map((volunteer) => (
                  <article
                    key={volunteer._id}
                    className="rounded-2xl border border-[#D5E9E8] bg-[#FFFFFF] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E7EDEE] text-lg font-semibold text-[#2B6166]">
                          {(volunteer.name || "V").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate font-semibold text-[#204144]">{volunteer.name}</h4>
                          <p className="mt-1 text-xs text-[#6D8786]">NGO Volunteer</p>
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                        volunteer.isBlocked
                          ? "bg-[#F8E8E5] text-[#A34836]"
                          : "bg-[#E8EFF0] text-[#2B6166]"
                      }`}>
                        {volunteer.isBlocked ? "Blocked" : "Active"}
                      </span>
                    </div>

                    <div className="mt-5 space-y-2 border-t border-[#E0EEED] pt-4 text-sm text-[#526766]">
                      <p><span className="font-medium text-[#204144]">Phone</span><span className="float-right">{volunteer.phone || "N/A"}</span></p>
                      <p className="break-all"><span className="font-medium text-[#204144]">Email</span><span className="ml-2">{volunteer.email || "N/A"}</span></p>
                      {volunteer.createdAt && (
                        <p><span className="font-medium text-[#204144]">Joined</span><span className="float-right">{new Date(volunteer.createdAt).toLocaleDateString()}</span></p>
                      )}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedVolunteer(volunteer)}
                        className="rounded-lg border border-[#C5D8D7] px-3 py-2 text-sm font-medium text-[#2B6166] transition hover:bg-[#E9F3F2]"
                      >
                        Review profile
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVolunteerStatus(volunteer)}
                        disabled={volunteerActionId === volunteer._id}
                        className="rounded-lg bg-[#2B6166] px-3 py-2 text-sm font-medium text-white transition hover:bg-[#1F4E53] disabled:opacity-50"
                      >
                        {volunteerActionId === volunteer._id
                          ? "Please wait..."
                          : volunteer.isBlocked ? "Unblock" : "Block"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveVolunteer(volunteer)}
                        disabled={volunteerActionId === volunteer._id}
                        className="rounded-lg border border-[#E5C9C1] px-3 py-2 text-sm font-medium text-[#A34836] transition hover:bg-[#F8E8E5] disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </div>
                  </article>
                ))}



              </div>

            )}



          </div>

        </section>



      </main>



      {/* NGO VOLUNTEER PROFILE MODAL */}
      {selectedVolunteer && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#193133]/55 p-4"
          onClick={() => setSelectedVolunteer(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-[#FFFFFF] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#D5E9E8] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C5B0D]">Volunteer record</p>
                <h2 className="mt-1 text-xl font-bold text-[#204144]">{selectedVolunteer.name}</h2>
                <p className="mt-1 text-sm text-[#6D8786]">Account details and access status</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVolunteer(null)}
                className="rounded-full px-3 py-1 text-2xl text-[#6D8786] hover:bg-[#E9F3F2]"
                aria-label="Close volunteer profile"
              >×</button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#EDF6F5] p-4">
                <p className="text-xs text-[#6D8786]">Phone</p>
                <p className="mt-1 font-medium text-[#204144]">{selectedVolunteer.phone || "Not provided"}</p>
              </div>
              <div className="rounded-xl bg-[#EDF6F5] p-4">
                <p className="text-xs text-[#6D8786]">Email</p>
                <p className="mt-1 break-all font-medium text-[#204144]">{selectedVolunteer.email || "Not provided"}</p>
              </div>
              <div className="rounded-xl bg-[#EDF6F5] p-4">
                <p className="text-xs text-[#6D8786]">Account status</p>
                <p className={`mt-1 font-semibold ${selectedVolunteer.isBlocked ? "text-[#A34836]" : "text-[#2B6166]"}`}>
                  {selectedVolunteer.isBlocked ? "Blocked" : "Active"}
                </p>
              </div>
              <div className="rounded-xl bg-[#EDF6F5] p-4">
                <p className="text-xs text-[#6D8786]">Joined</p>
                <p className="mt-1 font-medium text-[#204144]">
                  {selectedVolunteer.createdAt ? new Date(selectedVolunteer.createdAt).toLocaleDateString() : "Not available"}
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => handleVolunteerStatus(selectedVolunteer)}
                disabled={volunteerActionId === selectedVolunteer._id}
                className="rounded-lg bg-[#2B6166] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1F4E53] disabled:opacity-50"
              >
                {selectedVolunteer.isBlocked ? "Unblock account" : "Block account"}
              </button>
              <button
                type="button"
                onClick={() => handleRemoveVolunteer(selectedVolunteer)}
                disabled={volunteerActionId === selectedVolunteer._id}
                className="rounded-lg border border-[#E5C9C1] px-4 py-2 text-sm font-semibold text-[#A34836] hover:bg-[#F8E8E5] disabled:opacity-50"
              >Remove account</button>
            </div>
          </div>
        </div>
      )}

      {/* FAMILY VERIFICATION DETAILS MODAL */}

      {selectedVerification && (

        <div

          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"

          onClick={() => setSelectedVerification(null)}

         >

          <div

            className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-xl"

            onClick={(e) => e.stopPropagation()}

           >



            {(() => {

              const verification = selectedVerification;

              const claim = verification.claimId || {};

              const caseData = verification.caseId || {};

              const volunteer = verification.submittedBy || {};



              return (

                <div className="p-6">



                  <div className="flex justify-between items-start gap-4 border-b pb-4">

                    <div>

                      <h2 className="text-xl font-bold text-[#204144]">

                        Family Verification Details

                      </h2>



                      <p className="text-sm text-[#6D8786] mt-1">

                        Claimant: {claim.claimantName || "Unknown"}

                      </p>

                    </div>



                    <button

                      onClick={() => setSelectedVerification(null)}

                      className="text-[#6D8786] hover:text-[#204144] text-2xl"

                     >

                      ×

                    </button>

                  </div>



                  {/* VOLUNTEER DETAILS */}

                  <div className="bg-[#EDF6F5] rounded-lg p-4 mt-5">

                    <h3 className="font-semibold text-[#204144] mb-2">

                      Submitted By

                    </h3>



                    <p className="text-sm text-[#526766]">

                      Name: {volunteer.name || "Unknown"}

                    </p>



                    <p className="text-sm text-[#526766]">

                      Phone: {volunteer.phone || "N/A"}

                    </p>



                    <p className="text-sm text-[#526766]">

                      Email: {volunteer.email || "N/A"}

                    </p>

                  </div>



                  {/* FAMILY AND ELDERLY DETAILS */}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-5">



                    <div>

                      <h3 className="font-semibold text-[#204144] mb-2">

                        Family Details

                      </h3>



                      <p className="text-sm text-[#526766]">

                        Claimant: {claim.claimantName || "N/A"}

                      </p>



                      <p className="text-sm text-[#526766]">

                        Phone: {claim.phone || "N/A"}

                      </p>



                      <p className="text-sm text-[#526766]">

                        Relationship: {claim.relation || "N/A"}

                      </p>



                      <p className="text-sm text-[#526766]">

                        Address: {claim.address || "N/A"}

                      </p>

                    </div>



                    <div>

                      <h3 className="font-semibold text-[#204144] mb-2">

                        Elderly Person Details

                      </h3>



                      <p className="text-sm text-[#526766]">

                        Name: {caseData.name || "Unknown"}

                      </p>



                      <p className="text-sm text-[#526766]">

                        Found Location: {caseData.foundLocation || "N/A"}

                      </p>



                      <p className="text-sm text-[#526766]">

                        Shelter: {caseData.shelterAssigned?.name || "N/A"}

                      </p>



                      <p className="text-sm text-[#526766]">

                        Case status: {caseData.status || "N/A"}

                      </p>

                    </div>



                  </div>



                  {/* FINDINGS */}

                  <div className="mt-5">

                    <h3 className="font-semibold text-[#204144] mb-2">

                      Physical Verification Findings

                    </h3>



                    <p className="text-sm text-gray-700 bg-[#EDF6F5] rounded-lg p-4 whitespace-pre-wrap">

                      {verification.findings || "No findings provided."}

                    </p>



                    <p className="text-sm mt-3">

                      <strong>Relationship confirmed:</strong>{" "}

                      {verification.relationshipConfirmed ? (

                        <span className="text-green-600 font-semibold">

                          Yes

                        </span>

                      ) : (

                        <span className="text-red-600 font-semibold">

                          No

                        </span>

                      )}

                    </p>



                    <p className="text-sm text-[#526766] mt-2">

                      Visit date:{" "}

                      {verification.visitDate

                        ? new Date(verification.visitDate).toLocaleString()

                        : "N/A"}

                    </p>

                  </div>



                  {/* EVIDENCE IMAGES */}

                  <div className="mt-5">

                    <h3 className="font-semibold text-[#204144] mb-3">

                      Verification Evidence

                    </h3>



                    {verification.evidenceFiles?.length > 0 ? (

                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">



                        {verification.evidenceFiles.map((file, index) => (

                          <PrivateFile
                            key={`${file}-${index}`}
                            path={`/claims/verifications/${verification._id}/evidence/${index}`}
                            label={`Verification evidence ${index + 1}`}
                            className="w-full h-36 object-cover rounded-lg border hover:opacity-80"
                          />

                        ))}



                      </div>

                    ) : (

                      <p className="text-sm text-[#6D8786]">

                        No evidence images uploaded.

                      </p>

                    )}

                  </div>



                  {/* REVIEW NOTES */}

                  {verification.reviewNotes && (

                    <div className="mt-5 bg-[#EDF6F5] p-4 rounded-lg">

                      <h3 className="font-semibold text-[#204144]">

                        Review Notes

                      </h3>



                      <p className="text-sm text-[#526766] mt-2">

                        {verification.reviewNotes}

                      </p>

                    </div>

                  )}



                  {/* ACTIONS */}

                  {verification.status === "submitted" && (

                    <div className="flex flex-wrap gap-3 mt-6 pt-5 border-t">



                      <button

                        onClick={() =>

                          handleApproveVerification(verification._id)

                        }

                        disabled={reviewingId === verification._id}

                        className="bg-[#2B6166] hover:bg-[#1F4E53] text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50"

                       >

                        {reviewingId === verification._id

                          ? "Processing..."

                          : "Approve Verification"}

                      </button>



                      <button

                        onClick={() =>

                          handleRejectVerification(verification._id)

                        }

                        disabled={reviewingId === verification._id}

                        className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-medium disabled:opacity-50"

                       >

                        Reject Verification

                      </button>



                    </div>

                  )}



                </div>

              );

            })()}



          </div>

        </div>

      )}



    </div>

  );

};



export default NgoDashboard;


