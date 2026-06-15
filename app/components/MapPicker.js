"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { GoogleMap, useLoadScript, Marker } from "@react-google-maps/api";

const LIBRARIES = ["maps", "marker", "places"];

const MAP_CONTAINER_STYLE = { width: "100%", height: "340px" };

// Default center: Kolkata
const KOLKATA = { lat: 22.5726, lng: 88.3639 };

// India's rough bounding box — used to reject clicks outside India
const INDIA_BOUNDS = {
  latMin: 6.5,
  latMax: 37.1,
  lngMin: 68.1,
  lngMax: 97.4,
};

function isInsideIndia(lat, lng) {
  return (
    lat >= INDIA_BOUNDS.latMin &&
    lat <= INDIA_BOUNDS.latMax &&
    lng >= INDIA_BOUNDS.lngMin &&
    lng <= INDIA_BOUNDS.lngMax
  );
}

export default function MapPicker({ onLocationSelect }) {
  // "address" | "coordinates"
  const [activeTab, setActiveTab] = useState("address");

  // Marker position on the map
  const [markerPosition, setMarkerPosition] = useState(KOLKATA);

  // Coordinate input fields (tab 2)
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [coordError, setCoordError] = useState("");

  // Outside-India error for map clicks
  const [outsideIndiaError, setOutsideIndiaError] = useState("");

  const autocompleteRef = useRef(null);
  // Keep a ref to the latest onLocationSelect so event listeners never go stale
  const onLocationSelectRef = useRef(onLocationSelect);
  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect;
  }, [onLocationSelect]);

  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    libraries: LIBRARIES,
    version: "beta",
  });

  // Inject PlaceAutocompleteElement restricted to India when tab is "address"
  useEffect(() => {
    if (!isLoaded || activeTab !== "address") return;

    // Guard: places library must be available
    if (!google.maps.places?.PlaceAutocompleteElement) {
      console.error("PlaceAutocompleteElement not available. Make sure Places API (New) is enabled and version=beta is loaded.");
      return;
    }

    const container = document.getElementById("autocomplete-container");
    if (!container) return;

    container.innerHTML = "";

    // Create the new Places Web Component
    const placeAutocomplete = new google.maps.places.PlaceAutocompleteElement({
      componentRestrictions: { country: "in" }, // India only
    });
    placeAutocomplete.style.width = "100%";
    autocompleteRef.current = placeAutocomplete;

    placeAutocomplete.addEventListener("gmp-placeselect", async (event) => {
      const place = event.place;
      await place.fetchFields({
        fields: ["displayName", "formattedAddress", "location"],
      });

      const lat = place.location.lat();
      const lng = place.location.lng();
      const address = place.formattedAddress || place.displayName || "";

      setMarkerPosition({ lat, lng });
      setOutsideIndiaError("");
      // Use the ref so we always call the latest version of the callback
      onLocationSelectRef.current(lat, lng, address, "address");
    });

    container.appendChild(placeAutocomplete);
  }, [isLoaded, activeTab]); // onLocationSelect is accessed via ref — no need in deps

  // Handle click on the map — only allow clicks inside India
  const handleMapClick = useCallback(
    async (event) => {
      const lat = event.latLng.lat();
      const lng = event.latLng.lng();

      if (!isInsideIndia(lat, lng)) {
        setOutsideIndiaError("Please select a location within India.");
        return;
      }

      setOutsideIndiaError("");
      setMarkerPosition({ lat, lng });

      // Reverse-geocode to get a human-readable address
      try {
        const geocoder = new google.maps.Geocoder();
        const result = await geocoder.geocode({ location: { lat, lng } });
        const address = result.results[0]?.formatted_address || "";
        onLocationSelect(lat, lng, address, "address");
      } catch {
        onLocationSelect(lat, lng, "", "address");
      }
    },
    [onLocationSelect]
  );

  // Handle coordinate form submission (tab 2)
  function handleCoordinateSubmit() {
    setCoordError("");

    const lat = parseFloat(latInput);
    const lng = parseFloat(lngInput);

    if (isNaN(lat) || isNaN(lng)) {
      setCoordError("Please enter valid numbers for latitude and longitude.");
      return;
    }

    if (!isInsideIndia(lat, lng)) {
      setCoordError(
        `Coordinates must be within India. (Lat: ${INDIA_BOUNDS.latMin}–${INDIA_BOUNDS.latMax}, Lng: ${INDIA_BOUNDS.lngMin}–${INDIA_BOUNDS.lngMax})`
      );
      return;
    }

    setMarkerPosition({ lat, lng });

    // Reverse-geocode the entered coordinates to get the address
    if (!google.maps.Geocoder) {
      onLocationSelect(lat, lng, "", "coordinates");
      return;
    }

    const geocoder = new google.maps.Geocoder();
    geocoder
      .geocode({ location: { lat, lng } })
      .then((result) => {
        const address = result.results[0]?.formatted_address || "";
        onLocationSelect(lat, lng, address, "coordinates");
      })
      .catch(() => {
        onLocationSelect(lat, lng, "", "coordinates");
      });
  }

  if (loadError) {
    return (
      <div className="rounded-xl bg-slate-700 border border-slate-600 p-6 text-center text-red-400 text-sm">
        Failed to load Google Maps. Check your API key.
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="h-[420px] rounded-xl bg-slate-700 flex items-center justify-center text-slate-400 text-sm animate-pulse">
        Loading map…
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden border border-slate-700 shadow-lg">

      {/* Tab switcher */}
      <div className="flex bg-slate-900 border-b border-slate-700">
        <button
          type="button"
          onClick={() => { setActiveTab("address"); setOutsideIndiaError(""); }}
          className={`flex-1 py-2.5 text-sm font-medium transition-colors
            ${activeTab === "address"
              ? "bg-slate-800 text-indigo-400 border-b-2 border-indigo-500"
              : "text-slate-400 hover:text-slate-200"}`}
        >
          🔍 Search Address
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab("coordinates"); setOutsideIndiaError(""); }}
          className={`flex-1 py-2.5 text-sm font-medium transition-colors
            ${activeTab === "coordinates"
              ? "bg-slate-800 text-indigo-400 border-b-2 border-indigo-500"
              : "text-slate-400 hover:text-slate-200"}`}
        >
          📐 Enter Coordinates
        </button>
      </div>

      {/* Tab 1 — Address search. Map is hidden here; the autocomplete handles everything. */}
      {activeTab === "address" && (
        <div className="bg-slate-800 px-3 pt-3 pb-4 space-y-2">
          <div
            id="autocomplete-container"
            className="w-full [&>*]:w-full [&>*]:rounded-lg [&>*]:text-sm"
          />
          <p className="text-xs text-slate-500">
            Start typing a city, area or full address — suggestions are restricted to India.
          </p>
        </div>
      )}

      {/* Tab 2 — Coordinate inputs */}
      {activeTab === "coordinates" && (
        <div className="bg-slate-800 px-3 py-3 border-b border-slate-700 space-y-2">
          <div className="flex gap-2">
            <div className="flex-1">
              <label className="block text-xs text-slate-400 mb-1">
                Latitude <span className="text-slate-500">(6.5 – 37.1)</span>
              </label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 22.5726"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                className="w-full rounded-lg bg-slate-700 border border-slate-600 px-3 py-2 text-white
                  placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-slate-400 mb-1">
                Longitude <span className="text-slate-500">(68.1 – 97.4)</span>
              </label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 88.3639"
                value={lngInput}
                onChange={(e) => setLngInput(e.target.value)}
                className="w-full rounded-lg bg-slate-700 border border-slate-600 px-3 py-2 text-white
                  placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={handleCoordinateSubmit}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium
                  px-4 py-2 transition-colors whitespace-nowrap"
              >
                Pin Location
              </button>
            </div>
          </div>
          {coordError && (
            <p className="text-xs text-red-400">{coordError}</p>
          )}
        </div>
      )}

      {/* Outside India error (map click) */}
      {outsideIndiaError && (
        <div className="bg-slate-800 px-3 py-2 border-b border-slate-700">
          <p className="text-xs text-red-400">{outsideIndiaError}</p>
        </div>
      )}

      {/* Map — only shown in coordinates tab so user can see the pin move.
          In address tab the map is hidden; the search box is enough. */}
      {activeTab === "coordinates" && (
        <GoogleMap
          mapContainerStyle={MAP_CONTAINER_STYLE}
          zoom={11}
          center={markerPosition}
          onClick={handleMapClick}
          options={{
            streetViewControl: false,
            mapTypeControl: false,
            fullscreenControl: false,
            restriction: {
              latLngBounds: {
                north: 37.5,
                south: 6.0,
                west: 67.5,
                east: 98.0,
              },
              strictBounds: false,
            },
            styles: [
              { elementType: "geometry", stylers: [{ color: "#1e293b" }] },
              { elementType: "labels.text.fill", stylers: [{ color: "#94a3b8" }] },
              { elementType: "labels.text.stroke", stylers: [{ color: "#1e293b" }] },
              { featureType: "road", elementType: "geometry", stylers: [{ color: "#334155" }] },
              { featureType: "road", elementType: "geometry.stroke", stylers: [{ color: "#1e293b" }] },
              { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#64748b" }] },
              { featureType: "water", elementType: "geometry", stylers: [{ color: "#0f172a" }] },
              { featureType: "poi", elementType: "geometry", stylers: [{ color: "#273549" }] },
              { featureType: "transit", elementType: "geometry", stylers: [{ color: "#273549" }] },
              {
                featureType: "administrative",
                elementType: "geometry.stroke",
                stylers: [{ color: "#475569" }],
              },
            ],
          }}
        >
          <Marker position={markerPosition} />
        </GoogleMap>
      )}

    </div>
  );
}
