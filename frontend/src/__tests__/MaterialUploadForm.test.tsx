import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MaterialUploadForm from '../components/course/MaterialUploadForm';
import client from '../api/client';

jest.mock('../api/client');
const mockedClient = client as jest.Mocked<typeof client>;

describe('MaterialUploadForm', () => {
    const defaultProps = {
        courseId: '1',
        onUploaded: jest.fn(),
    };

    beforeEach(() => jest.clearAllMocks());

    it('renders title input', () => {
        render(<MaterialUploadForm {...defaultProps} />);
        expect(screen.getByPlaceholderText('Title')).toBeInTheDocument();
    });

    it('renders description input', () => {
        render(<MaterialUploadForm {...defaultProps} />);
        expect(screen.getByPlaceholderText('Description')).toBeInTheDocument();
    });

    it('renders material type selector', () => {
        render(<MaterialUploadForm {...defaultProps} />);
        expect(screen.getByDisplayValue('Document')).toBeInTheDocument();
    });

    it('renders drag-and-drop zone', () => {
        render(<MaterialUploadForm {...defaultProps} />);
        expect(screen.getByText(/Drag & drop a file here/)).toBeInTheDocument();
    });

    it('disables Upload button when no file selected', () => {
        render(<MaterialUploadForm {...defaultProps} />);
        expect(screen.getByText('Upload')).toBeDisabled();
    });

    it('shows file name after drop', () => {
        render(<MaterialUploadForm {...defaultProps} />);
        const dropZone = screen.getByTestId('material-drop-zone');
        const file = new File(['content'], 'lecture.pdf', { type: 'application/pdf' });
        fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
        expect(screen.getByText('lecture.pdf')).toBeInTheDocument();
    });

    it('removes file when Remove is clicked', async () => {
        render(<MaterialUploadForm {...defaultProps} />);
        const dropZone = screen.getByTestId('material-drop-zone');
        const file = new File(['content'], 'lecture.pdf', { type: 'application/pdf' });
        fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
        expect(screen.getByText('lecture.pdf')).toBeInTheDocument();

        const user = userEvent.setup();
        await user.click(screen.getByText('Remove'));
        expect(screen.queryByText('lecture.pdf')).not.toBeInTheDocument();
    });

    it('submits form and calls onUploaded', async () => {
        mockedClient.post.mockResolvedValue({ data: {} });
        render(<MaterialUploadForm {...defaultProps} />);

        const dropZone = screen.getByTestId('material-drop-zone');
        const file = new File(['content'], 'lecture.pdf', { type: 'application/pdf' });
        fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });

        const user = userEvent.setup();
        await user.type(screen.getByPlaceholderText('Title'), 'Lecture 1');
        await user.click(screen.getByText('Upload'));

        await waitFor(() => {
            expect(mockedClient.post).toHaveBeenCalledWith(
                '/materials/',
                expect.any(FormData),
                expect.objectContaining({ headers: { 'Content-Type': 'multipart/form-data' } })
            );
        });
        expect(defaultProps.onUploaded).toHaveBeenCalled();
    });
});
