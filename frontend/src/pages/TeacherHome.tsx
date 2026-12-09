import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { Course, StatusUpdate } from '../types';
import CourseCard from '../components/teacher/CourseCard';
import UserSearchPanel from '../components/teacher/UserSearchPanel';

export default function TeacherHome() {
    const { user } = useAuth();
    const [courses, setCourses] = useState<Course[]>([]);
    const [statusUpdates, setStatusUpdates] = useState<StatusUpdate[]>([]);
    const [newStatus, setNewStatus] = useState('');
    const [editingStatusId, setEditingStatusId] = useState<number | null>(null);
    const [editContent, setEditContent] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const [courseRes, statusRes] = await Promise.all([
                    client.get('/courses/'),
                    client.get('/status-updates/'),
                ]);
                setCourses(courseRes.data.filter((c: Course) => c.teacher === user?.id));
                setStatusUpdates(statusRes.data);
            } catch { /* ignore */ }
            setLoading(false);
        };
        load();
    }, [user]);

    const handlePostStatus = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newStatus.trim()) return;
        try {
            const res = await client.post('/status-updates/', { content: newStatus });
            setStatusUpdates([res.data, ...statusUpdates]);
            setNewStatus('');
        } catch { /* ignore */ }
    };

    const handleDeleteStatus = async (id: number) => {
        try {
            await client.delete(`/status-updates/${id}/`);
            setStatusUpdates(prev => prev.filter(s => s.id !== id));
        } catch { /* ignore */ }
    };

    const handleEditStatus = async () => {
        if (!editingStatusId || !editContent.trim()) return;
        try {
            const res = await client.patch(`/status-updates/${editingStatusId}/`, { content: editContent });
            setStatusUpdates(prev => prev.map(s => s.id === editingStatusId ? { ...s, content: res.data.content } : s));
            setEditingStatusId(null);
            setEditContent('');
        } catch { /* ignore */ }
    };

    const handleDeleteCourse = async (courseId: number, courseCode: string) => {
        if (!window.confirm(`Are you sure you want to delete "${courseCode}"? All materials, assignments, enrollments and feedback will be permanently removed.`)) return;
        try {
            await client.delete(`/courses/${courseId}/`);
            setCourses(prev => prev.filter(c => c.id !== courseId));
        } catch { /* ignore */ }
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border"></div></div>;

    return (
        <div className="row mt-3">
            {/* Left column: Courses & Students */}
            <div className="col-lg-8">
                {/* Course list */}
                <h5 className="mb-3">My Courses</h5>
                <div className="row g-3 mb-4">
                    {courses.map(c => (
                        <div key={c.id} className="col-md-4">
                            <CourseCard course={c} onDelete={handleDeleteCourse} />
                        </div>
                    ))}
                    <div className="col-md-4">
                        <Link to="/courses/create" className="card h-100 text-decoration-none text-center border-dashed">
                            <div className="card-body d-flex align-items-center justify-content-center">
                                <span className="display-4 text-muted">+</span>
                            </div>
                        </Link>
                    </div>
                </div>

                <UserSearchPanel currentUserId={user?.id} />
            </div>

            {/* Right column: Feeds & Profile */}
            <div className="col-lg-4">
                <div className="card el-card-accent mb-3">
                    <div className="card-body text-center">
                        {user?.photo ? (
                            <img src={user.photo} alt={user.username} className="rounded-circle object-fit-cover mb-2" style={{ width: 60, height: 60 }} />
                        ) : (
                            <div className="el-avatar-gradient rounded-circle d-inline-flex align-items-center justify-content-center mb-2" style={{ width: 60, height: 60 }}>
                                <span className="text-white fs-4">{user?.username?.charAt(0).toUpperCase()}</span>
                            </div>
                        )}
                        <h6>{user?.username}</h6>
                        <p className="text-muted small">{user?.full_name}</p>
                        <Link to={`/profile/${user?.username}`} className="btn btn-sm btn-outline-primary">Profile</Link>
                    </div>
                </div>

                {/* Feeds */}
                <div className="card el-card-accent mb-3">
                    <div className="card-header"><strong>Feeds</strong></div>
                    <div className="card-body">
                        <form onSubmit={handlePostStatus} className="mb-3">
                            <div className="input-group">
                                <input
                                    type="text"
                                    className="form-control form-control-sm"
                                    placeholder="Post an update..."
                                    value={newStatus}
                                    onChange={e => setNewStatus(e.target.value)}
                                />
                                <button type="submit" className="btn btn-sm btn-primary">Post</button>
                            </div>
                        </form>
                        {statusUpdates.map(s => (
                            <div key={s.id} className="border-bottom py-2">
                                <div className="d-flex justify-content-between align-items-start">
                                    <strong className="small">{s.username}</strong>
                                    {s.user === user?.id && editingStatusId !== s.id && (
                                        <div className="d-flex gap-1">
                                            <button className="btn btn-sm btn-link p-0 text-muted" onClick={() => { setEditingStatusId(s.id); setEditContent(s.content); }}>Edit</button>
                                            <button className="btn btn-sm btn-link p-0 text-danger" onClick={() => handleDeleteStatus(s.id)}>Delete</button>
                                        </div>
                                    )}
                                </div>
                                {editingStatusId === s.id ? (
                                    <div className="mt-1">
                                        <input type="text" className="form-control form-control-sm" value={editContent} onChange={e => setEditContent(e.target.value)} />
                                        <div className="mt-1 d-flex gap-1">
                                            <button className="btn btn-sm btn-success" onClick={handleEditStatus}>Save</button>
                                            <button className="btn btn-sm btn-secondary" onClick={() => setEditingStatusId(null)}>Cancel</button>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="mb-1 small">{s.content}</p>
                                )}
                                <small className="text-muted">{new Date(s.created_at).toLocaleString()}</small>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
