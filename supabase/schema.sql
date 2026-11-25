-- ============================================================================
-- EMPREGA NOVA HARTZ — SCHEMA COMPLETO POSTGRESQL / SUPABASE
-- Região: Nova Hartz, Araricá, Sapiranga, Parobé, Campo Bom, Igrejinha, Taquara (RS)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. CIDADES ATENDIDAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL DEFAULT 'RS',
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. PERFIS E CONTROLE DE ACESSO (RBAC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('candidate', 'company', 'admin')) DEFAULT 'candidate',
  full_name TEXT NOT NULL,
  phone TEXT,
  city TEXT DEFAULT 'Nova Hartz',
  avatar_url TEXT,
  status TEXT NOT NULL CHECK (status IN ('active', 'suspended')) DEFAULT 'active',
  lgpd_consent BOOLEAN NOT NULL DEFAULT FALSE,
  lgpd_consent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  permissions_level TEXT NOT NULL DEFAULT 'super_admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. CANDIDATOS E CURRÍCULOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.candidates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER CHECK (age IS NULL OR (age >= 14 AND age <= 100)),
  phone TEXT,
  whatsapp TEXT,
  email TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Nova Hartz',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  bio TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.resumes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  candidate_id UUID NOT NULL UNIQUE REFERENCES public.candidates(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER,
  city TEXT NOT NULL,
  phone TEXT,
  whatsapp TEXT,
  email TEXT NOT NULL,
  education_summary TEXT,
  interest_area TEXT,
  salary_expectation NUMERIC(10, 2),
  schedule_availability TEXT,
  photo_url TEXT,
  pdf_url TEXT,
  pdf_filename TEXT,
  summary TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  visible_fields JSONB NOT NULL DEFAULT '{"phone": true, "whatsapp": true, "email": true, "age": false, "salary": true, "pdf": true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.experiences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  role_title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.education (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  level TEXT NOT NULL,
  institution TEXT NOT NULL,
  course_name TEXT,
  status TEXT NOT NULL DEFAULT 'Concluído',
  completion_year TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  institution TEXT NOT NULL,
  hours INTEGER,
  completion_year TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'Intermediário',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. EMPRESAS, CATEGORIAS E VAGAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  cnpj TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  city TEXT NOT NULL DEFAULT 'Nova Hartz',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  description TEXT,
  logo_url TEXT,
  sector TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'suspended')) DEFAULT 'approved',
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.job_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.job_categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  responsibilities TEXT,
  requirements TEXT,
  salary_min NUMERIC(10, 2),
  salary_max NUMERIC(10, 2),
  salary_display TEXT,
  benefits TEXT,
  city TEXT NOT NULL,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  work_schedule TEXT,
  contract_type TEXT NOT NULL DEFAULT 'CLT',
  education_level TEXT NOT NULL DEFAULT 'Ensino Médio Completo',
  experience_required TEXT NOT NULL DEFAULT 'Sem experiência',
  deadline DATE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'published', 'closed', 'expired', 'rejected')) DEFAULT 'published',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  views_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. CANDIDATURAS, FAVORITOS, NOTIFICAÇÕES E DENÚNCIAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  cover_letter TEXT,
  resume_authorized BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL CHECK (status IN ('enviada', 'em_analise', 'entrevista', 'aprovada', 'recusada')) DEFAULT 'enviada',
  company_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(job_id, candidate_id)
);

CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(profile_id, job_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  email_ready BOOLEAN NOT NULL DEFAULT FALSE,
  whatsapp_ready BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('job', 'company')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL CHECK (status IN ('open', 'reviewed', 'dismissed')) DEFAULT 'open',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. ÍNDICES DE PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_jobs_city_status ON public.jobs(city, status);
CREATE INDEX IF NOT EXISTS idx_jobs_company ON public.jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON public.jobs(category_id);
CREATE INDEX IF NOT EXISTS idx_applications_job ON public.applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_candidate ON public.applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_notifications_profile ON public.notifications(profile_id, is_read);
CREATE INDEX IF NOT EXISTS idx_favorites_profile ON public.favorites(profile_id);

-- ----------------------------------------------------------------------------
-- 7. TRIGGERS DE ATUALIZAÇÃO AUTOMÁTICA E CADASTRO INICIAL
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_candidates_updated_at ON public.candidates;
CREATE TRIGGER trg_candidates_updated_at BEFORE UPDATE ON public.candidates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_resumes_updated_at ON public.resumes;
CREATE TRIGGER trg_resumes_updated_at BEFORE UPDATE ON public.resumes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_companies_updated_at ON public.companies;
CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. FUNÇÃO HELPER DE ADMIN E POLÍTICAS RLS (ROW LEVEL SECURITY)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.admin_users au
    JOIN public.profiles p ON p.id = au.profile_id
    WHERE au.profile_id = auth.uid() AND p.status = 'active'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Cidades e categorias são públicas para leitura, editáveis apenas por admin
CREATE POLICY "cities_read_all" ON public.cities FOR SELECT USING (TRUE);
CREATE POLICY "cities_admin_all" ON public.cities FOR ALL USING (public.is_admin());

CREATE POLICY "categories_read_all" ON public.job_categories FOR SELECT USING (TRUE);
CREATE POLICY "categories_admin_all" ON public.job_categories FOR ALL USING (public.is_admin());

-- Perfis
CREATE POLICY "profiles_own_read" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_own_update" ON public.profiles FOR UPDATE USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Candidatos
CREATE POLICY "candidates_own" ON public.candidates FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- Currículos: candidato dono lê/edita; empresa vê somente se is_public=true OU candidato se candidatou com resume_authorized=true
CREATE POLICY "resumes_owner_all" ON public.resumes FOR ALL USING (
  EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = resumes.candidate_id AND c.profile_id = auth.uid())
  OR public.is_admin()
);
CREATE POLICY "resumes_company_authorized_read" ON public.resumes FOR SELECT USING (
  is_public = TRUE
  OR EXISTS (
    SELECT 1 FROM public.applications a
    JOIN public.jobs j ON j.id = a.job_id
    JOIN public.companies co ON co.id = j.company_id
    WHERE a.resume_id = resumes.id AND a.resume_authorized = TRUE AND co.profile_id = auth.uid()
  )
);

-- Sub-itens de currículo seguem acesso do currículo
CREATE POLICY "experiences_access" ON public.experiences FOR ALL USING (
  EXISTS (SELECT 1 FROM public.resumes r JOIN public.candidates c ON c.id = r.candidate_id WHERE r.id = experiences.resume_id AND (c.profile_id = auth.uid() OR public.is_admin()))
);
CREATE POLICY "experiences_company_read" ON public.experiences FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.resumes r WHERE r.id = experiences.resume_id AND (r.is_public = TRUE OR EXISTS (
    SELECT 1 FROM public.applications a JOIN public.jobs j ON j.id = a.job_id JOIN public.companies co ON co.id = j.company_id
    WHERE a.resume_id = r.id AND a.resume_authorized = TRUE AND co.profile_id = auth.uid()
  )))
);

CREATE POLICY "education_access" ON public.education FOR ALL USING (
  EXISTS (SELECT 1 FROM public.resumes r JOIN public.candidates c ON c.id = r.candidate_id WHERE r.id = education.resume_id AND (c.profile_id = auth.uid() OR public.is_admin()))
);
CREATE POLICY "courses_access" ON public.courses FOR ALL USING (
  EXISTS (SELECT 1 FROM public.resumes r JOIN public.candidates c ON c.id = r.candidate_id WHERE r.id = courses.resume_id AND (c.profile_id = auth.uid() OR public.is_admin()))
);
CREATE POLICY "skills_access" ON public.skills FOR ALL USING (
  EXISTS (SELECT 1 FROM public.resumes r JOIN public.candidates c ON c.id = r.candidate_id WHERE r.id = skills.resume_id AND (c.profile_id = auth.uid() OR public.is_admin()))
);

-- Empresas
CREATE POLICY "companies_read_approved" ON public.companies FOR SELECT USING (status = 'approved' OR profile_id = auth.uid() OR public.is_admin());
CREATE POLICY "companies_own_write" ON public.companies FOR ALL USING (profile_id = auth.uid() OR public.is_admin());

-- Vagas
CREATE POLICY "jobs_read_published" ON public.jobs FOR SELECT USING (
  status = 'published'
  OR EXISTS (SELECT 1 FROM public.companies co WHERE co.id = jobs.company_id AND co.profile_id = auth.uid())
  OR public.is_admin()
);
CREATE POLICY "jobs_company_manage" ON public.jobs FOR ALL USING (
  EXISTS (SELECT 1 FROM public.companies co WHERE co.id = jobs.company_id AND co.profile_id = auth.uid())
  OR public.is_admin()
);

-- Candidaturas
CREATE POLICY "applications_candidate_read_insert" ON public.applications FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = applications.candidate_id AND c.profile_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.jobs j JOIN public.companies co ON co.id = j.company_id WHERE j.id = applications.job_id AND co.profile_id = auth.uid())
  OR public.is_admin()
);
CREATE POLICY "applications_candidate_create" ON public.applications FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.candidates c WHERE c.id = applications.candidate_id AND c.profile_id = auth.uid())
);
CREATE POLICY "applications_company_update" ON public.applications FOR UPDATE USING (
  EXISTS (SELECT 1 FROM public.jobs j JOIN public.companies co ON co.id = j.company_id WHERE j.id = applications.job_id AND co.profile_id = auth.uid())
  OR public.is_admin()
);

-- Favoritos & Notificações
CREATE POLICY "favorites_own" ON public.favorites FOR ALL USING (profile_id = auth.uid());
CREATE POLICY "notifications_own" ON public.notifications FOR ALL USING (profile_id = auth.uid() OR public.is_admin());
CREATE POLICY "reports_create_read" ON public.reports FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "reports_admin_all" ON public.reports FOR ALL USING (public.is_admin());
CREATE POLICY "admin_users_read_admin" ON public.admin_users FOR SELECT USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 9. DADOS INICIAIS OFICIAIS (CIDADES E CATEGORIAS)
-- ----------------------------------------------------------------------------
INSERT INTO public.cities (name, state, latitude, longitude) VALUES
  ('Nova Hartz', 'RS', -29.5836, -50.9036),
  ('Araricá', 'RS', -29.6131, -50.9239),
  ('Sapiranga', 'RS', -29.6381, -51.0069),
  ('Parobé', 'RS', -29.6286, -50.8350),
  ('Campo Bom', 'RS', -29.6747, -51.0606),
  ('Igrejinha', 'RS', -29.5744, -50.7903),
  ('Taquara', 'RS', -29.6506, -50.7814)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.job_categories (name, slug) VALUES
  ('Indústria Calçadista', 'industria-calcadista'),
  ('Produção e Operações', 'producao-e-operacoes'),
  ('Comércio e Varejo', 'comercio-e-varejo'),
  ('Supermercados e Alimentação', 'supermercados-e-alimentacao'),
  ('Administração e Escritório', 'administracao-e-escritorio'),
  ('Logística e Transporte', 'logistica-e-transporte'),
  ('Tecnologia e Suporte', 'tecnologia-e-suporte'),
  ('Serviços Gerais e Manutenção', 'servicos-gerais-e-manutencao'),
  ('Saúde e Bem-Estar', 'saude-e-bem-estar'),
  ('Construção Civil', 'construcao-civil')
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 10. BUCKETS DE STORAGE (EXECUTAR NO PAINEL STORAGE DO SUPABASE)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public) VALUES ('company-logos', 'company-logos', TRUE) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('profile-avatars', 'profile-avatars', TRUE) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('resumes-pdf', 'resumes-pdf', FALSE) ON CONFLICT (id) DO NOTHING;
