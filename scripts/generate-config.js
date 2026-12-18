const fs = require("node:fs");
const path = require("node:path");

const projectRoot = path.resolve(__dirname, "..");
const envFilePath = path.join(projectRoot, ".env");
const configFilePath = path.join(projectRoot, "src", "config.js");

if (!fs.existsSync(envFilePath)) {
  console.error("The .env file is missing. Add an API_URL value and try again.");
  process.exit(1);
}

const envFile = fs.readFileSync(envFilePath, "utf8");
const envLines = envFile.split(/\r?\n/);
let apiUrl = "";

for (let index = 0; index < envLines.length; index += 1) {
  const line = envLines[index].trim();

  if (line === "" || line.startsWith("#")) {
    continue;
  }

  const equalsPosition = line.indexOf("=");
  if (equalsPosition === -1) {
    continue;
  }

  const settingName = line.slice(0, equalsPosition).trim();
  let settingValue = line.slice(equalsPosition + 1).trim();

  if (settingName === "API_URL") {
    if (
      (settingValue.startsWith('"') && settingValue.endsWith('"')) ||
      (settingValue.startsWith("'") && settingValue.endsWith("'"))
    ) {
      settingValue = settingValue.slice(1, -1);
    }

    apiUrl = settingValue;
    break;
  }
}

if (apiUrl === "") {
  console.error("The .env file must contain a non-empty API_URL value.");
  process.exit(1);
}

let parsedApiUrl;

try {
  parsedApiUrl = new URL(apiUrl);
} catch (error) {
  console.error("API_URL must be a valid absolute URL.");
  process.exit(1);
}

if (parsedApiUrl.protocol !== "http:" && parsedApiUrl.protocol !== "https:") {
  console.error("API_URL must use http or https.");
  process.exit(1);
}

const configFile =
  "window.BOOK_TRACKER_CONFIG = Object.freeze({ apiUrl: " +
  JSON.stringify(apiUrl) +
  " });\n";

fs.writeFileSync(configFilePath, configFile, "utf8");
console.log("Browser config generated from .env.");
