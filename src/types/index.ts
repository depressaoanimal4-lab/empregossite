export type UserRole = 'candidate' | 'company' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  city: string | null;
  avatar_url: string | null;
  status: 'active' | 'suspended';
  email_verified: number;
  created_at?: string;
}

export interface City {
  id: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  is_active: number;
}

export interface JobCategory {
  id: string;
  name: string;
  slug: string;
  is_active: number;
}

export interface Company {
  id: string;
  profile_id: string;
  name: string;
  cnpj: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  city: string;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  logo_url: string | null;
  sector: string | null;
  status: 'pending' | 'approved' | 'suspended';
  is_demo: number;
  active_jobs_count?: number;
  jobs_count?: number;
  created_at: string;
}

export interface Job {
  id: string;
  company_id: string;
  category_id: string | null;
  title: string;
  description: string;
  responsibilities: string | null;
  requirements: string | null;
  salary_min: number | null;
  salary_max: number | null;
  salary_display: string | null;
  benefits: string | null;
  city: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  work_schedule: string | null;
  contract_type: string;
  education_level: string;
  experience_required: string;
  deadline: string | null;
  status: 'pending' | 'published' | 'closed' | 'expired' | 'rejected';
  is_featured: number;
  is_demo: number;
  views_count: number;
  created_at: string;
  company_name?: string;
  company_logo?: string | null;
  company_description?: string | null;
  company_sector?: string | null;
  company_city?: string;
  category_name?: string | null;
  distance_km?: number | null;
  is_favorited?: boolean;
  applications_count?: number;
  match_score?: number;
  match_reasons?: string[];
}

export interface ResumeExperience {
  id?: string;
  role_title: string;
  company_name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
}

export interface ResumeEducation {
  id?: string;
  level: string;
  institution: string;
  course_name: string;
  status: string;
  completion_year: string;
}

export interface ResumeCourse {
  id?: string;
  title: string;
  institution: string;
  hours: number | string;
  completion_year: string;
}

export interface ResumeSkill {
  id?: string;
  name: string;
  level: string;
}

export interface VisibleFields {
  phone: boolean;
  whatsapp: boolean;
  email: boolean;
  age: boolean;
  salary: boolean;
  pdf: boolean;
}

export interface Resume {
  id: string;
  candidate_id: string;
  full_name: string;
  age: number | null;
  city: string;
  state?: string;
  phone: string | null;
  whatsapp: string | null;
  email: string;
  education_summary: string | null;
  interest_area: string | null;
  salary_expectation: number | null;
  schedule_availability: string | null;
  photo_url: string | null;
  pdf_path: string | null;
  pdf_filename: string | null;
  pdf_available?: boolean;
  summary: string | null;
  is_public: number;
  visible_fields: VisibleFields;
  experiences: ResumeExperience[];
  education: ResumeEducation[];
  courses: ResumeCourse[];
  skills: ResumeSkill[];
  updated_at?: string;
}

export type ApplicationStatus = 'enviada' | 'em_analise' | 'entrevista' | 'aprovada' | 'recusada';

export interface ApplicationItem {
  id: string;
  job_id: string;
  candidate_id: string;
  resume_id: string | null;
  cover_letter: string | null;
  resume_authorized: number;
  status: ApplicationStatus;
  company_notes: string | null;
  created_at: string;
  updated_at: string;
  job_title?: string;
  job_city?: string;
  salary_display?: string | null;
  contract_type?: string;
  job_status?: string;
  company_name?: string;
  company_logo?: string | null;
  candidate_name?: string;
  candidate_city?: string;
  candidate_phone?: string | null;
  candidate_whatsapp?: string | null;
  candidate_email?: string;
  authorized_resume?: Resume | null;
}

export interface NotificationItem {
  id: string;
  profile_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: number;
  created_at: string;
}

export interface ReportItem {
  id: string;
  reporter_id: string | null;
  reporter_name?: string;
  reporter_email?: string;
  target_type: 'job' | 'company';
  target_id: string;
  reason: string;
  details: string | null;
  status: 'open' | 'reviewed' | 'dismissed';
  admin_notes: string | null;
  created_at: string;
}
