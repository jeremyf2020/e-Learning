import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import StudentListPanel from '../components/course/StudentListPanel';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

const mockStudents = [
    { id: 1, student: 10, student_name: 'Alice', course: 1, course_title: 'CS101', enrolled_at: '2026-01-01T00:00:00Z', is_active: true, completed: false },
    { id: 2, student: 11, student_name: 'Bob', course: 1, course_title: 'CS101', enrolled_at: '2026-01-02T00:00:00Z', is_active: true, completed: false },
];

function renderPanel(props: Partial<React.ComponentProps<typeof StudentListPanel>> = {}) {
    const defaultProps = {
        courseId: '1',
        isOwner: true,
        students: mockStudents,
        setStudents: jest.fn(),
        ...props,
    };
    return render(
        <BrowserRouter>
            <StudentListPanel {...defaultProps} />
        </BrowserRouter>
    );
}

describe('StudentListPanel', () => {
    beforeEach(() => jest.clearAllMocks());

    it('renders student count', () => {
        renderPanel();
        expect(screen.getByText('Students (2)')).toBeInTheDocument();
    });

    it('renders student names', () => {
        renderPanel();
        expect(screen.getByText('Alice')).toBeInTheDocument();
        expect(screen.getByText('Bob')).toBeInTheDocument();
    });

    it('shows Classmates header for non-owner', () => {
        renderPanel({ isOwner: false });
        expect(screen.getByText('Classmates (2)')).toBeInTheDocument();
    });

    it('shows Add Student button for owner', () => {
        renderPanel();
        expect(screen.getByText('+ Add Student')).toBeInTheDocument();
    });

    it('hides Add Student button for non-owner', () => {
        renderPanel({ isOwner: false });
        expect(screen.queryByText('+ Add Student')).not.toBeInTheDocument();
    });

    it('shows Remove button for owner', () => {
        renderPanel();
        const removeButtons = screen.getAllByText('Remove');
        expect(removeButtons.length).toBe(2);
    });

    it('hides Remove button for non-owner', () => {
        renderPanel({ isOwner: false });
        expect(screen.queryByText('Remove')).not.toBeInTheDocument();
    });

    it('shows empty state when no students', () => {
        renderPanel({ students: [] });
        expect(screen.getByText('No students enrolled.')).toBeInTheDocument();
    });

    it('filters students by search query', async () => {
        renderPanel();
        const user = userEvent.setup();
        await user.type(screen.getByPlaceholderText('Search enrolled students...'), 'Alice');
        expect(screen.getByText('Alice')).toBeInTheDocument();
        expect(screen.queryByText('Bob')).not.toBeInTheDocument();
    });

    it('calls block API when Remove is clicked', async () => {
        const setStudents = jest.fn();
        mockedClient.post.mockResolvedValue({ data: {} });
        renderPanel({ setStudents });
        const user = userEvent.setup();
        const removeButtons = screen.getAllByText('Remove');
        await user.click(removeButtons[0]);

        await waitFor(() => {
            expect(mockedClient.post).toHaveBeenCalledWith('/courses/1/block/10/');
        });
    });

    it('shows add student search form when Add Student is clicked', async () => {
        renderPanel();
        const user = userEvent.setup();
        await user.click(screen.getByText('+ Add Student'));
        expect(screen.getByPlaceholderText('Search students by name or email...')).toBeInTheDocument();
    });
});
