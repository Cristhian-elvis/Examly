export interface AttemptResponse {
  questionId: number;
  selectedAnswerIds: number[];
}

export interface StartAttemptRequest {
  certificationId: number;
  sourceId: number | null;
  mode: "practice" | "exam";
}

export interface CompleteAttemptRequest {
  attemptId: number;
  durationSeconds: number;
  responses: AttemptResponse[];
}

export interface AttemptHistoryItem {
  id: number;
  examTitle: string;
  certificationCode: string;
  certificationName: string;
  mode: "practice" | "exam";
  completedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
}

export interface AttemptReviewAnswer {
  id: number;
  text: string;
  isCorrect: boolean;
}

export interface AttemptReviewQuestion {
  id: number;
  prompt: string;
  skill: string;
  explanation: string | null;
  answers: AttemptReviewAnswer[];
  selectedAnswerIds: number[];
  isCorrect: boolean;
}

export interface AttemptReview {
  attempt: AttemptHistoryItem;
  questions: AttemptReviewQuestion[];
}
