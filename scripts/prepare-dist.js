const fs = require("fs");
const path = require("path");

const projectRoot = path.resolve(__dirname, "..");
const sourcePublicDir = path.join(projectRoot, "public");
const sourceAssetsDir = path.join(projectRoot, "assets");
const distDir = path.join(projectRoot, "dist");
const distAssetsDir = path.join(distDir, "assets");

function copyDirectory(source, destination) {
  fs.mkdirSync(destination, { recursive: true });

  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);

    if (entry.isDirectory()) {
      copyDirectory(sourcePath, destinationPath);
      continue;
    }

    fs.copyFileSync(sourcePath, destinationPath);
  }
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

copyDirectory(sourcePublicDir, distDir);
copyDirectory(sourceAssetsDir, distAssetsDir);

console.log("Prepared dist/ for deployment");
