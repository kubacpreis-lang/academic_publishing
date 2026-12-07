# Public summary video

## Public-focused visual storyboard (version 2)

`public_video_story.py` now renders all six scenes while preserving the six
recordings, their gain, their order, and their existing timings. The opening asks
"Can these rocket metals be joined?" and shows actual interface evidence. A
clearly illustrative liquid-separation animation leads into the direct-joint
micrograph. An animated potential rocket-nozzle concept explains heat removal
and structural roles without claiming a tested component design.

The approach introduces Ni/Cu helpers, briefly shows the source CALPHAD maps,
then progressively traces the four-stage composition route and conceptual
material layers. Numeric compositions remain the verified ones documented below.
The results retain both original joints side by side, with explicit zoom and
focus changes synchronized to the author's speech. The final scene zooms to the
three verified pores, then shows the original SEM/Nb/O evidence and next step.

All micrograph crops preserve aspect ratio. Original scale bars are retained;
the pore close-up relocates the graded image's calibrated bar (15 source pixels
per 100 micrometers), adjusted to the actual crop scale. Direct-image calibration
is 26 source pixels per 100 micrometers. No microstructure is generated or erased.
`study-summary-manifest.json` records storyboard provenance and calibration.
Review frames are exported every three seconds to
`.artifacts/public-video-story/scene-review/` during rebuilding.

Rebuild with `python scripts/build_public_summary_video.py` on Windows. Dependencies
are in `requirements.txt`. Narration uses the six project-owned author recordings
in `assets/study-voiceover/`, with reviewed copy and scene cues in `narration.json`.
The old speech-synthesis helper is not called and no synthetic voice or music is
mixed into the output.

The title is **Brief study video overview**. Its natural recording-based duration
is about 1 minute 51 seconds; exact section starts and lengths are in
`public/media/study-summary-manifest.json`. Only sub-frame trailing silence is
added to align each source recording with the 30 fps video grid. No speech is
trimmed, accelerated or overlapped. `prepare_study_voiceover.py` applies constant,
peak-limited gain toward -18 LUFS, preserving the voice and natural pace.
Output is 1080×1920,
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

The six recordings are Intro, The problem, Why it is relevant, Approach, Results,
and Recording. The last recording explains porosity, niobium oxides and future
parameter optimization, so its scene is **Remaining limitations**, rather than
the old generic future-testing list. Pronunciation is the author's recording;
spoken names and scientific analogies are not replaced or synthesized.

Scene cues follow local word timings saved in `assets/study-voiceover/word-timings.json`:
the designed path traces during the end of Approach; the results comparison
switches to the graded joint at 12.08 seconds within Results. Pore zoom/highlights
and original Figure 10(c) Nb/O evidence occur in the final recording when those
features are discussed. Crop provenance: Figure 10(c)'s original bottom row,
with SEM, Nb and O panels kept together as the oxide evidence.

The spoken oil/water analogy and "didn't mix" wording are retained. The paper's
claim concerns composition-dependent liquid separation and the examined
microstructure; the visuals do not assert that every liquid mixture is immiscible
or that absence of islands proves perfect chemical homogeneity.

### Earlier composite-image provenance

The article's Figure 9 is stored as `public/figures/figure-8.png` due to the
existing source-image numbering. Figure 9(a) and its discussion identify large,
irregular lack-of-fusion pores (~100 µm) in Transition 1. Three targets in the
1020×1536 source are centered at (385,969), (325,1058), and (389,1154), with
source radii 34, 29, and 28 pixels. These are the large irregular black features
beside/below the original Porosity arrows, not the small uncertain round spots.
The movie begins with the full panel before zooming and applying thin callouts.
No generative image replacement or enhancement is applied to the micrograph.
