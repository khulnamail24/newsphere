'use client';

import { useState, useEffect } from 'react';
import {
  Briefcase,
  Search,
  Trash2,
  Eye,
  CheckCircle,
  Clock,
  XCircle,
  UserCheck,
  Phone,
  Mail,
  Globe,
  MapPin,
  GraduationCap,
  Building2,
  ExternalLink,
  X,
} from 'lucide-react';
import { useAdminLang } from '@/components/admin-lang-context';

interface JobApplication {
  id: string;
  position: string;
  fullName: string;
  dob: string;
  mobile: string;
  email: string;
  facebookLink: string;
  presentAddress: string;
  permanentAddress: string;
  educations: string;
  currentJobs: string;
  experiences: string;
  workLinks: string;
  photoUrl: string;
  nidUrl: string;
  notes: string;
  status: 'PENDING' | 'REVIEWED' | 'SHORTLISTED' | 'REJECTED';
  createdAt: string;
}

interface EducationItem {
  certificate?: string;
  institute?: string;
  passingYear?: string;
}

interface ExperienceItem {
  designation?: string;
  organization?: string;
}

export default function AdminJobApplicationsPage() {
  const { t, fmtNum, fmtDate } = useAdminLang();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedApp, setSelectedApp] = useState<JobApplication | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/job-applications');
      if (res.ok) {
        const data = await res.json();
        setApplications(data);
      }
    } catch (err) {
      console.error('Failed to fetch job applications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleUpdateStatus = async (
    id: string,
    newStatus: JobApplication['status']
  ) => {
    try {
      const res = await fetch(`/api/job-applications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setApplications((prev) =>
          prev.map((app) => (app.id === id ? { ...app, status: newStatus } : app))
        );
        if (selectedApp && selectedApp.id === id) {
          setSelectedApp({ ...selectedApp, status: newStatus });
        }
      }
    } catch (err) {
      console.error('Failed to update status', err);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/job-applications/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setApplications((prev) => prev.filter((app) => app.id !== deleteTarget.id));
        if (selectedApp && selectedApp.id === deleteTarget.id) {
          setSelectedApp(null);
        }
        setDeleteTarget(null);
      }
    } catch (err) {
      console.error('Failed to delete application', err);
    } finally {
      setDeleting(false);
    }
  };

  const filteredApps = applications.filter((app) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      app.fullName.toLowerCase().includes(q) ||
      app.position.toLowerCase().includes(q) ||
      app.mobile.includes(search.trim()) ||
      app.email.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const parseJSON = <T,>(str: string): T[] => {
    if (!str) return [];
    try {
      const parsed = JSON.parse(str);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const renderStatusBadge = (status: JobApplication['status']) => {
    switch (status) {
      case 'SHORTLISTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <UserCheck size={12} />
            {t('Shortlisted', 'শর্টলিস্টেড')}
          </span>
        );
      case 'REVIEWED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <CheckCircle size={12} />
            {t('Reviewed', 'রিভিউড')}
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle size={12} />
            {t('Rejected', 'বাতিল')}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock size={12} />
            {t('Pending', 'অপেক্ষমাণ')}
          </span>
        );
    }
  };

  const pendingCount = applications.filter((a) => a.status === 'PENDING').length;
  const shortlistedCount = applications.filter((a) => a.status === 'SHORTLISTED').length;

  return (
    <div className="space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight">
            {t('Job Applications', 'চাকরির আবেদন')}
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            {t(
              'Review candidate resumes, qualifications, and application statuses.',
              'আবেদনকারীদের জীবনবৃত্তান্ত, যোগ্যতা ও স্ট্যাটাস পর্যালোচনা করুন।'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium">
          <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg border border-slate-200">
            {t(`Total: ${applications.length}`, `মোট: ${fmtNum(applications.length)}`)}
          </span>
          <span className="bg-amber-50 text-amber-700 px-2.5 py-1 rounded-lg border border-amber-200">
            {t(`Pending: ${pendingCount}`, `অপেক্ষমাণ: ${fmtNum(pendingCount)}`)}
          </span>
          <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg border border-emerald-200">
            {t(`Shortlisted: ${shortlistedCount}`, `শর্টলিস্টেড: ${fmtNum(shortlistedCount)}`)}
          </span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search candidate, position, or phone...', 'নাম, পদবি বা মোবাইল লিখে খুঁজুন...')}
            className="w-full pl-9 pr-8 py-2 text-[13px] bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#031662] transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[12px] font-semibold text-slate-500 shrink-0">{t('Status:', 'স্ট্যাটাস:')}</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 sm:flex-none bg-slate-50 border border-slate-200 text-slate-800 text-[13px] font-medium rounded-lg px-3 py-2 focus:outline-none focus:border-[#031662] cursor-pointer"
          >
            <option value="ALL">{t('All Applications', 'সব আবেদন')}</option>
            <option value="PENDING">{t('Pending', 'অপেক্ষমাণ')}</option>
            <option value="REVIEWED">{t('Reviewed', 'রিভিউড')}</option>
            <option value="SHORTLISTED">{t('Shortlisted', 'শর্টলিস্টেড')}</option>
            <option value="REJECTED">{t('Rejected', 'বাতিল')}</option>
          </select>
        </div>
      </div>

      {/* Applications Container */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-[13px]">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-slate-200 border-t-[#031662] mx-auto mb-2.5" />
            {t('Loading applications...', 'আবেদন লোড হচ্ছে...')}
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Briefcase size={30} className="mx-auto text-slate-300 mb-2.5" />
            <p className="text-[13px] font-medium text-slate-500">
              {t('No job applications found.', 'কোনো চাকরির আবেদন পাওয়া যায়নি।')}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards View */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredApps.map((app) => (
                <div key={app.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 text-[14px] truncate">
                        {app.fullName}
                      </div>
                      <span className="inline-block mt-1 bg-slate-100 text-slate-700 text-[11.5px] font-medium px-2 py-0.5 rounded-md">
                        {app.position}
                      </span>
                    </div>
                    {renderStatusBadge(app.status)}
                  </div>

                  <div className="space-y-1 text-[12px] text-slate-600">
                    <div className="flex items-center gap-1.5 font-mono">
                      <Phone size={13} className="text-slate-400 shrink-0" />
                      <span>{app.mobile}</span>
                    </div>
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail size={13} className="text-slate-400 shrink-0" />
                      <span className="truncate">{app.email}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100">
                    <span className="text-[11px] text-slate-400">
                      {fmtDate(app.createdAt, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedApp(app)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-[#031662] text-[12px] font-semibold border border-blue-100"
                      >
                        <Eye size={13} />
                        <span>{t('View', 'দেখুন')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(app)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-100"
                        title={t('Delete', 'মুছুন')}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11.5px] uppercase font-semibold tracking-wider">
                    <th className="px-5 py-3.5">{t('Applicant', 'আবেদনকারী')}</th>
                    <th className="px-5 py-3.5">{t('Position', 'পদবি')}</th>
                    <th className="px-5 py-3.5">{t('Contact', 'যোগাযোগ')}</th>
                    <th className="px-5 py-3.5">{t('Applied', 'তারিখ')}</th>
                    <th className="px-5 py-3.5">{t('Status', 'স্ট্যাটাস')}</th>
                    <th className="px-5 py-3.5 text-right">{t('Actions', 'অ্যাকশন')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50 transition">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{app.fullName}</div>
                        {app.dob && (
                          <div className="text-[11px] text-slate-500 mt-0.5">DOB: {app.dob}</div>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="inline-block bg-slate-100 text-slate-700 text-[12px] font-medium px-2.5 py-0.5 rounded-md">
                          {app.position}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 space-y-0.5 text-[12px] text-slate-600">
                        <div className="flex items-center gap-1.5 font-mono text-slate-900">
                          <Phone size={12} className="text-slate-400" />
                          <span>{app.mobile}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Mail size={12} className="text-slate-400" />
                          <span>{app.email}</span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-[12px] text-slate-500 whitespace-nowrap">
                        {new Date(app.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>

                      <td className="px-5 py-3.5">{renderStatusBadge(app.status)}</td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#031662] hover:bg-blue-50 transition"
                            title="View details"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Delete application"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Candidate Detail Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-[17px] font-bold text-slate-900">{selectedApp.fullName}</h2>
                  {renderStatusBadge(selectedApp.status)}
                </div>
                <p className="text-[13px] font-medium text-[#031662] mt-0.5">
                  {t('Applied for:', 'আবেদিত পদ:')} {selectedApp.position}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-5">
              {/* Contact Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px] bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 block">
                    Mobile
                  </span>
                  <span className="font-semibold text-slate-900 font-mono">{selectedApp.mobile}</span>
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 block">
                    Email
                  </span>
                  <span className="font-medium text-slate-900 break-all">{selectedApp.email}</span>
                </div>
                {selectedApp.dob && (
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 block">
                      Date of Birth
                    </span>
                    <span className="font-medium text-slate-900">{selectedApp.dob}</span>
                  </div>
                )}
                {selectedApp.facebookLink && (
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 block">
                      Facebook Profile
                    </span>
                    <a
                      href={selectedApp.facebookLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#031662] hover:text-[#0693FF] hover:underline text-[12.5px] inline-flex items-center gap-1 font-medium"
                    >
                      <Globe size={13} />
                      <span>View Profile</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Attachments if present */}
              {(selectedApp.photoUrl || selectedApp.nidUrl) && (
                <div className="flex flex-wrap gap-2">
                  {selectedApp.photoUrl && (
                    <a
                      href={selectedApp.photoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[12px] font-medium text-slate-700 hover:border-[#031662] hover:text-[#031662] transition"
                    >
                      <ExternalLink size={13} />
                      <span>Applicant Photo</span>
                    </a>
                  )}
                  {selectedApp.nidUrl && (
                    <a
                      href={selectedApp.nidUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[12px] font-medium text-slate-700 hover:border-[#031662] hover:text-[#031662] transition"
                    >
                      <ExternalLink size={13} />
                      <span>NID / Document</span>
                    </a>
                  )}
                </div>
              )}

              {/* Addresses */}
              {(selectedApp.presentAddress || selectedApp.permanentAddress) && (
                <div className="space-y-2">
                  <h3 className="text-[13px] font-semibold text-slate-900 flex items-center gap-1.5">
                    <MapPin size={15} className="text-slate-400" />
                    <span>Addresses</span>
                  </h3>
                  {selectedApp.presentAddress && (
                    <p className="text-[12.5px] text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <strong className="text-slate-900">Present:</strong>{' '}
                      {selectedApp.presentAddress}
                    </p>
                  )}
                  {selectedApp.permanentAddress && (
                    <p className="text-[12.5px] text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100">
                      <strong className="text-slate-900">Permanent:</strong>{' '}
                      {selectedApp.permanentAddress}
                    </p>
                  )}
                </div>
              )}

              {/* Educations */}
              {parseJSON<EducationItem>(selectedApp.educations).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[13px] font-semibold text-slate-900 flex items-center gap-1.5">
                    <GraduationCap size={15} className="text-slate-400" />
                    <span>Educational Qualifications</span>
                  </h3>
                  <div className="space-y-2">
                    {parseJSON<EducationItem>(selectedApp.educations).map((edu, i) => (
                      <div
                        key={i}
                        className="text-[12.5px] bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-slate-900">
                          {edu.certificate || 'Degree'}
                        </span>
                        <span className="text-slate-600">{edu.institute}</span>
                        {edu.passingYear && (
                          <span className="text-slate-500 font-medium">{edu.passingYear}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experiences */}
              {parseJSON<ExperienceItem>(selectedApp.experiences).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-[13px] font-semibold text-slate-900 flex items-center gap-1.5">
                    <Building2 size={15} className="text-slate-400" />
                    <span>Work Experience</span>
                  </h3>
                  <div className="space-y-2">
                    {parseJSON<ExperienceItem>(selectedApp.experiences).map((exp, i) => (
                      <div
                        key={i}
                        className="text-[12.5px] bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="font-semibold text-slate-900">{exp.designation}</span>
                        <span className="text-slate-600">{exp.organization}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Work Links */}
              {parseJSON<string>(selectedApp.workLinks).length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-[13px] font-semibold text-slate-900">Work Portfolio Links</h3>
                  <div className="space-y-1">
                    {parseJSON<string>(selectedApp.workLinks).map((link, i) => (
                      <a
                        key={i}
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[12.5px] text-[#031662] hover:underline block truncate"
                      >
                        {link}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedApp.notes && (
                <div className="space-y-1.5">
                  <h3 className="text-[13px] font-semibold text-slate-900">Additional Information</h3>
                  <p className="text-[12.5px] text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100 whitespace-pre-wrap">
                    {selectedApp.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedApp.id, 'SHORTLISTED')}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[12.5px] font-semibold transition"
                >
                  {t('Shortlist', 'শর্টলিস্ট')}
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedApp.id, 'REVIEWED')}
                  className="px-3.5 py-2 bg-[#031662] hover:bg-[#0693FF] text-white rounded-lg text-[12.5px] font-semibold transition"
                >
                  {t('Mark Reviewed', 'রিভিউড করুন')}
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(selectedApp.id, 'REJECTED')}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[12.5px] font-semibold transition"
                >
                  {t('Reject', 'বাতিল করুন')}
                </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-bold text-slate-900">{t('Delete Application', 'আবেদন মুছবেন?')}</h3>
                <p className="text-[13px] text-slate-500 mt-1">
                  {t('Permanently remove the application from', 'স্থায়ীভাবে আবেদনটি মুছে ফেলবেন —')}{' '}
                  <span className="font-semibold text-slate-800">{deleteTarget.fullName}</span>?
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
