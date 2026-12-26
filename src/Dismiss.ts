import { useEffect, useRef } from 'react';

export function useOutsideDismiss(open: boolean, onClose: () => void) {
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    let swallowClicksUntil = 0;

    const handlePointerDown = (e: Event) => {
      const target = e.target as Node | null;
      if (target && menuRef.current && menuRef.current.contains(target)) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      swallowClicksUntil = Date.now() + 450;
      onCloseRef.current();
    };

    const handleFollowUp = (e: Event) => {
      if (Date.now() > swallowClicksUntil) return;
      const target = e.target as Node | null;
      if (target && menuRef.current && menuRef.current.contains(target)) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    document.addEventListener('touchstart', handlePointerDown, { capture: true, passive: false });
    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('touchend', handleFollowUp, { capture: true, passive: false });
    document.addEventListener('mouseup', handleFollowUp, true);
    document.addEventListener('click', handleFollowUp, true);

    return () => {
      document.removeEventListener('touchstart', handlePointerDown, { capture: true });
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('touchend', handleFollowUp, { capture: true });
      document.removeEventListener('mouseup', handleFollowUp, true);
      document.removeEventListener('click', handleFollowUp, true);
    };
  }, [open]);

  return menuRef;
}
