import { FigureExamplesProvider } from "./FigureExampleNavigation";
import { LinkedFigureExample, MicrographFigureExample, MultipartFigureExample, NumericalFigureExample } from "./InteractiveFigureExamples";
import { ShearBandExample } from "./ShearBandExample";
import { RichText } from "./RichText";

export function InteractiveFeatureSections({ sections }: { sections: readonly { title: string; text: string }[] }) {
  const examples = [<ShearBandExample key="video" />, <MultipartFigureExample key="panels" />, <NumericalFigureExample key="data" />, <MicrographFigureExample key="micrograph" />, <LinkedFigureExample key="linked" />];
  return <FigureExamplesProvider><div className="feature-page-sections figure-feature-sections">
    {sections.map((section, index) => <section className="figure-feature-section" key={section.title} aria-labelledby={`figure-feature-section-${index}`}>
      <h2 id={`figure-feature-section-${index}`}>{section.title}</h2><RichText text={section.text} />{examples[index]}
    </section>)}
  </div></FigureExamplesProvider>;
}
