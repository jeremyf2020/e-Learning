import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import WhiteboardToolbar from '../components/classroom/WhiteboardToolbar';

describe('WhiteboardToolbar', () => {
    const defaultProps = {
        tool: 'pen' as const,
        setTool: jest.fn(),
        color: '#000000',
        setColor: jest.fn(),
        lineWidth: 3,
        setLineWidth: jest.fn(),
        eraserWidth: 20,
        setEraserWidth: jest.fn(),
        fontSize: 20,
        setFontSize: jest.fn(),
        handleClear: jest.fn(),
        handleMicToggle: jest.fn(),
        micActive: false,
        wsRef: { current: null } as any,
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders all tool buttons', () => {
        render(<WhiteboardToolbar {...defaultProps} />);
        expect(screen.getByTitle('Pen')).toBeInTheDocument();
        expect(screen.getByTitle('Line')).toBeInTheDocument();
        expect(screen.getByTitle('Text')).toBeInTheDocument();
        expect(screen.getByTitle('Eraser')).toBeInTheDocument();
        expect(screen.getByTitle('Move')).toBeInTheDocument();
    });

    it('calls setTool when a tool is clicked', async () => {
        render(<WhiteboardToolbar {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByTitle('Line'));
        expect(defaultProps.setTool).toHaveBeenCalledWith('line');
    });

    it('shows color picker for pen tool', () => {
        render(<WhiteboardToolbar {...defaultProps} tool="pen" />);
        expect(screen.getByTitle('Color')).toBeInTheDocument();
    });

    it('shows line width selector for pen tool', () => {
        render(<WhiteboardToolbar {...defaultProps} tool="pen" />);
        expect(screen.getByTitle('Width')).toBeInTheDocument();
    });

    it('shows font size selector for text tool', () => {
        render(<WhiteboardToolbar {...defaultProps} tool="text" />);
        expect(screen.getByTitle('Font size')).toBeInTheDocument();
    });

    it('shows eraser size selector for eraser tool', () => {
        render(<WhiteboardToolbar {...defaultProps} tool="eraser" />);
        expect(screen.getByTitle('Eraser size')).toBeInTheDocument();
    });

    it('hides width selector for eraser tool', () => {
        render(<WhiteboardToolbar {...defaultProps} tool="eraser" />);
        expect(screen.queryByTitle('Width')).not.toBeInTheDocument();
    });

    it('renders Clear All button', () => {
        render(<WhiteboardToolbar {...defaultProps} />);
        expect(screen.getByText('Clear All')).toBeInTheDocument();
    });

    it('calls handleClear when Clear All is clicked', async () => {
        render(<WhiteboardToolbar {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Clear All'));
        expect(defaultProps.handleClear).toHaveBeenCalled();
    });

    it('shows Mic button', () => {
        render(<WhiteboardToolbar {...defaultProps} />);
        expect(screen.getByText('Mic')).toBeInTheDocument();
    });

    it('shows Mic ON when micActive is true', () => {
        render(<WhiteboardToolbar {...defaultProps} micActive={true} />);
        expect(screen.getByText('Mic ON')).toBeInTheDocument();
    });

    it('calls handleMicToggle when Mic is clicked', async () => {
        render(<WhiteboardToolbar {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Mic'));
        expect(defaultProps.handleMicToggle).toHaveBeenCalled();
    });

    it('renders Undo button', () => {
        render(<WhiteboardToolbar {...defaultProps} />);
        expect(screen.getByTitle('Undo (Ctrl+Z)')).toBeInTheDocument();
    });
});
