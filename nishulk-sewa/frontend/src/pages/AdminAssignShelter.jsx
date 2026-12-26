import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import API from "../services/api";
import AdminSidebar from "../components/AdminSidebar";

const AdminAssignShelter = () => {

  const { id } = useParams();

  const [caseData, setCaseData] =
    useState(null);

  const [shelters, setShelters] =
    useState([]);

  const [selectedShelter,
    setSelectedShelter] =
    useState("");

  useEffect(() => {

    fetchData();

  }, []);

  const fetchData = async () => {

    try {

      const caseRes =
        await API.get(
          `/admin/cases`
        );

      const shelterRes =
        await API.get(
          "/shelters"
        );

      const foundCase =
        caseRes.data.find(
          (item) =>
            item._id === id
        );

      setCaseData(
        foundCase
      );

      setShelters(
        shelterRes.data
      );

    } catch (error) {

      console.log(error);
    }
  };

  const assignShelter =
    async () => {

      try {

        await API.put(

          `/admin/cases/assign-shelter/${id}`,

          {
            shelterId:
              selectedShelter,
          }
        );

        alert(
          "Shelter Assigned"
        );

        fetchData();

      } catch (error) {

        console.log(error);
      }
    };

  if (!caseData) {

    return (
      <h1>
        Loading...
      </h1>
    );
  }

  return (

    <div className="flex">

      <AdminSidebar />

      <div className="flex-1 p-6">

        <h1
          className="
          text-3xl
          font-bold
          mb-5
          "
        >

          Assign Shelter

        </h1>

        <div
          className="
          bg-white
          p-5
          rounded-xl
          shadow
          "
        >

          <h2>
            {caseData.name}
          </h2>

          <p>
            {
              caseData.foundLocation
            }
          </p>

          <select

            className="
            border
            p-2
            w-full
            mt-4
            "

            onChange={(e) =>
              setSelectedShelter(
                e.target.value
              )
            }
          >

            <option>
              Select Shelter
            </option>

            {
              shelters.map(
                (shelter) => (

                  <option

                    key={
                      shelter._id
                    }

                    value={
                      shelter._id
                    }
                  >

                    {
                      shelter.shelterName
                    }

                  </option>
                )
              )
            }

          </select>

          <button

            onClick={
              assignShelter
            }

            className="
            bg-blue-600
            text-white
            px-4
            py-2
            rounded
            mt-4
            "
          >

            Assign Shelter

          </button>

        </div>

      </div>

    </div>
  );
};

export default AdminAssignShelter;