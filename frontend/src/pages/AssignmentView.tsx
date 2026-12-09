import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Assignment, AssignmentSubmission, QuizQuestion, Flashcard } from '../types';
import QuizEditForm from '../components/assignment/QuizEditForm';
import FlashcardEditForm from '../components/assignment/FlashcardEditForm';
import QuizView from '../components/assignment/QuizView';
import FlashcardView from '../components/assignment/FlashcardView';
import StudentScoresTable from '../components/assignment/StudentScoresTable';

export default function AssignmentView() {
    const { id } = useParams<{ id: string }>();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [assignment, setAssignment] = useState<Assignment | null>(null);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState<number[]>([]);
    const [submitted, setSubmitted] = useState(false);
    const [submission, setSubmission] = useState<AssignmentSubmission | null>(null);
    const [showAnswerKey, setShowAnswerKey] = useState(false);
    const [allSubmissions, setAllSubmissions] = useState<AssignmentSubmission[]>([]);

    // Editing state
    const [editMode, setEditMode] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [editQuestions, setEditQuestions] = useState<QuizQuestion[]>([]);
    const [editCards, setEditCards] = useState<Flashcard[]>([]);
    const [editDeadline, setEditDeadline] = useState('');
    const [saving, setSaving] = useState(false);

    const isTeacher = user?.user_type === 'teacher';
    const isOwner = isTeacher && assignment?.created_by === user?.id;

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await client.get(`/assignments/${id}/`);
                setAssignment(res.data);
                if (res.data.assignment_type === 'quiz') {
                    setAnswers(new Array(res.data.content.questions?.length || 0).fill(-1));
                }
                const subRes = await client.get(`/assignment-submissions/?assignment=${id}`);
                const subs = Array.isArray(subRes.data) ? subRes.data : (subRes.data.results || []);
                if (user?.user_type === 'student') {
                    if (subs.length > 0) {
                        setSubmission(subs[0]);
                        setAnswers(subs[0].answers);
                        setSubmitted(true);
                    }
                } else if (user?.user_type === 'teacher') {
                    setAllSubmissions(subs);
                }
            } catch { /* ignore */ }
            setLoading(false);
        };
        fetchData();
    }, [id, user]);

    const handleSubmitQuiz = async () => {
        try {
            const res = await client.post('/assignment-submissions/', {
                assignment: Number(id),
                answers,
            });
            setSubmission(res.data);
            setSubmitted(true);
        } catch { /* ignore */ }
    };

    const handleDelete = async () => {
        if (!window.confirm('Are you sure you want to delete this assignment? This cannot be undone.')) return;
        try {
            await client.delete(`/assignments/${id}/`);
            navigate(-1);
        } catch { /* ignore */ }
    };

    const startEdit = () => {
        if (!assignment) return;
        setEditTitle(assignment.title);
        setEditQuestions(JSON.parse(JSON.stringify(assignment.content.questions || [])));
        setEditCards(JSON.parse(JSON.stringify(assignment.content.cards || [])));
        setEditDeadline(assignment.deadline ? new Date(assignment.deadline).toISOString().slice(0, 16) : '');
        setEditMode(true);
    };

    const cancelEdit = () => {
        setEditMode(false);
    };

    const handleSaveEdit = async () => {
        if (!assignment) return;
        setSaving(true);
        const content = assignment.assignment_type === 'quiz'
            ? { questions: editQuestions }
            : { cards: editCards };
        try {
            const res = await client.patch(`/assignments/${id}/`, {
                title: editTitle,
                content,
                deadline: editDeadline ? new Date(editDeadline).toISOString() : null,
            });
            setAssignment(res.data);
            setEditMode(false);
        } catch { /* ignore */ }
        setSaving(false);
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border"></div></div>;
    if (!assignment) return <div className="text-center mt-5"><h4>Assignment not found</h4></div>;

    const questions = assignment.content.questions || [];
    const cards = assignment.content.cards || [];

    return (
        <div className="mt-3" style={{ maxWidth: 800, margin: '0 auto' }}>
            <button className="btn btn-sm btn-outline-secondary mb-3" onClick={() => navigate(-1)}>&larr; Back</button>

            {/* Title */}
            {editMode ? (
                <>
                    <input className="form-control form-control-lg mb-2" value={editTitle} onChange={e => setEditTitle(e.target.value)} />
                    <div className="mb-2">
                        <label className="form-label small mb-0">Deadline (optional)</label>
                        <input type="datetime-local" className="form-control" value={editDeadline} onChange={e => setEditDeadline(e.target.value)} />
                    </div>
                </>
            ) : (
                <div className="d-flex align-items-center gap-2 mb-1">
                    <h4 className="mb-0">{assignment.title}</h4>
                    {isOwner && (
                        <>
                            <button className="btn btn-sm btn-outline-secondary" onClick={startEdit}>Edit</button>
                            <button className="btn btn-sm btn-outline-danger" onClick={handleDelete}>Delete</button>
                        </>
                    )}
                </div>
            )}
            <p className="text-muted">
                {assignment.assignment_type === 'quiz' ? 'Quiz' : 'Flashcards'} &middot; {assignment.course_title}
            </p>
            {!editMode && assignment.deadline && (
                <p className="text-warning mb-3">
                    <strong>Deadline:</strong> {new Date(assignment.deadline).toLocaleString()}
                </p>
            )}

            {/* ===== EDIT MODE: Quiz ===== */}
            {editMode && assignment.assignment_type === 'quiz' && (
                <QuizEditForm
                    questions={editQuestions}
                    setQuestions={setEditQuestions}
                    onSave={handleSaveEdit}
                    onCancel={cancelEdit}
                    saving={saving}
                />
            )}

            {/* ===== EDIT MODE: Flashcards ===== */}
            {editMode && assignment.assignment_type === 'flashcard' && (
                <FlashcardEditForm
                    cards={editCards}
                    setCards={setEditCards}
                    onSave={handleSaveEdit}
                    onCancel={cancelEdit}
                    saving={saving}
                />
            )}

            {/* ===== VIEW MODE: Quiz ===== */}
            {!editMode && assignment.assignment_type === 'quiz' && (
                <div>
                    {isTeacher && (
                        <div className="d-flex align-items-center gap-2 mb-3">
                            <button
                                className={`btn btn-sm ${showAnswerKey ? 'btn-warning' : 'btn-outline-warning'}`}
                                onClick={() => setShowAnswerKey(!showAnswerKey)}
                            >
                                {showAnswerKey ? 'Hide Answer Key' : 'Show Answer Key'}
                            </button>
                            <span className="text-muted small">Submissions: {assignment.submission_count}</span>
                        </div>
                    )}

                    <QuizView
                        questions={questions}
                        answers={answers}
                        setAnswers={setAnswers}
                        submitted={submitted}
                        submission={submission}
                        isTeacher={isTeacher}
                        showAnswerKey={showAnswerKey}
                        handleSubmitQuiz={handleSubmitQuiz}
                    />

                    {isTeacher && (
                        <StudentScoresTable submissions={allSubmissions} />
                    )}
                </div>
            )}

            {/* ===== VIEW MODE: Flashcards ===== */}
            {!editMode && assignment.assignment_type === 'flashcard' && (
                <FlashcardView cards={cards} />
            )}
        </div>
    );
}
