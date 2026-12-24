'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import {
  UserPlus,
  Pencil,
  Trash2,
  ShieldAlert,
  Lock,
  Mail,
  User as UserIcon,
  X,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAdminLang } from '@/components/admin-lang-context';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  bio?: string | null;
  createdAt: string;
}

export default function RoleManagementPage() {
  const { data: session, status } = useSession();
  const { t, fmtNum, fmtDate } = useAdminLang();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'REPORTER',
    bio: '',
  });

  const sessionUser = session?.user as { id?: string; role?: string } | undefined;
  const role = sessionUser?.role || '';
  const currentUserId = sessionUser?.id || '';

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/users');
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to load user list.');
      }
      const data = await res.json();
      setUsers(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session && ['SUPER_ADMIN', 'ADMIN'].includes(role)) {
      fetchUsers();
    }
  }, [session, role]);

  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-7 w-7 border-2 border-slate-200 border-t-[#031662]" />
      </div>
    );
  }

  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(role)) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center max-w-lg mx-auto my-12">
        <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center mx-auto mb-3 border border-rose-100">
          <ShieldAlert size={22} />
        </div>
        <h2 className="text-[16px] font-bold text-slate-900">{t('Unauthorized Access', 'অননুমোদিত প্রবেশ')}</h2>
        <p className="text-[13px] text-slate-500 mt-1">
          {t(
            'This section is restricted to Admin and Super Admin accounts.',
            'এই সেকশনটি শুধুমাত্র অ্যাডমিন ও সুপার অ্যাডমিনদের জন্য।'
          )}
        </p>
      </div>
    );
  }

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create user.');
      }

      setSuccess('New team member added successfully.');
      setIsAddModalOpen(false);
      setFormData({ name: '', email: '', password: '', role: 'REPORTER', bio: '' });
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentUser) return;

    try {
      const payload: Record<string, string> = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
        bio: formData.bio,
      };

      if (formData.password.trim() !== '') {
        payload.password = formData.password;
      }

      const res = await fetch(`/api/users/${currentUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update user.');
      }

      setSuccess('User details updated successfully.');
      setIsEditModalOpen(false);
      setFormData({ name: '', email: '', password: '', role: 'REPORTER', bio: '' });
      setCurrentUser(null);
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
    }
  };

  const requestDelete = (user: User) => {
    if (user.id === currentUserId) {
      setError('You cannot delete your own account.');
      return;
    }
    setDeleteTarget(user);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete user.');
      }

      setSuccess(`"${deleteTarget.name}" removed successfully.`);
      setDeleteTarget(null);
      fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const openEditModal = (user: User) => {
    setCurrentUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      bio: user.bio || '',
    });
    setIsEditModalOpen(true);
  };

  const getRoleBadge = (userRole: string) => {
    switch (userRole) {
      case 'SUPER_ADMIN':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <ShieldCheck size={12} />
            <span>Super Admin</span>
          </span>
        );
      case 'ADMIN':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            Admin
          </span>
        );
      case 'EDITOR':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            Editor
          </span>
        );
      case 'AUTHOR':
      case 'REPORTER':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {userRole === 'REPORTER' ? 'Reporter' : 'Author'}
          </span>
        );
      case 'SUB_EDITOR':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            Sub Editor
          </span>
        );
      case 'CONTRIBUTOR':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
            Contributor
          </span>
        );
      case 'ADVERTISEMENT_MANAGER':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            Ad Manager
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
            {userRole}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
              {t('Team & Users', 'টিম ও ইউজার')}
            </h1>
            <span className="text-[12px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full border border-slate-200">
              {t(`${users.length} Members`, `${fmtNum(users.length)} জন সদস্য`)}
            </span>
          </div>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {t(
              'Manage editorial staff accounts, newsroom roles, and portal permissions.',
              'সম্পাদকীয় টিমের অ্যাকাউন্ট, ভূমিকা এবং অনুমতি পরিচালনা করুন।'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormData({ name: '', email: '', password: '', role: 'REPORTER', bio: '' });
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 bg-[#031662] hover:bg-[#0693FF] text-white font-semibold text-[13px] px-4 py-2 rounded-lg transition self-start sm:self-auto"
        >
          <UserPlus size={15} />
          <span>{t('Add New User', 'নতুন ইউজার')}</span>
        </button>
      </div>

      {/* Feedback Alerts */}
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-[13px] font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError('')} className="text-rose-600 p-0.5">
            <X size={15} />
          </button>
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-[13px] font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{success}</span>
          </div>
          <button type="button" onClick={() => setSuccess('')} className="text-emerald-600 p-0.5">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Users Container */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Mobile Cards View */}
        <div className="block md:hidden divide-y divide-slate-100">
          {loading ? (
            <div className="p-10 text-center text-slate-400 text-[13px]">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
              {t('Loading users...', 'ইউজার লোড হচ্ছে...')}
            </div>
          ) : users.length === 0 ? (
            <div className="p-10 text-center text-slate-400 text-[13px]">{t('No users found.', 'কোনো ইউজার পাওয়া যায়নি।')}</div>
          ) : (
            users.map((user) => (
              <div key={user.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#031662] text-white flex items-center justify-center font-semibold text-[13px] shrink-0">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 text-[14px] truncate">
                        {user.name}
                      </div>
                      <div className="text-[12px] text-slate-500 truncate">{user.email}</div>
                    </div>
                  </div>
                  <div className="shrink-0">{getRoleBadge(user.role)}</div>
                </div>

                {user.bio && (
                  <p className="text-[12px] text-slate-500 line-clamp-2">{user.bio}</p>
                )}

                <div className="flex items-center justify-between text-[12px] text-slate-400 pt-2.5 border-t border-slate-100">
                  <span>
                    {t('Joined', 'যোগদান')}{' '}
                    {fmtDate(user.createdAt, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(user)}
                      disabled={user.role === 'SUPER_ADMIN' && role === 'ADMIN'}
                      className="px-3 py-1 bg-blue-50 text-[#031662] font-semibold rounded-lg border border-blue-100 text-[12px] disabled:opacity-30"
                    >
                      {t('Edit', 'এডিট')}
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDelete(user)}
                      disabled={
                        user.id === currentUserId ||
                        (user.role === 'SUPER_ADMIN' && role === 'ADMIN')
                      }
                      className="px-3 py-1 bg-rose-50 text-rose-700 font-semibold rounded-lg border border-rose-200 text-[12px] disabled:opacity-30"
                    >
                      {t('Delete', 'মুছুন')}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11.5px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3.5">{t('Member', 'সদস্য')}</th>
                <th className="px-5 py-3.5">{t('Email', 'ইমেইল')}</th>
                <th className="px-5 py-3.5">{t('Role', 'ভূমিকা')}</th>
                <th className="px-5 py-3.5">{t('Joined', 'যোগদান')}</th>
                <th className="px-5 py-3.5 text-right">{t('Actions', 'অ্যাকশন')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                    <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50 transition">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#031662] text-white flex items-center justify-center font-semibold text-[13px] shrink-0">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900">{user.name}</div>
                          {user.bio && (
                            <div className="text-[11.5px] text-slate-500 line-clamp-1">
                              {user.bio}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{user.email}</td>
                    <td className="px-5 py-3.5">{getRoleBadge(user.role)}</td>
                    <td className="px-5 py-3.5 text-slate-500 text-[12px]">
                      {new Date(user.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          disabled={user.role === 'SUPER_ADMIN' && role === 'ADMIN'}
                          className="p-1.5 text-slate-500 hover:text-[#031662] hover:bg-blue-50 rounded-lg transition disabled:opacity-30"
                          title="Edit user"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDelete(user)}
                          disabled={
                            user.id === currentUserId ||
                            (user.role === 'SUPER_ADMIN' && role === 'ADMIN')
                          }
                          className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition disabled:opacity-30"
                          title="Delete user"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-xl max-w-md w-full shadow-xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-slate-900 text-[15px] flex items-center gap-2">
                <UserPlus size={16} className="text-[#031662]" />
                <span>{t('Add New User', 'নতুন ইউজার যোগ করুন')}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  {t('Full Name', 'পূর্ণ নাম')} <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <UserIcon size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Tariqul Islam"
                    className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Email Address <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="mail@newspherebd.com"
                    className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Password <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="At least 6 characters"
                    className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#031662] cursor-pointer"
                >
                  <option value="AUTHOR">Author (Publish own posts)</option>
                  <option value="REPORTER">Reporter</option>
                  <option value="SUB_EDITOR">Sub Editor</option>
                  <option value="EDITOR">Editor (Publish &amp; Edit all posts)</option>
                  <option value="ADVERTISEMENT_MANAGER">Ad Manager</option>
                  <option value="ADMIN">Admin</option>
                  {role === 'SUPER_ADMIN' && <option value="SUPER_ADMIN">Super Admin</option>}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Short Bio (Optional)
                </label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="e.g. Senior Staff Reporter"
                  rows={2}
                  className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-medium rounded-lg transition"
                >
                  {t('Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold rounded-lg transition"
                >
                  {t('Add User', 'যোগ করুন')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {isEditModalOpen && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]">
          <div className="bg-white rounded-xl max-w-md w-full shadow-xl overflow-hidden border border-slate-200 max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h3 className="font-bold text-slate-900 text-[15px] flex items-center gap-2">
                <Pencil size={16} className="text-[#031662]" />
                <span>{t('Edit User Details', 'ইউজারের তথ্য এডিট করুন')}</span>
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsEditModalOpen(false);
                  setCurrentUser(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Full Name <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <UserIcon size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#031662] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Email Address <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#031662] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  New Password (Optional)
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Leave empty to keep unchanged"
                    className="w-full pl-9 pr-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#031662] transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  disabled={currentUser.id === currentUserId}
                  className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#031662] cursor-pointer disabled:opacity-50"
                >
                  <option value="AUTHOR">Author (Publish own posts)</option>
                  <option value="REPORTER">Reporter</option>
                  <option value="SUB_EDITOR">Sub Editor</option>
                  <option value="EDITOR">Editor (Publish &amp; Edit all posts)</option>
                  <option value="ADVERTISEMENT_MANAGER">Ad Manager</option>
                  <option value="ADMIN">Admin</option>
                  {role === 'SUPER_ADMIN' && <option value="SUPER_ADMIN">Super Admin</option>}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-slate-700 mb-1.5">
                  Short Bio (Optional)
                </label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-[#031662] transition"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setCurrentUser(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-medium rounded-lg transition"
                >
                  {t('Cancel', 'বাতিল')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#031662] hover:bg-[#0693FF] text-white text-[13px] font-semibold rounded-lg transition"
                >
                  {t('Update User', 'আপডেট করুন')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">{t('Delete User', 'ইউজার মুছবেন?')}</h3>
                <p className="text-[13px] text-slate-500 mt-1">
                  {t('Are you sure you want to remove', 'আপনি কি নিশ্চিত যে বাদ দিতে চান')}{' '}
                  <span className="font-semibold text-slate-800">{deleteTarget.name}</span>?
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-3.5 py-2 text-[13px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                {t('Cancel', 'বাতিল')}
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="px-3.5 py-2 text-[13px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition disabled:opacity-50"
              >
                {deleting ? t('Deleting...', 'মুছে ফেলা হচ্ছে...') : t('Delete', 'মুছুন')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
