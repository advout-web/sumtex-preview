/**
 * SUMTEX Theme - main.js（依存ライブラリなし）
 * 図面の描画は CSS で行い、ここでは出現の監視・ヘッダー・メニューだけを扱う。
 */
(function () {
	'use strict';

	var doc = document;
	var body = doc.body;
	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	body.classList.add('is-ready');

	/* ---------- スクロールで表示 ---------- */
	(function () {
		var targets = doc.querySelectorAll('.reveal, .reveal-stagger');
		if (!('IntersectionObserver' in window) || reduceMotion) {
			targets.forEach(function (el) { el.classList.add('is-in'); });
			return;
		}
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('is-in');
					io.unobserve(entry.target);
				}
			});
		}, { rootMargin: '0px 0px -10% 0px', threshold: .08 });
		targets.forEach(function (el) { io.observe(el); });
	})();

	/* ---------- ヘッダー・ページトップ ---------- */
	(function () {
		var header = doc.getElementById('site-header');
		var pagetop = doc.querySelector('.pagetop');
		var lastY = window.pageYOffset;
		var ticking = false;
		function onScroll() {
			var y = window.pageYOffset;
			if (header) {
				header.classList.toggle('is-scrolled', y > 20);
				if (!body.classList.contains('is-drawer-open')) {
					header.classList.toggle('is-hidden', y > 500 && y > lastY + 4);
					if (y < lastY - 4) header.classList.remove('is-hidden');
				}
			}
			if (pagetop) pagetop.classList.toggle('is-show', y > 600);
			lastY = y;
			ticking = false;
		}
		window.addEventListener('scroll', function () {
			if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
		}, { passive: true });
		onScroll();
		if (pagetop) {
			pagetop.addEventListener('click', function (e) {
				e.preventDefault();
				window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
			});
		}
	})();

	/* ---------- ドロワーメニュー ---------- */
	(function () {
		var btn = doc.querySelector('.menu-btn');
		var drawer = doc.getElementById('drawer');
		if (!btn || !drawer) return;
		function setOpen(open) {
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
			drawer.classList.toggle('is-open', open);
			drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
			body.classList.toggle('is-drawer-open', open);
			if (open) doc.getElementById('site-header').classList.remove('is-hidden');
		}
		btn.addEventListener('click', function () {
			setOpen(btn.getAttribute('aria-expanded') !== 'true');
		});
		drawer.querySelectorAll('a').forEach(function (a) {
			a.addEventListener('click', function () { setOpen(false); });
		});
		doc.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
				setOpen(false);
				btn.focus();
			}
		});
		window.addEventListener('resize', debounce(function () {
			if (window.innerWidth > 1024) setOpen(false);
		}, 200));
	})();

	function debounce(fn, ms) {
		var t;
		return function () {
			clearTimeout(t);
			t = setTimeout(fn, ms);
		};
	}
})();
