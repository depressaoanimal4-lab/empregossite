import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MapPin, Navigation, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../services/api';
import { useMeta } from '../hooks/useMeta';
import { useAuth } from '../contexts/AuthContext';
import { Job } from '../types';
import { CITY_COORDINATES, REGIONAL_CITIES } from '../utils/geo';
import { CONTRACT_TYPES, EDUCATION_LEVELS, EXPERIENCE_LEVELS } from '../utils/format';
import JobCard from '../components/JobCard';

export default function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useMeta();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [city, setCity] = useState(searchParams.get('cidade') || 'Todas');
  const [categoryId, setCategoryId] = useState(searchParams.get('category_id') || '');
  const [salaryMin, setSalaryMin] = useState(searchParams.get('salary_min') || '');
  const [contractType, setContractType] = useState(searchParams.get('contract_type') || '');
  const [educationLevel, setEducationLevel] = useState(searchParams.get('education_level') || '');
  const [experienceRequired, setExperienceRequired] = useState(searchParams.get('experience_required') || '');
  const [maxDistance, setMaxDistance] = useState(searchParams.get('max_distance_km') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'recent');
  const [hideDemo, setHideDemo] = useState(searchParams.get('hide_demo') === '1');
  const [companyId, setCompanyId] = useState(searchParams.get('company_id') || '');

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(() => {
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    return lat && lng ? { lat: Number(lat), lng: Number(lng) } : null;
  });
  const [geoNotice, setGeoNotice] = useState('');

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError('');
      try {
        // Use GPS coords if shared, or selected city coordinates when calculating proximity
        const refCoords =
          coords || (city !== 'Todas' && CITY_COORDINATES[city] ? CITY_COORDINATES[city] : null);

        const res = await api.searchJobs({
          q,
          city,
          category_id: categoryId,
          salary_min: salaryMin,
          contract_type: contractType,
          education_level: educationLevel,
          experience_required: experienceRequired,
          max_distance_km: maxDistance,
          lat: refCoords?.lat,
          lng: refCoords?.lng,
          sort,
          hide_demo: hideDemo ? '1' : undefined,
          company_id: companyId,
        });
        setJobs(res.jobs);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar vagas.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [q, city, categoryId, salaryMin, contractType, educationLevel, experienceRequired, maxDistance, sort, hideDemo, coords, companyId]);

  function handleActivateGps() {
    if (!navigator.geolocation) {
      setGeoNotice('Geolocalização não suportada neste navegador.');
      return;
    }
    setGeoNotice('Obtendo sua localização...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort('proximity');
        setGeoNotice('Localização confirmada. Resultados ordenados pela distância real.');
      },
      () => {
        setGeoNotice('Permissão negada. Escolha uma cidade de referência ao lado.');
      }
    );
  }

  function clearFilters() {
    setQ('');
    setCity('Todas');
    setCategoryId('');
    setSalaryMin('');
    setContractType('');
    setEducationLevel('');
    setExperienceRequired('');
    setMaxDistance('');
    setSort('recent');
    setHideDemo(false);
    setCompanyId('');
    setCoords(null);
    setGeoNotice('');
    setSearchParams({});
  }

  async function handleToggleFavorite(jobId: string) {
    if (!user) {
      navigate('/entrar');
      return;
    }
    try {
      const res = await api.toggleFavorite(jobId);
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, is_favorited: res.favorited } : j)));
    } catch {
      // ignore
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Buscar vagas na região</h1>
          <p className="text-sm text-slate-600 mt-1">
            Pesquise oportunidades em Nova Hartz, Araricá, Sapiranga, Parobé, Campo Bom, Igrejinha e Taquara.
          </p>
        </div>
        <button
          type="button"
          onClick={handleActivateGps}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
        >
          <Navigation className="w-3.5 h-3.5 text-blue-700" />
          Compartilhar minha localização
        </button>
      </div>

      {geoNotice && (
        <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-lg">
          {geoNotice}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-800" />
              Filtros de pesquisa
            </h2>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-slate-500 hover:text-blue-800 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Limpar
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Profissão ou palavra-chave</label>
              <div className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg bg-slate-50">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Ex.: Costureiro, Auxiliar, Caixa"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Cidade</label>
              <div className="flex items-center gap-2 px-3 py-2 border border-slate-200 rounded-lg bg-slate-50">
                <MapPin className="w-4 h-4 text-blue-700 shrink-0" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-transparent text-sm outline-none"
                >
                  <option value="Todas">Todas as 7 cidades</option>
                  {REGIONAL_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Área de atuação</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm outline-none"
              >
                <option value="">Todas as áreas</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Salário mínimo (R$)</label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={salaryMin}
                  onChange={(e) => setSalaryMin(e.target.value)}
                  placeholder="Ex.: 2000"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Contratação</label>
                <select
                  value={contractType}
                  onChange={(e) => setContractType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm outline-none"
                >
                  <option value="">Qualquer</option>
                  {CONTRACT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Escolaridade exigida</label>
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm outline-none"
              >
                <option value="">Qualquer escolaridade</option>
                {EDUCATION_LEVELS.map((ed) => (
                  <option key={ed} value={ed}>
                    {ed}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Experiência</label>
              <select
                value={experienceRequired}
                onChange={(e) => setExperienceRequired(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm outline-none"
              >
                <option value="">Qualquer nível</option>
                {EXPERIENCE_LEVELS.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Distância máxima</label>
              <select
                value={maxDistance}
                onChange={(e) => setMaxDistance(e.target.value)}
                disabled={!coords && city === 'Todas'}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-sm outline-none disabled:opacity-50"
              >
                <option value="">Sem limite de distância</option>
                <option value="5">Até 5 km</option>
                <option value="15">Até 15 km</option>
                <option value="30">Até 30 km</option>
                <option value="50">Até 50 km</option>
              </select>
              {!coords && city === 'Todas' && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Selecione uma cidade ou ative sua localização para filtrar por raio em km.
                </p>
              )}
            </div>

            <label className="flex items-center gap-2.5 pt-2 border-t border-slate-100 cursor-pointer">
              <input
                type="checkbox"
                checked={hideDemo}
                onChange={(e) => setHideDemo(e.target.checked)}
                className="w-4 h-4 accent-emerald-600 rounded"
              />
              <span className="text-xs text-slate-700 font-medium">
                Ocultar vagas de demonstração (mostrar apenas oficiais)
              </span>
            </label>
          </div>
        </aside>

        {/* Results Column */}
        <section className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600 tabular-nums">
              <strong className="text-slate-900">{jobs.length}</strong> vaga(s) encontrada(s)
            </p>
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="sort-select" className="text-xs text-slate-500">
                Ordenar por:
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 rounded-lg bg-slate-50 text-xs font-semibold text-slate-800 outline-none"
              >
                <option value="recent">Mais recentes</option>
                <option value="relevance">Relevância</option>
                <option value="proximity">Proximidade</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <h3 className="text-lg font-semibold text-slate-900">Nenhuma vaga encontrada com esses filtros</h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Tente ampliar a faixa de distância, remover alguns filtros ou selecionar "Todas as 7 cidades".
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg"
              >
                Redefinir filtros
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} onToggleFavorite={handleToggleFavorite} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
