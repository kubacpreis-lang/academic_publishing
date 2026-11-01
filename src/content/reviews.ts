export type DemoReview = {
  id: string;
  reviewer: string;
  date: string;
  recommendation: string;
  overall: string;
  strengths: string[];
  majorComments: { comment: string; response: string }[];
  minorComments: string[];
  suggestions: string[];
};

export const reviewDisclosure = "Fictional demonstration review — created to illustrate the platform";
export const responseDisclosure = "Demonstration author response — not written or approved by the paper’s authors.";

export const reviews: DemoReview[] = [
  {
    id: "demo-review-1",
    reviewer: "Demonstration Reviewer 1",
    date: "Illustrative record — not an actual review date",
    recommendation: "Fictional recommendation: Major revision",
    overall: "This demonstration review considers the paper a valuable thermodynamics-guided study of a difficult dissimilar-material joining problem. The combination of CALPHAD screening, 48 arc-melted compositions, and an LDED validation build creates a coherent design workflow, while the remaining defects appropriately limit claims of application readiness.",
    strengths: [
      "The modeling and experimental screening are connected to a concrete graded-joint design decision.",
      "The direct bimetallic reference makes the brittle-island comparison easy to interpret.",
      "The paper reports residual porosity and NbO rather than treating avoidance of brittle phases as complete qualification.",
    ],
    majorComments: [
      { comment: "Please clarify how omission of elements outside Cu, Ni, Fe, Cr, Mo, and Nb and use of the TCCU5 database constrain the CALPHAD predictions.", response: "The computational scope was deliberately limited to reduce cost, and TCCU5 was selected because prior work found it best matched experimental Inconel–GRCop42 behavior. A revised discussion would explicitly frame the calculated phase fields as a design screen that requires experimental validation, not as a complete kinetic description." },
      { comment: "The 48 arc-melted compositions provide important validation, but arc melting and powder LDED have different solidification conditions. Explain how this affects transfer of the screening result to the deposited joint.", response: "Arc melting was used to obtain homogeneous mixtures for rapid phase and cracking screening. The deposited graded joint was then independently characterized by optical microscopy, SEM-EDS, EBSD, XRD, and microhardness. The response would emphasize that the arc-melted map guides path selection while the LDED build supplies the process-specific validation." },
    ],
    minorComments: ["Define the three transition-selection criteria together when they are first introduced.", "Keep the distinction between brittle-phase cracking and solidification cracking explicit in figure discussion."],
    suggestions: ["Add a concise limitations box linking thermodynamic assumptions to the experimental checks.", "Provide machine-readable composition and hardness data in a future data release."],
  },
  {
    id: "demo-review-2",
    reviewer: "Demonstration Reviewer 2",
    date: "Illustrative record — not an actual review date",
    recommendation: "Fictional recommendation: Minor revision after clarification",
    overall: "This demonstration review focuses on whether the graded joint evidence supports the practical claims. The two-transition path successfully avoids the brittle-phase morphology found in the direct joint, but porosity, NbO, and the lower hardness of transition 2 remain important engineering constraints.",
    strengths: [
      "The two transition compositions are stated explicitly and connected to the mapped safe pathway.",
      "The phase, grain-orientation, composition, and hardness measurements provide complementary evidence.",
      "The conclusion identifies thermal-conductivity and tensile testing as future work.",
    ],
    majorComments: [
      { comment: "Transition 2 is reported as the weakest region, averaging 12.7% lower microhardness than GRCop42. The manuscript should more sharply distinguish successful phase avoidance from demonstrated structural performance.", response: "The conclusion would be revised to state that the work overcomes the thermodynamic brittle-phase barrier but does not establish component-level mechanical performance. Microhardness is used as a screening measurement; tensile, fatigue, and thermal testing remain necessary." },
      { comment: "Discuss whether porosity in transition 1 and NbO in GRCop42 could obscure the benefits of the designed compositional path.", response: "These defects are separate from the targeted liquid-miscibility-gap mechanism and remain unresolved. A revised response would identify process-parameter optimization and feedstock/oxygen control as prerequisites before application-driven testing." },
    ],
    minorComments: ["Use consistent notation for GRCop42 and powder-LDED throughout.", "State clearly when hardness values refer to arc-melted samples versus deposited regions."],
    suggestions: ["Add tensile and thermal-conductivity measurements in future work.", "Report uncertainty and sampling locations alongside future application-level measurements."],
  },
];
