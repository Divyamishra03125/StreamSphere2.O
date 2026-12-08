import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useMovies } from '../../hooks/useMovies';
import { LANGUAGES } from '../../data/genres';
import { isSafeUrl } from '../../utils/validators';
import EmptyState from '../../components/common/EmptyState';

export default function EditMovie() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { movies, editMovie } = useMovies();

  const existing = useMemo(() => movies.find((m) => String(m.id) === String(id)), [movies, id]);

  const [form, setForm] = useState(() =>
    existing
      ? {
          title: existing.title || '',
          description: existing.description || '',
          releaseYear: existing.releaseYear || 2024,
          language: existing.language || 'Hindi',
          genres: (existing.genres || []).join(', '),
          duration: existing.duration || 120,
          rating: existing.rating ?? '',
          posterUrl: existing.posterUrl || '',
          backdropUrl: existing.backdropUrl || '',
          trailerUrl: existing.trailerEmbedUrl || existing.trailerUrl || '',
          videoUrl: existing.videoUrl || '',
          legalWatchUrl: existing.legalWatchUrl || '',
          licenseInformation: existing.licenseInformation || '',
        }
      : null
  );

  if (!existing || !form) {
    return <EmptyState title="Movie Not Found" description="Cannot edit an unknown movie ID." />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    for (const urlField of ['posterUrl', 'backdropUrl', 'trailerUrl', 'videoUrl', 'legalWatchUrl']) {
      if (form[urlField] && !isSafeUrl(form[urlField])) {
        toast.error(`Invalid or unsafe URL in ${urlField}`);
        return;
      }
    }

    await editMovie(existing.id, {
      ...existing,
      ...form,
      genres: form.genres.split(',').map((g) => g.trim()).filter(Boolean),
      rating: form.rating !== '' ? Number(form.rating) : null,
      releaseYear: Number(form.releaseYear),
      duration: Number(form.duration),
      posterUrl: form.posterUrl || null,
      backdropUrl: form.backdropUrl || form.posterUrl || null,
      trailerUrl: form.trailerUrl || null,
      trailerEmbedUrl: form.trailerUrl?.includes('youtube.com/embed/') ? form.trailerUrl : null,
      videoUrl: form.videoUrl || null,
      legalWatchUrl: form.legalWatchUrl || null,
    });
    navigate('/admin/movies');
  };

  return (
    <div style={{ maxWidth: 820 }}>
      <h1 className="ss-h1" style={{ fontSize: '1.7rem', marginBottom: 18 }}>
        Edit: {existing.title}
      </h1>
      <form className="ss-panel" onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
          <input required className="ss-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select className="ss-select" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
            {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 12 }}>
          <input required className="ss-input" value={form.genres} onChange={(e) => setForm({ ...form, genres: e.target.value })} />
          <input required type="number" className="ss-input" value={form.releaseYear} onChange={(e) => setForm({ ...form, releaseYear: e.target.value })} />
          <input required type="number" className="ss-input" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
          <input type="number" step="0.1" min="0" max="10" className="ss-input" placeholder="Rating" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} />
        </div>

        <textarea required rows={3} className="ss-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <input className="ss-input" placeholder="Poster URL" value={form.posterUrl} onChange={(e) => setForm({ ...form, posterUrl: e.target.value })} />
          <input className="ss-input" placeholder="Backdrop URL" value={form.backdropUrl} onChange={(e) => setForm({ ...form, backdropUrl: e.target.value })} />
          <input className="ss-input" placeholder="Trailer URL" value={form.trailerUrl} onChange={(e) => setForm({ ...form, trailerUrl: e.target.value })} />
          <input className="ss-input" placeholder="Direct Video URL" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} />
          <input className="ss-input" placeholder="Legal Watch URL" value={form.legalWatchUrl} onChange={(e) => setForm({ ...form, legalWatchUrl: e.target.value })} />
          <input className="ss-input" placeholder="License Info" value={form.licenseInformation} onChange={(e) => setForm({ ...form, licenseInformation: e.target.value })} />
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="submit" className="ss-btn ss-btn-primary">Save Changes</button>
          <button type="button" className="ss-btn" onClick={() => navigate('/admin/movies')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
