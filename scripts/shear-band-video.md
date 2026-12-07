# Interactive shear-band video example

The Interactive Figures feature page pairs the supplied `Image_original.png`
with `parameter2_figure.mp4`. This is a separate demonstration from the featured
paper and its narrated Public-edition video.

## Reproduce

Run `python scripts/build_shear_band_video.py --review` from the project root.
The first run reads the supplied Downloads files, or paths passed through
`--source-video` and `--source-image`. Project-owned source copies in
`public/media/shear-bands/` also allow subsequent offline rebuilding.

The script retains byte-identical source copies, remuxes H.264 video with
fast-start MP4 without re-encoding, extracts the ten-second poster, verifies
every decoded RGB frame against the source, and writes a hash/timing manifest.
`--review` additionally exports all 343 frames with the callout and contact sheets
to `.artifacts/shear-band-video/review/`. The exported MP4 and poster have no
burned-in annotations. Production annotations are separate SVG paths.

## Annotation provenance and correction

The same toggle now also controls ten black dashed diagonal guides, matching
the format and normalized placement traced from the original reference's gauge.
`dottedGuides` in the JSON retains the reference lines and time-indexed video
gauge bounds; `shearBandGuidesAt` interpolates those bounds without sampling
runtime pixels. The review exporter draws the same pattern. These are
illustrative guides transferred between different spatial patterns, not measured
physical band boundaries or proven correspondences between the two sources.
The page states this limitation. Guides, arrow and label are all absent when
Show shear bands is off, and outside the reviewed 4–22 second interval. The
underlying footage remains byte-identical and toggling never changes playback.

`src/content/shear-band-callout.json` holds source-pixel coordinates and timing.
The old two guide lines and upper-right label are removed. The replacement uses
the reference's lower-left white rectangular label, thin black border, serif
type and outlined white arrow pointing upward-right. Original reference-panel,
label and arrow coordinates are recorded separately from the video's coordinates.
The tip follows a representative lower-gauge localized feature near y=741.
Positions were reviewed at 4, 5, 7, 10, 12, 15, 18, 20, 21 and 22 seconds.

The reference's shear-band arrow informs feature identification. Its spatial
pattern differs from the video; these are not registered pixels from the five
reference panels. Neither the page nor tracking asserts that the original stills
were extracted from the supplied video. No material identity or quantitative
band width is inferred. The arrow is an illustrative callout, not a measured
boundary, a segmentation, or a quantitative strain analysis. The same physical
band cannot be established across the two supplied sources.

The callout is intentionally absent before four seconds, while localization is
indistinct, and after twenty-two seconds, before final rupture disrupts continuity.
Additional features are left unmarked. Update the JSON to correct the tip, then
rerun `--review` and compare all affected frames. Do not extend the callout into
uncertain frames simply to keep an annotation visible throughout playback.

`src/lib/shear-band-tracking.ts` interpolates the same reviewed coordinates for
the browser. `requestVideoFrameCallback` synchronizes the SVG to decoded frames;
media time/seek events provide a fallback. SVG and video share the exact aspect
ratio and coordinate system. Toggling annotations never touches video state or
the media source. Reduced motion initially shows the unannotated poster with its
independent toggleable SVG; playing is an explicit opt-in in that mode. Desktop
frames match the original figure's natural height through the existing shared
ResizeObserver hook. Video is contained proportionally with controls outside the
matched frame; stacked mobile examples keep a readable natural portrait height.
