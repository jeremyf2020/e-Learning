import React, { useRef } from 'react';
import type { User } from '../../types';

interface ProfileCardProps {
    profileUser: User;
    isOwnProfile: boolean;
    onSave: () => void;
    onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    editing: boolean;
    setEditing: (editing: boolean) => void;
    editData: { full_name: string; bio: string; phone_number: string; date_of_birth: string };
    setEditData: (data: { full_name: string; bio: string; phone_number: string; date_of_birth: string }) => void;
    uploading: boolean;
}

export default function ProfileCard({
    profileUser,
    isOwnProfile,
    onSave,
    onPhotoUpload,
    editing,
    setEditing,
    editData,
    setEditData,
    uploading,
}: ProfileCardProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    return (
        <div className="card el-card-accent mb-3">
            <div className="card-body text-center">
                <div
                    className="position-relative d-inline-block mb-3"
                    style={{ cursor: isOwnProfile ? 'pointer' : 'default' }}
                    onClick={() => isOwnProfile && fileInputRef.current?.click()}
                >
                    {profileUser.photo ? (
                        <img
                            src={profileUser.photo}
                            alt={profileUser.username}
                            className="rounded-circle object-fit-cover"
                            style={{ width: 80, height: 80 }}
                        />
                    ) : (
                        <div className="el-avatar-gradient rounded-circle d-inline-flex align-items-center justify-content-center" style={{ width: 80, height: 80 }}>
                            <span className="text-white display-6">{profileUser.username.charAt(0).toUpperCase()}</span>
                        </div>
                    )}
                    {isOwnProfile && (
                        <div
                            className="position-absolute bottom-0 end-0 bg-white rounded-circle d-flex align-items-center justify-content-center shadow-sm border"
                            style={{ width: 28, height: 28 }}
                        >
                            {uploading ? (
                                <div className="spinner-border spinner-border-sm text-primary" style={{ width: 14, height: 14 }}></div>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                                    <path d="M10.5 8.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z" />
                                    <path d="M2 4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-1.172a2 2 0 0 1-1.414-.586l-.828-.828A2 2 0 0 0 9.172 2H6.828a2 2 0 0 0-1.414.586l-.828.828A2 2 0 0 1 3.172 4H2zm.5 2a.5.5 0 1 1 0-1 .5.5 0 0 1 0 1zm9 2.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z" />
                                </svg>
                            )}
                        </div>
                    )}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png"
                        className="d-none"
                        onChange={onPhotoUpload}
                    />
                </div>
                <h5>{profileUser.username}</h5>
                <span className="badge bg-info mb-2">{profileUser.user_type}</span>

                {!editing ? (
                    <>
                        <p className="text-muted">{profileUser.full_name || 'No name set'}</p>
                        <p className="small">{profileUser.bio || 'No bio'}</p>
                        {profileUser.email && <p className="small text-muted">{profileUser.email}</p>}
                        {profileUser.phone_number && <p className="small text-muted">{profileUser.phone_number}</p>}
                        {profileUser.date_of_birth && <p className="small text-muted">Born: {profileUser.date_of_birth}</p>}
                        {isOwnProfile && (
                            <button className="btn btn-sm btn-outline-primary" onClick={() => setEditing(true)}>Edit Profile</button>
                        )}
                    </>
                ) : (
                    <div className="text-start">
                        <div className="mb-2">
                            <label className="form-label small">Full Name</label>
                            <input className="form-control form-control-sm" value={editData.full_name} onChange={e => setEditData({ ...editData, full_name: e.target.value })} />
                        </div>
                        <div className="mb-2">
                            <label className="form-label small">Bio</label>
                            <textarea className="form-control form-control-sm" rows={3} value={editData.bio} onChange={e => setEditData({ ...editData, bio: e.target.value })} />
                        </div>
                        <div className="mb-2">
                            <label className="form-label small">Phone</label>
                            <input className="form-control form-control-sm" value={editData.phone_number} onChange={e => setEditData({ ...editData, phone_number: e.target.value })} />
                        </div>
                        <div className="mb-2">
                            <label className="form-label small">Date of Birth</label>
                            <input type="date" className="form-control form-control-sm" value={editData.date_of_birth} onChange={e => setEditData({ ...editData, date_of_birth: e.target.value })} />
                        </div>
                        <div className="d-flex gap-2">
                            <button className="btn btn-sm btn-primary" onClick={onSave}>Save</button>
                            <button className="btn btn-sm btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
