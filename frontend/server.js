const path = require("path");
const express = require("express");
const { getServerConfig, getClientConfig, renderClientConfigScript } = require("./env-config");

const app = express();
const serverConfig = getServerConfig();
const clientConfig = getClientConfig();

// Lindungi file internal server, manifest dependensi, dan file environment agar tidak dapat diakses lewat HTTP.
const BLOCKED_PATHS = /^\/(\.env.*|server\.js|env-config\.js|package(-lock)?\.json|vercel\.json|scripts(\/.*)?|node_modules(\/.*)?)$/i;
app.use((req, res, next) => {
  if (BLOCKED_PATHS.test(req.path)) {
    return res.status(404).send("Not Found");
  }
  next();
});

// Sajikan /config.js secara dinamis dari environment variables saat runtime (Twelve-Factor Factor III: Config).
app.get("/config.js", (req, res) => {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.send(renderClientConfigScript(clientConfig));
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "ecobank-frontend",
    environment: serverConfig.appEnv,
    api_base_url: clientConfig.API_BASE_URL || null,
    enable_demo_fallback: clientConfig.ENABLE_DEMO_FALLBACK,
    timestamp: new Date().toISOString(),
  });
});

app.use(express.static(path.resolve(__dirname), { dotfiles: "ignore", index: "index.html" }));

app.listen(serverConfig.port, serverConfig.host, () => {
  console.log(
    `EcoBank Frontend berjalan di http://${serverConfig.host === "0.0.0.0" ? "localhost" : serverConfig.host}:${serverConfig.port} ` +
      `(env: ${serverConfig.appEnv}, API_BASE_URL: ${clientConfig.API_BASE_URL || "<mode-demo-statis>"})`
  );
});
