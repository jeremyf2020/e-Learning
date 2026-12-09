import React from 'react';
import type { QuizQuestion } from '../../types';

interface QuizEditFormProps {
    questions: QuizQuestion[];
    setQuestions: React.Dispatch<React.SetStateAction<QuizQuestion[]>>;
    onSave: () => void;
    onCancel: () => void;
    saving: boolean;
}

export default function QuizEditForm({ questions, setQuestions, onSave, onCancel, saving }: QuizEditFormProps) {
    const updateQuestion = (qi: number, field: string, value: string) => {
        const updated = [...questions];
        (updated[qi] as any)[field] = value;
        setQuestions(updated);
    };

    const updateOption = (qi: number, oi: number, value: string) => {
        const updated = [...questions];
        updated[qi].options[oi] = value;
        setQuestions(updated);
    };

    const setCorrectAnswer = (qi: number, oi: number) => {
        const updated = [...questions];
        updated[qi].correct = oi;
        setQuestions(updated);
    };

    const removeQuestion = (qi: number) => {
        setQuestions(questions.filter((_, i) => i !== qi));
    };

    const addQuestion = () => {
        setQuestions([...questions, { question: '', options: ['', '', '', ''], correct: 0 }]);
    };

    return (
        <div>
            {questions.map((q, qi) => (
                <div key={qi} className="card mb-3">
                    <div className="card-body">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                            <strong>Q{qi + 1}</strong>
                            <button className="btn btn-sm btn-outline-danger" onClick={() => removeQuestion(qi)}>Remove</button>
                        </div>
                        <input
                            className="form-control mb-2"
                            placeholder="Question text"
                            value={q.question}
                            onChange={e => updateQuestion(qi, 'question', e.target.value)}
                        />
                        {q.options.map((opt, oi) => (
                            <div key={oi} className="input-group mb-1">
                                <div className="input-group-text">
                                    <input
                                        type="radio"
                                        name={`correct-${qi}`}
                                        checked={q.correct === oi}
                                        onChange={() => setCorrectAnswer(qi, oi)}
                                        title="Mark as correct answer"
                                    />
                                </div>
                                <span className="input-group-text">{String.fromCharCode(65 + oi)}</span>
                                <input
                                    className="form-control"
                                    placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                                    value={opt}
                                    onChange={e => updateOption(qi, oi, e.target.value)}
                                />
                            </div>
                        ))}
                        <small className="text-muted">Select the radio button next to the correct answer</small>
                    </div>
                </div>
            ))}
            <button className="btn btn-outline-primary mb-3" onClick={addQuestion}>+ Add Question</button>
            <div className="d-flex gap-2 mb-3">
                <button className="btn btn-success" onClick={onSave} disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
            </div>
        </div>
    );
}
