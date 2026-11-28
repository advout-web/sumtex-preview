/**
 * SUMTEX Theme - main.js（v2.0・依存ライブラリなし）
 * ローディング（トップのみ）／FV の canvas（光の線と火花）／文字の分割・入れ替わり／
 * パララックス／数字のカウント／スクロール出現／ヘッダー／ドロワー
 */
(function () {
	'use strict';

	var doc = document;
	var root = doc.documentElement;
	var body = doc.body;
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
	var shot = root.classList.contains('is-shot') || /[?&]shot=1/.test(location.search);

	function debounce(fn, ms) {
		var t;
		return function () { clearTimeout(t); t = setTimeout(fn, ms); };
	}

	/* ---------- 文字の分割 ---------- */
	function split(el, cls) {
		if (el.dataset.split) return;
		var nodes = Array.prototype.slice.call(el.childNodes);
		var i = 0;
		el.textContent = '';
		nodes.forEach(function (n) {
			if (n.nodeType === 1 && n.tagName === 'BR') { el.appendChild(doc.createElement('br')); return; }
			Array.prototype.forEach.call(n.textContent, function (ch) {
				// 句読点・閉じかっこは前の文字とまとめて、行頭に来ないようにする（禁則）
				var last = el.lastChild;
				if (/[、。，．）」』！？・ー]/.test(ch) && last && last.nodeType === 1 && last.tagName === 'SPAN') {
					last.textContent += ch;
					return;
				}
				var s = doc.createElement('span');
				s.className = cls;
				s.style.setProperty('--i', i++);
				s.textContent = ch;
				s.setAttribute('aria-hidden', 'true');
				el.appendChild(s);
			});
		});
		el.dataset.split = '1';
	}
	doc.querySelectorAll('.js-split, .js-chars').forEach(function (el) {
		if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ''));
		split(el, el.classList.contains('js-chars') ? 'ch wave' : 'ch');
	});

	/* ---------- 文字が入れ替わりながら確定する（英字の見出し） ---------- */
	var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/+-=<>';
	function scramble(el) {
		if (reduce || shot) return;
		var final = el.dataset.text || el.textContent;
		el.dataset.text = final;
		var queue = Array.prototype.map.call(final, function (ch, i) {
			return { ch: ch, end: Math.floor(i * 1.2) + 8 + Math.floor(Math.random() * 10) };
		});
		var frame = 0;
		var total = queue[queue.length - 1].end + 2;
		(function tick() {
			el.textContent = queue.map(function (q) {
				return (q.ch === ' ' || frame >= q.end) ? q.ch : glyphs.charAt((Math.random() * glyphs.length) | 0);
			}).join('');
			if (++frame <= total) requestAnimationFrame(tick); else el.textContent = final;
		})();
	}

	/* ---------- ローディング（トップページのみ） ---------- */
	var loader = doc.querySelector('.loader');
	function ready() {
		body.classList.add('is-ready');
		startFv();
	}
	if (loader && !reduce && !shot) {
		body.classList.add('is-loading');
		var num = loader.querySelector('.loader__num');
		var bar = loader.querySelector('.loader__bar');
		var t0 = performance.now();
		var loaded = doc.readyState === 'complete';
		window.addEventListener('load', function () { loaded = true; });
		(function tick(now) {
			var p = Math.min(1, (now - t0) / 1900);
			if (!loaded && p > 0.9 && now - t0 < 5000) p = 0.9;
			num.textContent = ('00' + Math.round(p * 100)).slice(-3);
			bar.style.setProperty('--p', p);
			if (p < 1) { requestAnimationFrame(tick); return; }
			loader.classList.add('is-done');
			body.classList.remove('is-loading');
			setTimeout(ready, 350);
			setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 1300);
		})(t0);
	} else {
		if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
		requestAnimationFrame(function () { requestAnimationFrame(ready); });
	}

	/* ---------- FV：WE MAKE の切り替え・番号の進捗 ---------- */
	function startFv() {
		var words = doc.querySelectorAll('.js-rotate span');
		var index = doc.querySelectorAll('.fv__index li');
		if (!words.length) return;
		var cur = 0;
		words[0].classList.add('is-active');
		if (index[0]) index[0].classList.add('is-active');
		if (reduce || shot) return;
		setInterval(function () {
			var prev = cur;
			cur = (cur + 1) % words.length;
			words.forEach(function (w) { w.classList.remove('is-prev'); });
			words[prev].classList.remove('is-active');
			words[prev].classList.add('is-prev');
			words[cur].classList.add('is-active');
			if (index.length) {
				index.forEach(function (li) { li.classList.remove('is-active'); });
				void index[cur].offsetWidth;
				index[cur].classList.add('is-active');
			}
		}, 3200);
	}

	/* ---------- FV：canvas（横に流れる光の線＝生産ライン、走査線の先から散る火花） ---------- */
	(function () {
		var cv = doc.querySelector('.fv__canvas');
		if (!cv || reduce || shot || !cv.getContext) return;
		var ctx = cv.getContext('2d');
		var fv = doc.querySelector('.fv');
		var stage = doc.querySelector('.fv__stage');
		var tip = doc.querySelector('.fv__stage .spark');
		var W = 0, H = 0, dpr = 1, streaks = [], sparks = [], running = true;
		function mk(rand) {
			var c = Math.random();
			return { x: rand ? Math.random() * W : -200, y: Math.random() * H, len: 40 + Math.random() * 180, v: 0.6 + Math.random() * 2.4, a: 0.08 + Math.random() * 0.4, c: c < 0.12 ? '243,148,25' : (c < 0.3 ? '41,171,226' : '200,225,240') };
		}
		function resize() {
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			W = cv.clientWidth; H = cv.clientHeight;
			cv.width = W * dpr; cv.height = H * dpr;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			streaks = [];
			var n = Math.round(Math.min(70, Math.max(26, W / 26)));
			for (var i = 0; i < n; i++) streaks.push(mk(true));
		}
		function emit() {
			if (!tip || !stage) return;
			var fr = fv.getBoundingClientRect(), sr = stage.getBoundingClientRect(), tr = tip.getBoundingClientRect();
			var cx = sr.left - fr.left + sr.width / 2, cy = sr.top - fr.top + sr.height / 2;
			var x = tr.left - fr.left + tr.width / 2, y = tr.top - fr.top + tr.height / 2;
			var ang = Math.atan2(y - cy, x - cx);
			for (var i = 0; i < 2; i++) {
				var a = ang + Math.PI / 2 + (Math.random() - 0.5) * 0.9, s = 1 + Math.random() * 3;
				sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1 });
			}
		}
		function loop() {
			if (!running) return;
			ctx.clearRect(0, 0, W, H);
			for (var i = 0; i < streaks.length; i++) {
				var s = streaks[i];
				s.x += s.v;
				if (s.x - s.len > W) { streaks[i] = mk(false); continue; }
				var g = ctx.createLinearGradient(s.x - s.len, 0, s.x, 0);
				g.addColorStop(0, 'rgba(' + s.c + ',0)');
				g.addColorStop(1, 'rgba(' + s.c + ',' + s.a + ')');
				ctx.strokeStyle = g; ctx.lineWidth = 1;
				ctx.beginPath(); ctx.moveTo(s.x - s.len, s.y); ctx.lineTo(s.x, s.y); ctx.stroke();
			}
			emit();
			for (var j = sparks.length - 1; j >= 0; j--) {
				var p = sparks[j];
				p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life -= 0.022;
				if (p.life <= 0) { sparks.splice(j, 1); continue; }
				ctx.strokeStyle = 'rgba(255,' + (150 + p.life * 80 | 0) + ',60,' + p.life + ')';
				ctx.lineWidth = 1.2;
				ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3); ctx.stroke();
			}
			requestAnimationFrame(loop);
		}
		resize();
		window.addEventListener('resize', debounce(resize, 200));
		if ('IntersectionObserver' in window) {
			new IntersectionObserver(function (en) {
				var v = en[0].isIntersecting;
				if (v && !running) { running = true; requestAnimationFrame(loop); }
				if (!v) running = false;
			}).observe(fv);
		}
		requestAnimationFrame(loop);
	})();

	/* ---------- FV：図面のマウス追従 ---------- */
	(function () {
		var stage = doc.querySelector('.js-fv-parallax');
		if (!stage || reduce || !fine) return;
		var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
		doc.querySelector('.fv').addEventListener('pointermove', function (e) {
			tx = (e.clientX / window.innerWidth - 0.5) * 2;
			ty = (e.clientY / window.innerHeight - 0.5) * 2;
			if (!raf) raf = requestAnimationFrame(update);
		});
		function update() {
			cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
			stage.style.transform = 'perspective(1200px) translate(' + (cx * -16) + 'px,' + (cy * -12) + 'px) rotateY(' + (cx * 7) + 'deg) rotateX(' + (cy * -7) + 'deg)';
			raf = (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) ? requestAnimationFrame(update) : null;
		}
	})();

	/* ---------- 数字のカウントアップ ---------- */
	function countUp(el) {
		var to = parseInt(el.dataset.to, 10);
		if (reduce || shot || !to) return;
		var from = to > 1000 ? to - 60 : 0, t0 = null;
		(function tick(now) {
			if (!t0) t0 = now;
			var p = Math.min(1, (now - t0) / 1600);
			el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
			if (p < 1) requestAnimationFrame(tick);
		})(performance.now());
	}

	/* ---------- スクロールで表示 ---------- */
	(function () {
		var targets = doc.querySelectorAll('.reveal, .reveal-stagger, .js-split, .clip-reveal, .js-scramble, .js-count');
		if (!('IntersectionObserver' in window) || reduce || shot) {
			targets.forEach(function (el) { el.classList.add('is-in'); });
			return;
		}
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (!en.isIntersecting) return;
				var el = en.target;
				el.classList.add('is-in');
				if (el.classList.contains('js-scramble')) scramble(el);
				if (el.classList.contains('js-count')) countUp(el);
				io.unobserve(el);
			});
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
		targets.forEach(function (el) {
			if (el.closest('.fv')) { el.classList.add('is-in'); return; }
			io.observe(el);
		});
		// 英字の見出しは、画面に入っているあいだ数秒おきにもう一度入れ替わる
		setInterval(function () {
			doc.querySelectorAll('.js-scramble.is-in').forEach(function (el) {
				var r = el.getBoundingClientRect();
				if (r.top < window.innerHeight && r.bottom > 0 && Math.random() < 0.5) scramble(el);
			});
		}, 6000);
	})();

	/* ---------- スクロール連動：ヘッダー・進捗・パララックス・帯文字 ---------- */
	(function () {
		var header = doc.getElementById('site-header');
		var progress = doc.querySelector('.scroll-progress');
		var pagetop = doc.querySelector('.pagetop');
		var paras = (reduce || shot) ? [] : doc.querySelectorAll('.js-parallax');
		var drifts = (reduce || shot) ? [] : doc.querySelectorAll('.js-drift');
		var lastY = window.pageYOffset, ticking = false;
		function onScroll() {
			var y = window.pageYOffset, vh = window.innerHeight;
			if (header) {
				header.classList.toggle('is-scrolled', y > 20);
				if (!body.classList.contains('is-drawer-open')) {
					header.classList.toggle('is-hidden', y > 600 && y > lastY + 4);
					if (y < lastY - 4) header.classList.remove('is-hidden');
				}
			}
			if (progress) {
				var max = doc.documentElement.scrollHeight - vh;
				progress.style.setProperty('--p', max > 0 ? Math.min(1, y / max) : 0);
			}
			if (pagetop) pagetop.classList.toggle('is-show', y > vh);
			paras.forEach(function (el) {
				var r = el.parentNode.getBoundingClientRect();
				if (r.bottom < 0 || r.top > vh) return;
				var sp = parseFloat(el.dataset.speed || '0.08');
				el.style.transform = 'translateY(' + ((r.top + r.height / 2 - vh / 2) * -sp) + 'px)';
			});
			drifts.forEach(function (el) {
				var r = el.parentNode.getBoundingClientRect();
				if (r.bottom < 0 || r.top > vh) return;
				el.style.transform = 'translateX(' + (((vh - r.top) / (vh + r.height)) * -20) + '%)';
			});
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
				window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
			});
		}
	})();

	/* ---------- ドロワーメニュー ---------- */
	(function () {
		var btn = doc.querySelector('.menu-btn');
		var drawer = doc.getElementById('drawer');
		if (!btn || !drawer) return;
		var label = btn.querySelector('.menu-btn__label');
		function setOpen(open) {
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
			btn.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
			if (label) label.textContent = open ? 'CLOSE' : 'MENU';
			drawer.classList.toggle('is-open', open);
			drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
			body.classList.toggle('is-drawer-open', open);
			if (open) doc.getElementById('site-header').classList.remove('is-hidden');
		}
		btn.addEventListener('click', function () { setOpen(btn.getAttribute('aria-expanded') !== 'true'); });
		drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
		doc.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && drawer.classList.contains('is-open')) { setOpen(false); btn.focus(); }
		});
		window.addEventListener('resize', debounce(function () { if (window.innerWidth > 1024) setOpen(false); }, 200));
	})();
})();
