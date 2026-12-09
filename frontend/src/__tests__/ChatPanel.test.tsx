import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChatPanel from '../components/classroom/ChatPanel';

// Mock scrollIntoView for jsdom
Element.prototype.scrollIntoView = jest.fn();

const mockMessages = [
    { id: 1, username: 'teacher1', message: 'Hello class!', user_type: 'teacher' as const },
    { id: 2, username: 'student1', message: 'Hi teacher!', user_type: 'student' as const },
];

describe('ChatPanel', () => {
    const chatEndRef = { current: { scrollIntoView: jest.fn() } } as any;

    const defaultProps = {
        chatMessages: mockMessages,
        newMessage: '',
        setNewMessage: jest.fn(),
        handleSend: jest.fn(),
        user: { id: 2, username: 'student1', email: '', full_name: '', user_type: 'student' as const, bio: '', photo: null, date_of_birth: null, phone_number: '', is_blocked: false, created_at: '' },
        chatEndRef,
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders Live Chat header', () => {
        render(<ChatPanel {...defaultProps} />);
        expect(screen.getByText('Live Chat')).toBeInTheDocument();
    });

    it('renders chat messages', () => {
        render(<ChatPanel {...defaultProps} />);
        expect(screen.getByText('Hello class!')).toBeInTheDocument();
        expect(screen.getByText('Hi teacher!')).toBeInTheDocument();
    });

    it('renders usernames with messages', () => {
        render(<ChatPanel {...defaultProps} />);
        expect(screen.getByText('teacher1')).toBeInTheDocument();
        expect(screen.getByText('student1')).toBeInTheDocument();
    });

    it('renders input field with placeholder', () => {
        render(<ChatPanel {...defaultProps} />);
        expect(screen.getByPlaceholderText('Say something...')).toBeInTheDocument();
    });

    it('renders send button', () => {
        render(<ChatPanel {...defaultProps} />);
        expect(screen.getByText('Send')).toBeInTheDocument();
    });

    it('calls setNewMessage on input change', async () => {
        render(<ChatPanel {...defaultProps} />);
        const user = userEvent.setup();
        await user.type(screen.getByPlaceholderText('Say something...'), 'Hello');
        expect(defaultProps.setNewMessage).toHaveBeenCalled();
    });

    it('calls handleSend on form submit', async () => {
        render(<ChatPanel {...defaultProps} newMessage="test" />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Send'));
        expect(defaultProps.handleSend).toHaveBeenCalled();
    });

    it('shows empty state when no messages', () => {
        render(<ChatPanel {...defaultProps} chatMessages={[]} />);
        expect(screen.queryByText('Hello class!')).not.toBeInTheDocument();
    });
});
