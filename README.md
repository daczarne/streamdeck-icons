# Stream Deck icons

Icon packs for Elgato Stream Deck, and the glyphs, palette and SVG helpers they share with Stream Deck plugins. Every icon is drawn by code, so packs and plugins stay in one style, and a style change reaches all of them from one place.

Not an official Elgato or Logitech product.

- [Packs](#packs)
- [Installing](#installing)
- [Using the glyphs in a plugin](#using-the-glyphs-in-a-plugin)
- [Working on the packs](#working-on-the-packs)
- [Packaging](#packaging)
- [Text on icons](#text-on-icons)
- [Layout](#layout)
- [Credits](#credits)

## Packs

| Pack                              | Icons                                                                                                                                                                                                                                                          |
|-----------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `com.daczarne.litra.sdIconPack`   | Logitech Litra lights: brightness, temperature (cool, warm, hot), a step up and down of each (plain or on a badge), scenes that set both (each high or low) and power, used by the Litra plugin's keys, and labels for the lamps (left, right, center and all) |
| `com.daczarne.devices.sdIconPack` | Devices around the Deck: monitor input switching (a label, a laptop, and a tower and a Mac Studio per monitor, brightness and desk mode), locks, and speakers and headphones                                                                                   |
| `com.daczarne.mx3s.sdIconPack`    | Logitech MX Master 3S: the mouse, outlined and filled, plain and with each of its Easy-Switch hosts' numbers (in its palm or on a badge), on every tile                                                                                                        |

The Litra pack's glyphs come white on transparent, and on a tile that fills the key, in each of the tile schemes in `scripts/pack-builder.mjs`, such as charcoal or honey. The devices pack puts each monitor key on its monitor's color, as the keys on the Deck are, and the keys that go with them, such as the speakers and headphones, on each of those colors too. The MX Master 3S pack comes on every tile of the palette. Every pack lists its icons by tile, so each color's keys sit together in the Icon Library. The tiles' colors and the glyphs' inks come from one palette, in `src/palette.mjs`. Glyphs are sized to leave room around them on a key, the same size in every set. Labels are text written as paths, from a vendored font, so they look the same on any machine.

## Installing

1. Download the file of each pack you want, such as `com.daczarne.litra.streamDeckIconPack`, from [the latest release][latest-release].
2. Open it: Stream Deck asks to confirm, installs the pack, and its icons appear in the Icon Library.

A newer release installs the same way, over the pack installed. To remove a pack, uninstall it from the Icon Library, with the trash can next to its name. Stream Deck won't install an older release over a newer one, so going back to one takes uninstalling the pack first, then opening the older file. A key keeps a copy of the icon it was given, so updating or removing a pack doesn't change the keys that already use its icons.

## Using the glyphs in a plugin

A plugin installs this package from GitHub, pinned to a commit, as a development dependency:

```shell
npm install --save-dev github:daczarne/streamdeck-icons#<commit-sha>
```

The package pins the Node and npm it's built with in `devEngines`, which npm checks only in this repository, so a plugin builds with its own.

It then draws its own images from the exports, in whatever sizes and formats Stream Deck needs from it:

```js
import { brightnessGlyph, svgDoc } from "@daczarne/streamdeck-icons";

const svg = svgDoc(144, brightnessGlyph(144));
```

Each glyph takes the size of its square canvas, and options such as `color`, and returns SVG markup. The package ships `src/`, as plain ES modules with nothing to build, and the type declarations generated from its doc comments, in `types/`, so it installs without running scripts and a plugin can type-check its calls. A plugin takes a new style by updating the commit it depends on and regenerating its images.

## Working on the packs

Use the Node version in `.node-version`, with the npm that ships with it (`devEngines` in `package.json` pins both), and install from the lockfile without install scripts:

```shell
npm ci --ignore-scripts
npm run icons             # regenerate the figures in src/figures.mjs, then every pack from its definition in scripts/packs/
npm run types             # regenerate the type declarations in types/ from src/'s doc comments
npm run check:icons       # every pack: manifest complete, every icon listed, sized and present
npm run lint              # Biome: lint rules, formatting and import order, without changing anything
npm run format            # Biome: apply the formatting and the import order
npm run typecheck         # check the JavaScript's types, as its doc comments declare them
npm run check:docs        # a doc comment on every function, class, method and constructor, which types its parameters and result
npm run pack              # check:icons, then write each pack's release/<id>.streamDeckIconPack
npm run link              # link every pack into Stream Deck's IconPacks folder (macOS)
npm run unlink            # remove the links
```

Stream Deck only finds a new pack when it starts, so quit and reopen it after the first link. After that, a change shows the next time the Icon Library is opened. In VS Code, the `Build packs` task regenerates the packs and the type declarations, and checks the packs.

[`docs/icon_packs.md`][icon-packs] describes the format and how Stream Deck loads a pack, [`docs/adding_a_pack.md`][adding-a-pack] how to add one, and [`docs/manual_testing/packs.md`][packs-test] the checks to run on the Deck.

## Packaging

A release attaches the files this writes:

```shell
npm run pack
```

It runs `check:icons`, then writes `release/<id>.streamDeckIconPack` for each pack: a zip that holds the pack's folder, which Stream Deck installs when the file is opened. `scripts/pack-packs.mjs` writes the zip itself, on Node's `zlib`, so packing needs no dependency, and dates every entry alike, so the same pack always makes the same file, with the same SHA-256. Stream Deck installs the pack under the name of its folder, the same name a linked pack has: run `npm run unlink` before installing a release on a computer where the packs are linked, and `npm run link` refuses to replace a pack that's installed. The Icon Library offers to uninstall a linked pack too: remove it with `npm run unlink` instead, since uninstalling could delete the folder the link points to, in the repository.

How a release is made, from the version to publishing it, is in [`docs/releases.md`][releases-doc].

## Text on icons

Text goes on icons as paths, never as SVG text: Stream Deck would draw `<text>` with whatever fonts the machine has, and a label would change font from one machine to the next. `textGlyph` in `scripts/text.mjs` lays each line out from the vendored font and writes its letters as shapes, so a label looks the same everywhere, like a glyph.

A plugin that sets a number while it runs, such as a battery's percentage, can't lay it out from the font. `scripts/generate-figures.mjs` writes the outlines of the figures, the percent sign and the hyphen into `src/figures.mjs`, and `percentageGlyph` sets a number from them, in the same font as the labels.

A label is a list of lines, split by hand, such as `["BOTTOM", "RIGHT"]`. Every label gets the same size, the one the monitor keys were designed with: capitals 15% of the icon tall, and lines about 29% apart, with the block centered. Labels stay alike that way, so a long word goes on a line of its own rather than in smaller letters. The one exception is a number on a badge, such as the mouse's host number, which is scaled down to fit it. A number in the mouse's palm, without a badge, is a label like any other. A label whose letters would come within 5% of an icon's edge stops `npm run icons` with an error naming the line, rather than run off the key: "BOTTOM" is about as wide as a line can be, and three lines as many as fit.

To update or replace the font:

1. Download the new file from a pinned commit of the Noto project's distribution, [`notofonts/notofonts.github.io`][noto-dist], rather than from `main`, so the address always serves the same file. Its license comes from the font's source repository, at a pinned commit too.
2. Update the hash and the source comment of `FONT` in `scripts/check-packs.mjs`, and the license in `LICENSE-OFL.txt` if it changed.
3. Run `npm run icons` and review the labels and the figures: a new font, even a new version of the same one, can move every letter. Check them on the Deck with [`docs/manual_testing/packs.md`][packs-test].

## Layout

- `src/` is what plugins import: the glyphs (`glyphs.mjs`), the palette (`palette.mjs`) and `svgDoc` (`svg.mjs`), and the figures numbers are set from (`figures.mjs`), generated from the font.
- `scripts/packs/` holds one definition per pack: its icons, their names and tags, in the order the Icon Library shows them. `scripts/pack-builder.mjs` writes a definition out as the pack's icons and `icons.json`, with helpers for common patterns, such as each glyph plain and on every tile.
- Each `*.sdIconPack/` folder at the root is a pack, as Stream Deck loads it. Its `manifest.json` is written by hand, and everything else in it is generated, its `LICENSE.txt` included: the repository's MIT license, and, for a pack whose icons draw text, a credit to the font.
- `fonts/` holds the font labels and figures are drawn from, Noto Sans Bold. Its license is at the root, in `LICENSE-OFL.txt`, which the package ships with `src/`, since the figures there are outlines from the font. `scripts/text.mjs` lays a label out from it with [opentype.js][opentype], and writes each letter as a path. `npm run check:icons` checks the font against its pinned hash.

## Credits

The first glyphs (the power symbol and the action-list icons) come from Seth Sheppard's original Litra plugin, and the rest were drawn here. The package is MIT licensed: see [`LICENSE`][license]. The labels and the figures are set in [Noto Sans][noto], by the Noto Project Authors, under the SIL Open Font License: see [`LICENSE-OFL.txt`][ofl]. The figures' outlines in `src/figures.mjs` are the font's, so they're under that license too, and the package's license is `MIT AND OFL-1.1`. Each pack carries the MIT license in its `LICENSE.txt`, with a credit to the font when its icons draw text.

[adding-a-pack]: docs/adding_a_pack.md
[icon-packs]: docs/icon_packs.md
[latest-release]: https://github.com/daczarne/streamdeck-icons/releases/latest
[license]: LICENSE
[noto]: https://notofonts.github.io
[noto-dist]: https://github.com/notofonts/notofonts.github.io
[ofl]: LICENSE-OFL.txt
[opentype]: https://github.com/opentypejs/opentype.js
[packs-test]: docs/manual_testing/packs.md
[releases-doc]: docs/releases.md
