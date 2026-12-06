#!/usr/bin/env node
/**
 * Guards every icon pack (each `*.sdIconPack` folder at the root) against what Stream Deck's Icon Library would load
 * wrong or not at all:
 * - manifest.json has the members Elgato requires, and a license, its icon and its license exist, and its version is
 *   the repository's
 * - every icons.json entry has a path, a name and tags, and its file exists, at 144 × 144 px if it's an SVG
 * - every file in icons/ is listed in icons.json
 * - no file name is longer than Elgato's limit
 * It also checks the vendored font that text is drawn from against its pinned hash, and that its license is there.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// Noto Sans Bold, the static TTF from the Noto project's distribution, notofonts/notofonts.github.io at
// 4690144b8523e3adfbd34f1a148576f32b95d848, fonts/NotoSans/unhinted/ttf/NotoSans-Bold.ttf. Its license, OFL.txt, comes
// from the font's source, notofonts/latin-greek-cyrillic at 71cf6f3ca9c185d809dd800ce9a9e58e1c16f1b1. It's kept at the
// root as LICENSE-OFL.txt, which the package ships, since the figures in src/figures.mjs are outlines from the font,
// and which plugins that bundle them find there with the package's other license.
const FONT = {
  file: "fonts/NotoSans-Bold.ttf",
  sha256: "87cb2d84472a7d66da659ee47b6cdb9552326e8c128245231f191b6ac72529d9",
  license: "LICENSE-OFL.txt",
};

// Every pack is released together, at the repository's version, which each manifest repeats.
const VERSION = JSON.parse(readFileSync("package.json", "utf8")).version;

// From Elgato's API glossary for icon packs and its icon guidelines. `License` is optional there, and required here:
// every pack ships its license, which the build writes.
const REQUIRED_MANIFEST_MEMBERS = ["Name", "Author", "Version", "Icon", "License"];
const ICON_SIZE = 144;
const MAX_FILE_NAME_LENGTH = 80;

const SVG_SIZE = /<svg\b[^>]*\bwidth="([^"]*)"[^>]*\bheight="([^"]*)"/;

/** @type {string[]} */
const errors = [];

/**
 * Checks one pack's manifest, its `icons.json` and the files it lists, and records what's wrong in `errors`.
 *
 * @param {string} pack the pack's folder
 * @returns {void}
 */
function checkPack(pack) {
  const packDir = path.resolve(pack);
  const iconsDir = path.join(packDir, "icons");

  /** @type {(name: string) => unknown} */
  const readJson = (name) => {
    try {
      return JSON.parse(readFileSync(path.join(packDir, name), "utf8"));
    } catch (error) {
      errors.push(`${pack}/${name}: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    }
  };

  const manifest = /** @type {Record<string, unknown> | undefined} */ (readJson("manifest.json"));
  if (manifest !== undefined) {
    for (const member of REQUIRED_MANIFEST_MEMBERS) {
      const value = manifest[member];
      if (typeof value !== "string" || value.trim() === "") {
        errors.push(`${pack}/manifest.json: ${member} is required`);
      }
    }
    for (const member of ["Icon", "License"]) {
      const file = manifest[member];
      if (typeof file === "string" && !existsSync(path.join(packDir, file))) {
        errors.push(`${pack}/manifest.json: ${member} ${file} does not exist`);
      }
    }
    if (manifest.Version !== VERSION) {
      errors.push(`${pack}/manifest.json: Version ${manifest.Version} is not package.json's ${VERSION}`);
    }
  }

  const icons = readJson("icons.json");
  if (icons !== undefined && !Array.isArray(icons)) {
    errors.push(`${pack}/icons.json: not an array`);
  } else if (Array.isArray(icons)) {
    /** @type {Array<Record<string, unknown>>} */ (icons).forEach((icon, i) => {
      const where = `${pack}/icons.json[${i}]`;
      if (typeof icon.path !== "string" || icon.path === "") {
        errors.push(`${where}: path is required`);
        return;
      }
      if (typeof icon.name !== "string" || icon.name.trim() === "") {
        errors.push(`${where} (${icon.path}): name is required`);
      }
      if (!Array.isArray(icon.tags) || icon.tags.length === 0 || icon.tags.some((tag) => typeof tag !== "string")) {
        errors.push(`${where} (${icon.path}): tags must be a non-empty list of strings`);
      }
      const file = path.join(iconsDir, icon.path);
      if (!existsSync(file)) {
        errors.push(`${where}: icons/${icon.path} does not exist`);
        return;
      }
      if (icon.path.endsWith(".svg")) {
        const [, width, height] = readFileSync(file, "utf8").match(SVG_SIZE) ?? [];
        if (width !== String(ICON_SIZE) || height !== String(ICON_SIZE)) {
          errors.push(`${pack}/icons/${icon.path}: ${width} × ${height} px, not ${ICON_SIZE} × ${ICON_SIZE} px`);
        }
      }
    });

    const listed = new Set(icons.map((icon) => icon.path));
    // Hidden files, such as the .DS_Store Finder leaves, are neither shipped nor listed.
    const files = existsSync(iconsDir) ? readdirSync(iconsDir).filter((name) => !name.startsWith(".")) : [];
    for (const name of files) {
      if (!listed.has(name)) {
        errors.push(`${pack}/icons/${name}: not listed in icons.json`);
      }
      if (name.length > MAX_FILE_NAME_LENGTH) {
        errors.push(`${pack}/icons/${name}: file name longer than ${MAX_FILE_NAME_LENGTH} characters`);
      }
    }
  }
}

if (!existsSync(FONT.license)) {
  errors.push(`${FONT.license}: missing, and the font's license has to ship with it`);
}
const fontHash = existsSync(FONT.file) ? createHash("sha256").update(readFileSync(FONT.file)).digest("hex") : "missing";
if (fontHash !== FONT.sha256) {
  errors.push(`${FONT.file}: sha256 ${fontHash} does not match pinned ${FONT.sha256}`);
}

const packs = readdirSync(".").filter((name) => name.endsWith(".sdIconPack"));
if (packs.length === 0) {
  errors.push("no *.sdIconPack folder found");
}
packs.forEach(checkPack);

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(
  `check-packs: OK (${packs.join(", ")}: manifest complete, at ${VERSION}, every icon listed, sized and present; font pinned)`,
);
