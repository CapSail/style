// installing and running without a signal
(() => {
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  const UA = navigator.userAgent, $ = i => document.getElementById(i), get = () => { try { return +localStorage.getItem('style.inst') || 0 } catch { return 0 } }, put = v => { try { localStorage.setItem('style.inst', v) } catch {} };
  const inside = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), droid = /android/i.test(UA);
  const boxed = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|Twitter|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Pinterest|GSA\/|; wv\)/i.test(UA);
  if (inside) return;
  let ask = null; const url = location.origin + location.pathname;
  function fill() {
    const t = $('instT'), b = $('instB'); b.hidden = false; b.onclick = null;
    if (ask) { t.textContent = 'Full screen, works without a signal, one tap from your home screen.'; b.textContent = 'Install Style'; b.onclick = async () => { const a = ask; ask = null; a.prompt(); const c = await a.userChoice; if (c && c.outcome === 'accepted') hide(); else fill() } }
    else if (boxed && droid) { t.textContent = 'This app\u2019s built-in browser can\u2019t install. Open Style in your own browser first.'; b.textContent = 'Open in my browser'; b.onclick = () => { const u = new URL(url); location.href = `intent://${u.host}${u.pathname}#Intent;scheme=https;S.browser_fallback_url=${encodeURIComponent(url)};end` } }
    else if (boxed && ios) { t.textContent = 'This app\u2019s built-in browser can\u2019t install. Open Style in Safari first.'; b.textContent = 'Open in Safari'; b.onclick = () => { location.href = 'x-safari-' + url } }
    else { b.hidden = true; t.textContent = ios ? 'Tap the Share button in your browser, choose Add to Home Screen, then Add.' : droid ? 'Open your browser\u2019s menu, choose Install app or Add to Home screen, then Install.' : 'Open your browser\u2019s menu and choose Install Style, or open this link on your phone.' }
  }
  const hide = () => { $('inst').hidden = true }, show = () => { fill(); $('inst').hidden = false };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (!$('inst').hidden) fill() });
  addEventListener('appinstalled', () => { hide(); $('get').hidden = true });
  $('instX').onclick = () => { put(Date.now()); hide() }; $('get').hidden = false; $('get').onclick = show;
  // never in the middle of anything: only when the first curtain has come down, and not again for three days
  new MutationObserver(() => { if (!$('end').hidden && Date.now() - get() > 3 * 864e5) { put(Date.now()); show() } if ($('end').hidden && $('sheet').hidden) hide() }).observe($('end'), { attributes: true, attributeFilter: ['hidden'] });
})();
