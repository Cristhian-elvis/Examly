import type { AssessmentMode, Certification, Exam } from "../types";

interface AssessmentSetupProps {
  certifications: Certification[];
  exams: Exam[];
  certificationId: string;
  examId: string;
  mode: AssessmentMode;
  isStarting: boolean;
  onCertificationSelect: (id: string) => void;
  onExamSelect: (id: string) => void;
  onModeSelect: (mode: Exclude<AssessmentMode, "">) => void;
  onBack: () => void;
  onStart: () => void;
}

export function AssessmentSetup({ certifications, exams, certificationId, examId, mode, isStarting, onCertificationSelect, onExamSelect, onModeSelect, onBack, onStart }: AssessmentSetupProps) {
  const certification = certifications.find((item) => item.id === Number(certificationId));
  const exam = exams.find((item) => item.id === Number(examId));
  const context = <dl className="setup-context">{certification && <div><dt>Certification</dt><dd>{certification.code} — {certification.name}</dd></div>}{exam && <div><dt>Exam</dt><dd>{exam.title}</dd></div>}{mode && <div><dt>Mode</dt><dd>{mode}</dd></div>}</dl>;

  if (!certificationId) return <section className="assessment-setup"><span className="setup-step">Step 1 of 3</span><h1>Choose a certification</h1><p>Start by selecting the certification you want to prepare for.</p><label>Certification<select autoFocus value="" onChange={(event) => onCertificationSelect(event.target.value)}><option value="">Select a certification</option>{certifications.map((item) => <option key={item.id} value={item.id}>{item.code} — {item.name}</option>)}</select></label></section>;

  if (!examId) return <section className="assessment-setup"><span className="setup-step">Step 2 of 3</span><h1>Choose an exam</h1>{context}<p>Select the question set you want to attempt.</p><label>Exam<select autoFocus value="" onChange={(event) => onExamSelect(event.target.value)}><option value="">Select an exam</option>{exams.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><button className="setup-back" onClick={onBack}>← Back</button></section>;

  return <section className="assessment-setup"><span className="setup-step">Step 3 of 3</span><h1>Choose a mode</h1>{context}<p>Practice reveals feedback as you go. Exam reveals your score at the end.</p><label>Mode<select autoFocus value={mode} onChange={(event) => onModeSelect(event.target.value as Exclude<AssessmentMode, "">)}><option value="">Select a mode</option><option value="practice">Practice</option><option value="exam">Exam</option></select></label><div className="setup-actions"><button className="setup-back" onClick={onBack}>← Back</button>{mode && <button className="setup-start" disabled={isStarting} onClick={onStart}>{isStarting ? "Starting…" : "Start assessment →"}</button>}</div></section>;
}
