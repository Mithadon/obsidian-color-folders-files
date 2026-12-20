import { readFileSync, writeFileSync } from "fs";

const targetVersion = process.argv[2] ?? process.env.npm_package_version;
if (!targetVersion) {
    console.error("Usage: node version-bump.mjs <version> [minAppVersion]");
    process.exit(1);
}

// read minAppVersion from manifest.json
const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
const minAppVersion = process.argv[3] ?? manifest.minAppVersion;
const versions = JSON.parse(readFileSync("versions.json", "utf8"));

// update versions.json with target version
versions[targetVersion] = minAppVersion;
writeFileSync("versions.json", JSON.stringify(versions, null, "\t") + "\n");

// update version in manifest.json
manifest.version = targetVersion;
writeFileSync("manifest.json", JSON.stringify(manifest, null, "\t") + "\n");

// update version in package.json
const packageJSON = JSON.parse(readFileSync("package.json", "utf8"));
packageJSON.version = targetVersion;
writeFileSync("package.json", JSON.stringify(packageJSON, null, "\t") + "\n");
