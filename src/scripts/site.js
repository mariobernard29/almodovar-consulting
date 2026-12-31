import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const top = document.querySelector('.top'), burger = document.querySelector('.burger'), menu = document.getElementById('menu');
const onScroll = () => top.classList.toggle('solid', scrollY > 24 );
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const toggle = (v) => { burger.setAttribute('aria-expanded', v); top.classList.toggle('open', v); document.documentElement.classList.toggle('lock', v); };
burger.addEventListener('click', () => toggle(burger.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => e.target.closest('a') && toggle(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('open')) { toggle(false); burger.focus(); } });
matchMedia('(min-width: 821px)').addEventListener('change', () => toggle(false));

const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.35 });
document.querySelectorAll('[data-reveal],[data-boxes],.foot-logo').forEach((el) => io.observe(el));

// las fotos recortadas por la animación no cuentan como visibles para la carga diferida: se piden antes de llegar
const pre = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.querySelector('img').loading = 'eager'; pre.unobserve(e.target); } }), { rootMargin: '1200px 0px' });
document.querySelectorAll('[data-reveal]').forEach((el) => el.querySelector('img') && pre.observe(el));

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  document.querySelectorAll('[data-par]').forEach((img) => gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, scrub: true } }));
  document.querySelectorAll('[data-slide]').forEach((el) => gsap.fromTo(el, { xPercent: 38 * el.dataset.slide }, { xPercent: 0, ease: 'power2.out', scrollTrigger: { trigger: el.closest('section'), start: 'top 95%', end: 'center 52%', scrub: 0.6 } }));
  const bot = document.querySelector('.cta-bot');
  if (bot) gsap.fromTo(bot, { xPercent: 45 }, { xPercent: 0, ease: 'power2.out', scrollTrigger: { trigger: bot.closest('section'), start: 'top 90%', end: 'center 60%', scrub: 0.8 } });
});

// al cambiar de idioma se conserva lo que venga en la dirección (por ejemplo, el servicio elegido)
document.querySelectorAll('[data-idioma]').forEach((a) => a.addEventListener('click', () => { a.search = location.search; a.hash = location.hash; }));
