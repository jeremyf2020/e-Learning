import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FlashcardView from '../components/assignment/FlashcardView';

const mockCards = [
    { front: 'What is H2O?', back: 'Water' },
    { front: 'What is NaCl?', back: 'Salt' },
];

describe('FlashcardView', () => {
    it('renders all cards', () => {
        render(<FlashcardView cards={mockCards} />);
        expect(screen.getByText('What is H2O?')).toBeInTheDocument();
        expect(screen.getByText('What is NaCl?')).toBeInTheDocument();
    });

    it('shows card numbers', () => {
        render(<FlashcardView cards={mockCards} />);
        expect(screen.getByText('Card 1')).toBeInTheDocument();
        expect(screen.getByText('Card 2')).toBeInTheDocument();
    });

    it('shows click to flip hint', () => {
        render(<FlashcardView cards={mockCards} />);
        const hints = screen.getAllByText('(click to flip)');
        expect(hints.length).toBe(2);
    });

    it('flips card on click to show answer', async () => {
        render(<FlashcardView cards={mockCards} />);
        const user = userEvent.setup();
        const card = screen.getByText('What is H2O?').closest('.flip-card')!;
        await user.click(card);
        expect(card.classList.contains('flipped')).toBe(true);
        expect(screen.getByText('Water')).toBeInTheDocument();
    });

    it('flips card back on second click', async () => {
        render(<FlashcardView cards={mockCards} />);
        const user = userEvent.setup();
        const card = screen.getByText('What is H2O?').closest('.flip-card')!;
        await user.click(card);
        expect(card.classList.contains('flipped')).toBe(true);
        await user.click(card);
        expect(card.classList.contains('flipped')).toBe(false);
    });

    it('renders empty when no cards', () => {
        const { container } = render(<FlashcardView cards={[]} />);
        expect(container.querySelector('.flip-card')).toBeNull();
    });
});
