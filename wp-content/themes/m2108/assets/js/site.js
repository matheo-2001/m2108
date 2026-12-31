(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };

  // Menu mobile
  var b = $('.menu-bouton'), menu = $('#menu');
  function fermer() { b.setAttribute('aria-expanded', 'false'); menu.classList.remove('ouvert'); }
  b.addEventListener('click', function () {
    var o = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(o)); menu.classList.toggle('ouvert', o);
  });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) fermer(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('ouvert')) { fermer(); b.focus(); }
  });

  // En-tête : fond blanc dès que la page défile
  var entete = $('.entete');
  // Sur l'affiche du concert, l'en-tête garde ses couleurs : il ne change qu'à l'arrivée de la partie suivante (.planches)
  var suite = document.querySelector('.planches');
  function defile() {
    var parti = window.scrollY > 8;
    entete.classList.toggle('glisse', parti);
    entete.classList.toggle('defile', suite ? suite.getBoundingClientRect().top <= entete.offsetHeight / 3 : parti);
  }
  window.addEventListener('scroll', defile, { passive: true }); defile();

  // Barre mobile : visible entre les boutons de l'accueil et le formulaire
  var barre = $('.barre-mobile'), heros = document.querySelectorAll('[data-boutons]'), contact = $('#contact');
  if (barre && heros.length && contact && 'IntersectionObserver' in window) {
    var vus = new Map([[contact, false]]);
    heros.forEach(function (h) { vus.set(h, true); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        // Le formulaire compte aussi comme atteint quand on est plus bas, sur le pied de page.
        vus.set(e.target, e.isIntersecting || (e.target === contact && e.boundingClientRect.top < 0));
      });
      barre.hidden = Array.from(vus.values()).some(Boolean);
    });
    vus.forEach(function (v, el) { io.observe(el); });
  }

  // Liens « Écrivez-nous » : présélection du sujet
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-sujet]');
    if (a) $('#f-sujet').value = a.dataset.sujet;
  });

  // Formulaire
  var f = $('#formulaire');
  if (!f) return;
  var etat = $('.etat', f), envoi = $('button[type=submit]', f);
  f.noValidate = true;
  function erreur(c, t) {
    var id = c.id + '-err', p = document.getElementById(id);
    if (!t) { if (p) p.remove(); c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); return; }
    if (!p) { p = document.createElement('p'); p.id = id; p.className = 'champ-erreur'; c.after(p); }
    p.textContent = t; c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', id);
  }
  function controler(c) {
    var t = '', v = c.value.trim();
    if (c.name === 'nom' && v.length < 2) t = 'Indiquez votre nom.';
    if (c.name === 'email' && (!v || !c.validity.valid)) t = 'Indiquez une adresse e-mail valide, par exemple nom@exemple.fr.';
    if (c.name === 'message' && v.length < 10) t = 'Écrivez votre message (10 caractères minimum).';
    erreur(c, t); return !t;
  }
  var requis = [f.elements.nom, f.elements.email, f.elements.message];
  requis.forEach(function (c) { c.addEventListener('input', function () { if (c.hasAttribute('aria-invalid')) controler(c); }); });
  function dire(ok, t) { etat.className = 'etat ' + (ok ? 'reussi' : 'rate'); etat.textContent = t; }

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var ko = requis.filter(function (c) { return !controler(c); });
    if (ko.length) { dire(false, ''); ko[0].focus(); return; }
    envoi.disabled = true; envoi.textContent = 'Envoi en cours…';
    fetch(f.getAttribute('action'), { method: 'POST', body: new FormData(f), headers: { 'X-Requested-With': 'fetch' }, credentials: 'same-origin' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        dire(d.ok, d.message);
        Object.keys(d.champs || {}).forEach(function (k) { if (f.elements[k]) erreur(f.elements[k], d.champs[k]); });
        if (d.ok) f.reset();
      })
      .catch(function () { dire(false, 'Votre message n\'est pas parti. Vérifiez votre connexion, puis réessayez.'); })
      .finally(function () { envoi.disabled = false; envoi.textContent = 'Envoyer le message'; });
  });
})();
