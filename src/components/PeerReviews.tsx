import { AlertCircle, MessageSquareReply } from "lucide-react";
import { reviewDisclosure, reviews } from "@/content/reviews";

export function PeerReviews() {
  return <section id="peer-review" className="reviews">
    <div className="section-eyebrow">Open evaluation</div><h2>Public peer review</h2>
    <PeerReviewContent />
  </section>;
}

export function PeerReviewContent() {
  return <>
    <div className="demo-disclosure"><AlertCircle /><div><b>{reviewDisclosure}</b><p>This review and the author responses are fictional demonstrations, not publisher records or the paper’s actual review history.</p></div></div>
    <div className="review-list">{reviews.map((review) => <article className="review-card" key={review.id}>
      <header><div><span>Fictional demonstration</span><h3>{review.reviewer}</h3></div><b>{review.recommendation}</b></header>
      <section><h4>Overall assessment</h4><p>{review.overall}</p></section>
      <ol className="review-comments">{review.comments.map((item) => <li className="review-exchange" key={item.comment}>
        <p>{item.comment}</p>
        <div className="author-response"><MessageSquareReply /><div><span>Author response</span>{item.response.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div></div>
      </li>)}</ol>
    </article>)}</div>
  </>;
}
