/* Aperçu : pas de serveur, donc le formulaire ne part pas */
document.addEventListener('submit', function (e) {
	if (e.target.id !== 'formulaire') return;
	e.preventDefault(); e.stopImmediatePropagation();
	var p = e.target.querySelector('.etat');
	p.className = 'etat rate';
	p.textContent = "Ceci est un aperçu du site : le message n'est pas envoyé.";
}, true);
/* La musique se débloque avec le lien complet (#musique=clé), gardé ensuite par le navigateur */
(function () {
	var cle = (location.hash.match(/^#musique=([0-9a-f]{32})$/) || [])[1], pretes = {};
	try { if (cle) localStorage.setItem('m2108-cle', cle); else cle = localStorage.getItem('m2108-cle'); } catch (e) {}
	function charger(url) {
		return pretes[url] = pretes[url] || fetch(url).then(function (r) { return r.arrayBuffer(); }).then(function (d) {
			var k = new Uint8Array(cle.match(/../g).map(function (x) { return parseInt(x, 16); }));
			return crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['decrypt']).then(function (k) {
				return crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, k, d.slice(12));
			});
		}).then(function (d) { return pretes[url].blob = URL.createObjectURL(new Blob([d], { type: 'audio/mpeg' })); });
	}
	var jouer = HTMLMediaElement.prototype.play;
	HTMLMediaElement.prototype.play = function () {
		var a = this, url = a.src;
		if (!/\.bin(\?|$)/.test(url)) return jouer.call(a);
		if (!cle) return Promise.reject(new Error('Musique : lien complet nécessaire'));
		var p = charger(url);
		if (p.blob) { a.src = p.blob; return jouer.call(a); }
		return p.then(function (b) { if (a.src === url) a.src = b; return jouer.call(a); });
	};
	document.addEventListener('DOMContentLoaded', function () {
		var b = document.querySelector('.son[data-chansons]');
		if (!b) return;
		if (cle) JSON.parse(b.dataset.chansons).forEach(function (c) { charger(new URL(c.url, document.baseURI).href).catch(function () {}); });
		else b.addEventListener('click', function () { b.querySelector('.son-titre').textContent = 'Lien complet nécessaire'; });
	});
})();
