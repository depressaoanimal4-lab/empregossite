import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { City, JobCategory } from '../types';

export function useMeta() {
  const [cities, setCities] = useState<City[]>([]);
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [stats, setStats] = useState({
    open_jobs: 0,
    official_jobs: 0,
    approved_companies: 0,
    total_candidates: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getMeta()
      .then((res) => {
        setCities(res.cities);
        setCategories(res.categories);
        setStats(res.stats);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return { cities, categories, stats, loading };
}
