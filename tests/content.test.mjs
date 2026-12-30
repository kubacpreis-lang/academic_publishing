import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";

const read = (path) => fs.readFileSync(path, "utf8");

test("published discussions preserve replies within their original public reading context", () => {
  const items = JSON.parse(read("src/content/published-discussions.json"));
  const ids = new Map(items.map((item) => [item.id, item]));
  assert.equal(ids.size, items.length);
  for (const item of items) {
    assert.deepEqual(Object.keys(item).sort(), ["articleId", "author", "body", "contextId", "contextType", "createdAt", "demoVerified", "id", "parentId", "readingMode"].sort());
    assert.equal(item.articleId, "joining-inconel-718-grcop42");
    assert.ok(["public", "researcher"].includes(item.readingMode));
    assert.ok(item.author.length > 0 && item.body.length > 0);
    if (item.parentId !== null) {
      const parent = ids.get(item.parentId);
      assert.ok(parent, "Published reply must retain its parent");
      for (const key of ["articleId", "readingMode", "contextType", "contextId"]) assert.equal(parent[key], item[key]);
    }
  }
});

test("study overview uses all six author recordings at their natural duration", () => {
  const media = JSON.parse(read("public/media/study-summary-manifest.json"));
  assert.equal(media.title, "Brief study video overview");
  assert.equal(media.syntheticVoice, false);
  assert.deepEqual(media.sections.map((section) => section.originalFilename), ["Intro.m4a", "The problem.m4a", "Why it is relevant.m4a", "Approach.m4a", "Results.m4a", "Recording.m4a"]);
  assert.ok(media.duration > 110 && media.duration < 112);
  let end = 0;
  for (const section of media.sections) {
    assert.ok(Math.abs(section.start - end) < .00001);
    assert.ok(section.duration >= section.audioDuration);
    assert.ok(section.duration - section.audioDuration < 1 / media.fps + .00001);
    assert.ok(Math.abs(section.gainDb) <= 12);
    const source = fs.readFileSync(`assets/study-voiceover/${section.file}`);
    assert.equal(createHash("sha256").update(source).digest("hex"), section.sourceSha256);
    assert.ok(section.transcript.length > 20);
    for (const time of Object.values(section.cues)) assert.ok(time >= 0 && time < section.duration);
    end += section.duration;
  }
  assert.ok(Math.abs(end - media.duration) < .00001);
  assert.equal(media.video.audioCodec, "aac");
  assert.equal(media.video.subtitleTracks, 0);
});

test("author-recorded scene cues align route, joint comparison, pores and oxide evidence", () => {
  const { sections } = JSON.parse(read("public/media/study-summary-manifest.json"));
  const approach = sections.find((section) => section.id === "approach");
  const results = sections.find((section) => section.id === "results");
  const limitations = sections.find((section) => section.id === "limitations");
  assert.equal(approach.cues.pathStart, 24.44);
  assert.ok(approach.cues.transitionOne < approach.cues.transitionTwo);
  assert.ok(approach.cues.transitionTwo < approach.cues.pathComplete);
  assert.equal(results.cues.gradedJoint, 12.08);
  assert.ok(results.cues.islandZoom < results.cues.islandOutline);
  assert.ok(results.cues.islandOutline < results.cues.gradedJoint);
  assert.ok(limitations.cues.porosity < limitations.cues.oxideEvidence);
  assert.ok(limitations.cues.oxideEvidence < limitations.cues.parameterOptimization);
  assert.match(limitations.transcript, /niobium oxides/);
});

test("reference-style shear-band callout tracks its arrow without labeling unsupported times", async () => {
  const { shearBandCalloutAt } = await import("../src/lib/shear-band-tracking.ts");
  const tracking = JSON.parse(read("src/content/shear-band-callout.json"));
  for (const time of [-1, 0, 3.99, 22.01, 22.8667, NaN, Infinity]) assert.equal(shearBandCalloutAt(tracking, time), null);
  assert.deepEqual(shearBandCalloutAt(tracking, 4).tip, [176, 741]);
  assert.deepEqual(shearBandCalloutAt(tracking, 4.5).tip, [177, 741]);
  assert.deepEqual(shearBandCalloutAt(tracking, 22).tip, [189, 741]);
  assert.equal(tracking.label.text, "Shear bands");
  assert.deepEqual(tracking.referenceGeometry.arrowTip, [122, 305]);
  for (let time = 4; time <= 22; time += 1 / 15) {
    const callout = shearBandCalloutAt(tracking, time);
    assert.equal(callout.points.length, 7);
    assert.deepEqual(callout.points[3], callout.tip);
    for (const [x, y] of callout.points) {
      assert.ok(Number.isFinite(x) && x > 100 && x < 220);
      assert.ok(Number.isFinite(y) && y > 700 && y < 880);
    }
  }
});

test("reference dotted guides stay within the changing gauge and disappear in unsupported frames", async () => {
  const { shearBandGuidesAt } = await import("../src/lib/shear-band-tracking.ts");
  const tracking = JSON.parse(read("src/content/shear-band-callout.json"));
  for (const time of [0, 3.99, 22.01, NaN]) assert.deepEqual(shearBandGuidesAt(tracking, time), []);
  for (const time of [4, 8, 10, 17, 22]) {
    const lines = shearBandGuidesAt(tracking, time);
    assert.equal(lines.length, 10);
    for (const [[x0, y0], [x1, y1]] of lines) {
      assert.ok(x0 >= 105 && x1 <= 288);
      assert.ok(y0 >= 171 && y1 <= 935);
      assert.ok(x1 > x0 && y1 > y0);
    }
  }
  const first = shearBandGuidesAt(tracking, 4)[0][0];
  assert.equal(first[0], 108.8125);
  assert.ok(Math.abs(first[1] - 249.36521739130436) < .00001);
  assert.notDeepEqual(shearBandGuidesAt(tracking, 4), shearBandGuidesAt(tracking, 22));
});

test("shear-band media preserves supplied originals and the complete video timing", () => {
  const directory = "public/media/shear-bands";
  const media = JSON.parse(read(`${directory}/manifest.json`));
  const hash = (name) => createHash("sha256").update(fs.readFileSync(`${directory}/${name}`)).digest("hex");
  assert.equal(hash("original.png"), media.sourceImageSha256);
  assert.equal(hash("source.mp4"), media.sourceVideoSha256);
  assert.equal(hash("deformation.mp4"), media.exportSha256);
  assert.equal(media.unchangedDecodedFrames, true);
  assert.deepEqual([media.width, media.height, media.fps, media.frameCount], [658, 1080, 15, 343]);
  assert.ok(Math.abs(media.duration - 343 / 15) < .00001);
  assert.equal(media.codec, "h264");
  assert.ok(fs.statSync(`${directory}/poster.png`).size > 10_000);
});

test("the paper PDF stays on the publisher site while all 13 figures remain available", async () => {
  const { paper } = await import("../src/content/paper.ts");
  assert.equal(paper.pdfUrl, "https://www.sciencedirect.com/science/article/pii/S0264127525001534/pdfft?md5=0ec6a98dc4edde7b699db0a2511e24e0&pid=1-s2.0-S0264127525001534-main.pdf");
  assert.equal(fs.existsSync("public/original-paper.pdf"), false);
  for (let number = 1; number <= 13; number += 1) assert.ok(fs.statSync(`public/figures/figure-${number}.png`).size > 10_000);
});

test("content preserves verified paper identity", () => {
  const source = read("src/content/paper.ts");
  assert.match(source, /10\.1016\/j\.matdes\.2025\.113733/);
  assert.match(source, /Jakub Preis/);
  assert.match(source, /12\.7% lower microhardness/);
});

test("demonstration reviews are explicitly disclosed", () => {
  const source = read("src/content/reviews.ts");
  assert.match(source, /Fictional demonstration review/);
  assert.match(source, /Demonstration Reviewer 1/);
  assert.doesNotMatch(source, /Demonstration Reviewer 2/);
});

test("researcher content comes from semantic HTML rather than PDF coordinates", () => {
  const component = read("src/components/ResearcherArticle.tsx");
  const source = JSON.parse(read("src/content/article-source.json"));
  assert.doesNotMatch(component, /source-pages|Original page|paper-source|contextType="section"/);
  assert.equal(source.references.length, 47);
  assert.deepEqual(source.sections.map((section) => section.title), ["Introduction", "Experimental methodology", "Results and discussion", "Conclusion"]);
  assert.match(component, /data-comment-anchor/);
  assert.match(component, /paragraph-abstract-1/);
});

test("publisher HTML extraction retains the phase-analysis and hardness-profile prose", () => {
  const source = JSON.parse(read("src/content/article-source.json"));
  const results = source.sections.find((section) => section.id === "results");
  const headings = results.items.filter((item) => item.type === "heading").map((item) => item.text);
  const paragraphs = results.items.filter((item) => item.type === "paragraph").map((item) => item.text);
  assert.ok(headings.includes("3.2.4. Phase analysis"));
  assert.ok(headings.includes("3.2.5. Microhardness profile"));
  assert.ok(paragraphs.some((text) => text.startsWith("Fig. 12 shows the XRD patterns")));
  assert.ok(paragraphs.some((text) => text.startsWith("Fig. 13a shows the microhardness profile")));
  assert.ok(paragraphs.some((text) => text.includes("Schmetterer et al. [47]")));
});

test("Figure 6 uses the three supplied composition panels", () => {
  const component = read("src/components/InteractiveFigure6.tsx");
  for (const [panel, composition] of [["a", 1], ["b", 2], ["c", 3]]) {
    assert.ok(fs.statSync(`public/figures/panels/figure-6${panel}.png`).size > 100_000);
    assert.match(component, new RegExp(`id: "${panel}"[^\\n]+composition: "Comp\\. ${composition}"[^\\n]+figure-6${panel}\\.png`));
  }
  assert.match(component, /figure6PanelByComposition = \{ 1: "a", 2: "b", 3: "c" \}/);
});

test("NPI exposes a visual five-question Public edition and full Researcher edition", () => {
  const text = JSON.parse(read("src/content/site-text.json"));
  const publicEdition = read("src/components/ReaderEditions.tsx");
  const selector = read("src/components/ModeSelector.tsx");
  assert.equal(text.homePage.title, "Reimagining scientific communication");
  assert.equal(text.featureAdaptiveArticles.menuAndCardTitle, "Adaptive articles");
  assert.match(selector, /\["public", "researcher"\]/);
  assert.doesNotMatch(selector, /"student"/);
  for (const number of [1, 2, 3, 4, 5]) {
    assert.ok(text.publicEditionOfThePaper[`question${number}`].endsWith("?"));
    assert.ok(publicEdition.includes(`{text.question${number}}`) && publicEdition.includes(`text={text.answer${number}}`));
  }
  assert.match(publicEdition, /FigureViewer number=\{2\}/);
  assert.match(publicEdition, /FigureViewer number=\{8\}/);
  assert.match(publicEdition, /FigureViewer number=\{9\}/);
  assert.match(publicEdition, /PublicFigure3/);
});

test("citation metadata covers every reference without fabricated abstracts", () => {
  const citations = JSON.parse(read("src/content/citation-metadata.json"));
  assert.equal(citations.length, 47);
  assert.ok(citations.filter((item) => item.abstractStatus === "verified" && item.abstract).length >= 10);
  assert.equal(citations.filter((item) => /^Reference \d+$/.test(item.title)).length, 0);
  assert.ok(citations.every((item) => item.abstractStatus === "verified" || item.abstractStatus === "unavailable"));
  assert.match(read("src/components/ResearchInspector.tsx"), /Abstract not available from the verified metadata source/);
});

test("legacy figure prototypes are replaced and Public media is complete", () => {
  assert.equal(fs.existsSync("src/components/InteractiveFigures.tsx"), false);
  assert.equal(fs.existsSync("src/components/FigureCitationPreview.tsx"), false);
  assert.equal(fs.existsSync("src/content/interactive-figures.ts"), false);
  const publicEdition = read("src/components/ReaderEditions.tsx");
  assert.match(publicEdition, /controls preload="metadata" playsInline/);
  assert.doesNotMatch(publicEdition, /<track|kind="captions"|\.vtt/);
  assert.ok(fs.statSync("public/media/npi-study-summary.mp4").size > 1_000_000);
  const video = fs.readFileSync("public/media/npi-study-summary.mp4");
  assert.ok(video.includes(Buffer.from("mp4a")), "summary video must contain an AAC audio stream");
  assert.ok(video.includes(Buffer.from("soun")), "summary video must contain an audio handler");
  assert.ok(fs.statSync("public/media/npi-study-summary-poster.png").size > 100_000);
  assert.equal(fs.existsSync("public/media/npi-study-summary.vtt"), false);
});

test("Figure 3 browser data preserves the CALPHAD grids and corrected gradient paths", () => {
  const data = JSON.parse(read("src/content/figure3-data.json"));
  assert.equal(data.schemaVersion, 1);
  assert.deepEqual(data.diagrams.map((diagram) => diagram.points.length), [4851, 4851]);
  assert.equal(data.diagrams.reduce((sum, diagram) => sum + diagram.experimental.length, 0), 44);
  assert.ok(data.diagrams.every((diagram) => diagram.points.every((point) => point[0] + point[1] + point[2] === 100)));
  assert.ok(data.diagrams.every((diagram) => diagram.points.every((point) => point[3] >= 0 && point[3] < data.categories.length)));
  assert.deepEqual(data.categories.map((category) => category.group), ["A", "A", "A", "B", "B", "C", "C", "C", "C"]);
  assert.deepEqual(Object.fromEntries(["A", "B", "C"].map((group) => [group, data.categories.filter((category) => category.group === group).length])), { A: 3, B: 2, C: 4 });
  assert.ok(data.categories.some((category) => category.label === "Cu–Ni FCC phase"));
  assert.ok(data.categories.some((category) => category.label.includes("BCC_B2")));
  assert.ok(data.diagrams[0].sourceColumns.includes("C15_LAVES#1"));
  assert.ok(data.diagrams[1].sourceColumns.includes("BCC_B2#2"));
  assert.deepEqual(data.diagrams[0].gradient.paths, [[[20, 40, 40], [60, 40, 0], [100, 0, 0]]]);
  assert.deepEqual(data.diagrams[1].gradient.paths, [[[0, 100, 0], [60, 0, 40]]]);
  assert.equal(data.diagrams[1].gradient.stars.length, 1);
});

test("Figure 4 phase fractions reproduce three sourced solidification paths", () => {
  const data = JSON.parse(read("src/content/figure4-data.json"));
  assert.deepEqual(data.paths.map((path) => [path.id, path.panel, path.samples.length]), [["A", "a", 120], ["B", "c", 120], ["C", "e", 120]]);
  assert.deepEqual(data.paths.map((path) => path.phases.map((phase) => phase[0])), [
    ["Cu-deprived FCC", "Cu-deprived liquid"],
    ["NbNi3 (δ)", "Cu-deprived FCC", "Cu-rich FCC", "Cu-deprived liquid", "Cu-rich liquid"],
    ["BCC_B2", "NbNi3 (δ)", "Cu-deprived FCC", "Cu-rich FCC", "Cu-deprived liquid", "Cu-rich liquid"],
  ]);
  assert.ok(data.paths.every((path) => path.samples.every((row) => Math.abs(row.slice(1).reduce((sum, value) => sum + value, 0) - 1) < .01)));
  assert.ok(data.paths.every((path) => path.samples.every((row, index) => index === 0 || row[0] > path.samples[index - 1][0])));
});

test("Figure 4 micrograph masks match their source images and exclude uncertain areas", () => {
  const data = JSON.parse(read("src/content/figure4-micrograph-masks.json"));
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.pixelStep, 2);
  const at = (panel, x, y) => {
    const mask = data.panels[panel];
    const pixelX = Math.floor(x / data.pixelStep);
    const row = mask.rows[Math.floor(y / data.pixelStep)];
    return row.find(([start, end]) => start <= pixelX && pixelX < end)?.[2] ?? 0;
  };
  for (const panel of ["B", "C"]) {
    const mask = data.panels[panel];
    const source = fs.readFileSync(`public/figures/figure4-micrographs/${mask.source}`);
    assert.equal(createHash("sha256").update(source).digest("hex"), mask.sourceSha256);
    assert.equal(mask.rows.length, mask.height);
    assert.ok(mask.rows.every((row) => row.every(([start, end, region], index) =>
      start >= 0 && end <= mask.width && start < end && [1, 2].includes(region) && (index === 0 || row[index - 1][1] <= start))));
    assert.equal(at(panel, 700, 550), 0, "scale-bar area stays unclassified");
  }
  assert.equal(at("B", 280, 150), 1, "panel (d) yellow is Cu-deprived");
  assert.equal(at("B", 470, 320), 2, "panel (d) reddish is Cu-rich");
  assert.equal(at("B", 500, 100), 0, "panel (d) dark boundary stays unclassified");
  assert.equal(at("C", 150, 300), 1, "panel (f) bright yellow is Cu-deprived");
  assert.equal(at("C", 400, 480), 2, "panel (f) reddish is Cu-rich");
  assert.equal(at("C", 650, 100), 0, "panel (f) dark boundary stays unclassified");
});

test("Figure 5 uses both verified hardness tables and bounded ternary interpolation", () => {
  const data = JSON.parse(read("src/content/figure5-data.json"));
  assert.equal(data.schemaVersion, 1);
  assert.deepEqual(data.valueRange, [49, 215]);
  assert.equal(data.levels.length, 15);
  assert.equal(data.palette.length, 14);
  assert.deepEqual(data.datasets.map((item) => [item.id, item.measurements.length, item.sourceWorkbookSheet]), [
    ["grcop42-cu-ni", 28, "GRC_Ni_Cu"],
    ["grcop42-in718-ni", 35, "Inconel_718"],
  ]);
  assert.deepEqual(data.datasets[1].vertices, [[0, 0], [1, 0], [.5, 1]]);
  for (const dataset of data.datasets) {
    assert.ok(dataset.measurements.every((point) => Math.abs(point.composition.reduce((sum, value) => sum + value, 0) - 100) < .00001));
    assert.ok(dataset.triangles.every((triangle) => triangle.length === 3 && triangle.every((index) => index >= 0 && index < dataset.measurements.length)));
    assert.ok(dataset.bands.every(([band, polygon]) => band >= 0 && band < 14 && polygon.every(([x, y]) => {
      const pointsDown = dataset.id === "grcop42-in718-ni";
      const minX = pointsDown ? y / 2 : (1 - y) / 2;
      const maxX = pointsDown ? 1 - y / 2 : (1 + y) / 2;
      return x >= minX - .000001 && x <= maxX + .000001 && y >= 0 && y <= 1;
    })));
  }
  assert.equal(data.datasets[0].measurements[0].hardness, 110.65);
  assert.equal(data.datasets[1].measurements[2].hardness, 215.0444444);
  assert.deepEqual(data.datasets[1].adjustedRows.map((row) => row.sourceTotal), [100.25, 100.25, 100.25, 101, 101, 101]);
  assert.ok(data.datasets[1].measurements.every((point) => point.hardness >= 49 && point.hardness <= 215.05));
});

test("Figures 7, 12 and 13 preserve their verified scientific source data", () => {
  const figure7 = JSON.parse(read("src/content/figure7-data.json"));
  assert.equal(figure7.sheet, "Total_compliled");
  assert.deepEqual(figure7.columns, ["location [mm]", "Base_2_Ni", "Base_2_Cu"]);
  assert.equal(figure7.samples.length, 465);
  assert.deepEqual(figure7.samples[0], [0, 54.49086, 0]);
  assert.deepEqual(figure7.axis, { distanceTicks: [0, 1, 2, 3, 4, 5, 6], distanceUnit: "mm", buildDirection: "up" });
  assert.equal(figure7.feedstock.method, "Table 1 assays combined with nominal transition blend fractions");

  const figure12 = JSON.parse(read("src/content/figure12-data.json"));
  assert.equal(figure12.transform, "sqrt(counts)");
  assert.deepEqual(figure12.panels.map((panel) => [panel.label, panel.joint.length, panel.powder.length]), [
    ["GRCop42", 3001, 3001], ["Transition 2", 3001, 3001],
    ["Transition 1", 3001, 3001], ["Inconel 718", 3001, 0],
  ]);
  assert.deepEqual(Object.keys(figure12.phases), ["FCC", "C15 Cr2Nb", "C14 Cr2Nb"]);
  assert.deepEqual(figure12.phases.FCC.reflections, [
    { angle: 44.5, plane: "(111)" }, { angle: 50.7, plane: "(200)" }, { angle: 74.4, plane: "(220)" },
  ]);
  assert.deepEqual(figure12.phases["C15 Cr2Nb"].reflections.map((item) => item.plane), ["(220)", "(311)", "(222)", "(422)", "(511)", "(440)"]);
  assert.deepEqual(figure12.phases["C14 Cr2Nb"].reflections, [{ angle: 39.4, plane: "(106)" }]);
  assert.equal(figure12.schemaVersion, 2);
  assert.deepEqual(figure12.peakDetection.tracePriority, ["joint", "powder"]);
  assert.deepEqual(figure12.peakDetection.searchHalfWidths, { FCC: 1.5, "C15 Cr2Nb": .6, "C14 Cr2Nb": .6 });
  assert.equal(figure12.peakDetection.displayHeadroomFactor, 1.24);
  assert.ok(figure12.panels.every((panel) => panel.phaseMarkers.every((marker) => marker.sourceTrace === "joint" && marker.meaningful)));
  assert.ok(figure12.panels.every((panel) => {
    const rawMaximum = Math.max(...panel.joint.map((row) => row[1]), ...panel.powder.map((row) => row[1]));
    return Math.abs(panel.displayMaximum / rawMaximum - 1.24) < .00001;
  }));
  const grcopFcc111 = figure12.panels[0].phaseMarkers.find((marker) => marker.phase === "FCC" && marker.plane === "(111)");
  assert.deepEqual([grcopFcc111.nominalAngle, grcopFcc111.detectedAngle, grcopFcc111.sourceTrace], [44.5, 43.34, "joint"]);
  assert.match(figure12.phaseProvenance, /published Figure 12.*transcribed/i);

  const figure13 = JSON.parse(read("src/content/figure13-data.json"));
  assert.deepEqual(figure13.panels.map((panel) => [panel.id, panel.samples.length]), [["a", 61], ["b", 21]]);
  assert.equal(figure13.panels[0].columns[2], "SD/2");
  assert.equal(figure13.panels[1].columns[2], "SD");
  assert.equal(figure13.panels[0].referenceLegend, "Arc melted sample microhardness");
  assert.deepEqual(figure13.panels[1].axis.distanceTicks, [0, .5, 1, 1.5, 2]);
  assert.match(figure13.panels[1].source, /microhardess_bimetal\.xlsx$/);
  assert.equal(figure13.panels[0].samples[0][1], 249.966667);
});

test("editable site text in content/site-text.md is valid and matches what the pages read", async () => {
  const { parseSiteText } = await import("../scripts/site-text.mjs");
  const { pages, problems } = parseSiteText(read("content/site-text.md"));
  assert.deepEqual(problems, []);
  assert.deepEqual(pages, JSON.parse(read("src/content/site-text.json")));
});
