import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import type { Enrollment, User } from '../../types';

interface StudentListPanelProps {
    courseId: string;
    isOwner: boolean;
    students: Enrollment[];
    setStudents: React.Dispatch<React.SetStateAction<Enrollment[]>>;
}

export default function StudentListPanel({ courseId, isOwner, students, setStudents }: StudentListPanelProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [showAddStudent, setShowAddStudent] = useState(false);
    const [addStudentQuery, setAddStudentQuery] = useState('');
    const [addStudentResults, setAddStudentResults] = useState<User[]>([]);

    const handleRemoveStudent = async (studentId: number) => {
        try {
            await client.post(`/courses/${courseId}/block/${studentId}/`);
            setStudents(students.filter(s => s.student !== studentId));
        } catch { /* ignore */ }
    };

    const handleSearchStudents = async (query: string) => {
        setAddStudentQuery(query);
        if (!query.trim()) { setAddStudentResults([]); return; }
        try {
            const res = await client.get(`/users/search/?q=${encodeURIComponent(query)}&user_type=student`);
            const data = res.data;
            const results = Array.isArray(data) ? data : (data.results || []);
            const enrolledIds = new Set(students.map(s => s.student));
            setAddStudentResults(results.filter((u: User) => !enrolledIds.has(u.id)));
        } catch { setAddStudentResults([]); }
    };

    const handleAddStudent = async (studentId: number) => {
        try {
            await client.post(`/courses/${courseId}/add_student/`, { student_id: studentId });
            const studRes = await client.get(`/courses/${courseId}/students/`);
            setStudents(studRes.data);
            setAddStudentResults(addStudentResults.filter(u => u.id !== studentId));
        } catch { /* ignore */ }
    };

    const filteredStudents = students.filter(s =>
        s.student_name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
                <strong>{isOwner ? 'Students' : 'Classmates'} ({students.length})</strong>
                {isOwner && (
                    <button className="btn btn-sm btn-primary" onClick={() => setShowAddStudent(!showAddStudent)}>+ Add Student</button>
                )}
            </div>
            <div className="card-body">
                {showAddStudent && (
                    <div className="border rounded p-3 mb-3 bg-light">
                        <input
                            type="text"
                            className="form-control form-control-sm mb-2"
                            placeholder="Search students by name or email..."
                            value={addStudentQuery}
                            onChange={e => handleSearchStudents(e.target.value)}
                        />
                        {addStudentResults.length > 0 && (
                            <div className="list-group list-group-flush" style={{ maxHeight: 200, overflowY: 'auto' }}>
                                {addStudentResults.map(u => (
                                    <div key={u.id} className="list-group-item d-flex justify-content-between align-items-center py-1 px-2">
                                        <div>
                                            <span className="fw-bold small">{u.username}</span>
                                            {u.full_name && <span className="text-muted small ms-1">({u.full_name})</span>}
                                        </div>
                                        <button className="btn btn-sm btn-success py-0 px-2" onClick={() => handleAddStudent(u.id)}>Add</button>
                                    </div>
                                ))}
                            </div>
                        )}
                        {addStudentQuery.trim().length >= 1 && addStudentResults.length === 0 && (
                            <p className="text-muted small mb-0">No students found.</p>
                        )}
                    </div>
                )}
                <input
                    type="text"
                    className="form-control form-control-sm mb-3"
                    placeholder="Search enrolled students..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                />
                {filteredStudents.length === 0 ? (
                    <p className="text-muted mb-0">No students enrolled.</p>
                ) : (
                    <div className="list-group">
                        {filteredStudents.map(s => (
                            <div key={s.id} className="list-group-item">
                                <div className="d-flex align-items-center">
                                    <div
                                        className="rounded-circle el-avatar-gradient d-flex align-items-center justify-content-center me-2 flex-shrink-0"
                                        style={{ width: 36, height: 36 }}
                                    >
                                        <span className="text-white fw-bold small">{s.student_name.charAt(0).toUpperCase()}</span>
                                    </div>
                                    <div className="flex-grow-1">
                                        <Link to={`/profile/${s.student_name}`} className="fw-bold">{s.student_name}</Link>
                                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>Enrolled {new Date(s.enrolled_at).toLocaleDateString()}</div>
                                    </div>
                                    {isOwner && (
                                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleRemoveStudent(s.student)}>Remove</button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
