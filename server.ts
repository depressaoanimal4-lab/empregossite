import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import Database from 'better-sqlite3';
import multer from 'multer';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.createHash('sha256').update(process.cwd() + '_emprega_nh_secret').digest('hex');

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const PUBLIC_UPLOADS_DIR = path.join(UPLOADS_DIR, 'public');
const PRIVATE_UPLOADS_DIR = path.join(UPLOADS_DIR, 'private');

for (const dir of [UPLOADS_DIR, PUBLIC_UPLOADS_DIR, PRIVATE_UPLOADS_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Database Initialization (SQLite Persistent Relational Store)
// ---------------------------------------------------------------------------
const dbPath = path.resolve(process.cwd(), 'emprega_nova_hartz.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS cities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL DEFAULT 'RS',
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('candidate', 'company', 'admin')) DEFAULT 'candidate',
  full_name TEXT NOT NULL,
  phone TEXT,
  city TEXT DEFAULT 'Nova Hartz',
  avatar_url TEXT,
  email_verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('active', 'suspended')) DEFAULT 'active',
  lgpd_consent INTEGER NOT NULL DEFAULT 0,
  lgpd_consent_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  permissions_level TEXT NOT NULL DEFAULT 'super_admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS candidates (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER,
  phone TEXT,
  whatsapp TEXT,
  email TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Nova Hartz',
  latitude REAL,
  longitude REAL,
  bio TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS resumes (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL UNIQUE REFERENCES candidates(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  age INTEGER,
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'RS',
  phone TEXT,
  whatsapp TEXT,
  email TEXT NOT NULL,
  education_summary TEXT,
  interest_area TEXT,
  salary_expectation REAL,
  schedule_availability TEXT,
  photo_url TEXT,
  pdf_path TEXT,
  pdf_filename TEXT,
  summary TEXT,
  is_public INTEGER NOT NULL DEFAULT 0,
  visible_fields TEXT NOT NULL DEFAULT '{"phone":true,"whatsapp":true,"email":true,"age":false,"salary":true,"pdf":true}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS experiences (
  id TEXT PRIMARY KEY,
  resume_id TEXT NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  role_title TEXT NOT NULL,
  company_name TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  is_current INTEGER NOT NULL DEFAULT 0,
  description TEXT
);

CREATE TABLE IF NOT EXISTS education (
  id TEXT PRIMARY KEY,
  resume_id TEXT NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  level TEXT NOT NULL,
  institution TEXT NOT NULL,
  course_name TEXT,
  status TEXT NOT NULL DEFAULT 'Concluído',
  completion_year TEXT
);

CREATE TABLE IF NOT EXISTS courses (
  id TEXT PRIMARY KEY,
  resume_id TEXT NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  institution TEXT NOT NULL,
  hours INTEGER,
  completion_year TEXT
);

CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  resume_id TEXT NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'Intermediário'
);

CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  cnpj TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  city TEXT NOT NULL DEFAULT 'Nova Hartz',
  latitude REAL,
  longitude REAL,
  description TEXT,
  logo_url TEXT,
  sector TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'suspended')) DEFAULT 'approved',
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS job_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  category_id TEXT REFERENCES job_categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  responsibilities TEXT,
  requirements TEXT,
  salary_min REAL,
  salary_max REAL,
  salary_display TEXT,
  benefits TEXT,
  city TEXT NOT NULL,
  address TEXT,
  latitude REAL,
  longitude REAL,
  work_schedule TEXT,
  contract_type TEXT NOT NULL DEFAULT 'CLT',
  education_level TEXT NOT NULL DEFAULT 'Ensino Médio Completo',
  experience_required TEXT NOT NULL DEFAULT 'Sem experiência',
  deadline TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'published', 'closed', 'expired', 'rejected')) DEFAULT 'published',
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  views_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS applications (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  resume_id TEXT REFERENCES resumes(id) ON DELETE SET NULL,
  cover_letter TEXT,
  resume_authorized INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL CHECK (status IN ('enviada', 'em_analise', 'entrevista', 'aprovada', 'recusada')) DEFAULT 'enviada',
  company_notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(job_id, candidate_id)
);

CREATE TABLE IF NOT EXISTS favorites (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(profile_id, job_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  email_ready INTEGER NOT NULL DEFAULT 0,
  whatsapp_ready INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('job', 'company')),
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL CHECK (status IN ('open', 'reviewed', 'dismissed')) DEFAULT 'open',
  admin_notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_jobs_city_status ON jobs(city, status);
CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id);
CREATE INDEX IF NOT EXISTS idx_applications_candidate ON applications(candidate_id);
CREATE INDEX IF NOT EXISTS idx_notifications_profile ON notifications(profile_id, is_read);
`);

// Ensure 'state' column exists on resumes for upgraded databases
const resumeCols = db.prepare(`PRAGMA table_info(resumes)`).all() as Array<{ name: string }>;
if (!resumeCols.some((c) => c.name === 'state')) {
  db.exec(`ALTER TABLE resumes ADD COLUMN state TEXT NOT NULL DEFAULT 'RS'`);
}

// ---------------------------------------------------------------------------
// Crypto & Token Helpers
// ---------------------------------------------------------------------------
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const keyBuf = Buffer.from(key, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

interface TokenPayload {
  sub: string;
  role: 'candidate' | 'company' | 'admin';
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  try {
    const [data, sig] = token.split('.');
    if (!data || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    if (sig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function createNotification(
  profileId: string,
  type: string,
  title: string,
  message: string,
  link?: string
) {
  db.prepare(
    `INSERT INTO notifications (id, profile_id, type, title, message, link, email_ready, whatsapp_ready)
     VALUES (?, ?, ?, ?, ?, ?, 1, 1)`
  ).run(crypto.randomUUID(), profileId, type, title, message, link || null);
}

// ---------------------------------------------------------------------------
// Seed Official Cities, Categories & Clearly Marked Demo Data
// ---------------------------------------------------------------------------
function seedDatabase() {
  const citiesData = [
    { name: 'Nova Hartz', lat: -29.5836, lng: -50.9036 },
    { name: 'Araricá', lat: -29.6131, lng: -50.9239 },
    { name: 'Sapiranga', lat: -29.6381, lng: -51.0069 },
    { name: 'Parobé', lat: -29.6286, lng: -50.8350 },
    { name: 'Campo Bom', lat: -29.6747, lng: -51.0606 },
    { name: 'Igrejinha', lat: -29.5744, lng: -50.7903 },
    { name: 'Taquara', lat: -29.6506, lng: -50.7814 },
  ];

  const insertCity = db.prepare(
    `INSERT OR IGNORE INTO cities (id, name, state, latitude, longitude, is_active) VALUES (?, ?, 'RS', ?, ?, 1)`
  );
  for (const c of citiesData) {
    insertCity.run(crypto.randomUUID(), c.name, c.lat, c.lng);
  }

  const categoriesData = [
    ['Indústria Calçadista', 'industria-calcadista'],
    ['Produção e Operações', 'producao-e-operacoes'],
    ['Comércio e Varejo', 'comercio-e-varejo'],
    ['Supermercados e Alimentação', 'supermercados-e-alimentacao'],
    ['Administração e Escritório', 'administracao-e-escritorio'],
    ['Logística e Transporte', 'logistica-e-transporte'],
    ['Tecnologia e Suporte', 'tecnologia-e-suporte'],
    ['Serviços Gerais e Manutenção', 'servicos-gerais-e-manutencao'],
    ['Saúde e Bem-Estar', 'saude-e-bem-estar'],
    ['Construção Civil', 'construcao-civil'],
  ];

  const insertCategory = db.prepare(
    `INSERT OR IGNORE INTO job_categories (id, name, slug, is_active) VALUES (?, ?, ?, 1)`
  );
  for (const [name, slug] of categoriesData) {
    insertCategory.run(crypto.randomUUID(), name, slug);
  }

  // Admin account
  const existingAdmin = db.prepare(`SELECT id FROM profiles WHERE email = ?`).get('admin@empreganovahartz.com.br') as { id: string } | undefined;
  if (!existingAdmin) {
    const adminId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO profiles (id, email, password_hash, role, full_name, phone, city, email_verified, status, lgpd_consent, lgpd_consent_at)
       VALUES (?, ?, ?, 'admin', 'Administração Emprega Nova Hartz', '(51) 99999-0000', 'Nova Hartz', 1, 'active', 1, datetime('now'))`
    ).run(adminId, 'admin@empreganovahartz.com.br', hashPassword('AdminNH2026!'));
    db.prepare(`INSERT INTO admin_users (id, profile_id, permissions_level) VALUES (?, ?, 'super_admin')`).run(
      crypto.randomUUID(),
      adminId
    );
  }

  // Clearly Marked Demo Data (separated via is_demo = 1)
  const existingDemoCompany = db.prepare(`SELECT id FROM profiles WHERE email = ?`).get('rh@calcadosvaleverde.demo') as { id: string } | undefined;
  if (!existingDemoCompany) {
    const comp1ProfileId = crypto.randomUUID();
    const comp1Id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO profiles (id, email, password_hash, role, full_name, phone, city, email_verified, status, lgpd_consent, lgpd_consent_at)
       VALUES (?, ?, ?, 'company', 'Calçados Vale Verde (Exemplo)', '(51) 3565-0001', 'Nova Hartz', 1, 'active', 1, datetime('now'))`
    ).run(comp1ProfileId, 'rh@calcadosvaleverde.demo', hashPassword('DemoEmpresa2026!'));

    db.prepare(
      `INSERT INTO companies (id, profile_id, name, cnpj, email, phone, address, city, latitude, longitude, description, sector, status, is_demo)
       VALUES (?, ?, 'Calçados Vale Verde (Exemplo)', '00.000.000/0001-00', 'rh@calcadosvaleverde.demo', '(51) 3565-0001', 'Rua Emílio Jost, 450 - Centro', 'Nova Hartz', -29.5836, -50.9036, 'Empresa fictícia de demonstração cadastrada para ilustrar o funcionamento do portal regional Emprega Nova Hartz.', 'Indústria Calçadista', 'approved', 1)`
    ).run(comp1Id, comp1ProfileId);

    const comp2ProfileId = crypto.randomUUID();
    const comp2Id = crypto.randomUUID();
    db.prepare(
      `INSERT INTO profiles (id, email, password_hash, role, full_name, phone, city, email_verified, status, lgpd_consent, lgpd_consent_at)
       VALUES (?, ?, ?, 'company', 'Supermercado Serra & Vale (Exemplo)', '(51) 3599-0002', 'Sapiranga', 1, 'active', 1, datetime('now'))`
    ).run(comp2ProfileId, 'contato@serravale.demo', hashPassword('DemoEmpresa2026!'));

    db.prepare(
      `INSERT INTO companies (id, profile_id, name, cnpj, email, phone, address, city, latitude, longitude, description, sector, status, is_demo)
       VALUES (?, ?, 'Supermercado Serra & Vale (Exemplo)', '00.000.000/0002-00', 'contato@serravale.demo', '(51) 3599-0002', 'Av. João Corrêa, 1280 - Centro', 'Sapiranga', -29.6381, -51.0069, 'Varejo alimentar de demonstração para exemplificar oportunidades de comércio na região.', 'Supermercados e Alimentação', 'approved', 1)`
    ).run(comp2Id, comp2ProfileId);

    const catCalc = db.prepare(`SELECT id FROM job_categories WHERE slug = 'industria-calcadista'`).get() as { id: string };
    const catAdm = db.prepare(`SELECT id FROM job_categories WHERE slug = 'administracao-e-escritorio'`).get() as { id: string };
    const catSup = db.prepare(`SELECT id FROM job_categories WHERE slug = 'supermercados-e-alimentacao'`).get() as { id: string };
    const catLog = db.prepare(`SELECT id FROM job_categories WHERE slug = 'logistica-e-transporte'`).get() as { id: string };

    const demoJobs = [
      {
        companyId: comp1Id,
        catId: catCalc.id,
        title: 'Costureiro(a) de Calçados (Demonstração)',
        desc: 'Oportunidade ilustrativa para demonstrar a exibição de vagas do setor calçadista em Nova Hartz. Realiza costura de cabedais em máquina coluna e reta.',
        resp: 'Operar máquinas de costura industrial;\nConferir qualidade de acabamento das peças;\nManter organização do posto de trabalho.',
        req: 'Experiência prévia com costura de calçados;\nEnsino Fundamental Completo.',
        sMin: 2150,
        sMax: 2450,
        sDisplay: 'R$ 2.150,00 - R$ 2.450,00',
        ben: 'Vale-transporte, Refeitório no local, Prêmio assiduidade',
        city: 'Nova Hartz',
        addr: 'Rua Emílio Jost, 450 - Centro, Nova Hartz',
        lat: -29.5836,
        lng: -50.9036,
        sched: 'Segunda a Sexta, 07h15 às 17h03',
        contract: 'CLT',
        edu: 'Ensino Fundamental Completo',
        exp: '1 a 2 anos',
        featured: 1,
      },
      {
        companyId: comp1Id,
        catId: catAdm.id,
        title: 'Auxiliar Administrativo e Faturamento (Demonstração)',
        desc: 'Vaga demonstrativa para área administrativa. Apoio na emissão de notas fiscais, controle de planilhas e atendimento a fornecedores.',
        resp: 'Emitir notas fiscais eletrônicas;\nAtualizar relatórios em Excel;\nOrganizar arquivos e documentos do setor.',
        req: 'Ensino Médio Completo;\nConhecimento em Pacote Office e rotinas administrativas.',
        sMin: 2300,
        sMax: 2600,
        sDisplay: 'R$ 2.300,00 - R$ 2.600,00',
        ben: 'Vale-alimentação, Plano de saúde participativo, Vale-transporte',
        city: 'Nova Hartz',
        addr: 'Rua Emílio Jost, 450 - Centro, Nova Hartz',
        lat: -29.5836,
        lng: -50.9036,
        sched: 'Segunda a Sexta, 08h00 às 17h48',
        contract: 'CLT',
        edu: 'Ensino Médio Completo',
        exp: 'Até 1 ano',
        featured: 1,
      },
      {
        companyId: comp2Id,
        catId: catSup.id,
        title: 'Operador(a) de Caixa e Atendimento (Demonstração)',
        desc: 'Exemplo de oportunidade no comércio varejista regional. Atendimento cordial ao cliente, registro de mercadorias e fechamento de caixa.',
        resp: 'Atender clientes no PDV;\nRealizar abertura e fechamento de caixa;\nApoiar na organização da frente de loja.',
        req: 'Ensino Médio Completo ou cursando;\nBoa comunicação e simpatia.',
        sMin: 1850,
        sMax: 2050,
        sDisplay: 'R$ 1.850,00 - R$ 2.050,00',
        ben: 'Vale-transporte, Desconto em compras, Quebra de caixa',
        city: 'Sapiranga',
        addr: 'Av. João Corrêa, 1280 - Centro, Sapiranga',
        lat: -29.6381,
        lng: -51.0069,
        sched: 'Escala 6x1, turno tarde',
        contract: 'CLT',
        edu: 'Ensino Médio Completo',
        exp: 'Sem experiência',
        featured: 0,
      },
      {
        companyId: comp1Id,
        catId: catLog.id,
        title: 'Conferente de Expedição e Estoque (Demonstração)',
        desc: 'Exemplo de vaga de logística para conferência de cargas, separação de pedidos e controle de estoque em centro de distribuição.',
        resp: 'Conferir entrada e saída de mercadorias;\nSeparar pedidos conforme romaneio;\nLançar movimentações no sistema.',
        req: 'Ensino Médio Completo;\nOrganização e atenção aos detalhes.',
        sMin: 2200,
        sMax: 2500,
        sDisplay: 'R$ 2.200,00 - R$ 2.500,00',
        ben: 'Refeitório no local, Vale-transporte, Seguro de vida',
        city: 'Parobé',
        addr: 'RS-239, Km 44 - Parobé',
        lat: -29.6286,
        lng: -50.8350,
        sched: 'Segunda a Sexta, 07h30 às 17h18',
        contract: 'CLT',
        edu: 'Ensino Médio Completo',
        exp: 'Até 1 ano',
        featured: 1,
      },
    ];

    const insertJob = db.prepare(`
      INSERT INTO jobs (
        id, company_id, category_id, title, description, responsibilities, requirements,
        salary_min, salary_max, salary_display, benefits, city, address, latitude, longitude,
        work_schedule, contract_type, education_level, experience_required, deadline,
        status, is_featured, is_demo, views_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, date('now', '+30 days'), 'published', ?, 1, 14)
    `);

    for (const j of demoJobs) {
      insertJob.run(
        crypto.randomUUID(),
        j.companyId,
        j.catId,
        j.title,
        j.desc,
        j.resp,
        j.req,
        j.sMin,
        j.sMax,
        j.sDisplay,
        j.ben,
        j.city,
        j.addr,
        j.lat,
        j.lng,
        j.sched,
        j.contract,
        j.edu,
        j.exp,
        j.featured
      );
    }

    // Demo Candidate
    const candProfileId = crypto.randomUUID();
    const candId = crypto.randomUUID();
    const resumeId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO profiles (id, email, password_hash, role, full_name, phone, city, email_verified, status, lgpd_consent, lgpd_consent_at)
       VALUES (?, ?, ?, 'candidate', 'Mariana da Silva (Exemplo)', '(51) 99888-1122', 'Nova Hartz', 1, 'active', 1, datetime('now'))`
    ).run(candProfileId, 'candidato@novahartz.demo', hashPassword('DemoCandidato2026!'));

    db.prepare(
      `INSERT INTO candidates (id, profile_id, full_name, age, phone, whatsapp, email, city, latitude, longitude, bio)
       VALUES (?, ?, 'Mariana da Silva (Exemplo)', 26, '(51) 99888-1122', '(51) 99888-1122', 'candidato@novahartz.demo', 'Nova Hartz', -29.5836, -50.9036, 'Profissional com experiência em rotinas administrativas e faturamento.')`
    ).run(candId, candProfileId);

    db.prepare(
      `INSERT INTO resumes (id, candidate_id, full_name, age, city, phone, whatsapp, email, education_summary, interest_area, salary_expectation, schedule_availability, summary, is_public)
       VALUES (?, ?, 'Mariana da Silva (Exemplo)', 26, 'Nova Hartz', '(51) 99888-1122', '(51) 99888-1122', 'candidato@novahartz.demo', 'Ensino Médio Completo', 'Administração e Escritório', 2400, 'Integral (Manhã e Tarde)', 'Atuação de 3 anos em faturamento, atendimento ao cliente e organização de planilhas.', 1)`
    ).run(resumeId, candId);

    db.prepare(
      `INSERT INTO skills (id, resume_id, name, level) VALUES (?, ?, 'Excel Intermediário', 'Avançado'), (?, ?, 'Emissão de Notas Fiscais', 'Intermediário'), (?, ?, 'Atendimento ao Cliente', 'Avançado')`
    ).run(crypto.randomUUID(), resumeId, crypto.randomUUID(), resumeId, crypto.randomUUID(), resumeId);

    db.prepare(
      `INSERT INTO experiences (id, resume_id, role_title, company_name, start_date, end_date, is_current, description)
       VALUES (?, ?, 'Assistente Administrativo', 'Comercial Paranhana Ltda', '2023-03', '2026-01', 0, 'Controle de faturamento, emissão de NF-e e suporte ao setor financeiro.')`
    ).run(crypto.randomUUID(), resumeId);

    db.prepare(
      `INSERT INTO education (id, resume_id, level, institution, course_name, status, completion_year)
       VALUES (?, ?, 'Ensino Médio Completo', 'Escola Estadual Guilherme Kuhn', 'Ensino Médio', 'Concluído', '2019')`
    ).run(crypto.randomUUID(), resumeId);

    createNotification(
      candProfileId,
      'welcome',
      'Bem-vindo ao Emprega Nova Hartz',
      'Seu perfil de demonstração está pronto. Complete seu currículo para receber recomendações compatíveis.',
      '/meu-curriculo'
    );
  }
}

seedDatabase();

// ---------------------------------------------------------------------------
// Express App & Middleware
// ---------------------------------------------------------------------------
const app = express();
app.use(express.json({ limit: '4mb' }));
app.use('/uploads/public', express.static(PUBLIC_UPLOADS_DIR));

interface AuthedUser {
  id: string;
  email: string;
  role: 'candidate' | 'company' | 'admin';
  full_name: string;
  city: string | null;
  phone: string | null;
  avatar_url: string | null;
  status: string;
  email_verified: number;
}

interface AuthedRequest extends Request {
  user?: AuthedUser;
}

function getAuthUserFromHeader(req: Request): AuthedUser | null {
  const authHeader = req.headers.authorization;
  const tokenParam = typeof req.query.token === 'string' ? req.query.token : undefined;
  const rawToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : tokenParam;
  if (!rawToken) return null;
  const payload = verifyToken(rawToken);
  if (!payload) return null;
  const user = db
    .prepare(
      `SELECT id, email, role, full_name, city, phone, avatar_url, status, email_verified
       FROM profiles WHERE id = ?`
    )
    .get(payload.sub) as AuthedUser | undefined;
  if (!user || user.status === 'suspended') return null;

  // Verify admin role in backend admin_users table
  if (user.role === 'admin') {
    const isAdminRow = db.prepare(`SELECT id FROM admin_users WHERE profile_id = ?`).get(user.id);
    if (!isAdminRow) return null;
  }
  return user;
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  req.user = getAuthUserFromHeader(req) || undefined;
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const user = getAuthUserFromHeader(req);
  if (!user) {
    res.status(401).json({ error: 'Sessão expirada ou não autenticada. Faça login novamente.' });
    return;
  }
  req.user = user;
  next();
}

function requireRole(...roles: Array<'candidate' | 'company' | 'admin'>) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Acesso não autorizado para este tipo de conta.' });
      return;
    }
    next();
  };
}

// Multer File Upload Configs
const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PUBLIC_UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.png';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      cb(new Error('Formato de imagem inválido. Utilize JPG, PNG ou WEBP (máx. 2 MB).'));
      return;
    }
    cb(null, true);
  },
});

const pdfUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PRIVATE_UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = file.originalname.toLowerCase().endsWith('.docx') ? '.docx' : '.pdf';
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const lower = file.originalname.toLowerCase();
    const isPdf = file.mimetype === 'application/pdf' || lower.endsWith('.pdf');
    const isDocx =
      file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      lower.endsWith('.docx');
    if (!isPdf && !isDocx) {
      cb(new Error('Apenas arquivos PDF ou DOCX são permitidos (máx. 5 MB).'));
      return;
    }
    cb(null, true);
  },
});

// ---------------------------------------------------------------------------
// 1. Metadata & Public Catalog Routes
// ---------------------------------------------------------------------------
app.get('/api/meta', (_req, res) => {
  // Auto-mark expired jobs
  db.prepare(`UPDATE jobs SET status = 'expired' WHERE status = 'published' AND deadline IS NOT NULL AND deadline < date('now')`).run();

  const cities = db.prepare(`SELECT * FROM cities WHERE is_active = 1 ORDER BY name ASC`).all();
  const categories = db.prepare(`SELECT * FROM job_categories WHERE is_active = 1 ORDER BY name ASC`).all();
  const stats = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM jobs WHERE status = 'published') AS open_jobs,
        (SELECT COUNT(*) FROM jobs WHERE status = 'published' AND is_demo = 0) AS official_jobs,
        (SELECT COUNT(*) FROM companies WHERE status = 'approved') AS approved_companies,
        (SELECT COUNT(*) FROM candidates) AS total_candidates`
    )
    .get();
  res.json({ cities, categories, stats });
});

// ---------------------------------------------------------------------------
// 2. Authentication & Account Routes
// ---------------------------------------------------------------------------
app.post('/api/auth/register', (req, res) => {
  try {
    const {
      role,
      email,
      password,
      full_name,
      phone,
      city,
      lgpd_consent,
      company_name,
      cnpj,
      address,
      sector,
      description,
      logo_url,
    } = req.body;

    if (!email || !password || !full_name || !['candidate', 'company'].includes(role)) {
      res.status(400).json({ error: 'Preencha todos os campos obrigatórios.' });
      return;
    }
    if (String(password).length < 8) {
      res.status(400).json({ error: 'A senha deve conter no mínimo 8 caracteres.' });
      return;
    }
    if (!lgpd_consent) {
      res.status(400).json({ error: 'É necessário aceitar os termos de privacidade (LGPD) para criar uma conta.' });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const exists = db.prepare(`SELECT id FROM profiles WHERE email = ?`).get(normalizedEmail);
    if (exists) {
      res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
      return;
    }

    const profileId = crypto.randomUUID();
    const userCity = city || 'Nova Hartz';
    const cityRow = db.prepare(`SELECT latitude, longitude FROM cities WHERE name = ?`).get(userCity) as
      | { latitude: number; longitude: number }
      | undefined;

    const tx = db.transaction(() => {
      db.prepare(
        `INSERT INTO profiles (id, email, password_hash, role, full_name, phone, city, avatar_url, email_verified, status, lgpd_consent, lgpd_consent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'active', 1, datetime('now'))`
      ).run(
        profileId,
        normalizedEmail,
        hashPassword(password),
        role,
        full_name.trim(),
        phone || null,
        userCity,
        logo_url || null
      );

      if (role === 'candidate') {
        const candidateId = crypto.randomUUID();
        db.prepare(
          `INSERT INTO candidates (id, profile_id, full_name, phone, whatsapp, email, city, latitude, longitude)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          candidateId,
          profileId,
          full_name.trim(),
          phone || null,
          phone || null,
          normalizedEmail,
          userCity,
          cityRow?.latitude ?? null,
          cityRow?.longitude ?? null
        );
        createNotification(
          profileId,
          'welcome',
          'Conta de candidato criada!',
          'Complete seu currículo para se candidatar com um clique e receber vagas compatíveis.',
          '/meu-curriculo'
        );
      } else {
        const companyId = crypto.randomUUID();
        const finalCompanyName = (company_name || full_name).trim();
        db.prepare(
          `INSERT INTO companies (id, profile_id, name, cnpj, email, phone, address, city, latitude, longitude, description, logo_url, sector, status, is_demo)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved', 0)`
        ).run(
          companyId,
          profileId,
          finalCompanyName,
          cnpj || null,
          normalizedEmail,
          phone || null,
          address || null,
          userCity,
          cityRow?.latitude ?? null,
          cityRow?.longitude ?? null,
          description || null,
          logo_url || null,
          sector || null
        );
        createNotification(
          profileId,
          'welcome',
          'Cadastro empresarial ativado!',
          'Sua empresa já pode publicar vagas reais para Nova Hartz e região.',
          '/empresa'
        );
      }
    });

    tx();

    const token = signToken({ sub: profileId, role });
    const user = db
      .prepare(`SELECT id, email, role, full_name, city, phone, avatar_url, status, email_verified FROM profiles WHERE id = ?`)
      .get(profileId);
    res.status(201).json({ token, user });
  } catch (err: unknown) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Erro interno ao criar conta. Tente novamente.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Informe e-mail e senha.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const profile = db.prepare(`SELECT * FROM profiles WHERE email = ?`).get(normalizedEmail) as
    | (AuthedUser & { password_hash: string })
    | undefined;

  if (!profile || !verifyPassword(password, profile.password_hash)) {
    res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    return;
  }

  if (profile.status === 'suspended') {
    res.status(403).json({ error: 'Esta conta está suspensa. Entre em contato com a administração.' });
    return;
  }

  if (profile.role === 'admin') {
    const isAdminRow = db.prepare(`SELECT id FROM admin_users WHERE profile_id = ?`).get(profile.id);
    if (!isAdminRow) {
      res.status(403).json({ error: 'Permissão administrativa inválida.' });
      return;
    }
  }

  const token = signToken({ sub: profile.id, role: profile.role });
  const { password_hash: _pw, ...safeUser } = profile;
  res.json({ token, user: safeUser });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  let candidate = null;
  let company = null;
  if (user.role === 'candidate') {
    candidate = db.prepare(`SELECT * FROM candidates WHERE profile_id = ?`).get(user.id);
  } else if (user.role === 'company') {
    company = db.prepare(`SELECT * FROM companies WHERE profile_id = ?`).get(user.id);
  }
  const unreadNotifications = (
    db.prepare(`SELECT COUNT(*) AS cnt FROM notifications WHERE profile_id = ? AND is_read = 0`).get(user.id) as { cnt: number }
  ).cnt;
  res.json({ user, candidate, company, unreadNotifications });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ error: 'Informe seu e-mail.' });
    return;
  }
  const profile = db.prepare(`SELECT id, email FROM profiles WHERE email = ?`).get(String(email).trim().toLowerCase()) as
    | { id: string; email: string }
    | undefined;
  if (!profile) {
    // Do not reveal account existence strongly, but for regional UX give helpful guidance
    res.json({
      message: 'Se o e-mail estiver cadastrado, um código de redefinição foi gerado.',
      demo_reset_code: null,
    });
    return;
  }
  const resetToken = crypto.randomBytes(4).toString('hex').toUpperCase();
  db.prepare(
    `INSERT INTO password_resets (id, profile_id, token, expires_at) VALUES (?, ?, ?, datetime('now', '+30 minutes'))`
  ).run(crypto.randomUUID(), profile.id, resetToken);
  res.json({
    message: 'Código de recuperação gerado com sucesso (válido por 30 minutos).',
    demo_reset_code: resetToken,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, code, new_password } = req.body;
  if (!email || !code || !new_password || String(new_password).length < 8) {
    res.status(400).json({ error: 'Informe e-mail, código válido e nova senha (mínimo 8 caracteres).' });
    return;
  }
  const profile = db.prepare(`SELECT id FROM profiles WHERE email = ?`).get(String(email).trim().toLowerCase()) as
    | { id: string }
    | undefined;
  if (!profile) {
    res.status(404).json({ error: 'Código inválido ou expirado.' });
    return;
  }
  const reset = db
    .prepare(
      `SELECT id FROM password_resets WHERE profile_id = ? AND token = ? AND used = 0 AND expires_at > datetime('now') ORDER BY created_at DESC LIMIT 1`
    )
    .get(profile.id, String(code).trim().toUpperCase()) as { id: string } | undefined;

  if (!reset) {
    res.status(400).json({ error: 'Código de verificação inválido ou expirado.' });
    return;
  }

  db.prepare(`UPDATE profiles SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(
    hashPassword(new_password),
    profile.id
  );
  db.prepare(`UPDATE password_resets SET used = 1 WHERE id = ?`).run(reset.id);
  res.json({ message: 'Senha atualizada com sucesso. Você já pode entrar com a nova senha.' });
});

app.post('/api/auth/verify-email', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(`UPDATE profiles SET email_verified = 1, updated_at = datetime('now') WHERE id = ?`).run(req.user!.id);
  res.json({ message: 'E-mail confirmado com sucesso.' });
});

app.put('/api/account', requireAuth, (req: AuthedRequest, res) => {
  const { full_name, phone, city, avatar_url, current_password, new_password } = req.body;
  const userId = req.user!.id;

  if (new_password) {
    if (String(new_password).length < 8) {
      res.status(400).json({ error: 'A nova senha deve ter no mínimo 8 caracteres.' });
      return;
    }
    const row = db.prepare(`SELECT password_hash FROM profiles WHERE id = ?`).get(userId) as { password_hash: string };
    if (!current_password || !verifyPassword(current_password, row.password_hash)) {
      res.status(400).json({ error: 'Senha atual incorreta.' });
      return;
    }
    db.prepare(`UPDATE profiles SET password_hash = ? WHERE id = ?`).run(hashPassword(new_password), userId);
  }

  const cityCoords = city
    ? (db.prepare(`SELECT latitude, longitude FROM cities WHERE name = ?`).get(city) as
        | { latitude: number; longitude: number }
        | undefined)
    : undefined;

  db.prepare(
    `UPDATE profiles SET
      full_name = COALESCE(?, full_name),
      phone = COALESCE(?, phone),
      city = COALESCE(?, city),
      avatar_url = COALESCE(?, avatar_url),
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(full_name || null, phone ?? null, city || null, avatar_url ?? null, userId);

  if (req.user!.role === 'candidate') {
    db.prepare(
      `UPDATE candidates SET
        full_name = COALESCE(?, full_name),
        phone = COALESCE(?, phone),
        city = COALESCE(?, city),
        latitude = COALESCE(?, latitude),
        longitude = COALESCE(?, longitude),
        updated_at = datetime('now')
       WHERE profile_id = ?`
    ).run(full_name || null, phone ?? null, city || null, cityCoords?.latitude ?? null, cityCoords?.longitude ?? null, userId);
  }

  const updated = db
    .prepare(`SELECT id, email, role, full_name, city, phone, avatar_url, status, email_verified FROM profiles WHERE id = ?`)
    .get(userId);
  res.json({ user: updated });
});

app.get('/api/account/export', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.user!.id;
  const profile = db
    .prepare(`SELECT id, email, role, full_name, phone, city, lgpd_consent, lgpd_consent_at, created_at FROM profiles WHERE id = ?`)
    .get(userId);
  const candidate = db.prepare(`SELECT * FROM candidates WHERE profile_id = ?`).get(userId) as { id: string } | undefined;
  const resume = candidate ? db.prepare(`SELECT * FROM resumes WHERE candidate_id = ?`).get(candidate.id) : null;
  const applications = candidate
    ? db.prepare(`SELECT * FROM applications WHERE candidate_id = ?`).all(candidate.id)
    : [];
  const company = db.prepare(`SELECT * FROM companies WHERE profile_id = ?`).get(userId);
  res.json({ exported_at: new Date().toISOString(), profile, candidate, resume, applications, company });
});

app.delete('/api/account', requireAuth, (req: AuthedRequest, res) => {
  if (req.user!.role === 'admin') {
    res.status(400).json({ error: 'Contas administrativas não podem ser auto-excluídas.' });
    return;
  }
  db.prepare(`DELETE FROM profiles WHERE id = ?`).run(req.user!.id);
  res.json({ message: 'Conta e dados pessoais removidos conforme a LGPD.' });
});

// ---------------------------------------------------------------------------
// 3. Uploads (Validated & Protected)
// ---------------------------------------------------------------------------
app.post('/api/upload/image', requireAuth, imageUpload.single('file'), (req: AuthedRequest, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Nenhum arquivo de imagem enviado.' });
    return;
  }
  const url = `/uploads/public/${req.file.filename}`;
  res.json({ url });
});

app.post('/api/upload/public-logo', imageUpload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Nenhum logotipo enviado.' });
    return;
  }
  res.json({ url: `/uploads/public/${req.file.filename}` });
});

app.post('/api/upload/resume-pdf', requireAuth, requireRole('candidate'), pdfUpload.single('file'), (req: AuthedRequest, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Nenhum arquivo PDF ou DOCX enviado.' });
    return;
  }
  const candidate = db.prepare(`SELECT * FROM candidates WHERE profile_id = ?`).get(req.user!.id) as
    | { id: string; full_name: string; city: string; phone: string | null; whatsapp: string | null; email: string }
    | undefined;
  if (!candidate) {
    res.status(404).json({ error: 'Perfil de candidato não encontrado.' });
    return;
  }
  let resume = db.prepare(`SELECT id, pdf_path FROM resumes WHERE candidate_id = ?`).get(candidate.id) as
    | { id: string; pdf_path: string | null }
    | undefined;

  if (resume?.pdf_path) {
    const oldFile = path.join(PRIVATE_UPLOADS_DIR, path.basename(resume.pdf_path));
    if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);
  }

  if (resume) {
    db.prepare(`UPDATE resumes SET pdf_path = ?, pdf_filename = ?, updated_at = datetime('now') WHERE id = ?`).run(
      req.file.filename,
      req.file.originalname,
      resume.id
    );
  } else {
    const newResumeId = crypto.randomUUID();
    db.prepare(
      `INSERT INTO resumes (id, candidate_id, full_name, city, state, phone, whatsapp, email, pdf_path, pdf_filename, is_public)
       VALUES (?, ?, ?, ?, 'RS', ?, ?, ?, ?, ?, 1)`
    ).run(
      newResumeId,
      candidate.id,
      candidate.full_name,
      candidate.city || 'Nova Hartz',
      candidate.phone,
      candidate.whatsapp,
      candidate.email,
      req.file.filename,
      req.file.originalname
    );
    resume = { id: newResumeId, pdf_path: req.file.filename };
  }

  res.json({ resume_id: resume.id, pdf_path: req.file.filename, pdf_filename: req.file.originalname });
});

app.delete('/api/upload/resume-pdf', requireAuth, requireRole('candidate'), (req: AuthedRequest, res) => {
  const candidate = db.prepare(`SELECT id FROM candidates WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  if (!candidate) {
    res.status(404).json({ error: 'Perfil de candidato não encontrado.' });
    return;
  }
  const resume = db.prepare(`SELECT id, pdf_path FROM resumes WHERE candidate_id = ?`).get(candidate.id) as
    | { id: string; pdf_path: string | null }
    | undefined;
  if (resume?.pdf_path) {
    const oldFile = path.join(PRIVATE_UPLOADS_DIR, path.basename(resume.pdf_path));
    if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);
    db.prepare(`UPDATE resumes SET pdf_path = NULL, pdf_filename = NULL, updated_at = datetime('now') WHERE id = ?`).run(resume.id);
  }
  res.json({ message: 'Arquivo de currículo removido com sucesso.' });
});

app.get('/api/files/resume/:resumeId', requireAuth, (req: AuthedRequest, res) => {
  const resume = db.prepare(`SELECT * FROM resumes WHERE id = ?`).get(req.params.resumeId) as
    | { id: string; candidate_id: string; pdf_path: string | null; pdf_filename: string | null; is_public: number; visible_fields: string }
    | undefined;
  if (!resume || !resume.pdf_path) {
    res.status(404).json({ error: 'Arquivo de currículo não encontrado.' });
    return;
  }

  const user = req.user!;
  let authorized = false;

  if (user.role === 'admin') {
    authorized = true;
  } else if (user.role === 'candidate') {
    const cand = db.prepare(`SELECT id FROM candidates WHERE profile_id = ?`).get(user.id) as { id: string } | undefined;
    if (cand && cand.id === resume.candidate_id) authorized = true;
  } else if (user.role === 'company') {
    const comp = db.prepare(`SELECT id FROM companies WHERE profile_id = ?`).get(user.id) as { id: string } | undefined;
    if (comp) {
      const appRow = db
        .prepare(
          `SELECT a.id FROM applications a
           JOIN jobs j ON j.id = a.job_id
           WHERE j.company_id = ? AND a.candidate_id = ? AND a.resume_authorized = 1
           LIMIT 1`
        )
        .get(comp.id, resume.candidate_id);
      const vis = JSON.parse(resume.visible_fields || '{}');
      if (appRow || (resume.is_public === 1 && vis.pdf !== false)) {
        authorized = true;
      }
    }
  }

  if (!authorized) {
    res.status(403).json({ error: 'Acesso negado ao arquivo deste currículo.' });
    return;
  }

  const filePath = path.join(PRIVATE_UPLOADS_DIR, path.basename(resume.pdf_path));
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Arquivo indisponível no servidor.' });
    return;
  }

  const isDocx = resume.pdf_path.toLowerCase().endsWith('.docx');
  const forceDownload = req.query.download === '1' || req.query.download === 'true';
  res.setHeader(
    'Content-Type',
    isDocx ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf'
  );
  const safeName = (resume.pdf_filename || (isDocx ? 'curriculo.docx' : 'curriculo.pdf')).replace(/"/g, '');
  res.setHeader('Content-Disposition', `${forceDownload || isDocx ? 'attachment' : 'inline'}; filename="${safeName}"`);
  fs.createReadStream(filePath).pipe(res);
});

// ---------------------------------------------------------------------------
// 4. Jobs Search, Proximity, Recommendations & Details
// ---------------------------------------------------------------------------
app.get('/api/jobs', optionalAuth, (req: AuthedRequest, res) => {
  db.prepare(`UPDATE jobs SET status = 'expired' WHERE status = 'published' AND deadline IS NOT NULL AND deadline < date('now')`).run();

  const {
    q,
    city,
    category_id,
    salary_min,
    contract_type,
    education_level,
    experience_required,
    max_distance_km,
    lat,
    lng,
    sort = 'recent',
    hide_demo,
    featured,
    company_id,
  } = req.query;

  const where: string[] = [`j.status = 'published'`, `co.status = 'approved'`];
  const params: Array<string | number> = [];

  if (q && String(q).trim()) {
    const term = `%${String(q).trim()}%`;
    where.push(`(j.title LIKE ? OR j.description LIKE ? OR j.requirements LIKE ? OR co.name LIKE ?)`);
    params.push(term, term, term, term);
  }
  if (city && String(city).trim() && String(city) !== 'Todas') {
    where.push(`j.city = ?`);
    params.push(String(city).trim());
  }
  if (category_id && String(category_id).trim()) {
    where.push(`j.category_id = ?`);
    params.push(String(category_id).trim());
  }
  if (salary_min && Number(salary_min) > 0) {
    where.push(`(j.salary_max >= ? OR j.salary_min >= ?)`);
    params.push(Number(salary_min), Number(salary_min));
  }
  if (contract_type && String(contract_type).trim()) {
    where.push(`j.contract_type = ?`);
    params.push(String(contract_type).trim());
  }
  if (education_level && String(education_level).trim()) {
    where.push(`j.education_level = ?`);
    params.push(String(education_level).trim());
  }
  if (experience_required && String(experience_required).trim()) {
    where.push(`j.experience_required = ?`);
    params.push(String(experience_required).trim());
  }
  if (hide_demo === '1' || hide_demo === 'true') {
    where.push(`j.is_demo = 0`);
  }
  if (featured === '1' || featured === 'true') {
    where.push(`j.is_featured = 1`);
  }
  if (company_id && String(company_id).trim()) {
    where.push(`j.company_id = ?`);
    params.push(String(company_id).trim());
  }

  const rows = db
    .prepare(
      `SELECT j.*, co.name AS company_name, co.logo_url AS company_logo, co.sector AS company_sector,
              cat.name AS category_name, cat.slug AS category_slug
       FROM jobs j
       JOIN companies co ON co.id = j.company_id
       LEFT JOIN job_categories cat ON cat.id = j.category_id
       WHERE ${where.join(' AND ')}
       ORDER BY j.is_featured DESC, j.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  const userLat = lat !== undefined && lat !== '' ? Number(lat) : null;
  const userLng = lng !== undefined && lng !== '' ? Number(lng) : null;
  const hasCoords = userLat !== null && userLng !== null && !Number.isNaN(userLat) && !Number.isNaN(userLng);

  let favoriteSet = new Set<string>();
  if (req.user) {
    const favs = db.prepare(`SELECT job_id FROM favorites WHERE profile_id = ?`).all(req.user.id) as Array<{ job_id: string }>;
    favoriteSet = new Set(favs.map((f) => f.job_id));
  }

  let enriched: Array<Record<string, unknown> & { distance_km: number | null; is_favorited: boolean; _relevance: number }> = rows.map((row) => {
    let distance_km: number | null = null;
    if (hasCoords && typeof row.latitude === 'number' && typeof row.longitude === 'number') {
      distance_km = haversineKm(userLat!, userLng!, row.latitude, row.longitude);
    }
    let relevance_score = 0;
    if (q && String(q).trim()) {
      const term = String(q).trim().toLowerCase();
      if (String(row.title || '').toLowerCase().includes(term)) relevance_score += 5;
      if (String(row.requirements || '').toLowerCase().includes(term)) relevance_score += 2;
      if (String(row.description || '').toLowerCase().includes(term)) relevance_score += 1;
    }
    if (row.is_featured) relevance_score += 1;

    return {
      ...row,
      distance_km,
      is_favorited: favoriteSet.has(String(row.id)),
      _relevance: relevance_score,
    };
  });

  if (max_distance_km && Number(max_distance_km) > 0 && hasCoords) {
    const maxD = Number(max_distance_km);
    enriched = enriched.filter((j) => j.distance_km !== null && j.distance_km <= maxD);
  }

  if (sort === 'proximity' && hasCoords) {
    enriched.sort((a, b) => {
      if (a.distance_km === null && b.distance_km === null) return 0;
      if (a.distance_km === null) return 1;
      if (b.distance_km === null) return -1;
      return a.distance_km - b.distance_km;
    });
  } else if (sort === 'relevance') {
    enriched.sort((a, b) => {
      if (b._relevance !== a._relevance) return b._relevance - a._relevance;
      if (a.distance_km !== null && b.distance_km !== null) return a.distance_km - b.distance_km;
      return String(b.created_at).localeCompare(String(a.created_at));
    });
  }

  res.json({ jobs: enriched });
});

app.get('/api/jobs/recommended', requireAuth, requireRole('candidate'), (req: AuthedRequest, res) => {
  const candidate = db.prepare(`SELECT * FROM candidates WHERE profile_id = ?`).get(req.user!.id) as
    | { id: string; city: string; latitude: number | null; longitude: number | null }
    | undefined;
  if (!candidate) {
    res.json({ jobs: [] });
    return;
  }

  const resume = db.prepare(`SELECT * FROM resumes WHERE candidate_id = ?`).get(candidate.id) as
    | { id: string; interest_area: string | null; education_summary: string | null; city: string }
    | undefined;
  const skills = resume
    ? (db.prepare(`SELECT name FROM skills WHERE resume_id = ?`).all(resume.id) as Array<{ name: string }>)
    : [];
  const exps = resume
    ? (db.prepare(`SELECT role_title FROM experiences WHERE resume_id = ?`).all(resume.id) as Array<{ role_title: string }>)
    : [];

  const allJobs = db
    .prepare(
      `SELECT j.*, co.name AS company_name, co.logo_url AS company_logo, cat.name AS category_name
       FROM jobs j
       JOIN companies co ON co.id = j.company_id
       LEFT JOIN job_categories cat ON cat.id = j.category_id
       WHERE j.status = 'published' AND co.status = 'approved'`
    )
    .all() as Array<Record<string, unknown>>;

  const candidateCity = resume?.city || candidate.city;
  const cityRow = db.prepare(`SELECT latitude, longitude FROM cities WHERE name = ?`).get(candidateCity) as
    | { latitude: number; longitude: number }
    | undefined;
  const refLat = candidate.latitude ?? cityRow?.latitude ?? null;
  const refLng = candidate.longitude ?? cityRow?.longitude ?? null;

  const scored = allJobs
    .map((job) => {
      let score = 0;
      const reasons: string[] = [];
      const jobText = `${job.title} ${job.description} ${job.requirements || ''} ${job.category_name || ''}`.toLowerCase();

      if (resume?.interest_area && String(job.category_name || '').toLowerCase() === resume.interest_area.toLowerCase()) {
        score += 35;
        reasons.push(`Área compatível (${job.category_name})`);
      }

      if (String(job.city).toLowerCase() === candidateCity.toLowerCase()) {
        score += 25;
        reasons.push(`Na sua cidade (${job.city})`);
      }

      let distance_km: number | null = null;
      if (refLat !== null && refLng !== null && typeof job.latitude === 'number' && typeof job.longitude === 'number') {
        distance_km = haversineKm(refLat, refLng, job.latitude, job.longitude);
        if (distance_km <= 15 && String(job.city).toLowerCase() !== candidateCity.toLowerCase()) {
          score += 15;
          reasons.push(`Próxima (${distance_km} km)`);
        }
      }

      const matchedSkills: string[] = [];
      for (const s of skills) {
        if (s.name && jobText.includes(s.name.toLowerCase())) {
          matchedSkills.push(s.name);
        }
      }
      if (matchedSkills.length > 0) {
        score += Math.min(25, matchedSkills.length * 10);
        reasons.push(`Habilidades: ${matchedSkills.slice(0, 2).join(', ')}`);
      }

      for (const ex of exps) {
        if (ex.role_title && jobText.includes(ex.role_title.toLowerCase().split(' ')[0])) {
          score += 15;
          reasons.push(`Experiência relacionada (${ex.role_title})`);
          break;
        }
      }

      if (
        resume?.education_summary &&
        String(job.education_level || '').toLowerCase().includes(resume.education_summary.toLowerCase().split(' ')[0])
      ) {
        score += 10;
      }

      return { ...job, distance_km, match_score: score, match_reasons: reasons };
    })
    .filter((j) => j.match_score > 0)
    .sort((a, b) => b.match_score - a.match_score)
    .slice(0, 8);

  res.json({ jobs: scored });
});

app.get('/api/jobs/:id', optionalAuth, (req: AuthedRequest, res) => {
  const job = db
    .prepare(
      `SELECT j.*, co.name AS company_name, co.logo_url AS company_logo, co.description AS company_description,
              co.city AS company_city, co.sector AS company_sector, cat.name AS category_name
       FROM jobs j
       JOIN companies co ON co.id = j.company_id
       LEFT JOIN job_categories cat ON cat.id = j.category_id
       WHERE j.id = ?`
    )
    .get(req.params.id) as Record<string, unknown> | undefined;

  if (!job) {
    res.status(404).json({ error: 'Vaga não encontrada.' });
    return;
  }

  db.prepare(`UPDATE jobs SET views_count = views_count + 1 WHERE id = ?`).run(req.params.id);

  let application = null;
  let is_favorited = false;
  if (req.user) {
    const fav = db
      .prepare(`SELECT id FROM favorites WHERE profile_id = ? AND job_id = ?`)
      .get(req.user.id, req.params.id);
    is_favorited = Boolean(fav);
    if (req.user.role === 'candidate') {
      const cand = db.prepare(`SELECT id FROM candidates WHERE profile_id = ?`).get(req.user.id) as { id: string } | undefined;
      if (cand) {
        application = db
          .prepare(`SELECT * FROM applications WHERE job_id = ? AND candidate_id = ?`)
          .get(req.params.id, cand.id);
      }
    }
  }

  res.json({ job: { ...job, views_count: Number(job.views_count) + 1, is_favorited }, application });
});

// ---------------------------------------------------------------------------
// 5. Public Companies Directory
// ---------------------------------------------------------------------------
app.get('/api/companies', (_req, res) => {
  const companies = db
    .prepare(
      `SELECT co.*, (SELECT COUNT(*) FROM jobs j WHERE j.company_id = co.id AND j.status = 'published') AS active_jobs_count
       FROM companies co
       WHERE co.status = 'approved'
       ORDER BY active_jobs_count DESC, co.created_at DESC`
    )
    .all();
  res.json({ companies });
});

app.get('/api/companies/:id', (req, res) => {
  const company = db.prepare(`SELECT * FROM companies WHERE id = ? AND status = 'approved'`).get(req.params.id);
  if (!company) {
    res.status(404).json({ error: 'Empresa não encontrada.' });
    return;
  }
  const jobs = db
    .prepare(`SELECT * FROM jobs WHERE company_id = ? AND status = 'published' ORDER BY created_at DESC`)
    .all(req.params.id);
  res.json({ company, jobs });
});

// ---------------------------------------------------------------------------
// 6. Candidate Resume Builder & Privacy Controls
// ---------------------------------------------------------------------------
interface FullResumeRecord extends Record<string, unknown> {
  id: string;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string;
  age?: number | null;
  salary_expectation?: number | null;
  pdf_path?: string | null;
  visible_fields: Record<string, boolean>;
  experiences: unknown[];
  education: unknown[];
  courses: unknown[];
  skills: unknown[];
}

function getFullResumeByCandidateId(candidateId: string): FullResumeRecord | null {
  const resume = db.prepare(`SELECT * FROM resumes WHERE candidate_id = ?`).get(candidateId) as
    | (Record<string, unknown> & { id: string; visible_fields: string })
    | undefined;
  if (!resume) return null;
  const experiences = db.prepare(`SELECT * FROM experiences WHERE resume_id = ? ORDER BY is_current DESC, start_date DESC`).all(resume.id);
  const education = db.prepare(`SELECT * FROM education WHERE resume_id = ?`).all(resume.id);
  const courses = db.prepare(`SELECT * FROM courses WHERE resume_id = ?`).all(resume.id);
  const skills = db.prepare(`SELECT * FROM skills WHERE resume_id = ?`).all(resume.id);
  return {
    ...resume,
    visible_fields: JSON.parse(resume.visible_fields || '{}') as Record<string, boolean>,
    experiences,
    education,
    courses,
    skills,
  };
}

app.get('/api/resume/me', requireAuth, requireRole('candidate'), (req: AuthedRequest, res) => {
  const candidate = db.prepare(`SELECT * FROM candidates WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  if (!candidate) {
    res.status(404).json({ error: 'Candidato não encontrado.' });
    return;
  }
  const resume = getFullResumeByCandidateId(candidate.id);
  res.json({ candidate, resume });
});

app.put('/api/resume/me', requireAuth, requireRole('candidate'), (req: AuthedRequest, res) => {
  const candidate = db.prepare(`SELECT * FROM candidates WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  if (!candidate) {
    res.status(404).json({ error: 'Perfil de candidato não encontrado.' });
    return;
  }

  const {
    full_name,
    age,
    city,
    state = 'RS',
    phone,
    whatsapp,
    email,
    education_summary,
    interest_area,
    salary_expectation,
    schedule_availability,
    photo_url,
    summary,
    is_public,
    visible_fields,
    experiences = [],
    education = [],
    courses = [],
    skills = [],
  } = req.body;

  if (!full_name || !city || !email) {
    res.status(400).json({ error: 'Nome completo, cidade e e-mail são obrigatórios no perfil.' });
    return;
  }

  const tx = db.transaction(() => {
    const existing = db.prepare(`SELECT id FROM resumes WHERE candidate_id = ?`).get(candidate.id) as { id: string } | undefined;
    const resumeId = existing?.id || crypto.randomUUID();
    const visibleJson = JSON.stringify(
      visible_fields || { phone: true, whatsapp: true, email: true, age: false, salary: true, pdf: true }
    );

    if (existing) {
      db.prepare(
        `UPDATE resumes SET
          full_name = ?, age = ?, city = ?, state = ?, phone = ?, whatsapp = ?, email = ?,
          education_summary = ?, interest_area = ?, salary_expectation = ?, schedule_availability = ?,
          photo_url = COALESCE(?, photo_url), summary = ?, is_public = ?, visible_fields = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        full_name,
        age ? Number(age) : null,
        city,
        state || 'RS',
        phone || null,
        whatsapp || null,
        email,
        education_summary || null,
        interest_area || null,
        salary_expectation ? Number(salary_expectation) : null,
        schedule_availability || null,
        photo_url || null,
        summary || null,
        is_public ? 1 : 0,
        visibleJson,
        resumeId
      );
    } else {
      db.prepare(
        `INSERT INTO resumes (
          id, candidate_id, full_name, age, city, state, phone, whatsapp, email,
          education_summary, interest_area, salary_expectation, schedule_availability,
          photo_url, summary, is_public, visible_fields
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        resumeId,
        candidate.id,
        full_name,
        age ? Number(age) : null,
        city,
        state || 'RS',
        phone || null,
        whatsapp || null,
        email,
        education_summary || null,
        interest_area || null,
        salary_expectation ? Number(salary_expectation) : null,
        schedule_availability || null,
        photo_url || null,
        summary || null,
        is_public ? 1 : 0,
        visibleJson
      );
    }

    if (photo_url) {
      db.prepare(`UPDATE profiles SET avatar_url = ?, full_name = ?, city = ?, phone = ?, updated_at = datetime('now') WHERE id = ?`).run(
        photo_url,
        full_name,
        city,
        phone || null,
        req.user!.id
      );
    }

    // Replace nested structured items atomically
    db.prepare(`DELETE FROM experiences WHERE resume_id = ?`).run(resumeId);
    const insExp = db.prepare(
      `INSERT INTO experiences (id, resume_id, role_title, company_name, start_date, end_date, is_current, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const ex of experiences) {
      if (ex.role_title && ex.company_name) {
        insExp.run(
          crypto.randomUUID(),
          resumeId,
          ex.role_title,
          ex.company_name,
          ex.start_date || '',
          ex.end_date || null,
          ex.is_current ? 1 : 0,
          ex.description || null
        );
      }
    }

    db.prepare(`DELETE FROM education WHERE resume_id = ?`).run(resumeId);
    const insEdu = db.prepare(
      `INSERT INTO education (id, resume_id, level, institution, course_name, status, completion_year)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const ed of education) {
      if (ed.level && ed.institution) {
        insEdu.run(
          crypto.randomUUID(),
          resumeId,
          ed.level,
          ed.institution,
          ed.course_name || null,
          ed.status || 'Concluído',
          ed.completion_year || null
        );
      }
    }

    db.prepare(`DELETE FROM courses WHERE resume_id = ?`).run(resumeId);
    const insCourse = db.prepare(
      `INSERT INTO courses (id, resume_id, title, institution, hours, completion_year) VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const c of courses) {
      if (c.title && c.institution) {
        insCourse.run(crypto.randomUUID(), resumeId, c.title, c.institution, c.hours ? Number(c.hours) : null, c.completion_year || null);
      }
    }

    db.prepare(`DELETE FROM skills WHERE resume_id = ?`).run(resumeId);
    const insSkill = db.prepare(`INSERT INTO skills (id, resume_id, name, level) VALUES (?, ?, ?, ?)`);
    for (const sk of skills) {
      if (sk.name) {
        insSkill.run(crypto.randomUUID(), resumeId, sk.name, sk.level || 'Intermediário');
      }
    }

    const cityCoords = db.prepare(`SELECT latitude, longitude FROM cities WHERE name = ?`).get(city) as
      | { latitude: number; longitude: number }
      | undefined;
    db.prepare(
      `UPDATE candidates SET full_name = ?, age = ?, city = ?, phone = ?, whatsapp = ?, latitude = COALESCE(?, latitude), longitude = COALESCE(?, longitude), updated_at = datetime('now') WHERE id = ?`
    ).run(full_name, age ? Number(age) : null, city, phone || null, whatsapp || null, cityCoords?.latitude ?? null, cityCoords?.longitude ?? null, candidate.id);
  });

  tx();
  res.json({ resume: getFullResumeByCandidateId(candidate.id) });
});

app.delete('/api/resume/me', requireAuth, requireRole('candidate'), (req: AuthedRequest, res) => {
  const candidate = db.prepare(`SELECT id FROM candidates WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  if (!candidate) {
    res.status(404).json({ error: 'Candidato não encontrado.' });
    return;
  }
  const resume = db.prepare(`SELECT id, pdf_path FROM resumes WHERE candidate_id = ?`).get(candidate.id) as
    | { id: string; pdf_path: string | null }
    | undefined;
  if (resume) {
    if (resume.pdf_path) {
      const f = path.join(PRIVATE_UPLOADS_DIR, path.basename(resume.pdf_path));
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
    db.prepare(`DELETE FROM resumes WHERE id = ?`).run(resume.id);
  }
  res.json({ message: 'Currículo excluído com sucesso.' });
});

// ---------------------------------------------------------------------------
// 7. Applications & Favorites (Candidate)
// ---------------------------------------------------------------------------
app.get('/api/applications/me', requireAuth, requireRole('candidate'), (req: AuthedRequest, res) => {
  const candidate = db.prepare(`SELECT id FROM candidates WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  if (!candidate) {
    res.json({ applications: [] });
    return;
  }
  const applications = db
    .prepare(
      `SELECT a.*, j.title AS job_title, j.city AS job_city, j.salary_display, j.contract_type, j.status AS job_status,
              co.name AS company_name, co.logo_url AS company_logo
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN companies co ON co.id = j.company_id
       WHERE a.candidate_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(candidate.id);
  res.json({ applications });
});

app.post('/api/applications', requireAuth, requireRole('candidate'), (req: AuthedRequest, res) => {
  const { job_id, cover_letter, resume_authorized = true } = req.body;
  if (!job_id) {
    res.status(400).json({ error: 'Vaga não informada.' });
    return;
  }
  const job = db
    .prepare(
      `SELECT j.*, co.profile_id AS company_profile_id, co.name AS company_name
       FROM jobs j JOIN companies co ON co.id = j.company_id
       WHERE j.id = ? AND j.status = 'published'`
    )
    .get(job_id) as { id: string; title: string; company_profile_id: string; company_name: string } | undefined;

  if (!job) {
    res.status(404).json({ error: 'Esta vaga não está mais disponível para candidaturas.' });
    return;
  }

  const candidate = db.prepare(`SELECT * FROM candidates WHERE profile_id = ?`).get(req.user!.id) as
    | { id: string; full_name: string }
    | undefined;
  if (!candidate) {
    res.status(404).json({ error: 'Perfil de candidato não encontrado.' });
    return;
  }

  const existing = db.prepare(`SELECT id FROM applications WHERE job_id = ? AND candidate_id = ?`).get(job_id, candidate.id);
  if (existing) {
    res.status(409).json({ error: 'Você já se candidatou para esta vaga.' });
    return;
  }

  const resume = db.prepare(`SELECT id FROM resumes WHERE candidate_id = ?`).get(candidate.id) as { id: string } | undefined;
  const appId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO applications (id, job_id, candidate_id, resume_id, cover_letter, resume_authorized, status)
     VALUES (?, ?, ?, ?, ?, ?, 'enviada')`
  ).run(appId, job_id, candidate.id, resume?.id || null, cover_letter || null, resume_authorized ? 1 : 0);

  // Notifications for both candidate & company
  createNotification(
    req.user!.id,
    'application_confirmed',
    'Candidatura enviada',
    `Sua candidatura para "${job.title}" na empresa ${job.company_name} foi registrada.`,
    '/minhas-candidaturas'
  );
  createNotification(
    job.company_profile_id,
    'new_application',
    'Nova candidatura recebida',
    `${candidate.full_name} se candidatou para a vaga "${job.title}".`,
    '/empresa'
  );

  res.status(201).json({ id: appId, message: 'Candidatura registrada com sucesso!' });
});

app.get('/api/favorites', requireAuth, (req: AuthedRequest, res) => {
  const favorites = db
    .prepare(
      `SELECT f.id AS favorite_id, f.created_at AS favorited_at, j.*, co.name AS company_name, co.logo_url AS company_logo, cat.name AS category_name
       FROM favorites f
       JOIN jobs j ON j.id = f.job_id
       JOIN companies co ON co.id = j.company_id
       LEFT JOIN job_categories cat ON cat.id = j.category_id
       WHERE f.profile_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(req.user!.id);
  res.json({ favorites });
});

app.post('/api/favorites/:jobId', requireAuth, (req: AuthedRequest, res) => {
  const existing = db
    .prepare(`SELECT id FROM favorites WHERE profile_id = ? AND job_id = ?`)
    .get(req.user!.id, req.params.jobId) as { id: string } | undefined;

  if (existing) {
    db.prepare(`DELETE FROM favorites WHERE id = ?`).run(existing.id);
    res.json({ favorited: false });
  } else {
    db.prepare(`INSERT INTO favorites (id, profile_id, job_id) VALUES (?, ?, ?)`).run(
      crypto.randomUUID(),
      req.user!.id,
      req.params.jobId
    );
    res.json({ favorited: true });
  }
});

// ---------------------------------------------------------------------------
// 8. Company Portal (Profile, Jobs CRUD, Applicants & Authorized Resumes)
// ---------------------------------------------------------------------------
app.get('/api/company/me', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const company = db.prepare(`SELECT * FROM companies WHERE profile_id = ?`).get(req.user!.id);
  res.json({ company });
});

app.put('/api/company/me', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const { name, cnpj, email, phone, address, city, description, logo_url, sector } = req.body;
  const cityCoords = city
    ? (db.prepare(`SELECT latitude, longitude FROM cities WHERE name = ?`).get(city) as
        | { latitude: number; longitude: number }
        | undefined)
    : undefined;

  db.prepare(
    `UPDATE companies SET
      name = COALESCE(?, name),
      cnpj = ?,
      email = COALESCE(?, email),
      phone = ?,
      address = ?,
      city = COALESCE(?, city),
      latitude = COALESCE(?, latitude),
      longitude = COALESCE(?, longitude),
      description = ?,
      logo_url = COALESCE(?, logo_url),
      sector = ?,
      updated_at = datetime('now')
     WHERE profile_id = ?`
  ).run(
    name || null,
    cnpj || null,
    email || null,
    phone || null,
    address || null,
    city || null,
    cityCoords?.latitude ?? null,
    cityCoords?.longitude ?? null,
    description || null,
    logo_url || null,
    sector || null,
    req.user!.id
  );

  const updated = db.prepare(`SELECT * FROM companies WHERE profile_id = ?`).get(req.user!.id);
  res.json({ company: updated });
});

app.get('/api/company/jobs', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const company = db.prepare(`SELECT id FROM companies WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  if (!company) {
    res.json({ jobs: [] });
    return;
  }
  const jobs = db
    .prepare(
      `SELECT j.*, cat.name AS category_name,
              (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applications_count
       FROM jobs j
       LEFT JOIN job_categories cat ON cat.id = j.category_id
       WHERE j.company_id = ?
       ORDER BY j.created_at DESC`
    )
    .all(company.id);
  res.json({ jobs });
});

app.post('/api/company/jobs', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const company = db.prepare(`SELECT * FROM companies WHERE profile_id = ?`).get(req.user!.id) as
    | { id: string; status: string; city: string; latitude: number | null; longitude: number | null; is_demo: number }
    | undefined;
  if (!company) {
    res.status(404).json({ error: 'Empresa não encontrada.' });
    return;
  }
  if (company.status !== 'approved') {
    res.status(403).json({ error: 'Sua empresa precisa estar aprovada para publicar novas vagas.' });
    return;
  }

  const {
    title,
    category_id,
    description,
    responsibilities,
    requirements,
    salary_min,
    salary_max,
    salary_display,
    benefits,
    city,
    address,
    work_schedule,
    contract_type,
    education_level,
    experience_required,
    deadline,
  } = req.body;

  if (!title || !description || !city) {
    res.status(400).json({ error: 'Cargo, descrição e cidade são obrigatórios.' });
    return;
  }

  const cityCoords = db.prepare(`SELECT latitude, longitude FROM cities WHERE name = ?`).get(city) as
    | { latitude: number; longitude: number }
    | undefined;

  const jobId = crypto.randomUUID();
  db.prepare(
    `INSERT INTO jobs (
      id, company_id, category_id, title, description, responsibilities, requirements,
      salary_min, salary_max, salary_display, benefits, city, address, latitude, longitude,
      work_schedule, contract_type, education_level, experience_required, deadline, status, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`
  ).run(
    jobId,
    company.id,
    category_id || null,
    title.trim(),
    description.trim(),
    responsibilities || null,
    requirements || null,
    salary_min ? Number(salary_min) : null,
    salary_max ? Number(salary_max) : null,
    salary_display || null,
    benefits || null,
    city,
    address || null,
    cityCoords?.latitude ?? company.latitude ?? null,
    cityCoords?.longitude ?? company.longitude ?? null,
    work_schedule || null,
    contract_type || 'CLT',
    education_level || 'Ensino Médio Completo',
    experience_required || 'Sem experiência',
    deadline || null,
    company.is_demo ? 1 : 0
  );

  // Notify matching candidates in the same city or interest area
  const catRow = category_id
    ? (db.prepare(`SELECT name FROM job_categories WHERE id = ?`).get(category_id) as { name: string } | undefined)
    : undefined;
  const matchingCandidates = db
    .prepare(
      `SELECT DISTINCT c.profile_id FROM candidates c
       LEFT JOIN resumes r ON r.candidate_id = c.id
       WHERE c.city = ? OR (r.interest_area IS NOT NULL AND r.interest_area = ?)`
    )
    .all(city, catRow?.name || '') as Array<{ profile_id: string }>;

  for (const mc of matchingCandidates.slice(0, 25)) {
    createNotification(
      mc.profile_id,
      'compatible_job',
      'Nova vaga compatível na sua região',
      `Nova oportunidade de "${title.trim()}" em ${city}.`,
      `/vagas/${jobId}`
    );
  }

  const created = db.prepare(`SELECT * FROM jobs WHERE id = ?`).get(jobId);
  res.status(201).json({ job: created });
});

app.put('/api/company/jobs/:id', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const company = db.prepare(`SELECT id FROM companies WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  const job = db.prepare(`SELECT id, company_id FROM jobs WHERE id = ?`).get(req.params.id) as
    | { id: string; company_id: string }
    | undefined;
  if (!job || !company || job.company_id !== company.id) {
    res.status(403).json({ error: 'Você não tem permissão para editar esta vaga.' });
    return;
  }

  const {
    title,
    category_id,
    description,
    responsibilities,
    requirements,
    salary_min,
    salary_max,
    salary_display,
    benefits,
    city,
    address,
    work_schedule,
    contract_type,
    education_level,
    experience_required,
    deadline,
    status,
  } = req.body;

  const cityCoords = city
    ? (db.prepare(`SELECT latitude, longitude FROM cities WHERE name = ?`).get(city) as
        | { latitude: number; longitude: number }
        | undefined)
    : undefined;

  db.prepare(
    `UPDATE jobs SET
      title = COALESCE(?, title),
      category_id = COALESCE(?, category_id),
      description = COALESCE(?, description),
      responsibilities = ?,
      requirements = ?,
      salary_min = ?,
      salary_max = ?,
      salary_display = ?,
      benefits = ?,
      city = COALESCE(?, city),
      address = ?,
      latitude = COALESCE(?, latitude),
      longitude = COALESCE(?, longitude),
      work_schedule = ?,
      contract_type = COALESCE(?, contract_type),
      education_level = COALESCE(?, education_level),
      experience_required = COALESCE(?, experience_required),
      deadline = ?,
      status = COALESCE(?, status),
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    title || null,
    category_id || null,
    description || null,
    responsibilities ?? null,
    requirements ?? null,
    salary_min ? Number(salary_min) : null,
    salary_max ? Number(salary_max) : null,
    salary_display ?? null,
    benefits ?? null,
    city || null,
    address ?? null,
    cityCoords?.latitude ?? null,
    cityCoords?.longitude ?? null,
    work_schedule ?? null,
    contract_type || null,
    education_level || null,
    experience_required || null,
    deadline ?? null,
    status && ['published', 'closed'].includes(status) ? status : null,
    job.id
  );

  res.json({ job: db.prepare(`SELECT * FROM jobs WHERE id = ?`).get(job.id) });
});

app.delete('/api/company/jobs/:id', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const company = db.prepare(`SELECT id FROM companies WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  const job = db.prepare(`SELECT id, company_id FROM jobs WHERE id = ?`).get(req.params.id) as
    | { id: string; company_id: string }
    | undefined;
  if (!job || !company || job.company_id !== company.id) {
    res.status(403).json({ error: 'Você não tem permissão para excluir esta vaga.' });
    return;
  }
  db.prepare(`DELETE FROM jobs WHERE id = ?`).run(job.id);
  res.json({ message: 'Vaga excluída com sucesso.' });
});

app.get('/api/company/applications', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const company = db.prepare(`SELECT id FROM companies WHERE profile_id = ?`).get(req.user!.id) as { id: string } | undefined;
  if (!company) {
    res.json({ applications: [] });
    return;
  }

  const rows = db
    .prepare(
      `SELECT a.*, j.title AS job_title, j.city AS job_city,
              c.id AS cand_id, c.full_name AS candidate_name, c.city AS candidate_city,
              c.phone AS candidate_phone, c.whatsapp AS candidate_whatsapp, c.email AS candidate_email,
              c.profile_id AS candidate_profile_id
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN candidates c ON c.id = a.candidate_id
       WHERE j.company_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(company.id) as Array<Record<string, unknown>>;

  const enriched = rows.map((row) => {
    let authorized_resume = null;
    if (row.resume_authorized === 1 && row.resume_id) {
      const full = getFullResumeByCandidateId(String(row.cand_id));
      if (full) {
        const vis = (full.visible_fields || {}) as Record<string, boolean>;
        authorized_resume = {
          ...full,
          phone: vis.phone === false ? null : full.phone,
          whatsapp: vis.whatsapp === false ? null : full.whatsapp,
          email: vis.email === false ? null : full.email,
          age: vis.age === false ? null : full.age,
          salary_expectation: vis.salary === false ? null : full.salary_expectation,
          pdf_available: Boolean(full.pdf_path) && vis.pdf !== false,
        };
      }
    }
    return {
      ...row,
      authorized_resume,
    };
  });

  res.json({ applications: enriched });
});

app.get('/api/company/public-profiles', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const company = db.prepare(`SELECT id, status FROM companies WHERE profile_id = ?`).get(req.user!.id) as
    | { id: string; status: string }
    | undefined;
  if (!company || company.status !== 'approved') {
    res.json({ profiles: [] });
    return;
  }

  const rows = db
    .prepare(`SELECT id, candidate_id FROM resumes WHERE is_public = 1 ORDER BY updated_at DESC LIMIT 50`)
    .all() as Array<{ id: string; candidate_id: string }>;

  const profiles = rows
    .map((r) => {
      const full = getFullResumeByCandidateId(r.candidate_id);
      if (!full) return null;
      const vis = (full.visible_fields || {}) as Record<string, boolean>;
      return {
        ...full,
        phone: vis.phone === false ? null : full.phone,
        whatsapp: vis.whatsapp === false ? null : full.whatsapp,
        email: vis.email === false ? null : full.email,
        age: vis.age === false ? null : full.age,
        salary_expectation: vis.salary === false ? null : full.salary_expectation,
        pdf_available: Boolean(full.pdf_path) && vis.pdf !== false,
      };
    })
    .filter(Boolean);

  res.json({ profiles });
});

app.put('/api/company/applications/:id/status', requireAuth, requireRole('company'), (req: AuthedRequest, res) => {
  const { status, company_notes } = req.body;
  const validStatuses = ['enviada', 'em_analise', 'entrevista', 'aprovada', 'recusada'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Status de candidatura inválido.' });
    return;
  }

  const company = db.prepare(`SELECT id, name FROM companies WHERE profile_id = ?`).get(req.user!.id) as
    | { id: string; name: string }
    | undefined;
  const appRow = db
    .prepare(
      `SELECT a.id, j.company_id, j.title AS job_title, c.profile_id AS candidate_profile_id
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN candidates c ON c.id = a.candidate_id
       WHERE a.id = ?`
    )
    .get(req.params.id) as { id: string; company_id: string; job_title: string; candidate_profile_id: string } | undefined;

  if (!appRow || !company || appRow.company_id !== company.id) {
    res.status(403).json({ error: 'Sem permissão para atualizar esta candidatura.' });
    return;
  }

  db.prepare(`UPDATE applications SET status = ?, company_notes = COALESCE(?, company_notes), updated_at = datetime('now') WHERE id = ?`).run(
    status,
    company_notes ?? null,
    appRow.id
  );

  const labels: Record<string, string> = {
    enviada: 'Enviada',
    em_analise: 'Em análise',
    entrevista: 'Selecionado para entrevista',
    aprovada: 'Aprovado no processo',
    recusada: 'Processo encerrado',
  };

  createNotification(
    appRow.candidate_profile_id,
    status === 'entrevista' || status === 'aprovada' ? 'company_interest' : 'status_update',
    `Atualização em "${appRow.job_title}"`,
    `${company.name} atualizou sua candidatura para: ${labels[status]}.`,
    '/minhas-candidaturas'
  );

  res.json({ message: 'Status atualizado e candidato notificado.' });
});

// ---------------------------------------------------------------------------
// 9. Notifications & Reports
// ---------------------------------------------------------------------------
app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const notifications = db
    .prepare(`SELECT * FROM notifications WHERE profile_id = ? ORDER BY created_at DESC LIMIT 50`)
    .all(req.user!.id);
  res.json({ notifications });
});

app.put('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE id = ? AND profile_id = ?`).run(req.params.id, req.user!.id);
  res.json({ ok: true });
});

app.put('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  db.prepare(`UPDATE notifications SET is_read = 1 WHERE profile_id = ?`).run(req.user!.id);
  res.json({ ok: true });
});

app.post('/api/reports', requireAuth, (req: AuthedRequest, res) => {
  const { target_type, target_id, reason, details } = req.body;
  if (!['job', 'company'].includes(target_type) || !target_id || !reason) {
    res.status(400).json({ error: 'Informe o motivo da denúncia.' });
    return;
  }
  db.prepare(
    `INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(crypto.randomUUID(), req.user!.id, target_type, target_id, reason, details || null);
  res.status(201).json({ message: 'Denúncia registrada para análise da moderação.' });
});

// ---------------------------------------------------------------------------
// 10. Admin Panel Routes (Backend-Verified Role)
// ---------------------------------------------------------------------------
app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
  db.prepare(`UPDATE jobs SET status = 'expired' WHERE status = 'published' AND deadline IS NOT NULL AND deadline < date('now')`).run();

  const stats = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM profiles WHERE role = 'candidate') AS total_candidates,
        (SELECT COUNT(*) FROM companies) AS total_companies,
        (SELECT COUNT(*) FROM companies WHERE status = 'pending') AS pending_companies,
        (SELECT COUNT(*) FROM jobs WHERE status = 'published') AS active_jobs,
        (SELECT COUNT(*) FROM jobs WHERE status = 'expired') AS expired_jobs,
        (SELECT COUNT(*) FROM jobs WHERE status = 'pending') AS pending_jobs,
        (SELECT COUNT(*) FROM applications) AS total_applications,
        (SELECT COUNT(*) FROM reports WHERE status = 'open') AS open_reports`
    )
    .get();

  const users = db
    .prepare(
      `SELECT id, email, role, full_name, phone, city, status, email_verified, created_at
       FROM profiles ORDER BY created_at DESC`
    )
    .all();

  const companies = db
    .prepare(
      `SELECT co.*, (SELECT COUNT(*) FROM jobs j WHERE j.company_id = co.id) AS jobs_count
       FROM companies co ORDER BY co.created_at DESC`
    )
    .all();

  const jobs = db
    .prepare(
      `SELECT j.*, co.name AS company_name, cat.name AS category_name,
              (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applications_count
       FROM jobs j
       JOIN companies co ON co.id = j.company_id
       LEFT JOIN job_categories cat ON cat.id = j.category_id
       ORDER BY j.created_at DESC`
    )
    .all();

  const reports = db
    .prepare(
      `SELECT r.*, p.email AS reporter_email, p.full_name AS reporter_name
       FROM reports r
       LEFT JOIN profiles p ON p.id = r.reporter_id
       ORDER BY r.created_at DESC`
    )
    .all();

  const cities = db.prepare(`SELECT * FROM cities ORDER BY name ASC`).all();
  const categories = db.prepare(`SELECT * FROM job_categories ORDER BY name ASC`).all();

  res.json({ stats, users, companies, jobs, reports, cities, categories });
});

app.put('/api/admin/users/:id/status', requireAuth, requireRole('admin'), (req: AuthedRequest, res) => {
  const { status, role } = req.body;
  if (req.params.id === req.user!.id) {
    res.status(400).json({ error: 'Não é possível alterar sua própria conta de administrador aqui.' });
    return;
  }
  if (status && ['active', 'suspended'].includes(status)) {
    db.prepare(`UPDATE profiles SET status = ? WHERE id = ?`).run(status, req.params.id);
  }
  if (role && ['candidate', 'company', 'admin'].includes(role)) {
    db.prepare(`UPDATE profiles SET role = ? WHERE id = ?`).run(role, req.params.id);
    if (role === 'admin') {
      db.prepare(`INSERT OR IGNORE INTO admin_users (id, profile_id) VALUES (?, ?)`).run(crypto.randomUUID(), req.params.id);
    } else {
      db.prepare(`DELETE FROM admin_users WHERE profile_id = ?`).run(req.params.id);
    }
  }
  res.json({ ok: true });
});

app.put('/api/admin/companies/:id/status', requireAuth, requireRole('admin'), (req, res) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'suspended'].includes(status)) {
    res.status(400).json({ error: 'Status inválido.' });
    return;
  }
  const comp = db.prepare(`SELECT profile_id, name FROM companies WHERE id = ?`).get(req.params.id) as
    | { profile_id: string; name: string }
    | undefined;
  if (!comp) {
    res.status(404).json({ error: 'Empresa não encontrada.' });
    return;
  }
  db.prepare(`UPDATE companies SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(status, req.params.id);
  createNotification(
    comp.profile_id,
    'admin_notice',
    'Status empresarial atualizado',
    `O cadastro de ${comp.name} foi marcado como: ${status === 'approved' ? 'Aprovado' : status === 'suspended' ? 'Suspenso' : 'Pendente'}.`,
    '/empresa'
  );
  res.json({ ok: true });
});

app.put('/api/admin/jobs/:id', requireAuth, requireRole('admin'), (req, res) => {
  const { status, is_featured, title, city } = req.body;
  db.prepare(
    `UPDATE jobs SET
      status = COALESCE(?, status),
      is_featured = COALESCE(?, is_featured),
      title = COALESCE(?, title),
      city = COALESCE(?, city),
      updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    status || null,
    is_featured !== undefined ? (is_featured ? 1 : 0) : null,
    title || null,
    city || null,
    req.params.id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/jobs/:id', requireAuth, requireRole('admin'), (req, res) => {
  db.prepare(`DELETE FROM jobs WHERE id = ?`).run(req.params.id);
  res.json({ ok: true });
});

app.put('/api/admin/reports/:id', requireAuth, requireRole('admin'), (req, res) => {
  const { status, admin_notes } = req.body;
  db.prepare(`UPDATE reports SET status = COALESCE(?, status), admin_notes = COALESCE(?, admin_notes) WHERE id = ?`).run(
    status || null,
    admin_notes ?? null,
    req.params.id
  );
  res.json({ ok: true });
});

app.post('/api/admin/cities', requireAuth, requireRole('admin'), (req, res) => {
  const { name, state = 'RS', latitude, longitude } = req.body;
  if (!name || latitude === undefined || longitude === undefined) {
    res.status(400).json({ error: 'Informe nome, latitude e longitude da cidade.' });
    return;
  }
  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO cities (id, name, state, latitude, longitude, is_active) VALUES (?, ?, ?, ?, ?, 1)`).run(
    id,
    name.trim(),
    state,
    Number(latitude),
    Number(longitude)
  );
  res.status(201).json({ id });
});

app.put('/api/admin/cities/:id', requireAuth, requireRole('admin'), (req, res) => {
  const { is_active } = req.body;
  db.prepare(`UPDATE cities SET is_active = ? WHERE id = ?`).run(is_active ? 1 : 0, req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/categories', requireAuth, requireRole('admin'), (req, res) => {
  const { name } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Informe o nome da categoria.' });
    return;
  }
  const slug = String(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO job_categories (id, name, slug, is_active) VALUES (?, ?, ?, 1)`).run(id, name.trim(), slug);
  res.status(201).json({ id });
});

app.put('/api/admin/categories/:id', requireAuth, requireRole('admin'), (req, res) => {
  const { is_active } = req.body;
  db.prepare(`UPDATE job_categories SET is_active = ? WHERE id = ?`).run(is_active ? 1 : 0, req.params.id);
  res.json({ ok: true });
});

app.post('/api/admin/notifications/broadcast', requireAuth, requireRole('admin'), (req, res) => {
  const { title, message, target_role } = req.body;
  if (!title || !message) {
    res.status(400).json({ error: 'Informe título e mensagem do aviso.' });
    return;
  }
  const rows = target_role && target_role !== 'all'
    ? (db.prepare(`SELECT id FROM profiles WHERE role = ? AND status = 'active'`).all(target_role) as Array<{ id: string }>)
    : (db.prepare(`SELECT id FROM profiles WHERE status = 'active'`).all() as Array<{ id: string }>);

  for (const r of rows) {
    createNotification(r.id, 'admin_notice', title, message, '/vagas');
  }
  res.json({ sent: rows.length });
});

// Error handler for Multer / JSON errors
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message = err instanceof Error ? err.message : 'Erro no servidor.';
  res.status(400).json({ error: message });
});

// ---------------------------------------------------------------------------
// Vite Dev Middleware or Production Static Server
// ---------------------------------------------------------------------------
async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Emprega Nova Hartz rodando em http://localhost:${PORT}`);
  });
}

startServer();
