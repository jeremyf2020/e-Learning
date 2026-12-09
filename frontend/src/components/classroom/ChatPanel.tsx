import React, { useRef, useEffect } from 'react';
import type { User } from '../../types';
import type { LiveChatMsg } from '../../hooks/useClassroomSocket';

interface ChatPanelProps {
    chatMessages: LiveChatMsg[];
    newMessage: string;
    setNewMessage: (value: string) => void;
    handleSend: (e: React.FormEvent) => void;
    user: User | null;
    chatEndRef: React.RefObject<HTMLDivElement | null>;
}

export default function ChatPanel({
    chatMessages,
    newMessage,
    setNewMessage,
    handleSend,
    user,
    chatEndRef,
}: ChatPanelProps) {
    // Auto-scroll chat
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages, chatEndRef]);

    return (
        <div style={{ flex: 3, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <div style={{ padding: '8px 12px', background: 'var(--el-green-50)', borderBottom: '1px solid #dee2e6', fontWeight: 600, fontSize: '0.9rem' }}>
                Live Chat
            </div>
            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '8px 10px' }}>
                {chatMessages.map(m => {
                    const isMsgTeacher = m.user_type === 'teacher';
                    const isMe = m.username === user?.username;
                    return (
                        <div key={m.id} style={{ marginBottom: 4, display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: '0.85rem', lineHeight: 1.3 }}>
                            <span style={{
                                fontWeight: 600,
                                flexShrink: 0,
                                padding: '1px 6px',
                                borderRadius: 4,
                                ...(isMsgTeacher
                                    ? { background: 'var(--el-green)', color: '#fff' }
                                    : isMe
                                        ? { border: '1.5px solid var(--el-green)', color: 'var(--el-green-dark)' }
                                        : { color: '#495057' }
                                )
                            }}>
                                {m.username}
                            </span>
                            <span style={{ color: '#212529', wordBreak: 'break-word' }}>{m.message}</span>
                        </div>
                    );
                })}
                <div ref={chatEndRef} />
            </div>
            {/* Input */}
            <form onSubmit={handleSend} style={{ display: 'flex', padding: 8, borderTop: '1px solid #dee2e6', gap: 4 }}>
                <input
                    className="form-control form-control-sm"
                    placeholder="Say something..."
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    style={{ flex: 1 }}
                />
                <button type="submit" className="btn btn-primary btn-sm">Send</button>
            </form>
        </div>
    );
}
