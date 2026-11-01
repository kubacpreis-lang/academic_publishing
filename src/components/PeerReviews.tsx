import { AlertCircle, CheckCircle2, MessageSquareReply } from "lucide-react";
import { responseDisclosure, reviewDisclosure, reviews } from "@/content/reviews";

export function PeerReviews() {
  return <section id="peer-review" className="reviews"><div className="section-eyebrow">Open evaluation</div><h2>Public peer review</h2>
    <div className="demo-disclosure"><AlertCircle /><div><b>{reviewDisclosure}</b><p>These examples were written for interface demonstration. They are not publisher records and do not represent the paper’s actual reviewers.</p></div></div>
    <div className="review-list">{reviews.map((review) => <article className="review-card" key={review.id}><header><div><span>Fictional demonstration</span><h3>{review.reviewer}</h3><p>{review.date}</p></div><b>{review.recommendation}</b></header><section><h4>Overall assessment</h4><p>{review.overall}</p></section><section><h4>Research strengths</h4><ul>{review.strengths.map((strength) => <li key={strength}><CheckCircle2 />{strength}</li>)}</ul></section><section><h4>Major comments and demonstration responses</h4>{review.majorComments.map((item, index) => <div className="review-exchange" key={item.comment}><div><span>Reviewer comment {index + 1}</span><p>{item.comment}</p></div><div className="author-response"><MessageSquareReply /><div><span>{responseDisclosure}</span><p>{item.response}</p></div></div></div>)}</section><div className="review-columns"><section><h4>Minor comments</h4><ul>{review.minorComments.map((comment) => <li key={comment}>{comment}</li>)}</ul></section><section><h4>Suggestions for improvement</h4><ul>{review.suggestions.map((suggestion) => <li key={suggestion}>{suggestion}</li>)}</ul></section></div></article>)}</div>
  </section>;
}
