import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QuizView from '../components/assignment/QuizView';

const mockQuestions = [
    { question: 'What is 2+2?', options: ['3', '4', '5', '6'], correct: 1 },
    { question: 'Capital of France?', options: ['London', 'Paris', 'Berlin', 'Rome'], correct: 1 },
];

describe('QuizView', () => {
    const defaultProps = {
        questions: mockQuestions,
        answers: [-1, -1],
        setAnswers: jest.fn(),
        submitted: false,
        submission: null,
        isTeacher: false,
        showAnswerKey: false,
        handleSubmitQuiz: jest.fn(),
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders all questions', () => {
        render(<QuizView {...defaultProps} />);
        expect(screen.getByText(/What is 2\+2/)).toBeInTheDocument();
        expect(screen.getByText(/Capital of France/)).toBeInTheDocument();
    });

    it('renders answer options', () => {
        render(<QuizView {...defaultProps} />);
        expect(screen.getByText(/A\. 3/)).toBeInTheDocument();
        expect(screen.getByText(/B\. 4/)).toBeInTheDocument();
    });

    it('calls setAnswers when student selects an option', async () => {
        render(<QuizView {...defaultProps} />);
        const user = userEvent.setup();
        await user.click(screen.getByText(/B\. 4/));
        expect(defaultProps.setAnswers).toHaveBeenCalled();
    });

    it('shows submit button disabled when not all answered', () => {
        render(<QuizView {...defaultProps} />);
        const btn = screen.getByText(/Answer all questions to submit/);
        expect(btn).toBeDisabled();
    });

    it('shows submit button enabled when all answered', () => {
        render(<QuizView {...defaultProps} answers={[1, 1]} />);
        const btn = screen.getByText('Submit Quiz');
        expect(btn).not.toBeDisabled();
    });

    it('calls handleSubmitQuiz on submit click', async () => {
        render(<QuizView {...defaultProps} answers={[1, 1]} />);
        const user = userEvent.setup();
        await user.click(screen.getByText('Submit Quiz'));
        expect(defaultProps.handleSubmitQuiz).toHaveBeenCalled();
    });

    it('shows score after submission', () => {
        render(
            <QuizView
                {...defaultProps}
                answers={[1, 1]}
                submitted={true}
                submission={{ id: 1, assignment: 1, student: 1, student_name: 'Test', answers: [1, 1], score: 100, submitted_at: '' }}
            />
        );
        expect(screen.getByText(/Your score:/)).toBeInTheDocument();
        expect(screen.getByText('100%')).toBeInTheDocument();
    });

    it('hides submit button for teachers', () => {
        render(<QuizView {...defaultProps} isTeacher={true} />);
        expect(screen.queryByText(/Submit Quiz/)).not.toBeInTheDocument();
        expect(screen.queryByText(/Answer all questions/)).not.toBeInTheDocument();
    });

    it('shows correct answers when teacher views answer key', () => {
        render(<QuizView {...defaultProps} isTeacher={true} showAnswerKey={true} />);
        // Correct answers should have btn-success class
        const buttons = screen.getAllByRole('button');
        const successButtons = buttons.filter(b => b.className.includes('btn-success'));
        expect(successButtons.length).toBe(2); // one per question
    });

    it('disables option buttons after submission', () => {
        render(<QuizView {...defaultProps} submitted={true} submission={{ id: 1, assignment: 1, student: 1, student_name: 'Test', answers: [1, 1], score: 100, submitted_at: '' }} />);
        const optionButtons = screen.getAllByRole('button').filter(b => b.textContent?.match(/^[A-D]\./));
        optionButtons.forEach(btn => expect(btn).toBeDisabled());
    });
});
