/* Aperçu : pas de serveur, donc le formulaire ne part pas */
document.addEventListener('submit', function (e) {
	if (e.target.id !== 'formulaire') return;
	e.preventDefault(); e.stopImmediatePropagation();
	var p = e.target.querySelector('.etat');
	p.className = 'etat rate';
	p.textContent = "Ceci est un aperçu du site : le message n'est pas envoyé.";
}, true);
