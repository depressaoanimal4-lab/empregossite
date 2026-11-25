import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { ApplicationItem, Job } from '../types';
import { REGIONAL_CITIES } from '../utils/geo';
import { formatDateBR, getApplicationStatusInfo } from '../utils/format';
import JobCard from '../components/JobCard';

export function MyProfilePage() {
  const { user, company } = useAuth();
  if (!user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Meu perfil</h1>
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
              Conta: {user.role === 'candidate' ? 'Candidato' : user.role === 'company' ? 'Empresa' : 'Administrador'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-sm">
          <div>
            <p className="text-xs text-slate-500">Telefone</p>
            <p className="font-medium text-slate-900">{user.phone || 'Não informado'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Cidade</p>
            <p className="font-medium text-slate-900">{user.city || 'Nova Hartz'}</p>
          </div>
          {company && (
            <>
              <div>
                <p className="text-xs text-slate-500">Empresa</p>
                <p className="font-medium text-slate-900">{company.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">CNPJ</p>
                <p className="font-medium text-slate-900">{company.cnpj || 'Não informado'}</p>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/minha-conta" className="px-4 py-2 text-xs font-semibold text-white bg-blue-800 rounded-lg">
            Editar dados da conta
          </Link>
          {user.role === 'candidate' && (
            <Link to="/meu-curriculo" className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg">
              Gerenciar currículo
            </Link>
          )}
          {user.role === 'company' && (
            <Link to="/empresa" className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg">
              Painel empresarial
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function MyAccountPage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || 'Nova Hartz');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await api.uploadImage(file);
      setAvatarUrl(url);
      setMessage('Foto carregada. Clique em salvar alterações.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro no upload.');
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.updateAccount({
        full_name: fullName,
        phone,
        city,
        avatar_url: avatarUrl || null,
        current_password: currentPassword || undefined,
        new_password: newPassword || undefined,
      });
      setCurrentPassword('');
      setNewPassword('');
      await refreshUser();
      setMessage('Dados da conta atualizados com sucesso.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar conta.');
    }
  }

  async function handleExportLgpd() {
    const data = await api.exportAccountData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meus-dados-emprega-nova-hartz.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDeleteAccount() {
    try {
      await api.deleteAccount();
      logout();
      navigate('/');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir a conta.');
    }
  }

  if (!user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Minha conta</h1>

      {error && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm p-3 rounded-lg">{error}</div>}
      {message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm p-3 rounded-lg">{message}</div>}

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" referrerPolicy="no-referrer" className="w-14 h-14 rounded-xl object-cover border border-slate-200" />
          ) : (
            <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 text-xs">
              Foto
            </div>
          )}
          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Alterar foto de perfil
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarUpload} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nome completo</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade</label>
            <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white">
              {REGIONAL_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-3">
          <h2 className="text-sm font-bold text-slate-900">Alterar senha (opcional)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Senha atual"
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
            <input
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nova senha (mín. 8 caracteres)"
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
            />
          </div>
        </div>

        <button type="submit" className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg">
          Salvar alterações
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-800" />
          Seus direitos pela LGPD
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Você pode exportar todos os seus dados cadastrados em formato JSON ou solicitar a exclusão definitiva da sua conta a qualquer momento.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportLgpd}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 rounded-lg"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar meus dados (JSON)
          </button>
          {user.role !== 'admin' && (
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Excluir minha conta
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function MyApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getMyApplications()
      .then((res) => setApplications(res.applications))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Minhas candidaturas</h1>
        <p className="text-sm text-slate-600 mt-1">Acompanhe o andamento de cada processo seletivo.</p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Carregando candidaturas...</p>
      ) : applications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">Nenhuma candidatura enviada até o momento.</p>
          <Link to="/vagas" className="inline-flex px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg">
            Buscar vagas
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const st = getApplicationStatusInfo(app.status);
            return (
              <div key={app.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <Link to={`/vagas/${app.job_id}`} className="text-lg font-bold text-slate-900 hover:text-blue-800">
                    {app.job_title}
                  </Link>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {app.company_name} · {app.job_city} · Enviada em {formatDateBR(app.created_at)}
                  </p>
                  {app.company_notes && (
                    <p className="text-xs text-blue-900 bg-blue-50 px-3 py-1.5 rounded-lg mt-2">
                      Retorno da empresa: {app.company_notes}
                    </p>
                  )}
                </div>
                <span className={`px-3 py-1.5 text-xs font-semibold border rounded-lg ${st.className}`}>
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FavoriteJobsPage() {
  const [favorites, setFavorites] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getFavorites();
      setFavorites(res.favorites);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleToggle(jobId: string) {
    await api.toggleFavorite(jobId);
    await load();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Vagas favoritas</h1>
        <p className="text-sm text-slate-600 mt-1">Oportunidades salvas para acompanhar ou se candidatar depois.</p>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Carregando vagas favoritas...</p>
      ) : favorites.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">Você ainda não salvou nenhuma vaga como favorita.</p>
          <Link to="/vagas" className="inline-flex px-4 py-2 text-xs font-semibold text-white bg-blue-800 rounded-lg">
            Ver vagas disponíveis
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {favorites.map((job) => (
            <JobCard key={job.id} job={{ ...job, is_favorited: true }} onToggleFavorite={handleToggle} />
          ))}
        </div>
      )}
    </div>
  );
}
