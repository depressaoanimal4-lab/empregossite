import {
  ApplicationItem,
  City,
  Company,
  Job,
  JobCategory,
  NotificationItem,
  ReportItem,
  Resume,
  UserProfile,
} from '../types';

const TOKEN_KEY = 'emprega_nh_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Erro ao comunicar com o servidor.');
  }
  return data as T;
}

export const api = {
  // Meta & Catalog
  getMeta: () =>
    request<{
      cities: City[];
      categories: JobCategory[];
      stats: { open_jobs: number; official_jobs: number; approved_companies: number; total_candidates: number };
    }>('/api/meta'),

  // Auth
  register: (payload: Record<string, unknown>) =>
    request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () =>
    request<{
      user: UserProfile;
      candidate: Record<string, unknown> | null;
      company: Company | null;
      unreadNotifications: number;
    }>('/api/auth/me'),

  forgotPassword: (email: string) =>
    request<{ message: string; demo_reset_code: string | null }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (email: string, code: string, new_password: string) =>
    request<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, new_password }),
    }),

  verifyEmail: () => request<{ message: string }>('/api/auth/verify-email', { method: 'POST' }),

  updateAccount: (payload: Record<string, unknown>) =>
    request<{ user: UserProfile }>('/api/account', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  exportAccountData: () => request<Record<string, unknown>>('/api/account/export'),

  deleteAccount: () => request<{ message: string }>('/api/account', { method: 'DELETE' }),

  // Uploads
  uploadImage: async (file: File, isPublicRegistration = false): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file);
    const endpoint = isPublicRegistration ? '/api/upload/public-logo' : '/api/upload/image';
    const res = await request<{ url: string }>(endpoint, { method: 'POST', body: fd });
    return res.url;
  },

  uploadResumePdf: async (file: File): Promise<{ resume_id?: string; pdf_path: string; pdf_filename: string }> => {
    const fd = new FormData();
    fd.append('file', file);
    return request<{ resume_id?: string; pdf_path: string; pdf_filename: string }>('/api/upload/resume-pdf', {
      method: 'POST',
      body: fd,
    });
  },

  deleteResumeFile: () => request<{ message: string }>('/api/upload/resume-pdf', { method: 'DELETE' }),

  getProtectedResumePdfUrl: (resumeId: string, download = false) => {
    const token = getStoredToken();
    return `/api/files/resume/${resumeId}?token=${encodeURIComponent(token || '')}${download ? '&download=1' : ''}`;
  },

  // Jobs
  searchJobs: (params: Record<string, string | number | boolean | undefined>) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== false) {
        sp.set(k, String(v));
      }
    });
    return request<{ jobs: Job[] }>(`/api/jobs?${sp.toString()}`);
  },

  getRecommendedJobs: () => request<{ jobs: Job[] }>('/api/jobs/recommended'),

  getJobById: (id: string) => request<{ job: Job; application: ApplicationItem | null }>(`/api/jobs/${id}`),

  // Companies Directory
  getCompanies: () => request<{ companies: Company[] }>('/api/companies'),
  getCompanyById: (id: string) => request<{ company: Company; jobs: Job[] }>(`/api/companies/${id}`),

  // Candidate Resume, Applications & Favorites
  getMyResume: () => request<{ candidate: Record<string, unknown>; resume: Resume | null }>('/api/resume/me'),

  saveMyResume: (payload: Record<string, unknown>) =>
    request<{ resume: Resume }>('/api/resume/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteMyResume: () => request<{ message: string }>('/api/resume/me', { method: 'DELETE' }),

  getMyApplications: () => request<{ applications: ApplicationItem[] }>('/api/applications/me'),

  applyToJob: (job_id: string, cover_letter: string, resume_authorized: boolean) =>
    request<{ id: string; message: string }>('/api/applications', {
      method: 'POST',
      body: JSON.stringify({ job_id, cover_letter, resume_authorized }),
    }),

  getFavorites: () => request<{ favorites: Job[] }>('/api/favorites'),

  toggleFavorite: (jobId: string) =>
    request<{ favorited: boolean }>(`/api/favorites/${jobId}`, { method: 'POST' }),

  // Notifications & Reports
  getNotifications: () => request<{ notifications: NotificationItem[] }>('/api/notifications'),
  markNotificationRead: (id: string) => request<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () => request<{ ok: boolean }>('/api/notifications/read-all', { method: 'PUT' }),

  submitReport: (payload: { target_type: 'job' | 'company'; target_id: string; reason: string; details?: string }) =>
    request<{ message: string }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Company Portal
  getCompanyProfile: () => request<{ company: Company }>('/api/company/me'),
  updateCompanyProfile: (payload: Record<string, unknown>) =>
    request<{ company: Company }>('/api/company/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getCompanyJobs: () => request<{ jobs: Job[] }>('/api/company/jobs'),
  createCompanyJob: (payload: Record<string, unknown>) =>
    request<{ job: Job }>('/api/company/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCompanyJob: (id: string, payload: Record<string, unknown>) =>
    request<{ job: Job }>(`/api/company/jobs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteCompanyJob: (id: string) => request<{ message: string }>(`/api/company/jobs/${id}`, { method: 'DELETE' }),
  getCompanyApplications: () => request<{ applications: ApplicationItem[] }>('/api/company/applications'),
  getCompanyPublicProfiles: () => request<{ profiles: Resume[] }>('/api/company/public-profiles'),
  updateApplicationStatus: (id: string, status: string, company_notes?: string) =>
    request<{ message: string }>(`/api/company/applications/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, company_notes }),
    }),

  // Admin Portal
  getAdminOverview: () =>
    request<{
      stats: Record<string, number>;
      users: UserProfile[];
      companies: Company[];
      jobs: Job[];
      reports: ReportItem[];
      cities: City[];
      categories: JobCategory[];
    }>('/api/admin/overview'),

  adminUpdateUserStatus: (id: string, payload: { status?: string; role?: string }) =>
    request<{ ok: boolean }>(`/api/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify(payload) }),

  adminUpdateCompanyStatus: (id: string, status: string) =>
    request<{ ok: boolean }>(`/api/admin/companies/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),

  adminUpdateJob: (id: string, payload: Record<string, unknown>) =>
    request<{ ok: boolean }>(`/api/admin/jobs/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  adminDeleteJob: (id: string) => request<{ ok: boolean }>(`/api/admin/jobs/${id}`, { method: 'DELETE' }),

  adminUpdateReport: (id: string, payload: { status: string; admin_notes?: string }) =>
    request<{ ok: boolean }>(`/api/admin/reports/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  adminAddCity: (payload: { name: string; state: string; latitude: number; longitude: number }) =>
    request<{ id: string }>('/api/admin/cities', { method: 'POST', body: JSON.stringify(payload) }),

  adminToggleCity: (id: string, is_active: boolean) =>
    request<{ ok: boolean }>(`/api/admin/cities/${id}`, { method: 'PUT', body: JSON.stringify({ is_active }) }),

  adminAddCategory: (name: string) =>
    request<{ id: string }>('/api/admin/categories', { method: 'POST', body: JSON.stringify({ name }) }),

  adminToggleCategory: (id: string, is_active: boolean) =>
    request<{ ok: boolean }>(`/api/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify({ is_active }) }),

  adminBroadcastNotification: (payload: { title: string; message: string; target_role: string }) =>
    request<{ sent: number }>('/api/admin/notifications/broadcast', { method: 'POST', body: JSON.stringify(payload) }),
};
