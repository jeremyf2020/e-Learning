import React from 'react';
import { render, screen } from '@testing-library/react';
import StudentScoresTable from '../components/assignment/StudentScoresTable';

describe('StudentScoresTable', () => {
    it('shows empty state when no submissions', () => {
        render(<StudentScoresTable submissions={[]} />);
        expect(screen.getByText(/No students have submitted yet/)).toBeInTheDocument();
    });

    it('renders student scores', () => {
        const submissions = [
            { id: 1, assignment: 1, student: 1, student_name: 'Alice', answers: [1], score: 90, submitted_at: '2026-01-01T00:00:00Z' },
            { id: 2, assignment: 1, student: 2, student_name: 'Bob', answers: [0], score: 45, submitted_at: '2026-01-02T00:00:00Z' },
        ];
        render(<StudentScoresTable submissions={submissions} />);
        expect(screen.getByText('Alice')).toBeInTheDocument();
        expect(screen.getByText('Bob')).toBeInTheDocument();
        expect(screen.getByText('90%')).toBeInTheDocument();
        expect(screen.getByText('45%')).toBeInTheDocument();
    });

    it('shows green badge for high scores (>=70)', () => {
        const submissions = [{ id: 1, assignment: 1, student: 1, student_name: 'Alice', answers: [], score: 85, submitted_at: '2026-01-01T00:00:00Z' }];
        render(<StudentScoresTable submissions={submissions} />);
        expect(screen.getByText('85%').className).toContain('bg-success');
    });

    it('shows yellow badge for medium scores (50-69)', () => {
        const submissions = [{ id: 1, assignment: 1, student: 1, student_name: 'Bob', answers: [], score: 55, submitted_at: '2026-01-01T00:00:00Z' }];
        render(<StudentScoresTable submissions={submissions} />);
        expect(screen.getByText('55%').className).toContain('bg-warning');
    });

    it('shows red badge for low scores (<50)', () => {
        const submissions = [{ id: 1, assignment: 1, student: 1, student_name: 'Charlie', answers: [], score: 30, submitted_at: '2026-01-01T00:00:00Z' }];
        render(<StudentScoresTable submissions={submissions} />);
        expect(screen.getByText('30%').className).toContain('bg-danger');
    });

    it('renders table header', () => {
        const submissions = [{ id: 1, assignment: 1, student: 1, student_name: 'Alice', answers: [], score: 90, submitted_at: '2026-01-01T00:00:00Z' }];
        render(<StudentScoresTable submissions={submissions} />);
        expect(screen.getByText('Student')).toBeInTheDocument();
        expect(screen.getByText('Score')).toBeInTheDocument();
        expect(screen.getByText('Submitted')).toBeInTheDocument();
    });
});
