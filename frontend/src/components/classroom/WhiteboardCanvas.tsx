import React, { useState, useRef, useEffect } from 'react';
import type { WhiteboardTool, WhiteboardAction } from '../../types';

const CANVAS_W = 1920;
const CANVAS_H = 1080;

interface WhiteboardCanvasProps {
    isTeacher: boolean;
    wsRef: React.RefObject<WebSocket | null>;
    actionsRef: React.MutableRefObject<WhiteboardAction[]>;
    tool: WhiteboardTool;
    color: string;
    lineWidth: number;
    eraserWidth: number;
    fontSize: number;
    teacherStreaming: boolean;
    audioContextRef: React.RefObject<AudioContext | null>;
    toast: string | null;
    canvasRef: React.RefObject<HTMLCanvasElement | null>;
    containerRef: React.RefObject<HTMLCanvasElement | null>;
    replayAll: () => void;
    selectedRoomId: number | null;
}

export default function WhiteboardCanvas({
    isTeacher,
    wsRef,
    actionsRef,
    tool,
    color,
    lineWidth,
    eraserWidth,
    fontSize,
    teacherStreaming,
    audioContextRef,
    toast,
    canvasRef,
    containerRef,
    replayAll,
    selectedRoomId,
}: WhiteboardCanvasProps) {
    // Drawing refs
    const drawingRef = useRef(false);
    const pointsRef = useRef<[number, number][]>([]);
    const lineStartRef = useRef<{ x: number; y: number } | null>(null);

    // Inline text input state
    const [textInput, setTextInput] = useState<{ visible: boolean; nx: number; ny: number; cssX: number; cssY: number; value: string }>({
        visible: false, nx: 0, ny: 0, cssX: 0, cssY: 0, value: ''
    });
    const textInputRef = useRef<HTMLInputElement>(null);

    // Move tool state
    const movingIndexRef = useRef<number | null>(null);
    const moveStartRef = useRef<{ x: number; y: number } | null>(null);
    const moveTotalDeltaRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

    // Set canvas resolution
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = CANVAS_W;
        canvas.height = CANVAS_H;
        replayAll();
    }, [replayAll, selectedRoomId, canvasRef]);

    // Ctrl+Z undo for teacher
    useEffect(() => {
        if (!isTeacher) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                if (wsRef.current?.readyState === WebSocket.OPEN) {
                    wsRef.current.send(JSON.stringify({ type: 'undo' }));
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isTeacher, wsRef]);

    const getNormCoords = (e: React.MouseEvent<HTMLCanvasElement>): [number, number] => {
        const canvas = canvasRef.current!;
        const rect = canvas.getBoundingClientRect();
        return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
    };

    const hitTestAction = (nx: number, ny: number): number | null => {
        const threshold = 0.02;
        for (let i = actionsRef.current.length - 1; i >= 0; i--) {
            const a = actionsRef.current[i];
            if (a.type === 'text') {
                const textW = (a.content.length * a.fontSize * 0.6) / CANVAS_W;
                const textH = a.fontSize / CANVAS_H;
                if (nx >= a.x - threshold && nx <= a.x + textW + threshold &&
                    ny >= a.y - textH - threshold && ny <= a.y + threshold) {
                    return i;
                }
            } else if (a.type === 'line') {
                const dx = a.x2 - a.x1, dy = a.y2 - a.y1;
                const lenSq = dx * dx + dy * dy;
                const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((nx - a.x1) * dx + (ny - a.y1) * dy) / lenSq));
                const px = a.x1 + t * dx, py = a.y1 + t * dy;
                const dist = Math.sqrt((nx - px) ** 2 + (ny - py) ** 2);
                if (dist < threshold) return i;
            }
        }
        return null;
    };

    const submitTextInput = () => {
        if (textInput.value.trim() && wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                type: 'text', x: textInput.nx, y: textInput.ny,
                content: textInput.value.trim(), fontSize, color
            }));
        }
        setTextInput(prev => ({ ...prev, visible: false, value: '' }));
    };

    const cancelTextInput = () => {
        setTextInput(prev => ({ ...prev, visible: false, value: '' }));
    };

    const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isTeacher) return;
        const [nx, ny] = getNormCoords(e);

        if (tool === 'move') {
            const idx = hitTestAction(nx, ny);
            if (idx !== null) {
                movingIndexRef.current = idx;
                moveStartRef.current = { x: nx, y: ny };
                moveTotalDeltaRef.current = { dx: 0, dy: 0 };
                drawingRef.current = true;
            }
            return;
        }

        if (tool === 'text') {
            const container = containerRef.current;
            if (container) {
                const containerRect = container.getBoundingClientRect();
                setTextInput({
                    visible: true,
                    nx, ny,
                    cssX: (e.clientX - containerRect.left),
                    cssY: (e.clientY - containerRect.top),
                    value: ''
                });
                setTimeout(() => textInputRef.current?.focus(), 0);
            }
            return;
        }

        drawingRef.current = true;

        if (tool === 'line') {
            lineStartRef.current = { x: nx, y: ny };
        } else {
            pointsRef.current = [[nx, ny]];
            const canvas = canvasRef.current;
            if (canvas) {
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.beginPath();
                    ctx.arc(nx * canvas.width, ny * canvas.height, (tool === 'eraser' ? eraserWidth : lineWidth) / 2, 0, Math.PI * 2);
                    ctx.fillStyle = tool === 'eraser' ? '#ffffff' : color;
                    ctx.fill();
                }
            }
        }
    };

    const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isTeacher || !drawingRef.current) return;
        const [nx, ny] = getNormCoords(e);

        if (tool === 'move' && movingIndexRef.current !== null && moveStartRef.current) {
            const dx = nx - moveStartRef.current.x;
            const dy = ny - moveStartRef.current.y;
            moveTotalDeltaRef.current.dx += dx;
            moveTotalDeltaRef.current.dy += dy;
            const action = actionsRef.current[movingIndexRef.current];
            if (action) {
                if (action.type === 'text') {
                    action.x += dx; action.y += dy;
                } else if (action.type === 'line') {
                    action.x1 += dx; action.y1 += dy;
                    action.x2 += dx; action.y2 += dy;
                }
                moveStartRef.current = { x: nx, y: ny };
                replayAll();
            }
            return;
        }

        if (tool === 'line') {
            replayAll();
            const canvas = canvasRef.current;
            if (canvas && lineStartRef.current) {
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.beginPath();
                    ctx.strokeStyle = color;
                    ctx.lineWidth = lineWidth;
                    ctx.lineCap = 'round';
                    ctx.moveTo(lineStartRef.current.x * canvas.width, lineStartRef.current.y * canvas.height);
                    ctx.lineTo(nx * canvas.width, ny * canvas.height);
                    ctx.stroke();
                }
            }
        } else {
            pointsRef.current.push([nx, ny]);
            const canvas = canvasRef.current;
            if (canvas) {
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    const pts = pointsRef.current;
                    if (pts.length >= 2) {
                        ctx.beginPath();
                        ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
                        ctx.lineWidth = tool === 'eraser' ? eraserWidth : lineWidth;
                        ctx.lineCap = 'round';
                        ctx.lineJoin = 'round';
                        ctx.moveTo(pts[pts.length - 2][0] * canvas.width, pts[pts.length - 2][1] * canvas.height);
                        ctx.lineTo(pts[pts.length - 1][0] * canvas.width, pts[pts.length - 1][1] * canvas.height);
                        ctx.stroke();
                    }
                }
            }
        }
    };

    const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isTeacher || !drawingRef.current) return;
        drawingRef.current = false;

        if (tool === 'move' && movingIndexRef.current !== null) {
            const { dx, dy } = moveTotalDeltaRef.current;
            if ((dx !== 0 || dy !== 0) && wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({
                    type: 'move', index: movingIndexRef.current, dx, dy
                }));
            }
            movingIndexRef.current = null;
            moveStartRef.current = null;
            return;
        }

        if (tool === 'line' && lineStartRef.current) {
            const [nx, ny] = getNormCoords(e);
            if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({
                    type: 'line',
                    x1: lineStartRef.current.x, y1: lineStartRef.current.y,
                    x2: nx, y2: ny, color, width: lineWidth
                }));
            }
            lineStartRef.current = null;
        } else if (tool === 'pen' || tool === 'eraser') {
            if (pointsRef.current.length > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
                if (tool === 'pen') {
                    wsRef.current.send(JSON.stringify({
                        type: 'draw', points: pointsRef.current, color, width: lineWidth
                    }));
                } else {
                    wsRef.current.send(JSON.stringify({
                        type: 'erase', points: pointsRef.current, width: eraserWidth
                    }));
                }
            }
            pointsRef.current = [];
        }
    };

    const handleCanvasMouseLeave = () => {
        if (drawingRef.current && isTeacher) {
            drawingRef.current = false;
            if (tool === 'pen' || tool === 'eraser') {
                if (pointsRef.current.length > 0 && wsRef.current?.readyState === WebSocket.OPEN) {
                    wsRef.current.send(JSON.stringify(
                        tool === 'pen'
                            ? { type: 'draw', points: pointsRef.current, color, width: lineWidth }
                            : { type: 'erase', points: pointsRef.current, width: eraserWidth }
                    ));
                }
                pointsRef.current = [];
            }
            lineStartRef.current = null;
        }
    };

    const cursorStyle = (() => {
        if (!isTeacher) return 'default';
        if (tool === 'move') return 'grab';
        if (tool === 'text') return 'text';
        if (tool === 'eraser') {
            const canvas = canvasRef.current;
            const scale = canvas ? canvas.getBoundingClientRect().width / canvas.width : 0.5;
            const sz = Math.max(8, Math.min(128, Math.round(eraserWidth * scale)));
            const half = Math.round(sz / 2);
            return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${sz}' height='${sz}'%3E%3Crect x='1' y='1' width='${sz - 2}' height='${sz - 2}' fill='rgba(200,200,200,0.3)' stroke='%23333' stroke-width='1.5'/%3E%3C/svg%3E") ${half} ${half}, auto`;
        }
        return 'crosshair';
    })();

    return (
        <div ref={containerRef} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e9ecef', overflow: 'hidden', position: 'relative' }}>
            <canvas
                ref={canvasRef}
                style={{
                    maxWidth: '100%', maxHeight: '100%', aspectRatio: '16/9',
                    background: '#ffffff', display: 'block',
                    cursor: cursorStyle,
                }}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseLeave}
            />
            {/* Inline text input overlay */}
            {textInput.visible && (
                <input
                    ref={textInputRef}
                    value={textInput.value}
                    onChange={e => setTextInput(prev => ({ ...prev, value: e.target.value }))}
                    onKeyDown={e => {
                        if (e.key === 'Enter') submitTextInput();
                        if (e.key === 'Escape') cancelTextInput();
                    }}
                    onBlur={submitTextInput}
                    placeholder="Type here..."
                    style={{
                        position: 'absolute',
                        left: textInput.cssX,
                        top: textInput.cssY - fontSize / 2,
                        fontSize: fontSize * 0.7,
                        color,
                        background: 'rgba(255,255,255,0.9)',
                        border: '1.5px solid var(--el-green)',
                        borderRadius: 3,
                        padding: '2px 6px',
                        outline: 'none',
                        minWidth: 120,
                        zIndex: 10,
                        fontFamily: 'sans-serif',
                    }}
                />
            )}
            {!isTeacher && (
                <div style={{ position: 'absolute', bottom: 8, left: 8, display: 'flex', gap: 6 }}>
                    <div style={{ background: 'rgba(0,0,0,0.5)', color: '#fff', padding: '2px 8px', borderRadius: 4, fontSize: '0.75rem' }}>
                        View only
                    </div>
                    {teacherStreaming && (
                        <div
                            style={{ background: 'rgba(220,53,69,0.85)', color: '#fff', padding: '2px 10px', borderRadius: 4, fontSize: '0.75rem', animation: 'pulse 1.5s infinite', cursor: 'pointer' }}
                            onClick={() => {
                                const ctx = audioContextRef.current;
                                if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => { });
                            }}
                        >
                            Teacher speaking
                        </div>
                    )}
                </div>
            )}
            {/* Toast notification */}
            {toast && (
                <div style={{
                    position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
                    background: '#dc3545', color: '#fff', padding: '6px 16px', borderRadius: 6,
                    fontSize: '0.85rem', zIndex: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                }}>
                    {toast}
                </div>
            )}
        </div>
    );
}
