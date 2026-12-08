import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useMovies } from '../../hooks/useMovies';
import { LANGUAGES } from '../../data/genres';
import { isSafeUrl } from '../../utils/validators';

export default function AddMovie() {
  const { addMovie } = useMovies();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    releaseYear: 2025,
    language: 'Hindi',
    genres: 'Drama, Thriller',
    duration: 130,
    rating: '',
    posterUrl: '',
    backdropUrl: '',
    trailerUrl: '',
    videoUrl: '',
    legalWatchUrl: '',
    director: '',
    cast: '',
    licenseInformation: '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    for (const urlField of ['posterUrl', 'backdropUrl', 'trailerUrl', 'videoUrl', 'legalWatchUrl']) {
      if (form[urlField] && !isSafeUrl(form[urlField])) {
        toast.error(`Invalid or unsafe URL in ${urlField}`);
        return;
      }
    }

    await addMovie({
      ...form,
      genres: form.genres.split(',').map((g) => g.trim()).filter(Boolean),
      cast: form.cast.split(',').map((c) => c.trim()).filter(Boolean),
      rating: form.rating ? Number(form.rating) : null,
      releaseYear: Number(form.releaseYear),
      duration: Number(form.duration),
    });
    navigate('/admin/movies');
  };

  return (
    <div style={{ maxWidth: 820 }}>
      <h1 className="ss-h1" style={{ fontSize: '1.7rem', marginBottom: 18 }}>Add New Movie</h1>
      <form className="ss-panel" onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
          <label>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Title *</small>
            <input required className="ss-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Language *</small>
            <select className="ss-select" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 12 }}>
          <label>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Genres (comma-separated)</small>
            <input required className="ss-input" value={form.genres} onChange={(e) => setForm({ ...form, genres: e.target.value })} />
          </label>
          <label>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Year</small>
            <input required type="number" className="ss-input" value={form.releaseYear} onChange={(e) => setForm({ ...form, releaseYear: e.target.value })} />
          </label>
          <label>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Runtime (min)</small>
            <input required type="number" min={1} className="ss-input" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
          </label>
          <label>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Rating (optional)</small>
            <input type="number" step="0.1" min="0" max="10" className="ss-input" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} />
          </label>
        </div>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Description *</small>
          <textarea required rows={3} className="ss-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <input className="ss-input" placeholder="Director" value={form.director} onChange={(e) => setForm({ ...form, director: e.target.value })} />
          <input className="ss-input" placeholder="Cast (comma-separated)" value={form.cast} onChange={(e) => setForm({ ...form, cast: e.target.value })} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <input className="ss-input" placeholder="Poster URL (https://...)" value={form.posterUrl} onChange={(e) => setForm({ ...form, posterUrl: e.target.value })} />
          <input className="ss-input" placeholder="Backdrop URL (https://...)" value={form.backdropUrl} onChange={(e) => setForm({ ...form, backdropUrl: e.target.value })} />
          <input className="ss-input" placeholder="YouTube Embed Trailer URL" value={form.trailerUrl} onChange={(e) => setForm({ ...form, trailerUrl: e.target.value })} />
          <input className="ss-input" placeholder="Direct MP4 / HLS Video URL" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} />
          <input className="ss-input" placeholder="Legal Viewing URL" value={form.legalWatchUrl} onChange={(e) => setForm({ ...form, legalWatchUrl: e.target.value })} />
          <input className="ss-input" placeholder="License Information" value={form.licenseInformation} onChange={(e) => setForm({ ...form, licenseInformation: e.target.value })} />
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="submit" className="ss-btn ss-btn-primary">Save Movie</button>
          <button type="button" className="ss-btn" onClick={() => navigate('/admin/movies')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
