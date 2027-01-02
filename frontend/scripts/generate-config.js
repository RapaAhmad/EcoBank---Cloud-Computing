const fs = require("fs");
const path = require("path");
const { getClientConfig, renderClientConfigScript } = require("../env-config");

const outputPath = path.resolve(__dirname, "..", "config.js");
const clientConfig = getClientConfig();
fs.writeFileSync(outputPath, renderClientConfigScript(clientConfig), "utf8");

console.log(
  `[build:config] frontend/config.js diperbarui ` +
    `(APP_ENV=${clientConfig.APP_ENV}, API_BASE_URL=${clientConfig.API_BASE_URL || "<mode-demo-statis>"}, ` +
    `API_TIMEOUT_MS=${clientConfig.API_TIMEOUT_MS}, ENABLE_DEMO_FALLBACK=${clientConfig.ENABLE_DEMO_FALLBACK})`
);
