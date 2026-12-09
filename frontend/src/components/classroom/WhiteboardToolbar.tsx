import React from 'react';
import type { WhiteboardTool } from '../../types';

interface WhiteboardToolbarProps {
    tool: WhiteboardTool;
    setTool: (tool: WhiteboardTool) => void;
    color: string;
    setColor: (color: string) => void;
    lineWidth: number;
    setLineWidth: (width: number) => void;
    eraserWidth: number;
    setEraserWidth: (width: number) => void;
    fontSize: number;
    setFontSize: (size: number) => void;
    handleClear: () => void;
    handleMicToggle: () => void;
    micActive: boolean;
    wsRef: React.RefObject<WebSocket | null>;
}

const TOOLS: { id: WhiteboardTool; title: string; icon: React.ReactNode }[] = [
    {
        id: 'pen',
        title: 'Pen',
        icon: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M12.146.854a.5.5 0 0 1 .708 0l2.292 2.292a.5.5 0 0 1 0 .708l-9.5 9.5a.5.5 0 0 1-.168.11l-5 2a.5.5 0 0 1-.65-.65l2-5a.5.5 0 0 1 .11-.168l9.5-9.5zM11.207 2.5L13.5 4.793 14.793 3.5 12.5 1.207 11.207 2.5zm1.586 3L10.5 3.207 4 9.707V10h.5a.5.5 0 0 1 .5.5v.5h.5a.5.5 0 0 1 .5.5v.5h.293l6.5-6.5z" />
            </svg>
        ),
    },
    {
        id: 'line',
        title: 'Line',
        icon: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path fillRule="evenodd" d="M13.854 2.146a.5.5 0 0 1 0 .708l-11 11a.5.5 0 0 1-.708-.708l11-11a.5.5 0 0 1 .708 0z" />
            </svg>
        ),
    },
    {
        id: 'text',
        title: 'Text',
        icon: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M12.258 3H3.747l-.082 2.46h.479c.26-1.544.758-1.783 2.693-1.845l.424-.013v7.827c0 .663-.144.82-1.3.923v.52h4.082v-.52c-1.162-.103-1.306-.26-1.306-.923V3.602l.43.013c1.935.062 2.434.3 2.694 1.845h.479L12.258 3z" />
            </svg>
        ),
    },
    {
        id: 'eraser',
        title: 'Eraser',
        icon: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8.086 2.207a2 2 0 0 1 2.828 0l3.879 3.879a2 2 0 0 1 0 2.828l-5.5 5.5A2 2 0 0 1 7.879 15H5.12a2 2 0 0 1-1.414-.586l-2.5-2.5a2 2 0 0 1 0-2.828l5.88-5.879zm2.121.707a1 1 0 0 0-1.414 0L4.16 7.547l5.293 5.293 4.633-4.633a1 1 0 0 0 0-1.414l-3.879-3.879zM8.746 13.547 3.453 8.254 1.914 9.793a1 1 0 0 0 0 1.414l2.5 2.5a1 1 0 0 0 .707.293H7.88a1 1 0 0 0 .707-.293l.16-.16z" />
            </svg>
        ),
    },
    {
        id: 'move',
        title: 'Move',
        icon: (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path fillRule="evenodd" d="M7.646.146a.5.5 0 0 1 .708 0l2 2a.5.5 0 0 1-.708.708L8.5 1.707V5.5a.5.5 0 0 1-1 0V1.707L6.354 2.854a.5.5 0 1 1-.708-.708l2-2zM8 10a.5.5 0 0 1 .5.5v3.793l1.146-1.147a.5.5 0 0 1 .708.708l-2 2a.5.5 0 0 1-.708 0l-2-2a.5.5 0 0 1 .708-.708L7.5 14.293V10.5A.5.5 0 0 1 8 10zM.146 8.354a.5.5 0 0 1 0-.708l2-2a.5.5 0 1 1 .708.708L1.707 7.5H5.5a.5.5 0 0 1 0 1H1.707l1.147 1.146a.5.5 0 0 1-.708.708l-2-2zM10 8a.5.5 0 0 1 .5-.5h3.793l-1.147-1.146a.5.5 0 0 1 .708-.708l2 2a.5.5 0 0 1 0 .708l-2 2a.5.5 0 0 1-.708-.708L14.293 8.5H10.5A.5.5 0 0 1 10 8z" />
            </svg>
        ),
    },
];

export default function WhiteboardToolbar({
    tool,
    setTool,
    color,
    setColor,
    lineWidth,
    setLineWidth,
    eraserWidth,
    setEraserWidth,
    fontSize,
    setFontSize,
    handleClear,
    handleMicToggle,
    micActive,
    wsRef,
}: WhiteboardToolbarProps) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 10px', background: 'var(--el-green-50)', borderBottom: '1px solid #dee2e6', flexWrap: 'wrap' }}>
            {TOOLS.map(t => (
                <button
                    key={t.id}
                    className={`btn btn-sm ${tool === t.id ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={() => setTool(t.id)}
                    title={t.title}
                    style={{ padding: '4px 8px', lineHeight: 1 }}
                >
                    {t.icon}
                </button>
            ))}
            <span style={{ width: 1, height: 24, background: '#ccc', margin: '0 4px' }} />
            {(tool === 'pen' || tool === 'line' || tool === 'text') && (
                <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ width: 30, height: 28, border: 'none', padding: 0, cursor: 'pointer' }} title="Color" />
            )}
            {(tool === 'pen' || tool === 'line') && (
                <select className="form-select form-select-sm" style={{ width: 70 }} value={lineWidth} onChange={e => setLineWidth(Number(e.target.value))} title="Width">
                    {[1, 2, 3, 5, 8, 12].map(w => (
                        <option key={w} value={w}>{w}px</option>
                    ))}
                </select>
            )}
            {tool === 'text' && (
                <select className="form-select form-select-sm" style={{ width: 70 }} value={fontSize} onChange={e => setFontSize(Number(e.target.value))} title="Font size">
                    {[12, 16, 20, 28, 36, 48].map(s => (
                        <option key={s} value={s}>{s}px</option>
                    ))}
                </select>
            )}
            {tool === 'eraser' && (
                <select className="form-select form-select-sm" style={{ width: 75 }} value={eraserWidth} onChange={e => setEraserWidth(Number(e.target.value))} title="Eraser size">
                    {[10, 20, 40, 60, 80].map(s => (
                        <option key={s} value={s}>{s}px</option>
                    ))}
                </select>
            )}
            <span style={{ width: 1, height: 24, background: '#ccc', margin: '0 4px' }} />
            <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                    if (wsRef.current?.readyState === WebSocket.OPEN) {
                        wsRef.current.send(JSON.stringify({ type: 'undo' }));
                    }
                }}
                title="Undo (Ctrl+Z)"
                style={{ padding: '4px 8px', lineHeight: 1 }}
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path fillRule="evenodd" d="M8 3a5 5 0 1 1-4.546 2.914.5.5 0 0 0-.908-.417A6 6 0 1 0 8 2v1z" /><path d="M8 4.466V.534a.25.25 0 0 0-.41-.192L5.23 2.308a.25.25 0 0 0 0 .384l2.36 1.966A.25.25 0 0 0 8 4.466z" /></svg>
            </button>
            <button className="btn btn-sm btn-outline-danger" onClick={handleClear}>Clear All</button>
            <span style={{ width: 1, height: 24, background: '#ccc', margin: '0 4px' }} />
            <button
                className={`btn btn-sm ${micActive ? 'btn-danger' : 'btn-outline-secondary'}`}
                onClick={handleMicToggle}
                title={micActive ? 'Stop microphone' : 'Start microphone'}
            >
                {micActive ? 'Mic ON' : 'Mic'}
            </button>
        </div>
    );
}
