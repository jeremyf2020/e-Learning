import React, { useState } from 'react';
import client from '../../api/client';
import type { User } from '../../types';

interface AIKeySettingsProps {
    profileUser: User;
    onSaveKey: (hasKey: boolean) => void;
}

export default function AIKeySettings({ profileUser, onSaveKey }: AIKeySettingsProps) {
    const [apiKey, setApiKey] = useState('');
    const [apiKeySaved, setApiKeySaved] = useState(false);

    const handleSaveApiKey = async () => {
        try {
            const formData = new FormData();
            formData.append('ai_api_key', apiKey);
            await client.patch('/users/update_profile/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            onSaveKey(!!apiKey);
            setApiKeySaved(true);
            setApiKey('');
            setTimeout(() => setApiKeySaved(false), 3000);
        } catch { /* ignore */ }
    };

    return (
        <div className="card mb-3">
            <div className="card-header"><strong>AI API Key (OpenAI)</strong></div>
            <div className="card-body">
                <p className="small text-muted mb-2">
                    Set your OpenAI API key to generate quizzes and flashcards from PDF materials using AI.
                </p>
                {profileUser.has_ai_key && (
                    <div className="alert alert-success py-1 small mb-2">API key is configured.</div>
                )}
                {apiKeySaved && (
                    <div className="alert alert-info py-1 small mb-2">API key saved!</div>
                )}
                <div className="input-group input-group-sm">
                    <input
                        type="password"
                        className="form-control"
                        placeholder={profileUser.has_ai_key ? 'Enter new key to update...' : 'sk-...'}
                        value={apiKey}
                        onChange={e => setApiKey(e.target.value)}
                    />
                    <button className="btn btn-primary" onClick={handleSaveApiKey} disabled={!apiKey}>Save</button>
                </div>
            </div>
        </div>
    );
}
