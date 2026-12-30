// The words come from content/site-text.md (via site-text.json); this file only
// connects them to each feature's page address and link targets.
import siteText from "./site-text.json";

export { siteText };
export const featuredPaperHref = "/article/joining-inconel-718-grcop42";

const adaptive = siteText.featureAdaptiveArticles;
const figures = siteText.featureInteractiveFigures;
const review = siteText.featureOpenReview;

export const features = [
  {
    slug: "adaptive-articles",
    title: adaptive.menuAndCardTitle,
    description: adaptive.cardDescription,
    heading: adaptive.pageHeading,
    introduction: adaptive.introduction,
    sections: [
      { title: adaptive.publicEditionHeading, text: adaptive.publicEditionText },
      { title: adaptive.researcherEditionHeading, text: adaptive.researcherEditionText },
    ],
    tryHeading: adaptive.tryItHeading,
    actions: [
      { label: adaptive.button1, suffix: "?view=public#question-problem" },
      { label: adaptive.button2, suffix: "?view=researcher" },
    ],
  },
  {
    slug: "interactive-figures",
    title: figures.menuAndCardTitle,
    description: figures.cardDescription,
    heading: figures.pageHeading,
    introduction: figures.introduction,
    sections: [
      { title: figures.section1Heading, text: figures.section1Text },
      { title: figures.section2Heading, text: figures.section2Text },
      { title: figures.section3Heading, text: figures.section3Text },
      { title: figures.section4Heading, text: figures.section4Text },
      { title: figures.section5Heading, text: figures.section5Text },
    ],
    tryHeading: figures.tryItHeading,
    actions: [
      { label: figures.button1, suffix: "?view=researcher#figure-3" },
      { label: figures.button2, suffix: "?view=researcher#figure-4" },
    ],
  },
  {
    slug: "open-review",
    title: review.menuAndCardTitle,
    description: review.cardDescription,
    heading: review.pageHeading,
    introduction: "",
    sections: [],
    tryHeading: review.tryItHeading,
    actions: [
      { label: review.button1, suffix: "?view=researcher#peer-review" },
      { label: review.button2, suffix: "?view=researcher#introduction" },
    ],
  },
];
