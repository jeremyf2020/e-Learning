import React from 'react';
import { Link } from 'react-router-dom';

interface DeadlineItem {
    label: string;
    deadline: string;
    link: string;
}

interface DeadlinesPanelProps {
    deadlines: DeadlineItem[];
}

export default function DeadlinesPanel({ deadlines }: DeadlinesPanelProps) {
    if (deadlines.length === 0) return null;

    return (
        <div className="card mb-3">
            <div className="card-header"><strong>Upcoming Deadlines</strong></div>
            <div className="card-body p-0">
                <table className="table mb-0">
                    <tbody>
                        {deadlines.map((d, i) => (
                            <tr key={i}>
                                <td><Link to={d.link}>{d.label}</Link></td>
                                <td className="text-end text-muted">{new Date(d.deadline).toLocaleDateString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
