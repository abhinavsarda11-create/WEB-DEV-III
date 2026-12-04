const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("crypto");
const { readDatabase, writeDatabase } = require("./db");
const { authenticateToken, allowRoles } = require("./auth");
const appEvents = require("./events");

const router = express.Router();

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role
  };
}

// Signup: new accounts receive the user role.
// The email configured in ADMIN_EMAIL receives the admin role.
router.post("/auth/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "username, email and password are required" });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ message: "Password must contain at least 6 characters" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address" });
    }

    const database = readDatabase();
    const normalizedEmail = email.trim().toLowerCase();

    if (database.users.some((user) => user.email === normalizedEmail)) {
      return res.status(409).json({ message: "Email is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = {
      id: randomUUID(),
      username: username.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: normalizedEmail === (process.env.ADMIN_EMAIL || "").toLowerCase() ? "admin" : "user",
      createdAt: new Date().toISOString()
    };

    database.users.push(user);
    writeDatabase(database);
    appEvents.emit("user:registered", publicUser(user));

    return res.status(201).json({
      message: "User registered successfully",
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({ message: "Server error during signup" });
  }
});

// Login: verify password and issue a signed JWT.
router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "email and password are required" });
    }

    const database = readDatabase();
    const user = database.users.find(
      (item) => item.email === email.trim().toLowerCase()
    );

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const payload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d"
    });

    appEvents.emit("user:logged-in", publicUser(user));

    return res.status(200).json({
      message: "Login successful",
      token,
      user: publicUser(user)
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error during login" });
  }
});

// Protected profile route.
router.get("/auth/me", authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// Notes CRUD: users can only access their own notes.
router.post("/notes", authenticateToken, (req, res) => {
  const { title, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: "title and content are required" });
  }

  const database = readDatabase();
  const note = {
    id: randomUUID(),
    title: title.trim(),
    content: content.trim(),
    owner: req.user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  database.notes.push(note);
  writeDatabase(database);
  appEvents.emit("note:created", note);

  return res.status(201).json({ message: "Note created successfully", note });
});

router.get("/notes", authenticateToken, (req, res) => {
  const database = readDatabase();
  const notes = database.notes.filter((note) => note.owner === req.user.id);
  return res.json({ count: notes.length, notes });
});

router.get("/notes/:id", authenticateToken, (req, res) => {
  const database = readDatabase();
  const note = database.notes.find(
    (item) => item.id === req.params.id && item.owner === req.user.id
  );

  if (!note) return res.status(404).json({ message: "Note not found" });
  return res.json({ note });
});

router.put("/notes/:id", authenticateToken, (req, res) => {
  const { title, content } = req.body;
  const database = readDatabase();
  const note = database.notes.find(
    (item) => item.id === req.params.id && item.owner === req.user.id
  );

  if (!note) return res.status(404).json({ message: "Note not found" });
  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({ message: "title must be a non-empty string" });
    }
    note.title = title.trim();
  }
  if (content !== undefined) {
    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ message: "content must be a non-empty string" });
    }
    note.content = content.trim();
  }

  note.updatedAt = new Date().toISOString();
  writeDatabase(database);
  return res.json({ message: "Note updated successfully", note });
});

router.delete("/notes/:id", authenticateToken, (req, res) => {
  const database = readDatabase();
  const noteIndex = database.notes.findIndex(
    (item) => item.id === req.params.id && item.owner === req.user.id
  );

  if (noteIndex === -1) return res.status(404).json({ message: "Note not found" });

  database.notes.splice(noteIndex, 1);
  writeDatabase(database);
  return res.json({ message: "Note deleted successfully" });
});

// Admin-only route demonstrates role-based access control.
router.get("/admin/users", authenticateToken, allowRoles("admin"), (req, res) => {
  const database = readDatabase();
  return res.json({
    count: database.users.length,
    users: database.users.map(publicUser)
  });
});

module.exports = router;
