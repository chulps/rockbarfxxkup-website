// Localized links are authoritative. Only negotiate the language of an entry page.
(() => {
  const preferenceKey = 'fxxkup-language';
  const alternates = new Map();
  for (const link of document.querySelectorAll('link[rel="alternate"][hreflang]')) {
    if (link.hreflang === 'x-default') continue;
    alternates.set(link.hreflang.toLowerCase(), new URL(link.href).pathname);
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[hreflang]');
    if (!link || !alternates.has(link.hreflang.toLowerCase())) return;
    try {
      localStorage.setItem(preferenceKey, link.hreflang);
    } catch {
      // Keep a manual English selection usable even if storage and referrers are blocked.
      if (link.hreflang === 'en') {
        const target = new URL(link.href);
        target.searchParams.set('lang', 'en');
        link.href = target.href;
      }
    }
  }, true);

  if (location.pathname !== alternates.get('en')) return;
  if (new URLSearchParams(location.search).get('lang') === 'en') return;
  // A visitor following the site's own navigation has already chosen a page.
  if (document.referrer && new URL(document.referrer).origin === location.origin) return;

  let selected;
  try {
    selected = localStorage.getItem(preferenceKey)?.toLowerCase();
  } catch {
    // Browser preferences still work when storage is unavailable.
  }
  if (!alternates.has(selected)) {
    const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
    const supported = Array.from(alternates.keys());
    for (const preference of preferences) {
      const base = preference?.toLowerCase().split('-')[0];
      selected = supported.find(language => language.split('-')[0] === base);
      if (selected) break;
    }
  }
  const path = alternates.get(selected);
  if (path && path !== location.pathname) location.replace(path + location.search + location.hash);
})();
