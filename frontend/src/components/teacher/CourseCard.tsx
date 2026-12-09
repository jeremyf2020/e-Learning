import React from 'react';
import { Link } from 'react-router-dom';
import type { Course } from '../../types';

interface CourseCardProps {
    course: Course;
    onDelete: (courseId: number, courseCode: string) => void;
}

export default function CourseCard({ course, onDelete }: CourseCardProps) {
    return (
        <div className="card h-100">
            <div className="card-body">
                <h6 className="card-title">{course.code}</h6>
                <p className="card-text small">{course.title}</p>
                <small className="text-muted">{course.enrolled_count} students</small>
            </div>
            <div className="card-footer bg-white border-0 d-flex gap-1">
                <Link to={`/courses/${course.id}`} className="btn btn-sm btn-outline-primary flex-grow-1">Manage</Link>
                <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(course.id, course.code)}>Delete</button>
            </div>
        </div>
    );
}
