#!/usr/bin/env node
/**
 * Generates every icon pack from its definition in `scripts/packs/`: its icons as SVGs, which Stream Deck scales, its
 * `icons.json`, its own icon and its `LICENSE.txt`. A pack's `manifest.json` is written by hand.
 */
import { writePack } from "./pack-builder.mjs";
import devices from "./packs/devices.mjs";
import litra from "./packs/litra.mjs";
import mx3s from "./packs/mx3s.mjs";

const PACKS = [litra, devices, mx3s];

for (const pack of PACKS) {
  writePack(pack);
}
console.log("Packs generated.");
