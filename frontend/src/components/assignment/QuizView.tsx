import React from 'react';
import type { QuizQuestion, AssignmentSubmission } from '../../types';

interface QuizViewProps {
    questions: QuizQuestion[];
    answers: number[];
    setAnswers: React.Dispatch<React.SetStateAction<number[]>>;
    submitted: boolean;
    submission: AssignmentSubmission | null;
    isTeacher: boolean;
    showAnswerKey: boolean;
    handleSubmitQuiz: () => void;
}

export default function QuizView({
    questions,
    answers,
    setAnswers,
    submitted,
    submission,
    isTeacher,
    showAnswerKey,
    handleSubmitQuiz,
}: QuizViewProps) {
    const revealAnswers = submitted || (isTeacher && showAnswerKey);

    return (
        <div>
            {questions.map((q, qi) => (
                <div key={qi} className="card mb-3">
                    <div className="card-body">
                        <h6>Q{qi + 1}: {q.question}</h6>
                        {q.options.map((opt, oi) => {
                            let btnClass = 'btn btn-outline-secondary w-100 text-start mb-1';
                            if (revealAnswers) {
                                if (oi === q.correct) btnClass = 'btn btn-success w-100 text-start mb-1';
                                else if (submitted && oi === answers[qi] && oi !== q.correct) btnClass = 'btn btn-danger w-100 text-start mb-1';
                            } else if (answers[qi] === oi) {
                                btnClass = 'btn btn-primary w-100 text-start mb-1';
                            }
                            return (
                                <button
                                    key={oi}
                                    className={btnClass}
                                    onClick={() => {
                                        if (!submitted && !isTeacher) {
                                            const newAnswers = [...answers];
                                            newAnswers[qi] = oi;
                                            setAnswers(newAnswers);
                                        }
                                    }}
                                    disabled={submitted || isTeacher}
                                >
                                    {String.fromCharCode(65 + oi)}. {opt.replace(/^[A-Da-d][.):\s]+/, '')}
                                </button>
                            );
                        })}
                    </div>
                </div>
            ))}

            {!isTeacher && !submitted && (
                <button
                    className="btn btn-primary el-btn-gradient btn-lg w-100"
                    onClick={handleSubmitQuiz}
                    disabled={answers.includes(-1)}
                >
                    {answers.includes(-1)
                        ? `Answer all questions to submit (${answers.filter(a => a !== -1).length}/${questions.length})`
                        : 'Submit Quiz'}
                </button>
            )}

            {submitted && submission && (
                <div className="alert alert-info mt-3">
                    Your score: <strong>{submission.score}%</strong> ({Math.round((submission.score || 0) * questions.length / 100)}/{questions.length} correct)
                </div>
            )}
        </div>
    );
}
