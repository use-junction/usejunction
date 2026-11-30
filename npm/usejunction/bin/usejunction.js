#!/usr/bin/env node
"use strict";

// `npx usejunction` — fetches the UseJunction agent for this platform, checks
// it against the release's checksums, and runs it with the arguments given.
// The binary is kept in the user's cache folder, so later runs start at once.
// Nothing is installed: no background service, no PATH change, no settings.
//
// A published package carries the release's checksums.txt, copied in when it
// was published. Downloads are checked against that copy, not one fetched from
// the same place as the binary, and the cached binary is checked on every run.

const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const PLATFORMS = { darwin: "darwin", linux: "linux", win32: "windows" };
const ARCHITECTURES = { x64: "amd64", arm64: "arm64" };

function fail(message) {
  process.stderr.write(`usejunction: ${message}\n`);
  process.exit(1);
}

function releaseVersion() {
  const version = (process.env.USEJUNCTION_VERSION || require("../package.json").version).replace(/^v/, "");
  if (!/^\d+\.\d+\.\d+$/.test(version) || version === "0.0.0") {
    fail("this copy has no release version; run the published package with `npx usejunction`, or set USEJUNCTION_VERSION.");
  }
  return version;
}

function assetName() {
  const platform = PLATFORMS[process.platform];
  const architecture = ARCHITECTURES[process.arch];
  if (!platform || !architecture) {
    fail(`no build for ${process.platform} ${process.arch}. Builds exist for macOS, Linux and Windows on x64 and arm64.`);
  }
  return `usejunction-${platform}-${architecture}${platform === "windows" ? ".exe" : ""}`;
}

function cacheRoot() {
  if (process.env.USEJUNCTION_NPX_CACHE) return process.env.USEJUNCTION_NPX_CACHE;
  if (process.platform === "win32" && process.env.LOCALAPPDATA) return path.join(process.env.LOCALAPPDATA, "usejunction", "npx");
  return path.join(process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache"), "usejunction", "npx");
}

// Downloads go through usejunction.dev, which sends them on to GitHub Releases
// and counts them by country (no IP or ID is kept). If it cannot be reached,
// GitHub is tried directly. Every file is still checked against its checksum.
// USEJUNCTION_RELEASE_BASE replaces both: one base, or several comma-separated.
function releaseBases(version) {
  const override = (process.env.USEJUNCTION_RELEASE_BASE || "").split(",").map((base) => base.trim()).filter(Boolean);
  const bases = override.length
    ? override
    : [
        `https://usejunction.dev/releases/download/v${version}`,
        `https://github.com/use-junction/usejunction/releases/download/agent-v${version}`,
      ];
  return bases.map((base) => base.replace(/\/+$/, ""));
}

// Fetches one file; returns its bytes, or an error message instead of exiting.
async function download(url, version) {
  let response;
  try {
    response = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": `usejunction-npm/${version}` },
    });
  } catch (error) {
    return { error: `could not reach ${url} (${error.cause?.code || error.message}). Check your connection and try again.` };
  }
  if (!response.ok) {
    return { error: `${url} answered ${response.status}. Check that release ${version} exists.` };
  }
  try {
    return { data: Buffer.from(await response.arrayBuffer()) };
  } catch (error) {
    return { error: `the download from ${url} was cut off (${error.cause?.code || error.message}). Try again.` };
  }
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

// The checksums published with this package, for the version it was published
// for. A different USEJUNCTION_VERSION has none, and fetches the release's.
function bundledChecksums(version) {
  if (version !== require("../package.json").version) return null;
  try {
    return fs.readFileSync(path.join(__dirname, "..", "checksums.txt"), "utf8");
  } catch {
    return null;
  }
}

function expectedChecksum(checksums, name) {
  for (const line of checksums.split(/\r?\n/)) {
    const [sum, file] = line.trim().split(/\s+/);
    if (file === name && /^[0-9a-f]{64}$/.test(sum)) return sum;
  }
  return "";
}

async function ensureBinary() {
  const version = releaseVersion();
  const name = assetName();
  const directory = path.join(cacheRoot(), version);
  const target = path.join(directory, name);

  const bundled = bundledChecksums(version);
  const pinned = bundled === null ? "" : expectedChecksum(bundled, name);
  if (bundled !== null && !pinned) fail(`this package lists no checksum for ${name}.`);

  if (fs.existsSync(target)) {
    if (!pinned || sha256(fs.readFileSync(target)) === pinned) return target;
    // A cached copy that changed since it was checked is replaced, never run.
    process.stderr.write(`The cached copy of usejunction ${version} has changed; downloading it again.\n`);
    fs.rmSync(target, { force: true });
  }

  process.stderr.write(`Downloading usejunction ${version}…\n`);
  let binary;
  let problem = "";
  for (const base of releaseBases(version)) {
    let expected = pinned;
    let file;
    if (expected) {
      file = await download(`${base}/${name}`, version);
    } else {
      const [checksums, fetched] = await Promise.all([download(`${base}/checksums.txt`, version), download(`${base}/${name}`, version)]);
      file = checksums.error ? checksums : fetched;
      if (!file.error) {
        expected = expectedChecksum(checksums.data.toString("utf8"), name);
        if (!expected) fail(`release ${version} lists no checksum for ${name}.`);
      }
    }
    if (file.error) {
      problem = file.error;
      continue;
    }
    if (sha256(file.data) !== expected) {
      problem = `the download of ${name} does not match its checksum, so it was not run. Try again.`;
      continue;
    }
    binary = file.data;
    break;
  }
  if (!binary) fail(problem);

  // Written under another name first, so a half-finished download is never run.
  fs.mkdirSync(directory, { recursive: true });
  const partial = `${target}.${process.pid}.partial`;
  fs.writeFileSync(partial, binary, { mode: 0o755 });
  fs.renameSync(partial, target);
  return target;
}

async function main() {
  const binary = await ensureBinary();
  const result = spawnSync(binary, process.argv.slice(2), {
    stdio: "inherit",
    // Lets the agent name a sign-in command that works without it on PATH.
    env: { ...process.env, USEJUNCTION_RUNNER: "npx" },
  });
  if (result.error) fail(`could not start ${binary}: ${result.error.message}`);
  if (result.signal) process.kill(process.pid, result.signal);
  process.exit(result.status ?? 1);
}

main();
