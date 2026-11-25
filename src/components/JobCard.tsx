import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, Heart, MapPin, Navigation } from 'lucide-react';
import { Job } from '../types';
import { formatCurrencyBRL, formatDateBR } from '../utils/format';

interface JobCardProps {
  job: Job;
  onToggleFavorite?: (jobId: string) => void;
  showMatchReasons?: boolean;
}

export default function JobCard({ job, onToggleFavorite, showMatchReasons }: JobCardProps) {
  const salaryText =
    job.salary_display ||
    (job.salary_min && job.salary_max
      ? `${formatCurrencyBRL(job.salary_min)} - ${formatCurrencyBRL(job.salary_max)}`
      : job.salary_min
      ? `A partir de ${formatCurrencyBRL(job.salary_min)}`
      : 'Salário a combinar');

  return (
    <article className="group bg-white border border-slate-200 rounded-xl p-6 transition-all duration-150 hover:border-blue-300 hover:shadow-sm flex flex-col justify-between gap-5">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {job.company_logo ? (
              <img
                src={job.company_logo}
                alt={`Logotipo de ${job.company_name || 'empresa'}`}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0 bg-slate-50"
              />
            ) : (
              <div className="w-11 h-11 rounded-lg bg-blue-50 border border-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
            )}

            <div className="min-w-0">
              <Link
                to={`/vagas/${job.id}`}
                className="block text-lg font-semibold text-slate-900 group-hover:text-blue-800 transition-colors truncate"
              >
                {job.title}
              </Link>
              <p className="text-sm text-slate-600 truncate">
                {job.company_name || 'Empresa contratante'}
                {job.is_demo === 1 && (
                  <span className="text-amber-700 font-medium"> · Exemplo de demonstração</span>
                )}
              </p>
            </div>
          </div>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(job.id)}
              aria-label={job.is_favorited ? 'Remover dos favoritos' : 'Salvar vaga nos favoritos'}
              className={`p-2 rounded-lg border transition-colors shrink-0 ${
                job.is_favorited
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700 hover:border-slate-300'
              }`}
            >
              <Heart className={`w-4 h-4 ${job.is_favorited ? 'fill-emerald-600' : ''}`} />
            </button>
          )}
        </div>

        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{job.description}</p>

        {showMatchReasons && job.match_reasons && job.match_reasons.length > 0 && (
          <p className="text-xs font-medium text-emerald-800">
            Compatível: {job.match_reasons.join(' · ')}
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
            <MapPin className="w-3.5 h-3.5 text-blue-700" />
            {job.city}
          </span>
          {typeof job.distance_km === 'number' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-700 font-medium tabular-nums">
                <Navigation className="w-3 h-3" />
                {job.distance_km} km
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{job.contract_type}</span>
          <span aria-hidden="true">·</span>
          <span className="font-medium text-slate-800 tabular-nums">{salaryText}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatDateBR(job.created_at)}</span>
        </div>

        <Link
          to={`/vagas/${job.id}`}
          className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Ver vaga
        </Link>
      </div>
    </article>
  );
}
