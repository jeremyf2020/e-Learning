import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FlashcardEditForm from '../components/assignment/FlashcardEditForm';

const mockCards = [
    { front: 'What is H2O?', back: 'Water' },
];

describe('FlashcardEditForm', () => {
    const defaultProps = {
        cards: mockCards,
        setCards: jest.fn(),
        onSave: jest.fn(),
        onCancel: jest.fn(),
        saving: false,
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders existing cards', () => {
        render(<FlashcardEditForm {...defaultProps} />);
        expect(screen.getByText('Card 1')).toBeInTheDocument();
        expect(screen.getByDisplayValue('What is H2O?')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Water')).toBeInTheDocument();
    });

    it('adds a new card when Add Card is clicked', async () => {
        render(<FlashcardEditForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('+ Add Card'));
        expect(defaultProps.setCards).toHaveBeenCalled();
        const call = defaultProps.setCards.mock.calls[0][0];
        expect(call.length).toBe(2);
    });

    it('removes card when Remove is clicked', async () => {
        render(<FlashcardEditForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Remove'));
        expect(defaultProps.setCards).toHaveBeenCalled();
        const call = defaultProps.setCards.mock.calls[0][0];
        expect(call.length).toBe(0);
    });

    it('calls onSave when Save Changes is clicked', async () => {
        render(<FlashcardEditForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Save Changes'));
        expect(defaultProps.onSave).toHaveBeenCalled();
    });

    it('calls onCancel when Cancel is clicked', async () => {
        render(<FlashcardEditForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Cancel'));
        expect(defaultProps.onCancel).toHaveBeenCalled();
    });

    it('shows Saving... when saving', () => {
        render(<FlashcardEditForm {...defaultProps} saving={true} />);
        expect(screen.getByText('Saving...')).toBeDisabled();
    });

    it('shows front and back labels', () => {
        render(<FlashcardEditForm {...defaultProps} />);
        expect(screen.getByText(/Front/)).toBeInTheDocument();
        expect(screen.getByText(/Back/)).toBeInTheDocument();
    });
});
