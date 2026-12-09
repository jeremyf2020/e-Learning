import { useState, useRef, useEffect, useCallback } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ClassroomRoom, WhiteboardAction } from '../types';

export interface LiveChatMsg {
    id: number;
    username: string;
    message: string;
    user_type?: string;
}

interface UseClassroomSocketOptions {
    selectedRoom: ClassroomRoom | null;
    setRooms: React.Dispatch<React.SetStateAction<ClassroomRoom[]>>;
    canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export function drawActionOnCtx(ctx: CanvasRenderingContext2D, action: WhiteboardAction, cw: number, ch: number) {
    if (action.type === 'draw' || action.type === 'erase') {
        ctx.beginPath();
        ctx.strokeStyle = action.type === 'erase' ? '#ffffff' : action.color;
        ctx.lineWidth = action.width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const pts = action.points;
        if (pts.length > 0) {
            ctx.moveTo(pts[0][0] * cw, pts[0][1] * ch);
            for (let i = 1; i < pts.length; i++) {
                ctx.lineTo(pts[i][0] * cw, pts[i][1] * ch);
            }
            ctx.stroke();
        }
    } else if (action.type === 'line') {
        ctx.beginPath();
        ctx.strokeStyle = action.color;
        ctx.lineWidth = action.width;
        ctx.lineCap = 'round';
        ctx.moveTo(action.x1 * cw, action.y1 * ch);
        ctx.lineTo(action.x2 * cw, action.y2 * ch);
        ctx.stroke();
    } else if (action.type === 'text') {
        ctx.fillStyle = action.color;
        ctx.font = `${action.fontSize}px sans-serif`;
        ctx.fillText(action.content, action.x * cw, action.y * ch);
    } else if (action.type === 'clear') {
        ctx.clearRect(0, 0, cw, ch);
    }
}

export default function useClassroomSocket({
    selectedRoom,
    setRooms,
    canvasRef,
}: UseClassroomSocketOptions) {
    const { user } = useAuth();

    const [chatMessages, setChatMessages] = useState<LiveChatMsg[]>([]);
    const [teacherStreaming, setTeacherStreaming] = useState(false);
    const [micActive, setMicActive] = useState(false);
    const [toast, setToast] = useState<string | null>(null);

    const wsRef = useRef<WebSocket | null>(null);
    const actionsRef = useRef<WhiteboardAction[]>([]);
    const localStreamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const nextStartTimeRef = useRef(0);

    // --- Drawing helpers ---

    const replayAll = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        for (const action of actionsRef.current) {
            drawActionOnCtx(ctx, action, w, h);
        }
    }, [canvasRef]);

    // --- Audio streaming helpers ---

    const cleanupAudio = useCallback(() => {
        const ctx = audioContextRef.current;
        if (ctx) { ctx.close().catch(() => { }); }
        audioContextRef.current = null;
        nextStartTimeRef.current = 0;
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(t => t.stop());
            localStreamRef.current = null;
        }
        setMicActive(false);
        setTeacherStreaming(false);
    }, []);

    const handleMicToggle = useCallback(async () => {
        if (micActive) {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: 'audio_stop' }));
            }
            cleanupAudio();
        } else {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                localStreamRef.current = stream;
                setMicActive(true);
                if (wsRef.current?.readyState === WebSocket.OPEN) {
                    wsRef.current.send(JSON.stringify({ type: 'audio_start' }));
                }
                const audioCtx = new AudioContext();
                audioContextRef.current = audioCtx;
                const source = audioCtx.createMediaStreamSource(stream);
                const processor = audioCtx.createScriptProcessor(4096, 1, 1);
                const muteGain = audioCtx.createGain();
                muteGain.gain.value = 0;
                source.connect(processor);
                processor.connect(muteGain);
                muteGain.connect(audioCtx.destination);

                processor.onaudioprocess = (e) => {
                    if (wsRef.current?.readyState !== WebSocket.OPEN) return;
                    const float32 = e.inputBuffer.getChannelData(0);
                    const ratio = audioCtx.sampleRate / 16000;
                    const outLen = Math.floor(float32.length / ratio);
                    const int16 = new Int16Array(outLen);
                    for (let i = 0; i < outLen; i++) {
                        const idx = Math.floor(i * ratio);
                        int16[i] = Math.max(-32768, Math.min(32767, Math.round(float32[idx] * 32768)));
                    }
                    const uint8 = new Uint8Array(int16.buffer);
                    let binary = '';
                    for (let i = 0; i < uint8.length; i++) binary += String.fromCharCode(uint8[i]);
                    const base64 = btoa(binary);
                    wsRef.current!.send(JSON.stringify({ type: 'audio_data', data: base64 }));
                };
            } catch {
                setToast('Could not access microphone. Please allow microphone access.');
                setTimeout(() => setToast(null), 4000);
            }
        }
    }, [micActive, cleanupAudio]);

    // --- WebSocket connection with auto-reconnect ---
    useEffect(() => {
        if (!selectedRoom) {
            setChatMessages([]);
            actionsRef.current = [];
            return;
        }

        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsHost = import.meta.env.VITE_API_URL?.replace(/^https?:\/\//, '').replace('/api', '') || window.location.host;
        const roomName = selectedRoom.name.replace(/[^a-zA-Z0-9]/g, '_');
        const token = localStorage.getItem('auth_token') || '';
        const wsUrl = `${wsProtocol}//${wsHost}/ws/classroom/${roomName}/?token=${token}`;

        let cancelled = false;
        let reconnectTimer: ReturnType<typeof setTimeout>;

        function connectWs() {
            if (cancelled) return;
            const ws = new WebSocket(wsUrl);
            wsRef.current = ws;

            ws.onmessage = (event) => {
                const data = JSON.parse(event.data);

                if (data.type === 'message') {
                    setChatMessages(prev => [...prev, {
                        id: Date.now(),
                        username: data.username,
                        message: data.message,
                        user_type: data.user_type,
                    }]);
                } else if (data.type === 'whiteboard_state') {
                    actionsRef.current = data.actions || [];
                    replayAll();
                } else if (data.type === 'wb_draw') {
                    const action: WhiteboardAction = { type: 'draw', points: data.points, color: data.color, width: data.width };
                    actionsRef.current.push(action);
                    const canvas = canvasRef.current;
                    if (canvas) {
                        const ctx = canvas.getContext('2d');
                        if (ctx) drawActionOnCtx(ctx, action, canvas.width, canvas.height);
                    }
                } else if (data.type === 'wb_line') {
                    const action: WhiteboardAction = { type: 'line', x1: data.x1, y1: data.y1, x2: data.x2, y2: data.y2, color: data.color, width: data.width };
                    actionsRef.current.push(action);
                    const canvas = canvasRef.current;
                    if (canvas) {
                        const ctx = canvas.getContext('2d');
                        if (ctx) drawActionOnCtx(ctx, action, canvas.width, canvas.height);
                    }
                } else if (data.type === 'wb_text') {
                    const action: WhiteboardAction = { type: 'text', x: data.x, y: data.y, content: data.content, fontSize: data.fontSize, color: data.color };
                    actionsRef.current.push(action);
                    const canvas = canvasRef.current;
                    if (canvas) {
                        const ctx = canvas.getContext('2d');
                        if (ctx) drawActionOnCtx(ctx, action, canvas.width, canvas.height);
                    }
                } else if (data.type === 'wb_erase') {
                    const action: WhiteboardAction = { type: 'erase', points: data.points, width: data.width };
                    actionsRef.current.push(action);
                    const canvas = canvasRef.current;
                    if (canvas) {
                        const ctx = canvas.getContext('2d');
                        if (ctx) drawActionOnCtx(ctx, action, canvas.width, canvas.height);
                    }
                } else if (data.type === 'wb_clear') {
                    actionsRef.current = [];
                    const canvas = canvasRef.current;
                    if (canvas) {
                        const ctx = canvas.getContext('2d');
                        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
                    }
                } else if (data.type === 'wb_undo') {
                    actionsRef.current.pop();
                    replayAll();
                } else if (data.type === 'wb_move') {
                    const idx = data.index;
                    const action = actionsRef.current[idx];
                    if (action) {
                        if (action.type === 'text') {
                            action.x += data.dx;
                            action.y += data.dy;
                        } else if (action.type === 'line') {
                            action.x1 += data.dx;
                            action.y1 += data.dy;
                            action.x2 += data.dx;
                            action.y2 += data.dy;
                        }
                        replayAll();
                    }
                } else if (data.type === 'user_join' || data.type === 'user_leave') {
                    // Could show system messages if desired
                } else if (data.type === 'audio_start') {
                    setTeacherStreaming(true);
                    if (user?.user_type !== 'teacher') {
                        const ctx = new AudioContext();
                        audioContextRef.current = ctx;
                        nextStartTimeRef.current = 0;
                        if (ctx.state === 'suspended') {
                            ctx.resume().catch(() => { });
                            const resumeOnClick = () => {
                                ctx.resume().catch(() => { });
                                document.removeEventListener('click', resumeOnClick);
                            };
                            document.addEventListener('click', resumeOnClick);
                        }
                    }
                } else if (data.type === 'audio_stop') {
                    setTeacherStreaming(false);
                    const ctx = audioContextRef.current;
                    if (ctx) { ctx.close().catch(() => { }); }
                    audioContextRef.current = null;
                    nextStartTimeRef.current = 0;
                } else if (data.type === 'audio_data') {
                    const ctx = audioContextRef.current;
                    if (!ctx || user?.user_type === 'teacher') return;
                    const binary = atob(data.data);
                    const bytes = new Uint8Array(binary.length);
                    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
                    const int16 = new Int16Array(bytes.buffer);
                    const float32 = new Float32Array(int16.length);
                    for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;
                    const buffer = ctx.createBuffer(1, float32.length, 16000);
                    buffer.getChannelData(0).set(float32);
                    const source = ctx.createBufferSource();
                    source.buffer = buffer;
                    source.connect(ctx.destination);
                    const now = ctx.currentTime;
                    if (nextStartTimeRef.current < now) nextStartTimeRef.current = now;
                    if (nextStartTimeRef.current > now + 1.0) nextStartTimeRef.current = now + 0.05;
                    source.start(nextStartTimeRef.current);
                    nextStartTimeRef.current += buffer.duration;
                }
            };

            ws.onclose = () => {
                if (!cancelled) {
                    reconnectTimer = setTimeout(connectWs, 2000);
                }
            };
        }

        const isParticipant = selectedRoom.participants?.includes(user?.id ?? -1);
        const init = async () => {
            if (!isParticipant) {
                try {
                    const res = await client.post(`/classrooms/${selectedRoom.id}/join/`);
                    setRooms(prev => prev.map(r => r.id === res.data.id ? res.data : r));
                } catch { /* ignore */ }
            }
            try {
                const res = await client.get(`/classrooms/${selectedRoom.id}/messages/`);
                setChatMessages(res.data.map((m: any) => ({
                    id: m.id,
                    username: m.sender_name,
                    message: m.content,
                    user_type: m.user_type,
                })));
            } catch { /* ignore */ }
            connectWs();
        };
        init();

        return () => {
            cancelled = true;
            clearTimeout(reconnectTimer);
            wsRef.current?.close();
        };
    }, [selectedRoom?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    // Cleanup audio when changing rooms
    useEffect(() => {
        return () => { cleanupAudio(); };
    }, [selectedRoom?.id, cleanupAudio]);

    return {
        wsRef,
        chatMessages,
        setChatMessages,
        actionsRef,
        replayAll,
        teacherStreaming,
        micActive,
        handleMicToggle,
        toast,
        setToast,
        audioContextRef,
    };
}
