import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import CourseCard from '../components/teacher/CourseCard';

const mockCourse = {
    id: 1, title: 'Intro to CS', description: 'Learn CS basics', teacher: 1,
    teacher_name: 'Dr. Smith', code: 'CS101', start_date: null, end_date: null,
    is_active: true, created_at: '', enrolled_count: 25, average_rating: null,
};

function renderCard(onDelete = jest.fn()) {
    return render(
        <BrowserRouter>
            <CourseCard course={mockCourse} onDelete={onDelete} />
        </BrowserRouter>
    );
}

describe('CourseCard', () => {
    it('renders course code', () => {
        renderCard();
        expect(screen.getByText('CS101')).toBeInTheDocument();
    });

    it('renders course title', () => {
        renderCard();
        expect(screen.getByText('Intro to CS')).toBeInTheDocument();
    });

    it('renders enrolled count', () => {
        renderCard();
        expect(screen.getByText('25 students')).toBeInTheDocument();
    });

    it('renders Manage link pointing to course detail', () => {
        renderCard();
        const link = screen.getByText('Manage');
        expect(link.closest('a')).toHaveAttribute('href', '/courses/1');
    });

    it('calls onDelete when Delete button is clicked', async () => {
        const onDelete = jest.fn();
        renderCard(onDelete);
        const user = userEvent.setup();
        await user.click(screen.getByText('Delete'));
        expect(onDelete).toHaveBeenCalledWith(1, 'CS101');
    });
});
