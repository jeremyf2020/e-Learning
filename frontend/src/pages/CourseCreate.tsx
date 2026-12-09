import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import type { User } from '../types';

export default function CourseCreate() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        title: '', description: '', code: '', start_date: '', end_date: '',
    });
    const [error, setError] = useState('');

    // Post-creation: add students
    const [createdCourseId, setCreatedCourseId] = useState<number | null>(null);
    const [addQuery, setAddQuery] = useState('');
    const [allStudents, setAllStudents] = useState<User[]>([]);
    const [addedStudents, setAddedStudents] = useState<string[]>([]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        try {
            const payload = {
                ...formData,
                start_date: formData.start_date || null,
                end_date: formData.end_date || null,
            };
            const res = await client.post('/courses/', payload);
            setCreatedCourseId(res.data.id);
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: Record<string, string[]> } };
            const data = axiosErr.response?.data;
            if (data) setError(Object.values(data).flat().join(' '));
            else setError('Failed to create course.');
        }
    };

    // Load all students when course is created
    useEffect(() => {
        if (!createdCourseId) return;
        const loadStudents = async () => {
            try {
                const res = await client.get('/users/search/?user_type=student&page_size=50');
                const data = res.data;
                setAllStudents(Array.isArray(data) ? data : (data.results || []));
            } catch { /* ignore */ }
        };
        loadStudents();
    }, [createdCourseId]);

    // Filter students client-side by search query, excluding already-added
    const filteredStudents = allStudents
        .filter(u => !addedStudents.includes(u.username))
        .filter(u => {
            if (!addQuery.trim()) return true;
            const q = addQuery.trim().toLowerCase();
            return (u.full_name || '').toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
        });

    const handleAddStudent = async (student: User) => {
        if (!createdCourseId) return;
        try {
            await client.post(`/courses/${createdCourseId}/add_student/`, { student_id: student.id });
            setAddedStudents(prev => [...prev, student.username]);
        } catch { /* ignore */ }
    };

    // Step 2: Add students after course creation
    if (createdCourseId) {
        return (
            <div className="row justify-content-center mt-4">
                <div className="col-md-8">
                    <div className="card shadow">
                        <div className="card-body">
                            <div className="d-flex align-items-center mb-3">
                                <span className="badge bg-success me-2">Created</span>
                                <h4 className="mb-0">{formData.code} - {formData.title}</h4>
                            </div>
                            <p className="text-muted">Add students to your course, or skip this step and add them later.</p>

                            <div className="mb-3">
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Search students by name or email..."
                                    value={addQuery}
                                    onChange={e => setAddQuery(e.target.value)}
                                />
                            </div>

                            {filteredStudents.length > 0 ? (
                                <div className="list-group mb-3" style={{ maxHeight: 250, overflowY: 'auto' }}>
                                    {filteredStudents.map(u => (
                                        <div key={u.id} className="list-group-item d-flex justify-content-between align-items-center py-2">
                                            <div>
                                                <span className="fw-bold">{u.full_name || u.email}</span>
                                                <span className="text-muted small ms-2">{u.email}</span>
                                            </div>
                                            <button className="btn btn-sm btn-success" onClick={() => handleAddStudent(u)}>Add</button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-muted small">No students found.</p>
                            )}

                            {addedStudents.length > 0 && (
                                <div className="mb-3">
                                    <strong className="small">Added Students:</strong>
                                    <div className="d-flex flex-wrap gap-1 mt-1">
                                        {addedStudents.map(name => (
                                            <span key={name} className="badge bg-primary">{name}</span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="d-flex gap-2">
                                <button className="btn btn-primary el-btn-gradient" onClick={() => navigate(`/courses/${createdCourseId}`)}>
                                    Go to Course
                                </button>
                                <button className="btn btn-outline-secondary" onClick={() => navigate('/')}>
                                    Back to Home
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Step 1: Create course form
    return (
        <div className="row justify-content-center mt-4">
            <div className="col-md-8">
                <div className="card shadow">
                    <div className="card-body">
                        <h3 className="card-title mb-4">Create New Course</h3>
                        {error && <div className="alert alert-danger">{error}</div>}
                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="form-label">Course Code</label>
                                <input name="code" className="form-control" value={formData.code} onChange={handleChange} required placeholder="e.g. CS101" />
                            </div>
                            <div className="mb-3">
                                <label className="form-label">Title</label>
                                <input name="title" className="form-control" value={formData.title} onChange={handleChange} required />
                            </div>
                            <div className="mb-3">
                                <label className="form-label">Description</label>
                                <textarea name="description" className="form-control" rows={4} value={formData.description} onChange={handleChange} required />
                            </div>
                            <div className="row">
                                <div className="col-md-6 mb-3">
                                    <label className="form-label">Start Date</label>
                                    <input type="date" name="start_date" className="form-control" value={formData.start_date} onChange={handleChange} />
                                </div>
                                <div className="col-md-6 mb-3">
                                    <label className="form-label">End Date</label>
                                    <input type="date" name="end_date" className="form-control" value={formData.end_date} onChange={handleChange} />
                                </div>
                            </div>
                            <button type="submit" className="btn btn-primary el-btn-gradient">Create Course</button>
                            <button type="button" className="btn btn-secondary ms-2" onClick={() => navigate('/')}>Cancel</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
