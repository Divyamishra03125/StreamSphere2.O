import React from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import QualitySelector from './QualitySelector';
import SubtitleSelector from './SubtitleSelector';
import { formatTimeSeconds } from '../../utils/formatters';

export default function PlayerControls({
  playing,
  currentTime,
  duration,
  volume,
  muted,
  playbackRate,
  isFullscreen,
  qualities,
  selectedQuality,
  subtitles,
  selectedSubtitle,
  pipSupported,
  visible,
  onTogglePlay,
  onSeek,
  onSeekDelta,
  onVolumeChange,
  onToggleMute,
  onPlaybackRateChange,
  onQualityChange,
  onSubtitleChange,
  onTogglePiP,
  onToggleFullscreen,
}) {
  return (
    <div
      className="ss-player-controls"
      style={{
        opacity: visible ? 1 : 0.08,
        transition: 'opacity 220ms ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', minWidth: 44 }}>
          {formatTimeSeconds(currentTime)}
        </span>
        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.1}
          value={currentTime}
          aria-label="Seek timeline"
          className="ss-range"
          onChange={(e) => onSeek(Number(e.target.value))}
        />
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', minWidth: 44 }}>
          {formatTimeSeconds(duration)}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="ss-btn ss-btn-primary ss-btn-sm"
            onClick={onTogglePlay}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
            {playing ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            className="ss-btn ss-btn-sm ss-btn-ghost"
            onClick={() => onSeekDelta(-10)}
            aria-label="Rewind 10 seconds"
            title="Rewind 10s (Left Arrow)"
          >
            <RotateCcw size={15} />
          </button>

          <button
            type="button"
            className="ss-btn ss-btn-sm ss-btn-ghost"
            onClick={() => onSeekDelta(10)}
            aria-label="Forward 10 seconds"
            title="Forward 10s (Right Arrow)"
          >
            <RotateCw size={15} />
          </button>

          <button
            type="button"
            className="ss-btn ss-btn-sm ss-btn-ghost"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            aria-label="Volume"
            style={{ width: 82, accentColor: '#7C3AED' }}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Speed</span>
            <select
              aria-label="Playback speed"
              className="ss-select"
              style={{ width: 'auto', padding: '5px 8px', fontSize: '0.82rem' }}
              value={playbackRate}
              onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
            >
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((r) => (
                <option key={r} value={r}>
                  {r}x
                </option>
              ))}
            </select>
          </label>

          <QualitySelector
            qualities={qualities}
            selected={selectedQuality}
            onChange={onQualityChange}
          />

          <SubtitleSelector
            tracks={subtitles}
            selected={selectedSubtitle}
            onChange={onSubtitleChange}
          />

          {pipSupported && (
            <button
              type="button"
              className="ss-btn ss-btn-sm ss-btn-ghost"
              onClick={onTogglePiP}
              aria-label="Picture in Picture"
              title="Picture-in-Picture"
            >
              <PictureInPicture2 size={15} />
            </button>
          )}

          <button
            type="button"
            className="ss-btn ss-btn-sm ss-btn-ghost"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            title="Fullscreen (F)"
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </div>
    </div>
  );
}
