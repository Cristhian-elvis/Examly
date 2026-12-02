export interface AttemptResponse {
  questionId: number;
  selectedAnswerIds: number[];
}

export interface CreateAttemptRequest {
  examId: number;
  mode: "practice" | "exam";
  durationSeconds: number;
  responses: AttemptResponse[];
}

export interface AttemptHistoryItem {
  id: number;
  examId: number;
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
