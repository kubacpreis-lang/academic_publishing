import Link from "next/link";
import { featuredPaperHref } from "@/content/features";
import { DiscussionPreview } from "./DiscussionPreview";

export function ReviewFeatureSections() {
  return <div className="feature-page-sections review-feature-sections">
    <section aria-labelledby="open-peer-review-title">
      <h2 id="open-peer-review-title">Open peer review</h2>
      <p>Keep the review exchange close to the evidence it examines, so readers can follow both the reviewer’s question and the author’s response.</p>
      <p className="feature-demo-disclosure"><strong>Fictional demonstration:</strong> these reviews and author responses illustrate the interface. They are not the paper’s actual peer-review record and were not written or approved by its authors or reviewers.</p>
      <figure className="review-feature-image"><img src="/media/review-discussion/peer-review.png" alt="Excerpt from the Researcher edition’s Public peer review section, including its fictional-review disclosure, Demonstration Reviewer 1, a methodological question, and the demonstration author response." width="712" height="543" /><figcaption>Selected excerpts from the existing in-article review section; intervening material is omitted for readability. The demonstration disclosures are retained. <a href="/media/review-discussion/peer-review.png">Open the screenshot at full size</a>.</figcaption></figure>
      <Link className="text-link" href={`${featuredPaperHref}?view=researcher#peer-review`}>Explore the in-article peer-review demonstration →</Link>
    </section>
    <section aria-labelledby="academic-discussion-title">
      <h2 id="academic-discussion-title">Academic discussion</h2>
      <p>Connect each question to the passage it concerns. This preview follows article paragraphs and their associated right-margin discussions while the reader scrolls.</p>
      <DiscussionPreview />
      <Link className="text-link" href={`${featuredPaperHref}?view=researcher#paragraph-introduction-4`}>Explore paragraph discussions in the featured paper →</Link>
    </section>
  </div>;
}
