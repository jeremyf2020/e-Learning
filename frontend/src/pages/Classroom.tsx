import React, { useState, useEffect, useRef } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ClassroomRoom, WhiteboardTool } from '../types';
import useClassroomSocket from '../hooks/useClassroomSocket';
import ChatPanel from '../components/classroom/ChatPanel';
import WhiteboardToolbar from '../components/classroom/WhiteboardToolbar';
import WhiteboardCanvas from '../components/classroom/WhiteboardCanvas';

export default function Classroom() {
    const { user } = useAuth();
    const isTeacher = user?.user_type === 'teacher';

    // Room state
    const [rooms, setRooms] = useState<ClassroomRoom[]>([]);
    const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
    const [newRoomName, setNewRoomName] = useState('');
    const [loading, setLoading] = useState(true);

    // Chat input state
    const [newMessage, setNewMessage] = useState('');
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Whiteboard tool state
    const [tool, setTool] = useState<WhiteboardTool>('pen');
    const [color, setColor] = useState('#000000');
    const [lineWidth, setLineWidth] = useState(3);
    const [eraserWidth, setEraserWidth] = useState(20);
    const [fontSize, setFontSize] = useState(20);

    // Canvas refs (shared between hook and canvas component)
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const selectedRoom = rooms.find(r => r.id === selectedRoomId) || null;

    // WebSocket + audio streaming hook
    const {
        wsRef, chatMessages, setChatMessages, actionsRef, replayAll,
        teacherStreaming, micActive, handleMicToggle, toast, audioContextRef,
    } = useClassroomSocket({ selectedRoom, setRooms, canvasRef });

    // Load rooms
    useEffect(() => {
        client.get('/classrooms/').then(res => {
            setRooms(res.data);
            if (res.data.length > 0) setSelectedRoomId(res.data[0].id);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !selectedRoom) return;
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'chat', message: newMessage }));
        } else {
            client.post(`/classrooms/${selectedRoom.id}/send/`, { content: newMessage }).then(res => {
                setChatMessages(prev => [...prev, {
                    id: res.data.id, username: res.data.sender_name,
                    message: res.data.content, user_type: res.data.user_type,
                }]);
            }).catch(() => { });
        }
        setNewMessage('');
    };

    const handleCreateRoom = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newRoomName.trim()) return;
        try {
            const res = await client.post('/classrooms/', { name: newRoomName, participants: [user?.id] });
            setRooms(prev => [res.data, ...prev]);
            setSelectedRoomId(res.data.id);
            setNewRoomName('');
        } catch { /* ignore */ }
    };

    const handleClear = () => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'clear' }));
        }
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border"></div></div>;

    return (
        <div style={{ height: 'calc(100vh - 80px)', display: 'flex', flexDirection: 'column' }}>
            {/* Header bar with room selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: 'var(--el-green-50)', borderBottom: '1px solid #dee2e6' }}>
                <select className="form-select form-select-sm" style={{ width: 220 }} value={selectedRoomId ?? ''} onChange={e => setSelectedRoomId(Number(e.target.value))}>
                    <option value="" disabled>Select a room...</option>
                    {rooms.map(r => <option key={r.id} value={r.id}>{r.name} ({r.participant_names?.length || 0})</option>)}
                </select>
                {isTeacher && (
                    <form onSubmit={handleCreateRoom} style={{ display: 'flex', gap: 4 }}>
                        <input className="form-control form-control-sm" style={{ width: 140 }} placeholder="New room..." value={newRoomName} onChange={e => setNewRoomName(e.target.value)} />
                        <button type="submit" className="btn btn-primary btn-sm">+</button>
                    </form>
                )}
                {selectedRoom && <span className="text-muted small ms-auto">{selectedRoom.participant_names?.join(', ')}</span>}
            </div>

            {!selectedRoom ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <p className="text-muted">Select a room or create a new one</p>
                </div>
            ) : (
                <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
                    <div style={{ flex: 7, display: 'flex', flexDirection: 'column', borderRight: '1px solid #dee2e6' }}>
                        {isTeacher && (
                            <WhiteboardToolbar
                                tool={tool} setTool={setTool} color={color} setColor={setColor}
                                lineWidth={lineWidth} setLineWidth={setLineWidth} eraserWidth={eraserWidth} setEraserWidth={setEraserWidth}
                                fontSize={fontSize} setFontSize={setFontSize} handleClear={handleClear}
                                handleMicToggle={handleMicToggle} micActive={micActive} wsRef={wsRef}
                            />
                        )}
                        <WhiteboardCanvas
                            isTeacher={isTeacher} wsRef={wsRef} actionsRef={actionsRef} tool={tool}
                            color={color} lineWidth={lineWidth} eraserWidth={eraserWidth} fontSize={fontSize}
                            teacherStreaming={teacherStreaming} audioContextRef={audioContextRef} toast={toast}
                            canvasRef={canvasRef} containerRef={containerRef} replayAll={replayAll} selectedRoomId={selectedRoomId}
                        />
                    </div>
                    <ChatPanel chatMessages={chatMessages} newMessage={newMessage} setNewMessage={setNewMessage} handleSend={handleSend} user={user} chatEndRef={chatEndRef} />
                </div>
            )}
        </div>
    );
}
