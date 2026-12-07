import Link from "next/link";
import { featuredPaperHref } from "@/content/features";
import { DiscussionPreview } from "./DiscussionPreview";
import { PeerReviewContent } from "./PeerReviews";
import capture from "../../public/media/review-discussion/capture.json";

export function ReviewFeatureSections() {
  return <div className="feature-page-sections review-feature-sections">
    <section aria-labelledby="open-peer-review-title">
      <h2 id="open-peer-review-title">Open peer review</h2>
      <p>Peer review is a critical part of scientific communication, helping assess the quality and reliability of published information. Traditionally, review exchanges have often been kept separate from the published article. Publishing these exchanges alongside the research allows readers to see how the discussion surrounding a manuscript evolved. At NPI, we believe open peer review gives readers further insight into the research and encourages high-quality reviews.</p>
      <p>We are not alone: journals such as <a href="https://www.nature.com/ncomms/editorial-policies/peer-review">Nature Communications</a> already publish peer-review material. However, these exchanges may be presented in a supplementary file, requiring readers to leave the main article to consult them. NPI integrates the review exchange directly into the article, near its end, making it easier to discover and read.</p>
      <PeerReviewContent />
      <Link className="text-link" href={`${featuredPaperHref}?view=researcher#peer-review`}>Explore the in-article peer-review demonstration →</Link>
    </section>
    <section aria-labelledby="academic-discussion-title">
      <h2 id="academic-discussion-title">Academic discussion</h2>
      <p>At NPI, we believe a publication should be a living document that supports conversation between researchers. Follow-up questions are often handled through private emails to authors. While these exchanges can be valuable, they leave other readers outside the conversation.</p>
      <p>NPI provides a shared comment section in both the public and researcher view where readers can ask clarifying questions and readers can follow the discussion. This brings questions and responses into a public academic conversation rather than leaving them in separate email threads. For the researcher article version, the comments appear on the right hand side. For the public view, the comments appear at the bottom of the article.</p>
      <p>Our intended model requires a verified institutional or professional email address to contribute, encouraging accountability while keeping discussions accessible to readers.</p>
      <DiscussionPreview />
      <Link className="text-link" href={`${featuredPaperHref}?view=researcher#${capture.paragraphId}`}>Explore paragraph discussions in the featured paper →</Link>
    </section>
  </div>;
}
