import { useEffect } from "react";
import API from "../services/api";

const LocationTracker = () => {

  useEffect(() => {

    const updateLocation = () => {

      navigator.geolocation.getCurrentPosition(

        async (position) => {

          const latitude =
            position.coords.latitude;

          const longitude =
            position.coords.longitude;

          try {

            await API.put(
              "/users/location",
              {
                latitude,
                longitude,
              }
            );

          } catch (error) {

            console.log(error);
          }
        },

        (error) => {

          console.log(
            "Geolocation Error:",
            error
          );
        }

      );
    };

    // Initial location update
    updateLocation();

    // Update every 5 seconds
    const interval =
      setInterval(
        updateLocation,
        5000
      );

    return () =>
      clearInterval(interval);

  }, []);

  return null;
};

export default LocationTracker;