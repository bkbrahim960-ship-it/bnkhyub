const assert = require("assert");
const express = require("express");
const cors = require("cors");
const { isSafeRemoteUrl, resolveHlsUrl } = require("./src/core/http");
const { listAllProviders } = require("./src/services/streamService");
const { streamRouter } = require("./src/routes/streamRoutes");

async function run() {
  // 1. Verify all 18 CinemaOS scrapers (11 Movie/TV + 7 Anime) are loaded
  const providers = listAllProviders();
  assert.strictEqual(providers.movieTv.length, 11, "Expected 11 Movie/TV scrapers");
  assert.strictEqual(providers.anime.length, 7, "Expected 7 Anime scrapers");

  // 2. Verify SSRF protection
  assert.strictEqual(isSafeRemoteUrl("https://cdn.example.com/master.m3u8"), true);
  assert.strictEqual(isSafeRemoteUrl("http://127.0.0.1:4000/secret"), false);
  assert.strictEqual(isSafeRemoteUrl("http://localhost:8080/"), false);
  assert.strictEqual(isSafeRemoteUrl("http://169.254.169.254/latest/meta-data/"), false);
  assert.strictEqual(isSafeRemoteUrl("http://192.168.1.1/"), false);
  assert.strictEqual(isSafeRemoteUrl("http://10.0.0.5/"), false);
  assert.strictEqual(isSafeRemoteUrl("file:///etc/passwd"), false);

  // 3. Verify HLS URL resolution
  assert.strictEqual(
    resolveHlsUrl("https://cdn.example.com/hls/v1/master.m3u8?token=1", "720p/index.m3u8"),
    "https://cdn.example.com/hls/v1/720p/index.m3u8"
  );
  assert.strictEqual(
    resolveHlsUrl("https://cdn.example.com/hls/v1/master.m3u8", "/seg/001.ts"),
    "https://cdn.example.com/seg/001.ts"
  );

  // 4. Verify Express endpoints over HTTP
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/api/stream", streamRouter);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}/api/stream`;

  try {
    const healthRes = await fetch(`${base}/health`);
    assert.strictEqual(healthRes.status, 200);
    const health = await healthRes.json();
    assert.strictEqual(health.ok, true);
    assert.strictEqual(health.counts.total, 18);

    const badProxyRes = await fetch(`${base}/proxy?url=${encodeURIComponent("http://127.0.0.1:4000/test")}`);
    assert.strictEqual(badProxyRes.status, 400);

    const missingSrcRes = await fetch(`${base}/sources`);
    assert.strictEqual(missingSrcRes.status, 400);

    console.log("ALL BACKEND TESTS PASSED:", health.counts);
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error("BACKEND TEST FAILED:", err);
  process.exit(1);
});
