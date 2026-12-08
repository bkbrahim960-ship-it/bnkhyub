const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const path = require("path");
const dotenv = require("dotenv");

// Load backend .env first, then workspace root .env (for VITE_TMDB_API_KEY)
dotenv.config({ path: path.join(__dirname, ".env") });
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const express = require("express");
const cors = require("cors");
const { streamRouter } = require("./src/routes/streamRoutes");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/stream", streamRouter);

app.get("/", (_req, res) => {
  res.json({
    service: "BNKhub Private Streaming Engine",
    status: "online",
    endpoints: [
      "GET /api/stream/health",
      "GET /api/stream/providers",
      "GET|POST /api/stream/sources?tmdbId=550&type=movie",
      "GET /api/stream/sse?tmdbId=550&type=movie",
      "GET /api/stream/proxy?url=...",
    ],
  });
});

const PORT = Number(process.env.PORT || process.env.STREAM_PORT || 4000);
app.listen(PORT, "0.0.0.0", () => {
  console.log(`BNKhub Private Streaming Engine running on http://localhost:${PORT}`);
});
