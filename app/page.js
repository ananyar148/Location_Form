"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import dynamic from "next/dynamic";

const MapPicker = dynamic(() => import("./components/MapPicker"), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] rounded-xl bg-slate-700 flex items-center justify-center text-slate-400 text-sm animate-pulse">
      Loading map…
    </div>
  ),
});

export default function HomePage() {
  // Stores lat, lng, address, and how the location was selected
  const [location, setLocation] = useState(null);

  // "idle" | "loading" | "success" | "error"
  const [submitStatus, setSubmitStatus] = useState("idle");
  const [serverMessage, setServerMessage] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm();

  // Called by MapPicker — inputMode is "address" or "coordinates"
  function handleLocationSelect(lat, lng, address, inputMode) {
    setLocation({ lat, lng, address, inputMode });
  }

  async function onSubmit(data) {
    setSubmitStatus("loading");
    setServerMessage("");

    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          latitude: location ? location.lat : null,
          longitude: location ? location.lng : null,
          address: location ? location.address || "" : "",
          // tells the backend which mode was used — affects email copy
          inputMode: location ? location.inputMode : null,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setSubmitStatus("success");
        setServerMessage(result.message);
        reset();
        setLocation(null);
      } else {
        setSubmitStatus("error");
        setServerMessage(result.message);
      }
    } catch {
      setSubmitStatus("error");
      setServerMessage("Network error. Please check your connection and try again.");
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      {/* Wider card to accommodate the map tabs comfortably */}
      <div className="w-full max-w-3xl">
        <div className="bg-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-700">

          {/* Header */}
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              Location Form
            </h1>
            <p className="mt-2 text-slate-400 text-sm">
              Fill in your details and optionally pin your location on the map.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Name
              </label>
              <input
                type="text"
                placeholder="Jane Doe"
                className={`w-full rounded-lg bg-slate-700 border px-4 py-2.5 text-white placeholder-slate-500
                  focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${errors.name ? "border-red-500" : "border-slate-600 hover:border-slate-500"}`}
                {...register("name", { required: "Name is required." })}
              />
              {errors.name && (
                <p className="mt-1.5 text-sm text-red-400">{errors.name.message}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Email
              </label>
              <input
                type="email"
                placeholder="jane@example.com"
                className={`w-full rounded-lg bg-slate-700 border px-4 py-2.5 text-white placeholder-slate-500
                  focus:outline-none focus:ring-2 focus:ring-indigo-500 transition
                  ${errors.email ? "border-red-500" : "border-slate-600 hover:border-slate-500"}`}
                {...register("email", {
                  required: "Email is required.",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Please enter a valid email address.",
                  },
                })}
              />
              {errors.email && (
                <p className="mt-1.5 text-sm text-red-400">{errors.email.message}</p>
              )}
            </div>

            {/* Map */}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Select Location{" "}
                <span className="text-slate-500 font-normal">(optional — India only)</span>
              </label>

              <MapPicker onLocationSelect={handleLocationSelect} />

              {/* Show resolved location below map */}
              {location ? (
                <div className="mt-3 space-y-1.5 bg-slate-700 rounded-lg px-4 py-3 border border-slate-600 text-sm">
                  {/* Address — shown in both modes */}
                  {location.address && (
                    <p className="text-slate-200 font-medium">📍 {location.address}</p>
                  )}

                  {/* Coordinates — always shown once a location is picked */}
                  <div className="flex gap-6 text-slate-400">
                    <span>
                      <span className="text-slate-500 mr-1">Lat:</span>
                      <span className="font-mono text-indigo-300">
                        {location.lat.toFixed(6)}
                      </span>
                    </span>
                    <span>
                      <span className="text-slate-500 mr-1">Lng:</span>
                      <span className="font-mono text-indigo-300">
                        {location.lng.toFixed(6)}
                      </span>
                    </span>
                  </div>

                  {/* Contextual note about what will be in the email */}
                  <p className="text-xs text-slate-500 pt-0.5">
                    {location.inputMode === "coordinates"
                      ? "You entered coordinates — the email will include the resolved address."
                      : "You searched an address — the email will include the coordinates."}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500 italic">
                  Search an address or enter coordinates. Map defaults to Kolkata.
                </p>
              )}
            </div>

            {/* Success alert */}
            {submitStatus === "success" && (
              <div className="flex items-start gap-3 rounded-lg bg-emerald-900/40 border border-emerald-600 px-4 py-3 text-emerald-300 text-sm">
                <span>✅</span>
                <span>{serverMessage}</span>
              </div>
            )}

            {/* Error alert */}
            {submitStatus === "error" && (
              <div className="flex items-start gap-3 rounded-lg bg-red-900/40 border border-red-600 px-4 py-3 text-red-300 text-sm">
                <span>❌</span>
                <span>{serverMessage}</span>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={submitStatus === "loading"}
              className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800
                disabled:cursor-not-allowed text-white font-semibold py-3 transition-colors
                duration-200 flex items-center justify-center gap-2"
            >
              {submitStatus === "loading" ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Sending…
                </>
              ) : (
                "Submit"
              )}
            </button>

          </form>
        </div>
      </div>
    </main>
  );
}
