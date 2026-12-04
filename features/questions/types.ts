export interface Answer {
  id: number;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: number;
  prompt: string;
  type: string;
  skill: string;
  explanation: string | null;
  answers: Answer[];
}

export interface Certification {
  id: number;
  name: string;
  code: string;
}

export interface Source {
  id: number;
  name: string;
}
export interface Exam { id: number; title: string; totalQuestions: number | null; selectionMode: string; }

export type AssessmentMode = "" | "practice" | "exam";

export interface SavedSelection {
  certificationId: string;
  examId: string;
  mode: Exclude<AssessmentMode, "">;
}
