const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const ADMIN_KEY = process.env.ADMIN_KEY || "";
const IS_VERCEL = process.env.VERCEL === "1";
const isDatabaseUp = () => mongoose.connection.readyState === 1;
let databaseConnectionPromise = null;

app.use(express.json());
app.use(express.static(path.join(__dirname)));

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100, default: "" },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

const ContactMessage = mongoose.model("ContactMessage", contactMessageSchema);

async function connectToDatabase() {
  if (!MONGO_URI) return false;
  if (isDatabaseUp()) return true;

  if (!databaseConnectionPromise) {
    databaseConnectionPromise = mongoose
      .connect(MONGO_URI)
      .then(() => true)
      .catch((error) => {
        databaseConnectionPromise = null;
        throw error;
      });
  }

  await databaseConnectionPromise;
  return isDatabaseUp();
}

app.post("/api/contact", async (req, res) => {
  try {
    const connected = await connectToDatabase();
    if (!connected) {
      return res.status(503).json({ error: "Database unavailable. Please try again later." });
    }

    const { name = "", phone = "", message = "" } = req.body || {};

    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: "Message is required." });
    }

    const created = await ContactMessage.create({
      name: String(name),
      phone: String(phone),
      message: String(message),
    });

    return res.status(201).json({
      ok: true,
      id: created._id,
      createdAt: created.createdAt,
    });
  } catch (error) {
    return res.status(500).json({ error: "Server error while saving message." });
  }
});

app.get("/api/admin/messages", async (req, res) => {
  try {
    const connected = await connectToDatabase();
    if (!connected) {
      return res.status(503).json({ error: "Database unavailable. Please try again later." });
    }

    const providedKey = req.header("x-admin-key") || "";
    if (!ADMIN_KEY || providedKey !== ADMIN_KEY) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const messages = await ContactMessage.find({})
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.json({ ok: true, count: messages.length, messages });
  } catch (error) {
    return res.status(500).json({ error: "Server error while fetching messages." });
  }
});

app.get("/health", (req, res) => {
  res.json({ ok: true, database: isDatabaseUp() ? "up" : "down" });
});

async function start() {
  if (!MONGO_URI) {
    console.warn("MONGO_URI is missing in .env. Running in limited mode without database.");
  } else {
    try {
      await connectToDatabase();
      console.log("Connected to MongoDB");
    } catch (error) {
      console.warn(`MongoDB connection failed. Running in limited mode: ${error.message}`);
    }
  }
  if (!IS_VERCEL) {
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

start().catch((error) => {
  console.error("Unexpected startup failure:", error.message);
  if (!IS_VERCEL) {
    process.exit(1);
  }
});

module.exports = app;

