export const paper = {
  slug: "joining-inconel-718-grcop42",
  journal: "Materials & Design",
  volume: "252",
  articleNumber: "113733",
  title: "Joining Inconel 718 and GRCop42: A framework for developing transition compositions to avoid cracking and brittle phase formation",
  authors: ["Jakub Preis", "Stephanie B. Lawson", "Nick Wannenmacher", "Somayeh Pasebani"],
  affiliations: [
    "School of Mechanical, Industrial, and Manufacturing Engineering, Oregon State University, Corvallis, OR, United States",
    "Advanced Technology and Manufacturing Institute (ATAMI), Corvallis, OR, United States",
  ],
  doi: "10.1016/j.matdes.2025.113733",
  pdfUrl: "https://www.sciencedirect.com/science/article/pii/S0264127525001534/pdfft?md5=0ec6a98dc4edde7b699db0a2511e24e0&pid=1-s2.0-S0264127525001534-main.pdf",
  published: "17 February 2025",
  received: "29 December 2024",
  accepted: "15 February 2025",
  license: "CC BY-NC-ND 4.0",
  keywords: ["Dissimilar metal joining", "Inconel", "GRCop42", "Directed energy deposition"],
  abstract: "Distinct regions of high temperature strength and high thermal conductivity are required for components such as combustion chambers. Inconel 718 and GRCop42 are commonly used for such components. However, the bimetallic joining of these alloys has been shown to result in a liquid miscibility gap at the interface, which at select compositions can lead to brittle phase formation and cracking. In this work, CALPHAD modeling is used to predict regions of brittle phase formation in the Inconel 718–Ni–GRCop42 and Ni–Cu–GRCop42 multi-component ternary systems, with experimental validation of the modeling provided by arc melting. Through characterization of arc melted sample microstructure combined with CALPHAD modeling, the solidification paths throughout the system are elucidated and a brittle phase and crack free compositional region is identified. Based on these results, a compositionally graded path consisting of two transition compositions is identified. Powder Laser Directed Energy Deposition is used to fabricate the Inconel 718–GRCop42 joint with the identified transition compositions, and the joint is subject to characterization in terms of composition profile, defects, grain morphology, present phases and microhardness. Results confirm the transition compositions circumvent brittle phase formation found in bimetallic Inconel 718–GRCop42 joints, thus overcoming the thermodynamic barrier of bimetallic joining.",
} as const;

export const summary = [
  { label: "Research question", value: "Can a compositionally graded pathway join Inconel 718 to GRCop42 while avoiding cracking and brittle-phase formation?" },
  { label: "Main finding", value: "Two designed transition compositions circumvented the brittle phases observed in a direct bimetallic joint." },
  { label: "Methodology", value: "CALPHAD modeling, 48 arc-melted compositions, microstructural and microhardness screening, followed by powder laser directed energy deposition." },
  { label: "Scientific significance", value: "The work demonstrates a thermodynamics-guided route around a liquid-miscibility-gap barrier in this dissimilar alloy system." },
  { label: "Practical applications", value: "A materials-design framework for components needing both high-temperature strength and high thermal conductivity, including combustion chambers." },
  { label: "Limitations", value: "Porosity remained in transition 1, NbO was found in GRCop42, and application-driven thermal and tensile testing remains future work." },
  { label: "Does not demonstrate", value: "The study does not establish full component performance, production readiness, tensile strength, or thermal conductivity of the graded joint." },
] as const;

export const overviewQuestions = [
  "What problem is being solved?",
  "Why is this problem relevant?",
  "What did the researchers do, and how?",
  "What were the results?",
  "What are the impacts and next steps?",
] as const;

export const publicOverview = [
  "The researchers wanted to join Inconel 718, a metal that remains strong when hot, to GRCop42, a copper alloy that carries heat away. Melting them directly together can create brittle regions and cracks.",
  "Combustion chambers and other extreme-temperature components need strength in some regions and rapid heat removal in others. A reliable joint could combine those properties within one component.",
  "The team used computer calculations to map safer metal mixtures, tested 48 selected mixtures in the laboratory, and then used laser-directed energy deposition to build a joint containing two intermediate compositions.",
  "The graded joint avoided the brittle islands and cracking seen in a direct joint. It still contained some pores and niobium oxide, and one transition region was softer than GRCop42.",
  "The study provides a practical way to design a path between difficult-to-join metals. Tensile strength, thermal conductivity, process reliability, and component-scale performance still need to be tested.",
] as const;

export const studentOverview = [
  "The study addresses the thermodynamic and solidification barriers to joining precipitation-strengthened Inconel 718 with high-conductivity GRCop42. Direct liquid-state joining can cross a miscibility gap and form brittle Cu-deprived regions or solidification cracks.",
  "Functionally graded combustion-chamber structures could place high-temperature strength and thermal conductivity where each is needed. Their performance depends on producing interfaces without brittle phases, cracks, or unacceptable defects.",
  "CALPHAD calculations sampled the Inconel 718–Ni–GRCop42 and Ni–Cu–GRCop42 composition spaces. The researchers screened 48 arc-melted alloys, selected two transition compositions, fabricated direct and graded LDED joints, and characterized composition, microstructure, phases, grains, and hardness.",
  "The transition path avoided the brittle islands and cracking found in the direct bimetallic joint. Epitaxial grain growth continued across the graded interfaces, although transition 1 contained porosity, GRCop42 contained NbO, and transition 2 had the lowest measured hardness.",
  "The work demonstrates a thermodynamics-guided strategy for navigating composition space, not a fully qualified component. Mechanical testing, thermal-conductivity measurements, defect reduction, and application-scale validation remain necessary.",
] as const;

export const publicSections = [
  {
    id: "introduction",
    number: "1",
    title: "Introduction",
    paragraphs: [
      "Advanced components often need different material properties in different places. Inconel 718 provides strength at high temperatures, while GRCop42 conducts heat efficiently. A gradual transition between them could provide both benefits in one part.",
      "The difficulty appears when the metals melt and mix. Certain intermediate mixtures separate into copper-rich and copper-poor liquids. As they cool, brittle regions can form and cracks can develop. The study asks whether a carefully designed sequence of mixtures can avoid those unsafe compositions.",
    ],
  },
  {
    id: "methods",
    number: "2",
    title: "Experimental methodology",
    paragraphs: [
      "The researchers first used thermodynamic software to predict which phases would form across many possible mixtures. They then created 48 selected samples by arc melting and examined them for cracks, brittle structures, and changes in hardness.",
      "Based on those results, they chose two intermediate mixtures. A laser-directed deposition system built both a direct Inconel 718–GRCop42 joint and a graded joint containing the two transitions. Microscopy, X-ray measurements, chemical mapping, grain imaging, and hardness tests were used to compare them.",
    ],
  },
  {
    id: "results",
    number: "3",
    title: "Results and discussion",
    paragraphs: [
      "The calculations and arc-melted samples identified a route through composition space that avoided the combinations most likely to crack or form brittle phases. The two selected transitions acted as stepping stones between the original alloys.",
      "The direct joint contained brittle islands near the interface. The graded joint did not show those islands or associated cracking, and its grains grew continuously across the interfaces. However, pores appeared in the first transition, niobium oxide appeared in GRCop42, and the second transition was the softest measured region.",
    ],
  },
  {
    id: "conclusion",
    number: "4",
    title: "Conclusion",
    paragraphs: [
      "Combining predictions with experiments allowed the researchers to design a graded path that overcame an important barrier to joining Inconel 718 and GRCop42.",
      "This is a promising materials-design framework, but it is not yet proof of a production-ready component. Future work must reduce defects and measure mechanical strength, heat transport, and performance under realistic operating conditions.",
    ],
  },
] as const;

export const studentSections = [
  {
    id: "introduction",
    number: "1",
    title: "Introduction",
    paragraphs: [
      "Inconel 718 is a precipitation-strengthened nickel superalloy used for high-temperature strength, whereas GRCop42 is a copper alloy strengthened by Cr₂Nb precipitates and designed for high thermal conductivity. A functionally graded joint could distribute these properties spatially within a combustion-chamber structure.",
      "Liquid-state joining creates intermediate compositions through melting, dilution, and fluid flow. In parts of this alloy system, a liquid miscibility gap separates copper-rich and copper-deprived liquids. The copper-deprived liquid may solidify as brittle islands, while other compositions are vulnerable to solidification cracking.",
    ],
  },
  {
    id: "methods",
    number: "2",
    title: "Experimental methodology",
    paragraphs: [
      "CALPHAD modeling evaluated equilibrium phase fractions across nearly two million temperature–composition points in two pseudo-ternary systems: Inconel 718–Ni–GRCop42 and Ni–Cu–GRCop42. Forty-eight arc-melted compositions provided experimental evidence about solidification paths, cracking, microstructure, and hardness.",
      "The resulting map guided selection of two transition compositions. Powder laser-directed energy deposition fabricated a direct bimetallic reference and a graded specimen containing ten layers of each transition followed by six GRCop42 layers. Optical microscopy, SEM-EDS, EBSD, XRD, composition scans, and Vickers microhardness characterized the joints.",
    ],
  },
  {
    id: "results",
    number: "3",
    title: "Results and discussion",
    paragraphs: [
      "Modeling and arc-melt experiments distinguished three solidification paths and identified regions associated with brittle phases or cracks. The chosen path moved from Inconel 718 through a 40 wt% Ni–40 wt% Cu–20 wt% GRCop42 transition and then a 40 wt% Cu–60 wt% GRCop42 transition.",
      "The direct joint showed copper-deprived brittle islands, whereas the graded joint avoided those features and maintained epitaxial grain growth across all interfaces. Transition 1 nevertheless contained approximately 100 µm pores, and agglomerated NbO was observed in the GRCop42 region.",
      "The hardness profile did not show the sharp local increase associated with brittle islands. Transition 2 averaged 12.7% lower microhardness than GRCop42 and was the weakest measured region, showing that phase avoidance alone does not establish application readiness.",
    ],
  },
  {
    id: "conclusion",
    number: "4",
    title: "Conclusion",
    paragraphs: [
      "The study demonstrates how CALPHAD and targeted experiments can be combined to select a crack-free, brittle-phase-free route through a complex composition space and then implement it by additive manufacturing.",
      "The result addresses a thermodynamic joining barrier but does not yet validate structural or thermal performance. Tensile testing, thermal-conductivity measurements, process optimization, and component-scale studies are logical next steps.",
    ],
  },
] as const;

export const figures = [
  [1, 3, "Meltio M450 deposition head, bottom view showing laser exits, powder nozzles and wire nozzle, and a schematic during powder deposition."],
  [2, 4, "Deposition sequences for the direct bimetallic joint and the joint with transition compositions, plus a top view of the graded joint."],
  [3, 5, "Multi-component ternary phase diagrams showing phases predicted at the solidus and the proposed compositional path."],
  [4, 6, "Temperature–phase-volume-fraction diagrams and arc-melted micrographs for the three identified solidification paths."],
  [5, 7, "Microhardness maps of the Inconel 718–Ni–GRCop42 and Ni–Cu–GRCop42 multi-component ternary systems."],
  [6, 7, "SEM-EDS maps for three selected Cu–Ni–GRCop42 compositions."],
  [7, 8, "Ni and Cu EDS line scans across the graded Inconel 718–GRCop42 joint; red dashed lines show feedstock compositions."],
  [8, 8, "Optical micrographs of the direct Inconel 718–GRCop42 joint: (a) the joint and (b) an enlarged view of the island and peninsula."],
  [9, 8, "Optical micrographs of the graded Inconel 718–GRCop42 joint: (a) the full joint, (b–c) transition interfaces, and (d) niobium oxide in GRCop42."],
  [10, 9, "SEM-EDS maps of Cr₂Nb precipitates in transition 2 and GRCop42, and agglomerated NbO."],
  [11, 10, "EBSD crystal-orientation maps across the graded joint and its three composition interfaces."],
  [12, 10, "XRD patterns for deposited regions and powder feedstocks of all four compositions."],
  [13, 11, "Microhardness profiles of the graded and direct bimetallic joints; red lines show arc-melted composition hardness."],
] as const;

// The three extracted image files were saved out of article order. Keep the
// displayed figure number and caption tied to the paper, not the file suffix.
const extractedFigureImageNumber: Record<number, number> = { 7: 9, 8: 7, 9: 8 };
export const figureImageSource = (number: number) => `/figures/figure-${extractedFigureImageNumber[number] ?? number}.png`;

export const transparency = {
  funding: "United States Air Force award FA865023-2-5202, issued by the Air Force Research Laboratory.",
  competing: "The source reports that Somayeh Pasebani received financial support from the Air Force Research Laboratory and notes a patent pending; the other authors report no known competing interests or relationships.",
  data: "Data will be made available on request.",
  contributions: "Jakub Preis: writing—original draft, project administration, methodology, investigation, formal analysis. Stephanie B. Lawson: investigation. Nick Wannenmacher: resources, methodology, investigation. Somayeh Pasebani: writing—review & editing, conceptualization.",
  acknowledgements: "The authors acknowledge Mark Rice, Jason Schindler, Maria Wright, Peter Eschbach, and Donghua Xu. The paper states that its views do not necessarily reflect those of the Air Force Research Laboratory.",
};
