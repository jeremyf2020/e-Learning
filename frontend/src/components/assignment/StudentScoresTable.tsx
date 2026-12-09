import React from 'react';
import type { AssignmentSubmission } from '../../types';

interface StudentScoresTableProps {
    submissions: AssignmentSubmission[];
}

export default function StudentScoresTable({ submissions }: StudentScoresTableProps) {
    return (
        <div className="card mt-3">
            <div className="card-header"><strong>Student Scores</strong></div>
            <div className="card-body p-0">
                {submissions.length === 0 ? (
                    <p className="text-muted p-3 mb-0">No students have submitted yet.</p>
                ) : (
                    <table className="table table-striped mb-0">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Score</th>
                                <th>Submitted</th>
                            </tr>
                        </thead>
                        <tbody>
                            {submissions.map(sub => (
                                <tr key={sub.id}>
                                    <td>{sub.student_name}</td>
                                    <td>
                                        <span className={`badge ${(sub.score || 0) >= 70 ? 'bg-success' : (sub.score || 0) >= 50 ? 'bg-warning text-dark' : 'bg-danger'}`}>
                                            {sub.score}%
                                        </span>
                                    </td>
                                    <td className="text-muted small">{new Date(sub.submitted_at).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
