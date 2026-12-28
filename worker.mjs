// Next picks the language of `/` on the server; static files cannot. This keeps that one rule:
// the NEXT_LOCALE cookie wins, then the browser's first supported language. Everything else is a file in .site.
export function homeLocale(cookie, acceptLanguage) {
  const saved = /(?:^|;\s*)NEXT_LOCALE=(en|zh)(?:;|$)/.exec(cookie || '');
  if (saved) return saved[1];
  const wanted = (acceptLanguage || '')
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';');
      const q = params.map((p) => /^\s*q=([\d.]+)/.exec(p)).find(Boolean);
      return { lang: tag.split('-')[0], q: q ? Number(q[1]) : 1 };
    })
    .filter(({ lang, q }) => q > 0 && (lang === 'en' || lang === 'zh'))
    .sort((a, b) => b.q - a.q);
  return wanted[0]?.lang || 'en';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/') return env.ASSETS.fetch(request);
    const vary = { Vary: 'Accept-Language, Cookie' };
    if (homeLocale(request.headers.get('cookie'), request.headers.get('accept-language')) === 'zh') {
      return new Response(null, { status: 307, headers: { Location: `/zh${url.search}`, ...vary } });
    }
    const page = await env.ASSETS.fetch(request);
    const res = new Response(page.body, page);
    res.headers.set('Vary', vary.Vary);
    return res;
  },
};
