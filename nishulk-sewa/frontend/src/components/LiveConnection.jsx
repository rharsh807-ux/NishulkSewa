import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import socket from "../services/socket";

// The server decides what a live connection may receive when it is made.
// So connect again whenever someone logs in, logs out or switches account.
let connectedAs = localStorage.getItem("token");

const LiveConnection = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token === connectedAs) return;
    connectedAs = token;
    socket.disconnect().connect();
  }, [pathname]);

  return null;
};

export default LiveConnection;
