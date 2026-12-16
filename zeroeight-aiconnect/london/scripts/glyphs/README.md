# Map label glyphs

MapLibre draws label text from glyph ranges: one protobuf file per block of
256 Unicode code points, each glyph a signed distance field. We build them
ourselves from Noto Sans (SIL Open Font License 1.1) and serve them from our
own server (TZ §11, §12 and decision 12). The one character Noto Sans lacks
that the map needs, ≈ (U+2248), is merged in from Noto Sans Math (L-2 spec
§3.12).

```sh
npm run glyphs:build                             # cache in scripts/geo/.cache
GEO_CACHE=/somewhere/else npm run glyphs:build   # the geo build's cache, outside the project
```

The two releases take about 116 MB of cache (the Noto Sans zip 112 MB, Noto
Sans Math 2.4 MB). Every file is rewritten under a temporary name and
renamed, so all 770 files get a new modification time even when their bytes
did not change: compare checksums, not dates, to see what a run changed.

- **Sources**, both official releases of the Noto project, checked by MD5;
  only the unhinted TTFs and `OFL.txt` are extracted:
  - [`NotoSans-v2.015`](https://github.com/notofonts/latin-greek-cyrillic/releases/tag/NotoSans-v2.015)
    (20 Nov 2024), MD5 `dafd9ac74b93e8e833cbbe34c04e14bf`: Regular, Medium
    and SemiBold;
  - [`NotoSansMath-v3.000`](https://github.com/notofonts/math/releases/tag/NotoSansMath-v3.000)
    (5 Jun 2024), MD5 `faf9fc88f507f0801222bd9ebe79d765`: Regular only, used
    for ≈ alone.
- **Tool**: [`@kartore/glyphore`](https://www.npmjs.com/package/@kartore/glyphore)
  0.2.0, Rust compiled to WebAssembly (no native build); `pbf` 5.1.2 for the
  merge.
- **Output**: `public/fonts/<fontstack>/<start>-<end>.pbf`, all 256 ranges
  of the Basic Multilingual Plane (0–65535) for each stack. Ranges the font
  does not cover are valid empty files, so MapLibre never gets a 404.
  Noto Sans covers Latin, Latin-1, Latin Extended, Greek, Cyrillic,
  Vietnamese and punctuation: 2 965 glyphs in 28 ranges, plus the merged ≈.
  About 1.3 MB of glyph data per stack (2.2 MB on disk with the empty ranges).
  Each file is written under a temporary `.part` name and renamed into place,
  so a running dev server never serves half a file.
- **Licences**: `public/fonts/OFL.txt` (Noto Sans) and
  `public/fonts/OFL-NotoSansMath.txt` (Noto Sans Math), copied from the
  releases. Both © The Noto Project Authors, SIL OFL 1.1.

## The ≈ merge

The ring labels read `≈ 6 min` (L-2 spec §2.9). Noto Sans v2.015 has no
U+2248, so its range `8704-8959` held only − (U+2212). Before it writes
anything, `build.mjs`:

1. renders range `8704-8959` from Noto Sans Math Regular, and stops if ≈ is
   not in it (glyphore renders exactly the code points the font's cmap maps
   to a glyph);
2. renders every range of the three stacks in memory and adds that glyph to
   each stack's `8704-8959` with `merge-glyph.mjs`, which keeps the stack's
   name, range and own glyphs, sorted by id. It first checks that both inputs
   re-encode to exactly their own bytes, so no field can be lost if
   glyphore's output ever changes;
3. checks that U+2212 and U+2248 are in each merged range.

Only then are the 768 range files written. A step that fails stops the
build with nothing written, so the files already in `public/fonts` keep ≈.

Every other range file stays byte-identical, and two runs write identical
files. In the browser MapLibre draws `≈ 6 min` from these files in all three
stacks; with the L-1 files it drew nothing at all, not even a box (checked
on 20 Nov 2026). Two known limits, both visual:

- Medium and SemiBold get the Regular shape of ≈ (Noto Sans Math has one
  weight). The rings use Regular.
- Noto Sans Math centres ≈ on its maths axis, which is lower than the
  height of Noto Sans's own `=`, `~` and `−`: 2 px lower at glyphore's 24 px
  em, so about 0.9 px at the rings' 11 px. Next to `6 min` it sits at the
  middle of the lowercase letters. If it should line up with Noto Sans's
  operators instead, raise the merged glyph's `top` by 2 in all three stacks.

## Fontstacks

Use exactly one name per layer in `text-font`:

| `text-font` | Weight | Where the TZ uses this weight |
| --- | --- | --- |
| `["Noto Sans Regular"]` | 400 | labels with no weight given (e.g. street names, TZ §6 layer 5), park, water and station names, the ring labels |
| `["Noto Sans Medium"]` | 500 | borough labels 11/500, landmark labels 12/500, place numbers 11/500 |
| `["Noto Sans SemiBold"]` | 600 | the selected landmark's label 14/600 |

Style setting: `glyphs: '<base>fonts/{fontstack}/{range}.pbf'`, with `<base>`
the app's base path (e.g. `/admin/london/`). The folder names contain
spaces; MapLibre requests them URL-encoded (`Noto%20Sans%20Regular/0-255.pbf`),
which Vite and nginx serve as is. MapLibre draws Chinese, Japanese and Korean
characters with a local system font by default (`localIdeographFontFamily`),
so those ranges are never requested.
