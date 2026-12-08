import React, { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { AlertTriangle, Loader2, RotateCcw } from 'lucide-react';
import PlayerControls from './PlayerControls';
import { classifyVideoSource, isDirectHtml5Playable, SOURCE_TYPES } from '../../utils/videoSourceValidator';

export default function VideoPlayer({
  movie,
  initialTime = 0,
  onProgress,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const hideTimerRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const [hlsLevels, setHlsLevels] = useState([]);
  const [selectedQuality, setSelectedQuality] = useState(
    movie?.videoQualities?.[0] || ''
  );
  const [selectedSubtitle, setSelectedSubtitle] = useState('off');

  const sourceUrl = movie?.videoUrl || movie?.fullMovieUrl;
  const sourceType = classifyVideoSource(sourceUrl);
  const isPlayable = isDirectHtml5Playable(sourceUrl);

  const availableQualities =
    hlsLevels.length > 0
      ? ['Auto', ...hlsLevels.map((l) => `${l.height}p`)]
      : movie?.videoQualities || [];

  const bumpControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (playing) {
      hideTimerRef.current = setTimeout(() => setControlsVisible(false), 2600);
    }
  }, [playing]);

  useEffect(() => () => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isPlayable) {
      if (!isPlayable) {
        setErrorMsg('No direct HTML5 playable video source (MP4, WebM, or HLS) is attached to this title.');
      }
      return undefined;
    }

    setErrorMsg(null);
    setHlsLevels([]);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (sourceType === SOURCE_TYPES.HLS && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(sourceUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        setHlsLevels(data.levels || []);
        setSelectedQuality('Auto');
      });

      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          setErrorMsg('HLS stream failed to load. Check your connection or retry.');
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }

    video.src = sourceUrl;
    return undefined;
  }, [sourceUrl, sourceType, isPlayable, retryCount]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {
        setErrorMsg('Playback blocked by browser or unavailable stream. Click Retry to try again.');
      });
    } else {
      v.pause();
    }
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }, []);

  const seekTo = useCallback((t) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(v.duration || 0, t));
    v.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const seekDelta = useCallback((delta) => {
    const v = videoRef.current;
    if (!v) return;
    seekTo(v.currentTime + delta);
  }, [seekTo]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const v = videoRef.current;
    if (!v || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await v.requestPictureInPicture();
      }
    } catch {
      // Ignore PiP failure
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      const key = e.key.toLowerCase();
      if (key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (key === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (key === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekDelta(10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekDelta(-10);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const v = videoRef.current;
        if (v) {
          v.volume = Math.min(1, v.volume + 0.1);
          setVolume(v.volume);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const v = videoRef.current;
        if (v) {
          v.volume = Math.max(0, v.volume - 0.1);
          setVolume(v.volume);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, toggleFullscreen, toggleMute, seekDelta]);

  const handleQualityChange = (q) => {
    setSelectedQuality(q);
    if (hlsRef.current) {
      if (q === 'Auto') {
        hlsRef.current.currentLevel = -1;
      } else {
        const idx = hlsLevels.findIndex((l) => `${l.height}p` === q);
        if (idx >= 0) hlsRef.current.currentLevel = idx;
      }
    }
  };

  const handleSubtitleChange = (trackVal) => {
    setSelectedSubtitle(trackVal);
    const v = videoRef.current;
    if (!v) return;
    for (let i = 0; i < v.textTracks.length; i += 1) {
      v.textTracks[i].mode = v.textTracks[i].label === trackVal ? 'showing' : 'hidden';
    }
  };

  return (
    <div
      ref={containerRef}
      className="ss-player-shell"
      onMouseMove={bumpControls}
      onTouchStart={bumpControls}
    >
      <div style={{ position: 'relative', background: '#000' }}>
        <video
          ref={videoRef}
          className="ss-player-video"
          playsInline
          preload="metadata"
          poster={movie?.backdropUrl || movie?.posterUrl || undefined}
          onClick={togglePlay}
          onPlay={() => {
            setPlaying(true);
            setBuffering(false);
          }}
          onPause={() => {
            setPlaying(false);
            setControlsVisible(true);
          }}
          onWaiting={() => setBuffering(true)}
          onCanPlay={() => setBuffering(false)}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            setDuration(v.duration || 0);
            if (initialTime > 2 && initialTime < (v.duration || 0) - 3) {
              v.currentTime = initialTime;
              setCurrentTime(initialTime);
            }
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            setCurrentTime(v.currentTime);
            onProgress?.(v.currentTime, v.duration || 0);
          }}
          onError={() =>
            setErrorMsg('Unable to stream this video source. The host may be temporarily unreachable.')
          }
        >
          {(movie?.subtitles || []).map((sub) => (
            <track
              key={sub.label}
              kind="subtitles"
              label={sub.label}
              srcLang={sub.lang}
              src={sub.src || ''}
            />
          ))}
        </video>

        {buffering && !errorMsg && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              pointerEvents: 'none',
            }}
          >
            <Loader2 size={40} color="#7C3AED" className="ss-pulse-dot" />
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(8, 9, 16, 0.92)',
              display: 'grid',
              placeItems: 'center',
              padding: 24,
              textAlign: 'center',
            }}
          >
            <div style={{ maxWidth: 460 }}>
              <AlertTriangle size={36} color="#F59E0B" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ margin: '0 0 8px' }}>Playback Unavailable</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>{errorMsg}</p>
              {isPlayable && (
                <button
                  type="button"
                  className="ss-btn ss-btn-primary ss-btn-sm"
                  onClick={() => setRetryCount((c) => c + 1)}
                >
                  <RotateCcw size={14} /> Retry Stream
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <PlayerControls
        playing={playing}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        muted={muted}
        playbackRate={playbackRate}
        isFullscreen={isFullscreen}
        qualities={availableQualities}
        selectedQuality={selectedQuality}
        subtitles={movie?.subtitles || []}
        selectedSubtitle={selectedSubtitle}
        pipSupported={Boolean(typeof document !== 'undefined' && document.pictureInPictureEnabled)}
        visible={controlsVisible || !playing}
        onTogglePlay={togglePlay}
        onSeek={seekTo}
        onSeekDelta={seekDelta}
        onVolumeChange={(vol) => {
          setVolume(vol);
          setMuted(vol === 0);
          if (videoRef.current) {
            videoRef.current.volume = vol;
            videoRef.current.muted = vol === 0;
          }
        }}
        onToggleMute={toggleMute}
        onPlaybackRateChange={(rate) => {
          setPlaybackRate(rate);
          if (videoRef.current) videoRef.current.playbackRate = rate;
        }}
        onQualityChange={handleQualityChange}
        onSubtitleChange={handleSubtitleChange}
        onTogglePiP={togglePiP}
        onToggleFullscreen={toggleFullscreen}
      />
    </div>
  );
}
