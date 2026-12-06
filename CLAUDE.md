# CLAUDE.md

- [Project](#project)
- [Read before changing things](#read-before-changing-things)
- [Layout](#layout)
- [Commands](#commands)
- [Supply chain](#supply-chain)
- [Testing on the hardware](#testing-on-the-hardware)
- [Workflow](#workflow)
- [Style](#style)

## Project

Icon packs for Stream Deck, one per topic, and the glyphs, palette and SVG helpers they share with the Stream Deck plugins that draw from them. The packs so far are Litra's, for the Logitech Litra plugin in `daczarne/streamdeck-litra`, which draws its own images from this package's exports, the devices pack, for the devices around a Deck, starting with monitor input switching keys, and the MX Master 3S pack, for the mouse plugin in `daczarne/streamdeck-mx3s`, which draws its category and marketplace icons from the pack's mouse, with keys for the mouse's hosts. The repository is public.

The packs are made and checked on macOS, with a Stream Deck + XL running Stream Deck 7.6, where development runs them linked from the repo. Each release holds every pack, each as a file of its own that installs with a double-click, and is installed from its page and checked on macOS and on Windows once it's published.

The palette in `src/palette.mjs` comes from the icons first drawn for the monitor input switching keys, and new icons follow it.

## Read before changing things

- `docs/contributing.md`: how work is done here. Changes go through pull requests, come with their checks, and dependencies are pinned. It also explains why the exports are a contract with the plugins.
- `docs/style_guide.md`: the conventions the linters don't enforce (see [Style](#style)).
- `docs/icon_packs.md`: the icon pack format, and how Stream Deck loads and shows a pack, checked on the Deck. Add to it when a change finds out something new.
- `docs/adding_a_pack.md`: how to add a pack, from its manifest to its label and its first check on the Deck. Each pack gets its own label.
- `docs/releases.md`: how a release is made, from the branch that raises the version to the published release, and where the version is written.
- `docs/manual_testing/`: the checks that only the Deck can prove, for the packs (`packs.md`) and for a release's files (`releases.md`). Before asking for a look at the Deck, point to them.

## Layout

- `src/` is what plugins import, through `src/index.mjs`: the glyphs in `glyphs.mjs`, the palette in `palette.mjs`, and `svgDoc` in `svg.mjs`. `figures.mjs` holds the outlines `percentageGlyph` sets a number from, generated from the font. Each glyph takes the size of its canvas and options such as `color`, and returns SVG markup. The Litra plugin's glyphs fill their canvas, as its dial icons need, and a pack scales them down to its size with `span` and `packSpan`. The plugin draws its key images at the Litra pack's sizes, copied into its `scripts/generate-icons.mjs`, so a change to them is taken there too. Its lamp screens also draw the thermometer and the sun while it runs, in any color, so the plugin bundles `src/`: it stays plain JavaScript that imports only its own files. The MX Master 3S plugin draws its category icon at the size of the MX Master 3S pack's own icon, copied the same way. The battery, the bolt and the percentage are drawn for a key that shows a mouse's battery, and that a plugin redraws while it runs. The glyphs of the devices pack are drawn at the size they take on a tile, and go in as they are. A new option keeps the old behavior as its default, so plugins that update draw the same images.
- `scripts/packs/` holds one definition per pack: its icons, in the order the Icon Library shows them, with their names and tags. `scripts/pack-builder.mjs` writes a definition out as the pack's icons and `icons.json`, and offers helpers to build the list: `plainGlyphs` and `tiledGlyphs` for a glyph plain and on every tile scheme (the Litra pack), `tile` and `scaled` for a pack that places each icon itself (the devices and MX Master 3S packs). `scripts/generate-packs.mjs` lists the packs to build.
- `types/` holds the type declarations of `src/`, generated from its doc comments by `npm run types` (`tsconfig.types.json`) and committed, since plugins install this package from GitHub without running scripts. `package.json`'s `exports` points plugins to them.
- Each `*.sdIconPack/` folder at the root is a pack: `manifest.json`, written by hand, and `icons.json`, `icons/`, `icon.svg` and `LICENSE.txt`, generated and committed. The license repeats the repository's MIT license, and, when the pack's icons draw text, credits the font, which `textGlyph` tells the build.
- `scripts/check-packs.mjs` checks every pack, its version against `package.json`'s, and the font against its hash, and `scripts/link-packs.mjs` links them into Stream Deck. `scripts/pack-packs.mjs` packs each one into the file a release attaches, a zip of its folder, which it writes itself on Node's `zlib`, the same bytes every time.
- Biome lints and formats `src/` and `scripts/`, from `biome.json`, with the same version and settings as the Litra plugin. Its config has to stay at the repository root: from anywhere else, its type-aware rules, such as `noFloatingPromises`, report nothing, without a warning.
- The JavaScript declares its types in doc comments, which `tsconfig.json` checks with `checkJs` and the Litra plugin's stricter flags, written out rather than taken from a shared base. `scripts/opentype.d.ts` types the parts of `opentype.js` that `scripts/text.mjs` uses, since the package ships no declarations. The types a pack definition is made of, such as `Pack` and `GlyphEntry`, are in `scripts/pack-builder.mjs`, and the definitions check themselves against them with `@satisfies`. `scripts/check-docs.mjs` checks the doc comments the style guide asks for: that every function, class, method and constructor has one, and that it types the function's parameters and result (see the "Doc comments" section of `docs/style_guide.md`).
- Text goes on icons as paths, never as SVG `<text>`, which Stream Deck would draw with whatever fonts the machine has. `scripts/text.mjs` lays it out from `fonts/NotoSans-Bold.ttf` with `opentype.js`, at the cap height and line spacing measured on the monitor keys, the same for every label, except a number on a badge, which the pack scales down to fit it. Lines are split by hand, and a label that comes within 5% of an icon's edge stops the build: it needs shorter lines, not smaller letters. It lives in `scripts/`, not `src/`, so plugins that import the glyphs don't need the font or the library. A number a plugin sets while it runs, as `percentageGlyph` does, can't take either along, so `scripts/generate-figures.mjs` writes the outlines of the figures, the percent sign and the hyphen into `src/figures.mjs`, and `percentageGlyph` sets them side by side. The script stops when the font kerns any pair of them, since the layout only adds their widths.

## Commands

```shell
n auto                    # switch to the Node version in .node-version, and the npm that ships with it
npm ci --ignore-scripts   # install from the lockfile, without install scripts
npm run icons             # regenerate the figures in src/figures.mjs, then every pack
npm run types             # regenerate the type declarations in types/ from src/'s doc comments
npm run check:icons       # every pack: manifest complete, every icon listed, sized and present
npm run lint              # Biome: lint rules, formatting and import order, without changing anything
npm run format            # Biome: apply the formatting and the import order
npm run typecheck         # check the JavaScript's types, as its doc comments declare them
npm run check:docs        # a doc comment on every function, class, method and constructor, which types its parameters and result
npm run pack              # check:icons, then write each pack's release/<id>.streamDeckIconPack
npm run link              # link every pack into Stream Deck (macOS)
npm run unlink            # remove the links
```

To see a change before showing it, render the SVGs to a contact sheet in the scratchpad, at 144 px and at the Deck's 72 px, and look at it. Any SVG renderer works, such as `sharp`, which the Litra plugin installs.

## Supply chain

Supply-chain risk is a hard requirement here. The package's dependencies are development dependencies, which plugins that import the glyphs don't install: `opentype.js`, with no dependencies of its own, used only to build the packs and `src/figures.mjs`; Biome, a native binary per platform, with no dependencies and no install scripts; TypeScript, with no dependencies; and `@types/node`, which depends on `undici-types`. A new one is flagged and justified, with a narrower alternative offered. The font in `fonts/` is vendored from the Noto project's distribution, pinned to a commit there and to its hash in `scripts/check-packs.mjs`, and replaced only deliberately, like a dependency. Its license is at the root, in `LICENSE-OFL.txt`, which the package ships, since `src/figures.mjs` holds outlines from the font: a plugin that bundles them finds it there, next to `LICENSE`. Node and npm are pinned in `devEngines`, npm at the version that ships with that Node, so neither is installed on its own. npm packages and GitHub Actions are pinned to exact versions, and each upgrade is its own change: see the "Dependencies" section of `docs/contributing.md`.

## Testing on the hardware

- `npm run link` links every pack into `~/Library/Application Support/com.elgato.StreamDeck/IconPacks/`. Stream Deck only finds a new pack once it's quit and reopened. After that, a change shows the next time the Icon Library is opened. A linked pack is removed with `npm run unlink`, never with the Icon Library's trash can, which could delete the folder the link points to, in the repository.
- A key keeps a copy of the icon it was given, so redrawing an icon doesn't change the keys that already use it.
- Claude can't see the Deck. The user looks at the Icon Library and the keys, and can share screenshots, which are enough to judge an icon. Colors in a screenshot are exact, so they can be sampled.

## Workflow

`docs/contributing.md` describes branches, pull requests and checks. On top of it:

- Create branches with `git switch -c`.
- Commit messages explain the why and end with the `Co-Authored-By` trailer for Claude. Commit only when asked.
- `.github/workflows/main.yaml` runs Markdown lint, CSpell, Biome, the type check, the doc comments check, the packs' check, a regeneration of the packs and the declarations that must change nothing, and a packing of every pack whose files must be sound zips, on every pull request and on `main`. On `main`, once every check has passed, its last job drafts a release when the version is new (see `docs/releases.md`). Locally, `/lint` and the `Lint` VS Code task run the same checks.
- Write the pull request title and description with the `pr-description` skill.
- Check the dependencies with the `dependencies-check` skill, which proposes the upgrades and changes nothing. Each upgrade is then its own pull request.
- Draft issues with the `github-issues` skill, and post them only when asked.

## Style

`docs/style_guide.md`, `.editorconfig`, `biome.json`, the Markdown lint configuration and CSpell (with the dictionaries in `.cspell/`) are the authority on style.
