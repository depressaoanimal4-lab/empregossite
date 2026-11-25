import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Flag,
  GraduationCap,
  Heart,
  MapPin,
  Navigation,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { ApplicationItem, Job } from '../types';
import { calculateHaversineKm } from '../utils/geo';
import { formatCurrencyBRL, formatDateBR, getApplicationStatusInfo } from '../utils/format';

export default function JobDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [application, setApplication] = useState<ApplicationItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeAuthorized, setResumeAuthorized] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Informações enganosas');
  const [reportDetails, setReportDetails] = useState('');
  const [reportFeedback, setReportFeedback] = useState('');

  useEffect(() => {
    async function load() {
      if (!id) return;
      setLoading(true);
      try {
        const res = await api.getJobById(id);
        setJob(res.job);
        setApplication(res.application);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Vaga não encontrada.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  function handleCheckDistance() {
    if (!job?.latitude || !job?.longitude || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setDistanceKm(
        calculateHaversineKm(pos.coords.latitude, pos.coords.longitude, job.latitude!, job.longitude!)
      );
    });
  }

  async function handleToggleFavorite() {
    if (!user || !job) {
      navigate('/entrar');
      return;
    }
    try {
      const res = await api.toggleFavorite(job.id);
      setJob({ ...job, is_favorited: res.favorited });
    } catch {
      // ignore
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!job) return;
    setSubmitting(true);
    setFeedback('');
    try {
      const res = await api.applyToJob(job.id, coverLetter, resumeAuthorized);
      setFeedback(res.message);
      const updated = await api.getJobById(job.id);
      setApplication(updated.application);
      setShowApplyModal(false);
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Erro ao enviar candidatura.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    if (!job) return;
    try {
      const res = await api.submitReport({
        target_type: 'job',
        target_id: job.id,
        reason: reportReason,
        details: reportDetails,
      });
      setReportFeedback(res.message);
      setTimeout(() => setShowReportModal(false), 1500);
    } catch (err: unknown) {
      setReportFeedback(err instanceof Error ? err.message : 'Erro ao enviar denúncia.');
    }
  }

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-16 text-slate-500">Carregando detalhes da vaga...</div>;
  }

  if (error || !job) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-slate-700 font-medium">{error || 'Vaga não encontrada.'}</p>
        <Link to="/vagas" className="inline-flex px-4 py-2 text-sm font-semibold text-white bg-blue-800 rounded-lg">
          Voltar às vagas
        </Link>
      </div>
    );
  }

  const salaryText =
    job.salary_display ||
    (job.salary_min && job.salary_max
      ? `${formatCurrencyBRL(job.salary_min)} - ${formatCurrencyBRL(job.salary_max)}`
      : job.salary_min
      ? `A partir de ${formatCurrencyBRL(job.salary_min)}`
      : 'Salário a combinar');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link to="/vagas" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-800 hover:underline">
        <ArrowLeft className="w-4 h-4" />
        Voltar para busca de vagas
      </Link>

      {job.is_demo === 1 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-sm text-amber-900">
          Aviso de transparência: esta é uma vaga de <strong>demonstração</strong> criada apenas para ilustrar o funcionamento da plataforma.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Job Content */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-7">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              {job.company_logo ? (
                <img
                  src={job.company_logo}
                  alt={job.company_name || 'Empresa'}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center border border-blue-100">
                  <Building2 className="w-6 h-6" />
                </div>
              )}
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{job.title}</h1>
                <p className="text-sm font-medium text-slate-600 mt-1">
                  {job.company_name} · {job.company_sector || job.category_name || 'Geral'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleFavorite}
                className={`p-2.5 rounded-lg border transition-colors ${
                  job.is_favorited
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-slate-900'
                }`}
                title="Salvar vaga"
              >
                <Heart className={`w-4 h-4 ${job.is_favorited ? 'fill-emerald-600' : ''}`} />
              </button>
              {user && (
                <button
                  type="button"
                  onClick={() => setShowReportModal(true)}
                  className="p-2.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-700"
                  title="Denunciar vaga"
                >
                  <Flag className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="space-y-6 text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900">Descrição da vaga</h2>
              <p className="whitespace-pre-line text-sm sm:text-base">{job.description}</p>
            </section>

            {job.responsibilities && (
              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">Responsabilidades</h2>
                <p className="whitespace-pre-line text-sm sm:text-base">{job.responsibilities}</p>
              </section>
            )}

            {job.requirements && (
              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">Requisitos</h2>
                <p className="whitespace-pre-line text-sm sm:text-base">{job.requirements}</p>
              </section>
            )}

            {job.benefits && (
              <section className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">Benefícios</h2>
                <p className="whitespace-pre-line text-sm sm:text-base">{job.benefits}</p>
              </section>
            )}
          </div>
        </div>

        {/* Right Sidebar Info & Apply CTA */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div>
              <p className="text-xs text-slate-500">Remuneração</p>
              <p className="text-xl font-bold text-emerald-700 mt-0.5 tabular-nums">{salaryText}</p>
            </div>

            <div className="space-y-3 text-sm text-slate-700 border-t border-slate-100 pt-4">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-900">{job.city} - RS</p>
                  {job.address && <p className="text-xs text-slate-500">{job.address}</p>}
                </div>
              </div>

              {job.work_schedule && (
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                  <span>{job.work_schedule}</span>
                </div>
              )}

              <div className="flex items-start gap-2.5">
                <GraduationCap className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  {job.education_level} · Experiência: {job.experience_required}
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span className="tabular-nums">
                  Publicada em {formatDateBR(job.created_at)}
                  {job.deadline ? ` · Prazo: ${formatDateBR(job.deadline)}` : ''}
                </span>
              </div>
            </div>

            {job.latitude && job.longitude && (
              <div className="pt-2">
                {distanceKm !== null ? (
                  <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5 tabular-nums">
                    <Navigation className="w-3.5 h-3.5" />
                    Distância aproximada de você: {distanceKm} km
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleCheckDistance}
                    className="text-xs font-medium text-blue-800 hover:underline inline-flex items-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Calcular distância da minha localização
                  </button>
                )}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-3">
              {feedback && (
                <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
                  {feedback}
                </p>
              )}

              {application ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    Você já se candidatou
                  </div>
                  <p className="text-xs text-slate-600">
                    Situação atual:{' '}
                    <strong className="text-slate-900">
                      {getApplicationStatusInfo(application.status).label}
                    </strong>
                  </p>
                  <Link
                    to="/minhas-candidaturas"
                    className="block w-full text-center py-2.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-lg"
                  >
                    Acompanhar minhas candidaturas
                  </Link>
                </div>
              ) : !user ? (
                <Link
                  to="/entrar"
                  className="block w-full text-center py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                >
                  Entrar para candidatar-se
                </Link>
              ) : user.role === 'candidate' ? (
                <button
                  type="button"
                  onClick={() => setShowApplyModal(true)}
                  disabled={job.status !== 'published'}
                  className="w-full py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 rounded-lg transition-colors"
                >
                  {job.status === 'published' ? 'Candidatar-se agora' : 'Vaga encerrada'}
                </button>
              ) : (
                <p className="text-xs text-slate-500 text-center">
                  Apenas contas de candidatos podem enviar candidaturas.
                </p>
              )}
            </div>
          </div>

          {job.company_description && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <h3 className="text-sm font-bold text-slate-900">Sobre {job.company_name}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{job.company_description}</p>
            </div>
          )}
        </aside>
      </div>

      {/* Apply Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleApply}
            className="bg-white rounded-xl max-w-lg w-full p-6 space-y-5 shadow-xl"
          >
            <div>
              <h2 className="text-xl font-bold text-slate-900">Confirmar candidatura</h2>
              <p className="text-sm text-slate-600 mt-1">
                Vaga: <strong>{job.title}</strong> ({job.company_name})
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mensagem de apresentação (opcional)
              </label>
              <textarea
                rows={4}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Conte brevemente sua experiência ou disponibilidade para esta função..."
                className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer bg-slate-50 p-3 rounded-lg border border-slate-200">
              <input
                type="checkbox"
                checked={resumeAuthorized}
                onChange={(e) => setResumeAuthorized(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-emerald-600"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                Autorizo o compartilhamento do meu currículo cadastrado (e PDF anexo, conforme minhas configurações de privacidade) com {job.company_name}.
              </span>
            </label>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-60"
              >
                {submitting ? 'Enviando...' : 'Enviar candidatura'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleReport} className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Denunciar vaga</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Motivo</label>
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              >
                <option>Informações enganosas</option>
                <option>Cobrança indevida ao candidato</option>
                <option>Vaga expirada ou duplicada</option>
                <option>Conteúdo impróprio</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Detalhes</label>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Descreva o problema encontrado..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
            </div>
            {reportFeedback && <p className="text-xs text-emerald-700 font-medium">{reportFeedback}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowReportModal(false)} className="px-4 py-2 text-sm text-slate-600">
                Fechar
              </button>
              <button type="submit" className="px-4 py-2 text-sm font-semibold text-white bg-rose-700 rounded-lg">
                Enviar denúncia
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
