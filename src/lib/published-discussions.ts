import snapshot from "@/content/published-discussions.json";

export type PublishedComment = {
  id: number;
  parentId: number | null;
  author: string;
  body: string;
  createdAt: string;
  articleId: string;
  readingMode: string;
  contextType: string;
  contextId: string;
  demoVerified: number;
};

export const commentsLockedMessage = "Commenting is currently closed. Existing discussions are read-only.";

export function publishedDiscussion(context: { articleId: string; readingMode: string; contextType: string; contextId?: string }): PublishedComment[] {
  return snapshot.filter((comment) => comment.articleId === context.articleId && comment.readingMode === context.readingMode && comment.contextType === context.contextType && (context.contextId === undefined || comment.contextId === context.contextId));
}
