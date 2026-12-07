export type DemoReview = {
  id: string;
  reviewer: string;
  recommendation: string;
  overall: string;
  comments: { comment: string; response: string[] }[];
};

export const reviewDisclosure = "Fictional demonstration review — created to illustrate the platform";

export const reviews: DemoReview[] = [
  {
    id: "demo-review-1",
    reviewer: "Demonstration Reviewer 1",
    recommendation: "Fictional recommendation: Minor revision after clarification",
    overall: "This paper overviews the design of a metallurgical path between Inconel 718 and GRCop42. The manuscript is well written and technically sound. The following minor revisions are requested prior to publication:",
    comments: [
      {
        comment: "Please provide more detail as to the specific polishing procedure. This will help subsequent researchers reproduce these results, since polishing bi-metal samples which have different hardness can be difficult.",
        response: ["Thank you for your comment. We agree adding a detailed polishing procedure is critical for subsequent researchers to reproduce our results. Thus, we have added the exact step-by-step polishing procedure in the methods section."],
      },
      {
        comment: "Please comment on the porosity observed in transition 1. What is the source of this porosity?",
        response: [
          "Thank you for your comment. Without a full parameter study or in-situ characterization, we cannot state definitively what the source of the porosity is.",
          "However, based on the irregular morphology of the porosity, we think it is more likely to be lack-of-fusion than entrapped gas. Entrapped gas pores are typically smaller and more spherical. We have added a sentence on our theory to 3.2.2. Microstructure.",
        ],
      },
    ],
  },
];
