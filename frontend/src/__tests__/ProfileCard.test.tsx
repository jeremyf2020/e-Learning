import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfileCard from '../components/profile/ProfileCard';

const mockUser = {
    id: 1, username: 'testuser', email: 'test@test.com',
    full_name: 'Test User', user_type: 'student' as const, bio: 'A test bio',
    photo: null, date_of_birth: '2000-01-01', phone_number: '555-1234',
    is_blocked: false, created_at: '',
};

describe('ProfileCard', () => {
    const defaultProps = {
        profileUser: mockUser,
        isOwnProfile: true,
        onSave: jest.fn(),
        onPhotoUpload: jest.fn(),
        editing: false,
        setEditing: jest.fn(),
        editData: { full_name: 'Test User', bio: 'A test bio', phone_number: '555-1234', date_of_birth: '2000-01-01' },
        setEditData: jest.fn(),
        uploading: false,
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders username', () => {
        render(<ProfileCard {...defaultProps} />);
        expect(screen.getByText('testuser')).toBeInTheDocument();
    });

    it('renders user type badge', () => {
        render(<ProfileCard {...defaultProps} />);
        expect(screen.getByText('student')).toBeInTheDocument();
    });

    it('renders full name', () => {
        render(<ProfileCard {...defaultProps} />);
        expect(screen.getByText('Test User')).toBeInTheDocument();
    });

    it('renders bio', () => {
        render(<ProfileCard {...defaultProps} />);
        expect(screen.getByText('A test bio')).toBeInTheDocument();
    });

    it('renders email', () => {
        render(<ProfileCard {...defaultProps} />);
        expect(screen.getByText('test@test.com')).toBeInTheDocument();
    });

    it('shows Edit Profile button for own profile', () => {
        render(<ProfileCard {...defaultProps} />);
        expect(screen.getByText('Edit Profile')).toBeInTheDocument();
    });

    it('hides Edit Profile button for other profiles', () => {
        render(<ProfileCard {...defaultProps} isOwnProfile={false} />);
        expect(screen.queryByText('Edit Profile')).not.toBeInTheDocument();
    });

    it('enters edit mode when Edit Profile is clicked', async () => {
        render(<ProfileCard {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Edit Profile'));
        expect(defaultProps.setEditing).toHaveBeenCalledWith(true);
    });

    it('shows edit form in editing mode', () => {
        render(<ProfileCard {...defaultProps} editing={true} />);
        expect(screen.getByText('Full Name')).toBeInTheDocument();
        expect(screen.getByText('Bio')).toBeInTheDocument();
        expect(screen.getByText('Phone')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Test User')).toBeInTheDocument();
        expect(screen.getByText('Save')).toBeInTheDocument();
        expect(screen.getByText('Cancel')).toBeInTheDocument();
    });

    it('calls onSave when Save is clicked', async () => {
        render(<ProfileCard {...defaultProps} editing={true} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Save'));
        expect(defaultProps.onSave).toHaveBeenCalled();
    });

    it('shows avatar initial when no photo', () => {
        render(<ProfileCard {...defaultProps} />);
        expect(screen.getByText('T')).toBeInTheDocument(); // first char of 'testuser'
    });
});
