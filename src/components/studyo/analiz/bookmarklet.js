// Tarayıcı yer imi butonu (bookmarklet) — x.com/i/bookmarks veya
// instagram.com/<kullanıcı>/saved/ sayfasında tıklanınca sayfayı kendiliğinden
// kaydırır, görünen gönderileri toplar ve Analiz aracına yapıştırılacak JSON'u
// panodaki "Kopyala" düğmesiyle kopyalar. Hiçbir yere veri göndermez.

const KOD = `(() => {
  if (window.__sgAnaliz) { window.__sgAnaliz.kapat(); }
  var host = location.hostname;
  var isX = /(^|\\.)(x|twitter)\\.com$/.test(host);
  var isIG = /(^|\\.)instagram\\.com$/.test(host);
  if (!isX && !isIG) { alert('Bu buton x.com/i/bookmarks veya instagram.com/KULLANICI/saved/ sayfasında çalışır.'); return; }

  var items = new Map();
  var calisiyor = true;
  var bos = 0;

  function topla() {
    var once = items.size;
    if (isX) {
      document.querySelectorAll('article[data-testid="tweet"]').forEach(function (a) {
        var t = a.querySelector('a[href*="/status/"] time');
        var link = t ? t.closest('a') : a.querySelector('a[href*="/status/"]');
        if (!link) return;
        var url = link.href.split('?')[0];
        if (items.has(url)) return;
        var metin = Array.from(a.querySelectorAll('[data-testid="tweetText"]')).map(function (e) { return e.innerText; }).join('\\n\\n— alıntı —\\n\\n');
        var un = a.querySelector('[data-testid="User-Name"]');
        var kart = a.querySelector('[data-testid="card.wrapper"]');
        items.set(url, {
          kaynak: 'x', url: url,
          yazar: un ? un.innerText.split('\\n').slice(0, 2).join(' ') : '',
          metin: metin,
          ek: kart ? kart.innerText : '',
          tarih: t ? t.getAttribute('datetime') : ''
        });
      });
    } else {
      document.querySelectorAll('a[href*="/p/"], a[href*="/reel/"]').forEach(function (a) {
        var url = a.href.split('?')[0];
        if (items.has(url)) return;
        var img = a.querySelector('img');
        items.set(url, { kaynak: 'instagram', url: url, yazar: '', metin: img ? (img.alt || '') : '', ek: '', tarih: '' });
      });
    }
    return items.size - once;
  }

  function el(tag, css, text, parent) {
    var e = document.createElement(tag);
    e.style.cssText = css; if (text) e.textContent = text;
    parent.appendChild(e); return e;
  }
  var panel = el('div', 'position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#111;color:#fff;font:13px/1.4 system-ui,sans-serif;padding:14px 16px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.35);width:250px', '', document.body);
  el('div', 'font-weight:600;margin-bottom:6px', 'Analiz · kaydedilenler', panel);
  var durum = el('div', 'color:#bbb;margin-bottom:10px', 'Toplanıyor…', panel);
  var satir = el('div', 'display:flex;gap:6px', '', panel);
  var durBtn = el('button', 'flex:1;padding:7px;border-radius:8px;border:1px solid #555;background:transparent;color:#fff;cursor:pointer', 'Durdur', satir);
  var kopBtn = el('button', 'flex:1;padding:7px;border-radius:8px;border:0;background:#1D9E75;color:#fff;cursor:pointer', 'Kopyala', satir);
  var xBtn = el('button', 'position:absolute;top:6px;right:8px;background:none;border:0;color:#888;cursor:pointer;font-size:14px', '✕', panel);

  function yaz(ek) { durum.textContent = items.size + ' gönderi toplandı' + (ek ? ' · ' + ek : ''); }
  function dur(neden) { calisiyor = false; durBtn.textContent = 'Devam'; yaz(neden || 'durdu'); }

  function adim() {
    if (!calisiyor) return;
    var yeni = topla();
    bos = yeni > 0 ? 0 : bos + 1;
    yaz('kaydırılıyor…');
    if (bos >= 5) { dur('sayfanın sonu'); return; }
    window.scrollBy(0, Math.round(window.innerHeight * 0.85));
    setTimeout(adim, 1300);
  }

  durBtn.onclick = function () {
    if (calisiyor) { dur(); } else { calisiyor = true; bos = 0; durBtn.textContent = 'Durdur'; adim(); }
  };
  kopBtn.onclick = function () {
    topla();
    var json = JSON.stringify({ sgAnaliz: 1, kaynak: isX ? 'x' : 'instagram', items: Array.from(items.values()) });
    function eski() {
      var ta = document.createElement('textarea');
      ta.value = json; ta.style.cssText = 'position:fixed;left:-9999px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove();
    }
    var bitti = function () { yaz('kopyalandı ✓ — Analiz sayfasına yapıştırın'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(json).then(bitti, function () { eski(); bitti(); });
    } else { eski(); bitti(); }
  };
  window.__sgAnaliz = { kapat: function () { calisiyor = false; panel.remove(); delete window.__sgAnaliz; } };
  xBtn.onclick = window.__sgAnaliz.kapat;

  adim();
})();`

export const BOOKMARKLET_KOD = KOD
export const BOOKMARKLET_HREF = 'javascript:' + encodeURIComponent(KOD)
