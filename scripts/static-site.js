// Turn `next build` output into the plain folder Cloudflare serves (.site). Run: yarn build:site
// `next export` refuses an i18n config, but every page here is already static HTML in .next/server/pages.
const fs = require('fs');
const path = require('path');

// /upload is left out: it posts to /api/file, which writes to ./public, and no host disk keeps that file.
// It still works with `yarn dev`, where it is used to refresh public/parsed-record.json.
const PAGES = ['index', 'history', '404'];

const htmlFor = (locale, page) => (page === 'index' ? `${locale}.html` : `${locale}/${page}.html`);

function assemble(root) {
  const { locales, defaultLocale } = JSON.parse(fs.readFileSync(path.join(root, '.next/routes-manifest.json'))).i18n;
  const from = path.join(root, '.next/server/pages');
  const out = path.join(root, '.site');
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'public'), out, { recursive: true });
  fs.cpSync(path.join(root, '.next/static'), path.join(out, '_next/static'), { recursive: true });
  for (const page of PAGES) {
    for (const locale of locales) {
      const file = htmlFor(locale, page);
      fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
      fs.copyFileSync(path.join(from, file), path.join(out, file)); // throws if the page is no longer static
    }
    fs.copyFileSync(path.join(from, htmlFor(defaultLocale, page)), path.join(out, `${page}.html`));
  }
  fs.writeFileSync(path.join(out, '_headers'), '/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n');
  return out;
}

module.exports = { assemble };
if (require.main === module) console.log(assemble(path.join(__dirname, '..')));
