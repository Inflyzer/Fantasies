export function getBaseUrl(): string {
  return window.location.pathname + window.location.search;
}

export function resetHistoryToMain() {
  const base = getBaseUrl();
  window.history.replaceState(null, '', base);
  window.history.pushState({ __inApp: true }, '', base);
}
