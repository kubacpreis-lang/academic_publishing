import { ArrowDown, CheckCircle2, CircleDashed, Flame, ShieldCheck, ThermometerSun } from "lucide-react";
import { figures } from "@/content/paper";
import { FigureViewer } from "./FigureViewer";
import { PublicFigure3 } from "./PublicFigure3";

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
      <div><div className="section-eyebrow">Visual summary</div><h2 id="study-video-title">The study in 60 seconds</h2><p>A narrated, figure-led explanation of the joining problem, the design strategy, and the result.</p></div>
      <video controls preload="metadata" playsInline poster="/media/npi-study-summary-poster.png" aria-label="60-second visual summary of the study">
        <source src="/media/npi-study-summary.mp4" type="video/mp4" />
        Your browser does not support embedded video. <a href="/media/npi-study-summary.mp4">Download the video</a>.
      </video>
      <div className="public-video-reduced-motion"><img src="/media/npi-study-summary-poster.png" alt="Study summary: designing a graded path between Inconel 718 and GRCop42" /><p>Motion-reduced preview. Use the transcript below for the complete summary.</p></div>
      <details className="video-transcript"><summary>Read the 60-second transcript</summary><p>Inconel 718 is strong at high temperatures, while GRCop42 conducts heat efficiently. Joining them directly can create cracking and brittle phases. The researchers used thermodynamic maps to select intermediate compositions, then printed a graded joint by laser-directed energy deposition. A miscibility gap separated liquid in the direct joint. Copper-depleted islands solidified with brittle phases. The graded joint showed no islands in the examined microstructure, but lack-of-fusion pores remained in transition one. Oxides and incomplete property testing remain concerns. Next steps include mechanical, thermal, fatigue, and component-scale validation.</p></details>
    </section>

    <header className="public-study-header"><div className="section-eyebrow">Public edition</div><h2>The study in five questions</h2><p>Follow the figures to see what was tested, why the chosen route matters, and what the evidence does—and does not—show.</p></header>

    <section id="question-problem" className="public-question">
      <QuestionHeading number={1}>What problem is being solved?</QuestionHeading>
      <p>Rocket-engine parts need both a heat-resistant structural alloy and a material that moves heat away quickly. A direct boundary between those very different materials can split or form damaging phases during solidification.</p>
      <FigureViewer number={2} page={figure2.page} caption={figure2.caption} />
      <div className="public-panel-guide"><span><b>(a)</b> Direct deposition puts the two alloys against one another.</span><span><b>(b)</b> Intermediate compositions make the change gradual.</span><span><b>(c)</b> The printed graded joint contains both transitions.</span></div>
    </section>

    <section id="question-relevance" className="public-question">
      <QuestionHeading number={2}>Why is this problem relevant?</QuestionHeading>
      <p>The two alloys are useful for different reasons. A reliable graded joint could combine their strengths in one component without forcing a single material to do every job.</p>
      <div className="material-role-diagram" role="img" aria-label="Inconel 718 provides high-temperature strength, GRCop42 conducts heat, and a graded joint connects their functions">
        <article><ShieldCheck /><span>Structural side</span><h3>Inconel 718</h3><p>High-temperature strength</p></article>
        <div className="material-bridge"><Flame /><b>Graded joint</b><span>Change composition step by step</span><ArrowDown /></div>
        <article><ThermometerSun /><span>Heat-removal side</span><h3>GRCop42</h3><p>High thermal conductivity</p></article>
      </div>
    </section>

    <section id="question-methods" className="public-question">
      <QuestionHeading number={3}>What did the researchers do, and how?</QuestionHeading>
      <p>They used CALPHAD thermodynamic modeling to map possible composition routes before printing. The green A region avoids a predicted liquid miscibility gap; the red B and C regions represent routes to avoid. Select the labeled compositions to compare their solidification behavior.</p>
      <PublicFigure3 />
    </section>

    <section id="question-results" className="public-question">
      <QuestionHeading number={4}>What were the results?</QuestionHeading>
      <p>The direct joint separated into copper-rich and copper-depleted features at the interface. Adding the two transition compositions produced a continuous graded joint without the study’s main cracking and brittle-phase failure mechanism. The images also show why the conclusion must stay measured: pores and oxide features remain.</p>
      <div className="public-result-pair">
        <div><h3>Direct joint</h3><FigureViewer number={8} page={figure8.page} caption={figure8.caption} /><p>The distinct island and peninsula features reveal strong local separation at the direct interface.</p></div>
        <div><h3>Graded joint</h3><FigureViewer number={9} page={figure9.page} caption={figure9.caption} /><p>The intermediate compositions create a more gradual route, while the micrographs still reveal pores and niobium oxide.</p></div>
      </div>
    </section>

    <section id="question-impact" className="public-question">
      <QuestionHeading number={5}>What are the impacts and next steps?</QuestionHeading>
      <p>The work demonstrates a promising design-and-print strategy; it does not yet qualify the joint for service. The next evidence needs to connect the microstructure to real component performance.</p>
      <ol className="public-roadmap">
        <li className="complete"><CheckCircle2 /><span><b>Demonstrated</b> Model a composition route that avoids the predicted failure region.</span></li>
        <li className="complete"><CheckCircle2 /><span><b>Demonstrated</b> Print and inspect the graded Inconel 718–GRCop42 joint.</span></li>
        <li><CircleDashed /><span><b>Next</b> Measure tensile strength, interface toughness, and fatigue life.</span></li>
        <li><CircleDashed /><span><b>Next</b> Measure thermal conductivity and thermal-cycling durability.</span></li>
        <li><CircleDashed /><span><b>Next</b> Reduce porosity and oxide formation through process optimization.</span></li>
        <li><CircleDashed /><span><b>Next</b> Validate the route in component-scale geometries and service-like conditions.</span></li>
      </ol>
    </section>
  </div>;
}
