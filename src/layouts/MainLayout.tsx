import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, User, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { REGIONAL_CITIES } from '../utils/geo';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, unreadNotifications, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    setAccountOpen(false);
    setMobileOpen(false);
    navigate('/');
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
      isActive
        ? 'text-blue-800 border-b-2 border-emerald-600'
        : 'text-slate-600 hover:text-blue-800'
    }`;

  // Build role-adapted primary navigation links (max 5 clean single-line links in Top Bar)
  const navItems: Array<{ to: string; label: string }> = [
    { to: '/', label: 'Início' },
    { to: '/vagas', label: 'Buscar vagas' },
  ];

  if (!user) {
    navItems.push({ to: '/cadastro?tipo=company', label: 'Área das empresas' });
  } else if (user.role === 'candidate') {
    navItems.push(
      { to: '/meu-perfil', label: 'Meu perfil' },
      { to: '/painel', label: 'Meu painel' },
      { to: '/minhas-candidaturas', label: 'Minhas candidaturas' }
    );
  } else if (user.role === 'company') {
    navItems.push(
      { to: '/empresa', label: 'Área das empresas' },
      { to: '/empresa?tab=nova-vaga', label: 'Publicar vaga' }
    );
  } else if (user.role === 'admin') {
    navItems.push({ to: '/admin', label: 'Administração' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Clean single-line brand wordmark */}
          <Link
            to="/"
            className="text-lg font-extrabold tracking-tight text-blue-900 whitespace-nowrap shrink-0"
          >
            Emprega <span className="text-emerald-600">Nova Hartz</span>
          </Link>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass} end={item.to === '/'}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Single primary action or authenticated account menu */}
          <div className="hidden lg:flex items-center gap-3 shrink-0 relative">
            {!user ? (
              <Link
                to="/entrar"
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Entrar / Cadastrar
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to={
                    user.role === 'candidate'
                      ? '/painel?tab=notificacoes'
                      : user.role === 'company'
                      ? '/empresa?tab=notificacoes'
                      : '/admin'
                  }
                  aria-label="Notificações"
                  className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-blue-800 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                <button
                  type="button"
                  onClick={() => setAccountOpen((o) => !o)}
                  className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="w-3.5 h-3.5 text-blue-800" />
                  <span className="max-w-36 truncate">{user.full_name}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </button>

                {accountOpen && (
                  <div
                    onMouseLeave={() => setAccountOpen(false)}
                    className="absolute right-0 top-12 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50"
                  >
                    <Link
                      to="/meu-perfil"
                      onClick={() => setAccountOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                    >
                      Meu perfil
                    </Link>
                    {user.role === 'candidate' && (
                      <>
                        <Link
                          to="/meu-curriculo"
                          onClick={() => setAccountOpen(false)}
                          className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                        >
                          Meu currículo
                        </Link>
                        <Link
                          to="/minhas-candidaturas"
                          onClick={() => setAccountOpen(false)}
                          className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                        >
                          Minhas candidaturas
                        </Link>
                        <Link
                          to="/vagas-favoritas"
                          onClick={() => setAccountOpen(false)}
                          className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                        >
                          Vagas favoritas
                        </Link>
                      </>
                    )}
                    {user.role === 'company' && (
                      <Link
                        to="/empresa"
                        onClick={() => setAccountOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                      >
                        Painel da empresa
                      </Link>
                    )}
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountOpen(false)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                      >
                        Painel administrativo
                      </Link>
                    )}
                    <Link
                      to="/minha-conta"
                      onClick={() => setAccountOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-blue-800"
                    >
                      Minha conta
                    </Link>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-rose-700 hover:bg-rose-50 flex items-center gap-2"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sair da conta
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Abrir menu"
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
              Início
            </Link>
            <Link to="/vagas" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
              Buscar vagas
            </Link>
            {!user ? (
              <>
                <Link to="/cadastro?tipo=company" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                  Área das empresas
                </Link>
                <div className="pt-2 flex gap-2">
                  <Link
                    to="/entrar"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 text-sm font-semibold text-blue-900 border border-slate-200 rounded-lg"
                  >
                    Entrar
                  </Link>
                  <Link
                    to="/cadastro"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg"
                  >
                    Cadastrar
                  </Link>
                </div>
              </>
            ) : (
              <>
                {user.role === 'candidate' && (
                  <>
                    <Link to="/painel" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                      Meu painel
                    </Link>
                    <Link to="/meu-curriculo" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                      Meu currículo
                    </Link>
                    <Link to="/minhas-candidaturas" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                      Minhas candidaturas
                    </Link>
                    <Link to="/vagas-favoritas" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                      Vagas favoritas
                    </Link>
                  </>
                )}
                {user.role === 'company' && (
                  <Link to="/empresa" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                    Área das empresas
                  </Link>
                )}
                {user.role === 'admin' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                    Administração
                  </Link>
                )}
                <Link to="/meu-perfil" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                  Meu perfil
                </Link>
                <Link to="/minha-conta" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium text-slate-800">
                  Minha conta
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left py-2 text-sm font-semibold text-rose-700"
                >
                  Sair da conta
                </button>
              </>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-slate-900 text-slate-300 mt-16 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="text-lg font-extrabold text-white">
              Emprega <span className="text-emerald-400">Nova Hartz</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Portal regional de empregos dedicado a aproximar trabalhadores e empresas de Nova Hartz – RS e todo o Vale do Paranhana e Sinos.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-white">Cidades atendidas</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              {REGIONAL_CITIES.join(' · ')}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-white">Acesso rápido</h3>
            <div className="flex flex-col gap-1.5 text-sm text-slate-400">
              <Link to="/vagas" className="hover:text-white transition-colors">Buscar oportunidades</Link>
              <Link to="/cadastro?tipo=candidate" className="hover:text-white transition-colors">Cadastrar currículo</Link>
              <Link to="/cadastro?tipo=company" className="hover:text-white transition-colors">Anunciar vagas</Link>
              <Link to="/minha-conta" className="hover:text-white transition-colors">Privacidade e LGPD</Link>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-800 py-5 text-center text-xs text-slate-500 px-4">
          © {new Date().getFullYear()} Emprega Nova Hartz — Rio Grande do Sul. Dados tratados em conformidade com a LGPD.
        </div>
      </footer>
    </div>
  );
}
