import { io } from "socket.io-client";
import { SERVER_URL } from "./config";

const socket = io(SERVER_URL, {
  // Read on every connection, so a new login is picked up
  auth: (send) => send({ token: localStorage.getItem("token") }),
});

export default socket;
