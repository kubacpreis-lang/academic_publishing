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
        text: "The Public edition includes a brief narrated video summarizing the research question, approach, results, and remaining limitations. This short format can be shared on platforms such as TikTok and Instagram Reels to help research reach a wider audience.",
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
    introduction: "Researchers commonly read journal publications on digital devices such as computers and tablets. Yet many articles are still presented as PDFs with static figures. At NPI, we believe scientific publications should take advantage of the devices readers already use. NPI retains access to the original PDF while using the HTML article to offer interactive figures that help readers explore and understand the evidence.",
    additionalIntroduction: "We are still developing guidelines for interactive figures, but several approaches appear particularly useful for visual scientific communication. The appropriate interaction depends on the original figure and the information it communicates. We present these approaches below.",
    sections: [
      { title: "Visual data that changes over time — annotated videos", text: "Time-dependent observations are often presented as a series of still images taken at selected timestamps. Integrating the original video into the publication allows readers to follow changes continuously and understand how the process unfolds. Carefully placed annotations can identify important events without obscuring the underlying evidence." },
      { title: "Multipart figures — individual panels", text: "Multipart figures often combine several photographs, diagrams, or plots into panels labeled (a), (b), and (c). Presenting these panels individually allows readers to examine each one at a useful size and move between them using arrows. Selecting a reference such as Figure 1(b) should open panel (b) directly rather than requiring readers to search through the complete figure." },
      { title: "Numerical data — selecting and inspecting information", text: "Figures containing several datasets or overlays can let readers choose which information to display, reducing visual overlap. Hovering, focusing, or tapping a data point or region can reveal its identity, supported values, and relevant context. This can reduce unnecessary legend clutter while keeping the information needed to interpret the figure available." },
      { title: "Images — identifying regions through interaction", text: "Images containing distinct features or regions can provide additional information when readers point at a feature, focus an inspection control, or tap the image. This helps readers connect the visible microstructure to its interpretation while keeping the original image unobscured." },
      { title: "Related figures — interconnected evidence", text: "Information in one figure often corresponds to a feature or measurement in another. Connecting these figures allows readers to move directly from a composition or data point to the corresponding evidence, helping them understand the relationship between the results." },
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
