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

export const publicSections = [
  { id: "public-problem", title: "Why join these two metals?", body: "Rocket combustion chambers and similar high-temperature hardware need different properties in different places. Inconel 718 stays strong when hot; the copper-based alloy GRCop42 moves heat away efficiently. Joining them could produce a component that benefits from both." },
  { id: "public-challenge", title: "The hidden problem at the boundary", body: "When the two alloys are melted directly together, they do not always mix uniformly. Some intermediate mixtures can separate into distinct liquids and later form hard, brittle regions. Those regions can crack as the material cools." },
  { id: "public-approach", title: "What the researchers did", body: "The team used thermodynamic calculations to map potentially safe and unsafe mixtures. They tested 48 selected compositions by arc melting, examined their microstructures, and measured hardness. They then built a real joint by laser-directed energy deposition using two intermediate mixtures as stepping stones between the alloys." },
  { id: "public-result", title: "What they found", body: "The graded joint avoided the brittle phases and cracking found in a direct Inconel 718–GRCop42 joint. The first transition contained 40 wt% Cu, 20 wt% GRCop42, and 40 wt% Ni; the second contained 40 wt% Cu and 60 wt% GRCop42." },
  { id: "public-caveat", title: "What comes next", body: "The result solves one important metallurgical barrier, but it is not a finished component qualification. The authors still observed porosity and niobium oxide, and identified the second transition as the weakest region. Thermal-conductivity and tensile testing were left for future work." },
] as const;

export const studentSections = [
  { id: "student-context", title: "A functionally graded materials problem", body: "Inconel 718 is a precipitation-strengthened Ni-based superalloy; GRCop42 is a Cu-based alloy strengthened by Cr₂Nb precipitates. A graded joint aims to vary composition spatially so that high-temperature strength and thermal transport can coexist in one deposited component." },
  { id: "student-thermo", title: "Why direct joining can fail", body: "Liquid-state processing creates intermediate compositions through remelting and Marangoni flow. Within portions of this system, a liquid miscibility gap separates Cu-rich and Cu-deprived liquids. The Cu-deprived liquid can solidify into brittle islands, while other compositions are susceptible to solidification cracking." },
  { id: "student-design", title: "How the path was designed", body: "CALPHAD calculations sampled nearly two million temperature–composition points across Inconel 718–Ni–GRCop42 and Ni–Cu–GRCop42 pseudo-ternary systems. Forty-eight arc-melted compositions supplied experimental crack, phase, and hardness screens. A path through experimentally supported crack-free, brittle-phase-free composition space was then selected." },
  { id: "student-build", title: "Fabrication and validation", body: "Powder laser-directed energy deposition built both a direct bimetallic reference and a graded specimen. The graded specimen placed ten layers of transition 1 and ten layers of transition 2 between Inconel 718 and six layers of GRCop42. Optical microscopy, SEM-EDS, EBSD, XRD, and microhardness profiling evaluated the result." },
  { id: "student-reading", title: "Interpreting the result", body: "The graded specimen showed continuous epitaxial growth and no local hardness spike associated with brittle islands. Transition 2 averaged 12.7% lower microhardness than GRCop42 and was the weakest measured region. The remaining porosity and NbO defects mean that avoiding brittle phases is necessary, but not sufficient, for application readiness." },
] as const;

export const figures = [
  [1, 3, "Meltio M450 deposition head, bottom view showing laser exits, powder nozzles and wire nozzle, and a schematic during powder deposition."],
  [2, 4, "Deposition sequences for the direct bimetallic joint and the joint with transition compositions, plus a top view of the graded joint."],
  [3, 5, "Multi-component ternary phase diagrams showing phases predicted at the solidus and the proposed compositional path."],
  [4, 6, "Temperature–phase-volume-fraction diagrams and arc-melted micrographs for the three identified solidification paths."],
  [5, 7, "Microhardness maps of the Inconel 718–Ni–GRCop42 and Ni–Cu–GRCop42 multi-component ternary systems."],
  [6, 7, "SEM-EDS maps for three selected Cu–Ni–GRCop42 compositions."],
  [7, 8, "EDS line scan of the graded Inconel 718–GRCop42 joint; dashed lines show feedstock compositions."],
  [8, 8, "Optical micrographs of the direct bimetallic joint and brittle islands above its interface."],
  [9, 8, "Optical micrographs of the graded joint, its interfaces, and agglomerated NbO in GRCop42."],
  [10, 9, "SEM-EDS maps of Cr₂Nb precipitates in transition 2 and GRCop42, and agglomerated NbO."],
  [11, 10, "EBSD crystal-orientation maps across the graded joint and its three composition interfaces."],
  [12, 10, "XRD patterns for deposited regions and powder feedstocks of all four compositions."],
  [13, 11, "Microhardness profiles of the graded and direct bimetallic joints; red lines show arc-melted composition hardness."],
] as const;

export const transparency = {
  funding: "United States Air Force award FA865023-2-5202, issued by the Air Force Research Laboratory.",
  competing: "The source reports that Somayeh Pasebani received financial support from the Air Force Research Laboratory and notes a patent pending; the other authors report no known competing interests or relationships.",
  data: "Data will be made available on request.",
  contributions: "Jakub Preis: writing—original draft, project administration, methodology, investigation, formal analysis. Stephanie B. Lawson: investigation. Nick Wannenmacher: resources, methodology, investigation. Somayeh Pasebani: writing—review & editing, conceptualization.",
  acknowledgements: "The authors acknowledge Mark Rice, Jason Schindler, Maria Wright, Peter Eschbach, and Donghua Xu. The paper states that its views do not necessarily reflect those of the Air Force Research Laboratory.",
};
