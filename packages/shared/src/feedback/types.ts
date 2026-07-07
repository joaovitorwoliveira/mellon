export type FeedbackType = 'feature' | 'improvement' | 'bug';

export type SubmitFeedbackRequest = {
  type: FeedbackType;
  message: string;
};
