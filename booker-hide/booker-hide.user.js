// ==UserScript==
// @name         Booker Auction - Not Interested
// @namespace    https://github.com/alexmrivasjr
// @version      1.0
// @description  Adds a "Not interested" button to Booker Auction lots and keeps those lots hidden.
// @match        https://bookerauction.co/*
// @match        https://www.bookerauction.co/*
// @match        https://bookerauction.com/*
// @match        https://www.bookerauction.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
// "Not interested" button for Booker Auction (bookerauction.co)
// Adds a ✕ button to every lot. Tapped lots are hidden and remembered
// in this browser (localStorage), so they stay hidden after refresh/login.
(function () {
  if (window.__bkHide) { window.__bkHide.refresh(); return; }
  var KEY = 'bkNotInterested';
  var showHidden = false;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  var hidden = load();

  var css = document.createElement('style');
  css.textContent =
    '.bk-x{position:absolute;top:6px;right:6px;z-index:50;background:#c62828;color:#fff;border:0;border-radius:16px;' +
    'padding:6px 10px;font:600 13px/1 sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.4)}' +
    '.bk-x.bk-undo{background:#2e7d32}' +
    '.bk-dim{opacity:.35}' +
    '#bk-bar{position:fixed;left:10px;bottom:10px;z-index:99999;background:#222;color:#fff;border-radius:20px;' +
    'padding:8px 12px;font:13px/1.2 sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.5);display:flex;gap:10px;align-items:center}' +
    '#bk-bar button{background:#555;color:#fff;border:0;border-radius:12px;padding:5px 9px;font:inherit}';
  document.head.appendChild(css);

  var bar = document.createElement('div');
  bar.id = 'bk-bar';
  document.body.appendChild(bar);

  function lotId(card) {
    var a = card.querySelector('a[href*="/lot/"]');
    var m = a && a.getAttribute('href').match(/\/lot\/(\d+)/);
    return m ? m[1] : null;
  }

  function cards() {
    var list = document.querySelectorAll('div.lot');
    if (list.length) return list;
    // Fallback if the site layout changes: the box around each lot link
    var out = [];
    document.querySelectorAll('a[href*="/lot/"]').forEach(function (a) {
      var c = a.closest('li,article,[class*="lot"]');
      if (c && out.indexOf(c) < 0) out.push(c);
    });
    return out;
  }

  function apply(card) {
    var id = lotId(card);
    if (!id) return;
    var btn = card.querySelector(':scope > .bk-x');
    if (!btn) {
      btn = document.createElement('button');
      btn.className = 'bk-x';
      btn.type = 'button';
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        if (hidden[id]) delete hidden[id];
        else hidden[id] = (card.innerText || '').trim().split('\n')[0].slice(0, 80) || true;
        save(hidden);
        refresh();
      }, true);
      if (getComputedStyle(card).position === 'static') card.style.position = 'relative';
      card.appendChild(btn);
    }
    var isHidden = !!hidden[id];
    btn.textContent = isHidden ? '↺ Undo' : '✕ Not interested';
    btn.classList.toggle('bk-undo', isHidden);
    card.classList.toggle('bk-dim', isHidden && showHidden);
    card.style.display = isHidden && !showHidden ? 'none' : '';
  }

  function refresh() {
    hidden = load();
    observer.disconnect();
    Array.prototype.forEach.call(cards(), apply);
    var n = Object.keys(hidden).length;
    bar.innerHTML = '';
    var label = document.createElement('span');
    label.textContent = 'Hidden: ' + n;
    var toggle = document.createElement('button');
    toggle.textContent = showHidden ? 'Re-hide' : 'Show';
    toggle.onclick = function () { showHidden = !showHidden; refresh(); };
    bar.appendChild(label); bar.appendChild(toggle);
    bar.style.display = cards().length ? 'flex' : 'none';
    observer.observe(document.body, { childList: true, subtree: true });
  }

  var timer;
  var observer = new MutationObserver(function () {
    clearTimeout(timer); timer = setTimeout(refresh, 250);
  });

  window.__bkHide = { refresh: refresh };
  refresh();
})();
