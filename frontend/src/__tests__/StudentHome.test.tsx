import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import StudentHome from '../pages/StudentHome';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

jest.mock('../context/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 1, username: 'student1', user_type: 'student', full_name: 'Student One', photo: null },
        isAuthenticated: true,
    }),
}));

const mockEnrollments = [
    { id: 1, student: 1, student_name: 'student1', course: 1, course_title: 'CS101', enrolled_at: '2026-01-01', is_active: true, completed: false },
];

const mockCourses = [
    { id: 1, title: 'Intro to CS', description: 'Learn CS', teacher: 2, teacher_name: 'Dr. Smith', code: 'CS101', start_date: null, end_date: '2026-06-15', is_active: true, created_at: '', enrolled_count: 25, average_rating: null },
    { id: 2, title: 'Math 101', description: 'Learn Math', teacher: 3, teacher_name: 'Dr. Jones', code: 'MATH101', start_date: null, end_date: null, is_active: true, created_at: '', enrolled_count: 10, average_rating: null },
];

const mockStatuses = [
    { id: 1, user: 1, username: 'student1', content: 'Working on homework', created_at: '2026-01-15T10:00:00Z' },
];

const mockAssignments = [
    { id: 1, course: 1, course_title: 'Intro to CS', title: 'Quiz 1', assignment_type: 'quiz', content: {}, source_file: null, created_by: 2, created_by_name: 'Dr. Smith', created_at: '', deadline: '2026-06-01T23:59:00Z', submission_count: 0 },
];

function setupMocks() {
    mockedClient.get.mockImplementation((url: string) => {
        if (url === '/enrollments/') return Promise.resolve({ data: mockEnrollments });
        if (url === '/courses/') return Promise.resolve({ data: mockCourses });
        if (url === '/status-updates/') return Promise.resolve({ data: mockStatuses });
        if (url === '/assignments/') return Promise.resolve({ data: mockAssignments });
        return Promise.resolve({ data: [] });
    });
}

async function renderAndWait() {
    setupMocks();
    render(
        <BrowserRouter>
            <StudentHome />
        </BrowserRouter>
    );
    await waitFor(() => {
        expect(screen.getByText('My Courses')).toBeInTheDocument();
    });
}

describe('StudentHome', () => {
    beforeEach(() => jest.clearAllMocks());

    it('shows loading spinner initially', () => {
        mockedClient.get.mockReturnValue(new Promise(() => { }));
        render(<BrowserRouter><StudentHome /></BrowserRouter>);
        expect(document.querySelector('.spinner-border')).toBeInTheDocument();
    });

    it('renders enrolled courses', async () => {
        await renderAndWait();
        expect(screen.getByText('CS101')).toBeInTheDocument();
        expect(screen.getByText('Intro to CS')).toBeInTheDocument();
    });

    it('renders available courses', async () => {
        await renderAndWait();
        expect(screen.getByText('Available Courses')).toBeInTheDocument();
        expect(screen.getByText('MATH101')).toBeInTheDocument();
    });

    it('shows Enroll button for available courses', async () => {
        await renderAndWait();
        expect(screen.getByText('Enroll')).toBeInTheDocument();
    });

    it('renders status updates (feeds)', async () => {
        await renderAndWait();
        expect(screen.getByText('Feeds')).toBeInTheDocument();
        expect(screen.getByText('Working on homework')).toBeInTheDocument();
    });

    it('renders deadlines table', async () => {
        await renderAndWait();
        expect(screen.getByText('Deadlines')).toBeInTheDocument();
    });

    it('renders status post form', async () => {
        await renderAndWait();
        expect(screen.getByPlaceholderText("What's on your mind?")).toBeInTheDocument();
        expect(screen.getByText('Post')).toBeInTheDocument();
    });

    it('handles post status', async () => {
        mockedClient.post.mockResolvedValue({ data: { id: 2, user: 1, username: 'student1', content: 'New post', created_at: '2026-01-16T00:00:00Z' } });
        await renderAndWait();
        const user = userEvent.setup();
        await user.type(screen.getByPlaceholderText("What's on your mind?"), 'New post');
        await user.click(screen.getByText('Post'));

        await waitFor(() => {
            expect(mockedClient.post).toHaveBeenCalledWith('/status-updates/', { content: 'New post' });
        });
    });

    it('handles enroll', async () => {
        mockedClient.post.mockResolvedValue({ data: {} });
        await renderAndWait();
        const user = userEvent.setup();
        await user.click(screen.getByText('Enroll'));

        await waitFor(() => {
            expect(mockedClient.post).toHaveBeenCalledWith('/courses/2/enroll/');
        });
    });

    it('shows profile summary card', async () => {
        await renderAndWait();
        expect(screen.getByText('View Profile')).toBeInTheDocument();
        expect(screen.getByText('Student One')).toBeInTheDocument();
    });

    it('shows not enrolled message when no enrollments', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/enrollments/') return Promise.resolve({ data: [] });
            if (url === '/courses/') return Promise.resolve({ data: mockCourses });
            if (url === '/status-updates/') return Promise.resolve({ data: [] });
            if (url === '/assignments/') return Promise.resolve({ data: [] });
            return Promise.resolve({ data: [] });
        });
        render(<BrowserRouter><StudentHome /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Not enrolled in any courses yet.')).toBeInTheDocument();
        });
    });
});
