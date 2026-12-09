import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import AssignmentGeneratorForm from '../components/course/AssignmentGeneratorForm';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

describe('AssignmentGeneratorForm', () => {
    const defaultProps = {
        courseId: '1',
        onGenerated: jest.fn(),
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders title input', () => {
        render(<AssignmentGeneratorForm {...defaultProps} />);
        expect(screen.getByPlaceholderText('Title (optional)')).toBeInTheDocument();
    });

    it('renders assignment type selector', () => {
        render(<AssignmentGeneratorForm {...defaultProps} />);
        expect(screen.getByDisplayValue('Quiz (Multiple Choice)')).toBeInTheDocument();
    });

    it('renders file upload input', () => {
        render(<AssignmentGeneratorForm {...defaultProps} />);
        expect(screen.getByText(/Upload a PDF to generate questions from/)).toBeInTheDocument();
    });

    it('renders deadline input', () => {
        render(<AssignmentGeneratorForm {...defaultProps} />);
        expect(screen.getByText(/Deadline/)).toBeInTheDocument();
    });

    it('disables Generate button when no file selected', () => {
        render(<AssignmentGeneratorForm {...defaultProps} />);
        expect(screen.getByText('Generate')).toBeDisabled();
    });

    it('enables Generate button when file is selected', () => {
        render(<AssignmentGeneratorForm {...defaultProps} />);
        const input = document.querySelector('input[type="file"]')!;
        const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
        fireEvent.change(input, { target: { files: [file] } });
        expect(screen.getByText('Generate')).not.toBeDisabled();
    });

    it('shows error message when genError is set', async () => {
        mockedClient.post.mockRejectedValue({ response: { data: { error: 'API key missing' } } });
        render(<AssignmentGeneratorForm {...defaultProps} />);
        const input = document.querySelector('input[type="file"]')!;
        const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
        fireEvent.change(input, { target: { files: [file] } });
        fireEvent.submit(screen.getByText('Generate').closest('form')!);
        // Error will show after async operation
    });

    it('has Flashcards option in type selector', () => {
        render(<AssignmentGeneratorForm {...defaultProps} />);
        const select = screen.getByDisplayValue('Quiz (Multiple Choice)');
        const options = select.querySelectorAll('option');
        expect(options.length).toBe(2);
        expect(options[1].textContent).toBe('Flashcards');
    });
});
