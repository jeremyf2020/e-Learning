import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import Classroom from '../pages/Classroom';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

// Mock scrollIntoView for jsdom
Element.prototype.scrollIntoView = jest.fn();

jest.mock('../context/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 1, username: 'teacher1', user_type: 'teacher', full_name: 'Teacher One' },
        isAuthenticated: true,
    }),
}));

// Mock the WebSocket hook
jest.mock('../hooks/useClassroomSocket', () => ({
    __esModule: true,
    default: () => ({
        wsRef: { current: null },
        chatMessages: [
            { id: 1, username: 'teacher1', message: 'Welcome!', user_type: 'teacher' },
            { id: 2, username: 'student1', message: 'Thanks!', user_type: 'student' },
        ],
        setChatMessages: jest.fn(),
        actionsRef: { current: [] },
        replayAll: jest.fn(),
        teacherStreaming: false,
        micActive: false,
        handleMicToggle: jest.fn(),
        toast: '',
        audioContextRef: { current: null },
    }),
}));

const mockRooms = [
    { id: 1, name: 'Room A', participants: [1, 2], participant_names: ['teacher1', 'student1'], last_message: null, created_at: '', updated_at: '' },
    { id: 2, name: 'Room B', participants: [1], participant_names: ['teacher1'], last_message: null, created_at: '', updated_at: '' },
];

function setupMocks() {
    mockedClient.get.mockResolvedValue({ data: mockRooms });
}

describe('Classroom', () => {
    beforeEach(() => jest.clearAllMocks());

    it('shows loading spinner initially', () => {
        mockedClient.get.mockReturnValue(new Promise(() => { }));
        render(<BrowserRouter><Classroom /></BrowserRouter>);
        expect(document.querySelector('.spinner-border')).toBeInTheDocument();
    });

    it('renders room selector with rooms', async () => {
        setupMocks();
        render(<BrowserRouter><Classroom /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText(/Room A/)).toBeInTheDocument();
        });
    });

    it('shows new room form for teacher', async () => {
        setupMocks();
        render(<BrowserRouter><Classroom /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByPlaceholderText('New room...')).toBeInTheDocument();
        });
    });

    it('renders whiteboard toolbar for teacher', async () => {
        setupMocks();
        render(<BrowserRouter><Classroom /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByTitle('Pen')).toBeInTheDocument();
            expect(screen.getByTitle('Line')).toBeInTheDocument();
            expect(screen.getByText('Clear All')).toBeInTheDocument();
        });
    });

    it('renders Live Chat panel', async () => {
        setupMocks();
        render(<BrowserRouter><Classroom /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Live Chat')).toBeInTheDocument();
            expect(screen.getByText('Welcome!')).toBeInTheDocument();
            expect(screen.getByText('Thanks!')).toBeInTheDocument();
        });
    });

    it('renders chat input', async () => {
        setupMocks();
        render(<BrowserRouter><Classroom /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByPlaceholderText('Say something...')).toBeInTheDocument();
            expect(screen.getByText('Send')).toBeInTheDocument();
        });
    });

    it('shows participant names', async () => {
        setupMocks();
        render(<BrowserRouter><Classroom /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('teacher1, student1')).toBeInTheDocument();
        });
    });

    it('creates new room', async () => {
        setupMocks();
        mockedClient.post.mockResolvedValue({
            data: { id: 3, name: 'New Room', participants: [1], participant_names: ['teacher1'], last_message: null, created_at: '', updated_at: '' },
        });
        render(<BrowserRouter><Classroom /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByPlaceholderText('New room...')).toBeInTheDocument();
        });

        const user = userEvent.setup();
        await user.type(screen.getByPlaceholderText('New room...'), 'New Room');
        await user.click(screen.getByText('+'));

        await waitFor(() => {
            expect(mockedClient.post).toHaveBeenCalledWith('/classrooms/', { name: 'New Room', participants: [1] });
        });
    });
});
