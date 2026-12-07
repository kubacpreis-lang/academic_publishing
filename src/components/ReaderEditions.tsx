import { ArrowDown, Flame, ShieldCheck, ThermometerSun } from "lucide-react";
import { figures } from "@/content/paper";
import { FigureViewer, FigureViewerReference } from "./FigureViewer";
import { PublicFigure3 } from "./PublicFigure3";
import studyVideo from "../../public/media/study-summary-manifest.json";

function figure(number: number) {
  const item = figures.find(([figureNumber]) => figureNumber === number);
  if (!item) throw new Error(`Missing Figure ${number}`);
  return { page: item[1], caption: item[2] };
}

const figure2 = figure(2);
const figure8 = figure(8);
const figure9 = figure(9);

function QuestionHeading({ number, children }: { number: number; children: React.ReactNode }) {
  return <header className="public-question-heading"><span>{String(number).padStart(2, "0")}</span><h2>{children}</h2></header>;
}

export function PublicEdition() {
  return <div className="reader-edition public-edition">
    <section id="overview" className="public-video-section" aria-labelledby="study-video-title">
      <div><div className="section-eyebrow">Visual summary</div><h2 id="study-video-title">{studyVideo.title}</h2><p>A narrated, figure-led explanation of the joining problem, the design strategy, and the result.</p></div>
      <video controls preload="metadata" playsInline poster="/media/npi-study-summary-poster.png" aria-label={studyVideo.title}>
        <source src="/media/npi-study-summary.mp4" type="video/mp4" />
        Your browser does not support embedded video. <a href="/media/npi-study-summary.mp4">Download the video</a>.
      </video>
      <div className="public-video-reduced-motion"><img src="/media/npi-study-summary-poster.png" alt="Study summary: designing a graded path between Inconel 718 and GRCop42" /><p>Motion-reduced preview. Use the transcript below for the complete summary.</p></div>
      <details className="video-transcript"><summary>Read the video transcript</summary>{studyVideo.sections.map((section) => <p key={section.id}><b>{section.label}.</b> {section.transcript}</p>)}</details>
    </section>

    <header className="public-study-header"><div className="section-eyebrow">Public edition</div><h2>The study in five questions</h2><p>Follow the figures to see what was tested, why the chosen route matters, and what the evidence does—and does not—show.</p></header>

    <section id="question-problem" className="public-question">
      <QuestionHeading number={1}>What problem is being solved?</QuestionHeading>
      <p>Inconel 718 and GRCop42 are two alloys whose molten mixtures can separate at certain compositions, somewhat like oil and water. When these alloys are joined directly, as illustrated in <FigureViewerReference number={2} panel="a">Figure 2(a)</FigureViewerReference>, this separation can lead to regions that form brittle phases during solidification and increase the risk of cracking near the interface.</p>
      <FigureViewer number={2} page={figure2.page} caption={figure2.caption} />
      <div className="public-panel-guide"><span><b>(a)</b> Direct deposition puts the two alloys against one another.</span><span><b>(b)</b> Intermediate compositions make the change gradual.</span><span><b>(c)</b> The printed graded joint contains both transitions.</span></div>
    </section>

    <section id="question-relevance" className="public-question">
      <QuestionHeading number={2}>Why is this problem relevant?</QuestionHeading>
      <p>Inconel 718 provides strength at high temperatures, while GRCop42 conducts heat efficiently. Joining these alloys could combine both advantages in a single part. A related application is <a className="public-source-link" href="https://ntrs.nasa.gov/citations/20210018594" target="_blank" rel="noreferrer">NASA’s development of bimetallic rocket-engine combustion chambers</a>, which combine copper-based alloys with heat-resistant superalloys.</p>
      <div className="material-role-diagram" role="img" aria-label="Inconel 718 provides high-temperature strength, GRCop42 conducts heat, and a graded joint connects their functions">
        <article><ShieldCheck /><span>Structural side</span><h3>Inconel 718</h3><p>High-temperature strength</p></article>
        <div className="material-bridge"><Flame /><b>Graded joint</b><span>Change composition step by step</span><ArrowDown /></div>
        <article><ThermometerSun /><span>Heat-removal side</span><h3>GRCop42</h3><p>High thermal conductivity</p></article>
      </div>
    </section>

    <section id="question-methods" className="public-question">
      <QuestionHeading number={3}>What did the researchers do, and how?</QuestionHeading>
      <p>The researchers used pure nickel and copper as intermediate materials to help join Inconel 718 and GRCop42. They combined computer modeling with experiments to identify suitable compositions and design a gradual compositional path between the alloys. The figure below shows this approach: red regions identify compositions to avoid because of liquid separation and the associated risk of brittle phases or cracking.</p>
      <PublicFigure3 />
    </section>

    <section id="question-results" className="public-question">
      <QuestionHeading number={4}>What were the results?</QuestionHeading>
      <p>The researchers printed two joints: one with GRCop42 deposited directly onto Inconel 718, and another connected through the designed compositional path. The direct joint contained island features associated with separation in the liquid state and the risk of brittle-phase formation and cracking. These island features were absent from the examined graded joint, and the researchers reported that the transition compositions avoided the associated cracking and brittle-phase mechanism. However, pores remained in Transition 1, and niobium oxide was also detected.</p>
      <div className="public-result-pair">
        <div><h3>Direct joint</h3><FigureViewer number={8} page={figure8.page} caption={figure8.caption} /><p>The distinct island and peninsula features reveal strong local separation at the direct interface.</p></div>
        <div><h3>Graded joint</h3><FigureViewer number={9} page={figure9.page} caption={figure9.caption} /><p>The examined microstructure shows no islands or peninsulas, while pores remain in Transition 1. Separate phase analysis identified niobium oxide.</p></div>
      </div>
    </section>

    <section id="question-impact" className="public-question">
      <QuestionHeading number={5}>What are the impacts and next steps?</QuestionHeading>
      <p>This work shows that a designed compositional path can overcome the liquid-separation-related joining problem between Inconel 718 and GRCop42. The next step is to optimize processing conditions to eliminate pores and oxides, followed by testing the joint’s performance for its intended applications.</p>
    </section>
  </div>;
}
