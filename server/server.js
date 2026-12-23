const express = require("express");
const cors = require("cors");
const authRoutes = require('./routes/authRoutes');
require("dotenv").config();
const connectDB = require("./config/db");
const eventRoutes = require('./routes/eventRoutes');
const registrationRoutes = require('./routes/registrationRoutes')

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
  })
);
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", project: "AIRVERSE" });
});

app.listen(PORT, () => {
  console.log(`AIRVERSE API running on http://localhost:${PORT}`);
});
