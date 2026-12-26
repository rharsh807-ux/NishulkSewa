import express from "express";

import cors from "cors";

import dotenv from "dotenv";

import http from "http";

import { Server } from "socket.io";

import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";

import caseRoutes from "./routes/caseRoutes.js";

import userRoutes from "./routes/userRoutes.js";

import adminRoutes from "./routes/adminRoutes.js";

import claimRoutes from "./routes/claimRoutes.js";

import shelterRoutes from "./routes/shelterRoutes.js";

import ngoRoutes from "./routes/ngoRoutes.js";

import { checkEmailSetup } from "./utils/sendEmail.js";

import { checkLogin } from "./utils/session.js";



// CONFIG
dotenv.config();


// DATABASE
connectDB();


// APP
const app = express();


// WEBSITE ADDRESSES THAT MAY RECEIVE LIVE UPDATES
// CLIENT_URL can hold several, separated by commas
const allowedSites = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((site) => site.trim().replace(/\/+$/, ""))
  .filter(Boolean)
  .map((site) => (/^https?:\/\//.test(site) ? site : `https://${site}`));


// HTTP SERVER
const server = http.createServer(app);


// SOCKET SERVER
const io = new Server(server, {

  cors: {
    origin: allowedSites,
    methods: ["GET", "POST"],
  },
});


// WHO IS CONNECTING?
// Visitors may connect without a login, but they only get public updates.
io.use(async (socket, next) => {
  try {
    const { token } = socket.handshake.auth || {};
    if (token) socket.data.user = (await checkLogin(token)).user;
  } catch {
    // Expired or invalid login: treat them as a visitor
  }
  next();
});


// SOCKET CONNECTION
io.on(
  "connection",
  (socket) => {

    console.log(
      "User Connected:",
      socket.id
    );

    // The server picks the private rooms, so nobody can ask to join
    // someone else's. Volunteer locations go to "admins" (see updateLocation).
    const { user } = socket.data;

    if (user) {
      socket.join(user._id.toString());
      if (user.role === "admin") socket.join("admins");
    }


    // DISCONNECT
    socket.on(
      "disconnect",
      () => {

        console.log(
          "User Disconnected"
        );
      }
    );
  }
);


// MIDDLEWARE
app.use(cors());

app.use(express.json());

app.use(
  "/uploads",
  express.static("uploads")
);



// ROUTES
app.use("/api/auth", authRoutes);

app.use("/api/cases", caseRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api/claims", claimRoutes);
app.use("/api/shelters", shelterRoutes);
app.use("/api/ngo", ngoRoutes);
// HOME
app.get("/", (req, res) => {

  res.send("Nishulk Sewa API Running");
});


// PORT
const PORT =
  process.env.PORT || 3000;


// START SERVER
server.listen(PORT, () => {

  console.log(
    `Server running on port ${PORT}`
  );

  checkEmailSetup();
});


export { io };