import { useState, useRef, useEffect, useCallback } from 'react';

export async function shareLink(url: string, title: string, onCopied?: () => void) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch {
      return;
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    onCopied?.();
  } catch {
    prompt('Скопируйте ссылку:', url);
  }
}

export function useShareCopy() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const triggerShare = useCallback((url: string, title: string, id = 'default') => {
    shareLink(url, title, () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setCopiedId(id);
      timerRef.current = window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    });
  }, []);

  return {
    copiedId,
    isCopied: (id = 'default') => copiedId === id,
    triggerShare,
  };
}
