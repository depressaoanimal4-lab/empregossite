import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, FileText, MapPin, Navigation, Search } from 'lucide-react';
import { api } from '../services/api';
import { useMeta } from '../hooks/useMeta';
import { useAuth } from '../contexts/AuthContext';
import { Company, Job } from '../types';
import { CITY_COORDINATES, REGIONAL_CITIES } from '../utils/geo';
import JobCard from '../components/JobCard';

export default function Home() {
  const { stats } = useMeta();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [city, setCity] = useState('Nova Hartz');
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
  const [nearbyJobs, setNearbyJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [geoStatus, setGeoStatus] = useState<string>('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    async function loadHome() {
      setLoading(true);
      try {
        const refCoords = coords || CITY_COORDINATES[city] || CITY_COORDINATES['Nova Hartz'];
        const [jobsRes, nearbyRes, compRes] = await Promise.all([
          api.searchJobs({ sort: 'recent' }),
          api.searchJobs({ sort: 'proximity', lat: refCoords.lat, lng: refCoords.lng }),
          api.getCompanies(),
        ]);
        setRecentJobs(jobsRes.jobs.slice(0, 6));
        setNearbyJobs(nearbyRes.jobs.slice(0, 4));
        setCompanies(compRes.companies.slice(0, 6));
      } catch {
        // handled silently via empty states
      } finally {
        setLoading(false);
      }
    }
    loadHome();
  }, [coords, city]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (query.trim()) sp.set('q', query.trim());
    if (city) sp.set('cidade', city);
    if (coords) {
      sp.set('lat', String(coords.lat));
      sp.set('lng', String(coords.lng));
    }
    navigate(`/vagas?${sp.toString()}`);
  }

  function handleUseGeolocation() {
    if (!navigator.geolocation) {
      setGeoStatus('Seu navegador não suporta geolocalização.');
      return;
    }
    setGeoStatus('Obtendo localização...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoStatus('Localização ativada para ordenar vagas próximas.');
      },
      () => {
        setGeoStatus('Não foi possível acessar sua localização. Usaremos a cidade selecionada.');
      }
    );
  }

  async function handleToggleFavorite(jobId: string) {
    if (!user) {
      navigate('/entrar');
      return;
    }
    try {
      const res = await api.toggleFavorite(jobId);
      setRecentJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, is_favorited: res.favorited } : j)));
      setNearbyJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, is_favorited: res.favorited } : j)));
    } catch {
      // ignore
    }
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-blue-950 text-white overflow-hidden">
        <img
          src="/src/assets/images/hero_nova_hartz_region_1795001086056.jpg"
          alt="Vista regional de Nova Hartz e polo comercial do Vale do Paranhana"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-blue-950/95 via-blue-950/85 to-blue-900/70" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-3xl space-y-5">
            <p className="text-sm font-medium text-emerald-300">
              Nova Hartz – RS e Vale do Paranhana e Sinos
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
              Encontre oportunidades reais em Nova Hartz e região
            </h1>
            <p className="text-base sm:text-lg text-blue-100 leading-relaxed max-w-2xl">
              Conectamos trabalhadores locais e empresas que contratam em Nova Hartz, Araricá, Sapiranga, Parobé, Campo Bom, Igrejinha e Taquara.
            </p>
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSearch}
            className="mt-8 bg-white rounded-xl p-3 shadow-lg max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-2.5 text-slate-900"
          >
            <div className="md:col-span-5 flex items-center gap-2.5 px-3 py-2 bg-slate-50 rounded-lg border border-slate-200">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cargo, profissão ou palavra-chave"
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="md:col-span-4 flex items-center gap-2.5 px-3 py-2 bg-slate-50 rounded-lg border border-slate-200">
              <MapPin className="w-4 h-4 text-blue-700 shrink-0" />
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Selecione a cidade"
                className="w-full bg-transparent text-sm outline-none text-slate-800"
              >
                <option value="Todas">Todas as cidades</option>
                {REGIONAL_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="md:col-span-3 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              Encontrar vagas
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-blue-100">
            <button
              type="button"
              onClick={handleUseGeolocation}
              className="inline-flex items-center gap-1.5 hover:text-white underline underline-offset-4"
            >
              <Navigation className="w-3.5 h-3.5 text-emerald-400" />
              Usar minha localização para calcular distâncias
            </button>
            {geoStatus && <span className="text-emerald-300">{geoStatus}</span>}
          </div>
        </div>
      </section>

      {/* Regional Metrics Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <p className="text-2xl font-bold text-blue-900 tabular-nums">{stats.open_jobs}</p>
            <p className="text-xs text-slate-500 mt-0.5">Vagas abertas no portal</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-blue-900 tabular-nums">{stats.approved_companies}</p>
            <p className="text-xs text-slate-500 mt-0.5">Empresas cadastradas</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-blue-900 tabular-nums">7 cidades</p>
            <p className="text-xs text-slate-500 mt-0.5">Cobertura regional no RS</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-emerald-700 tabular-nums">{stats.total_candidates}</p>
            <p className="text-xs text-slate-500 mt-0.5">Profissionais cadastrados</p>
          </div>
        </div>
      </section>

      {/* Recent Jobs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Vagas recentes na região</h2>
            <p className="text-sm text-slate-600 mt-1">
              Oportunidades publicadas por empresas locais e exemplos identificados como demonstração.
            </p>
          </div>
          <Link
            to="/vagas"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950"
          >
            Ver todas as vagas
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : recentJobs.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <p className="text-slate-700 font-medium">Ainda não há vagas publicadas no momento.</p>
            <Link
              to="/cadastro?tipo=company"
              className="inline-flex px-4 py-2 text-sm font-semibold text-white bg-emerald-600 rounded-lg"
            >
              Publicar primeira vaga
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {recentJobs.map((job) => (
              <JobCard key={job.id} job={job} onToggleFavorite={handleToggleFavorite} />
            ))}
          </div>
        )}
      </section>

      {/* Nearby Jobs */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Vagas próximas {coords ? 'à sua localização' : `de ${city === 'Todas' ? 'Nova Hartz' : city}`}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Distâncias calculadas com base em coordenadas verificadas das cidades e empresas.
              </p>
            </div>
            <Link
              to="/vagas?sort=proximity"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Ordenar por distância
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {nearbyJobs.map((job) => (
              <JobCard key={job.id} job={job} onToggleFavorite={handleToggleFavorite} />
            ))}
          </div>
        </div>
      </section>

      {/* Registered Companies */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Empresas cadastradas</h2>
          <p className="text-sm text-slate-600 mt-1">
            Indústrias, comércios, supermercados e prestadores de serviço da região.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {companies.map((comp) => (
            <Link
              key={comp.id}
              to={`/vagas?company_id=${comp.id}`}
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors flex items-start gap-4"
            >
              {comp.logo_url ? (
                <img
                  src={comp.logo_url}
                  alt={comp.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-800 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="font-semibold text-slate-900 truncate">{comp.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {comp.city} · {comp.sector || 'Geral'}
                </p>
                <p className="text-xs font-medium text-emerald-700 mt-2 tabular-nums">
                  {comp.active_jobs_count || 0} vaga(s) aberta(s)
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Dual Value CTAs (Candidates & Companies) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-5 items-stretch">
          <div className="sm:col-span-2 bg-slate-100 min-h-48">
            <img
              src="/src/assets/images/candidate_office_team_1795001087170.jpg"
              alt="Profissionais em escritório regional"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="sm:col-span-3 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                <FileText className="w-4 h-4" />
                Para Candidatos
              </div>
              <h3 className="text-xl font-bold text-slate-900">Cadastre seu currículo completo</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Adicione experiências, cursos, anexe seu PDF e escolha exatamente quais dados ficam visíveis às empresas.
              </p>
            </div>
            <div>
              <Link
                to={user?.role === 'candidate' ? '/meu-curriculo' : '/cadastro?tipo=candidate'}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg transition-colors"
              >
                {user?.role === 'candidate' ? 'Editar meu currículo' : 'Cadastrar currículo'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-5 items-stretch">
          <div className="sm:col-span-2 bg-slate-100 min-h-48">
            <img
              src="/src/assets/images/company_workshop_industry_1795001086645.jpg"
              alt="Indústria e produção regional"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="sm:col-span-3 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Building2 className="w-4 h-4" />
                Para Empresas
              </div>
              <h3 className="text-xl font-bold text-slate-900">Anuncie suas vagas gratuitamente</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Receba candidaturas organizadas, consulte currículos autorizados e gerencie o processo seletivo pelo painel empresarial.
              </p>
            </div>
            <div>
              <Link
                to={user?.role === 'company' ? '/empresa' : '/cadastro?tipo=company'}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
              >
                {user?.role === 'company' ? 'Acessar painel da empresa' : 'Cadastrar empresa e anunciar'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
