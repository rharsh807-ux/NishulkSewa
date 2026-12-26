import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import socket from "../services/socket";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";


// ==================== ICONS ====================

const volunteerIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const assignedIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const shelteredIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const verifiedIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-violet.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const reunitedIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-grey.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});


// ==================== STATUS ICON ====================

const getCaseIcon = (status) => {

  switch (status) {

    case "assigned":
      return assignedIcon;

    case "sheltered":
      return shelteredIcon;

    case "family_verified":
      return verifiedIcon;

    case "reunited":
      return reunitedIcon;

    default:
      return assignedIcon;
  }
};


// ==================== ROUTING ====================

const Routing = ({ from, to }) => {

  const map = useMap();

  useEffect(() => {

    if (!from || !to) return;

    const routingControl =
      L.Routing.control({

        waypoints: [

          L.latLng(
            from[0],
            from[1]
          ),

          L.latLng(
            to[0],
            to[1]
          ),
        ],

        routeWhileDragging: false,

        addWaypoints: false,

        draggableWaypoints: false,

        fitSelectedRoutes: true,

        show: false,

      }).addTo(map);

    return () => {

      map.removeControl(
        routingControl
      );
    };

  }, [map, from, to]);

  return null;
};

const MapUpdater = ({ position }) => {

  const map = useMap();

  useEffect(() => {

    if (!position) return;

    map.setView(
      position,
      map.getZoom(),
      {
        animate: true,
      }
    );

  }, [position, map]);

  return null;
};

const calculateDistance = (
  lat1,
  lon1,
  lat2,
  lon2
) => {

  const R = 6371;

  const dLat =
    ((lat2 - lat1) * Math.PI) / 180;

  const dLon =
    ((lon2 - lon1) * Math.PI) / 180;

  const a =

    Math.sin(dLat / 2) *
    Math.sin(dLat / 2)

    +

    Math.cos(
      (lat1 * Math.PI) / 180
    ) *

    Math.cos(
      (lat2 * Math.PI) / 180
    ) *

    Math.sin(dLon / 2) *

    Math.sin(dLon / 2);

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return R * c;
};

// ==================== COMPONENT ====================

const VolunteerMap = () => {

  const [myLocation, setMyLocation] =
    useState(null);

  const [cases, setCases] =
    useState([]);

  const [selectedCase, setSelectedCase] =
    useState(null);

    const [liveVolunteerLocation,
        setLiveVolunteerLocation] =
        useState(null);


  useEffect(() => {

    const fetchMyLocation =
      async () => {

        try {

          const res =
            await API.get(
              "/users/my-location"
            );

          setMyLocation(
            res.data
          );

        } catch (error) {

          console.log(error);
        }
      };

    const fetchCases =
      async () => {

        try {

          const res =
            await API.get(
              "/cases/volunteer"
            );

          setCases(
            res.data
          );

        } catch (error) {

          console.log(error);
        }
      };

    fetchMyLocation();
    fetchCases();

    socket.on(
        "volunteerLocationChanged",
        (data) => {

            setLiveVolunteerLocation(
            data
            );
        }
    );

    

    return () => {

        socket.off(
            "volunteerLocationChanged"
        );

    };

  }, []);

  const distance =
      selectedCase &&
      (liveVolunteerLocation || myLocation)

        ? calculateDistance(

            liveVolunteerLocation?.latitude ||
            myLocation?.latitude,

            liveVolunteerLocation?.longitude ||
            myLocation?.longitude,

            selectedCase.latitude,

            selectedCase.longitude
          )

        : null;

    const eta =
      distance
        ? Math.ceil(
            (distance / 30) * 60
          )
        : null;


  return (
    <div className="relative h-screen bg-[#F0F7F7]">
      {/* TOP FLOATING NAVIGATION */}
      <div className="absolute top-4 left-4 z-[1000] flex items-center gap-2">
        <Link
          to="/dashboard"
          className="bg-white/95 backdrop-blur-md border border-[#D5E9E8] text-[#1A3437] font-bold text-xs px-4 py-2.5 rounded-2xl shadow-soft hover:bg-[#F0F7F7] transition flex items-center gap-1.5"
        >
          ← Back to Dashboard
        </Link>
        <span className="hidden sm:inline-flex bg-white/95 backdrop-blur-md border border-[#D5E9E8] text-[#1F6268] font-bold text-xs px-3.5 py-2.5 rounded-2xl shadow-soft items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#2B6166] animate-ping" />
          Live GPS Rescue Map
        </span>
      </div>

      {/* SELECTED CASE INFO */}
      {selectedCase && (
        <div className="absolute bottom-5 left-4 z-[1000] bg-white/95 backdrop-blur-md p-5 rounded-3xl border border-[#D5E9E8] shadow-card w-80 sm:w-96 animate-fadeIn">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9C5B0D] bg-[#F5E8DF] px-2.5 py-0.5 rounded-full">
                Active Route Target
              </span>
              <h2 className="font-serif text-xl font-bold text-[#1A3437] mt-1.5">
                {selectedCase.name || "Unidentified Elder"}
              </h2>
            </div>
            <button
              onClick={() => setSelectedCase(null)}
              className="text-[#5B706F] hover:text-[#1A3437] text-xs font-bold p-1"
            >
              ✕
            </button>
          </div>

          <p className="text-xs text-[#5B706F] mt-1">
            Approx. {selectedCase.approximateAge || "Unknown"} years · Status:{" "}
            <span className="font-semibold text-[#1A3437] capitalize">
              {selectedCase.status.replaceAll("_", " ")}
            </span>
          </p>

          <p className="text-xs text-[#2F3C3B] mt-2 line-clamp-2">
            📍 {selectedCase.foundLocation}
          </p>

          <div className="mt-4 pt-3 border-t border-[#E1EFEE] grid grid-cols-2 gap-2 text-center">
            <div className="bg-[#F0F7F7] p-2 rounded-xl">
              <span className="text-[10px] uppercase font-bold text-[#5B706F]">Distance</span>
              <p className="font-serif text-lg font-bold text-[#1A3437]">
                {distance ? distance.toFixed(2) : "0"} km
              </p>
            </div>
            <div className="bg-[#F0F7F7] p-2 rounded-xl">
              <span className="text-[10px] uppercase font-bold text-[#5B706F]">Est. Arrival</span>
              <p className="font-serif text-lg font-bold text-[#9C5B0D]">
                {eta ? `${eta} mins` : "Calculating..."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* LEGEND */}
      <div className="absolute top-4 right-4 z-[1000] bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-[#D5E9E8] shadow-soft text-xs text-[#2F3C3B] space-y-1.5 hidden sm:block">
        <h3 className="font-serif font-bold text-[#1A3437] border-b border-[#E1EFEE] pb-1 mb-2">
          Map Markers
        </h3>
        <p className="flex items-center gap-2"><span>🔵</span> <strong>Your Location</strong></p>
        <p className="flex items-center gap-2"><span>🔴</span> <strong>Assigned Elder</strong></p>
        <p className="flex items-center gap-2"><span>🟢</span> <strong>Sheltered Elder</strong></p>
        <p className="flex items-center gap-2"><span>🟣</span> <strong>Family Verified</strong></p>
        <p className="flex items-center gap-2"><span>⚫</span> <strong>Reunited</strong></p>
      </div>

      <MapContainer
        center={
          myLocation
            ? [
                myLocation.latitude,
                myLocation.longitude,
              ]
            : [12.9716, 77.5946]
        }
        zoom={11}
        className="h-full w-full"
      >

        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {
          (liveVolunteerLocation || myLocation) && (

            <MapUpdater

              position={[
                liveVolunteerLocation?.latitude ||
                myLocation?.latitude,

                liveVolunteerLocation?.longitude ||
                myLocation?.longitude,
              ]}

            />

          )
        }

        {/* VOLUNTEER */}

        {
          myLocation && (

            <Marker
              icon={volunteerIcon}
              position={[
                liveVolunteerLocation?.latitude ||
                myLocation?.latitude,

                liveVolunteerLocation?.longitude ||
                myLocation?.longitude,
                ]}
            >

              <Popup>

                <h3 className="font-bold">
                  You
                </h3>

                <p>
                  Current Location
                </p>

              </Popup>

            </Marker>

          )
        }

        {/* CASES */}

        {
          cases
            .filter(
              item =>
                item.latitude &&
                item.longitude
            )
            .map((item) => (

              <Marker
                key={item._id}
                icon={
                  getCaseIcon(
                    item.status
                  )
                }
                position={[
                  item.latitude,
                  item.longitude,
                ]}
                eventHandlers={{
                  click: () => {

                    setSelectedCase(
                      item
                    );

                  },
                }}
              >

                <Popup>

                  <div>

                    <h3 className="font-bold">
                      {item.name}
                    </h3>

                    <p>
                      Age:
                      {" "}
                      {item.approximateAge}
                    </p>

                    <p>
                      Location:
                      {" "}
                      {item.foundLocation}
                    </p>

                    <p>
                      Status:
                      {" "}
                      {item.status.replaceAll(
                        "_",
                        " "
                      )}
                    </p>

                  </div>

                </Popup>

              </Marker>

            ))
        }

        {/* ROUTE */}

        {
          myLocation &&
          selectedCase && (

            <Routing

              from={[
                liveVolunteerLocation?.latitude ||
                    myLocation?.latitude,

                liveVolunteerLocation?.longitude ||
                    myLocation?.longitude,
              ]}

              to={[
                selectedCase.latitude,
                selectedCase.longitude,
              ]}

            />

          )
        }

      </MapContainer>

    </div>
  );
};

export default VolunteerMap;