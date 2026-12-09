import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { User, Enrollment, Course, Assignment } from '../types';
import ProfileCard from '../components/profile/ProfileCard';
import AIKeySettings from '../components/profile/AIKeySettings';
import DeadlinesPanel from '../components/profile/DeadlinesPanel';

export default function Profile() {
    const { username } = useParams<{ username: string }>();
    const { user: currentUser, refreshUser } = useAuth();
    const [profileUser, setProfileUser] = useState<User | null>(null);
    const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [assignmentDeadlines, setAssignmentDeadlines] = useState<Assignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [editData, setEditData] = useState({ full_name: '', bio: '', phone_number: '', date_of_birth: '' });
    const [uploading, setUploading] = useState(false);

    const isOwnProfile = currentUser?.username === username;

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const usersRes = await client.get('/users/');
                const found = usersRes.data.find((u: User) => u.username === username);
                if (found) {
                    const detailRes = await client.get(`/users/${found.id}/`);
                    setProfileUser(detailRes.data);
                    setEditData({
                        full_name: detailRes.data.full_name || '',
                        bio: detailRes.data.bio || '',
                        phone_number: detailRes.data.phone_number || '',
                        date_of_birth: detailRes.data.date_of_birth || '',
                    });
                }
                // Always fetch courses so taught/registered courses show on any profile
                const courseRes = await client.get('/courses/');
                setCourses(courseRes.data);

                if (isOwnProfile) {
                    const [enrollRes, assignRes] = await Promise.all([
                        client.get('/enrollments/'),
                        client.get('/assignments/'),
                    ]);
                    setEnrollments(enrollRes.data);
                    const allAssignments = Array.isArray(assignRes.data) ? assignRes.data : (assignRes.data.results || []);
                    setAssignmentDeadlines(allAssignments.filter((a: Assignment) => a.deadline));
                }
            } catch { /* ignore */ }
            setLoading(false);
        };
        fetchProfile();
    }, [username, isOwnProfile]);

    const handleSave = async () => {
        try {
            const formData = new FormData();
            formData.append('full_name', editData.full_name);
            formData.append('bio', editData.bio);
            formData.append('phone_number', editData.phone_number);
            formData.append('date_of_birth', editData.date_of_birth);
            await client.patch('/users/update_profile/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setProfileUser(prev => prev ? { ...prev, ...editData } : prev);
            setEditing(false);
        } catch { /* ignore */ }
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('photo', file);
            const res = await client.patch('/users/update_profile/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            setProfileUser(prev => prev ? { ...prev, photo: res.data.photo } : prev);
            await refreshUser();
        } catch { /* ignore */ }
        setUploading(false);
    };

    const handleSaveApiKey = (hasKey: boolean) => {
        setProfileUser(prev => prev ? { ...prev, has_ai_key: hasKey } : prev);
    };

    if (loading) return <div className="text-center mt-5"><div className="spinner-border"></div></div>;
    if (!profileUser) return <div className="text-center mt-5"><h4>User not found</h4></div>;

    const enrolledCourseIds = new Set(enrollments.map(e => e.course));
    const myCourses = profileUser.user_type === 'teacher'
        ? courses.filter(c => c.teacher === profileUser.id)
        : courses.filter(c => enrolledCourseIds.has(c.id));

    const courseDeadlineItems = myCourses
        .filter(c => c.end_date)
        .map(c => ({ label: `${c.code} - ${c.title}`, deadline: c.end_date!, link: `/courses/${c.id}` }));

    const assignDeadlineItems = assignmentDeadlines
        .filter(a => enrolledCourseIds.has(a.course))
        .map(a => ({ label: `${a.course_title} - ${a.title}`, deadline: a.deadline!, link: `/assignments/${a.id}` }));

    const deadlines = [...courseDeadlineItems, ...assignDeadlineItems]
        .sort((a, b) => a.deadline.localeCompare(b.deadline));

    return (
        <div className="row mt-3">
            {/* Profile info */}
            <div className="col-lg-4">
                <ProfileCard
                    profileUser={profileUser}
                    isOwnProfile={isOwnProfile}
                    onSave={handleSave}
                    onPhotoUpload={handlePhotoUpload}
                    editing={editing}
                    setEditing={setEditing}
                    editData={editData}
                    setEditData={setEditData}
                    uploading={uploading}
                />

                {/* AI API Key settings (teachers only, own profile) */}
                {isOwnProfile && profileUser.user_type === 'teacher' && (
                    <AIKeySettings profileUser={profileUser} onSaveKey={handleSaveApiKey} />
                )}
            </div>

            {/* Right: Status, Courses, Deadlines */}
            <div className="col-lg-8">
                {/* Status updates */}
                {profileUser.status_updates && profileUser.status_updates.length > 0 && (
                    <div className="card mb-3">
                        <div className="card-header"><strong>Status</strong></div>
                        <div className="card-body">
                            {profileUser.status_updates.map((s) => (
                                <div key={s.id} className="border-bottom py-2">
                                    <p className="mb-1">{s.content}</p>
                                    <small className="text-muted">{new Date(s.created_at).toLocaleString()}</small>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Registered/Taught courses */}
                <div className="card mb-3">
                    <div className="card-header">
                        <strong>{profileUser.user_type === 'teacher' ? 'Taught Courses' : 'Registered Courses'}</strong>
                    </div>
                    <div className="card-body">
                        {myCourses.length === 0 ? (
                            <p className="text-muted mb-0">No courses yet.</p>
                        ) : (
                            <div className="row g-2">
                                {myCourses.map(c => (
                                    <div key={c.id} className="col-md-4">
                                        <Link to={`/courses/${c.id}`} className="card text-decoration-none h-100">
                                            <div className="card-body p-2">
                                                <h6 className="mb-1">{c.code}</h6>
                                                <small className="text-muted">{c.title}</small>
                                            </div>
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Upcoming deadlines */}
                <DeadlinesPanel deadlines={deadlines} />
            </div>
        </div>
    );
}
