import { getComboKey } from './Tree';

const SEP = '|||';

export function buildMenuShareUrl(path: string[]): string {
  const base = window.location.origin + window.location.pathname;
    if (path.length === 0) return base;
      const comboKey = getComboKey(path);
        return `${base}#p=${encodeURIComponent(comboKey)}`;
        }

        export function buildChatShareUrl(path: string[]): string {
          const base = window.location.origin + window.location.pathname;
            const comboKey = getComboKey(path);
              return `${base}#c=${encodeURIComponent(comboKey)}`;
              }

              export function parseInitialShareParams(): {
                initialPath: string[];
                  initialChatKey: string | null;
                  } {
                    const rawHash = window.location.hash.replace(/^#/, '');
                      const params = new URLSearchParams(rawHash || window.location.search);

                        const chatParam = params.get('c');
                          if (chatParam !== null) {
                              window.history.replaceState({}, '', window.location.pathname);
                                  if (chatParam === '__GLOBAL__' || chatParam === '') {
                                        return { initialPath: [], initialChatKey: '__GLOBAL__' };
                                            }
                                                const chatPath = chatParam.split(SEP).filter(Boolean);
                                                    return { initialPath: chatPath, initialChatKey: chatParam };
                                                      }

                                                        const menuParam = params.get('p');
                                                          if (menuParam !== null) {
                                                              window.history.replaceState({}, '', window.location.pathname);
                                                                  if (menuParam !== '__GLOBAL__') {
                                                                        const menuPath = menuParam.split(SEP).filter(Boolean);
                                                                              return { initialPath: menuPath, initialChatKey: null };
                                                                                  }
                                                                                    }

                                                                                      return { initialPath: [], initialChatKey: null };
                                                                                      }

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
                                                                                                                                          