const fs = require("fs");
const path = require("path");

const projectRoot = path.resolve(__dirname, "..");
const sourcePath = path.join(
  projectRoot,
  "node_modules",
  "@supabase",
  "supabase-js",
  "dist",
  "umd",
  "supabase.js",
);
const vendorDirectory = path.join(projectRoot, "assets", "vendor");
const destinationPath = path.join(vendorDirectory, "supabase.js");

fs.mkdirSync(vendorDirectory, { recursive: true });
fs.copyFileSync(sourcePath, destinationPath);

console.log("Copied Supabase browser bundle to assets/vendor/supabase.js");
