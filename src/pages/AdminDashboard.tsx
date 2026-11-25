import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Building2,
  MapPin,
  Megaphone,
  Shield,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { City, Company, Job, JobCategory, ReportItem, UserProfile } from '../types';
import { formatDateBR } from '../utils/format';

export default function AdminDashboard() {
  const [tab, setTab] = useState<'resumo' | 'empresas' | 'vagas' | 'denuncias' | 'usuarios' | 'config'>('resumo');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // New City / Category / Broadcast forms
  const [newCityName, setNewCityName] = useState('');
  const [newCityLat, setNewCityLat] = useState('');
  const [newCityLng, setNewCityLng] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastTarget, setBroadcastTarget] = useState('all');

  async function loadOverview() {
    setLoading(true);
    try {
      const res = await api.getAdminOverview();
      setStats(res.stats);
      setUsers(res.users);
      setCompanies(res.companies);
      setJobs(res.jobs);
      setReports(res.reports);
      setCities(res.cities);
      setCategories(res.categories);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar administração.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function handleCompanyStatus(id: string, status: string) {
    await api.adminUpdateCompanyStatus(id, status);
    setMessage('Status da empresa atualizado.');
    await loadOverview();
  }

  async function handleJobUpdate(id: string, payload: Record<string, unknown>) {
    await api.adminUpdateJob(id, payload);
    setMessage('Vaga atualizada pela moderação.');
    await loadOverview();
  }

  async function handleJobDelete(id: string) {
    await api.adminDeleteJob(id);
    setMessage('Vaga removida.');
    await loadOverview();
  }

  async function handleUserStatus(id: string, payload: { status?: string; role?: string }) {
    try {
      await api.adminUpdateUserStatus(id, payload);
      setMessage('Usuário atualizado.');
      await loadOverview();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar usuário.');
    }
  }

  async function handleReport(id: string, status: string) {
    await api.adminUpdateReport(id, { status });
    setMessage('Denúncia atualizada.');
    await loadOverview();
  }

  async function handleAddCity(e: React.FormEvent) {
    e.preventDefault();
    await api.adminAddCity({
      name: newCityName,
      state: 'RS',
      latitude: Number(newCityLat),
      longitude: Number(newCityLng),
    });
    setNewCityName('');
    setNewCityLat('');
    setNewCityLng('');
    setMessage('Cidade adicionada.');
    await loadOverview();
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    await api.adminAddCategory(newCategoryName);
    setNewCategoryName('');
    setMessage('Categoria adicionada.');
    await loadOverview();
  }

  async function handleBroadcast(e: React.FormEvent) {
    e.preventDefault();
    const res = await api.adminBroadcastNotification({
      title: broadcastTitle,
      message: broadcastMsg,
      target_role: broadcastTarget,
    });
    setBroadcastTitle('');
    setBroadcastMsg('');
    setMessage(`Comunicado enviado para ${res.sent} usuário(s).`);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Painel administrativo</h1>
        <p className="text-sm text-slate-600 mt-1">
          Controle protegido por permissão verificada no servidor — moderação de empresas, vagas, denúncias e usuários.
        </p>
      </div>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm p-3.5 rounded-xl">{error}</div>}
      {message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm p-3.5 rounded-xl">{message}</div>}

      {/* Platform Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Candidatos</p>
          <p className="text-2xl font-bold text-blue-900 mt-1 tabular-nums">{stats.total_candidates || 0}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Empresas</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{stats.total_companies || 0}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Vagas ativas / expiradas</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {stats.active_jobs || 0} <span className="text-sm font-normal text-slate-500">/ {stats.expired_jobs || 0}</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Denúncias abertas</p>
          <p className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">{stats.open_reports || 0}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'resumo', label: 'Visão geral e avisos', icon: Megaphone },
          { id: 'empresas', label: `Empresas (${companies.length})`, icon: Building2 },
          { id: 'vagas', label: `Vagas (${jobs.length})`, icon: Briefcase },
          { id: 'denuncias', label: `Denúncias (${reports.length})`, icon: AlertTriangle },
          { id: 'usuarios', label: `Usuários (${users.length})`, icon: Users },
          { id: 'config', label: 'Cidades e categorias', icon: MapPin },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap ${
              tab === t.id ? 'bg-blue-800 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-sm text-slate-500">Carregando dados administrativos...</div>
      ) : tab === 'resumo' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleBroadcast} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Enviar aviso da plataforma</h2>
            <input
              type="text"
              required
              value={broadcastTitle}
              onChange={(e) => setBroadcastTitle(e.target.value)}
              placeholder="Título do comunicado"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
            <select
              value={broadcastTarget}
              onChange={(e) => setBroadcastTarget(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
            >
              <option value="all">Todos os usuários ativos</option>
              <option value="candidate">Apenas candidatos</option>
              <option value="company">Apenas empresas</option>
            </select>
            <textarea
              rows={3}
              required
              value={broadcastMsg}
              onChange={(e) => setBroadcastMsg(e.target.value)}
              placeholder="Mensagem do aviso..."
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
            <button type="submit" className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg">
              Enviar notificação
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Resumo operacional</h2>
            <div className="text-sm text-slate-700 space-y-2">
              <p>Total de candidaturas registradas: <strong className="tabular-nums">{stats.total_applications || 0}</strong></p>
              <p>Empresas aguardando aprovação: <strong className="tabular-nums">{stats.pending_companies || 0}</strong></p>
              <p>Vagas aguardando moderação: <strong className="tabular-nums">{stats.pending_jobs || 0}</strong></p>
              <p>Vagas com prazo vencido (expiradas): <strong className="tabular-nums">{stats.expired_jobs || 0}</strong></p>
            </div>
          </div>
        </div>
      ) : tab === 'empresas' ? (
        <div className="space-y-3">
          {companies.map((comp) => (
            <div key={comp.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900">
                  {comp.name} {comp.is_demo === 1 && <span className="text-xs text-amber-700">(Demonstração)</span>}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {comp.city} · {comp.email} · CNPJ: {comp.cnpj || 'Não informado'} · {comp.jobs_count || 0} vaga(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-700 mr-2">
                  Status: {comp.status === 'approved' ? 'Aprovada' : comp.status === 'pending' ? 'Pendente' : 'Suspensa'}
                </span>
                {comp.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleCompanyStatus(comp.id, 'approved')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg"
                  >
                    Aprovar
                  </button>
                )}
                {comp.status !== 'suspended' && (
                  <button
                    type="button"
                    onClick={() => handleCompanyStatus(comp.id, 'suspended')}
                    className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
                  >
                    Suspender
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'vagas' ? (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div key={job.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-bold text-slate-900">
                  {job.title} {job.is_demo === 1 && <span className="text-xs text-amber-700">(Demonstração)</span>}
                </p>
                <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                  {job.company_name} · {job.city} · Status: <strong>{job.status}</strong> · Prazo: {job.deadline ? formatDateBR(job.deadline) : 'Indeterminado'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleJobUpdate(job.id, { status: job.status === 'published' ? 'closed' : 'published' })}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg"
                >
                  {job.status === 'published' ? 'Encerrar' : 'Aprovar / Publicar'}
                </button>
                <button
                  type="button"
                  onClick={() => handleJobUpdate(job.id, { is_featured: !job.is_featured })}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
                >
                  {job.is_featured ? 'Remover destaque' : 'Destacar'}
                </button>
                <button
                  type="button"
                  onClick={() => handleJobDelete(job.id)}
                  className="p-1.5 text-rose-700 hover:bg-rose-50 rounded-lg"
                  title="Excluir vaga"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'denuncias' ? (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              Nenhuma denúncia registrada.
            </div>
          ) : (
            reports.map((rep) => (
              <div key={rep.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-slate-900">{rep.reason}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Alvo: {rep.target_type} ({rep.target_id}) · Por: {rep.reporter_name || rep.reporter_email || 'Usuário'} · {formatDateBR(rep.created_at)}
                  </p>
                  {rep.details && <p className="text-xs text-slate-700 mt-1">{rep.details}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600">{rep.status}</span>
                  <button
                    type="button"
                    onClick={() => handleReport(rep.id, 'reviewed')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg"
                  >
                    Marcar analisada
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReport(rep.id, 'dismissed')}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg"
                  >
                    Dispensar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'usuarios' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Nome</th>
                <th className="py-3 px-4 font-semibold">E-mail</th>
                <th className="py-3 px-4 font-semibold">Perfil</th>
                <th className="py-3 px-4 font-semibold">Cidade</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-900">{u.full_name}</td>
                  <td className="py-3 px-4 text-slate-600">{u.email}</td>
                  <td className="py-3 px-4 text-slate-700">{u.role}</td>
                  <td className="py-3 px-4 text-slate-600">{u.city || '—'}</td>
                  <td className="py-3 px-4 font-medium text-slate-800">{u.status}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleUserStatus(u.id, { status: u.status === 'active' ? 'suspended' : 'active' })}
                      className="text-blue-800 font-semibold hover:underline"
                    >
                      {u.status === 'active' ? 'Suspender' : 'Reativar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUserStatus(u.id, { role: u.role === 'admin' ? 'candidate' : 'admin' })}
                      className="text-slate-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Shield className="w-3 h-3" />
                      {u.role === 'admin' ? 'Remover admin' : 'Tornar admin'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Cidades atendidas</h2>
            <form onSubmit={handleAddCity} className="grid grid-cols-3 gap-2">
              <input required placeholder="Cidade" value={newCityName} onChange={(e) => setNewCityName(e.target.value)} className="px-2.5 py-2 border border-slate-200 rounded-lg text-xs" />
              <input required type="number" step="any" placeholder="Latitude" value={newCityLat} onChange={(e) => setNewCityLat(e.target.value)} className="px-2.5 py-2 border border-slate-200 rounded-lg text-xs" />
              <input required type="number" step="any" placeholder="Longitude" value={newCityLng} onChange={(e) => setNewCityLng(e.target.value)} className="px-2.5 py-2 border border-slate-200 rounded-lg text-xs" />
              <button type="submit" className="col-span-3 py-2 bg-blue-800 text-white text-xs font-semibold rounded-lg">
                Adicionar cidade
              </button>
            </form>
            <div className="divide-y divide-slate-100">
              {cities.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                  <span>{c.name} - {c.state}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.adminToggleCity(c.id, !c.is_active);
                      await loadOverview();
                    }}
                    className={`font-semibold ${c.is_active ? 'text-emerald-700' : 'text-slate-400'}`}
                  >
                    {c.is_active ? 'Ativa' : 'Inativa'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <Tag className="w-4 h-4 text-blue-800" />
              Categorias profissionais
            </h2>
            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input required placeholder="Nova categoria" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <button type="submit" className="px-4 py-2 bg-emerald-600 text-white text-xs font-semibold rounded-lg">
                Adicionar
              </button>
            </form>
            <div className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <div key={cat.id} className="py-2.5 flex items-center justify-between text-xs">
                  <span>{cat.name}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.adminToggleCategory(cat.id, !cat.is_active);
                      await loadOverview();
                    }}
                    className={`font-semibold ${cat.is_active ? 'text-emerald-700' : 'text-slate-400'}`}
                  >
                    {cat.is_active ? 'Ativa' : 'Inativa'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
