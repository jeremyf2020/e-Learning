import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import DeadlinesPanel from '../components/profile/DeadlinesPanel';

function renderPanel(deadlines: any[]) {
    return render(
        <BrowserRouter>
            <DeadlinesPanel deadlines={deadlines} />
        </BrowserRouter>
    );
}

describe('DeadlinesPanel', () => {
    it('returns null when no deadlines', () => {
        const { container } = renderPanel([]);
        expect(container.innerHTML).toBe('');
    });

    it('renders deadline items', () => {
        renderPanel([
            { label: 'CS101 - Final Exam', deadline: '2026-06-15T00:00:00Z', link: '/courses/1' },
            { label: 'Math - Quiz 1', deadline: '2026-07-01T00:00:00Z', link: '/assignments/2' },
        ]);
        expect(screen.getByText('CS101 - Final Exam')).toBeInTheDocument();
        expect(screen.getByText('Math - Quiz 1')).toBeInTheDocument();
    });

    it('shows Upcoming Deadlines header', () => {
        renderPanel([{ label: 'Test', deadline: '2026-06-15T00:00:00Z', link: '/test' }]);
        expect(screen.getByText('Upcoming Deadlines')).toBeInTheDocument();
    });

    it('renders links to deadline items', () => {
        renderPanel([{ label: 'CS101', deadline: '2026-06-15T00:00:00Z', link: '/courses/1' }]);
        const link = screen.getByText('CS101');
        expect(link.closest('a')).toHaveAttribute('href', '/courses/1');
    });
});
