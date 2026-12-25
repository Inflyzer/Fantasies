import React, { useEffect, useRef, useState } from 'react';
import { formatVoiceDuration } from './Voice';

interface Props {
  src: string;
  compact?: boolean;
}

export default function AudioPlayer({ src, compact = false }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setPlaying(false);
    setCurrent(0);
    setDuration(0);

    const resolveDur = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
        return;
      }
      if (audio.duration === Infinity) {
        audio.currentTime = 1e6;
        const onSeeked = () => {
          audio.removeEventListener('seeked', onSeeked);
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            setDuration(audio.duration);
          }
          audio.currentTime = 0;
        };
        audio.addEventListener('seeked', onSeeked);
      }
    };

    const onTime = () => {
      setCurrent(audio.currentTime || 0);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      setPlaying(false);
      setCurrent(0);
    };
    const onPause = () => setPlaying(false);
    const onPlay = () => setPlaying(true);

    audio.addEventListener('loadedmetadata', resolveDur);
    audio.addEventListener('durationchange', resolveDur);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);

    return () => {
      audio.removeEventListener('loadedmetadata', resolveDur);
      audio.removeEventListener('durationchange', resolveDur);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
    };
  }, [src]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) audio.pause();
    else audio.play().catch(() => {});
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    const val = Number(e.target.value);
    setCurrent(val);
    if (audio && Number.isFinite(val)) {
      audio.currentTime = val;
    }
  };

  const maxVal = duration > 0 ? duration : 0;
  const pct = maxVal > 0 ? Math.min(100, (current / maxVal) * 100) : 0;

  return (
    <div className={`custom-audio ${compact ? 'is-compact' : ''}`}>
      <audio ref={audioRef} src={src} preload="metadata" />

      <button
        type="button"
        className="custom-audio-btn"
        onClick={togglePlay}
        aria-label={playing ? 'Пауза' : 'Воспроизвести'}
      >
        {playing ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="6,4 20,12 6,20" />
          </svg>
        )}
      </button>

      <div className="custom-audio-body">
        <input
          type="range"
          min={0}
          max={maxVal || 1}
          step={0.05}
          value={maxVal > 0 ? current : 0}
          disabled={maxVal === 0}
          onChange={handleSeek}
          className="custom-audio-range"
          style={{ '--audio-pct': `${pct}%` } as React.CSSProperties}
        />
        <div className="custom-audio-time">
          <span>{formatVoiceDuration(Math.floor(current))}</span>
          <span>{maxVal > 0 ? formatVoiceDuration(Math.floor(maxVal)) : '--:--'}</span>
        </div>
      </div>
    </div>
  );
}
