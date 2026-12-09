import React, { useState, useRef } from 'react';
import client from '../../api/client';

interface MaterialUploadFormProps {
    courseId: string;
    onUploaded: () => void;
}

export default function MaterialUploadForm({ courseId, onUploaded }: MaterialUploadFormProps) {
    const [uploadTitle, setUploadTitle] = useState('');
    const [uploadDesc, setUploadDesc] = useState('');
    const [uploadType, setUploadType] = useState('document');
    const [uploadFile, setUploadFile] = useState<File | null>(null);
    const [uploadDragOver, setUploadDragOver] = useState(false);
    const uploadFileRef = useRef<HTMLInputElement>(null);

    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!uploadFile) return;
        const formData = new FormData();
        formData.append('course', courseId);
        formData.append('title', uploadTitle);
        formData.append('description', uploadDesc);
        formData.append('material_type', uploadType);
        formData.append('file', uploadFile);
        try {
            await client.post('/materials/', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setUploadTitle('');
            setUploadDesc('');
            setUploadFile(null);
            onUploaded();
        } catch { /* ignore */ }
    };

    return (
        <form onSubmit={handleUpload} className="border rounded p-3 mb-3 bg-light">
            <div className="mb-2">
                <input className="form-control form-control-sm" placeholder="Title" value={uploadTitle} onChange={e => setUploadTitle(e.target.value)} required />
            </div>
            <div className="mb-2">
                <input className="form-control form-control-sm" placeholder="Description" value={uploadDesc} onChange={e => setUploadDesc(e.target.value)} />
            </div>
            <div className="mb-2">
                <select className="form-select form-select-sm" value={uploadType} onChange={e => setUploadType(e.target.value)}>
                    <option value="document">Document</option>
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                    <option value="other">Other</option>
                </select>
            </div>
            <div className="mb-2">
                <div
                    className={`p-3 text-center ${uploadDragOver ? 'el-drop-zone dragging' : 'el-drop-zone'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => uploadFileRef.current?.click()}
                    onDragOver={e => { e.preventDefault(); setUploadDragOver(true); }}
                    onDragEnter={e => { e.preventDefault(); setUploadDragOver(true); }}
                    onDragLeave={() => setUploadDragOver(false)}
                    onDrop={e => {
                        e.preventDefault();
                        setUploadDragOver(false);
                        const file = e.dataTransfer.files[0];
                        if (file) setUploadFile(file);
                    }}
                    data-testid="material-drop-zone"
                >
                    <input
                        type="file"
                        ref={uploadFileRef}
                        className="d-none"
                        onChange={e => setUploadFile(e.target.files?.[0] || null)}
                    />
                    {uploadFile ? (
                        <div>
                            <span className="small fw-bold">{uploadFile.name}</span>
                            <span className="small text-muted ms-2">({(uploadFile.size / 1024).toFixed(1)} KB)</span>
                            <button type="button" className="btn btn-sm btn-link text-danger ms-2" onClick={e => { e.stopPropagation(); setUploadFile(null); }}>Remove</button>
                        </div>
                    ) : (
                        <div className="text-muted small">
                            <div className="mb-1">Drag & drop a file here, or click to browse</div>
                        </div>
                    )}
                </div>
            </div>
            <button type="submit" className="btn btn-sm btn-success" disabled={!uploadFile}>Upload</button>
        </form>
    );
}
