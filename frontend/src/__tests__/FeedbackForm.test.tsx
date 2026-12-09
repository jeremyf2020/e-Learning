import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FeedbackForm from '../components/course/FeedbackForm';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

describe('FeedbackForm', () => {
    const defaultProps = {
        courseId: '1',
        onSubmitted: jest.fn(),
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders rating selector', () => {
        render(<FeedbackForm {...defaultProps} />);
        expect(screen.getByText(/Rating/)).toBeInTheDocument();
        expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    it('renders comment textarea', () => {
        render(<FeedbackForm {...defaultProps} />);
        expect(screen.getByPlaceholderText('Your comment...')).toBeInTheDocument();
    });

    it('renders Submit button', () => {
        render(<FeedbackForm {...defaultProps} />);
        expect(screen.getByText('Submit')).toBeInTheDocument();
    });

    it('submits feedback and calls onSubmitted', async () => {
        mockedClient.post.mockResolvedValue({ data: {} });
        render(<FeedbackForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.type(screen.getByPlaceholderText('Your comment...'), 'Great course!');
        await user.click(screen.getByText('Submit'));

        await waitFor(() => {
            expect(mockedClient.post).toHaveBeenCalledWith('/feedback/', {
                course: 1, rating: 5, comment: 'Great course!',
            });
        });
        expect(defaultProps.onSubmitted).toHaveBeenCalled();
    });

    it('has rating options 1-5', () => {
        render(<FeedbackForm {...defaultProps} />);
        const select = screen.getByRole('combobox');
        const options = select.querySelectorAll('option');
        expect(options.length).toBe(5);
    });
});
