import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../context/AuthContext';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

const mockUser = {
    id: 1, username: 'testuser', email: 'test@test.com',
    full_name: 'Test User', user_type: 'student' as const, bio: '',
    photo: null, date_of_birth: null, phone_number: '', is_blocked: false, created_at: '',
};

function TestConsumer() {
    const { user, isAuthenticated, loading, login, register, logout, unreadCount } = useAuth();
    return (
        <div>
            <div data-testid="loading">{String(loading)}</div>
            <div data-testid="authenticated">{String(isAuthenticated)}</div>
            <div data-testid="username">{user?.username || 'none'}</div>
            <div data-testid="unread">{unreadCount}</div>
            <button onClick={() => login('user1', 'pass1')}>Login</button>
            <button onClick={() => register({ username: 'u', email: 'e@e.com', full_name: 'F', user_type: 'student', password: 'p', password_confirm: 'p' })}>Register</button>
            <button onClick={logout}>Logout</button>
        </div>
    );
}

describe('AuthContext', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        localStorage.clear();
    });

    it('shows loading true initially, then false when no token', async () => {
        mockedClient.get.mockRejectedValue(new Error('no token'));
        render(<AuthProvider><TestConsumer /></AuthProvider>);
        await waitFor(() => {
            expect(screen.getByTestId('loading').textContent).toBe('false');
        });
        expect(screen.getByTestId('authenticated').textContent).toBe('false');
    });

    it('fetches user on mount when token exists', async () => {
        localStorage.setItem('auth_token', 'test-token');
        mockedClient.get.mockResolvedValue({ data: mockUser });
        render(<AuthProvider><TestConsumer /></AuthProvider>);
        await waitFor(() => {
            expect(screen.getByTestId('username').textContent).toBe('testuser');
        });
        expect(screen.getByTestId('authenticated').textContent).toBe('true');
    });

    it('removes token if fetch user fails', async () => {
        localStorage.setItem('auth_token', 'bad-token');
        mockedClient.get.mockRejectedValue(new Error('unauthorized'));
        render(<AuthProvider><TestConsumer /></AuthProvider>);
        await waitFor(() => {
            expect(screen.getByTestId('loading').textContent).toBe('false');
        });
        expect(localStorage.getItem('auth_token')).toBeNull();
    });

    it('login stores token and sets user', async () => {
        mockedClient.get.mockRejectedValue(new Error('no token'));
        mockedClient.post.mockResolvedValue({ data: { token: 'new-token', user: mockUser } });
        render(<AuthProvider><TestConsumer /></AuthProvider>);
        await waitFor(() => {
            expect(screen.getByTestId('loading').textContent).toBe('false');
        });

        const user = userEvent.setup();
        await user.click(screen.getByText('Login'));

        await waitFor(() => {
            expect(screen.getByTestId('username').textContent).toBe('testuser');
        });
        expect(localStorage.getItem('auth_token')).toBe('new-token');
        expect(mockedClient.post).toHaveBeenCalledWith('/auth/login/', { username: 'user1', password: 'pass1' });
    });

    it('register stores token and sets user', async () => {
        mockedClient.get.mockRejectedValue(new Error('no token'));
        mockedClient.post.mockResolvedValue({ data: { token: 'reg-token', user: mockUser } });
        render(<AuthProvider><TestConsumer /></AuthProvider>);
        await waitFor(() => {
            expect(screen.getByTestId('loading').textContent).toBe('false');
        });

        const user = userEvent.setup();
        await user.click(screen.getByText('Register'));

        await waitFor(() => {
            expect(screen.getByTestId('username').textContent).toBe('testuser');
        });
        expect(localStorage.getItem('auth_token')).toBe('reg-token');
    });

    it('logout removes token and clears user', async () => {
        localStorage.setItem('auth_token', 'test-token');
        mockedClient.get.mockResolvedValue({ data: mockUser });
        render(<AuthProvider><TestConsumer /></AuthProvider>);
        await waitFor(() => {
            expect(screen.getByTestId('username').textContent).toBe('testuser');
        });

        const user = userEvent.setup();
        await user.click(screen.getByText('Logout'));

        expect(screen.getByTestId('authenticated').textContent).toBe('false');
        expect(screen.getByTestId('username').textContent).toBe('none');
        expect(localStorage.getItem('auth_token')).toBeNull();
    });

    it('throws error when useAuth is used outside AuthProvider', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => { });
        expect(() => render(<TestConsumer />)).toThrow('useAuth must be used within an AuthProvider');
        consoleSpy.mockRestore();
    });
});
