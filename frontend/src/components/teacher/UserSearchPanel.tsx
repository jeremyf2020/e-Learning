import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import type { User } from '../../types';

const PAGE_SIZE = 5;

interface UserSearchPanelProps {
    currentUserId?: number;
}

export default function UserSearchPanel({ currentUserId }: UserSearchPanelProps) {
    const [users, setUsers] = useState<User[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [includeBlocked, setIncludeBlocked] = useState(true);
    const [showTeachers, setShowTeachers] = useState(true);
    const [showStudents, setShowStudents] = useState(true);
    const [userPage, setUserPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);

    const abortRef = useRef<AbortController | null>(null);

    const getUserTypeFilter = (teachers: boolean, students: boolean) => {
        if (teachers && students) return '';
        if (teachers) return 'teacher';
        if (students) return 'student';
        return 'none';
    };

    const fetchUsers = async (page: number, query: string, blocked: boolean, userType: string) => {
        abortRef.current?.abort();

        if (userType === 'none') {
            setUsers([]);
            setUserPage(1);
            setTotalCount(0);
            setTotalPages(1);
            return;
        }

        const controller = new AbortController();
        abortRef.current = controller;

        const params = new URLSearchParams({ page: String(page), page_size: String(PAGE_SIZE) });
        if (query.trim()) params.set('q', query.trim());
        if (blocked) params.set('include_blocked', 'true');
        if (userType) params.set('user_type', userType);

        const res = await client.get(`/users/search/?${params}`, { signal: controller.signal });
        const data = res.data;
        const results = Array.isArray(data) ? data : (data.results || []);
        const count = data.count || results.length;
        setUsers(results);
        setUserPage(data.page || page);
        setTotalCount(count);
        setTotalPages(Math.max(1, Math.ceil(count / PAGE_SIZE)));
    };

    // Initial load
    useEffect(() => {
        fetchUsers(1, '', true, '').catch(() => { });
    }, []);

    // Debounced search
    const initialMount = useRef(true);
    useEffect(() => {
        if (initialMount.current) { initialMount.current = false; return; }
        setSearching(true);
        const timer = setTimeout(async () => {
            try {
                await fetchUsers(1, searchQuery, includeBlocked, getUserTypeFilter(showTeachers, showStudents));
            } catch (err) {
                if (axios.isCancel(err)) return;
            }
            setSearching(false);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery, includeBlocked, showTeachers, showStudents]);

    const goToPage = async (page: number) => {
        if (page < 1 || page > totalPages || page === userPage) return;
        setSearching(true);
        try {
            await fetchUsers(page, searchQuery, includeBlocked, getUserTypeFilter(showTeachers, showStudents));
        } catch (err) {
            if (axios.isCancel(err)) return;
        }
        setSearching(false);
    };

    const handleBlock = async (userId: number) => {
        try {
            await client.post(`/users/${userId}/block/`);
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_blocked: true } : u));
            if (!includeBlocked) setIncludeBlocked(true);
        } catch { /* ignore */ }
    };

    const handleUnblock = async (userId: number) => {
        try {
            await client.post(`/users/${userId}/unblock/`);
            setUsers(prev => prev.map(u => u.id === userId ? { ...u, is_blocked: false } : u));
        } catch { /* ignore */ }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await client.delete(`/users/${deleteTarget.id}/delete_user/`);
            setUsers(prev => prev.filter(u => u.id !== deleteTarget.id));
            setTotalCount(prev => prev - 1);
            const newTotal = Math.max(1, Math.ceil((totalCount - 1) / PAGE_SIZE));
            setTotalPages(newTotal);
            if (userPage > newTotal) goToPage(newTotal);
        } catch { /* ignore */ }
        setDeleteTarget(null);
    };

    const getPageNumbers = (): (number | '...')[] => {
        if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
        const pages: (number | '...')[] = [1];
        if (userPage > 3) pages.push('...');
        const start = Math.max(2, userPage - 1);
        const end = Math.min(totalPages - 1, userPage + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        if (userPage < totalPages - 2) pages.push('...');
        pages.push(totalPages);
        return pages;
    };

    return (
        <>
            <h5 className="mb-3">Students / Teachers</h5>
            <div className="card mb-4">
                <div className="card-body">
                    <input
                        type="text"
                        className="form-control mb-2"
                        placeholder="Search by name or email..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                    <div className="d-flex gap-3 mb-3">
                        <div className="form-check">
                            <input className="form-check-input" type="checkbox" id="showTeachers" checked={showTeachers} onChange={e => setShowTeachers(e.target.checked)} />
                            <label className="form-check-label small text-muted" htmlFor="showTeachers">Teachers</label>
                        </div>
                        <div className="form-check">
                            <input className="form-check-input" type="checkbox" id="showStudents" checked={showStudents} onChange={e => setShowStudents(e.target.checked)} />
                            <label className="form-check-label small text-muted" htmlFor="showStudents">Students</label>
                        </div>
                        <div className="form-check">
                            <input className="form-check-input" type="checkbox" id="includeBlocked" checked={includeBlocked} onChange={e => setIncludeBlocked(e.target.checked)} />
                            <label className="form-check-label small text-muted" htmlFor="includeBlocked">Blocked</label>
                        </div>
                    </div>
                    {searching && (
                        <div className="text-center py-2">
                            <div className="spinner-border spinner-border-sm me-2"></div>
                            <span className="text-muted">Searching...</span>
                        </div>
                    )}
                    {!searching && users.length === 0 && (
                        <p className="text-muted mb-0">No users found.</p>
                    )}
                    {users.length > 0 && (
                        <div style={{ maxHeight: 460, overflowY: 'auto' }}>
                            <div className="list-group">
                                {users.map(u => (
                                    <div key={u.id} className="list-group-item">
                                        <div className="d-flex align-items-start">
                                            {u.photo ? (
                                                <img src={u.photo} alt={u.full_name || u.email} className="rounded-circle object-fit-cover me-3 flex-shrink-0" style={{ width: 44, height: 44 }} />
                                            ) : (
                                                <div
                                                    className="rounded-circle d-flex align-items-center justify-content-center me-3 flex-shrink-0 el-avatar-gradient"
                                                    style={{ width: 44, height: 44 }}
                                                >
                                                    <span className="text-white fw-bold">{(u.full_name || u.email).charAt(0).toUpperCase()}</span>
                                                </div>
                                            )}
                                            <div className="flex-grow-1">
                                                <div className="d-flex justify-content-between align-items-center">
                                                    <div>
                                                        <Link to={`/profile/${u.username}`} className="fw-bold">{u.full_name || u.email}</Link>
                                                        <span className={`ms-2 badge ${u.user_type === 'teacher' ? 'bg-primary' : 'bg-info'}`}>{u.user_type}</span>
                                                        {u.is_blocked && <span className="ms-1 badge bg-danger">Blocked</span>}
                                                    </div>
                                                    {!u.is_staff && !u.is_superuser && (
                                                        <div className="d-flex gap-1">
                                                            {u.is_blocked ? (
                                                                <button className="btn btn-sm btn-success" onClick={() => handleUnblock(u.id)}>Unblock</button>
                                                            ) : (
                                                                <button className="btn btn-sm btn-warning" onClick={() => handleBlock(u.id)}>Block</button>
                                                            )}
                                                            <button className="btn btn-sm btn-danger" onClick={() => setDeleteTarget({ id: u.id, name: u.full_name || u.username })}>Delete</button>
                                                        </div>
                                                    )}
                                                </div>
                                                {u.email && <div className="small text-muted">{u.email}</div>}
                                                {u.bio && <div className="small text-muted mt-1">{u.bio.length > 80 ? u.bio.slice(0, 80) + '...' : u.bio}</div>}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="d-flex justify-content-between align-items-center mt-3">
                            <small className="text-muted">{totalCount} users &middot; Page {userPage} of {totalPages}</small>
                            <nav>
                                <ul className="pagination pagination-sm mb-0">
                                    <li className={`page-item ${userPage === 1 ? 'disabled' : ''}`}>
                                        <button className="page-link" onClick={() => goToPage(userPage - 1)}>&lsaquo;</button>
                                    </li>
                                    {getPageNumbers().map((p, idx) =>
                                        p === '...' ? (
                                            <li key={`ellipsis-${idx}`} className="page-item disabled">
                                                <span className="page-link">&hellip;</span>
                                            </li>
                                        ) : (
                                            <li key={p} className={`page-item ${p === userPage ? 'active' : ''}`}>
                                                <button className="page-link" onClick={() => goToPage(p)}>{p}</button>
                                            </li>
                                        )
                                    )}
                                    <li className={`page-item ${userPage === totalPages ? 'disabled' : ''}`}>
                                        <button className="page-link" onClick={() => goToPage(userPage + 1)}>&rsaquo;</button>
                                    </li>
                                </ul>
                            </nav>
                        </div>
                    )}
                </div>
            </div>
            {/* Delete confirmation modal */}
            {deleteTarget && (
                <div className="modal fade show d-block" tabIndex={-1} style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Confirm Delete</h5>
                                <button type="button" className="btn-close" onClick={() => setDeleteTarget(null)}></button>
                            </div>
                            <div className="modal-body">
                                <p className="mb-0">Are you sure you want to delete <strong>{deleteTarget.name}</strong>? This cannot be undone.</p>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
                                <button type="button" className="btn btn-danger" onClick={confirmDelete}>Delete</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
