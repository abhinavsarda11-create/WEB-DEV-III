require("dotenv").config();

const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("crypto");
const { readDatabase, writeDatabase } = require("./db");
const apiRoutes = require("./routes");
const appEvents = require("./events");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy .env.example to .env and set a secret.");
  process.exit(1);
}

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json({ limit: "100kb" }));
app.use(express.static("public"));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Secure Connect API is running" });
});

app.use("/api", apiRoutes);

// Authenticate every Socket.IO connection using a JWT.
io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;

  if (!token) return next(new Error("Authentication token required"));

  try {
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (error) {
    return next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.user.username} (${socket.id})`);

  socket.on("join-room", (roomName) => {
    if (typeof roomName !== "string" || !/^[a-zA-Z0-9_-]{1,30}$/.test(roomName)) {
      return socket.emit("chat-error", "Room name must be 1-30 letters, numbers, _ or -");
    }
    socket.join(roomName);
    socket.emit("joined-room", { room: roomName });
    console.log(`${socket.user.username} joined room ${roomName}`);
  });

  socket.on("chat-message", (data) => {
    if (!data || typeof data.text !== "string" || !data.text.trim()) {
      return socket.emit("chat-error", "Message text is required");
    }
    if (data.text.length > 500) {
      return socket.emit("chat-error", "Message cannot exceed 500 characters");
    }

    const room = typeof data.room === "string" ? data.room : "general";
    const message = {
      id: randomUUID(),
      username: socket.user.username,
      userId: socket.user.id,
      text: data.text.trim(),
      room,
      sentAt: new Date().toISOString()
    };

    const database = readDatabase();
    database.messages.push(message);
    database.messages = database.messages.slice(-500);
    writeDatabase(database);

    appEvents.emit("chat:message", message);
    io.to(room).emit("chat-message", message);
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.user.username}`);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log("REST API base URL: http://localhost:" + PORT + "/api");
});
