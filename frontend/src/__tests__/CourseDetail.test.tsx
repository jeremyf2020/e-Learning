import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import CourseDetail from '../pages/CourseDetail';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useParams: () => ({ id: '1' }),
    useNavigate: () => jest.fn(),
}));

jest.mock('../context/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 1, username: 'teacher1', user_type: 'teacher', full_name: 'Teacher One' },
        isAuthenticated: true,
    }),
}));

const mockCourse = {
    id: 1, title: 'Intro to CS', description: 'Learn CS basics', teacher: 1,
    teacher_name: 'Teacher One', code: 'CS101', start_date: null, end_date: null,
    is_active: true, created_at: '', enrolled_count: 25, average_rating: 4.2,
};

const mockMaterials = [
    { id: 1, course: 1, title: 'Lecture 1', description: 'First lecture', material_type: 'document', file: '/media/lecture1.pdf', uploaded_by: 1, uploaded_by_name: 'Teacher One', uploaded_at: '2026-01-01T00:00:00Z' },
];

const mockAssignments = [
    { id: 1, course: 1, course_title: 'Intro to CS', title: 'Quiz 1', assignment_type: 'quiz', content: {}, source_file: null, created_by: 1, created_by_name: 'Teacher One', created_at: '2026-01-10T00:00:00Z', deadline: null, submission_count: 5 },
];

const mockFeedbacks = [
    { id: 1, course: 1, student: 2, student_name: 'Student One', rating: 5, comment: 'Great course!', created_at: '2026-01-15T00:00:00Z' },
];

const mockStudents = [
    { id: 1, student: 2, student_name: 'Student One', course: 1, course_title: 'CS101', enrolled_at: '2026-01-01T00:00:00Z', is_active: true, completed: false },
];

function setupMocks() {
    mockedClient.get.mockImplementation((url: string) => {
        if (url === '/courses/1/') return Promise.resolve({ data: mockCourse });
        if (url === '/courses/1/materials/') return Promise.resolve({ data: mockMaterials });
        if (url.startsWith('/feedback/')) return Promise.resolve({ data: mockFeedbacks });
        if (url.startsWith('/assignments/')) return Promise.resolve({ data: mockAssignments });
        if (url === '/courses/1/students/') return Promise.resolve({ data: mockStudents });
        return Promise.resolve({ data: [] });
    });
}

describe('CourseDetail', () => {
    beforeEach(() => jest.clearAllMocks());

    it('shows loading spinner initially', () => {
        mockedClient.get.mockReturnValue(new Promise(() => { }));
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        expect(document.querySelector('.spinner-border')).toBeInTheDocument();
    });

    it('renders course info', async () => {
        setupMocks();
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('CS101 - Intro to CS')).toBeInTheDocument();
            expect(screen.getByText('Teacher One')).toBeInTheDocument();
            expect(screen.getByText('Learn CS basics')).toBeInTheDocument();
        });
    });

    it('shows rating badge', async () => {
        setupMocks();
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText(/Rating: 4.2/)).toBeInTheDocument();
        });
    });

    it('renders materials section', async () => {
        setupMocks();
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Course Materials')).toBeInTheDocument();
            expect(screen.getByText('Lecture 1')).toBeInTheDocument();
        });
    });

    it('renders assignments section', async () => {
        setupMocks();
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Assignments')).toBeInTheDocument();
            expect(screen.getByText('Quiz 1')).toBeInTheDocument();
        });
    });

    it('renders feedback section', async () => {
        setupMocks();
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Feedback')).toBeInTheDocument();
            expect(screen.getByText('Great course!')).toBeInTheDocument();
        });
    });

    it('shows Delete Course button for owner', async () => {
        setupMocks();
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Delete Course')).toBeInTheDocument();
        });
    });

    it('shows Upload button for owner', async () => {
        setupMocks();
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('+ Upload')).toBeInTheDocument();
        });
    });

    it('shows Generate with AI button for owner', async () => {
        setupMocks();
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('+ Generate with AI')).toBeInTheDocument();
        });
    });

    it('shows Course not found when course fails to load', async () => {
        mockedClient.get.mockRejectedValue(new Error('Not found'));
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Course not found')).toBeInTheDocument();
        });
    });

    it('shows empty materials message', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/courses/1/') return Promise.resolve({ data: { ...mockCourse, average_rating: null } });
            if (url === '/courses/1/students/') return Promise.resolve({ data: [] });
            return Promise.resolve({ data: [] });
        });
        render(<BrowserRouter><CourseDetail /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('No materials uploaded yet.')).toBeInTheDocument();
        });
    });
});
