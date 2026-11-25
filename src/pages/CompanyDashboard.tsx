import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bell,
  Briefcase,
  Building2,
  Check,
  Edit3,
  Eye,
  FileText,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { useMeta } from '../hooks/useMeta';
import { useAuth } from '../contexts/AuthContext';
import { ApplicationItem, Company, Job, NotificationItem, Resume } from '../types';
import { REGIONAL_CITIES } from '../utils/geo';
import {
  CONTRACT_TYPES,
  EDUCATION_LEVELS,
  EXPERIENCE_LEVELS,
  formatCurrencyBRL,
  formatDateBR,
  getApplicationStatusInfo,
} from '../utils/format';

export default function CompanyDashboard() {
  const { categories } = useMeta();
  const { refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'vagas';

  const [company, setCompany] = useState<Company | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [publicProfiles, setPublicProfiles] = useState<Resume[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Job Form State
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [requirements, setRequirements] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [salaryDisplay, setSalaryDisplay] = useState('');
  const [benefits, setBenefits] = useState('');
  const [jobCity, setJobCity] = useState('Nova Hartz');
  const [address, setAddress] = useState('');
  const [workSchedule, setWorkSchedule] = useState('');
  const [contractType, setContractType] = useState('CLT');
  const [educationLevel, setEducationLevel] = useState('Ensino Médio Completo');
  const [experienceRequired, setExperienceRequired] = useState('Sem experiência');
  const [deadline, setDeadline] = useState('');

  // Selected Applicant for Resume Modal
  const [selectedApplicant, setSelectedApplicant] = useState<ApplicationItem | null>(null);
  const [appStatusNote, setAppStatusNote] = useState('');

  // Company Profile Edit State
  const [compName, setCompName] = useState('');
  const [compCnpj, setCompCnpj] = useState('');
  const [compEmail, setCompEmail] = useState('');
  const [compPhone, setCompPhone] = useState('');
  const [compAddress, setCompAddress] = useState('');
  const [compCity, setCompCity] = useState('Nova Hartz');
  const [compSector, setCompSector] = useState('');
  const [compDesc, setCompDesc] = useState('');
  const [compLogo, setCompLogo] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [compRes, jobsRes, appRes, notifRes, profRes] = await Promise.all([
        api.getCompanyProfile(),
        api.getCompanyJobs(),
        api.getCompanyApplications(),
        api.getNotifications(),
        api.getCompanyPublicProfiles(),
      ]);
      const c = compRes.company;
      setCompany(c);
      if (c) {
        setCompName(c.name || '');
        setCompCnpj(c.cnpj || '');
        setCompEmail(c.email || '');
        setCompPhone(c.phone || '');
        setCompAddress(c.address || '');
        setCompCity(c.city || 'Nova Hartz');
        setCompSector(c.sector || '');
        setCompDesc(c.description || '');
        setCompLogo(c.logo_url || '');
        setJobCity(c.city || 'Nova Hartz');
        setAddress(c.address || '');
      }
      setJobs(jobsRes.jobs);
      setApplications(appRes.applications);
      setNotifications(notifRes.notifications);
      setPublicProfiles(profRes.profiles);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar painel da empresa.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function resetJobForm() {
    setEditingJobId(null);
    setTitle('');
    setCategoryId(categories[0]?.id || '');
    setDescription('');
    setResponsibilities('');
    setRequirements('');
    setSalaryMin('');
    setSalaryMax('');
    setSalaryDisplay('');
    setBenefits('');
    setJobCity(company?.city || 'Nova Hartz');
    setAddress(company?.address || '');
    setWorkSchedule('');
    setContractType('CLT');
    setEducationLevel('Ensino Médio Completo');
    setExperienceRequired('Sem experiência');
    setDeadline('');
  }

  function startEditJob(job: Job) {
    setEditingJobId(job.id);
    setTitle(job.title);
    setCategoryId(job.category_id || '');
    setDescription(job.description);
    setResponsibilities(job.responsibilities || '');
    setRequirements(job.requirements || '');
    setSalaryMin(job.salary_min ? String(job.salary_min) : '');
    setSalaryMax(job.salary_max ? String(job.salary_max) : '');
    setSalaryDisplay(job.salary_display || '');
    setBenefits(job.benefits || '');
    setJobCity(job.city);
    setAddress(job.address || '');
    setWorkSchedule(job.work_schedule || '');
    setContractType(job.contract_type);
    setEducationLevel(job.education_level);
    setExperienceRequired(job.experience_required);
    setDeadline(job.deadline || '');
    setSearchParams({ tab: 'nova-vaga' });
  }

  async function handleSaveJob(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const payload = {
        title,
        category_id: categoryId || null,
        description,
        responsibilities,
        requirements,
        salary_min: salaryMin ? Number(salaryMin) : null,
        salary_max: salaryMax ? Number(salaryMax) : null,
        salary_display: salaryDisplay || null,
        benefits,
        city: jobCity,
        address,
        work_schedule: workSchedule,
        contract_type: contractType,
        education_level: educationLevel,
        experience_required: experienceRequired,
        deadline: deadline || null,
      };
      if (editingJobId) {
        await api.updateCompanyJob(editingJobId, payload);
        setMessage('Vaga atualizada com sucesso!');
      } else {
        await api.createCompanyJob(payload);
        setMessage('Vaga publicada no Emprega Nova Hartz!');
      }
      resetJobForm();
      await loadAll();
      setSearchParams({ tab: 'vagas' });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar vaga.');
    }
  }

  async function handleToggleJobStatus(job: Job) {
    const next = job.status === 'published' ? 'closed' : 'published';
    await api.updateCompanyJob(job.id, { status: next });
    await loadAll();
  }

  async function handleDeleteJob(jobId: string) {
    await api.deleteCompanyJob(jobId);
    setMessage('Vaga removida.');
    await loadAll();
  }

  async function handleChangeApplicationStatus(appId: string, status: string) {
    await api.updateApplicationStatus(appId, status, appStatusNote || undefined);
    setAppStatusNote('');
    setMessage('Situação atualizada e candidato notificado.');
    await loadAll();
    if (selectedApplicant && selectedApplicant.id === appId) {
      setSelectedApplicant({ ...selectedApplicant, status: status as ApplicationItem['status'] });
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await api.uploadImage(file);
      setCompLogo(url);
      setMessage('Logotipo carregado. Salve o perfil para confirmar.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar logotipo.');
    }
  }

  async function handleSaveCompanyProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.updateCompanyProfile({
        name: compName,
        cnpj: compCnpj,
        email: compEmail,
        phone: compPhone,
        address: compAddress,
        city: compCity,
        sector: compSector,
        description: compDesc,
        logo_url: compLogo || null,
      });
      setMessage('Perfil da empresa atualizado!');
      await loadAll();
      await refreshUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar empresa.');
    }
  }

  const totalViews = jobs.reduce((acc, j) => acc + (j.views_count || 0), 0);
  const unreadNotifs = notifications.filter((n) => n.is_read === 0).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Painel da empresa</h1>
          <p className="text-sm text-slate-600 mt-1">
            {company?.name || 'Empresa'} · Gerencie oportunidades, candidaturas e currículos autorizados.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetJobForm();
            setSearchParams({ tab: 'nova-vaga' });
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Publicar nova vaga
        </button>
      </div>

      {company?.status === 'pending' && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 text-sm p-4 rounded-xl">
          Seu cadastro empresarial está em análise pela moderação. Assim que aprovado, você poderá publicar vagas.
        </div>
      )}
      {company?.status === 'suspended' && (
        <div className="bg-rose-50 border border-rose-200 text-rose-900 text-sm p-4 rounded-xl">
          Esta conta empresarial encontra-se suspensa. Entre em contato com a administração.
        </div>
      )}

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm p-3.5 rounded-xl">{error}</div>}
      {message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm p-3.5 rounded-xl">{message}</div>}

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Vagas publicadas</p>
          <p className="text-2xl font-bold text-blue-900 mt-1 tabular-nums">{jobs.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Visualizações totais</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{totalViews}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Candidaturas recebidas</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{applications.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Situação do cadastro</p>
          <p className="text-sm font-bold text-slate-900 mt-2">
            {company?.status === 'approved' ? 'Aprovada' : company?.status === 'pending' ? 'Em análise' : 'Suspensa'}
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'vagas', label: `Minhas vagas (${jobs.length})`, icon: Briefcase },
          { id: 'nova-vaga', label: editingJobId ? 'Editar vaga' : 'Publicar vaga', icon: Plus },
          { id: 'candidatos', label: `Candidatos (${applications.length})`, icon: Users },
          { id: 'talentos', label: `Perfis autorizados (${publicProfiles.length})`, icon: FileText },
          { id: 'perfil', label: 'Perfil da empresa', icon: Building2 },
          { id: 'notificacoes', label: `Notificações (${unreadNotifs})`, icon: Bell },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSearchParams({ tab: t.id })}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              activeTab === t.id
                ? 'bg-blue-800 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-10 text-sm text-slate-500">Carregando dados da empresa...</div>
      ) : activeTab === 'vagas' ? (
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-slate-600">Sua empresa ainda não publicou vagas.</p>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: 'nova-vaga' })}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg"
              >
                Criar primeira vaga
              </button>
            </div>
          ) : (
            jobs.map((job) => (
              <div key={job.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Link to={`/vagas/${job.id}`} className="text-base font-bold text-slate-900 hover:text-blue-800">
                      {job.title}
                    </Link>
                    <span className="text-xs font-semibold text-slate-600">
                      · {job.status === 'published' ? 'Aberta' : job.status === 'closed' ? 'Encerrada' : job.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {job.city} · {job.contract_type} · {job.views_count} visualizações · {job.applications_count || 0} candidatura(s) · Publicada em {formatDateBR(job.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditJob(job)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleJobStatus(job)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    {job.status === 'published' ? 'Encerrar' : 'Reabrir'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteJob(job.id)}
                    className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg"
                    title="Excluir vaga"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeTab === 'nova-vaga' ? (
        <form onSubmit={handleSaveJob} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-xl font-bold text-slate-900">
            {editingJobId ? 'Editar oportunidade' : 'Publicar nova oportunidade'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cargo / Título da vaga *</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Operador de Produção, Vendedor(a)" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria profissional</label>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                <option value="">Selecione</option>
                {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade *</label>
              <select value={jobCity} onChange={(e) => setJobCity(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                {REGIONAL_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Endereço do local de trabalho</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Horário de trabalho</label>
              <input type="text" value={workSchedule} onChange={(e) => setWorkSchedule(e.target.value)} placeholder="Ex.: Segunda a Sexta, 07h30 às 17h18" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de contratação</label>
              <select value={contractType} onChange={(e) => setContractType(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                {CONTRACT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Escolaridade exigida</label>
              <select value={educationLevel} onChange={(e) => setEducationLevel(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                {EDUCATION_LEVELS.map((ed) => <option key={ed} value={ed}>{ed}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Experiência exigida</label>
              <select value={experienceRequired} onChange={(e) => setExperienceRequired(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                {EXPERIENCE_LEVELS.map((ex) => <option key={ex} value={ex}>{ex}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Prazo de inscrição (opcional)</label>
              <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Salário mínimo (R$)</label>
              <input type="number" min={0} value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Salário máximo (R$)</label>
              <input type="number" min={0} value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm tabular-nums" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Texto de remuneração (opcional — ex: R$ 2.200,00 + comissões)</label>
              <input type="text" value={salaryDisplay} onChange={(e) => setSalaryDisplay(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição completa *</label>
            <textarea rows={4} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Responsabilidades</label>
              <textarea rows={3} value={responsibilities} onChange={(e) => setResponsibilities(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Requisitos</label>
              <textarea rows={3} value={requirements} onChange={(e) => setRequirements(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Benefícios oferecidos</label>
            <input type="text" value={benefits} onChange={(e) => setBenefits(e.target.value)} placeholder="Ex.: Vale-transporte, Refeitório no local, Plano de saúde" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setSearchParams({ tab: 'vagas' })} className="px-4 py-2 text-sm text-slate-600">
              Cancelar
            </button>
            <button type="submit" className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg">
              {editingJobId ? 'Salvar alterações' : 'Publicar vaga'}
            </button>
          </div>
        </form>
      ) : activeTab === 'candidatos' ? (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              Nenhuma candidatura recebida até o momento.
            </div>
          ) : (
            applications.map((app) => {
              const st = getApplicationStatusInfo(app.status);
              return (
                <div key={app.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-base font-bold text-slate-900">{app.candidate_name}</p>
                    <p className="text-xs text-slate-600">
                      Vaga: <strong>{app.job_title}</strong> · {app.candidate_city} · Recebida em {formatDateBR(app.created_at)}
                    </p>
                    {app.cover_letter && <p className="text-xs text-slate-700 italic mt-1">"{app.cover_letter}"</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-1 text-xs font-semibold border rounded-lg ${st.className}`}>{st.label}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedApplicant(app)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Analisar candidato
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : activeTab === 'talentos' ? (
        <div className="space-y-4">
          {publicProfiles.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              Nenhum candidato disponibilizou o perfil público no momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {publicProfiles.map((prof) => (
                <article key={prof.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {prof.photo_url ? (
                        <img src={prof.photo_url} alt={prof.full_name} referrerPolicy="no-referrer" className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-900 font-bold flex items-center justify-center shrink-0">
                          {prof.full_name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 truncate">{prof.full_name}</h3>
                        <p className="text-xs text-slate-600 truncate">
                          {prof.city}{prof.state ? ` - ${prof.state}` : ''} · {prof.interest_area || 'Área geral'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {prof.summary && <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed">{prof.summary}</p>}

                  <div className="text-xs text-slate-600 space-y-1">
                    {prof.education_summary && <p><strong>Escolaridade:</strong> {prof.education_summary}</p>}
                    {prof.skills?.length > 0 && (
                      <p><strong>Habilidades:</strong> {prof.skills.map((s) => s.name).join(' · ')}</p>
                    )}
                    {(prof.whatsapp || prof.phone || prof.email) && (
                      <p>
                        <strong>Contato:</strong>{' '}
                        {[prof.whatsapp || prof.phone, prof.email].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>

                  {prof.pdf_available && (
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-slate-500 truncate max-w-52">
                        {prof.pdf_filename || 'Currículo anexado'}
                      </span>
                      <div className="flex items-center gap-2">
                        <a
                          href={api.getProtectedResumePdfUrl(prof.id, false)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Visualizar
                        </a>
                        <a
                          href={api.getProtectedResumePdfUrl(prof.id, true)}
                          download={prof.pdf_filename || 'curriculo'}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Baixar
                        </a>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'perfil' ? (
        <form onSubmit={handleSaveCompanyProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="text-xl font-bold text-slate-900">Perfil institucional da empresa</h2>
          <div className="flex items-center gap-4">
            {compLogo ? (
              <img src={compLogo} alt={compName} referrerPolicy="no-referrer" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs">Logo</div>
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Alterar logotipo
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da empresa</label>
              <input type="text" required value={compName} onChange={(e) => setCompName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">CNPJ</label>
              <input type="text" value={compCnpj} onChange={(e) => setCompCnpj(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail de contato</label>
              <input type="email" required value={compEmail} onChange={(e) => setCompEmail(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone</label>
              <input type="tel" value={compPhone} onChange={(e) => setCompPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade</label>
              <select value={compCity} onChange={(e) => setCompCity(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                {REGIONAL_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Setor</label>
              <input type="text" value={compSector} onChange={(e) => setCompSector(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Endereço completo</label>
              <input type="text" value={compAddress} onChange={(e) => setCompAddress(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição institucional</label>
              <textarea rows={4} value={compDesc} onChange={(e) => setCompDesc(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
          </div>

          <button type="submit" className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg">
            Salvar perfil da empresa
          </button>
        </form>
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                await api.markAllNotificationsRead();
                await loadAll();
                await refreshUser();
              }}
              className="text-xs font-semibold text-blue-800 hover:underline inline-flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              Marcar todas como lidas
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              Nenhuma notificação.
            </div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className={`border rounded-xl p-4 ${n.is_read ? 'bg-white border-slate-200' : 'bg-blue-50/50 border-blue-200'}`}>
                <p className="text-sm font-bold text-slate-900">{n.title}</p>
                <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal: Applicant Details & Authorized Resume */}
      {selectedApplicant && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 space-y-5 shadow-xl my-8">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedApplicant.candidate_name}</h2>
                <p className="text-xs text-slate-600 mt-1">
                  Candidatura para: <strong>{selectedApplicant.job_title}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                className="text-sm font-semibold text-slate-500 hover:text-slate-900"
              >
                Fechar ×
              </button>
            </div>

            {/* Direct Contact Actions */}
            <div className="flex flex-wrap gap-2">
              {selectedApplicant.authorized_resume?.whatsapp && (
                <a
                  href={`https://wa.me/55${selectedApplicant.authorized_resume.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              )}
              {(selectedApplicant.authorized_resume?.email || selectedApplicant.candidate_email) && (
                <a
                  href={`mailto:${selectedApplicant.authorized_resume?.email || selectedApplicant.candidate_email}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg"
                >
                  <Mail className="w-3.5 h-3.5" />
                  Enviar e-mail
                </a>
              )}
              {selectedApplicant.authorized_resume?.phone && (
                <a
                  href={`tel:${selectedApplicant.authorized_resume.phone}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {selectedApplicant.authorized_resume.phone}
                </a>
              )}
            </div>

            {selectedApplicant.resume_authorized && selectedApplicant.authorized_resume ? (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">Currículo autorizado</p>
                  {selectedApplicant.authorized_resume.pdf_available && (
                    <div className="flex items-center gap-2">
                      <a
                        href={api.getProtectedResumePdfUrl(selectedApplicant.authorized_resume.id, false)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-900 bg-white border border-blue-200 rounded-lg"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Visualizar currículo
                      </a>
                      <a
                        href={api.getProtectedResumePdfUrl(selectedApplicant.authorized_resume.id, true)}
                        download={selectedApplicant.authorized_resume.pdf_filename || 'curriculo'}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-white border border-emerald-200 rounded-lg"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Baixar ({selectedApplicant.authorized_resume.pdf_filename || 'arquivo'})
                      </a>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                  <p><strong>Cidade:</strong> {selectedApplicant.authorized_resume.city}</p>
                  <p><strong>Escolaridade:</strong> {selectedApplicant.authorized_resume.education_summary || '—'}</p>
                  <p><strong>Área:</strong> {selectedApplicant.authorized_resume.interest_area || '—'}</p>
                  <p>
                    <strong>Pretensão:</strong>{' '}
                    {selectedApplicant.authorized_resume.salary_expectation
                      ? formatCurrencyBRL(selectedApplicant.authorized_resume.salary_expectation)
                      : 'Privado / A combinar'}
                  </p>
                </div>

                {selectedApplicant.authorized_resume.summary && (
                  <p className="text-xs text-slate-700">{selectedApplicant.authorized_resume.summary}</p>
                )}

                {selectedApplicant.authorized_resume.experiences?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-slate-900">Experiências:</p>
                    {selectedApplicant.authorized_resume.experiences.map((ex, i) => (
                      <p key={i} className="text-xs text-slate-700">
                        · <strong>{ex.role_title}</strong> em {ex.company_name} ({ex.start_date} - {ex.is_current ? 'Atual' : ex.end_date})
                      </p>
                    ))}
                  </div>
                )}

                {selectedApplicant.authorized_resume.skills?.length > 0 && (
                  <p className="text-xs text-slate-700">
                    <strong>Habilidades:</strong>{' '}
                    {selectedApplicant.authorized_resume.skills.map((s) => `${s.name} (${s.level})`).join(' · ')}
                  </p>
                )}
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs p-4 rounded-xl">
                O candidato não possui currículo completo cadastrado ou não autorizou visualização detalhada.
              </div>
            )}

            {/* Status Update */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Observação para o candidato (opcional)
              </label>
              <input
                type="text"
                value={appStatusNote}
                onChange={(e) => setAppStatusNote(e.target.value)}
                placeholder="Ex.: Entrevista agendada para quinta às 14h"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['em_analise', 'Em análise'],
                    ['entrevista', 'Convidar para entrevista'],
                    ['aprovada', 'Aprovar'],
                    ['recusada', 'Encerrar processo'],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleChangeApplicationStatus(selectedApplicant.id, st)}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg border ${
                      selectedApplicant.status === st
                        ? 'bg-blue-800 text-white border-blue-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
