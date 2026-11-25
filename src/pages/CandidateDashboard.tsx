import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bell, Briefcase, Check, FileText, Heart, MapPin, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useMeta } from '../hooks/useMeta';
import { ApplicationItem, Job, NotificationItem } from '../types';
import { CITY_COORDINATES } from '../utils/geo';
import { formatDateBR, getApplicationStatusInfo } from '../utils/format';
import JobCard from '../components/JobCard';

export default function CandidateDashboard() {
  const { user, refreshUser } = useAuth();
  const { stats } = useMeta();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'resumo';

  const [recommended, setRecommended] = useState<Job[]>([]);
  const [nearby, setNearby] = useState<Job[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [favorites, setFavorites] = useState<Job[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [hasResume, setHasResume] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAll() {
      setLoading(true);
      try {
        const refCity = user?.city || 'Nova Hartz';
        const coords = CITY_COORDINATES[refCity] || CITY_COORDINATES['Nova Hartz'];
        const [recRes, nearRes, appRes, favRes, notifRes, resRes] = await Promise.all([
          api.getRecommendedJobs(),
          api.searchJobs({ sort: 'proximity', lat: coords.lat, lng: coords.lng }),
          api.getMyApplications(),
          api.getFavorites(),
          api.getNotifications(),
          api.getMyResume(),
        ]);
        setRecommended(recRes.jobs);
        setNearby(nearRes.jobs.slice(0, 4));
        setApplications(appRes.applications);
        setFavorites(favRes.favorites);
        setNotifications(notifRes.notifications);
        setHasResume(Boolean(resRes.resume));
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    loadAll();
  }, [user?.city]);

  async function handleToggleFavorite(jobId: string) {
    await api.toggleFavorite(jobId);
    const favRes = await api.getFavorites();
    setFavorites(favRes.favorites);
  }

  async function handleMarkRead(id: string) {
    await api.markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    await refreshUser();
  }

  async function handleMarkAllRead() {
    await api.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    await refreshUser();
  }

  const unreadCount = notifications.filter((n) => n.is_read === 0).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Painel do candidato</h1>
          <p className="text-sm text-slate-600 mt-1">
            Olá, {user?.full_name}. Acompanhe vagas compatíveis, suas candidaturas e notificações.
          </p>
        </div>

        <Link
          to="/meu-curriculo"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
        >
          <FileText className="w-4 h-4" />
          {hasResume ? 'Atualizar meu currículo' : 'Cadastrar meu currículo'}
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Vagas disponíveis</p>
          <p className="text-2xl font-bold text-blue-900 mt-1 tabular-nums">{stats.open_jobs}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Candidaturas enviadas</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{applications.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Vagas favoritas</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{favorites.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Status do currículo</p>
          <p className={`text-sm font-bold mt-2 ${hasResume ? 'text-emerald-700' : 'text-amber-700'}`}>
            {hasResume ? 'Currículo cadastrado' : 'Pendente de cadastro'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'resumo', label: 'Recomendadas e próximas', icon: Sparkles },
          { id: 'candidaturas', label: `Candidaturas (${applications.length})`, icon: Briefcase },
          { id: 'favoritas', label: `Favoritas (${favorites.length})`, icon: Heart },
          { id: 'notificacoes', label: `Notificações (${unreadCount})`, icon: Bell },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSearchParams({ tab: tab.id })}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-blue-800 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-slate-500 text-sm">Carregando seu painel...</div>
      ) : activeTab === 'resumo' ? (
        <div className="space-y-10">
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Vagas recomendadas para o seu perfil</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Baseado nas suas habilidades, área de interesse, escolaridade e cidade ({user?.city || 'Nova Hartz'}).
              </p>
            </div>
            {recommended.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  Complete seu currículo com área de interesse e habilidades para receber recomendações personalizadas.
                </p>
                <Link to="/meu-curriculo" className="inline-flex px-4 py-2 text-xs font-semibold text-white bg-blue-800 rounded-lg">
                  Preencher currículo
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {recommended.map((job) => (
                  <JobCard key={job.id} job={job} onToggleFavorite={handleToggleFavorite} showMatchReasons />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900 inline-flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-700" />
              Vagas próximas de {user?.city || 'Nova Hartz'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {nearby.map((job) => (
                <JobCard key={job.id} job={job} onToggleFavorite={handleToggleFavorite} />
              ))}
            </div>
          </section>
        </div>
      ) : activeTab === 'candidaturas' ? (
        <div className="space-y-4">
          {applications.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-slate-600 text-sm">Você ainda não enviou candidaturas.</p>
              <Link to="/vagas" className="inline-flex px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg">
                Explorar vagas abertas
              </Link>
            </div>
          ) : (
            applications.map((app) => {
              const st = getApplicationStatusInfo(app.status);
              return (
                <div key={app.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <Link to={`/vagas/${app.job_id}`} className="text-base font-bold text-slate-900 hover:text-blue-800">
                      {app.job_title}
                    </Link>
                    <p className="text-xs text-slate-600">
                      {app.company_name} · {app.job_city} · Enviada em {formatDateBR(app.created_at)}
                    </p>
                    {app.company_notes && (
                      <p className="text-xs text-blue-900 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-lg mt-2">
                        Observação da empresa: {app.company_notes}
                      </p>
                    )}
                  </div>
                  <span className={`px-3 py-1.5 text-xs font-semibold border rounded-lg ${st.className}`}>
                    {st.label}
                  </span>
                </div>
              );
            })
          )}
        </div>
      ) : activeTab === 'favoritas' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {favorites.length === 0 ? (
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              Você ainda não favoritou nenhuma vaga.
            </div>
          ) : (
            favorites.map((job) => (
              <JobCard key={job.id} job={{ ...job, is_favorited: true }} onToggleFavorite={handleToggleFavorite} />
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-xs font-semibold text-blue-800 hover:underline inline-flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              Marcar todas como lidas
            </button>
          </div>
          {notifications.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              Nenhuma notificação no momento.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`border rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 ${
                  n.is_read ? 'bg-white border-slate-200' : 'bg-blue-50/60 border-blue-200'
                }`}
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600">{n.message}</p>
                  <p className="text-[11px] text-slate-400 tabular-nums">{formatDateBR(n.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  {n.link && (
                    <Link to={n.link} className="px-3 py-1.5 text-xs font-semibold text-blue-900 bg-white border border-slate-200 rounded-lg">
                      Abrir
                    </Link>
                  )}
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      Marcar lida
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
