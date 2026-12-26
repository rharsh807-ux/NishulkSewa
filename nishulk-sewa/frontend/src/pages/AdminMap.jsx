import { useEffect, useState } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import API from "../services/api";

import AdminSidebar
from "../components/AdminSidebar";

const AdminMap = () => {

  const [volunteers,
    setVolunteers] =
    useState([]);

  const [cases,
    setCases] =
    useState([]);

  const fetchMapData =
    async () => {

      try {

        const res =
          await API.get(
            "/admin/map"
          );

        setVolunteers(
          res.data.volunteers
        );

        setCases(
          res.data.cases
        );

      } catch (error) {

        console.log(error);
      }
    };

  useEffect(() => {

    fetchMapData();

  }, []);

  return (

    <div className="flex">

      <AdminSidebar />

      <div className="flex-1">

        <MapContainer

          center={[
            13.1448,
            77.6184
          ]}

          zoom={12}

          style={{
            height: "100vh",
            width: "100%"
          }}
        >

          <TileLayer
            url="
https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
"
          />

          {
            volunteers.map(
              (v) => (

                <Marker
                  key={v._id}
                  position={[
                    v.latitude,
                    v.longitude
                  ]}
                >

                  <Popup>

                    Volunteer:
                    {v.name}

                  </Popup>

                </Marker>
              )
            )
          }

          {
            cases.map(
              (c) => (

                <Marker
                  key={c._id}
                  position={[
                    c.latitude,
                    c.longitude
                  ]}
                >

                  <Popup>

                    Case:
                    {c.name}

                  </Popup>

                </Marker>
              )
            )
          }

        </MapContainer>

      </div>

    </div>
  );
};

export default AdminMap;