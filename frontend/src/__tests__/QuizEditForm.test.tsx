import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QuizEditForm from '../components/assignment/QuizEditForm';

const mockQuestions = [
    { question: 'What is 2+2?', options: ['3', '4', '5', '6'], correct: 1 },
];

describe('QuizEditForm', () => {
    const defaultProps = {
        questions: mockQuestions,
        setQuestions: jest.fn(),
        onSave: jest.fn(),
        onCancel: jest.fn(),
        saving: false,
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders existing questions', () => {
        render(<QuizEditForm {...defaultProps} />);
        expect(screen.getByText('Q1')).toBeInTheDocument();
        expect(screen.getByDisplayValue('What is 2+2?')).toBeInTheDocument();
    });

    it('renders option inputs', () => {
        render(<QuizEditForm {...defaultProps} />);
        expect(screen.getByDisplayValue('3')).toBeInTheDocument();
        expect(screen.getByDisplayValue('4')).toBeInTheDocument();
        expect(screen.getByDisplayValue('5')).toBeInTheDocument();
        expect(screen.getByDisplayValue('6')).toBeInTheDocument();
    });

    it('calls setQuestions when question text changes', async () => {
        render(<QuizEditForm {...defaultProps} />);
        const user = userEvent.setup();
        const input = screen.getByDisplayValue('What is 2+2?');
        await user.clear(input);
        await user.type(input, 'New question');
        expect(defaultProps.setQuestions).toHaveBeenCalled();
    });

    it('adds a new question when Add Question is clicked', async () => {
        render(<QuizEditForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('+ Add Question'));
        expect(defaultProps.setQuestions).toHaveBeenCalled();
        const call = defaultProps.setQuestions.mock.calls[0][0];
        expect(call.length).toBe(2);
    });

    it('removes question when Remove is clicked', async () => {
        render(<QuizEditForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Remove'));
        expect(defaultProps.setQuestions).toHaveBeenCalled();
        const call = defaultProps.setQuestions.mock.calls[0][0];
        expect(call.length).toBe(0);
    });

    it('calls onSave when Save Changes is clicked', async () => {
        render(<QuizEditForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Save Changes'));
        expect(defaultProps.onSave).toHaveBeenCalled();
    });

    it('calls onCancel when Cancel is clicked', async () => {
        render(<QuizEditForm {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Cancel'));
        expect(defaultProps.onCancel).toHaveBeenCalled();
    });

    it('shows Saving... when saving is true', () => {
        render(<QuizEditForm {...defaultProps} saving={true} />);
        expect(screen.getByText('Saving...')).toBeInTheDocument();
    });

    it('disables save button when saving', () => {
        render(<QuizEditForm {...defaultProps} saving={true} />);
        expect(screen.getByText('Saving...')).toBeDisabled();
    });
});
