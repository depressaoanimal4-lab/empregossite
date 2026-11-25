import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Briefcase,
  Camera,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  FileUp,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useMeta } from '../hooks/useMeta';
import { REGIONAL_CITIES } from '../utils/geo';
import { EDUCATION_LEVELS } from '../utils/format';
import {
  ResumeCourse,
  ResumeEducation,
  ResumeExperience,
  ResumeSkill,
  VisibleFields,
} from '../types';

const BRAZIL_STATES = [
  'RS', 'SC', 'PR', 'SP', 'RJ', 'MG', 'ES', 'BA', 'PE', 'CE',
  'DF', 'GO', 'MT', 'MS', 'AM', 'PA', 'MA', 'PB', 'RN', 'AL',
  'SE', 'PI', 'RO', 'AC', 'AP', 'RR', 'TO',
];

export default function MyProfile() {
  const { user, company, refreshUser } = useAuth();
  const { categories } = useMeta();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('aba') === 'curriculo' ? 'curriculo' : 'perfil';
  const [activeTab, setActiveTab] = useState<'perfil' | 'curriculo'>(initialTab);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isEditing, setIsEditing] = useState(true);
  const [showPdfPreview, setShowPdfPreview] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Profile / Resume fields
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [age, setAge] = useState('');
  const [city, setCity] = useState(user?.city || 'Nova Hartz');
  const [stateUf, setStateUf] = useState('RS');
  const [phone, setPhone] = useState(user?.phone || '');
  const [whatsapp, setWhatsapp] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [educationSummary, setEducationSummary] = useState('Ensino Médio Completo');
  const [interestArea, setInterestArea] = useState('');
  const [summary, setSummary] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [visibleFields, setVisibleFields] = useState<VisibleFields>({
    phone: true,
    whatsapp: true,
    email: true,
    age: false,
    salary: true,
    pdf: true,
  });

  const [pdfFilename, setPdfFilename] = useState<string | null>(null);

  const [educationList, setEducationList] = useState<ResumeEducation[]>([]);
  const [courses, setCourses] = useState<ResumeCourse[]>([]);
  const [experiences, setExperiences] = useState<ResumeExperience[]>([]);
  const [skills, setSkills] = useState<ResumeSkill[]>([]);

  useEffect(() => {
    const aba = searchParams.get('aba');
    if (aba === 'curriculo') setActiveTab('curriculo');
    else if (aba === 'perfil') setActiveTab('perfil');
  }, [searchParams]);

  useEffect(() => {
    if (!user || user.role !== 'candidate') {
      setLoading(false);
      return;
    }

    async function loadProfile() {
      setLoading(true);
      try {
        const res = await api.getMyResume();
        if (res.resume) {
          const r = res.resume;
          setResumeId(r.id);
          setPhotoUrl(r.photo_url || user?.avatar_url || '');
          setFullName(r.full_name || user?.full_name || '');
          setAge(r.age ? String(r.age) : '');
          setCity(r.city || user?.city || 'Nova Hartz');
          setStateUf(r.state || 'RS');
          setPhone(r.phone || '');
          setWhatsapp(r.whatsapp || r.phone || '');
          setEmail(r.email || user?.email || '');
          setEducationSummary(r.education_summary || 'Ensino Médio Completo');
          setInterestArea(r.interest_area || '');
          setSummary(r.summary || '');
          setIsPublic(r.is_public === 1);
          if (r.visible_fields) setVisibleFields(r.visible_fields);
          setPdfFilename(r.pdf_filename || null);
          setEducationList(r.education || []);
          setCourses(r.courses || []);
          setExperiences(
            (r.experiences || []).map((ex) => ({
              ...ex,
              end_date: ex.end_date || '',
              description: ex.description || '',
              is_current: Boolean(ex.is_current),
            }))
          );
          setSkills(r.skills || []);
          setIsEditing(false);
        } else if (res.candidate) {
          const c = res.candidate as Record<string, string | null>;
          setPhotoUrl(user?.avatar_url || '');
          setFullName(c.full_name || user?.full_name || '');
          setCity(c.city || user?.city || 'Nova Hartz');
          setPhone(c.phone || '');
          setWhatsapp(c.whatsapp || c.phone || '');
          setEmail(c.email || user?.email || '');
          setIsEditing(true);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar dados do perfil.');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [user]);

  function switchTab(next: 'perfil' | 'curriculo') {
    setActiveTab(next);
    setSearchParams({ aba: next });
    setMessage('');
    setError('');
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const url = await api.uploadImage(file);
      setPhotoUrl(url);
      setMessage('Foto de perfil carregada. Clique em "Salvar perfil" para confirmar.');
      setIsEditing(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar foto de perfil.');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await api.saveMyResume({
        full_name: fullName,
        age: age ? Number(age) : null,
        city,
        state: stateUf,
        phone,
        whatsapp: whatsapp || phone,
        email,
        education_summary: educationSummary,
        interest_area: interestArea,
        photo_url: photoUrl || null,
        summary,
        is_public: isPublic,
        visible_fields: visibleFields,
        experiences,
        education: educationList,
        courses,
        skills,
      });
      setResumeId(res.resume.id);
      setIsEditing(false);
      setMessage('Perfil profissional salvo na sua conta com sucesso!');
      await refreshUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar perfil.');
    } finally {
      setSaving(false);
    }
  }

  async function handleResumeFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setError('');
    setMessage('');
    try {
      const res = await api.uploadResumePdf(file);
      if (res.resume_id) setResumeId(res.resume_id);
      setPdfFilename(res.pdf_filename);
      setMessage(`Currículo "${res.pdf_filename}" salvo no seu perfil!`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar arquivo. Utilize PDF ou DOCX de até 5 MB.');
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleDeleteResumeFile() {
    setError('');
    setMessage('');
    try {
      await api.deleteResumeFile();
      setPdfFilename(null);
      setShowPdfPreview(false);
      setMessage('Arquivo de currículo excluído do seu perfil.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir arquivo.');
    }
  }

  async function handleToggleVisibility(nextPublic: boolean) {
    setIsPublic(nextPublic);
    setError('');
    try {
      const res = await api.saveMyResume({
        full_name: fullName || user?.full_name || 'Candidato',
        age: age ? Number(age) : null,
        city: city || 'Nova Hartz',
        state: stateUf,
        phone,
        whatsapp: whatsapp || phone,
        email: email || user?.email || '',
        education_summary: educationSummary,
        interest_area: interestArea,
        photo_url: photoUrl || null,
        summary,
        is_public: nextPublic,
        visible_fields: { ...visibleFields, pdf: true },
        experiences,
        education: educationList,
        courses,
        skills,
      });
      setResumeId(res.resume.id);
      setMessage(
        nextPublic
          ? 'Seu perfil e currículo agora estão visíveis para empresas e recrutadores autorizados.'
          : 'Seu perfil ficou privado: visível apenas para empresas nas quais você se candidatar.'
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar permissão de visibilidade.');
    }
  }

  if (!user) return null;

  // Non-candidate view (Company or Admin)
  if (user.role !== 'candidate') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <h1 className="text-3xl font-bold text-slate-900">Meu Perfil</h1>
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            {user.avatar_url ? (
              <img src={user.avatar_url} alt={user.full_name} referrerPolicy="no-referrer" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-blue-50 text-blue-900 font-bold text-xl flex items-center justify-center border border-blue-100">
                {user.full_name.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-xl font-bold text-slate-900">{user.full_name}</h2>
              <p className="text-sm text-slate-600">{user.email} · {user.city || 'Nova Hartz'}</p>
              <p className="text-xs text-emerald-700 font-medium mt-1">
                {user.role === 'company' ? 'Conta Empresarial' : 'Administrador'}
              </p>
            </div>
          </div>

          {company && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-sm">
              <div>
                <p className="text-xs text-slate-500">Empresa</p>
                <p className="font-medium text-slate-900">{company.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">CNPJ</p>
                <p className="font-medium text-slate-900">{company.cnpj || 'Não informado'}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/minha-conta" className="px-4 py-2 text-xs font-semibold text-white bg-blue-800 rounded-lg">
              Editar dados da conta
            </Link>
            <Link to={user.role === 'company' ? '/empresa' : '/admin'} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg">
              {user.role === 'company' ? 'Ir para Painel da Empresa' : 'Ir para Administração'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isDocx = Boolean(pdfFilename?.toLowerCase().endsWith('.docx'));
  const fileFormatLabel = pdfFilename ? (isDocx ? 'DOCX' : 'PDF') : '';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-7">
      {/* Profile Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={fullName || user.full_name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-slate-200"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-blue-50 border border-blue-100 text-blue-900 font-bold text-2xl flex items-center justify-center">
                {(fullName || user.full_name).charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Meu Perfil</h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {fullName || user.full_name} · {city}, {stateUf}
            </p>
            <p className="text-xs font-medium mt-1 text-emerald-700">
              {isPublic
                ? 'Visível para empresas e recrutadores autorizados'
                : 'Privado — visível apenas nas vagas em que você se candidatar'}
            </p>
          </div>
        </div>

        {/* Two Main Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
          <button
            type="button"
            onClick={() => switchTab('perfil')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'perfil'
                ? 'bg-white text-blue-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-4 h-4 text-blue-800" />
            Criar meu perfil
          </button>
          <button
            type="button"
            onClick={() => switchTab('curriculo')}
            className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'curriculo'
                ? 'bg-white text-emerald-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4 text-emerald-700" />
            Adicionar meu currículo
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3 rounded-xl">
          {error}
        </div>
      )}
      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Carregando seu perfil profissional...
        </div>
      ) : activeTab === 'perfil' ? (
        /* TAB 1: CRIAR MEU PERFIL */
        !isEditing && resumeId ? (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
                <div className="flex items-center gap-4">
                  {photoUrl ? (
                    <img src={photoUrl} alt={fullName} referrerPolicy="no-referrer" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-blue-50 text-blue-900 font-bold text-xl flex items-center justify-center">
                      {fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      {fullName} {age ? `(${age} anos)` : ''}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-700" />
                        {city} - {stateUf}
                      </span>
                      {phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-blue-700" />
                          {phone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-blue-700" />
                        {email}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Editar informações
                </button>
              </div>

              {summary && (
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">Sobre mim e objetivos profissionais</h3>
                  <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{summary}</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Escolaridade principal</p>
                  <p className="font-medium text-slate-900">{educationSummary || 'Não informada'}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Área de interesse</p>
                  <p className="font-medium text-slate-900">{interestArea || 'Geral'}</p>
                </div>
              </div>

              {experiences.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-blue-800" />
                    Experiências profissionais
                  </h3>
                  <div className="space-y-3">
                    {experiences.map((ex, i) => (
                      <div key={i} className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                        <p className="font-semibold text-slate-900 text-sm">
                          {ex.role_title} — {ex.company_name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ex.start_date} até {ex.is_current ? 'Atual' : ex.end_date || '—'}
                        </p>
                        {ex.description && <p className="text-xs text-slate-700 mt-1.5">{ex.description}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(educationList.length > 0 || courses.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
                  {educationList.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-blue-800" />
                        Formação escolar
                      </h3>
                      {educationList.map((ed, i) => (
                        <div key={i} className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                          <p className="font-semibold text-slate-900">{ed.level}</p>
                          <p>{ed.institution}{ed.course_name ? ` · ${ed.course_name}` : ''}{ed.completion_year ? ` (${ed.completion_year})` : ''}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {courses.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-emerald-700" />
                        Cursos realizados
                      </h3>
                      {courses.map((c, i) => (
                        <div key={i} className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3">
                          <p className="font-semibold text-slate-900">{c.title}</p>
                          <p>{c.institution}{c.hours ? ` · ${c.hours}h` : ''}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {skills.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-700" />
                    Habilidades e competências
                  </h3>
                  <p className="text-sm text-slate-700">
                    {skills.map((s) => `${s.name} (${s.level})`).join(' · ')}
                  </p>
                </div>
              )}

              {pdfFilename && (
                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-600">
                    Currículo anexado: <strong className="text-slate-900">{pdfFilename}</strong> ({fileFormatLabel})
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('curriculo')}
                    className="text-xs font-semibold text-blue-800 hover:underline"
                  >
                    Gerenciar arquivo do currículo
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            {/* Foto & Dados Básicos */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-800" />
                  Dados pessoais e contato
                </h2>
                {resumeId && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    Cancelar edição
                  </button>
                )}
              </div>

              {/* Foto de perfil */}
              <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-100">
                {photoUrl ? (
                  <img src={photoUrl} alt="Foto de perfil" referrerPolicy="no-referrer" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                    <Camera className="w-6 h-6" />
                  </div>
                )}
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {uploadingPhoto ? 'Enviando foto...' : photoUrl ? 'Trocar foto de perfil' : 'Adicionar foto de perfil'}
                  </button>
                  <p className="text-[11px] text-slate-500">JPG, PNG ou WEBP (máximo 2 MB)</p>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nome completo *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Seu nome completo"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Idade (opcional)</label>
                  <input
                    type="number"
                    min={14}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Ex.: 27"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm tabular-nums outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade *</label>
                  <input
                    list="regional-cities-list"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex.: Nova Hartz"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                  />
                  <datalist id="regional-cities-list">
                    {REGIONAL_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Estado (UF) *</label>
                  <select
                    value={stateUf}
                    onChange={(e) => setStateUf(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm bg-white outline-none focus:border-blue-600"
                  >
                    {BRAZIL_STATES.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Área de interesse</label>
                  <select
                    value={interestArea}
                    onChange={(e) => setInterestArea(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm bg-white outline-none focus:border-blue-600"
                  >
                    <option value="">Selecione uma área</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone / WhatsApp</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (!whatsapp) setWhatsapp(e.target.value);
                    }}
                    placeholder="(51) 99999-9999"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail de contato *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sobre mim e objetivos profissionais
                </label>
                <textarea
                  rows={4}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Escreva uma breve apresentação sobre você, suas qualidades e o tipo de oportunidade que procura..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                />
              </div>
            </section>

            {/* Escolaridade e Cursos */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-blue-800" />
                    Escolaridade
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setEducationList([
                        ...educationList,
                        { level: 'Ensino Médio Completo', institution: '', course_name: '', status: 'Concluído', completion_year: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar formação
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nível principal</label>
                  <select
                    value={educationSummary}
                    onChange={(e) => setEducationSummary(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    {EDUCATION_LEVELS.map((ed) => (
                      <option key={ed} value={ed}>
                        {ed}
                      </option>
                    ))}
                  </select>
                </div>

                {educationList.map((ed, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <select
                      value={ed.level}
                      onChange={(e) => {
                        const copy = [...educationList];
                        copy[idx].level = e.target.value;
                        setEducationList(copy);
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white"
                    >
                      {EDUCATION_LEVELS.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                    <input
                      placeholder="Escola, faculdade ou instituição"
                      value={ed.institution}
                      onChange={(e) => {
                        const copy = [...educationList];
                        copy[idx].institution = e.target.value;
                        setEducationList(copy);
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white"
                    />
                    <div className="flex gap-2">
                      <input
                        placeholder="Curso / Área"
                        value={ed.course_name}
                        onChange={(e) => {
                          const copy = [...educationList];
                          copy[idx].course_name = e.target.value;
                          setEducationList(copy);
                        }}
                        className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white"
                      />
                      <input
                        placeholder="Ano"
                        value={ed.completion_year}
                        onChange={(e) => {
                          const copy = [...educationList];
                          copy[idx].completion_year = e.target.value;
                          setEducationList(copy);
                        }}
                        className="w-20 px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setEducationList(educationList.filter((_, i) => i !== idx))}
                      className="text-[11px] font-medium text-rose-700"
                    >
                      Remover formação
                    </button>
                  </div>
                ))}
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-700" />
                    Cursos realizados
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setCourses([...courses, { title: '', institution: '', hours: '', completion_year: '' }])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-800 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar curso
                  </button>
                </div>

                {courses.length === 0 && (
                  <p className="text-xs text-slate-500">
                    Adicione cursos profissionalizantes, treinamentos, NR ou capacitações.
                  </p>
                )}

                {courses.map((c, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                    <input
                      placeholder="Nome do curso"
                      value={c.title}
                      onChange={(e) => {
                        const copy = [...courses];
                        copy[idx].title = e.target.value;
                        setCourses(copy);
                      }}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white"
                    />
                    <div className="flex gap-2">
                      <input
                        placeholder="Instituição (ex: SENAI)"
                        value={c.institution}
                        onChange={(e) => {
                          const copy = [...courses];
                          copy[idx].institution = e.target.value;
                          setCourses(copy);
                        }}
                        className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white"
                      />
                      <input
                        placeholder="Horas"
                        type="number"
                        value={c.hours}
                        onChange={(e) => {
                          const copy = [...courses];
                          copy[idx].hours = e.target.value;
                          setCourses(copy);
                        }}
                        className="w-20 px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setCourses(courses.filter((_, i) => i !== idx))}
                      className="text-[11px] font-medium text-rose-700"
                    >
                      Remover curso
                    </button>
                  </div>
                ))}
              </section>
            </div>

            {/* Experiências Profissionais */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-blue-800" />
                  Experiências profissionais
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setExperiences([
                      ...experiences,
                      { role_title: '', company_name: '', start_date: '', end_date: '', is_current: false, description: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar experiência
                </button>
              </div>

              {experiences.length === 0 && (
                <p className="text-xs text-slate-500">
                  Caso seja seu primeiro emprego, você pode deixar esta seção em branco e destacar seus cursos e habilidades.
                </p>
              )}

              {experiences.map((ex, idx) => (
                <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      placeholder="Cargo ocupado"
                      value={ex.role_title}
                      onChange={(e) => {
                        const copy = [...experiences];
                        copy[idx].role_title = e.target.value;
                        setExperiences(copy);
                      }}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                    />
                    <input
                      placeholder="Empresa"
                      value={ex.company_name}
                      onChange={(e) => {
                        const copy = [...experiences];
                        copy[idx].company_name = e.target.value;
                        setExperiences(copy);
                      }}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                    />
                    <input
                      placeholder="Início (ex: 2022-03)"
                      value={ex.start_date}
                      onChange={(e) => {
                        const copy = [...experiences];
                        copy[idx].start_date = e.target.value;
                        setExperiences(copy);
                      }}
                      className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                    />
                    <div className="flex items-center gap-3">
                      <input
                        placeholder="Saída (ex: 2025-11)"
                        disabled={ex.is_current}
                        value={ex.end_date}
                        onChange={(e) => {
                          const copy = [...experiences];
                          copy[idx].end_date = e.target.value;
                          setExperiences(copy);
                        }}
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white disabled:opacity-50"
                      />
                      <label className="text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ex.is_current}
                          onChange={(e) => {
                            const copy = [...experiences];
                            copy[idx].is_current = e.target.checked;
                            setExperiences(copy);
                          }}
                        />
                        Emprego atual
                      </label>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Principais atividades realizadas..."
                    value={ex.description}
                    onChange={(e) => {
                      const copy = [...experiences];
                      copy[idx].description = e.target.value;
                      setExperiences(copy);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setExperiences(experiences.filter((_, i) => i !== idx))}
                    className="text-xs text-rose-700 font-medium hover:underline"
                  >
                    Remover experiência
                  </button>
                </div>
              ))}
            </section>

            {/* Habilidades e Competências */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  Habilidades e competências
                </h2>
                <button
                  type="button"
                  onClick={() => setSkills([...skills, { name: '', level: 'Intermediário' }])}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar habilidade
                </button>
              </div>

              {skills.length === 0 && (
                <p className="text-xs text-slate-500">
                  Exemplos: Costura reta, Atendimento ao cliente, Excel, Operação de empilhadeira, Organização.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {skills.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      placeholder="Habilidade ou competência"
                      value={s.name}
                      onChange={(e) => {
                        const copy = [...skills];
                        copy[idx].name = e.target.value;
                        setSkills(copy);
                      }}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                    />
                    <select
                      value={s.level}
                      onChange={(e) => {
                        const copy = [...skills];
                        copy[idx].level = e.target.value;
                        setSkills(copy);
                      }}
                      className="px-2.5 py-2 border border-slate-200 rounded-lg text-xs bg-white"
                    >
                      <option>Básico</option>
                      <option>Intermediário</option>
                      <option>Avançado</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setSkills(skills.filter((_, i) => i !== idx))}
                      className="p-1.5 text-rose-700 hover:bg-rose-50 rounded"
                      aria-label="Remover habilidade"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Visibilidade e Botão Salvar */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-emerald-600"
                />
                <span className="text-sm text-slate-800">
                  <strong>Permitir visualização por empresas e recrutadores:</strong> empresas aprovadas poderão consultar meu perfil profissional e meu currículo anexado.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                {resumeId && (
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Salvando perfil...' : 'Salvar perfil'}
                </button>
              </div>
            </section>
          </form>
        )
      ) : (
        /* TAB 2: ADICIONAR MEU CURRÍCULO */
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <h2 className="text-xl font-bold text-slate-900">Anexar currículo pronto (PDF ou DOCX)</h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Envie o currículo que você já tem salvo no celular ou computador. Ele ficará vinculado ao seu perfil para que empresas e recrutadores autorizados possam visualizá-lo.
                </p>
              </div>

              <button
                type="button"
                disabled={uploadingFile}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <FileUp className="w-4 h-4" />
                {uploadingFile ? 'Enviando arquivo...' : 'Adicionar currículo'}
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleResumeFileChange}
                className="hidden"
              />
            </div>

            {!pdfFilename ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-400 rounded-xl p-10 text-center space-y-3 cursor-pointer transition-colors bg-slate-50/70"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center mx-auto">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">
                    Nenhum currículo anexado ainda
                  </p>
                  <p className="text-xs text-slate-500">
                    Clique em "Adicionar currículo" ou nesta área para escolher um arquivo PDF ou DOCX (até 5 MB).
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-blue-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {fileFormatLabel}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">Arquivo enviado no perfil</p>
                      <p className="text-base font-bold text-slate-900 truncate">{pdfFilename}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {resumeId && (
                      <>
                        {!isDocx ? (
                          <button
                            type="button"
                            onClick={() => setShowPdfPreview((v) => !v)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-900 bg-white hover:bg-blue-50 border border-slate-200 rounded-lg"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {showPdfPreview ? 'Fechar visualização' : 'Visualizar'}
                          </button>
                        ) : (
                          <a
                            href={api.getProtectedResumePdfUrl(resumeId, false)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-900 bg-white hover:bg-blue-50 border border-slate-200 rounded-lg"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Visualizar / Abrir
                          </a>
                        )}

                        <a
                          href={api.getProtectedResumePdfUrl(resumeId, true)}
                          download={pdfFilename}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-white hover:bg-emerald-50 border border-slate-200 rounded-lg"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Baixar
                        </a>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Substituir
                    </button>

                    <button
                      type="button"
                      onClick={handleDeleteResumeFile}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                  </div>
                </div>

                {showPdfPreview && resumeId && !isDocx && (
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                    <iframe
                      title="Visualização do currículo em PDF"
                      src={api.getProtectedResumePdfUrl(resumeId, false)}
                      className="w-full h-[540px]"
                    />
                  </div>
                )}

                {isDocx && (
                  <p className="text-xs text-slate-600">
                    Arquivos DOCX são baixados ou abertos no aplicativo de documentos do seu celular ou computador para visualização fiel da formatação.
                  </p>
                )}
              </div>
            )}

            {/* Permissão para empresas e recrutadores */}
            <div className="pt-4 border-t border-slate-100">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => handleToggleVisibility(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-emerald-600"
                />
                <div className="text-sm text-slate-700">
                  <span className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-800" />
                    Exibir currículo para empresas e recrutadores autorizados
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Quando ativado, empresas aprovadas na plataforma podem visualizar seu perfil e baixar seu currículo anexado.
                  </p>
                </div>
              </label>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
