# Almodóvar Consultores

Sitio web de la firma. Astro, Three.js y GSAP. La escena 3D (puerto, ruta, almacén y cliente) está modelada en código, sin archivos externos.

```
npm install
npm run dev      # desarrollo en http://localhost:4321
npm run build    # versión final en dist/
```

- `src/data/site.js`: teléfono, correo, menú y `FORM_ENDPOINT` (el formulario lo recibe Netlify Forms; el correo de avisos se configura en Netlify).
- `src/data/services.js`: textos de los servicios.
- `src/views/`: las páginas, con cada texto en español junto a su traducción (`T('español', 'inglés')`). `src/pages/` solo define las direcciones; el inglés vive en `/en`.
- `src/data/services.en.js`: textos de los servicios en inglés.
- `src/data/i18n.js`: qué página corresponde a cuál en cada idioma.
- `src/scripts/three/`: modelos 3D, animaciones y cámaras.
- `public/img/`: imágenes optimizadas.

Los archivos originales de marca (`RECURSOS MARCA/`) no se incluyen en el repositorio.
