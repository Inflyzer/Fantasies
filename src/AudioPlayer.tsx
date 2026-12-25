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
    setPlaying(false);
    setCurrent(0);
    setDuration(0);
  }, [src]);

  const syncDuration = (el: HTMLAudioElement) => {
    if (Number.isFinite(el.duration) && el.duration > 0) {
      setDuration(el.duration);
    }
  };

  const handleLoadedMetadata = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.duration === Infinity || Number.isNaN(el.duration)) {
      el.currentTime = 1e101;
      const fix = () => {
        el.removeEventListener('timeupdate', fix);
        syncDuration(el);
        el.currentTime = 0;
        setCurrent(0);
      };
      el.addEventListener('timeupdate', fix);
    } else {
      syncDuration(el);
    }
  };

  const togglePlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      try {
        await el.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setCurrent(val);
    if (audioRef.current) audioRef.current.currentTime = val;
  };

  const maxDur = duration > 0 ? duration : Math.max(current, 0.1);

  return (
    <div className={`custom-audio ${compact ? 'is-compact' : ''}`} onClick={(e) => e.stopPropagation()}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onDurationChange={() => audioRef.current && syncDuration(audioRef.current)}
        onTimeUpdate={() => {
          const el = audioRef.current;
          if (!el) return;
          syncDuration(el);
          setCurrent(el.currentTime);
        }}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
          if (audioRef.current) audioRef.current.currentTime = 0;
        }}
      />

      <button type="button" className="custom-audio-play" onClick={togglePlay} aria-label={playing ? 'Пауза' : 'Пуск'}>
        {playing ? (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16" rx="1" />
            <rect x="14" y="4" width="4" height="16" rx="1" />
          </svg>
        ) : (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 2 }}>
            <polygon points="6 4 20 12 6 20 6 4" />
          </svg>
        )}
      </button>

      <div className="custom-audio-body">
        <input
          type="range"
          min={0}
          max={maxDur}
          step={0.05}
          value={Math.min(current, maxDur)}
          onChange={handleSeek}
          onClick={(e) => e.stopPropagation()}
          className="custom-audio-range"
        />
        <div className="custom-audio-time">
          {formatVoiceDuration(current)} / {formatVoiceDuration(duration)}
        </div>
      </div>
    </div>
  );
}
