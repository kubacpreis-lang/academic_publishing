// Editable copy for the homepage cards, feature pages, and shared navigation.
export const featuredPaperHref = "/article/joining-inconel-718-grcop42";

export const features = [
  {
    slug: "adaptive-articles",
    title: "Adaptive articles",
    description: "One study, different starting points: a visual Public edition and the complete Researcher edition.",
    introduction: "Scientific research is, to a large extent, publicly funded. We believe one response to cuts to scientific funding is to make the research supported by taxpayers accessible and understandable to the public.",
    sections: [
      {
        title: "The Public Edition",
        text: "The Public edition includes a 60-second video summarizing the research question, approach, results, and remaining limitations. This short format can be shared on platforms such as TikTok and Instagram Reels to help research reach a wider audience.",
        listIntroduction: "The Public edition also answers five questions to help readers quickly understand the publication’s relevance, findings, and potential impact. Figure-based explanations are encouraged:",
        questions: ["What problem is being solved?", "Why is this problem relevant?", "What did the researchers do, and how?", "What were the results?", "What are the impacts and next steps?"],
        conclusion: "The goal is to make the science understandable without overstating what the study demonstrates.",
      },
      { title: "The Researcher Edition", text: "The Researcher edition contains the sections and scientific content found in a standard research paper, including the detailed methods, results, discussion, and references. It provides the depth researchers need to examine the evidence and evaluate the authors’ conclusions." },
    ],
    actions: [
      { label: "Explore the Public edition", suffix: "?view=public#question-problem" },
      { label: "Read the Researcher edition", suffix: "?view=researcher" },
    ],
  },
  {
    slug: "interactive-figures",
    title: "Interactive figures",
    description: "Inspect values, compare layers, and follow composition paths while keeping the original evidence close at hand.",
    introduction: "A scientific figure can invite exploration as well as communicate a result. Interactive controls help readers ask specific questions of the data without losing the context of the original figure.",
    sections: [
      { title: "Explore one layer at a time", text: "In Figure 3, ternary composition maps combine CALPHAD predictions, experimental outcomes, and a designed gradient path. Toggle the overlays to see how each kind of evidence informs the composition choice." },
      { title: "Inspect the evidence", text: "Figure 4 lets readers inspect phase fractions and identify confidently classified micrograph regions. Figure 5 connects composition to microhardness. Pointer, touch, and keyboard inspection make details available beyond a static legend." },
      { title: "Understand what a value represents", text: "Measured values and interpolated estimates serve different purposes. Figure 5 identifies that distinction and limits interpolation to its supported data region. Original-figure controls preserve a reference for comparison; interaction supports scientific interpretation rather than replacing it." },
    ],
    actions: [
      { label: "Explore Figure 3", suffix: "?view=researcher#figure-3" },
      { label: "Inspect Figure 4", suffix: "?view=researcher#figure-4" },
    ],
  },
  {
    slug: "open-review",
    title: "Open review and academic discussion",
    description: "Follow reviews, author responses, and discussions linked to the passages they concern.",
    introduction: "Peer review and the corresponding academic discussion are vital to ensuring the publication of high-quality research and helping subsequent researchers build on published work.",
    sections: [
      { title: "Read the exchange", text: "Visible reviews and author responses can show why a method was chosen, where an interpretation is disputed, and which questions remain open. In the Researcher edition, the peer-review section illustrates how that exchange might look." },
      { title: "Keep the passage in view", text: "Paragraph-linked discussions connect comments to the text they address. As a researcher scrolls through the paper, the right margin shows discussions associated with the visible paragraphs, keeping the conversation in context." },
      { title: "Know what is a demonstration", text: "The prototype’s example reviews and author responses are fictional demonstrations, not actual peer review or endorsements of the paper. This interface does not establish reviewer identities, provide a moderation service, or certify the scientific claims. Assess the underlying evidence and original publication." },
    ],
    actions: [
      { label: "Read the demonstration review exchange", suffix: "?view=researcher#peer-review" },
      { label: "Explore paragraph discussions", suffix: "?view=researcher#introduction" },
    ],
  },
] as const;
