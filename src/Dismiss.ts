import { useEffect, useRef } from 'react';

export function useOutsideDismiss(active: boolean, onDismiss: () => void) {
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (!active) return;

    let swallowClicks = false;
    let swallowTimer: number | null = null;

    const armClickSwallow = () => {
      swallowClicks = true;
      if (swallowTimer !== null) window.clearTimeout(swallowTimer);
      swallowTimer = window.setTimeout(() => {
        swallowClicks = false;
        swallowTimer = null;
      }, 450);
    };

    const isInsideMenu = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(target.closest('[data-dismiss-menu="true"]'));
    };

    const handlePointerDown = (e: Event) => {
      if (isInsideMenu(e.target)) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      armClickSwallow();
      onDismissRef.current();
    };

    const handleClickCapture = (e: Event) => {
      if (!swallowClicks && isInsideMenu(e.target)) return;

      if (swallowClicks) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onDismissRef.current();
      }
    };

    document.addEventListener('touchstart', handlePointerDown, { capture: true, passive: false });
    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('click', handleClickCapture, true);
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      if (swallowTimer !== null) window.clearTimeout(swallowTimer);
      document.removeEventListener('touchstart', handlePointerDown, true);
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('click', handleClickCapture, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [active]);
}

export const useMenuDismiss = useOutsideDismiss;
export const useDismissibleMenu = useOutsideDismiss;
export const useOutsideMenuClose = useOutsideDismiss;
export const useDismiss = useOutsideDismiss;
export default useOutsideDismiss;
