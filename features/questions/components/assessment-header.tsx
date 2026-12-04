import type { AssessmentMode, Certification, Exam } from "../types";

interface AssessmentHeaderProps {
  certifications: Certification[];
  exams: Exam[];
  certificationId: string;
  examId: string;
  mode: Exclude<AssessmentMode, "">;
  questionIndex: number;
  totalQuestions: number;
  elapsedSeconds: number;
  onExit: () => void;
}

function formatElapsedTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((value) => value.toString().padStart(2, "0")).join(":");
}

export function AssessmentHeader({ certifications, exams, certificationId, examId, mode, questionIndex, totalQuestions, elapsedSeconds, onExit }: AssessmentHeaderProps) {
  const certification = certifications.find((item) => item.id === Number(certificationId));
  const exam = exams.find((item) => item.id === Number(examId));
  const progress = Math.round(((questionIndex + 1) / totalQuestions) * 100);

  return <header className="assessment-header assessment-started">
    <div className="assessment-summary">
      <div className="assessment-title">
        <span className="assessment-mode">{mode} assessment</span>
        <strong>{certification?.name}</strong>
        <span className="assessment-exam">{exam?.selectionMode === "blueprint" ? `${exam.title} · Random ${exam.totalQuestions}-question set` : exam?.title}</span>
      </div>
      <div className="assessment-progress"><span>Question {questionIndex + 1} / {totalQuestions}</span><div aria-label={`${progress}% complete`} className="progress-track"><span style={{ width: `${progress}%` }} /></div><span>{progress}%</span></div>
    </div>
    <div className="session-controls"><span className="session-timer" aria-label="Elapsed time">◷ {formatElapsedTime(elapsedSeconds)}</span><button className="session-exit" onClick={onExit}>Exit</button></div>
  </header>;
}
