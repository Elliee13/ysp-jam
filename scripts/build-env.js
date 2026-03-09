const fs = require("fs");
const path = require("path");

const projectRoot = path.resolve(__dirname, "..");
const envFilePath = path.join(projectRoot, ".env");
const outputFilePath = path.join(projectRoot, "assets", "js", "env.js");

function parseEnvFile(fileContent) {
  return fileContent
    .split(/\r?\n/)
    .filter((line) => line && !line.trim().startsWith("#"))
    .reduce((accumulator, line) => {
      const separatorIndex = line.indexOf("=");

      if (separatorIndex === -1) {
        return accumulator;
      }

      const key = line.slice(0, separatorIndex).trim();
      const value = line.slice(separatorIndex + 1).trim();

      accumulator[key] = value;
      return accumulator;
    }, {});
}

function readEnvironment() {
  const fileValues = fs.existsSync(envFilePath)
    ? parseEnvFile(fs.readFileSync(envFilePath, "utf8"))
    : {};

  return {
    SUPABASE_URL: process.env.SUPABASE_URL || fileValues.SUPABASE_URL || "",
    SUPABASE_ANON_KEY:
      process.env.SUPABASE_ANON_KEY || fileValues.SUPABASE_ANON_KEY || "",
  };
}

function escapeValue(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

const environment = readEnvironment();

const fileContents = `window.__APP_CONFIG__ = {
  SUPABASE_URL: "${escapeValue(environment.SUPABASE_URL)}",
  SUPABASE_ANON_KEY: "${escapeValue(environment.SUPABASE_ANON_KEY)}"
};
`;

fs.writeFileSync(outputFilePath, fileContents, "utf8");

console.log("Generated assets/js/env.js");
