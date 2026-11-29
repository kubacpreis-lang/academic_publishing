# Public summary video

Rebuild with `python scripts/build_public_summary_video.py` on Windows. Dependencies
are in `requirements.txt`; narration uses the installed Microsoft Zira Desktop
voice through `build_public_summary_narration.ps1`. No music is used.

The six segments last 5, 10, 8, 15, 14, and 8 seconds. Each narration segment is
padded independently to keep speech aligned with its scene. Output is 1080×1920,
30 fps, H.264/yuv420p with AAC audio, with no subtitle stream or WebVTT track.
Only headings and short scientific labels are drawn into frames. The separate
page transcript and reduced-motion poster alternative remain available.

## Scientific provenance and limitation

The route uses the source article in `src/content/article-source.json` and the
existing Figure 3 data in `src/content/figure3-data.json`:

- Transition 1: 20 wt.% GRCop42, 40 wt.% Cu, 40 wt.% Ni.
- Transition 2: 60 wt.% GRCop42, 40 wt.% Cu.
- The Inconel 718 leg is quaternary. Its dotted ternary projection terminates at
  60 wt.% GRCop42 / 40 wt.% Ni, as explicitly approximated in original Figure 3.
  The lower diagram then shows exact T1 → T2 → GRCop42 compositions.

Red regions use groups B and C from the existing CALPHAD grid without altering
their boundaries. The exact straight T1–T2 segment intersects some group C cells
(for example 40/40/20 GRCop42/Cu/Ni). Consequently, this video cannot honestly
depict a path that geometrically avoids every red model region. It states the
design aim and the experimental validation separately; it does not bend the
route, recolor its surroundings, or erase model predictions to suggest otherwise.
The dashed first leg is a projection, not a calculated quaternary trajectory.

## Results comparison and feature verification

The results scene now uses the supplied original micrographs, copied unchanged
into `public/media/video-sources/` so rebuilding does not require the G: drive:

- `islands_figure.png` (488×628) matches Figure 8(a), the direct bimetallic joint.
  The large light-yellow Cu-deprived island matches the Island arrow in the
  original Figure 8(b). The source-coordinate outline is (229,334)–(450,471).
- `no_islands_figure.png` (297×800) matches Figure 9(a), the graded joint.
  The three irregular Transition 1 LOF pores are centered at (197,493), (163,542),
  and (198,589), with radii 23, 18, and 20 source pixels.

The source article's bimetallic-joint discussion connects the liquid miscibility
gap to liquid separation and Cu-deprived islands containing brittle intermetallic
phases, compromising load-bearing capability. Its graded-joint discussion reports
no islands or peninsulas in the examined microstructure, while irregular ~100 µm
LOF pores remain in Transition 1. The movie does not claim that every dark spot
is a pore or that an optical image alone establishes the island's phase identity.

Segment 04 occupies 38–52 seconds. The direct-joint context, zoom, and outline
occupy its first six seconds; the graded comparison occupies its final eight.
The two spoken passages are independently checked for duration and padded to
those exact intervals. The other scenes retain their visuals and timing.

All occurrences of GRCop42 in narration use SSML: individual G/R letters,
IPA /kɑp/ (Cop, as in copper), then separate four and two. Display text is unchanged.
The installed Zira engine accepts this markup. An offline Windows dictation check
of the exported 5–14.5-second audio recognized the alloy as "GR cop for two"
("for" is the homophone of four), consistent with the intended pronunciation.
Export checks verify audible AAC and timing; pronunciation is explicitly controlled
rather than left to acronym guessing. Speech is never silently truncated when rebuilding.

### Earlier composite-image provenance

The article's Figure 9 is stored as `public/figures/figure-8.png` due to the
existing source-image numbering. Figure 9(a) and its discussion identify large,
irregular lack-of-fusion pores (~100 µm) in Transition 1. Three targets in the
1020×1536 source are centered at (385,969), (325,1058), and (389,1154), with
source radii 34, 29, and 28 pixels. These are the large irregular black features
beside/below the original Porosity arrows, not the small uncertain round spots.
The movie begins with the full panel before zooming and applying thin callouts.
No generative image replacement or enhancement is applied to the micrograph.
