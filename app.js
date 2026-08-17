(function () {
  'use strict';

  var Engine = window.Engine;
  var LS_CHILDREN = 'twrq.v1.children';
  var LS_ONBOARDED = 'twrq.v1.onboarded';
  var LS_FAVS = 'twrq.v1.favs';
  var LS_FAMILY = 'twrq.v1.family';
  var LS_VISITS = 'twrq.v1.visits';
  var LS_FEEDBACKS = 'twrq.v1.feedbacks';

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 忽略存储异常 */ }
  }

  var children = loadJSON(LS_CHILDREN, Engine.demoChildren.slice());
  var favs = loadJSON(LS_FAVS, []);
  var family = Object.assign({ role: 'mom', structure: 'none' }, loadJSON(LS_FAMILY, {}));
  var visits = loadJSON(LS_VISITS, []);
  var feedbacks = loadJSON(LS_FEEDBACKS, []);
  var state = {
    currentId: children[0] ? children[0].id : null,
    dateStr: Engine.todayStr()
  };

  function $(sel) { return document.querySelector(sel); }
  function uid() { return 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }

  function todayStr() { return Engine.todayStr(); }

  function addDays(str, n) {
    var d = new Date(str + 'T12:00:00');
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function fmtDate(str) {
    var d = new Date(str + 'T12:00:00');
    var wd = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 · 星期' + wd;
  }

  function ageLabel(child) {
    var b = new Date(child.birthday + 'T00:00:00');
    var now = new Date(todayStr() + 'T00:00:00');
    var m = (now.getFullYear() - b.getFullYear()) * 12 + (now.getMonth() - b.getMonth());
    if (now.getDate() < b.getDate()) m -= 1;
    m = Math.max(0, m);
    return Engine.monthsLabel(m);
  }

  function avatar(child) { return child.gender === 'girl' ? '👧' : '👦'; }
  function favKey() { return state.currentId + '|' + state.dateStr; }
  function isFav() { return favs.indexOf(favKey()) !== -1; }

  /* 连续点亮：按打开过的日期计算 */
  function updateVisits() {
    var t = todayStr();
    if (visits.indexOf(t) === -1) {
      visits.push(t);
      saveJSON(LS_VISITS, visits);
    }
  }
  function streakDays() {
    var set = {};
    visits.forEach(function (d) { set[d] = true; });
    var n = 0;
    var cur = todayStr();
    while (set[cur]) { n++; cur = addDays(cur, -1); }
    return n;
  }
  function renderStreak() {
    $('#streak-badge').textContent = streakDays() > 0 ? '🔥 连续 ' + streakDays() + ' 天' : '';
  }

  /* 日签反馈 */
  function fbState() {
    var k = favKey();
    if (feedbacks.indexOf('y|' + k) !== -1) return 'yes';
    if (feedbacks.indexOf('n|' + k) !== -1) return 'no';
    return null;
  }
  function setFeedback(v) {
    if (!currentChild()) return;
    var k = favKey();
    feedbacks = feedbacks.filter(function (f) { return f.slice(2) !== k; });
    feedbacks.push((v === 'yes' ? 'y|' : 'n|') + k);
    saveJSON(LS_FEEDBACKS, feedbacks);
    renderCard();
    toast(v === 'yes' ? '谢谢你的认可，我们会继续加油 🌱' : '收到，我们会改进这类内容 🙏');
  }

  /* 文本复制 */
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).catch(function () { fallbackCopy(t); });
    } else {
      fallbackCopy(t);
    }
  }
  function fallbackCopy(t) {
    var ta = document.createElement('textarea');
    ta.value = t;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* 忽略 */ }
    ta.remove();
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 2200);
  }

  function currentChild() {
    return children.filter(function (c) { return c.id === state.currentId; })[0] || null;
  }

  function childIndex() {
    var idx = children.findIndex(function (c) { return c.id === state.currentId; });
    return idx < 0 ? 0 : idx;
  }

  function renderTabs() {
    var nav = $('#child-tabs');
    if (!children.length) {
      nav.innerHTML = '';
      return;
    }
    nav.innerHTML = children.map(function (c) {
      var active = c.id === state.currentId ? ' active' : '';
      return '<button class="child-tab' + active + '" type="button" data-id="' + esc(c.id) + '">' +
        '<span class="tab-avatar">' + avatar(c) + '</span>' +
        '<span>' + esc(c.name) + '</span>' +
        '</button>';
    }).join('');
  }

  function renderCard() {
    var area = $('#card-area');
    var child = currentChild();
    if (!child) {
      area.innerHTML = '<div class="empty-state"><div style="font-size:42px">🌱</div><p>还没有孩子的档案</p><p style="font-size:13px;color:var(--ink-soft)">先添加第一个孩子，点亮第一张日签吧</p><button id="btn-empty-add" class="primary-btn" type="button">＋ 添加第一个孩子</button></div>';
      $('#day-label').textContent = '';
      $('#btn-fav').classList.remove('active');
      $('#btn-fb-yes').classList.remove('active');
      $('#btn-fb-no').classList.remove('active');
      $('#btn-save').disabled = true;
      $('#btn-share').disabled = true;
      $('#btn-fb-yes').disabled = true;
      $('#btn-fb-no').disabled = true;
      return;
    }

    var card = Engine.cardFor(child, state.dateStr, childIndex(), family);
    var pal = card.palette;

    area.innerHTML =
      '<article class="card" style="--bg1:' + pal.bg1 + ';--bg2:' + pal.bg2 + ';--accent:' + pal.accent + ';--deep:' + pal.deep + '">' +
      '<header class="card-head">' +
      '<span class="chip chip-theme">' + card.theme.emoji + ' ' + esc(card.theme.name) + '</span>' +
      '<span class="chip">' + esc(card.stage.name) + ' · ' + esc(card.monthsLabel) + '</span>' +
      '</header>' +
      '<div class="card-illus">' + Engine.sceneSVG(card.scene, pal) + '</div>' +
      '<p class="card-lead">' + esc(card.stage.lead) + '</p>' +
      '<h2 class="card-title">' + esc(card.title) + '</h2>' +
      '<p class="card-date">' + fmtDate(state.dateStr) + ' · 与' + esc(child.name) + '同行的第 ' + card.dayNo + ' 天</p>' +
      '<p class="card-body">' + esc(card.body) + '</p>' +
      '<div class="card-tip"><span class="tip-mark">💡</span><div><b>今日小建议</b><p>' + esc(card.tip) + '</p></div></div>' +
      (card.singleNote ? '<p class="card-family"><b>单亲养育视角</b>' + esc(card.singleNote) + '</p>' : '') +
      '<p class="card-tagline">' + esc(card.tagline) + '</p>' +
      (card.genderNote ? '<p class="card-gender">' + esc(card.genderNote) + '</p>' : '') +
      '<footer class="card-foot">「懂娃日签」 · 内容由 AI 生成 · 仅供陪伴参考</footer>' +
      '</article>';

    $('#day-label').textContent = fmtDate(state.dateStr);
    var favBtn = $('#btn-fav');
    favBtn.textContent = isFav() ? '♥ 已收藏 · 点亮' : '♡ 收藏这张日签';
    favBtn.classList.toggle('active', isFav());
    favBtn.disabled = !child;

    var fb = fbState();
    $('#btn-fb-yes').classList.toggle('active', fb === 'yes');
    $('#btn-fb-no').classList.toggle('active', fb === 'no');
    $('#btn-fb-yes').disabled = false;
    $('#btn-fb-no').disabled = false;
    $('#btn-save').disabled = false;
    $('#btn-share').disabled = false;
  }

  function renderAll() {
    renderTabs();
    renderCard();
    renderFamilyList();
    renderFamilySettings();
    renderStreak();
    renderArchiveCount();
  }

  function renderArchiveCount() {
    $('#btn-archive').textContent = '收藏夹（' + favs.length + '）';
  }

  function renderFamilyList() {
    var list = $('#child-list');
    if (!children.length) {
      list.innerHTML = '<p class="modal-hint">还没有孩子，先添加第一个吧。</p>';
      return;
    }
    list.innerHTML = children.map(function (c) {
      return '<div class="child-row">' +
        '<span class="row-avatar">' + avatar(c) + '</span>' +
        '<div class="row-info"><div class="row-name">' + esc(c.name) + '</div>' +
        '<div class="row-meta">' + (c.gender === 'girl' ? '女孩' : '男孩') + ' · ' + esc(ageLabel(c)) + '</div></div>' +
        '<button class="del-btn" type="button" data-del="' + esc(c.id) + '" aria-label="删除 ' + esc(c.name) + '">✕</button>' +
        '</div>';
    }).join('');
  }

  function renderFamilySettings() {
    var roleInput = document.querySelector('input[name="role"][value="' + family.role + '"]');
    var structureInput = document.querySelector('input[name="structure"][value="' + family.structure + '"]');
    if (roleInput) roleInput.checked = true;
    if (structureInput) structureInput.checked = true;
  }

  /* ---------- 保存与分享 ---------- */

  function wrapCJK(text, maxWidth, fontSize) {
    var lines = [];
    var cur = '';
    var w = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var cw = ch.charCodeAt(0) > 255 ? fontSize : fontSize * 0.56;
      if (w + cw > maxWidth && cur) {
        lines.push(cur);
        cur = ch;
        w = cw;
      } else {
        cur += ch;
        w += cw;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function buildExportSVG(card, child, dateStr) {
    var p = card.palette;
    var FONT = 'font-family="PingFang SC, Hiragino Sans GB, sans-serif"';
    var ink = '#4a4238', inkSoft = '#8a7f70', bodyInk = '#5c5346';
    var W = 750;
    var chipY = 64, chipH = 52;
    var titleLines = wrapCJK(card.title, 570, 40);
    var bodyLines = wrapCJK(card.body, 570, 30);
    var tipLines = wrapCJK(card.tip, 470, 26);
    var tagLines = wrapCJK(card.tagline, 570, 30);
    var note = card.singleNote || card.genderNote;
    var noteLines = note ? wrapCJK(note, 560, 22) : [];

    var leadY = 432;
    var titleY = leadY + 68;
    var dateY = titleY + titleLines.length * 52 + 6;
    var bodyHeadY = dateY + 54;
    var bodyY = bodyHeadY + 50;
    var tipY = bodyY + bodyLines.length * 46 + 22;
    var tipH = 66 + tipLines.length * 38;
    var tagY = tipY + tipH + 34;
    var tagH = tagLines.length * 46;
    var noteY = tagY + tagH + 12;
    var noteH = noteLines.length ? 54 + noteLines.length * 34 : 0;
    var bottom = noteLines.length ? noteY + noteH : tagY + tagH;
    var H = Math.max(1180, bottom + 120);

    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">');
    parts.push('<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + p.bg1 + '"/><stop offset="1" stop-color="' + p.bg2 + '"/></linearGradient></defs>');
    parts.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="48" fill="url(#bg)"/>');
    parts.push('<circle cx="660" cy="70" r="150" fill="#ffffff" opacity="0.35"/>');
    parts.push('<circle cx="60" cy="' + (H - 60) + '" r="140" fill="#ffffff" opacity="0.22"/>');

    parts.push('<rect x="64" y="' + chipY + '" width="236" height="' + chipH + '" rx="26" fill="#ffffff" opacity="0.72"/>');
    parts.push('<text x="92" y="' + (chipY + 34) + '" font-size="25" font-weight="700" fill="' + p.deep + '" ' + FONT + '>' + esc(card.theme.emoji + ' ' + card.theme.name) + '</text>');
    parts.push('<rect x="316" y="' + chipY + '" width="370" height="' + chipH + '" rx="26" fill="#ffffff" opacity="0.72"/>');
    parts.push('<text x="344" y="' + (chipY + 34) + '" font-size="23" font-weight="700" fill="' + inkSoft + '" ' + FONT + '>' + esc(card.stage.name + ' · ' + card.monthsLabel) + '</text>');

    parts.push('<svg x="255" y="140" width="240" height="240" viewBox="0 0 240 240" overflow="visible">' + Engine.sceneInner(card.scene, p) + '</svg>');

    parts.push('<text x="375" y="' + leadY + '" font-size="23" font-weight="600" fill="' + p.deep + '" opacity="0.85" text-anchor="middle" ' + FONT + '>' + esc(card.stage.lead) + '</text>');
    titleLines.forEach(function (line, i) {
      parts.push('<text x="375" y="' + (titleY + i * 52) + '" font-size="40" font-weight="800" fill="' + ink + '" text-anchor="middle" ' + FONT + '>' + esc(line) + '</text>');
    });
    parts.push('<text x="375" y="' + dateY + '" font-size="21" fill="' + inkSoft + '" text-anchor="middle" ' + FONT + '>' + esc(fmtDate(dateStr) + ' · 与' + child.name + '同行的第 ' + card.dayNo + ' 天') + '</text>');

    parts.push('<text x="90" y="' + bodyHeadY + '" font-size="23" font-weight="700" fill="' + p.deep + '" ' + FONT + '>' + esc('今天，' + child.name + '正在经历——') + '</text>');
    bodyLines.forEach(function (line, i) {
      parts.push('<text x="90" y="' + (bodyY + i * 46) + '" font-size="30" fill="' + bodyInk + '" ' + FONT + '>' + esc(line) + '</text>');
    });

    parts.push('<rect x="76" y="' + tipY + '" width="598" height="' + tipH + '" rx="26" fill="#ffffff" opacity="0.62"/>');
    parts.push('<text x="106" y="' + (tipY + 44) + '" font-size="24" font-weight="700" fill="' + p.deep + '" ' + FONT + '>今日小建议</text>');
    tipLines.forEach(function (line, i) {
      parts.push('<text x="256" y="' + (tipY + 44 + i * 38) + '" font-size="25" fill="' + bodyInk + '" ' + FONT + '>' + esc(line) + '</text>');
    });

    parts.push('<line x1="120" y1="' + (tagY - 18) + '" x2="630" y2="' + (tagY - 18) + '" stroke="' + p.deep + '" stroke-width="2" stroke-dasharray="8 8" opacity="0.3"/>');
    tagLines.forEach(function (line, i) {
      parts.push('<text x="375" y="' + (tagY + i * 46) + '" font-size="29" font-weight="600" fill="' + p.deep + '" text-anchor="middle" ' + FONT + '>' + esc(line) + '</text>');
    });

    if (noteLines.length) {
      parts.push('<rect x="76" y="' + noteY + '" width="598" height="' + noteH + '" rx="20" fill="#ffffff" opacity="0.5"/>');
      noteLines.forEach(function (line, i) {
        parts.push('<text x="104" y="' + (noteY + 40 + i * 34) + '" font-size="22" fill="' + inkSoft + '" ' + FONT + '>' + esc(line) + '</text>');
      });
    }

    parts.push('<text x="375" y="' + (H - 44) + '" font-size="22" fill="' + inkSoft + '" opacity="0.75" text-anchor="middle" ' + FONT + '>「懂娃日签」 · 内容由 AI 生成 · 仅供陪伴参考</text>');
    parts.push('</svg>');
    return { svg: parts.join(''), w: W, h: H };
  }

  function rasterizeSVG(svg, w, h, cb) {
    var blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement('canvas');
      canvas.width = w * 2;
      canvas.height = h * 2;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(cb, 'image/png');
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      toast('图片生成失败，请重试');
    };
    img.src = url;
  }

  function downloadBlob(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1200);
  }

  function exportCard() {
    var child = currentChild();
    if (!child) { toast('先添加孩子再保存吧'); return; }
    var card = Engine.cardFor(child, state.dateStr, childIndex(), family);
    var out = buildExportSVG(card, child, state.dateStr);
    toast('正在生成图片…');
    rasterizeSVG(out.svg, out.w, out.h, function (blob) {
      if (!blob) { toast('图片生成失败，请重试'); return; }
      downloadBlob(blob, '懂娃日签-' + child.name + '-' + state.dateStr + '.png');
      toast('已保存日签图片 📥');
    });
  }

  function shareCard() {
    var child = currentChild();
    if (!child) { toast('先添加孩子再分享吧'); return; }
    var card = Engine.cardFor(child, state.dateStr, childIndex(), family);
    var out = buildExportSVG(card, child, state.dateStr);
    var text = '【懂娃日签】' + child.name + ' · ' + card.monthsLabel + '\n' +
      card.title + '\n' + card.tagline + '\n—— 每天更懂孩子一点';
    rasterizeSVG(out.svg, out.w, out.h, function (blob) {
      if (blob && navigator.share && navigator.canShare &&
        navigator.canShare({ files: [new File([blob], '日签.png', { type: 'image/png' })] })) {
        navigator.share({
          files: [new File([blob], '日签.png', { type: 'image/png' })],
          title: '懂娃日签',
          text: text
        }).catch(function () {
          copyText(text);
          toast('已复制分享文案');
        });
      } else {
        copyText(text);
        if (blob) downloadBlob(blob, '懂娃日签-' + child.name + '-' + state.dateStr + '.png');
        toast(blob ? '已复制文案并保存图片' : '已复制分享文案');
      }
    });
  }

  /* ---------- 收藏夹 ---------- */

  function renderArchiveList() {
    var list = $('#archive-list');
    if (!favs.length) {
      list.innerHTML = '<div class="archive-empty">还没有点亮的日签<br>遇到喜欢的内容点「♡ 收藏」就会出现在这里</div>';
      return;
    }
    list.innerHTML = favs.slice().reverse().map(function (key) {
      var parts = key.split('|');
      var child = children.filter(function (c) { return c.id === parts[0]; })[0];
      if (!child) return '';
      var date = parts[1];
      var card = Engine.cardFor(child, date, children.indexOf(child), family);
      return '<button class="archive-row" type="button" data-key="' + esc(key) + '">' +
        '<span class="archive-avatar">' + avatar(child) + '</span>' +
        '<span class="archive-info">' +
        '<span class="archive-title">' + esc(card.title) + '</span>' +
        '<span class="archive-meta">' + esc(child.name) + ' · ' + fmtDate(date) + ' · ' + esc(card.theme.name) + '</span>' +
        '</span></button>';
    }).join('');
  }

  /* ---------- 事件绑定 ---------- */

  $('#child-tabs').addEventListener('click', function (ev) {
    var tab = ev.target.closest('[data-id]');
    if (tab) {
      state.currentId = tab.getAttribute('data-id');
      state.dateStr = todayStr();
      renderAll();
    }
  });

  $('#card-area').addEventListener('click', function (ev) {
    if (ev.target.closest('#btn-empty-add')) openFamily(true);
  });

  $('#btn-prev').addEventListener('click', function () { state.dateStr = addDays(state.dateStr, -1); renderCard(); });
  $('#btn-next').addEventListener('click', function () { state.dateStr = addDays(state.dateStr, 1); renderCard(); });
  $('#btn-today').addEventListener('click', function () { state.dateStr = todayStr(); renderCard(); });

  $('#btn-fav').addEventListener('click', function () {
    if (!currentChild()) return;
    var key = favKey();
    var idx = favs.indexOf(key);
    if (idx === -1) { favs.push(key); toast('已点亮 ♥ 收藏成功'); }
    else { favs.splice(idx, 1); toast('已取消收藏'); }
    saveJSON(LS_FAVS, favs);
    renderCard();
    renderArchiveCount();
  });

  $('#btn-save').addEventListener('click', exportCard);
  $('#btn-share').addEventListener('click', shareCard);

  $('#btn-fb-yes').addEventListener('click', function () { setFeedback('yes'); });
  $('#btn-fb-no').addEventListener('click', function () { setFeedback('no'); });

  $('#btn-archive').addEventListener('click', function () {
    renderArchiveList();
    openModal('archive-modal');
  });
  $('#btn-close-archive').addEventListener('click', function () { closeModal('archive-modal'); });
  $('#archive-modal').addEventListener('click', function (ev) {
    if (ev.target === ev.currentTarget) { closeModal('archive-modal'); return; }
    var row = ev.target.closest('[data-key]');
    if (row) {
      var key = row.getAttribute('data-key');
      var parts = key.split('|');
      state.currentId = parts[0];
      state.dateStr = parts[1];
      closeModal('archive-modal');
      renderAll();
      toast('已打开收藏的日签');
    }
  });

  $('#btn-family').addEventListener('click', function () { openFamily(false); });
  $('#btn-close-family').addEventListener('click', function () { closeModal('family-modal'); renderAll(); });

  $('#family-modal').addEventListener('click', function (ev) {
    if (ev.target === ev.currentTarget) { closeModal('family-modal'); renderAll(); }
    var del = ev.target.closest('[data-del]');
    if (del) {
      var id = del.getAttribute('data-del');
      var child = children.filter(function (c) { return c.id === id; })[0];
      if (child && window.confirm('确定删除「' + child.name + '」的档案吗？已收藏的日签不会删除。')) {
        children = children.filter(function (c) { return c.id !== id; });
        if (state.currentId === id) state.currentId = children[0] ? children[0].id : null;
        saveJSON(LS_CHILDREN, children);
        renderAll();
      }
    }
  });

  $('#child-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = $('#f-name').value.trim();
    var gender = document.querySelector('input[name="gender"]:checked').value;
    var birthday = $('#f-birthday').value;
    if (!name) { toast('先给孩子起个昵称吧'); return; }
    if (!birthday) { toast('选择孩子的生日'); return; }
    if (birthday > todayStr()) { toast('生日不能晚于今天哦'); return; }
    if (children.length >= 4) { toast('演示版最多添加 4 个孩子'); return; }
    children.push({ id: uid(), name: name, gender: gender, birthday: birthday });
    saveJSON(LS_CHILDREN, children);
    state.currentId = children[children.length - 1].id;
    state.dateStr = todayStr();
    $('#f-name').value = '';
    $('#f-birthday').value = '';
    renderAll();
    toast('已添加「' + name + '」，日签已就绪');
  });

  document.querySelectorAll('input[name="role"]').forEach(function (el) {
    el.addEventListener('change', function () {
      family.role = el.value;
      saveJSON(LS_FAMILY, family);
      renderCard();
      toast(family.role === 'dad' ? '已切换到爸爸视角' : '已切换到妈妈视角');
    });
  });

  document.querySelectorAll('input[name="structure"]').forEach(function (el) {
    el.addEventListener('change', function () {
      family.structure = el.value;
      saveJSON(LS_FAMILY, family);
      renderCard();
      toast({
        couple: '好的，日签会按「爸爸妈妈一起照顾」来调整',
        single: '好的，日签会加入更适合你们的陪伴建议',
        none: '好的，已跳过家庭情况设置'
      }[el.value] || '已更新');
    });
  });

  $('#btn-note').addEventListener('click', function () { openModal('note-modal'); });
  $('#btn-close-note').addEventListener('click', function () { closeModal('note-modal'); });
  $('#note-modal').addEventListener('click', function (ev) {
    if (ev.target === ev.currentTarget) closeModal('note-modal');
  });

  $('#btn-demo').addEventListener('click', function () {
    children = Engine.demoChildren.slice();
    saveJSON(LS_CHILDREN, children);
    state.currentId = children[0].id;
    state.dateStr = todayStr();
    finishOnboarding();
  });

  $('#btn-create').addEventListener('click', function () {
    children = [];
    saveJSON(LS_CHILDREN, children);
    state.currentId = null;
    finishOnboarding();
    openFamily(true);
  });

  function openFamily(focusAdd) {
    openModal('family-modal');
    if (focusAdd) { $('#f-name').focus(); }
  }
  function openModal(id) { $('#' + id).classList.remove('hidden'); }
  function closeModal(id) { $('#' + id).classList.add('hidden'); }

  function finishOnboarding() {
    localStorage.setItem(LS_ONBOARDED, '1');
    $('#onboarding').classList.add('hidden');
    renderAll();
  }

  /* ---------- 启动 ---------- */
  var d = new Date();
  var maxDate = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  $('#f-birthday').setAttribute('max', maxDate);

  // 预览入口：index.html?skip=1 直接进入日签页；?child=2 选中第二个孩子
  var params = new URLSearchParams(window.location.search);
  if (params.get('skip') === '1') localStorage.setItem(LS_ONBOARDED, '1');
  if (params.get('single') === '1') family.structure = 'single';
  if (params.get('child')) {
    var want = parseInt(params.get('child'), 10) - 1;
    if (children[want]) state.currentId = children[want].id;
  }

  updateVisits();
  if (!localStorage.getItem(LS_ONBOARDED)) {
    renderAll();
    $('#onboarding').classList.remove('hidden');
  } else {
    renderAll();
  }

  // 预览入口：index.html?modal=1 直接打开家庭档案弹窗
  if (params.get('modal') === '1') openFamily(false);

  // 调试钩子（仅 ?debug=1 时暴露，供自动化验证用）
  if (params.get('debug') === '1') {
    window.__app = {
      buildExportSVG: buildExportSVG,
      exportCard: exportCard,
      shareCard: shareCard
    };
  }
})();
