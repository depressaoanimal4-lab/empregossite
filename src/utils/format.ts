import { ApplicationStatus } from '../types';

export function formatDateBR(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const normalized = dateStr.includes('T') ? dateStr : dateStr.replace(' ', 'T') + (dateStr.length === 10 ? 'T12:00:00' : 'Z');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatCurrencyBRL(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'A combinar';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function getApplicationStatusInfo(status: ApplicationStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'enviada':
      return { label: 'Candidatura enviada', className: 'text-slate-700 bg-slate-100 border-slate-200' };
    case 'em_analise':
      return { label: 'Em análise pelo RH', className: 'text-blue-800 bg-blue-50 border-blue-200' };
    case 'entrevista':
      return { label: 'Convocado para entrevista', className: 'text-emerald-800 bg-emerald-50 border-emerald-200' };
    case 'aprovada':
      return { label: 'Aprovado no processo', className: 'text-emerald-900 bg-emerald-100 border-emerald-300' };
    case 'recusada':
      return { label: 'Processo encerrado', className: 'text-rose-800 bg-rose-50 border-rose-200' };
    default:
      return { label: status, className: 'text-slate-700 bg-slate-100 border-slate-200' };
  }
}

export const CONTRACT_TYPES = ['CLT', 'Temporário', 'Estágio', 'Jovem Aprendiz', 'PJ', 'Freelancer'];

export const EDUCATION_LEVELS = [
  'Ensino Fundamental Incompleto',
  'Ensino Fundamental Completo',
  'Ensino Médio Incompleto',
  'Ensino Médio Completo',
  'Ensino Técnico',
  'Ensino Superior Incompleto',
  'Ensino Superior Completo',
  'Pós-graduação / MBA',
];

export const EXPERIENCE_LEVELS = [
  'Sem experiência',
  'Até 1 ano',
  '1 a 2 anos',
  '3 a 5 anos',
  'Mais de 5 anos',
];
