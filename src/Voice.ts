import { useEffect, useRef, useState } from 'react';

function pickAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function extFromMime(mime: string): string {
  if (mime.includes('mp4') || mime.includes('m4a')) return 'm4a';
  if (mime.includes('ogg')) return 'ogg';
  return 'webm';
}

export function formatVoiceDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function useVoiceRecorder(onReady: (file: File) => void) {
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const discardRef = useRef(false);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startTimer = () => {
    stopTimer();
    timerRef.current = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
  };

  const cleanup = () => {
    stopTimer();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
    chunksRef.current = [];
    setRecording(false);
    setPaused(false);
    setSeconds(0);
  };

  useEffect(() => {
    return () => {
      discardRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {}
      }
      cleanup();
    };
  }, []);

  const start = async () => {
    if (recording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      alert('Твой браузер не поддерживает запись голосовых сообщений.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickAudioMime();
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);

      streamRef.current = stream;
      recorderRef.current = recorder;
      chunksRef.current = [];
      discardRef.current = false;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const shouldDiscard = discardRef.current;
        const actualMime = recorder.mimeType || mime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        cleanup();

        if (!shouldDiscard && blob.size > 0) {
          const ext = extFromMime(actualMime);
          const file = new File([blob], `voice_${Date.now()}.${ext}`, {
            type: actualMime.split(';')[0] || 'audio/webm',
          });
          onReadyRef.current(file);
        }
      };

      recorder.start(250);
      setRecording(true);
      setPaused(false);
      setSeconds(0);
      startTimer();
    } catch {
      cleanup();
      alert('Нет доступа к микрофону. Разреши использование микрофона в настройках браузера.');
    }
  };

  const togglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;

    if (rec.state === 'recording') {
      try {
        rec.pause();
        stopTimer();
        setPaused(true);
      } catch {}
    } else if (rec.state === 'paused') {
      try {
        rec.resume();
        setPaused(false);
        startTimer();
      } catch {}
    }
  };

  const finishForPreview = () => {
    if (!recorderRef.current || recorderRef.current.state === 'inactive') {
      cleanup();
      return;
    }
    discardRef.current = false;
    recorderRef.current.stop();
  };

  const cancel = () => {
    discardRef.current = true;
    if (!recorderRef.current || recorderRef.current.state === 'inactive') {
      cleanup();
      return;
    }
    recorderRef.current.stop();
  };

  return {
    recording,
    paused,
    seconds,
    start,
    togglePause,
    finishForPreview,
    cancel,
  };
}
