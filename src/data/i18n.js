// Español es el idioma principal; el inglés vive en /en. Cada texto se escribe junto a su traducción: T('español', 'inglés').
import { services } from './services.js';

const PAIRS = [
  ['/', '/en'], ['/servicios', '/en/services'], ['/nosotros', '/en/about'], ['/conceptos', '/en/concepts'],
  ['/contacto', '/en/contact'], ['/aviso-de-privacidad', '/en/privacy-notice'],
  ...services('es').map((s) => [s.path, `/en/services/${s.slugEn}`]),
];
const clean = (p) => p.replace(/\/$/, '') || '/';

export function i18n(url) {
  const path = clean(url.pathname), lang = /^\/en(\/|$)/.test(path) ? 'en' : 'es', en = lang === 'en';
  const pair = PAIRS.find((p) => p[en ? 1 : 0] === path);
  return {
    lang, path,
    T: (es, eng) => (en ? eng : es),
    // enlace interno: se escribe la ruta en español y devuelve la del idioma actual
    H: (href) => {
      if (!en) return href;
      const [, p, rest] = href.match(/^([^?#]*)(.*)$/), to = PAIRS.find((x) => x[0] === p);
      if (!to) throw new Error(`Falta la ruta en inglés de ${p}`);
      return to[1] + rest;
    },
    // la misma página en cada idioma (null si no existe, por ejemplo en la 404)
    alt: pair ? { es: pair[0], en: pair[1] } : null,
  };
}
