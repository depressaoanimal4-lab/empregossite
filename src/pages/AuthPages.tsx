import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Upload, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import { REGIONAL_CITIES } from '../utils/geo';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (from) {
        navigate(from);
      } else if (user.role === 'admin') {
        navigate('/admin');
      } else if (user.role === 'company') {
        navigate('/empresa');
      } else {
        navigate('/painel');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string, demoPass: string) {
    setEmail(demoEmail);
    setPassword(demoPass);
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <form onSubmit={submitLogin} className="bg-white border border-slate-200 rounded-xl p-7 space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Entrar na plataforma</h1>
          <p className="text-sm text-slate-600 mt-1">Acesse sua conta de candidato, empresa ou administrador.</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-lg">{error}</div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">E-mail</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700">Senha</label>
            <Link to="/recuperar-senha" className="text-xs font-medium text-blue-800 hover:underline">
              Esqueci minha senha
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Sua senha"
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
        >
          {loading ? 'Entrando...' : 'Entrar'}
        </button>

        <p className="text-center text-xs text-slate-600">
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="font-semibold text-blue-800 hover:underline">
            Criar cadastro gratuito
          </Link>
        </p>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <p className="text-xs font-semibold text-slate-700">Contas de teste disponíveis (Demonstração):</p>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => fillDemo('candidato@novahartz.demo', 'DemoCandidato2026!')}
            className="px-2.5 py-2 text-xs font-medium bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg text-slate-700"
          >
            Candidato
          </button>
          <button
            type="button"
            onClick={() => fillDemo('rh@calcadosvaleverde.demo', 'DemoEmpresa2026!')}
            className="px-2.5 py-2 text-xs font-medium bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg text-slate-700"
          >
            Empresa
          </button>
          <button
            type="button"
            onClick={() => fillDemo('admin@empreganovahartz.com.br', 'AdminNH2026!')}
            className="px-2.5 py-2 text-xs font-medium bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg text-slate-700"
          >
            Admin
          </button>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('tipo') === 'company' ? 'company' : 'candidate';
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<'candidate' | 'company'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Nova Hartz');

  // Company fields
  const [companyName, setCompanyName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [address, setAddress] = useState('');
  const [sector, setSector] = useState('Indústria Calçadista');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [lgpdConsent, setLgpdConsent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setError('');
    try {
      const url = await api.uploadImage(file, true);
      setLogoUrl(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar logotipo.');
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!lgpdConsent) {
      setError('Você precisa aceitar a política de privacidade (LGPD) para continuar.');
      return;
    }
    setLoading(true);
    try {
      const user = await register({
        role,
        full_name: role === 'company' ? companyName || fullName : fullName,
        email,
        password,
        phone,
        city,
        lgpd_consent: lgpdConsent,
        company_name: companyName,
        cnpj,
        address,
        sector,
        description,
        logo_url: logoUrl,
      });
      navigate(user.role === 'company' ? '/empresa' : '/meu-curriculo');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao concluir cadastro.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Criar conta no Emprega Nova Hartz</h1>
          <p className="text-sm text-slate-600 mt-1">Escolha o tipo de perfil que você deseja cadastrar.</p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setRole('candidate')}
            className={`py-2.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors ${
              role === 'candidate' ? 'bg-white text-blue-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <User className="w-4 h-4" />
            Sou Candidato
          </button>
          <button
            type="button"
            onClick={() => setRole('company')}
            className={`py-2.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-2 transition-colors ${
              role === 'company' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Building2 className="w-4 h-4" />
            Sou Empresa
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-lg">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {role === 'candidate' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nome completo</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Seu nome completo"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome da empresa</label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Razão social ou nome fantasia"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CNPJ (opcional)</label>
                  <input
                    type="text"
                    value={cnpj}
                    onChange={(e) => setCnpj(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Setor de atuação</label>
                  <input
                    type="text"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="Ex.: Indústria, Comércio"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {role === 'company' ? 'E-mail empresarial' : 'E-mail'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contato@exemplo.com"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone / WhatsApp</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(51) 99999-9999"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cidade</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm bg-white outline-none focus:border-blue-600"
              >
                {REGIONAL_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Senha (mínimo 8 caracteres)</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Crie uma senha forte"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {role === 'company' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Endereço completo</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Rua, número e bairro"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descrição institucional</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Apresente brevemente sua empresa aos candidatos..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Logotipo (opcional, JPG/PNG)</label>
                <label className="flex items-center gap-3 px-4 py-3 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
                  <Upload className="w-4 h-4 text-blue-700" />
                  <span className="text-xs text-slate-600">
                    {uploadingLogo ? 'Enviando...' : logoUrl ? 'Logotipo carregado com sucesso' : 'Selecionar imagem do logotipo'}
                  </span>
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleLogoChange} className="hidden" />
                </label>
              </div>
            </>
          )}

          <label className="flex items-start gap-2.5 bg-slate-50 p-3.5 rounded-lg border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={lgpdConsent}
              onChange={(e) => setLgpdConsent(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-emerald-600"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              Concordo com o tratamento dos meus dados exclusivamente para fins de recrutamento e seleção no Emprega Nova Hartz, conforme a Lei Geral de Proteção de Dados (LGPD).
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
          >
            {loading ? 'Criando conta...' : role === 'company' ? 'Cadastrar empresa' : 'Criar conta de candidato'}
          </button>

          <p className="text-center text-xs text-slate-600">
            Já possui cadastro?{' '}
            <Link to="/entrar" className="font-semibold text-blue-800 hover:underline">
              Entrar na minha conta
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await api.forgotPassword(email);
      setMessage(res.message);
      setDemoCode(res.demo_reset_code);
      setStep('reset');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao solicitar código.');
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const res = await api.resetPassword(email, code, newPassword);
      setMessage(res.message);
      setDemoCode(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao redefinir senha.');
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-xl p-7 space-y-5">
        <h1 className="text-2xl font-bold text-slate-900">Recuperar senha</h1>
        {error && <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-lg">{error}</div>}
        {message && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs p-3 rounded-lg space-y-1">
            <p>{message}</p>
            {demoCode && (
              <p className="font-mono font-bold">Código gerado: {demoCode}</p>
            )}
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail cadastrado</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none"
              />
            </div>
            <button type="submit" className="w-full py-2.5 bg-blue-800 hover:bg-blue-900 text-white text-sm font-semibold rounded-lg">
              Gerar código de recuperação
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Código de verificação</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ex.: A1B2C3D4"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nova senha (mín. 8 caracteres)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm outline-none"
              />
            </div>
            <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg">
              Redefinir senha
            </button>
          </form>
        )}

        <Link to="/entrar" className="block text-center text-xs font-medium text-blue-800 hover:underline">
          Voltar para o login
        </Link>
      </div>
    </div>
  );
}
