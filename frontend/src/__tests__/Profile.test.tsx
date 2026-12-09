import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Profile from '../pages/Profile';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useParams: () => ({ username: 'teacher1' }),
}));

jest.mock('../context/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 1, username: 'teacher1', user_type: 'teacher', full_name: 'Teacher One' },
        isAuthenticated: true,
        refreshUser: jest.fn(),
    }),
}));

const mockProfileUser = {
    id: 1, username: 'teacher1', email: 'teacher@test.com',
    full_name: 'Teacher One', user_type: 'teacher', bio: 'I teach things',
    photo: null, date_of_birth: '1990-01-01', phone_number: '555-0000',
    is_blocked: false, created_at: '', has_ai_key: true,
    status_updates: [{ id: 1, user: 1, username: 'teacher1', content: 'Excited for new semester', created_at: '2026-01-01T00:00:00Z' }],
};

const mockCourses = [
    { id: 1, title: 'Intro to CS', description: '', teacher: 1, teacher_name: 'Teacher One', code: 'CS101', start_date: null, end_date: '2026-06-15', is_active: true, created_at: '', enrolled_count: 20, average_rating: null },
];

function setupMocks() {
    mockedClient.get.mockImplementation((url: string) => {
        if (url === '/users/') return Promise.resolve({ data: [{ id: 1, username: 'teacher1' }] });
        if (url === '/users/1/') return Promise.resolve({ data: mockProfileUser });
        if (url === '/courses/') return Promise.resolve({ data: mockCourses });
        if (url === '/enrollments/') return Promise.resolve({ data: [] });
        if (url === '/assignments/') return Promise.resolve({ data: [] });
        return Promise.resolve({ data: [] });
    });
}

describe('Profile', () => {
    beforeEach(() => jest.clearAllMocks());

    it('shows loading spinner initially', () => {
        mockedClient.get.mockReturnValue(new Promise(() => { }));
        render(<BrowserRouter><Profile /></BrowserRouter>);
        expect(document.querySelector('.spinner-border')).toBeInTheDocument();
    });

    it('renders profile username', async () => {
        setupMocks();
        render(<BrowserRouter><Profile /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('teacher1')).toBeInTheDocument();
        });
    });

    it('renders profile user type', async () => {
        setupMocks();
        render(<BrowserRouter><Profile /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('teacher')).toBeInTheDocument();
        });
    });

    it('renders full name', async () => {
        setupMocks();
        render(<BrowserRouter><Profile /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Teacher One')).toBeInTheDocument();
        });
    });

    it('shows Taught Courses for teacher profile', async () => {
        setupMocks();
        render(<BrowserRouter><Profile /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Taught Courses')).toBeInTheDocument();
        });
    });

    it('renders teacher courses', async () => {
        setupMocks();
        render(<BrowserRouter><Profile /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('CS101')).toBeInTheDocument();
        });
    });

    it('shows status updates', async () => {
        setupMocks();
        render(<BrowserRouter><Profile /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Excited for new semester')).toBeInTheDocument();
        });
    });

    it('shows AI API Key settings for teacher own profile', async () => {
        setupMocks();
        render(<BrowserRouter><Profile /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('AI API Key (OpenAI)')).toBeInTheDocument();
        });
    });

    it('shows User not found for invalid user', async () => {
        mockedClient.get.mockImplementation((url: string) => {
            if (url === '/users/') return Promise.resolve({ data: [] });
            return Promise.resolve({ data: [] });
        });
        render(<BrowserRouter><Profile /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('User not found')).toBeInTheDocument();
        });
    });
});
