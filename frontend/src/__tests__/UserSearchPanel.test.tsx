import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import UserSearchPanel from '../components/teacher/UserSearchPanel';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

const mockUsers = [
    { id: 2, username: 'alice', email: 'alice@test.com', full_name: 'Alice Smith', user_type: 'student', bio: 'A student', photo: null, date_of_birth: null, phone_number: '', is_blocked: false, created_at: '' },
    { id: 3, username: 'bob', email: 'bob@test.com', full_name: 'Bob Jones', user_type: 'teacher', bio: 'A teacher', photo: null, date_of_birth: null, phone_number: '', is_blocked: false, created_at: '' },
];

function renderPanel() {
    mockedClient.get.mockResolvedValue({
        data: { results: mockUsers, count: 2, page: 1, page_size: 5, has_next: false },
    });
    return render(
        <BrowserRouter>
            <UserSearchPanel currentUserId={1} />
        </BrowserRouter>
    );
}

describe('UserSearchPanel', () => {
    beforeEach(() => jest.clearAllMocks());

    it('renders search input', async () => {
        renderPanel();
        await waitFor(() => {
            expect(screen.getByPlaceholderText('Search by name or email...')).toBeInTheDocument();
        });
    });

    it('renders filter checkboxes', async () => {
        renderPanel();
        await waitFor(() => {
            expect(screen.getByLabelText('Teachers')).toBeInTheDocument();
            expect(screen.getByLabelText('Students')).toBeInTheDocument();
            expect(screen.getByLabelText('Blocked')).toBeInTheDocument();
        });
    });

    it('renders user list after loading', async () => {
        renderPanel();
        await waitFor(() => {
            expect(screen.getByText('Alice Smith')).toBeInTheDocument();
            expect(screen.getByText('Bob Jones')).toBeInTheDocument();
        });
    });

    it('renders user type badges', async () => {
        renderPanel();
        await waitFor(() => {
            expect(screen.getByText('student')).toBeInTheDocument();
            expect(screen.getByText('teacher')).toBeInTheDocument();
        });
    });

    it('renders Block button for non-blocked users', async () => {
        renderPanel();
        await waitFor(() => {
            const blockButtons = screen.getAllByText('Block');
            expect(blockButtons.length).toBe(2);
        });
    });

    it('renders Delete button for users', async () => {
        renderPanel();
        await waitFor(() => {
            const deleteButtons = screen.getAllByText('Delete');
            expect(deleteButtons.length).toBe(2);
        });
    });

    it('calls block API when Block is clicked', async () => {
        mockedClient.post.mockResolvedValue({ data: {} });
        renderPanel();
        await waitFor(() => {
            expect(screen.getByText('Alice Smith')).toBeInTheDocument();
        });
        const user = userEvent.setup();
        const blockButtons = screen.getAllByText('Block');
        await user.click(blockButtons[0]);

        await waitFor(() => {
            expect(mockedClient.post).toHaveBeenCalledWith('/users/2/block/');
        });
    });

    it('shows Unblock button for blocked users', async () => {
        mockedClient.get.mockResolvedValue({
            data: { results: [{ ...mockUsers[0], is_blocked: true }], count: 1, page: 1, page_size: 5, has_next: false },
        });
        render(<BrowserRouter><UserSearchPanel currentUserId={1} /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('Unblock')).toBeInTheDocument();
            // Badge with class bg-danger for blocked user
            const badges = document.querySelectorAll('.badge.bg-danger');
            expect(badges.length).toBeGreaterThan(0);
        });
    });

    it('shows No users found when results are empty', async () => {
        mockedClient.get.mockResolvedValue({
            data: { results: [], count: 0, page: 1, page_size: 5, has_next: false },
        });
        render(<BrowserRouter><UserSearchPanel currentUserId={1} /></BrowserRouter>);
        await waitFor(() => {
            expect(screen.getByText('No users found.')).toBeInTheDocument();
        });
    });

    it('renders the section title', async () => {
        renderPanel();
        expect(screen.getByText('Students / Teachers')).toBeInTheDocument();
    });
});
