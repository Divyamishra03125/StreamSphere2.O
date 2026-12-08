import React, { useState } from 'react';
import { Upload, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMovies } from '../../hooks/useMovies';
import { api, isLiveModeConfigured } from '../../services/api';

function parseSimpleCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim());
    const row = {};
    headers.forEach((h, i) => {
      row[h] = cols[i] || '';
    });
    return row;
  });
}

export default function BulkImport() {
  const { bulkImportMovies } = useMovies();
  const [preview, setPreview] = useState([]);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);
  const liveMode = isLiveModeConfigured();

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSummary(null);

    try {
      const text = await file.text();
      let parsed = [];
      if (file.name.endsWith('.json')) {
        const json = JSON.parse(text);
        parsed = Array.isArray(json) ? json : [];
      } else if (file.name.endsWith('.csv')) {
        parsed = parseSimpleCsv(text);
      } else {
        throw new Error('Please upload a .json or .csv file');
      }
      setPreview(parsed);
    } catch (err) {
      setError(err?.message || 'Unable to parse file');
      setPreview([]);
    }
  };

  return (
    <div style={{ maxWidth: 820, display: 'grid', gap: 18 }}>
      <div>
        <h1 className="ss-h1" style={{ fontSize: '1.7rem', marginBottom: 6 }}>Bulk Import Movies &amp; Catalogue Sync</h1>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          Import movie entries from JSON or CSV files with automatic normalization and duplicate detection, or trigger backend catalogue enrichment.
        </p>
      </div>

      {liveMode && (
        <section className="ss-panel" style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ss-btn ss-btn-primary ss-btn-sm"
              disabled={syncing}
              onClick={async () => {
                setSyncing(true);
                try {
                  const res = await api.post('/admin/catalogue/sync');
                  setSyncResult(res.data?.data || res.data);
                  toast.success('Backend catalogue sync completed.');
                } catch {
                  toast.error('Catalogue sync failed.');
                } finally {
                  setSyncing(false);
                }
              }}
            >
              <RefreshCw size={14} /> {syncing ? 'Syncing...' : 'Sync Bundled PostgreSQL Catalogue'}
            </button>
            <button
              type="button"
              className="ss-btn ss-btn-secondary ss-btn-sm"
              disabled={syncing}
              onClick={async () => {
                setSyncing(true);
                try {
                  const res = await api.post('/admin/catalogue/retry-enrichment', null, { params: { limit: 25 } });
                  setSyncResult(res.data?.data || res.data);
                  toast.success('Metadata cleanup & retry completed.');
                } catch {
                  toast.error('Metadata retry failed.');
                } finally {
                  setSyncing(false);
                }
              }}
            >
              Retry Metadata Enrichment
            </button>
          </div>
          {syncResult && (
            <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              {syncResult.message || `Status: ${syncResult.status || 'COMPLETED'} · Updated: ${syncResult.updatedCount ?? syncResult.enrichedContents ?? 0}`}
            </div>
          )}
        </section>
      )}

      <section className="ss-panel" style={{ display: 'grid', gap: 14 }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
          <Upload size={18} color="#06B6D4" />
          <input type="file" accept=".json,.csv" onChange={handleFile} />
        </label>

        {error && (
          <div style={{ display: 'flex', gap: 8, color: '#fecaca', alignItems: 'center' }}>
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {preview.length > 0 && (
          <div>
            <p style={{ margin: '0 0 10px' }}>
              Parsed <strong>{preview.length}</strong> records. Preview (first 5):
            </p>
            <div style={{ display: 'grid', gap: 6, marginBottom: 14 }}>
              {preview.slice(0, 5).map((r, i) => (
                <div key={i} className="ss-card-surface" style={{ padding: '8px 12px', fontSize: '0.85rem' }}>
                  {r.title || 'Untitled'} · {r.language || 'Hindi'} · {r.releaseYear || r.year || '—'}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="ss-btn ss-btn-primary"
              onClick={() => setSummary(bulkImportMovies(preview))}
            >
              Confirm Import
            </button>
          </div>
        )}

        {summary && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#22C55E' }}>
            <CheckCircle2 size={18} />
            <span>
              Import finished: {summary.added} added, {summary.skipped} duplicates skipped.
            </span>
          </div>
        )}
      </section>
    </div>
  );
}
