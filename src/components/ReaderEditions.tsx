import { ArrowDown, Flame, ShieldCheck, ThermometerSun } from "lucide-react";
import { figures } from "@/content/paper";
import { FigureViewer } from "./FigureViewer";
import { Inline, RichText, listItems } from "./RichText";
import { siteText } from "@/content/features";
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
  const text = siteText.publicEditionOfThePaper;
  return <div className="reader-edition public-edition">
    <section id="overview" className="public-video-section" aria-labelledby="study-video-title">
      <div><div className="section-eyebrow">{text.videoLabel}</div><h2 id="study-video-title">{studyVideo.title}</h2><p>{text.videoDescription}</p></div>
      <video controls preload="metadata" playsInline poster="/media/npi-study-summary-poster.png" aria-label={studyVideo.title}>
        <source src="/media/npi-study-summary.mp4" type="video/mp4" />
        Your browser does not support embedded video. <a href="/media/npi-study-summary.mp4">Download the video</a>.
      </video>
      <div className="public-video-reduced-motion"><img src="/media/npi-study-summary-poster.png" alt="Study summary: designing a graded path between Inconel 718 and GRCop42" /><p>Motion-reduced preview. Use the transcript below for the complete summary.</p></div>
      <details className="video-transcript"><summary>Read the video transcript</summary>{studyVideo.sections.map((section) => <p key={section.id}><b>{section.label}.</b> {section.transcript}</p>)}</details>
    </section>

    <header className="public-study-header"><div className="section-eyebrow">{text.questionsLabel}</div><h2>{text.questionsHeading}</h2><p><Inline text={text.questionsIntroduction} /></p></header>

    <section id="question-problem" className="public-question">
      <QuestionHeading number={1}>{text.question1}</QuestionHeading>
      <RichText text={text.answer1} linkClassName="public-source-link" />
      <FigureViewer number={2} page={figure2.page} caption={figure2.caption} />
      <div className="public-panel-guide">{listItems(text.figure2PanelGuide).map((item) => <span key={item}><Inline text={item} /></span>)}</div>
    </section>

    <section id="question-relevance" className="public-question">
      <QuestionHeading number={2}>{text.question2}</QuestionHeading>
      <RichText text={text.answer2} linkClassName="public-source-link" />
      <div className="material-role-diagram" role="img" aria-label="Inconel 718 provides high-temperature strength, GRCop42 conducts heat, and a graded joint connects their functions">
        <article><ShieldCheck /><span>Structural side</span><h3>Inconel 718</h3><p>High-temperature strength</p></article>
        <div className="material-bridge"><Flame /><b>Graded joint</b><span>Change composition step by step</span><ArrowDown /></div>
        <article><ThermometerSun /><span>Heat-removal side</span><h3>GRCop42</h3><p>High thermal conductivity</p></article>
      </div>
    </section>

    <section id="question-methods" className="public-question">
      <QuestionHeading number={3}>{text.question3}</QuestionHeading>
      <RichText text={text.answer3} linkClassName="public-source-link" />
      <PublicFigure3 />
    </section>

    <section id="question-results" className="public-question">
      <QuestionHeading number={4}>{text.question4}</QuestionHeading>
      <RichText text={text.answer4} linkClassName="public-source-link" />
      <div className="public-result-pair">
        <div><h3>{text.directJointHeading}</h3><FigureViewer number={8} page={figure8.page} caption={figure8.caption} /><RichText text={text.directJointCaption} /></div>
        <div><h3>{text.gradedJointHeading}</h3><FigureViewer number={9} page={figure9.page} caption={figure9.caption} /><RichText text={text.gradedJointCaption} /></div>
      </div>
    </section>

    <section id="question-impact" className="public-question">
      <QuestionHeading number={5}>{text.question5}</QuestionHeading>
      <RichText text={text.answer5} linkClassName="public-source-link" />
    </section>
  </div>;
}
