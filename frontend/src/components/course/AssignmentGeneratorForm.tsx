import React, { useState } from 'react';
import client from '../../api/client';

interface AssignmentGeneratorFormProps {
    courseId: string;
    onGenerated: () => void;
}

export default function AssignmentGeneratorForm({ courseId, onGenerated }: AssignmentGeneratorFormProps) {
    const [genType, setGenType] = useState<'quiz' | 'flashcard'>('quiz');
    const [genTitle, setGenTitle] = useState('');
    const [genFile, setGenFile] = useState<File | null>(null);
    const [genDeadline, setGenDeadline] = useState('');
    const [generating, setGenerating] = useState(false);
    const [genError, setGenError] = useState('');

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!genFile) return;
        setGenerating(true);
        setGenError('');
        const formData = new FormData();
        formData.append('course', courseId);
        formData.append('assignment_type', genType);
        formData.append('file', genFile);
        if (genTitle) formData.append('title', genTitle);
        if (genDeadline) formData.append('deadline', new Date(genDeadline).toISOString());
        try {
            const genRes = await client.post('/assignments/generate/', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            const taskId = genRes.data.task_id;

            // Poll task status until complete
            const pollInterval = 2000;
            const maxAttempts = 30; // 60s max
            for (let i = 0; i < maxAttempts; i++) {
                await new Promise(r => setTimeout(r, pollInterval));
                const statusRes = await client.get(`/assignments/task-status/${taskId}/`);
                if (statusRes.data.status === 'SUCCESS') break;
                if (statusRes.data.status === 'FAILURE') {
                    setGenError('Assignment generation failed. Please try again.');
                    setGenerating(false);
                    return;
                }
            }

            setGenTitle('');
            setGenDeadline('');
            setGenFile(null);
            onGenerated();
        } catch (err: any) {
            setGenError(err.response?.data?.error || 'Failed to generate assignment');
        }
        setGenerating(false);
    };

    return (
        <form onSubmit={handleGenerate} className="border rounded p-3 mb-3 bg-light">
            {genError && <div className="alert alert-danger py-1 small">{genError}</div>}
            <div className="mb-2">
                <input className="form-control form-control-sm" placeholder="Title (optional)" value={genTitle} onChange={e => setGenTitle(e.target.value)} />
            </div>
            <div className="mb-2">
                <select className="form-select form-select-sm" value={genType} onChange={e => setGenType(e.target.value as 'quiz' | 'flashcard')}>
                    <option value="quiz">Quiz (Multiple Choice)</option>
                    <option value="flashcard">Flashcards</option>
                </select>
            </div>
            <div className="mb-2">
                <input type="file" className="form-control form-control-sm" accept=".pdf" onChange={e => setGenFile(e.target.files?.[0] || null)} />
                <div className="form-text">Upload a PDF to generate questions from</div>
            </div>
            <div className="mb-2">
                <label className="form-label small mb-0">Deadline (optional)</label>
                <input type="datetime-local" className="form-control form-control-sm" value={genDeadline} onChange={e => setGenDeadline(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-sm btn-success" disabled={!genFile || generating}>
                {generating ? <><span className="spinner-border spinner-border-sm me-1"></span>Generating...</> : 'Generate'}
            </button>
        </form>
    );
}
