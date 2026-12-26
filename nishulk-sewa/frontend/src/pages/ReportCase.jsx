import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import MapPicker from "../components/MapPicker";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SignInNotice from "../components/SignInNotice";
import {
  CameraIcon,
  LocationPinIcon,
  CheckIcon,
  AlertCircleIcon,
  XIcon,
} from "../components/Icons";

const ReportCase = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    approximateAge: "",
    gender: "",
    specialMarks: "",
    foundLocation: "",
    description: "",
  });

  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [dragging, setDragging] = useState(false);

  // HANDLE INPUT CHANGE
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // HANDLE PHOTO CHANGE WITH PREVIEW
  const choosePhoto = (file) => {
    if (!file?.type.startsWith("image/")) return;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    setErrorMsg("");
  };

  const removeImage = () => {
    setImage(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview(null);
  };

  // AUTO-DETECT GPS LOCATION
  const detectCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelectedLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setDetectingLocation(false);
      },
      (err) => {
        console.error("GPS error:", err);
        alert("Unable to retrieve your location. Please pick it on the map below.");
        setDetectingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // HANDLE SUBMIT
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    // The server cannot save a report without a photo
    if (!image) {
      setErrorMsg("Please add a photograph of the elder.");
      document.getElementById("photo")?.scrollIntoView({ block: "center" });
      return;
    }

    if (!formData.foundLocation.trim()) {
      setErrorMsg("Please specify the found location or city.");
      return;
    }

    try {
      setIsSubmitting(true);
      const data = new FormData();

      // APPEND TEXT FIELDS
      Object.keys(formData).forEach((key) => {
        if (formData[key]) {
          data.append(key, formData[key]);
        }
      });

      // APPEND IMAGE
      if (image) {
        data.append("elderlyPhoto", image);
      }

      // APPEND COORDINATES
      if (selectedLocation) {
        data.append("latitude", selectedLocation.lat);
        data.append("longitude", selectedLocation.lng);
      }

      await API.post("/cases/report", data);
      setSubmittedSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error(error);
      setErrorMsg(
        error.response?.data?.message ||
          "Unable to submit report. Please check the fields and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const sections = [
    { id: "photo", title: "Photograph of the Elder", done: Boolean(image) },
    {
      id: "details",
      title: "Identification Details",
      done: Boolean(
        formData.name ||
          formData.approximateAge ||
          formData.gender ||
          formData.specialMarks ||
          formData.description
      ),
    },
    {
      id: "location",
      title: "Found Location & Map Pin",
      done: Boolean(formData.foundLocation.trim() && selectedLocation),
    },
  ];

  const errorBox = errorMsg && (
    <div role="alert" className="notice-error">
      <AlertCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
      <span>{errorMsg}</span>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <section className="bg-river-mist">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
          <p className="font-semibold text-river">Selfless Community Action</p>
          <h1 className="headline mt-1 text-4xl sm:text-[52px]">Report a Lost or Wandering Elder</h1>
          <p className="mt-4 max-w-3xl text-lg text-ink-soft">
            Thank you for caring. Your report alerts nearby volunteers and verified shelters. Provide
            as much detail as you can—even an approximate age or clothing description helps.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        {submittedSuccess ? (
          <div role="status" className="max-w-2xl animate-fadeIn py-6">
            <CheckIcon className="h-14 w-14 rounded-full bg-river p-3 text-white" />
            <h2 className="headline mt-6 text-4xl">Report Submitted With Gratitude</h2>
            <p className="mt-4 text-lg text-ink-soft">
              Our volunteer network and nearby shelters have been notified. Thank you for standing up
              for an elderly soul in need.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => navigate("/cases")} className="btn-river">
                View in Directory
              </button>
              <button
                onClick={() => {
                  setSubmittedSuccess(false);
                  setFormData({
                    name: "",
                    approximateAge: "",
                    gender: "",
                    specialMarks: "",
                    foundLocation: "",
                    description: "",
                  });
                  setImage(null);
                  setImagePreview(null);
                  setSelectedLocation(null);
                }}
                className="btn-line"
              >
                Report Another Elder
              </button>
            </div>
          </div>
        ) : (
          <>
            <SignInNotice>
              You need an account to send a report. Log in first so you don't lose what you type.
            </SignInNotice>

            <div className="grid gap-12 lg:grid-cols-[240px_minmax(0,1fr)]">
              {/* PROGRESS */}
              <ol className="hidden self-start lg:sticky lg:top-40 lg:block">
                {sections.map((section, index) => (
                  <li key={section.id} className="relative pb-8 last:pb-0">
                    {index < sections.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-[17px] top-9 border-l-[3px] border-dotted border-river/40"
                      />
                    )}
                    <a href={`#${section.id}`} className="flex items-start gap-3 hover:text-river">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-semibold transition-colors ${
                          section.done ? "bg-river text-white" : "bg-river-soft text-river"
                        }`}
                      >
                        {section.done ? <CheckIcon className="h-5 w-5" /> : index + 1}
                      </span>
                      <span className="pt-1.5 font-medium leading-snug">
                        {section.title}
                        {section.done && <span className="sr-only"> (filled in)</span>}
                      </span>
                    </a>
                  </li>
                ))}
              </ol>

              <form onSubmit={handleSubmit} className="space-y-12">
                {/* 1. PHOTO */}
                <section id="photo" className="scroll-mt-36">
                  <h2 className="text-2xl font-semibold">1. Photograph of the Elder</h2>
                  <p className="mb-5 mt-1 text-ink-soft">
                    A clear facial photograph is the most reliable way to reunite elders with their
                    families.
                  </p>

                  {imagePreview ? (
                    <div className="flex flex-wrap items-end gap-5">
                      <img
                        src={imagePreview}
                        alt="Elder preview"
                        className="h-72 w-72 rounded-xl object-cover"
                      />
                      <button type="button" onClick={removeImage} className="btn-line">
                        <XIcon className="h-5 w-5" />
                        Remove image
                      </button>
                    </div>
                  ) : (
                    <label
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragging(true);
                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragging(false);
                        choosePhoto(e.dataTransfer.files?.[0]);
                      }}
                      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors focus-within:border-river hover:border-river hover:bg-river-mist ${
                        dragging ? "border-river bg-river-soft" : "border-[#A9BFBC]"
                      }`}
                    >
                      <CameraIcon className="mb-3 h-10 w-10 text-river" />
                      <span className="text-lg font-semibold">Tap to take photo or upload image</span>
                      <span className="mt-1 text-ink-soft">PNG, JPG, JPEG up to 5MB</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => choosePhoto(e.target.files?.[0])}
                        className="sr-only"
                      />
                    </label>
                  )}
                </section>

                {/* 2. DETAILS */}
                <section id="details" className="scroll-mt-36 space-y-5">
                  <div>
                    <h2 className="text-2xl font-semibold">2. Identification Details</h2>
                    <p className="mt-1 text-ink-soft">
                      Leave unknown fields blank or fill what the elder shares.
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-[2fr_1fr_1fr]">
                  <div>
                    <label htmlFor="name" className="label">
                      Name (If told by elder)
                    </label>
                    <input
                      id="name"
                      type="text"
                      name="name"
                      value={formData.name}
                      placeholder="e.g. Ram Prasad (or Unknown)"
                      onChange={handleChange}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="approximateAge" className="label">
                      Approximate Age
                    </label>
                    <input
                      id="approximateAge"
                      type="number"
                      name="approximateAge"
                      value={formData.approximateAge}
                      placeholder="e.g. 70"
                      onChange={handleChange}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="gender" className="label">
                      Gender
                    </label>
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className="field"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  </div>

                  <div>
                    <label htmlFor="specialMarks" className="label">
                      Distinctive Marks, Clothes & Language
                    </label>
                    <input
                      id="specialMarks"
                      type="text"
                      name="specialMarks"
                      value={formData.specialMarks}
                      placeholder="e.g. Wearing maroon shawl, wooden walking stick, speaks Bhojpuri, scar on right hand"
                      onChange={handleChange}
                      className="field"
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="label">
                      Condition & Observations
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      rows={4}
                      value={formData.description}
                      placeholder="Describe their situation: Can they speak? Are they injured? Where did you first spot them?"
                      onChange={handleChange}
                      className="field"
                    />
                  </div>
                </section>

                {/* 3. LOCATION */}
                <section id="location" className="scroll-mt-36 space-y-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                      <h2 className="text-2xl font-semibold">3. Found Location & Map Pin</h2>
                      <p className="mt-1 text-ink-soft">
                        Specify the street/landmark and click on the map to pin the coordinates.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={detectCurrentLocation}
                      disabled={detectingLocation}
                      className="btn-line shrink-0"
                    >
                      <LocationPinIcon className="h-5 w-5 text-border-red" />
                      {detectingLocation ? "Detecting GPS..." : "Use Current GPS"}
                    </button>
                  </div>

                  <div>
                    <label htmlFor="foundLocation" className="label">
                      Location Address / Landmark <span className="text-border-red">*</span>
                    </label>
                    <input
                      id="foundLocation"
                      type="text"
                      name="foundLocation"
                      value={formData.foundLocation}
                      placeholder="e.g. Near Shani Temple, Platform 4 outside railway station, Varanasi"
                      onChange={handleChange}
                      required
                      className="field"
                    />
                  </div>

                  <div className="relative z-0 overflow-hidden rounded-xl border border-line">
                    <MapPicker
                      selectedLocation={selectedLocation}
                      setSelectedLocation={setSelectedLocation}
                    />
                  </div>

                  {selectedLocation ? (
                    <p role="status" className="flex items-center gap-2 font-semibold text-river">
                      <CheckIcon className="h-5 w-5" />
                      GPS Pinned: Latitude {selectedLocation.lat.toFixed(5)}, Longitude{" "}
                      {selectedLocation.lng.toFixed(5)}
                    </p>
                  ) : (
                    <p className="text-ink-soft">
                      💡 Tip: Click anywhere on the map above to set an exact pin for rescue volunteers.
                    </p>
                  )}
                </section>

                <div className="space-y-4 border-t border-line pt-8">
                  {errorBox}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-marigold min-h-[56px] w-full text-lg sm:w-auto sm:px-10"
                  >
                    {isSubmitting ? "Submitting Case..." : "Submit Elderly Rescue Case"}
                  </button>
                  <p className="text-[15px] text-ink-soft">
                    By submitting, you confirm this information is shared in good faith for community
                    welfare.
                  </p>
                </div>
              </form>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ReportCase;
