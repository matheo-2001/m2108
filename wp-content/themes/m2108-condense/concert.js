/* Les personnages ne bougent que lorsqu'on voit la section, et un bouton permet de les arrêter. */
(function () {
	var s = document.querySelector('.spectacle');
	if (!s || !('IntersectionObserver' in window)) return;
	var b = s.querySelector('.spectacle-pause');
	new IntersectionObserver(function (e) {
		s.classList.toggle('en-scene', e[e.length - 1].isIntersecting);
	}).observe(s.querySelector('.orchestre'));
	// Sur téléphone, le lieu, la date, le disque et les musiciens sont plus bas que l'écran : ils attendent qu'on les voie
	function attendre(el, repere) {
		if (repere.getBoundingClientRect().bottom <= window.innerHeight * .8) return;
		el.classList.add('attend', 'tard');
		var io = new IntersectionObserver(function (e) {
			if (e[e.length - 1].isIntersecting) { el.classList.remove('attend'); io.disconnect(); }
		}, { rootMargin: '0px 0px -20% 0px' });
		io.observe(repere);
	}
	var corps = s.querySelector('.crooner'), lieu = s.querySelector('.lieu-date');
	attendre(lieu, lieu);
	if (s.querySelector('.son')) attendre(s.querySelector('.son'), s.querySelector('.son'));
	if (corps.getBoundingClientRect().top > window.innerHeight * .6) attendre(s.querySelector('.orchestre'), corps);
	b.hidden = false;
	b.addEventListener('click', function () {
		var arret = s.classList.toggle('arret');
		b.textContent = arret ? "Relancer l'animation" : "Arrêter l'animation";
	});
})();

/* La chanson démarre seule. Les navigateurs refusent souvent le son tant qu'on n'a rien touché :
   dans ce cas elle part au premier clic ou à la première touche. Elle s'éteint en douceur quand on quitte l'affiche.
   Arrêtée par le visiteur, elle ne revient pas seule. */
(function () {
	var b = document.querySelector('.son[data-chansons]');
	if (!b) return;
	var liste = JSON.parse(b.dataset.chansons), n = 0;
	var jouer = b.querySelector('.son-jouer'), titre = b.querySelector('.son-titre'), a = new Audio(), reprendre = false, fondu = 0, VOLUME = .5;
	a.preload = 'none';
	a.src = liste[0].url;
	function etat() {
		b.classList.toggle('joue', !a.paused);
		jouer.setAttribute('aria-label', (a.paused ? 'Écouter ' : 'Arrêter ') + liste[n].titre);
	}
	['play', 'pause', 'ended'].forEach(function (e) { a.addEventListener(e, etat); });
	// Avancée de 0 à 100 : remplit l'anneau et fait avancer le bras
	function avancee() { b.style.setProperty('--avance', a.duration ? (a.currentTime / a.duration * 100).toFixed(2) : 0); }
	a.addEventListener('timeupdate', avancee);
	function lire() {
		clearInterval(fondu); fondu = 0;
		a.volume = VOLUME;
		return a.play().then(oublier);
	}
	function eteindre() {
		if (a.paused || fondu) return;
		var v = VOLUME;
		fondu = setInterval(function () {
			v -= VOLUME / 20;
			if (v > 0) { a.volume = v; return; }
			clearInterval(fondu); fondu = 0;
			a.pause();
		}, 50);
	}
	// Reste-t-on devant l'affiche ? Son bas doit être sous le premier tiers de l'écran
	var affiche = document.querySelector('.spectacle-haut');
	function devant() { return affiche.getBoundingClientRect().bottom > window.innerHeight * .35; }
	window.addEventListener('scroll', function () { if (!devant()) eteindre(); }, { passive: true });
	function memoire(v) {
		try {
			if (v === undefined) return sessionStorage.getItem('m2108-son');
			sessionStorage.setItem('m2108-son', v);
		} catch (e) { return null; }
	}
	function premier(e) {
		if (!devant()) return;
		// Ni le bouton lui-même, ni un champ, ni un lien qui quitte la page
		if (e.target.closest('.son, input, textarea, select, a:not([href*="#"])')) return;
		if (e.type === 'keydown' && /^(Escape|Tab|Shift|Control|Alt|Meta)$/.test(e.key)) return;
		lire().catch(function () {});
	}
	function oublier() {
		document.removeEventListener('click', premier);
		document.removeEventListener('keydown', premier);
	}
	function changer(pas) {
		n = (n + pas + liste.length) % liste.length;
		titre.textContent = liste[n].titre;
		titre.classList.remove('neuf'); void titre.offsetWidth; titre.classList.add('neuf');
		a.src = liste[n].url;
		b.style.setProperty('--avance', 0);
		lire().catch(etat);
	}
	b.querySelectorAll('.son-fleche').forEach(function (f) {
		f.addEventListener('click', function () { oublier(); memoire('oui'); changer(+f.dataset.pas); });
	});
	// À la fin d'une chanson, la suivante s'enchaîne ; après la dernière, silence
	a.addEventListener('ended', function () { if (n < liste.length - 1) changer(1); });
	jouer.addEventListener('click', function () {
		oublier();
		if (a.paused) { memoire('oui'); lire().catch(etat); } else { memoire('non'); a.pause(); }
	});
	// Onglet caché ou téléphone verrouillé : silence, puis reprise au retour
	document.addEventListener('visibilitychange', function () {
		if (document.hidden) { reprendre = !a.paused; a.pause(); }
		else if (reprendre) { reprendre = false; lire().catch(etat); }
	});
	if (memoire() !== 'non' && devant()) {
		document.addEventListener('click', premier);
		document.addEventListener('keydown', premier);
		lire().catch(etat);
	}
})();
