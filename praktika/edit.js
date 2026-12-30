/* Режим правки лендинга. Включается ссылкой ?edit — обычные посетители его не видят. */
(function () {
  var KEY = 'praktika-edits-v1', NKEY = 'praktika-notes-v1';
  var edits = {}, notes = [];
  try { edits = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { edits = {}; }
  try { notes = JSON.parse(localStorage.getItem(NKEY) || '[]'); } catch (e) { notes = []; }

  var css = document.createElement('style');
  css.textContent = [
    'body{padding-right:360px}',
    '@media(max-width:900px){body{padding-right:0;padding-bottom:46vh}}',
    '#edp{position:fixed;top:0;right:0;width:360px;height:100vh;background:#fff;border-left:1px solid #E2D7C6;',
    'box-shadow:-8px 0 28px rgba(27,36,48,.10);z-index:9999;display:flex;flex-direction:column;',
    "font:14px/1.5 Manrope,Inter,Arial,sans-serif;color:#2A2723}",
    '@media(max-width:900px){#edp{top:auto;bottom:0;width:100%;height:46vh;border-left:0;border-top:1px solid #E2D7C6}}',
    '#edp.min{height:52px;top:auto;bottom:0;width:260px;border-radius:14px 0 0 0}',
    '#edp.min .edbody,#edp.min .edfoot{display:none}',
    'body.edmin{padding-right:0!important;padding-bottom:0!important}',
    '.edhead{flex:none;padding:14px 16px;border-bottom:1px solid #EFE7DA;display:flex;align-items:center;gap:10px}',
    '.edhead b{font-size:15px;color:#1B2430}',
    '.edcnt{margin-left:auto;background:#8C6E43;color:#fff;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:700}',
    '.edmin{border:1px solid #E2D7C6;background:#FCF9F4;border-radius:8px;width:30px;height:30px;cursor:pointer;font-size:16px;line-height:1;color:#6E655C}',
    '.edbody{flex:1;overflow:auto;padding:12px 16px}',
    '.edhint{margin:0 0 14px;font-size:13px;line-height:1.55;color:#6E655C}',
    '.edit-item{border:1px solid #EFE7DA;border-radius:10px;padding:10px 12px;margin-bottom:10px;background:#FCF9F4;cursor:pointer}',
    '.edit-item .was{color:#9A8F82;text-decoration:line-through;font-size:12.5px;line-height:1.45;display:block;margin-bottom:5px}',
    '.edit-item .now{color:#1B2430;font-size:13px;line-height:1.45;display:block}',
    '.edit-item .undo,.ednote .undo{float:right;color:#A5443C;font-size:12px;font-weight:700;margin-left:10px;cursor:pointer}',
    '.edempty{color:#9A8F82;font-size:13px;margin:0}',
    '.ednote{border:1px dashed #C9B08A;border-radius:10px;padding:10px 12px;margin-bottom:10px;background:#FFFDF8;font-size:13px;line-height:1.45}',
    '.edfoot{flex:none;padding:12px 16px;border-top:1px solid #EFE7DA;display:grid;gap:8px}',
    '.edbtn{display:block;width:100%;padding:11px 14px;border-radius:10px;border:1px solid #8C6E43;background:#8C6E43;color:#fff;',
    'font:600 14px Manrope,Arial,sans-serif;cursor:pointer;text-align:center}',
    '.edbtn.sec{background:#FCF9F4;color:#6E4F2A}',
    '.edbtn.dng{background:#FCF9F4;color:#A5443C;border-color:#E3C9C5}',
    '.edrow{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '[data-ed]{outline:1px dashed rgba(140,110,67,.28);outline-offset:3px;border-radius:3px}',
    '[data-ed]:focus{outline:2px solid #8C6E43;background:rgba(201,176,138,.14)}',
    '[data-ed].ch{background:rgba(201,176,138,.22);outline-color:#8C6E43}',
    '.edflash{animation:edfl 1.1s ease}',
    '@keyframes edfl{0%{background:rgba(201,176,138,.65)}100%{background:transparent}}'
  ].join('');
  document.head.appendChild(css);

  // 1. собираем редактируемые куски текста
  var items = [];
  function walk(el) {
    if (!el || el.nodeType !== 1) return;
    var t = el.tagName;
    if (t === 'SCRIPT' || t === 'STYLE' || t === 'NAV' || t === 'SVG' || el.closest('svg') || el.id === 'edp') return;
    var ownText = Array.prototype.filter.call(el.childNodes, function (n) {
      return n.nodeType === 3 && n.textContent.trim().length > 1;
    }).length > 0;
    if (ownText) { items.push(el); return; }
    Array.prototype.forEach.call(el.children, walk);
  }
  // свёрнутые вопросы раскрываем, иначе их текст не виден и считается пустым
  Array.prototype.forEach.call(document.querySelectorAll('details'), function (d) { d.open = true; });
  walk(document.body);

  items.forEach(function (el, i) {
    el.setAttribute('data-ed', i);
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('spellcheck', 'false');
    el.dataset.orig = el.innerText.replace(/\s+/g, ' ').trim();
    el.addEventListener('input', onInput);
    el.addEventListener('paste', function (ev) {
      ev.preventDefault();
      var txt = (ev.clipboardData || window.clipboardData).getData('text');
      document.execCommand('insertText', false, txt);
    });
    el.addEventListener('blur', save);
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (a && a.closest('[data-ed]')) e.preventDefault();
  }, true);

  // 2. применяем сохранённые правки
  items.forEach(function (el) {
    var k = el.dataset.orig;
    if (edits[k] != null && edits[k] !== k) { el.innerText = edits[k]; el.classList.add('ch'); }
  });

  function cur(el) { return el.innerText.replace(/\s+/g, ' ').trim(); }
  function onInput(e) {
    var el = e.currentTarget;
    el.classList.toggle('ch', cur(el) !== el.dataset.orig);
    save(); render();
  }
  function save() {
    var o = {};
    items.forEach(function (el) { var c = cur(el); if (c !== el.dataset.orig) o[el.dataset.orig] = c; });
    edits = o;
    try { localStorage.setItem(KEY, JSON.stringify(edits)); localStorage.setItem(NKEY, JSON.stringify(notes)); } catch (e) {}
  }

  // 3. панель
  var p = document.createElement('div');
  p.id = 'edp';
  p.innerHTML =
    '<div class="edhead"><b>Режим правки</b><span class="edcnt">0</span>' +
    '<button class="edmin" title="Свернуть">—</button></div>' +
    '<div class="edbody"><p class="edhint">Нажмите на любой текст прямо на странице и исправьте его. Все правки сохраняются сами и собираются здесь. Когда закончите — нажмите «Скопировать правки» и пришлите их мне в чат.</p><div class="edlist"></div></div>' +
    '<div class="edfoot">' +
      '<button class="edbtn" data-a="copy">Скопировать правки</button>' +
      '<div class="edrow"><button class="edbtn sec" data-a="note">Добавить заметку</button>' +
      '<button class="edbtn sec" data-a="file">Скачать файлом</button></div>' +
      '<button class="edbtn dng" data-a="reset">Сбросить всё</button>' +
    '</div>';
  document.body.appendChild(p);
  var list = p.querySelector('.edlist'), cnt = p.querySelector('.edcnt');

  p.querySelector('.edmin').onclick = function () {
    p.classList.toggle('min');
    document.body.classList.toggle('edmin', p.classList.contains('min'));
    this.textContent = p.classList.contains('min') ? '▲' : '—';
    this.title = p.classList.contains('min') ? 'Развернуть' : 'Свернуть';
  };

  function render() {
    var ch = items.filter(function (el) { return cur(el) !== el.dataset.orig; });
    cnt.textContent = ch.length + notes.length;
    list.innerHTML = '';
    if (!ch.length && !notes.length) {
      list.innerHTML = '<p class="edempty">Правок пока нет.</p>'; return;
    }
    ch.forEach(function (el) {
      var d = document.createElement('div');
      d.className = 'edit-item';
      d.innerHTML = '<span class="undo">вернуть</span><span class="was"></span><span class="now"></span>';
      d.querySelector('.was').textContent = el.dataset.orig;
      d.querySelector('.now').textContent = cur(el);
      d.onclick = function (e) {
        if (e.target.classList.contains('undo')) {
          el.innerText = el.dataset.orig; el.classList.remove('ch'); save(); render(); return;
        }
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
        el.classList.add('edflash'); setTimeout(function () { el.classList.remove('edflash'); }, 1200);
      };
      list.appendChild(d);
    });
    notes.forEach(function (n, i) {
      var d = document.createElement('div');
      d.className = 'ednote';
      d.innerHTML = '<span class="undo">убрать</span>';
      d.appendChild(document.createTextNode('Заметка: ' + n));
      d.querySelector('.undo').onclick = function () { notes.splice(i, 1); save(); render(); };
      list.appendChild(d);
    });
  }

  function text() {
    var ch = items.filter(function (el) { return cur(el) !== el.dataset.orig; });
    var out = ['ПРАВКИ ЛЕНДИНГА /praktika/ — ' + new Date().toLocaleDateString('ru-RU'),
               'Правок: ' + ch.length + ', заметок: ' + notes.length, ''];
    ch.forEach(function (el, i) {
      out.push((i + 1) + '. БЫЛО: ' + el.dataset.orig);
      out.push('   СТАЛО: ' + cur(el));
      out.push('');
    });
    notes.forEach(function (n, i) { out.push('ЗАМЕТКА ' + (i + 1) + ': ' + n); });
    return out.join('\n');
  }

  p.querySelector('.edfoot').onclick = function (e) {
    var a = e.target.getAttribute('data-a'); if (!a) return;
    if (a === 'copy') {
      var t = text(), btn = e.target, old = btn.textContent;
      var done = function () { btn.textContent = 'Скопировано, пришлите мне в чат'; setTimeout(function () { btn.textContent = old; }, 2600); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(done, fallback);
      } else fallback();
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = t; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { prompt('Скопируйте вручную:', t); }
        document.body.removeChild(ta);
      }
    }
    if (a === 'note') {
      var n = prompt('Что записать? Например: «здесь нужна фотография» или «этот блок убрать».');
      if (n && n.trim()) { notes.push(n.trim()); save(); render(); }
    }
    if (a === 'file') {
      var b = new Blob([text()], { type: 'text/plain;charset=utf-8' });
      var u = URL.createObjectURL(b), l = document.createElement('a');
      l.href = u; l.download = 'pravki-praktika.txt'; l.click();
      setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
    }
    if (a === 'reset') {
      if (!confirm('Убрать все правки и заметки и вернуть страницу к исходному виду?')) return;
      items.forEach(function (el) { el.innerText = el.dataset.orig; el.classList.remove('ch'); });
      notes = []; save(); render();
    }
  };

  render();
})();
