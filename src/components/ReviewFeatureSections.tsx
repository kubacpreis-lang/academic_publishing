import Link from "next/link";
import { featuredPaperHref, siteText } from "@/content/features";
import { RichText } from "./RichText";
import { DiscussionPreview } from "./DiscussionPreview";
import { PeerReviewContent } from "./PeerReviews";
import capture from "../../public/media/review-discussion/capture.json";

export function ReviewFeatureSections() {
  const text = siteText.featureOpenReview;
  return <div className="feature-page-sections review-feature-sections">
    <section aria-labelledby="open-peer-review-title">
      <h2 id="open-peer-review-title">{text.peerReviewHeading}</h2>
      <RichText text={text.peerReviewText} />
      <PeerReviewContent />
      <Link className="text-link" href={`${featuredPaperHref}?view=researcher#peer-review`}>{text.peerReviewLink}</Link>
    </section>
    <section aria-labelledby="academic-discussion-title">
      <h2 id="academic-discussion-title">{text.discussionHeading}</h2>
      <RichText text={text.discussionText} />
      <DiscussionPreview />
      <Link className="text-link" href={`${featuredPaperHref}?view=researcher#${capture.paragraphId}`}>{text.discussionLink}</Link>
    </section>
  </div>;
}
