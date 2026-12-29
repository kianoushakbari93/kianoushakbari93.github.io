// Sends what the game counts to our counter: only a name such as "started-again", and never who it was.
// tools/add_counts.mjs puts this in the exported page, together with the address of the counter.
(() => {
	const to = document.currentScript.dataset.to;
	const SWITCHED_OFF = 'wiper-hopper-do-not-count';

	/** Why this player is not counted, or nothing if they are. */
	function reason() {
		// Some browsers can tell every page that their user does not want to be followed.
		if (navigator.globalPrivacyControl) {
			return 'browser';
		}
		try {
			return localStorage.getItem(SWITCHED_OFF) === null ? '' : 'player';
		} catch {
			// This browser keeps nothing, so nobody could say no here. Then nobody is counted either.
			return 'unknown';
		}
	}

	window.wiperHopperCounts = {
		reason,
		switchOff() {
			localStorage.setItem(SWITCHED_OFF, 'yes');
		},
		switchOn() {
			localStorage.removeItem(SWITCHED_OFF);
		},
		count(name) {
			if (reason()) {
				return;
			}
			// No cookies, and not a word about the page. It still arrives when the page closes right after.
			fetch(to, { method: 'POST', body: name, mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true })
				// Without internet nothing is counted, and the player never notices.
				.catch(() => {});
		},
	};
})();
