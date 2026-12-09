import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Course, CourseMaterial, Enrollment, Feedback, Assignment } from '../types';
import MaterialUploadForm from '../components/course/MaterialUploadForm';
import AssignmentGeneratorForm from '../components/course/AssignmentGeneratorForm';
import FeedbackForm from '../components/course/FeedbackForm';
import StudentListPanel from '../components/course/StudentListPanel';

export default function CourseDetail() {
    const { id } = useParams<{ id: string }>();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [course, setCourse] = useState<Course | null>(null);
    const [materials, setMaterials] = useState<CourseMaterial[]>([]);
    const [students, setStudents] = useState<Enrollment[]>([]);
    const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
    const [loading, setLoading] = useState(true);

    // Upload material form
    const [showUpload, setShowUpload] = useState(false);

    // Assignments
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [showGenerate, setShowGenerate] = useState(false);

    // Feedback form
    const [showFeedback, setShowFeedback] = useState(false);

    const isOwner = course?.teacher === user?.id;

    useEffect(() => {
        const fetchData = async () => {
            try {
                const courseRes = await client.get(`/courses/${id}/`);
                setCourse(courseRes.data);

                const [matRes, fbRes, assignRes] = await Promise.all([
                    client.get(`/courses/${id}/materials/`).catch(() => ({ data: [] })),
                    client.get(`/feedback/?course=${id}`).catch(() => ({ data: [] })),
                    client.get(`/assignments/?course=${id}`).catch(() => ({ data: [] })),
                ]);
                setMaterials(matRes.data);
                setFeedbacks(Array.isArray(fbRes.data) ? fbRes.data : (fbRes.data.results || []));
                setAssignments(Array.isArray(assignRes.data) ? assignRes.data : (assignRes.data.results || []));

                // Teachers and enrolled students can view the student list
                try {
                    const studRes = await client.get(`/courses/${id}/students/`);
                    setStudents(studRes.data);
                } catch { /* not authorized to view students */ }
            } catch { /* ignore */ }
            setLoading(false);
        };
        fetchData();
    }, [id, user]);

    const handleMaterialUploaded = async () => {
        const matRes = await client.get(`/courses/${id}/materials/`);
        setMaterials(matRes.data);
        setShowUpload(false);
    };

    const handleAssignmentGenerated = async () => {
        const res = await client.get(`/assignments/?course=${id}`);
        setAssignments(Array.isArray(res.data) ? res.data : (res.data.results || []));
        setShowGenerate(false);
    };

    const handleFeedbackSubmitted = async () => {
        const fbRes = await client.get(`/feedback/?course=${id}`);
        setFeedbacks(Array.isArray(fbRes.data) ? fbRes.data : (fbRes.data.results || []));
        setShowFeedback(false);
    };

    const handleDeleteCourse = async () => {
        if (!window.confirm('Are you sure you want to delete this course? All materials, assignments, enrollments and feedback will be permanently removed.')) return;
        try {
            await client.delete(`/courses/${id}/`);
            navigate('/');
        } catch { /* ignore */ }
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border"></div></div>;
    if (!course) return <div className="text-center mt-5"><h4>Course not found</h4></div>;

    const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || '';
    // const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8080';

    return (
        <div className="mt-3">
            <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                    <h3>{course.code} - {course.title}</h3>
                    <p className="text-muted">by <Link to={`/profile/${course.teacher_name}`}>{course.teacher_name}</Link></p>
                    <p>{course.description}</p>
                    {course.average_rating && (
                        <span className="badge bg-warning text-dark">Rating: {course.average_rating.toFixed(1)} / 5</span>
                    )}
                </div>
                {isOwner && (
                    <button className="btn btn-sm btn-outline-danger" onClick={handleDeleteCourse}>Delete Course</button>
                )}
            </div>

            <div className="row">
                {/* Materials */}
                <div className="col-lg-7">
                    <div className="card mb-3">
                        <div className="card-header d-flex justify-content-between align-items-center">
                            <strong>Course Materials</strong>
                            {isOwner && (
                                <button className="btn btn-sm btn-primary" onClick={() => setShowUpload(!showUpload)}>+ Upload</button>
                            )}
                        </div>
                        <div className="card-body">
                            {showUpload && (
                                <MaterialUploadForm courseId={id!} onUploaded={handleMaterialUploaded} />
                            )}
                            {materials.length === 0 ? (
                                <p className="text-muted mb-0">No materials uploaded yet.</p>
                            ) : (
                                <div className="list-group">
                                    {materials.map(m => (
                                        <a key={m.id} href={`${API_BASE}${m.file}`} target="_blank" rel="noopener noreferrer" className="list-group-item list-group-item-action">
                                            <div className="d-flex justify-content-between">
                                                <div>
                                                    <strong>{m.title}</strong>
                                                    <span className="ms-2 badge bg-secondary">{m.material_type}</span>
                                                    {m.description && <p className="mb-0 small text-muted">{m.description}</p>}
                                                </div>
                                                <small className="text-muted">{new Date(m.uploaded_at).toLocaleDateString()}</small>
                                            </div>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Assignments section */}
                    <div className="card mb-3">
                        <div className="card-header d-flex justify-content-between align-items-center">
                            <strong>Assignments</strong>
                            {isOwner && (
                                <button className="btn btn-sm btn-primary" onClick={() => setShowGenerate(!showGenerate)}>+ Generate with AI</button>
                            )}
                        </div>
                        <div className="card-body">
                            {showGenerate && (
                                <AssignmentGeneratorForm courseId={id!} onGenerated={handleAssignmentGenerated} />
                            )}
                            {assignments.length === 0 ? (
                                <p className="text-muted mb-0">No assignments yet.</p>
                            ) : (
                                <div className="list-group">
                                    {assignments.map(a => (
                                        <Link key={a.id} to={`/assignments/${a.id}`} className="list-group-item list-group-item-action">
                                            <div className="d-flex justify-content-between">
                                                <div>
                                                    <strong>{a.title}</strong>
                                                    <span className={`ms-2 badge ${a.assignment_type === 'quiz' ? 'bg-primary' : 'bg-info'}`}>
                                                        {a.assignment_type === 'quiz' ? 'Quiz' : 'Flashcards'}
                                                    </span>
                                                    {a.deadline && (
                                                        <small className="ms-2 text-muted">Due: {new Date(a.deadline).toLocaleDateString()}</small>
                                                    )}
                                                </div>
                                                <small className="text-muted">{new Date(a.created_at).toLocaleDateString()}</small>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Feedback section */}
                    <div className="card mb-3">
                        <div className="card-header d-flex justify-content-between">
                            <strong>Feedback</strong>
                            {user?.user_type === 'student' && (
                                <button className="btn btn-sm btn-outline-primary" onClick={() => setShowFeedback(!showFeedback)}>Leave Feedback</button>
                            )}
                        </div>
                        <div className="card-body">
                            {showFeedback && user?.user_type === 'student' && (
                                <FeedbackForm courseId={id!} onSubmitted={handleFeedbackSubmitted} />
                            )}
                            {feedbacks.length === 0 ? (
                                <p className="text-muted mb-0">No feedback yet.</p>
                            ) : (
                                feedbacks.map(f => (
                                    <div key={f.id} className="border-bottom py-2">
                                        <strong>{f.student_name}</strong>
                                        {f.rating && <span className="ms-2 badge bg-warning text-dark">{f.rating}/5</span>}
                                        <p className="mb-0 small">{f.comment}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Students panel */}
                <div className="col-lg-5">
                    <StudentListPanel courseId={id!} isOwner={!!isOwner} students={students} setStudents={setStudents} />
                </div>
            </div>
        </div>
    );
}
