import React from 'react';
import { ShieldCheck, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import VerdictInsight from './VerdictInsight';

export default function VerdictCard({ verdict, movie }) {
  if (!verdict) return null;

  const sourceLabel =
    verdict.sourceType === 'AI_GENERATED'
      ? 'AI Generated'
      : verdict.sourceType === 'EDITORIAL'
        ? 'Editorial Sample Verdict'
        : 'Demo Metadata Verdict';

  const isSeries = verdict.contentType === 'SERIES' || movie?.contentType === 'SERIES';

  return (
    <section className="ss-panel" style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {verdict.spoilerFree && (
            <span className="ss-badge ss-badge-success">
              <ShieldCheck size={13} /> Spoiler-Free
            </span>
          )}
          <span className="ss-badge ss-badge-cyan">{sourceLabel}</span>
          <span className="ss-badge ss-badge-purple">{isSeries ? 'Web Series' : 'Movie'}</span>
        </div>
        {movie && <small style={{ color: 'var(--text-muted)' }}>{movie.title} ({movie.releaseYear})</small>}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
          gap: 12,
        }}
      >
        <VerdictInsight label="Storytelling" value={verdict.storytelling} tone="purple" />
        <VerdictInsight label="Pacing" value={verdict.pacing} tone="cyan" />
        <VerdictInsight label="Atmosphere" value={verdict.atmosphere} />
        <VerdictInsight label="Story Complexity" value={verdict.storyComplexity} tone="purple" />
        <VerdictInsight label="Suspense Level" value={verdict.suspenseLevel} tone="cyan" />
        <VerdictInsight label="Emotional Tone" value={verdict.emotionalTone} />

        {isSeries && (
          <>
            <VerdictInsight label="Narrative Consistency" value={verdict.narrativeConsistency} tone="purple" />
            <VerdictInsight label="Episode Pacing" value={verdict.episodePacing} tone="cyan" />
            <VerdictInsight label="Viewing Commitment" value={verdict.viewingCommitment} />
            <VerdictInsight label="Series Status" value={verdict.seriesStatus} tone="cyan" />
          </>
        )}
      </div>

      <div>
        <strong style={{ display: 'block', marginBottom: 8 }}>Best Suited For</strong>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(verdict.suitableFor || []).map((aud) => (
            <span key={aud} className="ss-badge ss-badge-purple" style={{ padding: '6px 12px', fontSize: '0.82rem' }}>
              {aud}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        <div className="ss-card-surface" style={{ padding: 16 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, color: '#22C55E' }}>
            <CheckCircle2 size={16} /> Strengths
          </strong>
          <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', display: 'grid', gap: 6 }}>
            {(verdict.strengths || []).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="ss-card-surface" style={{ padding: 16 }}>
          <strong style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, color: '#F59E0B' }}>
            <AlertCircle size={16} /> Possible Limitations
          </strong>
          <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', display: 'grid', gap: 6 }}>
            {(verdict.limitations || []).map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      </div>

      <div
        style={{
          padding: 18,
          borderRadius: 14,
          background: 'rgba(124, 58, 237, 0.14)',
          border: '1px solid rgba(124, 58, 237, 0.38)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, color: 'var(--cyan-bright)', fontWeight: 700 }}>
          <Sparkles size={16} /> Final Verdict
        </div>
        <p style={{ margin: 0, fontSize: '1rem', lineHeight: 1.6 }}>{verdict.finalVerdict}</p>
      </div>
    </section>
  );
}
