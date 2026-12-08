import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useMovies } from '../../hooks/useMovies';

export default function Analytics() {
  const { movies } = useMovies();

  const langData = useMemo(() => {
    const counts = {};
    for (const m of movies) counts[m.language] = (counts[m.language] || 0) + 1;
    return Object.entries(counts)
      .map(([language, count]) => ({ language, count }))
      .sort((a, b) => b.count - a.count);
  }, [movies]);

  const availData = useMemo(() => {
    const counts = { FULL_MOVIE: 0, TRAILER_ONLY: 0, EXTERNAL_VIEWING: 0, CATALOG_ONLY: 0 };
    for (const m of movies) counts[m.availability] = (counts[m.availability] || 0) + 1;
    return [
      { status: 'Watch Now', count: counts.FULL_MOVIE },
      { status: 'Trailer Available', count: counts.TRAILER_ONLY },
      { status: 'External Viewing', count: counts.EXTERNAL_VIEWING },
      { status: 'Catalogue Only', count: counts.CATALOG_ONLY },
    ];
  }, [movies]);

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <h1 className="ss-h1" style={{ fontSize: '1.7rem' }}>Catalogue Analytics</h1>

      <section className="ss-panel">
        <h2 className="ss-h2" style={{ fontSize: '1.15rem', marginBottom: 14 }}>
          Movies by Language ({movies.length} total)
        </h2>
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={langData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="language" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: '#191B28', borderColor: '#262838', borderRadius: 10 }} />
              <Bar dataKey="count" fill="#7C3AED" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="ss-panel">
        <h2 className="ss-h2" style={{ fontSize: '1.15rem', marginBottom: 14 }}>
          Content Availability Breakdown
        </h2>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={availData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
              <XAxis dataKey="status" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: '#191B28', borderColor: '#262838', borderRadius: 10 }} />
              <Bar dataKey="count" fill="#06B6D4" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
