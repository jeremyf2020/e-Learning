import React, { useState } from 'react';
import client from '../../api/client';

interface FeedbackFormProps {
    courseId: string;
    onSubmitted: () => void;
}

export default function FeedbackForm({ courseId, onSubmitted }: FeedbackFormProps) {
    const [fbRating, setFbRating] = useState(5);
    const [fbComment, setFbComment] = useState('');

    const handleFeedback = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await client.post('/feedback/', { course: Number(courseId), rating: fbRating, comment: fbComment });
            setFbRating(5);
            setFbComment('');
            onSubmitted();
        } catch { /* ignore */ }
    };

    return (
        <form onSubmit={handleFeedback} className="border rounded p-3 mb-3 bg-light">
            <div className="mb-2">
                <label className="form-label small">Rating (1-5)</label>
                <select className="form-select form-select-sm" value={fbRating} onChange={e => setFbRating(Number(e.target.value))}>
                    {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
            </div>
            <div className="mb-2">
                <textarea className="form-control form-control-sm" placeholder="Your comment..." rows={2} value={fbComment} onChange={e => setFbComment(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-sm btn-success">Submit</button>
        </form>
    );
}
