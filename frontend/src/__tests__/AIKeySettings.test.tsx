import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AIKeySettings from '../components/profile/AIKeySettings';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

const mockUser = {
    id: 1, username: 'teacher1', email: 'teacher@test.com',
    full_name: 'Teacher One', user_type: 'teacher' as const, bio: '',
    photo: null, date_of_birth: null, phone_number: '', is_blocked: false, created_at: '',
    has_ai_key: false,
};

describe('AIKeySettings', () => {
    const defaultProps = {
        profileUser: mockUser,
        onSaveKey: jest.fn(),
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders the AI API Key header', () => {
        render(<AIKeySettings {...defaultProps} />);
        expect(screen.getByText('AI API Key (OpenAI)')).toBeInTheDocument();
    });

    it('renders description text', () => {
        render(<AIKeySettings {...defaultProps} />);
        expect(screen.getByText(/Set your OpenAI API key/)).toBeInTheDocument();
    });

    it('renders password input with placeholder', () => {
        render(<AIKeySettings {...defaultProps} />);
        expect(screen.getByPlaceholderText('sk-...')).toBeInTheDocument();
    });

    it('shows configured message when has_ai_key is true', () => {
        render(<AIKeySettings {...defaultProps} profileUser={{ ...mockUser, has_ai_key: true }} />);
        expect(screen.getByText('API key is configured.')).toBeInTheDocument();
    });

    it('shows update placeholder when has_ai_key is true', () => {
        render(<AIKeySettings {...defaultProps} profileUser={{ ...mockUser, has_ai_key: true }} />);
        expect(screen.getByPlaceholderText('Enter new key to update...')).toBeInTheDocument();
    });

    it('disables Save button when input is empty', () => {
        render(<AIKeySettings {...defaultProps} />);
        expect(screen.getByText('Save')).toBeDisabled();
    });

    it('calls API and onSaveKey when Save is clicked', async () => {
        mockedClient.patch.mockResolvedValue({ data: {} });
        render(<AIKeySettings {...defaultProps} />);
        const user = userEvent.setup();
        await user.type(screen.getByPlaceholderText('sk-...'), 'sk-test-key');
        await user.click(screen.getByText('Save'));

        await waitFor(() => {
            expect(mockedClient.patch).toHaveBeenCalledWith(
                '/users/update_profile/',
                expect.any(FormData),
                expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } })
            );
        });
        expect(defaultProps.onSaveKey).toHaveBeenCalledWith(true);
    });

    it('shows saved message after successful save', async () => {
        mockedClient.patch.mockResolvedValue({ data: {} });
        render(<AIKeySettings {...defaultProps} />);
        const user = userEvent.setup();
        await user.type(screen.getByPlaceholderText('sk-...'), 'sk-test-key');
        await user.click(screen.getByText('Save'));

        await waitFor(() => {
            expect(screen.getByText('API key saved!')).toBeInTheDocument();
        });
    });
});
