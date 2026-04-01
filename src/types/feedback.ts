export const feedbackRatings = [
  "very_understood",
  "somewhat_helpful",
  "too_generic",
  "missed_the_point"
] as const;

export type FeedbackRating = (typeof feedbackRatings)[number];

export type FeedbackInput = {
  sessionId: string;
  rating: FeedbackRating;
  comment?: string;
};

export type FeedbackRecord = FeedbackInput & {
  id: string;
  createdAt: string;
};
