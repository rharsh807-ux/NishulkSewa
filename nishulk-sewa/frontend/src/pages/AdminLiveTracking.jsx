import { useEffect, useMemo, useState } from "react";
import API from "../services/api";
import socket from "../services/socket";
import { Polyline } from "react-leaflet";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";


// ================= ICONS =================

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

const getLineColor = (status) => {

  switch (status) {

    case "assigned":
      return "#ef4444";   // Red

    case "sheltered":
      return "#22c55e";   // Green

    case "family_verified":
      return "#a855f7";   // Purple

    case "reunited":
      return "#6b7280";   // Gray

    default:
      return "#3b82f6";   // Blue
  }

};
// ================= CASE ICON =================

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


// ================= MAP UPDATER =================

const MapUpdater = ({ volunteers }) => {

  const map = useMap();

  useEffect(() => {

    if (!volunteers.length) return;

    const first =
      volunteers.find(
        v =>
          v.latitude &&
          v.longitude
      );

    if (!first) return;

    map.setView(
      [
        first.latitude,
        first.longitude,
      ],
      map.getZoom(),
      {
        animate: true,
      }
    );

  }, [volunteers, map]);

  return null;

};


// ================= COMPONENT =================

const AdminLiveTracking = () => {

  const [volunteers,
    setVolunteers] =
    useState([]);

  const [cases,
    setCases] =
    useState([]);

  const [selectedVolunteer,
    setSelectedVolunteer] =
    useState(null);

  const [search,
    setSearch] =
    useState("");

  const [loading,
    setLoading] =
    useState(true);


// ================= FETCH DATA =================

 useEffect(() => {

  fetchData();

  socket.on(
    "caseAccepted",
    () => {

      fetchData();

    }
  );

  socket.on(
    "statusUpdated",
    () => {

      fetchData();

    }
  );

  socket.on(
    "newNearbyCase",
    () => {

      fetchData();

    }
  );

  socket.on(
    "volunteerLocationChanged",
    (data) => {

      setVolunteers(prev =>

        prev.map(v =>

          v._id === data.userId

            ? {
                ...v,
                latitude: data.latitude,
                longitude: data.longitude,
              }

            : v

        )

      );

    }
  );

  return () => {

    socket.off("volunteerLocationChanged");
    socket.off("caseAccepted");
    socket.off("statusUpdated");
    socket.off("newNearbyCase");

  };

}, []);


  const fetchData =
    async () => {

      try {

        const volunteerRes =
          await API.get(
            "/users/volunteer-locations"
          );

        const caseRes =
          await API.get(
            "/cases"
          );

        setVolunteers(
          volunteerRes.data
        );

        setCases(
          caseRes.data
        );

      }

      catch (error) {

        console.log(error);

      }

      finally {

        setLoading(false);

      }

    };


// ================= SEARCH =================

const filteredVolunteers =
  useMemo(() => {

    return volunteers.filter(

      volunteer =>

        volunteer.name
          .toLowerCase()

          .includes(

            search.toLowerCase()

          )

    );

  }, [

    volunteers,

    search,

  ]);


// ================= STATS =================

const assigned =
  cases.filter(

    c =>
      c.status ===
      "assigned"

  ).length;

const sheltered =
  cases.filter(

    c =>
      c.status ===
      "sheltered"

  ).length;

const verified =
  cases.filter(

    c =>
      c.status ===
      "family_verified"

  ).length;

const reunited =
  cases.filter(

    c =>
      c.status ===
      "reunited"

  ).length;


    if (loading) {

    return (

      <div className="min-h-screen flex items-center justify-center">

        <h1 className="text-3xl font-bold">

          Loading Live Operations...

        </h1>

      </div>

    );

  }

  return (

    <div className="relative h-screen bg-gray-100">

      {/* ================= HEADER ================= */}

      <div
        className="
        absolute
        top-4
        left-4
        z-[1000]
        bg-white
        rounded-xl
        shadow-lg
        p-5
        w-96
        "
      >

        <h1
          className="
          text-3xl
          font-bold
          text-blue-700
          "
        >

          Live Operations Center

        </h1>

        <p className="text-gray-500 mt-2">

          Real-Time Volunteer Monitoring

        </p>

        {/* SEARCH */}

        <input

          type="text"

          placeholder="Search Volunteer..."

          value={search}

          onChange={(e)=>

            setSearch(e.target.value)

          }

          className="
          mt-4
          w-full
          border
          rounded-lg
          p-2
          outline-none
          "

        />

      </div>


      {/* ================= STATS ================= */}

      <div
        className="
        absolute
        top-4
        right-4
        z-[1000]
        bg-white
        rounded-xl
        shadow-lg
        p-5
        w-72
        "
      >

        <h2
          className="
          text-xl
          font-bold
          mb-4
          "
        >

          Live Statistics

        </h2>

        <div className="space-y-2">

          <p>

            👮 Volunteers :

            <span className="font-bold">

              {" "}

              {volunteers.length}

            </span>

          </p>

          <p>

            🔴 Assigned :

            <span className="font-bold">

              {" "}

              {assigned}

            </span>

          </p>

          <p>

            🟢 Sheltered :

            <span className="font-bold">

              {" "}

              {sheltered}

            </span>

          </p>

          <p>

            🟣 Verified :

            <span className="font-bold">

              {" "}

              {verified}

            </span>

          </p>

          <p>

            ⚫ Reunited :

            <span className="font-bold">

              {" "}

              {reunited}

            </span>

          </p>

        </div>

      </div>


      {/* ================= MAP ================= */}

      <MapContainer

        center={[12.9716,77.5946]}

        zoom={11}

        className="h-full w-full"

      >

        <TileLayer

          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

        />

        <MapUpdater

          volunteers={filteredVolunteers}

        />


        {/* ================= VOLUNTEERS ================= */}

        {

          filteredVolunteers

          .filter(

            volunteer=>

              volunteer.latitude &&

              volunteer.longitude

          )

          .map((volunteer)=>(

            <Marker

              key={volunteer._id}

              icon={volunteerIcon}

              position={[

                volunteer.latitude,

                volunteer.longitude,

              ]}

              eventHandlers={{

                click:()=>{

                  setSelectedVolunteer(

                    volunteer

                  );

                }

              }}

            >

              <Popup>

                <div>

                  <h3 className="font-bold">

                    {volunteer.name}

                  </h3>

                  <p>

                    Volunteer

                  </p>

                </div>

              </Popup>

            </Marker>

          ))

        }


        {/* ================= CASES ================= */}

        {
            cases.map((item)=>{

            if(
            !item.assignedVolunteer ||
            !item.latitude ||
            !item.longitude
            ){
            return null;
            }

            const volunteer=
            volunteers.find(

            v=>

            v._id===

            item.assignedVolunteer._id

            );

            if(!volunteer)
            return null;

            return(
            
                

            <Polyline

            key={item._id}

            positions={[

            [
            volunteer.latitude,
            volunteer.longitude
            ],

            [
            item.latitude,
            item.longitude
            ]

            ]}

            pathOptions={{

            color: getLineColor(item.status),

            weight:4,

            dashArray:"8"

            }}

            >

            <Popup>

            <h3>

            Volunteer

            {" "}

            {volunteer.name}

            </h3>

            <p>

            Assigned to

            {" "}

            {item.name}

            </p>

            </Popup>

            </Polyline>

            );

            })
            }

        {

          cases

          .filter(

            item=>

              item.latitude &&

              item.longitude

          )

          .map((item)=>(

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

            >

              <Popup>

                <div>

                  <h3 className="font-bold">

                    {item.name}

                  </h3>

                  <p>

                    Status :

                    {" "}

                    {item.status}

                  </p>

                  <p>

                    {item.foundLocation}

                  </p>

                </div>

              </Popup>

            </Marker>

          ))

        }

      </MapContainer>


      {/* ================= LEGEND ================= */}

      <div
        className="
        absolute
        bottom-5
        right-5
        z-[1000]
        bg-white
        rounded-xl
        shadow-lg
        p-4
        text-sm
        "
      >

        <h2
          className="font-bold mb-2"
        >

          Legend

        </h2>

        <p>🔵 Volunteer</p>

        <p>🔴 Assigned</p>

        <p>🟢 Sheltered</p>

        <p>🟣 Family Verified</p>

        <p>⚫ Reunited</p>

      </div>


      {/* ================= SELECTED VOLUNTEER ================= */}

      {

        selectedVolunteer && (

          <div
            className="
            absolute
            bottom-5
            left-5
            z-[1000]
            bg-white
            rounded-xl
            shadow-lg
            p-5
            w-72
            "
          >

            <h2
              className="
              text-xl
              font-bold
              "
            >

              Volunteer Details

            </h2>

            <p className="mt-3">

              <strong>Name:</strong>

              {" "}

              {selectedVolunteer.name}

            </p>

            <p>

              <strong>Latitude:</strong>

              {" "}

              {selectedVolunteer.latitude?.toFixed(5)}

            </p>

            <p>

              <strong>Longitude:</strong>

              {" "}

              {selectedVolunteer.longitude?.toFixed(5)}

            </p>

            <p
              className="
              mt-3
              text-green-600
              font-semibold
              "
            >

              ● Live Tracking Enabled

            </p>

          </div>

        )

      }

            {/* ================= LIVE ACTIVITY ================= */}

      <div
        className="
        absolute
        top-40
        right-4
        z-[1000]
        bg-white
        rounded-xl
        shadow-lg
        p-4
        w-72
        max-h-80
        overflow-y-auto
        "
      >

        <h2
          className="
          text-lg
          font-bold
          mb-3
          "
        >

          Recent Activities

        </h2>

        {

          cases

          .slice(0, 8)

          .map((item)=>(

            <div

              key={item._id}

              className="
              border-b
              py-2
              "

            >

              <p
                className="
                font-semibold
                "
              >

                {item.name}

              </p>

              <p
                className="
                text-sm
                text-gray-600
                "
              >

                {item.status.replaceAll(
                  "_",
                  " "
                )}

              </p>

              <p
                className="
                text-xs
                text-gray-500
                "
              >

                {item.foundLocation}

              </p>

            </div>

          ))

        }

      </div>

    </div>

  );

};

export default AdminLiveTracking;