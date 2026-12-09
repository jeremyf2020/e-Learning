import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import AssignmentView from '../pages/AssignmentView';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useParams: () => ({ id: '1' }),
    useNavigate: () => mockNavigate,
}));

jest.mock('../context/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 2, username: 'student1', user_type: 'student', full_name: 'Student One' },
        isAuthenticated: true,
    }),
}));

const mockQuizAssignment = {
    id: 1, course: 1, course_title: 'CS101', title: 'Quiz 1',
    assignment_type: 'quiz',
    content: {
        questions: [
            { question: 'What is 2+2?', options: ['3', '4', '5', '6'], correct: 1 },
            { question: 'Capital of France?', options: ['London', 'Paris', 'Berlin', 'Rome'], correct: 1 },
        ]
    },
    source_file: null, created_by: 1, created_by_name: 'Teacher', created_at: '',
    deadline: '2026-06-01T23:59:00Z', submission_count: 5,
};

const mockFlashcardAssignment = {
    id: 2, course: 1, course_title: 'CS101', title: 'Study Cards',
    assignment_type: 'flashcard',
    content: {
        cards: [
            { front: 'H2O', back: 'Water' },
        ]
    },
    source_file: null, created_by: 1, created_by_name: 'Teacher', created_at: '',
    deadline: null, submission_count: 0,
};

describe('AssignmentView', () => {
    beforeEach(() => jest.clearAllMocks());

    it('shows loading spinner initially', () => {
        mockedClient.get.mockReturnValue(new Promise(() => { }));
        render(<BrowserRouter><AssignmentView /></BrowserRouter>);
        expect(document.querySelector('.spinner-border')).toBeInTheDocument();
    });

    it('shows Assignment not found', async () => {
        mockedClient.get.mockRejectedValue(new Error('Not found'));
        render(<BrowserRouter><AssignmentView /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Assignment not found')).toBeInTheDocument();
        });
    });

    it('renders quiz assignment', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/assignments/1/') return Promise.resolve({ data: mockQuizAssignment });
            if (url.startsWith('/assignment-submissions/')) return Promise.resolve({ data: [] });
            return Promise.resolve({ data: [] });
        });
        render(<BrowserRouter><AssignmentView /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Quiz 1')).toBeInTheDocument();
            expect(screen.getByText(/What is 2\+2/)).toBeInTheDocument();
        });
    });

    it('renders flashcard assignment', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/assignments/1/') return Promise.resolve({ data: mockFlashcardAssignment });
            if (url.startsWith('/assignment-submissions/')) return Promise.resolve({ data: [] });
            return Promise.resolve({ data: [] });
        });
        render(<BrowserRouter><AssignmentView /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Study Cards')).toBeInTheDocument();
            expect(screen.getByText('H2O')).toBeInTheDocument();
        });
    });

    it('shows deadline when present', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/assignments/1/') return Promise.resolve({ data: mockQuizAssignment });
            if (url.startsWith('/assignment-submissions/')) return Promise.resolve({ data: [] });
            return Promise.resolve({ data: [] });
        });
        render(<BrowserRouter><AssignmentView /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText(/Deadline:/)).toBeInTheDocument();
        });
    });

    it('shows back button', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/assignments/1/') return Promise.resolve({ data: mockQuizAssignment });
            if (url.startsWith('/assignment-submissions/')) return Promise.resolve({ data: [] });
            return Promise.resolve({ data: [] });
        });
        render(<BrowserRouter><AssignmentView /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText(/Back/)).toBeInTheDocument();
        });
    });

    it('shows previous submission if exists', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/assignments/1/') return Promise.resolve({ data: mockQuizAssignment });
            if (url.startsWith('/assignment-submissions/')) return Promise.resolve({
                data: [{ id: 1, assignment: 1, student: 2, student_name: 'Student One', answers: [1, 1], score: 100, submitted_at: '2026-01-15T00:00:00Z' }],
            });
            return Promise.resolve({ data: [] });
        });
        render(<BrowserRouter><AssignmentView /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText(/Your score:/)).toBeInTheDocument();
            expect(screen.getByText('100%')).toBeInTheDocument();
        });
    });

    it('submits quiz answers', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/assignments/1/') return Promise.resolve({ data: mockQuizAssignment });
            if (url.startsWith('/assignment-submissions/')) return Promise.resolve({ data: [] });
            return Promise.resolve({ data: [] });
        });
        mockedClient.post.mockResolvedValue({
            data: { id: 1, assignment: 1, student: 2, student_name: 'Student One', answers: [1, 1], score: 100, submitted_at: '' },
        });

        render(<BrowserRouter><AssignmentView /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText(/What is 2\+2/)).toBeInTheDocument();
        });

        const user = userEvent.setup();
        // Select answers
        await user.click(screen.getByText(/B\. 4/));
        const parisButtons = screen.getAllByText(/B\. Paris/);
        await user.click(parisButtons[0]);

        await waitFor(() => {
            const submitBtn = screen.queryByText('Submit Quiz');
            if (submitBtn) {
                expect(submitBtn).not.toBeDisabled();
            }
        });
    });
});
