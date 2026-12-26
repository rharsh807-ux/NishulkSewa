import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
} from "react-leaflet";

import { useEffect } from "react";

import L from "leaflet";


// FIX MARKER ICON ISSUE
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",

  iconUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",

  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});


// CLICK LOCATION COMPONENT
const LocationMarker = ({
  selectedLocation,
  setSelectedLocation,
}) => {

  const map = useMapEvents({

    click(e) {

      setSelectedLocation({
        lat: e.latlng.lat,
        lng: e.latlng.lng,
      });
    },
  });

  // Bring the pin into view, for example after "Use Current GPS"
  useEffect(() => {
    if (
      selectedLocation &&
      !map.getBounds().contains(selectedLocation)
    ) {
      map.setView(selectedLocation, 16);
    }
  }, [map, selectedLocation]);

  return selectedLocation ? (
    <Marker position={selectedLocation} />
  ) : null;
};


const MapPicker = ({
  selectedLocation,
  setSelectedLocation,
}) => {

  return (

    <MapContainer
      center={[12.9716, 77.5946]}
      zoom={13}
      style={{
        height: "400px",
        width: "100%",
        borderRadius: "12px",
      }}
    >

      {/* MAP TILE */}
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* LOCATION MARKER */}
      <LocationMarker
        selectedLocation={
          selectedLocation
        }
        setSelectedLocation={
          setSelectedLocation
        }
      />

    </MapContainer>
  );
};

export default MapPicker;