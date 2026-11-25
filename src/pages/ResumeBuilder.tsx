import React, { useEffect, useState } from 'react';
import { Eye, FileText, Plus, Shield, Trash2, Upload } from 'lucide-react';
import { api } from '../services/api';
import { useMeta } from '../hooks/useMeta';
import { useAuth } from '../contexts/AuthContext';
import { REGIONAL_CITIES } from '../utils/geo';
import { EDUCATION_LEVELS } from '../utils/format';
import {
  ResumeCourse,
  ResumeEducation,
  ResumeExperience,
  ResumeSkill,
  VisibleFields,
} from '../types';

export default function ResumeBuilder() {
  const { user, refreshUser } = useAuth();
  const { categories } = useMeta();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const [resumeId, setResumeId] = useState<string | null>(null);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [age, setAge] = useState('');
  const [city, setCity] = useState(user?.city || 'Nova Hartz');
  const [phone, setPhone] = useState(user?.phone || '');
  const [whatsapp, setWhatsapp] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [educationSummary, setEducationSummary] = useState('Ensino Médio Completo');
  const [interestArea, setInterestArea] = useState('');
  const [salaryExpectation, setSalaryExpectation] = useState('');
  const [scheduleAvailability, setScheduleAvailability] = useState('Integral (Manhã e Tarde)');
  const [summary, setSummary] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [pdfFilename, setPdfFilename] = useState<string | null>(null);
  const [isPublic, setIsPublic] = useState(false);
  const [visibleFields, setVisibleFields] = useState<VisibleFields>({
    phone: true,
    whatsapp: true,
    email: true,
    age: false,
    salary: true,
    pdf: true,
  });

  const [experiences, setExperiences] = useState<ResumeExperience[]>([]);
  const [educationList, setEducationList] = useState<ResumeEducation[]>([]);
  const [courses, setCourses] = useState<ResumeCourse[]>([]);
  const [skills, setSkills] = useState<ResumeSkill[]>([]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.getMyResume();
        if (res.resume) {
          const r = res.resume;
          setResumeId(r.id);
          setFullName(r.full_name || '');
          setAge(r.age ? String(r.age) : '');
          setCity(r.city || 'Nova Hartz');
          setPhone(r.phone || '');
          setWhatsapp(r.whatsapp || '');
          setEmail(r.email || '');
          setEducationSummary(r.education_summary || 'Ensino Médio Completo');
          setInterestArea(r.interest_area || '');
          setSalaryExpectation(r.salary_expectation ? String(r.salary_expectation) : '');
          setScheduleAvailability(r.schedule_availability || 'Integral (Manhã e Tarde)');
          setSummary(r.summary || '');
          setPhotoUrl(r.photo_url || '');
          setPdfFilename(r.pdf_filename || null);
          setIsPublic(r.is_public === 1);
          if (r.visible_fields) setVisibleFields(r.visible_fields);
          setExperiences(
            (r.experiences || []).map((ex) => ({
              ...ex,
              end_date: ex.end_date || '',
              description: ex.description || '',
              is_current: Boolean(ex.is_current),
            }))
          );
          setEducationList(r.education || []);
          setCourses(r.courses || []);
          setSkills(r.skills || []);
        } else if (res.candidate) {
          const c = res.candidate as Record<string, string | null>;
          setFullName(c.full_name || user?.full_name || '');
          setCity(c.city || user?.city || 'Nova Hartz');
          setPhone(c.phone || '');
          setWhatsapp(c.whatsapp || c.phone || '');
          setEmail(c.email || user?.email || '');
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar currículo.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user?.email, user?.full_name, user?.city, user?.phone]);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const url = await api.uploadImage(file);
      setPhotoUrl(url);
      setMessage('Foto atualizada. Salve o currículo para confirmar.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar foto.');
    }
  }

  async function handlePdfUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (!resumeId) {
      setError('Salve as informações básicas do seu currículo antes de anexar o PDF.');
      return;
    }
    try {
      const res = await api.uploadResumePdf(file);
      setPdfFilename(res.pdf_filename);
      setMessage('Currículo em PDF atualizado com proteção de acesso.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar PDF.');
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await api.saveMyResume({
        full_name: fullName,
        age: age ? Number(age) : null,
        city,
        phone,
        whatsapp,
        email,
        education_summary: educationSummary,
        interest_area: interestArea,
        salary_expectation: salaryExpectation ? Number(salaryExpectation) : null,
        schedule_availability: scheduleAvailability,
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
      setMessage('Currículo salvo no banco de dados com sucesso!');
      await refreshUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar currículo.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteResume() {
    if (!resumeId) return;
    setError('');
    try {
      await api.deleteMyResume();
      setResumeId(null);
      setPdfFilename(null);
      setExperiences([]);
      setEducationList([]);
      setCourses([]);
      setSkills([]);
      setSummary('');
      setMessage('Currículo excluído com sucesso.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir currículo.');
    }
  }

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-slate-500">Carregando currículo...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Meu currículo</h1>
          <p className="text-sm text-slate-600 mt-1">
            Mantenha seus dados profissionais atualizados e controle quais informações as empresas podem visualizar.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {resumeId && (
            <>
              <button
                type="button"
                onClick={() => setShowPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg"
              >
                <Eye className="w-4 h-4" />
                {showPreview ? 'Editar currículo' : 'Visualizar currículo'}
              </button>
              <button
                type="button"
                onClick={handleDeleteResume}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
                Excluir
              </button>
            </>
          )}
        </div>
      </div>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm p-3.5 rounded-xl">{error}</div>}
      {message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm p-3.5 rounded-xl">{message}</div>}

      {showPreview ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="flex items-center gap-5 border-b border-slate-100 pb-6">
            {photoUrl && (
              <img src={photoUrl} alt={fullName} referrerPolicy="no-referrer" className="w-20 h-20 rounded-xl object-cover border border-slate-200" />
            )}
            <div>
              <h2 className="text-2xl font-bold text-slate-900">{fullName}</h2>
              <p className="text-sm text-slate-600 mt-1">
                {city} · {interestArea || 'Área geral'} · {educationSummary}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                E-mail: {email} · Telefone: {phone || '—'} · WhatsApp: {whatsapp || '—'}
              </p>
            </div>
          </div>
          {summary && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">Resumo profissional</h3>
              <p className="text-sm text-slate-700 whitespace-pre-line">{summary}</p>
            </div>
          )}
          {experiences.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Experiências profissionais</h3>
              {experiences.map((ex, i) => (
                <div key={i} className="border-b border-slate-100 pb-3">
                  <p className="font-semibold text-slate-900 text-sm">{ex.role_title} — {ex.company_name}</p>
                  <p className="text-xs text-slate-500">{ex.start_date} até {ex.is_current ? 'Atual' : ex.end_date || '—'}</p>
                  {ex.description && <p className="text-xs text-slate-700 mt-1">{ex.description}</p>}
                </div>
              ))}
            </div>
          )}
          {skills.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">Habilidades</h3>
              <p className="text-sm text-slate-700">{skills.map((s) => `${s.name} (${s.level})`).join(' · ')}</p>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Dados Pessoais e Foto */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Dados pessoais e contato</h2>

            <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-100">
              {photoUrl ? (
                <img src={photoUrl} alt="Foto de perfil" referrerPolicy="no-referrer" className="w-16 h-16 rounded-xl object-cover border border-slate-200" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 text-xs">
                  Sem foto
                </div>
              )}
              <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Enviar foto de perfil
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome completo *</label>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Idade (opcional)</label>
                <input type="number" min={14} max={100} value={age} onChange={(e) => setAge(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade *</label>
                <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                  {REGIONAL_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone</label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp</label>
                <input type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail *</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Área de interesse</label>
                <select value={interestArea} onChange={(e) => setInterestArea(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                  <option value="">Selecione</option>
                  {categories.map((cat) => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Escolaridade principal</label>
                <select value={educationSummary} onChange={(e) => setEducationSummary(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
                  {EDUCATION_LEVELS.map((ed) => <option key={ed} value={ed}>{ed}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pretensão salarial (R$)</label>
                <input type="number" min={0} step={50} value={salaryExpectation} onChange={(e) => setSalaryExpectation(e.target.value)} placeholder="Ex.: 2400" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm tabular-nums" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Disponibilidade de horários</label>
                <input type="text" value={scheduleAvailability} onChange={(e) => setScheduleAvailability(e.target.value)} placeholder="Ex.: Integral, Turno manhã, Escala 6x1" className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Objetivo e resumo profissional</label>
              <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Descreva suas principais experiências e objetivos..." className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
            </div>
          </section>

          {/* Currículo em PDF Protegido */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Currículo em PDF (protegido)</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Armazenamento privado: apenas você e empresas autorizadas nas suas candidaturas podem acessar.
                </p>
              </div>
              <div className="flex items-center gap-3">
                {resumeId && pdfFilename && (
                  <a
                    href={api.getProtectedResumePdfUrl(resumeId)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Abrir PDF ({pdfFilename})
                  </a>
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {pdfFilename ? 'Atualizar PDF' : 'Enviar PDF'}
                  <input type="file" accept="application/pdf" onChange={handlePdfUpload} className="hidden" />
                </label>
              </div>
            </div>
          </section>

          {/* Experiências Profissionais */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Experiências profissionais</h2>
              <button
                type="button"
                onClick={() =>
                  setExperiences([...experiences, { role_title: '', company_name: '', start_date: '', end_date: '', is_current: false, description: '' }])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar experiência
              </button>
            </div>

            {experiences.map((ex, idx) => (
              <div key={idx} className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    placeholder="Cargo exercido"
                    value={ex.role_title}
                    onChange={(e) => {
                      const copy = [...experiences];
                      copy[idx].role_title = e.target.value;
                      setExperiences(copy);
                    }}
                    className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  />
                  <input
                    placeholder="Nome da empresa"
                    value={ex.company_name}
                    onChange={(e) => {
                      const copy = [...experiences];
                      copy[idx].company_name = e.target.value;
                      setExperiences(copy);
                    }}
                    className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  />
                  <input
                    placeholder="Início (ex: 2022-01)"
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
                      placeholder="Término (ex: 2025-05)"
                      disabled={ex.is_current}
                      value={ex.end_date}
                      onChange={(e) => {
                        const copy = [...experiences];
                        copy[idx].end_date = e.target.value;
                        setExperiences(copy);
                      }}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white disabled:opacity-50"
                    />
                    <label className="text-xs flex items-center gap-1.5 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={ex.is_current}
                        onChange={(e) => {
                          const copy = [...experiences];
                          copy[idx].is_current = e.target.checked;
                          setExperiences(copy);
                        }}
                      />
                      Atual
                    </label>
                  </div>
                </div>
                <textarea
                  rows={2}
                  placeholder="Atividades realizadas..."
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

          {/* Formação, Cursos e Habilidades */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Formação acadêmica</h2>
                <button
                  type="button"
                  onClick={() =>
                    setEducationList([...educationList, { level: 'Ensino Médio Completo', institution: '', course_name: '', status: 'Concluído', completion_year: '' }])
                  }
                  className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar
                </button>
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
                    {EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <input
                    placeholder="Instituição de ensino"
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
                      placeholder="Curso"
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
                  <button type="button" onClick={() => setEducationList(educationList.filter((_, i) => i !== idx))} className="text-[11px] text-rose-700">
                    Remover
                  </button>
                </div>
              ))}
            </section>

            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Cursos e habilidades</h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCourses([...courses, { title: '', institution: '', hours: '', completion_year: '' }])}
                    className="text-xs font-semibold text-blue-800 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Curso
                  </button>
                  <button
                    type="button"
                    onClick={() => setSkills([...skills, { name: '', level: 'Intermediário' }])}
                    className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Habilidade
                  </button>
                </div>
              </div>

              {courses.map((c, idx) => (
                <div key={`c-${idx}`} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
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
                      placeholder="Instituição"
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
                  <button type="button" onClick={() => setCourses(courses.filter((_, i) => i !== idx))} className="text-[11px] text-rose-700">
                    Remover curso
                  </button>
                </div>
              ))}

              {skills.map((s, idx) => (
                <div key={`s-${idx}`} className="flex items-center gap-2">
                  <input
                    placeholder="Ex.: Costura reta, Excel, Empilhadeira"
                    value={s.name}
                    onChange={(e) => {
                      const copy = [...skills];
                      copy[idx].name = e.target.value;
                      setSkills(copy);
                    }}
                    className="flex-1 px-2.5 py-1.5 border border-slate-200 rounded text-xs bg-white"
                  />
                  <select
                    value={s.level}
                    onChange={(e) => {
                      const copy = [...skills];
                      copy[idx].level = e.target.value;
                      setSkills(copy);
                    }}
                    className="px-2 py-1.5 border border-slate-200 rounded text-xs bg-white"
                  >
                    <option>Básico</option>
                    <option>Intermediário</option>
                    <option>Avançado</option>
                  </select>
                  <button type="button" onClick={() => setSkills(skills.filter((_, i) => i !== idx))} className="text-xs text-rose-700 px-1">
                    ×
                  </button>
                </div>
              ))}
            </section>
          </div>

          {/* Privacidade LGPD */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-800" />
              Privacidade e visibilidade (LGPD)
            </h2>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
              <span className="text-sm text-slate-800">
                Permitir busca ativa por empresas aprovadas (se desmarcado, apenas empresas para as quais você se candidatar verão seu currículo).
              </span>
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              {(
                [
                  ['phone', 'Exibir telefone'],
                  ['whatsapp', 'Exibir WhatsApp'],
                  ['email', 'Exibir e-mail'],
                  ['age', 'Exibir idade'],
                  ['salary', 'Exibir pretensão salarial'],
                  ['pdf', 'Liberar anexo PDF'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={visibleFields[key]}
                    onChange={(e) => setVisibleFields({ ...visibleFields, [key]: e.target.checked })}
                    className="w-3.5 h-3.5 accent-blue-700"
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              {saving ? 'Salvando currículo...' : 'Salvar currículo'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
