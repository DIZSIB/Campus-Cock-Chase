/* CCC-3C v0.85.0 — auto-split from 0.83.7 by tools/_gen_split.js
 * 3C app。依赖 CCC-Core；可选使用 CCC-Succubus。不要手改。 */
(function () {
  'use strict';
  var S = window.CCC;
  if (!S || !S.core) {
    console.error('[CCC-3C] 缺少 CCC-Core：请先安装并启用 CCC-Core，并保证它排在前面。本包已跳过。');
    return;
  }
  if (!S.core.satisfies('^0.1.0')) {
    console.error('[CCC-3C] CCC-Core 版本不满足 ^0.1.0（当前 ' + S.core.version + '）。本包已跳过。');
    return;
  }
  if (S.app && S.app.loaded) return;
  var core = S.core;
  var succ = S.succ || null;

  var BASE_FLAVORS = core._.BASE_FLAVORS;
  var BOARD_CAP = core._.BOARD_CAP;
  var brotherIsMale = core._.brotherIsMale;
  var CORE = core._.CORE;
  var coreMoveField = core._.coreMoveField;
  var ensureState = core._.ensureState;
  var escHtml = core._.escHtml;
  var FLAVORS = core._.FLAVORS;
  var gameHours = core._.gameHours;
  var getSpecials = core._.getSpecials;
  var install = core._.install;
  var log = core._.log;
  var makeButton = core._.makeButton;
  var makeHeader = core._.makeHeader;
  var makeNote = core._.makeNote;
  var makeSpan = core._.makeSpan;
  var npcFemaleProfile = core._.npcFemaleProfile;
  var npcProfile = core._.npcProfile;
  var pcName = core._.pcName;
  var round1 = core._.round1;
  var sisterIsFemale = core._.sisterIsFemale;
  var SPECIAL_TAGS = core._.SPECIAL_TAGS;
  var strictGender = core._.strictGender;
  var timer = core._.timer;
  var V = core._.V;
  /* 下面这些是魅魔包的功能；只装 Core+3C 时给安全兜底，避免整页崩（见 T153）。 */
  var allEntryKeys = (succ && succ._) ? succ._.allEntryKeys : function () { return []; };
  var bodyRingColor = (succ && succ._) ? succ._.bodyRingColor : function () { return "#8a8a8a"; };
  var CAULDRON_CAP = (succ && succ._) ? succ._.CAULDRON_CAP : 20;
  var codexList = (succ && succ._) ? succ._.codexList : function () { return []; };
  var codexStore = (succ && succ._) ? succ._.codexStore : function () { return {}; };
  var codexTotalProgress = (succ && succ._) ? succ._.codexTotalProgress : function () { return { got: 0, total: 0 }; };
  var COMPOSITE_FLAVORS = (succ && succ._) ? succ._.COMPOSITE_FLAVORS : [];
  var defaultRecipeFor = (succ && succ._) ? succ._.defaultRecipeFor : function () { return null; };
  var flavorColor = (succ && succ._) ? succ._.flavorColor : function () { return "#efe3d2"; };
  var flavorDef = (succ && succ._) ? succ._.flavorDef : function () { return null; };
  var isCertified = (succ && succ._) ? succ._.isCertified : function () { return false; };
  var isCompositeFlavor = (succ && succ._) ? succ._.isCompositeFlavor : function () { return false; };
  var LEARN_CATS = (succ && succ._) ? succ._.LEARN_CATS : [];
  var liquidList = (succ && succ._) ? succ._.liquidList : function () { return []; };
  var NECTAR_CODEX_CATS = (succ && succ._) ? succ._.NECTAR_CODEX_CATS : [];
  var NEED = (succ && succ._) ? succ._.NEED : {};
  var npcStaminaMax = (succ && succ._) ? succ._.npcStaminaMax : function () { return 0; };
  var openPanel = (succ && succ._) ? succ._.openPanel : function () { };
  var pcStaminaMax = (succ && succ._) ? succ._.pcStaminaMax : function () { return 0; };
  var pillUse = (succ && succ._) ? succ._.pillUse : function () { return ""; };
  var recipeTotal = (succ && succ._) ? succ._.recipeTotal : function () { return 0; };
  var REFINE_MODE_IDS = (succ && succ._) ? succ._.REFINE_MODE_IDS : [];
  var REFINE_MODES = (succ && succ._) ? succ._.REFINE_MODES : { semen: { cats: [] }, nectar: { cats: [] } };
  var refineHoursFor = (succ && succ._) ? succ._.refineHoursFor : function () { return 0; };
  var refreshPanel = (succ && succ._) ? succ._.refreshPanel : function () { };
  var TAG_CATS = (succ && succ._) ? succ._.TAG_CATS : [];
  var tagCatLabel = (succ && succ._) ? succ._.tagCatLabel : function (k) { return String(k == null ? "" : k); };
  var tagEffectText = (succ && succ._) ? succ._.tagEffectText : function () { return ""; };
  var turnonLabel = core._.turnonLabel;

//__U0 boardIsFull__
  function boardIsFull(s) {
    s = s || ensureState();
    return !!(s.board && Array.isArray(s.board.entries) && s.board.entries.length >= BOARD_CAP);
  }

//__U1 canNominate__
  function canNominate() {
    var s = ensureState();
    var day = V().gameday || 0;
    var week = Math.floor(day / 7);
    var list = s.nominations || [];
    if (list.some(function (n) { return Math.floor((n.day || 0) / 7) === week; })) return false;
    if (boardIsFull(s)) return false;
    return true;
  }

//__U2 canBrotherNominate__
  function canBrotherNominate() {
    var s = ensureState();
    var week = Math.floor((V().gameday || 0) / 7);
    var list = s.broNominations || [];
    if (list.some(function (n) { return Math.floor((n.day || 0) / 7) === week; })) return false;
    if (s.bro && Array.isArray(s.bro.entries) && s.bro.entries.length >= BOARD_CAP) return false;
    return true;
  }

//__U3 openBrotherNominationPage__
  function openBrotherNominationPage(name) {
    if (!sisterIsFemale(name)) { try { log('兄弟榜只能提名女人。'); } catch (e) { } return; }
    var s0 = ensureState();
    broEnsure(s0);
    if (!canBrotherNominate()) {
      log(broIsFull(s0) ? '兄弟榜已满，等清榜后再提名。' : '本周已经提名过了，下周再来。');
      return;
    }
    var body = Dialog.setup('提名 · ' + displayPersonName(name), 'ccc-panel');
    if (!body) return;
    body.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'ccc-root';
    body.appendChild(root);
    renderBrotherNominationPage(root, name, ensureState());
    Dialog.open();
  }

//__U4 broIsFull__
  function broIsFull(s) {
    return !!(s.bro && Array.isArray(s.bro.entries) && s.bro.entries.length >= BOARD_CAP);
  }

//__U5 brotherNominationHits__
  function brotherNominationHits(name) {
    return (brotherTraits(name) || []).map(function (k) { return { key: k, label: turnonLabel(k) }; });
  }

//__U6 renderBrotherNominationPage__
  function renderBrotherNominationPage(root, name, s) {
    var p = npcFemaleProfile(name);
    var per = setup.people.expand(name);
    var displayName = displayPersonName(name);
    var sel = [];

    var head = document.createElement('div');
    head.className = 'ccc-card';
    head.appendChild(makeHeader('提名 · ' + displayName));
    head.appendChild(makeNote('魅魔手记 → 提名。选好球区和加分项，确认后送她上兄弟榜。'));
    head.appendChild(makeNote('提名身份：' + (s.anonAll ? '匿名姐妹' : '你的名字（署名）') + '。可在 3C 顶栏切换。'));
    head.appendChild(makeButton('‹ 返回手记', function () { Dialog.close(); openPanel(S._panelTab); }, 'btn:bnom:back'));
    root.appendChild(head);

    var card = document.createElement('div');
    card.className = 'ccc-card';
    card.appendChild(makeHeader(displayName));
    card.appendChild(makeNote((per.age || '?') + ' 岁 · 身高 ' + Math.round(per.height || 0) +
      ' · 肌肉 ' + Math.round(per.muscle || 0) + ' · 胸 ' + Math.round(per['breast size'] || 0) +
      ' · 臀 ' + Math.round(per['ass size'] || 0)));
    root.appendChild(card);

    var bcard = document.createElement('div');
    bcard.className = 'ccc-card';
    bcard.appendChild(makeHeader('加分点'));
    bcard.appendChild(makeNote('好球区 +100（最多 3）· 风味 / 体质 / 爱液效果 +10 · 3C +10 · 自定义 +10'));

    var bar = document.createElement('div');
    bar.className = 'ccc-nom-bar';
    bcard.appendChild(bar);
    var totalRow = document.createElement('div');
    totalRow.className = 'ccc-nom-total';
    totalRow.appendChild(makeSpan('提名分', 'ccc-nom-total-k'));
    var totalV = makeSpan('0', 'ccc-nom-total-v');
    totalRow.appendChild(totalV);
    totalRow.appendChild(makeSpan('/ 350', 'ccc-nom-total-max'));
    bcard.appendChild(totalRow);

    function hasType(t) { return sel.some(function (x) { return x.type === t; }); }
    function hasId(id) { return sel.some(function (x) { return x.id === id; }); }
    function hitCount() { return sel.filter(function (x) { return x.type === 'hit'; }).length; }

    function renderBar() {
      bar.innerHTML = '';
      sel.forEach(function (x, i) {
        var c = document.createElement('span');
        c.className = 'ccc-nom-chip';
        c.appendChild(makeSpan(x.label, 'ccc-nom-chip-l'));
        c.appendChild(makeSpan('+' + x.pts, 'ccc-nom-chip-p'));
        var xb = makeButton('×', function () {
          sel.splice(i, 1);
          renderBar();
          paint();
        }, 'btn:bnom:x:' + i);
        xb.className += ' ccc-nom-x';
        c.appendChild(xb);
        bar.appendChild(c);
      });
      totalV.textContent = String(sel.reduce(function (a, x) { return a + x.pts; }, 0));
    }

    var opts = document.createElement('div');
    opts.className = 'ccc-nom-picker';
    bcard.appendChild(opts);

    function addOpt(type, id, label, pts, dis) {
      var b = makeButton(label + ' +' + pts, function () {
        if (dis) return;
        sel.push({ type: type, id: id, label: label + ' +' + pts, pts: pts });
        renderBar();
        paint();
      }, 'btn:bnom:opt:' + id);
      b.className += ' ccc-nom-opt';
      if (dis) b.disabled = true;
      return b;
    }

    function paint() {
      opts.innerHTML = '';
      opts.appendChild(makeNote('好球区 · 每个 +100 · 最多 3 个'));
      var row1 = document.createElement('div');
      row1.className = 'ccc-nom-opts';
      var hits = brotherNominationHits(name);
      hits.forEach(function (h) {
        row1.appendChild(addOpt('hit', h.key, h.label, 100, hasId(h.key) || hitCount() >= 3));
      });
      if (!hits.length) row1.appendChild(makeNote('她没有命中任何好球区特征。'));
      opts.appendChild(row1);

      if (nominationShowProfile()) {
        opts.appendChild(makeNote('风味 · +10'));
        var row2 = document.createElement('div');
        row2.className = 'ccc-nom-opts';
        var fl = p && p.flavor;
        var flName = fl && (fl.name || (typeof fl === 'string' ? fl : ''));
        if (flName) row2.appendChild(addOpt('flavor', flName, flName, 10, hasType('flavor')));
        else row2.appendChild(makeNote('没有风味。'));
        opts.appendChild(row2);
      }

      /* 体质 / 爱液效果是魅魔包的情报层；只装 Core+3C 时没有数据来源，整段不显示。 */
      if (nominationShowProfile()) {
        var bodies = getSpecials(p).filter(function (x) { return x.type === 'body'; });
        opts.appendChild(makeNote('体质 · +10'));
        var row3 = document.createElement('div');
        row3.className = 'ccc-nom-opts';
        if (bodies.length) bodies.forEach(function (x) { row3.appendChild(addOpt('body', x.name, x.name, 10, hasType('body'))); });
        else row3.appendChild(makeNote('没有体质。'));
        opts.appendChild(row3);

        var fx = getSpecials(p).filter(function (x) { return x.type === 'nectar'; });
        opts.appendChild(makeNote('爱液效果 · +10'));
        var row4 = document.createElement('div');
        row4.className = 'ccc-nom-opts';
        if (fx.length) fx.forEach(function (x) { row4.appendChild(addOpt('fx', x.name, x.name, 10, hasType('fx'))); });
        else row4.appendChild(makeNote('没有爱液效果。'));
        opts.appendChild(row4);
      }

      if (S.succ) {
        opts.appendChild(makeNote('3C 认证 · +10'));
        var row5 = document.createElement('div');
        row5.className = 'ccc-nom-opts';
        row5.appendChild(addOpt('cert', 'cert', '3C 认证', 10, hasType('cert') || !isCertified(name)));
        opts.appendChild(row5);
      }

      opts.appendChild(makeNote('自定义 · +10'));
      var cr = document.createElement('div');
      cr.className = 'ccc-row';
      var inp = document.createElement('input');
      inp.className = 'ccc-nom-input';
      inp.maxLength = 18;
      inp.placeholder = '比如：她笑起来很坏';
      cr.appendChild(inp);
      cr.appendChild(makeButton('添加 +10', function () {
        var v = inp.value.trim();
        if (!v || hasType('custom')) return;
        sel.push({ type: 'custom', id: 'custom', label: '自定义：' + v, pts: 10 });
        renderBar();
        paint();
      }, 'btn:bnom:custom'));
      opts.appendChild(cr);
    }

    var actions = document.createElement('div');
    actions.className = 'ccc-row';
    actions.appendChild(makeButton('确认提名', function () {
      if (!sel.length) { log('至少选一个加分点。'); return; }
      var total = sel.reduce(function (a, x) { return a + x.pts; }, 0);
      s.broNominations = s.broNominations || [];
      s.broNominations.push({
        name: name, day: V().gameday || 0, score: total,
        reasons: sel.map(function (x) { return x.label; }),
        anonymous: !!s.anonAll
      });
      log('已提名 ' + displayName + ' · ' + total + ' 分（兄弟榜）。');
      Dialog.close();
    }, 'btn:bnom:confirm'));
    actions.appendChild(makeButton('取消', function () { Dialog.close(); }, 'btn:bnom:cancel'));
    bcard.appendChild(actions);

    root.appendChild(bcard);
    paint();
    renderBar();
  }

//__U7 openNominationPage__
  function openNominationPage(name) {
    if (!brotherIsMale(name)) { try { log('姐妹榜只能提名男人。'); } catch (e) { } return; }
    var s0 = ensureState();
    boardEnsure(s0);
    if (boardIsFull(s0)) { log('榜单已满（' + BOARD_CAP + ' 人），等清榜后再提名。'); return; }
    if (!canNominate()) { log('本周已经提名过了，下周再来。'); return; }
    var body = Dialog.setup('提名 · ' + displayPersonName(name), 'ccc-panel');
    if (!body) return;
    body.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'ccc-root';
    body.appendChild(root);
    renderNominationPage(root, name, ensureState());
    Dialog.open();
  }

//__U8 nominationHits__
  function nominationHits(name) {
    return (boardTraits(name) || []).map(function (k) {
      return { key: k, label: turnonLabel(k) };
    });
  }

//__U9 renderNominationPage__
  function renderNominationPage(root, name, s) {
    var p = npcProfile(name);
    var per = setup.people.expand(name);
    var displayName = displayPersonName(name);
    var sel = [];

    var head = document.createElement('div');
    head.className = 'ccc-card';
    head.appendChild(makeHeader('提名 · ' + displayName));
    head.appendChild(makeNote('魅魔手记 → 提名。选好球区和加分项，确认后送他上姐妹榜。'));
    head.appendChild(makeNote('提名身份：' + (s.anonAll ? '匿名姐妹' : '你的名字（署名）') + '。可在 3C 顶栏切换。'));
    head.appendChild(makeButton('‹ 返回手记', function () { Dialog.close(); openPanel(S._panelTab); }, 'btn:nom:back'));
    root.appendChild(head);

    var card = document.createElement('div');
    card.className = 'ccc-card';
    var top = document.createElement('div');
    top.className = 'ccc-nom-top';
    var av = document.createElement('div');
    av.className = 'ccc-nom-avatar';
    av.textContent = ccc20Initial(displayName);
    top.appendChild(av);
    var info = document.createElement('div');
    info.className = 'ccc-nom-info';
    info.appendChild(makeSpan(displayName, 'ccc-nom-name'));
    info.appendChild(makeNote((per.age || '?') + ' 岁 · 身高 ' + Math.round(per.height || 0) + ' · 肌肉 ' + Math.round(per['muscle'] || 0)));
    var stats = document.createElement('div');
    stats.className = 'ccc-nom-stats';
    [['屌长', per['penis size']], ['屌围', per['penis girth']], ['身高', per.height],
     ['肌肉', per['muscle']], ['臀', per['ass size']], ['年龄', per.age]].forEach(function (x) {
      var d = document.createElement('div');
      d.className = 'ccc-nom-stat';
      d.appendChild(makeSpan(x[0], 'ccc-nom-stat-k'));
      d.appendChild(makeSpan(String(Math.round(Number(x[1]) || 0)), 'ccc-nom-stat-v'));
      stats.appendChild(d);
    });
    info.appendChild(stats);
    top.appendChild(info);
    card.appendChild(top);
    root.appendChild(card);

    var bcard = document.createElement('div');
    bcard.className = 'ccc-card';
    bcard.appendChild(makeHeader('加分点'));
    bcard.appendChild(makeNote('好球区 +100（最多 3）· 风味 / 体质 / 精液 +10 · 自定义 +10 · 3C +10'));
    var bar = document.createElement('div');
    bar.className = 'ccc-nom-bar';
    bcard.appendChild(bar);
    var picker = document.createElement('div');
    picker.className = 'ccc-nom-picker';
    picker.hidden = true;
    bcard.appendChild(picker);
    var totalRow = document.createElement('div');
    totalRow.className = 'ccc-nom-total';
    totalRow.appendChild(makeSpan('提名分', 'ccc-nom-total-k'));
    var totalV = makeSpan('0', 'ccc-nom-total-v');
    totalRow.appendChild(totalV);
    totalRow.appendChild(makeSpan('/ 350', 'ccc-nom-total-max'));
    bcard.appendChild(totalRow);
    var actions = document.createElement('div');
    actions.className = 'ccc-row';
    actions.appendChild(makeButton('确认提名', function () {
      if (!sel.length) { log('至少选一个加分点。'); return; }
      var total = sel.reduce(function (a, x) { return a + x.pts; }, 0);
      s.nominations = s.nominations || [];
      s.nominations.push({
        name: name, day: V().gameday || 0, score: total,
        reasons: sel.map(function (x) { return x.label; }),
        anonymous: !!s.anonAll
      });
      log('已提名 ' + displayName + ' · ' + total + ' 分。');
      Dialog.close();
      openPanel(S._panelTab);
    }, 'btn:nom:confirm'));
    actions.appendChild(makeButton('取消', function () { Dialog.close(); }, 'btn:nom:cancel'));
    bcard.appendChild(actions);
    root.appendChild(bcard);

    var hits = nominationHits(name);
    var tags = [];
    if (p.flavor) tags.push({ type: 'tag-flavor', id: 'flavor', label: p.flavor.name, color: '#efe3d2', eff: tagEffectText(p.flavor.name) });
    getSpecials(p).forEach(function (st) {
      if (st.type === 'body') tags.push({ type: 'tag-body', id: 'body', label: st.name, color: st.ring, eff: tagEffectText(st.name) });
      if (st.type === 'semen') tags.push({ type: 'tag-semen', id: 'semen', label: st.name, color: st.ring, eff: tagEffectText(st.name) });
    });

    function hitCount() { return sel.filter(function (x) { return x.type === 'hit'; }).length; }
    function hasType(t) { return sel.some(function (x) { return x.type === t; }); }
    function hasId(id) { return sel.some(function (x) { return x.id === id; }); }
    function canAdd() {
      if (hitCount() < 3 && hits.some(function (h) { return !hasId(h.key); })) return true;
      if (!hasType('tag-flavor') && tags.some(function (t) { return t.type === 'tag-flavor'; })) return true;
      if (!hasType('tag-body') && tags.some(function (t) { return t.type === 'tag-body'; })) return true;
      if (!hasType('tag-semen') && tags.some(function (t) { return t.type === 'tag-semen'; })) return true;
      if (!hasType('cert') && !isCertified(name)) return true;
      if (!hasType('custom')) return true;
      return false;
    }

    function renderBar() {
      bar.innerHTML = '';
      sel.forEach(function (x, i) {
        var c = document.createElement('span');
        c.className = 'ccc-nom-chip' + (x.type === 'hit' ? '' : ' tag');
        c.appendChild(makeSpan(x.label, 'ccc-nom-chip-l'));
        c.appendChild(makeSpan('+' + x.pts, 'ccc-nom-chip-p'));
        var xb = makeButton('×', function () {
          sel.splice(i, 1);
          if (!canAdd()) picker.hidden = true;
          renderBar();
        }, 'btn:nom:x:' + i);
        xb.className += ' ccc-nom-x';
        c.appendChild(xb);
        bar.appendChild(c);
      });
      if (canAdd()) {
        var pb = makeButton('+', function () {
          picker.hidden = !picker.hidden;
          if (!picker.hidden) renderPicker();
        }, 'btn:nom:plus');
        pb.className += ' ccc-nom-plus';
        pb.title = '添加加分点';
        bar.appendChild(pb);
      }
      totalV.textContent = String(sel.reduce(function (a, x) { return a + x.pts; }, 0));
    }

    function opt(type, id, label, note, pts, color, forceDis) {
      var dis = forceDis || (type === 'hit' ? (hasId(id) || hitCount() >= 3) : hasType(type));
      var b = makeButton('', function () {
        if (dis) return;
        sel.push({ type: type, id: id, label: label, pts: pts });
        picker.hidden = true;
        renderBar();
      }, 'btn:nom:opt:' + id);
      b.className += ' ccc-nom-opt';
      if (dis) b.disabled = true;
      b.innerHTML = (color ? '<i class="ccc-nom-dot" style="background:' + color + '"></i>' : '') +
        '<span class="ccc-nom-opt-l">' + label + '</span>' +
        (note ? '<span class="ccc-nom-opt-s">' + note + '</span>' : '') +
        '<span class="ccc-nom-opt-p">+' + pts + '</span>';
      return b;
    }

    function section(title, hint) {
      var d = document.createElement('div');
      d.className = 'ccc-nom-sec';
      d.appendChild(makeSpan(title, 'ccc-nom-sec-t'));
      d.appendChild(makeSpan(hint, 'ccc-nom-sec-h'));
      return d;
    }

    function renderPicker() {
      picker.innerHTML = '';
      picker.appendChild(section('好球区', '每个 +100 · 最多 3 个'));
      var hg = document.createElement('div');
      hg.className = 'ccc-nom-opts';
      hits.forEach(function (h) { hg.appendChild(opt('hit', h.key, h.label, '', 100, '')); });
      picker.appendChild(hg);

      /* 没有魅魔包时，体质 / 精液效果没有数据来源，整段不显示（风味仍保留）。 */
      nominationTagCats().forEach(function (t) {
        var label = t === 'tag-flavor' ? '风味' : (t === 'tag-body' ? '体质' : '精液效果');
        var list = tags.filter(function (x) { return x.type === t; });
        picker.appendChild(section(label, '+10'));
        var g = document.createElement('div');
        g.className = 'ccc-nom-opts';
        list.forEach(function (x) { g.appendChild(opt(t, x.id, x.label, x.eff, 10, x.color)); });
        picker.appendChild(g);
      });

      picker.appendChild(section('3C 认证', '+10'));
      var cg = document.createElement('div');
      cg.className = 'ccc-nom-opts';
      cg.appendChild(opt('cert', 'cert', '3C 认证', isCertified(name) ? '已盖章' : '未认证', 10, '', !isCertified(name)));
      picker.appendChild(cg);

      picker.appendChild(section('自定义', '+10 · 一句话理由'));
      var cr = document.createElement('div');
      cr.className = 'ccc-row';
      var inp = document.createElement('input');
      inp.className = 'ccc-nom-input';
      inp.maxLength = 18;
      inp.placeholder = '比如：他抽事后烟的样子太好笑';
      cr.appendChild(inp);
      cr.appendChild(makeButton('添加 +10', function () {
        var v = inp.value.trim();
        if (!v) { log('写一句再添加。'); return; }
        if (hasType('custom')) return;
        sel.push({ type: 'custom', id: 'custom', label: '自定义：' + v, pts: 10 });
        picker.hidden = true;
        renderBar();
      }, 'btn:nom:custom'));
      picker.appendChild(cr);
    }

    renderBar();
  }

//__U10 nominationTagCats__
  /* 提名页可加的 tag 类别：体质 / 精液效果 是魅魔包的情报层，没有魅魔包就没有数据来源。 */
  function nominationTagCats() {
    return S.succ ? ['tag-flavor', 'tag-body', 'tag-semen'] : [];
  }

//__U10a nominationShowProfile__
  function nominationShowProfile() { return !!S.succ; }

//__U10b injectNpcCardsCore__
  function injectNpcCardsCore() {
    try {
      var name = V().npctodisplay || V().eventnpc;
      if (name && typeof name === 'object') name = name.person;
      if (!name || typeof name !== 'string') return;
      var host = document.querySelector('.npc-display-container');
      if (!host) return;
      inject3cCard(host, name);
      ensureNpc3cTab(host);
      npc3cApply(host);
    } catch (e) { console.error('[CCC] injectNpcCardsCore', e); }
  }

/* 2026-12-03：NPC 窗口的「3C」标签页由 Core 统一提供（CORE.npcTab），
 * 3C 只负责把 3C 手记卡登记进去、并在 Dialog 打开时补建卡片。 */

//__U10a npc3cTabCore__
  function npc3cTabCore() { return (CORE && CORE.npcTab) ? CORE.npcTab : null; }

//__U10b ensureNpc3cTab__
  function ensureNpc3cTab(host) {
    var tab = npc3cTabCore();
    if (!tab) return null;
    tab.addCard("#ccc-3c-card");
    return tab.ensure(host);
  }

//__U10c npc3cApply__
  function npc3cApply(host) {
    var tab = npc3cTabCore();
    if (tab) tab.apply(host);
  }

//__U10d npc3cSelect__
  function npc3cSelect(host, on) {
    var tab = npc3cTabCore();
    if (tab) tab.select(host, on);
  }

//__U10e watchNpc3cDialogs__
  var npc3cObserver = null;
  function watchNpc3cDialogs() {
    if (npc3cObserver || !window.MutationObserver) return;
    var pending = false;
    npc3cObserver = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () {
        pending = false;
        try {
          var host = document.querySelector(".npc-display-container");
          if (!host) return;
          if (!host.querySelector) return;
          var bar = host.querySelector(".tabgroup-bar");
          if (!bar) return;
          if (!document.getElementById("ccc-3c-card")) { injectNpcCardsCore(); return; }
          npc3cApply(host);
        } catch (e) { }
      }, 120);
    });
    npc3cObserver.observe(document.body, { childList: true, subtree: true });
  }

//__U11 inject3cCard__
  function inject3cCard(host, name) {
    try {
      if (!host || !name) return;
      if (!S.app) return;
      var old = document.getElementById('ccc-3c-card');
      if (old && old.parentNode) old.parentNode.removeChild(old);

      var card = document.createElement('div');
      card.id = 'ccc-3c-card';
      card.className = 'ccc-card';
      card.appendChild(makeHeader('3C 手记'));

      var female = false;
      try { female = strictGender(name) === 'female'; } catch (e) { female = false; }

      /* 3C 认证 / 奖项都依赖魅魔包的数据；只装 Core+3C 时整段不显示。 */
      if (S.succ) {
        var cert = false;
        try { cert = !!isCertified(name); } catch (e) { cert = false; }
        var row = document.createElement('div');
        row.className = 'ccc-row';
        row.appendChild(makeSpan('3C 认证', 'ccc-row-name'));
        row.appendChild(makeSpan(cert ? '已认证' : '未认证', cert ? 'ccc-ok' : 'ccc-note'));
        card.appendChild(row);

        try { card.appendChild(buildNpcAwardsNode(npcAwardsData(name))); } catch (e) { }
      }

      if (female) {
        if (S.app.nominateBrother) {
          var nom = makeButton('提名 · 送她上兄弟榜', function () { S.app.nominateBrother(name); }, 'btn:nominate:n:' + name);
          if (!(S.app.canBrotherNominate && S.app.canBrotherNominate())) {
            nom.disabled = true;
            nom.classList.add('ccc-btn-off');
          }
          card.appendChild(nom);
        }
      } else {
        var can = false;
        try { can = !!(S.app.canNominate && S.app.canNominate() && S.app.canNominateBrother && S.app.canNominateBrother(name)); } catch (e) { can = false; }
        if (can) {
          card.appendChild(makeButton('提名 · 送他上姐妹榜', function () { S.app.nominate(name); }, 'btn:nominate:' + name));
        }
        var clue = null;
        try { clue = S.app.clueForNpc ? S.app.clueForNpc(name) : null; } catch (e) { clue = null; }
        if (clue && clue.status === 'searching') {
          var btn = makeButton('发现线索', function () {
            if (S.app && S.app.discoverClue) S.app.discoverClue(clue, name);
            refreshPanel();
          }, 'btn:clue:' + name);
          card.appendChild(btn);
        }
      }

      var succ = document.getElementById('ccc-npc-card');
      /* 有魅魔卡 → 排在它下面；没有魅魔卡（只装 Core+3C）→ 放到容器末尾。
       * 之前用 host.firstChild 会插到固定的页头前面，看起来就像「卡片没出现」。 */
      if (succ && succ.parentNode === host && host.insertBefore) host.insertBefore(card, succ.nextSibling);
      else host.appendChild(card);
    } catch (e) {
      console.error('[CCC] inject3cCard', e);
    }
  }

//__U12 npcAwardsData__
  function npcAwardsData(name) {
    var s = ensureState();
    var female = strictGender(name) === 'female';
    var isBrother = female;
    var entries = isBrother ? ((s.bro && s.bro.entries) || []) : ((s.board && s.board.entries) || []);
    var rank = boardRankOf(entries, name);
    var e = null;
    for (var i = 0; i < entries.length; i++) {
      if (boardName(entries[i]) === name) { e = entries[i]; break; }
    }
    var cert = false;
    try { cert = !!isCertified(name); } catch (err) { cert = false; }
    return {
      cert: cert, badge: !!(e && e.badge), tier: boardTier(rank, isBrother), isBrother: isBrother,
      testChamp: !!s.testAllChamp
    };
  }

//__U13 buildNpcAwardsNode__
  function buildNpcAwardsNode(d) {
    var wrap = document.createElement('div');
    wrap.id = 'ccc-npc-awards';
    wrap.className = 'ccc-npc-awards';
    var label = document.createElement('div');
    label.className = 'a-label';
    label.textContent = '奖项';
    wrap.appendChild(label);
    var row = document.createElement('div');
    row.className = 'a-row';
    if (d.cert) {
      var m = document.createElement('div');
      m.className = 'a-3c';
      m.innerHTML = '<span class="coin">3C</span><span class="t">认证</span><span class="s">Cuisine · Constitution · Cum</span>';
      row.appendChild(m);
    }
    if (d.badge) {
      var c = document.createElement('span');
      c.className = 'a-chip champ' + (d.isBrother ? ' pink' : '');
      c.textContent = boardChampLabel(d.isBrother);
      row.appendChild(c);
    }
    if (d.testChamp) {
      var tc = document.createElement('span');
      tc.className = 'a-chip champ test';
      tc.textContent = '头牌';
      row.appendChild(tc);
    }
    if (d.tier) {
      var t = document.createElement('span');
      t.className = 'a-chip' + (d.isBrother ? ' pink' : '');
      t.textContent = d.tier.full;
      row.appendChild(t);
    }
    if (!row.children.length) {
      var em = document.createElement('span');
      em.className = 'a-empty';
      em.textContent = '暂无奖项';
      row.appendChild(em);
    }
    wrap.appendChild(row);
    return wrap;
  }

//__U14 renderNpcAwardsOnPage__
  function renderNpcAwardsOnPage() {
    try {
      var name = V().npctodisplay || V().eventnpc;
      if (name && typeof name === 'object') name = name.person;
      if (!name || typeof name !== 'string') return;
      var host = document.querySelector('.npc-display-container');
      if (!host) return;
      placeNpcAwards(host, name);
    } catch (e) { }
  }

//__U15 placeNpcAwards__
  function placeNpcAwards(host, name) {
    if (!host) return;
    var d = npcAwardsData(name);
    var sig = [d.cert ? 1 : 0, d.badge ? 1 : 0, d.testChamp ? 1 : 0,
      d.isBrother ? 1 : 0, d.tier ? d.tier.key : '-'].join('|');
    var old = document.getElementById('ccc-npc-awards');
    /* 数据没变、还在同一个容器里：不重建（否则 MutationObserver 会反复触发、滚动被拽回顶部） */
    if (old && old.parentNode === host && old.getAttribute('data-sig') === sig) {
      var card0 = document.getElementById('ccc-npc-card');
      if (card0 && card0.parentNode === host && old.nextSibling !== card0) host.insertBefore(old, card0);
      return;
    }
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var card = document.getElementById('ccc-npc-card');
    var node = buildNpcAwardsNode(d);
    node.setAttribute('data-sig', sig);
    if (card && card.parentNode === host) host.insertBefore(node, card);
    else host.insertBefore(node, host.firstChild);
  }

//__U16 runSelfCheck__
  function runSelfCheck() {
    var s = ensureState();
    var out = [];

    function chk(name, fn) {
      var ok = false;
      var detail = '';
      try {
        var r = fn();
        if (r === true) ok = true;
        else if (typeof r === 'string') detail = r;
        else detail = '返回 ' + r;
      } catch (e) {
        detail = e && e.message ? e.message : String(e);
      }
      out.push({ name: name, ok: ok, detail: detail });
    }

    chk('tag 表完整（颜色/类）', function () {
      var bad = SPECIAL_TAGS.filter(function (x) {
        return !x.name || !x.ring || !x.cls;
      });
      return bad.length ? ('缺字段：' + bad.map(function (x) { return x.name; }).join('、')) : true;
    });

    chk('风味表完整（颜色 / 复合构成）', function () {
      var bad = [];
      FLAVORS.forEach(function (f) {
        if (!Array.isArray(f.parts) || !f.parts.length) {
          if (!f.color) bad.push(f.name);
        } else {
          f.parts.forEach(function (p) {
            if (!flavorDef(p)) bad.push(f.name + '→' + p);
          });
        }
      });
      return bad.length ? ('有问题：' + bad.join('、')) : true;
    });

    chk('风味名字唯一', function () {
      var seen = {};
      var dup = [];
      FLAVORS.forEach(function (f) {
        if (seen[f.name]) dup.push(f.name);
        seen[f.name] = 1;
      });
      return dup.length ? ('重复：' + dup.join('、')) : true;
    });

    /* 0.49.0：原来写死 27（14 + 8 + 5），但精液 tag 早就是 6 个（多了「润养」），
     * 所以这条自检一直在误报。改成按实际表长算，以后再加 tag 也不会错。 */
    chk('图鉴条目 = 风味 ' + (BASE_FLAVORS.length + COMPOSITE_FLAVORS.length) +
      ' + 体质 ' + SPECIAL_TAGS.filter(function (x) { return x.type === 'body'; }).length +
      ' + 精液 ' + SPECIAL_TAGS.filter(function (x) { return x.type === 'semen'; }).length, function () {
      var n = allEntryKeys().length;
      var want = BASE_FLAVORS.length + COMPOSITE_FLAVORS.length + SPECIAL_TAGS.length;
      return n === want ? true : ('实际 ' + n + '，应为 ' + want);
    });

    chk('女性图鉴条目 = 10（4 + 3 + 3）', function () {
      var n = NECTAR_CODEX_CATS.reduce(function (sum, c) { return sum + codexList(c.id).length; }, 0);
      return n === 10 ? true : ('实际 ' + n);
    });

    chk('特殊图鉴 = 特殊精液 ' + liquidList('specialSemen').length +
      ' + 特殊爱液 ' + liquidList('specialNectar').length, function () {
      var sem = liquidList('specialSemen').map(function (x) { return x.name; });
      var nec = liquidList('specialNectar').map(function (x) { return x.name; });
      if (!sem.length || sem.indexOf('普通精液') < 0) return '特殊精液缺普通精液：' + sem.join('、');
      if (!nec.length) return '特殊爱液为空';
      var bad = ['女 NPC 爱液', '主角爱液'].filter(function (n) { return nec.indexOf(n) < 0; });
      if (bad.length) return '特殊爱液缺：' + bad.join('、');
      return true;
    });

    chk('液体图鉴不进 tag 收录进度（总数不变）', function () {
      var tp = codexTotalProgress();
      var tags = BASE_FLAVORS.length + COMPOSITE_FLAVORS.length + SPECIAL_TAGS.length;
      return tp.total === tags ? true : ('total ' + tp.total + '，应为 ' + tags);
    });

    /* 0.56.0：炼化拆两条线 + 炼丹蓝图 */
    chk('炼化两条线（她的爱液 / 男方精液），都是 1:1', function () {
      if (CAULDRON_CAP !== 20) return '满鼎 ' + CAULDRON_CAP + '，应为 20';
      if (REFINE_MODE_IDS.length !== 2) return '线数 ' + REFINE_MODE_IDS.length;
      var need = ['flavor', 'body', 'semen'].filter(function (c) {
        return REFINE_MODES.semen.cats.indexOf(c) < 0;
      });
      if (need.length) return '男方线缺类别 ' + need.join(',');
      return REFINE_MODES.nectar.cats.length === 3 ? true : '女方线类别数 ' + REFINE_MODES.nectar.cats.length;
    });

    chk('炼化时长 = 4 小时 × 未学 tag 数', function () {
      return refineHoursFor(0) === 0 && refineHoursFor(1) === 4 &&
        refineHoursFor(2) === 8 && refineHoursFor(3) === 12 ? true :
        [0, 1, 2, 3].map(refineHoursFor).join(' / ');
    });

    chk('学会的 tag 都有炼丹蓝图', function () {
      var bad = [];
      LEARN_CATS.forEach(function (cat) {
        (s.learned[cat] || []).forEach(function (it) {
          var hit = (s.blueprints || []).some(function (b) {
            return b.cat === cat && b.name === it.name;
          });
          if (!hit) bad.push(tagCatLabel(cat) + '「' + it.name + '」');
        });
      });
      return bad.length ? ('缺蓝图：' + bad.join('、')) : true;
    });

    /* 0.58.0：丹药 / 炼丹 */
    chk('丹方默认配方能开炉（三种液体，总额 >0 且 ≤ 满鼎）', function () {
      var cat = LEARN_CATS.filter(function () { return true; });
      for (var i = 0; i < cat.length; i++) {
        var rec = defaultRecipeFor(cat[i]);
        var t = recipeTotal(rec);
        if (t <= 0 || t > CAULDRON_CAP) return tagCatLabel(cat[i]) + ' 配方 ' + t + ' ml';
      }
      return true;
    });

    chk('丹药仓库结构正确（id / cat / name / src）', function () {
      var bad = (s.pills || []).filter(function (p) {
        return !p.id || !p.name || LEARN_CATS.indexOf(p.cat) < 0;
      });
      return bad.length ? (bad.length + ' 颗脏数据') : true;
    });

    chk('丹药分女用 / 男用（爱液效果只女用，精液效果只男用，风味/体质两边都有）', function () {
      if (pillUse('semen') !== 'male') return 'semen → ' + pillUse('semen');
      if (pillUse('fx') !== 'female') return 'fx → ' + pillUse('fx');
      var bad = (s.pills || []).filter(function (p) {
        if (p.cat === 'semen' && p.use !== 'male') return true;
        if (p.cat === 'fx' && p.use !== 'female') return true;
        return p.use !== 'male' && p.use !== 'female';
      });
      if (bad.length) return bad.length + ' 颗 use 与类别冲突';
      var bps = (s.blueprints || []).filter(function (b) {
        if (b.cat === 'semen' && b.use !== 'male') return true;
        if (b.cat === 'fx' && b.use !== 'female') return true;
        return b.use !== 'male' && b.use !== 'female';
      });
      return bps.length ? (bps.length + ' 条丹方 use 冲突') : true;
    });

    chk('复合风味机制已删除', function () {
      return COMPOSITE_FLAVORS.length === 0 && !isCompositeFlavor('奶栗');
    });

    chk('储精袋 ml 与池子一致', function () {
      var sum = (s.storage.pool || []).reduce(function (a, e) { return a + (Number(e.ml) || 0); }, 0);
      return Math.abs(sum - s.storage.ml) < 0.05 ? true : ('pool=' + sum.toFixed(2) + ' ml=' + s.storage.ml.toFixed(2));
    });

    chk('精华不超过上限', function () {
      return s.essence <= s.essenceCap ? true : (s.essence + ' > ' + s.essenceCap);
    });

    chk('NPC 精液上限都在 5..20', function () {
      var bad = Object.keys(s.npcSemen || {}).filter(function (n) {
        var p = s.npcSemen[n];
        return !(p && p.cap >= 5 && p.cap <= 20);
      });
      return bad.length ? ('越界：' + bad.join('、')) : true;
    });

    chk('体力上限在合理区间', function () {
      var pc = pcStaminaMax();
      if (pc < 6 || pc > 40) return 'pc=' + pc;
      var any = Object.keys(s.npcSemen || {})[0];
      if (any) {
        var npc = npcStaminaMax(npcProfile(any));
        if (npc < 4 || npc > 24) return 'npc=' + npc;
      }
      return true;
    });

    chk('未知名字有兜底颜色', function () {
      var a = flavorColor('__不存在__');
      var b = bodyRingColor('__不存在__');
      return (a && b) ? true : ('flavor=' + a + ' body=' + b);
    });

    chk('need 键名都在原版白名单里', function () {
      var list = (setup.Needs && setup.Needs.plainlist) || [];
      if (!list.length) return true;   // 拿不到白名单就跳过
      var bad = Object.keys(NEED).filter(function (k) { return list.indexOf(NEED[k]) < 0; });
      return bad.length ? ('不在白名单：' + bad.map(function (k) { return NEED[k]; }).join('、')) : true;
    });

    chk('风味效果键名合法', function () {
      var ok = ['rest', 'relaxation', 'attention', 'food', 'bladder', 'hygiene', 'composure',
        'release', 'arousal', 'satisfaction', 'pain', 'humiliation', 'drunkenness'];
      var bad = [];
      FLAVORS.forEach(function (f) {
        Object.keys(f.effects || {}).forEach(function (k) {
          if (ok.indexOf(k) < 0) bad.push(f.name + ':' + k);
        });
      });
      return bad.length ? bad.join('、') : true;
    });

    /* 0.54.0：爱液 / 肉鼎 / 赋相 的数据结构 */
    chk('主角爱液槽字段齐全', function () {
      var s2 = ensureState();
      var n = s2.pcNectar;
      if (!n || typeof n !== 'object') return 'pcNectar 缺失';
      if (!(n.cap > 0)) return 'cap=' + n.cap;
      if (!(n.cur >= 0 && n.cur <= n.cap)) return 'cur=' + n.cur;
      return true;
    });

    chk('肉鼎三路字段齐全', function () {
      var s2 = ensureState();
      if (!Array.isArray(s2.cauldron.female)) return 'female 不是数组';
      if (s2.cauldron.own < 0 || s2.cauldron.semen < 0) return 'own/semen 负数';
      return true;
    });

    chk('赋相数据结构齐全', function () {
      var s2 = ensureState();
      var bad = TAG_CATS.filter(function (c) { return !Array.isArray(s2.learned[c]); });
      if (bad.length) return 'learned 缺 ' + bad.join(',');
      if (!Array.isArray(s2.loadout.body) || !Array.isArray(s2.loadout.fx)) return 'loadout 缺数组';
      return true;
    });

    if (window.CCC && window.CCC.__selfCheckExtras) {
      window.CCC.__selfCheckExtras.forEach(function (x) { chk(x.name, x.fn); });
    }

    var failed = out.filter(function (x) { return !x.ok; });
    log('自检：' + (out.length - failed.length) + '/' + out.length + ' 通过' +
      (failed.length ? '，失败 ' + failed.map(function (x) { return x.name; }).join('、') : ''));
    return out;
  }

//__U17 checkBoardSeen__
  function checkBoardSeen() {
    var s = ensureState();
    if (!s.boardSeen) return;
    var name = V().npctodisplay || V().eventnpc;
    if (name && typeof name === 'object') name = name.person;
    if (!name || typeof name !== 'string') return;
    var rec = s.boardSeen[name];
    if (!rec) return;
    var known = false;
    try { known = setup.people.is_known(name); } catch (e) { }
    if (known) { delete s.boardSeen[name]; return; }
    try { setup.people.become_known(name); } catch (e) { }
    delete s.boardSeen[name];
    var disp = name;
    try { disp = setup.people.get_display_name(name); } catch (e) { }
    var msg = '你认得他——榜上的 ' + disp + (rec.rank ? '，第 ' + rec.rank + ' 名' : '') + '。名字对上了。';
    try {
      if (window.UI && typeof UI.alert === 'function') UI.alert(msg);
      else log(msg);
    } catch (e) { log(msg); }
  }

//__U18 APP_NAME__
  var APP_NAME = '3C';

//__U19 appIconDataUri__
  function appIconDataUri() {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#c8558c"/><stop offset="1" stop-color="#7a2f57"/></linearGradient></defs>' +
      '<rect width="64" height="64" rx="14" fill="url(#g)"/>' +
      '<text x="32" y="41" font-family="Arial,sans-serif" font-size="24" font-weight="bold" fill="#fff" text-anchor="middle">3C</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

//__U20 registerModernUtility__
  function registerModernUtility() {
    try {
      if (!window.ModernUtilityApps || typeof window.ModernUtilityApps.register !== 'function') return false;
      if (window.ModernUtilityApps._cccRegistered) return true;
      window.ModernUtilityApps.register({
        id: 'ccc', name: APP_NAME, icon: { src: appIconDataUri() }, color: '#a03269',
        render: function (content) { renderLedger(content, { host: 'modernutility' }); }
      });
      window.ModernUtilityApps._cccRegistered = true;
      /* 0.43.2：不再自动装进手机；玩家去应用市场点「下载」。
       * 旧档（0.43.1 及以前）由我们自动装上的，迁移时卸掉一次，让市场重新出现下载按钮。 */
      try {
        var s = ensureState();
        s.phone = s.phone || {};
        if (window.ModernUtilityStore && typeof window.ModernUtilityStore.uninstall === 'function' && s.phone.installedInPhoneMod) {
          window.ModernUtilityStore.uninstall('ccc');
          s.phone.installedInPhoneMod = false;
        }
      } catch (e) { }
      return true;
    } catch (e) {
      return false;
    }
  }

//__U21 openLedger__
  function openLedger(tab) {
    try {
      var s = ensureState();
      S._ledgerOpen = true;
      if (tab) S._ledgerTab = tab;
      if (!S._ledgerTab) S._ledgerTab = 'home';
      var body = Dialog.setup(APP_NAME, 'phone-dialog');
      if (!body) return;
      body.innerHTML = '';
      var root = document.createElement('div');
      root.className = 'ccc-ledger-root';
      body.appendChild(root);
      renderLedger(root, { host: 'native' });
      Dialog.open();
    } catch (e) {
      console.error('[CCC] openLedger', e);
    }
  }

//__U22 ccc20Esc__
  function ccc20Esc(x) { return escHtml(String(x == null ? '' : x)); }

//__U23 ccc20Initial__
  function ccc20Initial(name) {
    var n = String(name || '').replace(/[·\s].*$/, '');
    return n ? n.charAt(0).toUpperCase() : '?';
  }

//__U24 ccc20Avatar__
  function ccc20Avatar(name, size) {
    var cls = ['a1', 'a2', 'a3', 'a4', 'a5'][boardHash(String(name || '')) % 5];
    var st = size ? ' style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.36) + 'px"' : '';
    return '<span class="avatar ' + cls + '"' + st + '>' + ccc20Esc(ccc20Initial(name)) + '</span>';
  }

//__U25 ccc20Svg__
  function ccc20Svg(path, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
  }

//__U26 CCC20_ICON__
  var CCC20_ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M9 21h6M10 17h4v4h-4z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    share: '<path d="M12 16V4M8 8l4-4 4 4"/><path d="M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    heart: '<path d="M12 20s-7-4.5-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.5 12 20 12 20z"/>',
    comment: '<path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-7a8 8 0 1 1 18-4z"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>'
  };

//__U27 ccc20Icon__
  function ccc20Icon(name, size) { return ccc20Svg(CCC20_ICON[name] || CCC20_ICON.spark, size); }

//__U28 ccc20Top__
  function ccc20Top(s, opts) {
    var top = document.createElement('div');
    top.className = 'ccc20-top';
    var back = opts.host !== 'modernutility';
    if (back) {
      var backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'ccc20-backbtn';
      backBtn.title = '返回手机';
      backBtn.textContent = '‹';
      backBtn.addEventListener('click', function () {
        try {
          Dialog.close();
          if (setup.phone && typeof setup.phone.open_main === 'function') setup.phone.open_main();
        } catch (e) { }
      });
      top.appendChild(backBtn);
    }
    var logo = document.createElement('div');
    logo.className = 'ccc20-logo';
    logo.textContent = '3C';
    top.appendChild(logo);
    var brand = document.createElement('div');
    brand.className = 'ccc20-brand';
    brand.innerHTML = 'Campus<small>今晚的校园，有点热闹</small>';
    top.appendChild(brand);
    var anonBtn = document.createElement('button');
    anonBtn.type = 'button';
    anonBtn.className = 'ccc20-anonbtn' + (s.anonAll ? ' on' : '');
    anonBtn.textContent = s.anonAll ? '匿名' : '真名';
    anonBtn.title = s.anonAll ? '匿名模式：发帖 / 评论 / 提名都匿名' : '真名模式：发帖 / 评论 / 提名用真名';
    anonBtn.addEventListener('click', function () {
      s.anonAll = !s.anonAll;
      s.boardPcAnonymous = s.anonAll;
      anonBtn.classList.toggle('on', s.anonAll);
      anonBtn.textContent = s.anonAll ? '匿名' : '真名';
      anonBtn.title = s.anonAll ? '匿名模式：发帖 / 评论 / 提名都匿名' : '真名模式：发帖 / 评论 / 提名用真名';
    });
    top.appendChild(anonBtn);
    var bal = document.createElement('div');
    bal.className = 'ccc20-balance';
    bal.textContent = '✦ ' + Math.round(Number(s.essence) || 0) + ' · ¥' + Math.round(Number(V().pcmoney) || 0);
    top.appendChild(bal);
    return top;
  }

//__U29 ccc20Nav__
  function ccc20Nav(active, body) {
    var nav = document.createElement('nav');
    nav.className = 'ccc20-nav';
    var items = [['home', '首页', 'home'], ['clues', '线索', 'compass'], ['board', '榜单', 'trophy']];
    items.forEach(function (x) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = active === x[0] ? 'on' : '';
      b.setAttribute('data-ccc-key', 'tab:' + x[0]);
      b.innerHTML = ccc20Icon(x[2], 22) + '<span>' + x[1] + '</span>';
      b.addEventListener('click', function () {
        S._ledgerTab = x[0];
        S._boardDetail = null;
        S._broDetail = null;
        S._findPost = null;
        S._findCompose = false;
        Array.prototype.forEach.call(nav.children, function (c) {
          c.classList.toggle('on', c === b);
        });
        renderLedgerBody(body, ensureState());
        body.scrollTop = 0;
      });
      nav.appendChild(b);
    });
    return nav;
  }

//__U30 ccc20PageHead__
  function ccc20PageHead(eyebrow, title, sub, right) {
    return '<div class="page-head"><div class="eyebrow">' + ccc20Esc(eyebrow) + '</div>' +
      '<div class="h1">' + ccc20Esc(title) + '</div>' +
      (sub ? '<div class="sub">' + ccc20Esc(sub) + '</div>' : '') +
      (right || '') + '</div>';
  }

//__U31 ccc20HeartTotal__
  function ccc20HeartTotal(e) {
    return Object.keys(e.hearts || {}).reduce(function (a, k) { return a + (Number(e.hearts[k]) || 0); }, 0);
  }

//__U32 renderLedger__
  function renderLedger(root, opts) {
    opts = opts || {};
    var s = ensureState();
    /* 每次从桌面打开都先落回榜；app 内切 tab 走 renderLedgerBody，不受影响。 */
    if (opts.host === 'modernutility') S._ledgerTab = 'home';
    S._boardDetail = null;
    S._broDetail = null;
    S._findPost = null;
    S._findCompose = false;
    root.innerHTML = '';
    if (!s.appIntroSeen) {
      renderHeart(root, opts);
      return;
    }

    var shell = document.createElement('div');
    shell.className = 'ccc20';
    shell.appendChild(ccc20Top(s, opts));

    var body = document.createElement('div');
    body.className = 'ccc20-body';
    shell.appendChild(body);
    shell.appendChild(ccc20Nav(S._ledgerTab || 'home', body));
    root.appendChild(shell);
    renderLedgerBody(body, s);
    if (!s.appNoticeSeen) showAppNotice();
  }

//__U33 renderHeart__
  function renderHeart(root, opts) {
    var s = ensureState();
    var wrap = document.createElement('div');
    wrap.className = 'ccc20-splash';
    var logo = document.createElement('div');
    logo.className = 'logo';
    logo.textContent = '3C';
    wrap.appendChild(logo);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'heart';
    btn.textContent = '♥';
    btn.addEventListener('click', function () {
      s.appIntroSeen = true;
      S._ledgerTab = 'home';
      renderLedger(root, opts);
    });
    wrap.appendChild(btn);
    var hint = document.createElement('div');
    hint.className = 'hint';
    hint.textContent = '点一下，进去看看';
    wrap.appendChild(hint);
    root.appendChild(wrap);
  }

//__U33a phoneOverlayHost__
  /* 3C 可能跑在 ModernUtility 的手机里；那是一个 showModal() 的 <dialog>，
   * 处在浏览器 top layer，body 上再大的 z-index 也盖不过它。
   * 所以弹窗要挂进手机 dialog，才能按「手机 → 手机弹窗 → 弹窗里的弹窗」叠。 */
  function phoneOverlayHost() {
    try {
      if (document.querySelectorAll) {
        var list = document.querySelectorAll('dialog.cot-floating-ui[open]');
        for (var i = list.length - 1; i >= 0; i--) {
          var id = list[i].getAttribute ? (list[i].getAttribute('data-floating-id') || '') : '';
          if (id.indexOf(':phone') >= 0) return list[i];
        }
      }
      if (document.querySelector) {
        var one = document.querySelector('dialog.cot-floating-ui[open]');
        if (one) return one;
      }
    } catch (e) { }
    return null;
  }

//__U33b mountOverlay__
  function mountOverlay(back) {
    var host = phoneOverlayHost();
    if (host && host.appendChild) {
      try { back.classList.add('ccc-in-phone'); } catch (e) { }
      host.appendChild(back);
    } else {
      document.body.appendChild(back);
    }
    return back;
  }

//__U34 showDocPopup__
  function showDocPopup(title, body) {
    var old = document.querySelector && document.querySelector('.ccc-consent-doc-back');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var back = document.createElement('div');
    back.className = 'ccc-consent-doc-back';
    var box = document.createElement('div');
    box.className = 'ccc-consent-doc';
    box.innerHTML = '<div class="ccc-consent-doc-title">' + title + '</div>' +
      '<div class="ccc-consent-doc-body">' + body + '</div>';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'ccc-consent-doc-close';
    close.textContent = '我知道了';
    close.addEventListener('click', function () { if (back.parentNode) back.parentNode.removeChild(back); });
    box.appendChild(close);
    back.appendChild(box);
    mountOverlay(back);
    return box;
  }

//__U35 APP_TERMS__
  var APP_TERMS = {
    tos: {
      title: '服务条款',
      body: '<p><b>1. 服务内容</b><br>3C 是校内的匿名交流与榜单服务，提供发帖、回帖、线索、提名和榜单展示。' +
        '3C 不是学校官方平台，榜单与帖子只代表发布者的个人说法。</p>' +
        '<p><b>2. 使用资格</b><br>3C 只面向校内成员。使用 3C 不需要注册账号，你的身份由这台手机和匿名标识决定；' +
        '请不要把手机借给他人代发。</p>' +
        '<p><b>3. 你发布的内容</b><br>帖子、评论、提名、线索都由你自愿发布，发布后会在 3C 内公开展示。' +
        '内容归你，但你允许 3C 在应用内展示、排序、引用和推荐。</p>' +
        '<p><b>4. 榜单规则</b><br>姐妹榜只登记男生，兄弟榜只登记女生。榜单由提名和评论计算；' +
        '3C 可以调整算法、清榜或撤下条目，不保证排名稳定，也不保证符合谁的预期。</p>' +
        '<p><b>5. 变更与中止</b><br>3C 可能因为维护、校园网络或设备问题暂停。如果你违反《可接受使用政策》，' +
        '3C 可以隐藏内容、取消你的提名资格，或停止向你提供服务。</p>' +
        '<p><b>6. 免责</b><br>3C 按现状提供。榜单、评分和评论都是同学写的，' +
        '3C 不对它们的真实性、准确性或由此产生的后果负责。</p>' +
        '<p><b>7. 条款更新</b><br>条款更新会在 app 内公告；继续使用就视为接受更新后的版本。</p>'
    },
    privacy: {
      title: '隐私政策',
      body: '<p><b>1. 收集什么</b><br>你发布的帖子、评论、提名和线索；你的匿名称呼与是否署名；浏览、点赞和评分记录；' +
        '以及存在这台手机上的 3C 设置（匿名 / 真名）。</p>' +
        '<p><b>2. 用来做什么</b><br>展示内容、计算榜单、排序与推荐、处理举报和争议，判断你是否符合提名资格。</p>' +
        '<p><b>3. 会公开什么</b><br>署名发布的内容会显示你的名字；匿名内容只显示匿名标识，' +
        '不会在未告知的情况下与你的真名一起展示。</p>' +
        '<p><b>4. 不收集什么</b><br>3C 不读取你的定位，不动通讯录和相册。帖子里的地点是你自己填的，不是你被跟踪的位置。</p>' +
        '<p><b>5. 保存多久</b><br>内容和榜单记录会留在 3C 里；删除这台设备上的存档会一并清掉。' +
        '已经公开过的内容，可能仍留在别人的截图或记忆里。</p>' +
        '<p><b>6. 你的选择</b><br>顶栏可以随时切换「匿名 / 真名」，只影响之后发布的内容；已发布内容保留发布时的选择。' +
        '你也可以只看不发。</p>' +
        '<p><b>7. 安全</b><br>请勿在帖子或评论里填写真实姓名、住址、联系方式等能指向具体人的信息。</p>'
    },
    aup: {
      title: '可接受使用政策',
      body: '<p><b>1. 禁止的内容</b><br>骚扰、威胁、辱骂、人肉、泄露他人隐私（真实姓名、住址、联系方式、课表等）、' +
        '冒充他人、虚假提名、刷榜刷评论、商业广告，以及任何违法内容。</p>' +
        '<p><b>2. 匿名不是免责</b><br>匿名只隐藏名字，不免除责任；匿名发布的违规内容同样会被处理。</p>' +
        '<p><b>3. 榜单相关</b><br>不得利用榜单或提名在线下骚扰被提名者，不得用假信息操纵排名，不得冒充他人提名。</p>' +
        '<p><b>4. 举报与处理</b><br>被举报的内容会被核实；确认违规的，3C 可以隐藏内容、删除评论、' +
        '取消提名资格或停止服务。</p>' +
        '<p><b>5. 申诉</b><br>如果你觉得处理有误，可以在 app 内向站长说明情况，站长会复核。</p>' +
        '<p><b>6. 隐藏条款</b><br>如果你看到了此条款，那么可以凭借此电话号码 ' +
        '<a class="ccc-consent-link ccc-aup-phone" href="javascript:void(0)">114514789161</a>' +
        ' 领取一张 3C 黑卡：在 JT Ult 百货消费，首笔起 1 天内由 3C 结账' +
        '<span class="ccc-aup-hint">（点号码登记，黑卡次日寄到 Mail Center，每档一次）</span>。</p>'
    },
    help: {
      title: '3C app 说明',
      body: '<p><b>3C 是什么</b><br>3C 是学校里的匿名板：可以发帖找人、给别人留线索、看姐妹榜和兄弟榜。' +
        '它不是学校官方，榜上的话只是同学说的，别当成定论。</p>' +
        '<p><b>第一次打开</b><br>先看三份条款，勾选后进入。顶栏可以切匿名或用真名；' +
        '只影响之后发的内容，之前发的不会改。匿名只是藏名字，不是不用负责。</p>' +
        '<p><b>首页</b><br>上面是本周第一，中间是姐妹榜 / 兄弟榜入口，下面是最近帖子。' +
        '点名字看人，点帖子看回帖；想发帖就点发帖。</p>' +
        '<p><b>人物页的 3C 手记</b><br>点一个人进人物页，能看到他的 3C 认证、奖项和榜上称呼；' +
        '也能在这里提名他 / 她、发现线索。3C 认证和奖项要装了魅魔才会显示。</p>' +
        '<p><b>线索</b><br>一条线索就是：谁、什么特征、在哪、什么时候看到的。' +
        '线索页分「正在寻找」「已找到」「回收站」，可以标记已找到或丢回收站。' +
        '没有线索就发不了寻人贴。在人物页的「3C 手记」里点「发现线索」，会知道线索对应的人；' +
        '刚发现的一段时间里会显示「已发现」，之后按钮消失。</p>' +
        '<p><b>发帖</b><br>求屌是女生找男生，求逼是男生找女生，寻人是找一个具体的人。' +
        '你能发求屌和寻人；求逼帖一般是男生那边发的。发求屌时，从 15 个特征里选你想要的，' +
        '至少选 1 个，每选 1 个花 1000；如果装了魅魔，还能加风味、精液效果、体质，' +
        '每个也是 1000，可以一起选，没有上限。选好后可以套 5 套现成模板，也可以自己写标题和正文。</p>' +
        '<p><b>找不找得到人</b><br>求屌帖会按你选的所有特征去找人，额外加的风味 / 体质 / 效果也会一起看。' +
        '找不到同时满足的人，帖子会发出去，但没人回，也不收钱；找到了就按选的数量收钱，' +
        '回帖和线索都会围着这个人来。</p>' +
        '<p><b>回帖</b><br>帖子发出去后，回帖会按游戏时间慢慢出现，最多 50 条，不会一次全冒出来。' +
        '有的回帖只是赞同或不赞同，有的会带一条线索。别人的帖子，你只能看线索或点「不感兴趣」，拿不走；' +
        '你自己发的帖子，回帖里的线索可以收下，收下后会进线索页。</p>' +
        '<p><b>帖子什么时候清</b><br>每条帖子从发出去那一刻开始算，满 15 天自己消失；不是每月 15 号统一清。' +
        '所以 14 号发的帖子，15 号还在，要满 15 天才会被清。清掉一条帖子时，只会带走它用过的线索，别的线索还在。' +
        '打开 3C 或过时间时结算；不打开不会提前消失。</p>' +
        '<p><b>系统也会发帖</b><br>3C 里的帖子不全是玩家发的，系统也会陆续放一些人的帖子：' +
        '最多同时 24 条，一周最多 2 条，至少隔 6 小时，不会刷屏。</p>' +
        '<p><b>榜单</b><br>姐妹榜排男生，兄弟榜排女生；每边最多 30 人，系统会陆续放人，最多 20 个，' +
        '剩下的靠大家提名。每周可以提名一次（周一刷新）；榜满 30 人就不能再提名。' +
        '提名时选加分点：你喜欢的特征每个 +100，最多选 3 个；风味、体质、爱液或精液效果、' +
        '3C 认证、自己写一句理由，各 +10。</p>' +
        '<p><b>名次和评价</b><br>名次按分数排：提名分加上榜后的好评、差评分，最低 -100。' +
        '你可以给榜上的人写好评或差评，1–5 星；每周最多写 3 条，同一个人只能写一次，' +
        '同一个人一周最多收 10 条评价。也可以给标签点红心应援，红心只是支持，不直接改分数。' +
        '前 3 名、4–10 名、11–30 名有不同称呼：姐妹榜是正牌男、备胎男、舔狗男，' +
        '兄弟榜是上桌女、陪跑女、公交车女。如果一个人的标签被改过，榜上会出现「存疑」和质疑。</p>' +
        '<p><b>榜单什么时候清</b><br>每周一刷新本周的提名和评价额度，但不会整榜清空。' +
        '游戏内每月 1 号：只留第一名，其余全清，第一名的评论、红心和存疑也清掉；' +
        '留下来的第一名会挂上龟冠 / 花魁。' +
        '每月 15 号：清掉最没人讨论的 15 个人；不超过 15 个人就不动。' +
        '1 号和 15 号没打开榜单，之后第一次打开会补做。</p>'
    }
  };

//__U36 markAupClaimed__
  function markAupClaimed(link) {
    if (!link) return;
    link.classList.add('claimed');
    var parent = link.parentNode;
    if (!parent) return;
    if (parent.querySelector) {
      var old = parent.querySelector('.ccc-aup-claimed');
      if (old) return;
      var hint = parent.querySelector('.ccc-aup-hint');
      if (hint && hint.parentNode) hint.parentNode.removeChild(hint);
    }
    var tag = document.createElement('span');
    tag.className = 'ccc-aup-claimed';
    tag.textContent = '（已登记，黑卡次日寄到）';
    if (link.nextSibling) parent.insertBefore(tag, link.nextSibling);
    else parent.appendChild(tag);
  }

//__U37 showCallDialog__
  function showCallDialog() {
    try {
      if (document.querySelector && document.querySelector('.ccc-call-back')) return;
      var back = document.createElement('div');
      back.className = 'ccc-call-back';
      var box = document.createElement('div');
      box.className = 'ccc-call';
      box.innerHTML =
        '<div class="ccc-call-eyebrow">未知号码 · 通话中</div>' +
        '<div class="ccc-call-title">一个电话</div>' +
        '<div class="ccc-call-body">' +
        '<p>你本来只是想看看这份协议到底能写多长。突然发现一行挤在段落缝里的小字让你停了下来：' +
        '逐字读完全部条款的人，可拨打下方电话领取奖励。你已经不太信这种事了，但手指还是先一步拨了出去。</p>' +
        '<p>响了两声，对面接了。没有问候，也没有背景音，安静得像打通了一间空屋子。</p>' +
        '<p>「首先先恭喜你，你可以凭借此信用卡，在一天的时间内购买百货商城内的任何物品，' +
        '且不需要花费任何你个人的金钱，app方会结清你所有的的花费，其次，我真没想到真的有人会闲到翻到这么长的底下。' +
        '最后，只需要提供你的邮寄地址就可以了，记住了该信用卡只支持1天内的消费，' +
        '激活一天的时间效果为使用信用卡花费第一笔钱」</p>' +
        '<p>声音很平，听不出年纪，也听不出喜怒。你愣了一下，还是把fuck大学的大学生中心地址念了过去</p>' +
        '<p>几秒后，那边只回了一个字。</p>' +
        '<p>「你确定是这个地址吗？没有更改机会，没有损坏或遗失后补卡。」</p>' +
        '<p>对方重复了一遍地址，你确定后他就挂断了</p>' +
        '<p>电话挂断。你举着手机，开始认真盘算，自己会不会出现在某滑稽恶搞视频中。</p>' +
        '<p>手机在掌心震了一下。</p>' +
        '<p>一条短信弹出来：您的 3C 黑卡已寄出，预计明天送到 Mail Center。</p>' +
        '<p>你盯着那条短信，点开 App 刷新了两遍，又翻回第 43 页把奖励条款重读了一遍，才慢慢吐出一句：</p>' +
        '<p class="ccc-ok">这破条款，居然是真的。</p>' +
        '</div>';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ccc-call-btn';
      btn.textContent = '挂了电话';
      btn.addEventListener('click', function () { if (back.parentNode) back.parentNode.removeChild(back); });
      box.appendChild(btn);
      back.appendChild(box);
      mountOverlay(back);
    } catch (e) { console.error('[CCC] call dialog failed', e); }
  }

//__U38 CC_MAIL_NAME__
  var CC_MAIL_NAME = '3C 黑卡（JT Ult 百货，首笔起 1 天免单）';

//__U39 CC_DEPT_SHOPS__
  var CC_DEPT_SHOPS = null;

//__U40 ccShopObserver__
  var ccShopObserver = null;

//__U41 ccShopHost__
  var ccShopHost = null;

//__U42 ccSetVar__
  function ccSetVar(name, val) {
    try {
      if (typeof State !== 'undefined' && State && typeof State.setVar === 'function') {
        State.setVar(name, val);
        return;
      }
    } catch (e) { }
    try { V()[String(name).replace(/^\$/, '')] = val; } catch (e) { }
  }

//__U43 scheduleCreditCard__
  function scheduleCreditCard() {
    try {
      var mail = V().mailorder || [];
      if (!Array.isArray(mail)) mail = [];
      for (var i = 0; i < mail.length; i++) {
        var it = mail[i] && mail[i][0];
        if (it && it.ccCard) return false;
      }
      mail.push([{
        ccCard: true,
        shoptype: 'ccc_card',
        shopitem: '',
        shopsubs: {},
        shopname: '3C 黑卡'
      }, (Number(V().gameday) || 0) + 1]);
      ccSetVar('$mailorder', mail);
      log('3C 黑卡已寄出，预计明天送到 Mail Center。');
      return true;
    } catch (e) {
      console.error('[CCC] card schedule failed', e);
      return false;
    }
  }

//__U44 ccDeptShops__
  function ccDeptShops() {
    if (CC_DEPT_SHOPS) return CC_DEPT_SHOPS;
    var list = [];
    try {
      var db = window.setup && setup.Shops && setup.Shops.db;
      if (db) {
        Object.keys(db).forEach(function (k) {
          if (k.indexOf('JT Ult ') === 0) list.push(db[k]);
        });
      }
    } catch (e) { }
    if (list.length) CC_DEPT_SHOPS = list;
    return list;
  }

//__U45 isCCDeptShop__
  function isCCDeptShop(shop) {
    if (!shop) return false;
    try {
      if (typeof shop === 'string') return shop.indexOf('JT Ult ') === 0;
      return ccDeptShops().indexOf(shop) >= 0;
    } catch (e) { return false; }
  }

//__U46 ccCardUsable__
  function ccCardUsable() {
    try {
      var s = ensureState();
      if (!s.ccCard) return false;
      if (s.ccStart == null) return true;
      return gameHours() < s.ccStart + 24;
    } catch (e) { return false; }
  }

//__U47 ccRemainingHours__
  function ccRemainingHours() {
    try {
      var s = ensureState();
      if (!s.ccCard) return 0;
      if (s.ccStart == null) return 24;
      return Math.max(0, 24 - (gameHours() - s.ccStart));
    } catch (e) { return 0; }
  }

//__U48 installCreditCard__
  function installCreditCard() {
    try {
      if (!window.setup || !setup.Shops) return false;
      if (setup.Shops.__cccCardHooks) return true;
      if (typeof setup.Shops.collect_mailorder !== 'function' ||
        typeof setup.Shops.can_purchase !== 'function' ||
        typeof setup.Shops.purchase !== 'function') return false;
      setup.Shops.__cccCardHooks = true;

      var origCollect = setup.Shops.collect_mailorder;
      if (typeof origCollect === 'function') {
        setup.Shops.collect_mailorder = function () {
          var due = [];
          var keep = [];
          try {
            var mail = V().mailorder || [];
            mail.forEach(function (entry) {
              var it = entry && entry[0];
              if (it && it.ccCard) {
                if ((Number(V().gameday) || 0) >= entry[1]) due.push(entry);
                else keep.push(entry);
              } else {
                keep.push(entry);
              }
            });
            if (due.length) ccSetVar('$mailorder', keep);
          } catch (e) { console.error('[CCC] card mail split', e); }
          var out = origCollect.apply(this, arguments);
          if (!Array.isArray(out)) out = [];
          if (due.length) {
            var s = ensureState();
            if (!s.ccCard) {
              s.ccCard = true;
              s.ccStart = null;
              log('取到 3C 黑卡：在 JT Ult 百货消费，首笔起 1 天内由 3C 结账。');
            }
            if (out.indexOf(CC_MAIL_NAME) < 0) out.push(CC_MAIL_NAME);
          }
          return out;
        };
      }

      var origCan = setup.Shops.can_purchase;
      if (typeof origCan === 'function') {
        setup.Shops.can_purchase = function (shop) {
          if (!isCCDeptShop(shop) || !ccCardUsable()) {
            return origCan.apply(this, arguments);
          }
          var saved = Number(V().pcmoney) || 0;
          try { V().pcmoney = Math.max(saved, 9999999); } catch (e) { }
          try {
            return origCan.apply(this, arguments);
          } finally {
            try { V().pcmoney = saved; } catch (e) { }
          }
        };
      }

      var origBuy = setup.Shops.purchase;
      if (typeof origBuy === 'function') {
        setup.Shops.purchase = function (shop, type, item, subs, usenow, free, quantity, friend) {
          var usingCard = isCCDeptShop(shop) && ccCardUsable();
          if (usingCard) {
            var s = ensureState();
            if (s.ccStart == null) s.ccStart = gameHours();
            free = true;
          }
          return origBuy.call(this, shop, type, item, subs, usenow, free, quantity, friend);
        };
      }
      return true;
    } catch (e) {
      console.error('[CCC] card install failed', e);
      return false;
    }
  }

//__U49 ccShopBannerText__
  function ccShopBannerText() {
    var s = ensureState();
    if (!ccCardUsable()) return '3C 黑卡已过期：本店恢复正常支付。';
    if (s.ccStart == null) return '3C 黑卡：本店消费由 3C 结账，首笔消费后开始计时（1 天）。';
    var rem = ccRemainingHours();
    var h = Math.floor(rem);
    var m = Math.round((rem - h) * 60);
    return '3C 黑卡生效中：本店由 3C 结账，剩余 ' + h + ' 小时' + (m ? ' ' + m + ' 分' : '') + '。';
  }

//__U50 ccReplacePrices__
  function ccReplacePrices() {
    try {
      var active = ccCardUsable();
      var host = ccShopHost || document;
      var nodes = host.querySelectorAll ? host.querySelectorAll('.shop-item-price') : [];
      Array.prototype.forEach.call(nodes, function (el) {
        if (active) {
          if (el.getAttribute('data-ccc-cc') === '1') return;
          el.setAttribute('data-ccc-cc', '1');
          el.setAttribute('data-ccc-orig', el.innerHTML);
          el.innerHTML = '<span class="ccc-cc-price">（使用黑卡支付）</span>';
        } else if (el.getAttribute('data-ccc-cc') === '1') {
          var orig = el.getAttribute('data-ccc-orig');
          if (orig != null) el.innerHTML = orig;
          el.removeAttribute('data-ccc-cc');
          el.removeAttribute('data-ccc-orig');
        }
      });
    } catch (e) { }
  }

//__U51 applyCardShopUI__
  function applyCardShopUI() {
    try {
      var shop = String((V() && V().shop) || '');
      var onShop = shop.indexOf('JT Ult ') === 0 &&
        (State.passage === 'ShopMenu' || State.passage === 'ShopItem');
      if (!onShop) {
        if (ccShopObserver) { ccShopObserver.disconnect(); ccShopObserver = null; }
        ccShopHost = null;
        return;
      }
      var s = ensureState();
      if (!s.ccCard) return;
      var root = document.querySelector('#passages .passage') || document.querySelector('.passage');
      if (!root) return;
      var banner = root.querySelector('.ccc-cc-banner');
      if (!banner) {
        banner = document.createElement('div');
        banner.className = 'ccc-cc-banner';
        if (root.firstChild) root.insertBefore(banner, root.firstChild);
        else root.appendChild(banner);
      }
      banner.textContent = ccShopBannerText();
      banner.classList.toggle('expired', !ccCardUsable());
      ccShopHost = root;
      ccReplacePrices();
      if (!ccShopObserver && window.MutationObserver) {
        ccShopObserver = new MutationObserver(function () { ccReplacePrices(); });
        ccShopObserver.observe(root, { childList: true, subtree: true });
      }
    } catch (e) { console.error('[CCC] card shop ui', e); }
  }

//__U52 claimAupReward__
  function claimAupReward(link) {
    var s = ensureState();
    if (s.aupReward) {
      markAupClaimed(link);
      return false;
    }
    s.aupReward = true;
    installCreditCard();
    scheduleCreditCard();
    markAupClaimed(link);
    showCallDialog();
    return true;
  }

//__U53 showAppDoc__
  function showAppDoc(kind) {
    var doc = APP_TERMS[kind] || APP_TERMS.tos;
    var box = showDocPopup(doc.title, doc.body);
    if (kind !== 'aup' || !box || !box.querySelector) return;
    var link = box.querySelector('.ccc-aup-phone');
    if (!link) return;
    if (ensureState().aupReward) markAupClaimed(link);
    link.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      claimAupReward(link);
    });
  }

//__U54 showAppNotice__
  function showAppNotice() {
    if (ensureState().appNoticeSeen) return;
    if (document.querySelector && document.querySelector('.ccc20-notice-back')) return;
    var back = document.createElement('div');
    back.className = 'ccc20-notice-back';
    var box = document.createElement('div');
    box.className = 'ccc20-notice';
    box.innerHTML =
      '<div class="ccc20-notice-head">' +
      '<div class="ccc20-notice-logo">3C</div>' +
      '<div><div class="ccc20-notice-title">站内须知</div>' +
      '<div class="ccc20-notice-sub">新来的，先看三条</div></div></div>' +
      '<div class="ccc-consent-row">' +
      '<button class="ccc-consent-check" type="button" aria-pressed="false"></button>' +
      '<span class="ccc-consent-text">我明白 <a class="ccc-consent-link" href="javascript:void(0)" data-doc="tos">《服务条款》</a></span>' +
      '</div>' +
      '<div class="ccc-consent-row">' +
      '<button class="ccc-consent-check" type="button" aria-pressed="false"></button>' +
      '<span class="ccc-consent-text">我明白 <a class="ccc-consent-link" href="javascript:void(0)" data-doc="privacy">《隐私政策》</a></span>' +
      '</div>' +
      '<div class="ccc-consent-row">' +
      '<button class="ccc-consent-check" type="button" aria-pressed="false"></button>' +
      '<span class="ccc-consent-text">我明白 <a class="ccc-consent-link" href="javascript:void(0)" data-doc="aup">《可接受使用政策》</a></span>' +
      '</div>' +
      '<div class="ccc-consent-note">三个「我明白」都勾选后，才能进入。</div>' +
      '<div class="ccc-consent-actions">' +
      '<button class="ccc-consent-enter" type="button" disabled>同意，进去逛</button>' +
      '<button class="ccc-consent-exit" type="button" disabled>不同意，但还是要进</button>' +
      '</div>' +
      '<div class="ccc-consent-foot">点哪个都一样：本档不再弹，也没有重看入口。</div>';
    var checks = box.querySelectorAll('.ccc-consent-check');
    var enter = box.querySelector('.ccc-consent-enter');
    var exit = box.querySelector('.ccc-consent-exit');

    function update() {
      var on = 0;
      Array.prototype.forEach.call(checks, function (c) {
        if (c.classList && c.classList.contains('on')) on++;
      });
      var ready = on >= 3;
      if (enter) enter.disabled = !ready;
      if (exit) exit.disabled = !ready;
    }

    function done() {
      try { ensureState().appNoticeSeen = true; } catch (e) { }
      if (back.parentNode) back.parentNode.removeChild(back);
    }

    Array.prototype.forEach.call(box.querySelectorAll('.ccc-consent-row'), function (row) {
      var check = row.querySelector('.ccc-consent-check');
      var link = row.querySelector('.ccc-consent-link');
      if (!check) return;
      row.addEventListener('click', function (ev) {
        if (link && (ev.target === link || (link.contains && link.contains(ev.target)))) return;
        check.classList.toggle('on');
        check.setAttribute('aria-pressed', check.classList.contains('on') ? 'true' : 'false');
        update();
      });
      if (link) link.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        showAppDoc(link.getAttribute('data-doc'));
      });
    });

    if (enter) enter.addEventListener('click', done);
    if (exit) exit.addEventListener('click', done);
    back.appendChild(box);
    mountOverlay(back);
    update();
  }

//__U55 renderLedgerBody__
  function renderLedgerBody(body, s) {
    body.innerHTML = '';
    if (body.parentNode && typeof body.parentNode.querySelector === 'function') {
      var oldFab = body.parentNode.querySelector('.ccc20-fab');
      if (oldFab && oldFab.parentNode) oldFab.parentNode.removeChild(oldFab);
      var bal = body.parentNode.querySelector('.ccc20-balance');
      if (bal) bal.textContent = '✦ ' + Math.round(Number(s.essence) || 0) + ' · ¥' + Math.round(Number(V().pcmoney) || 0);
    }
    var tab = S._ledgerTab || 'home';
    /* 0.82.5：图鉴移回魅魔面板；旧会话残留的 codex tab 兜底回首页。 */
    if (tab === 'codex') { tab = S._ledgerTab = 'home'; }
    if (tab === 'clues') { renderFindClues(body, s); return; }
    if (tab === 'home') { renderFindHome(body, s); return; }
    renderBoardPage(body, s);
  }

//__U56 FIND_PLACES__
  var FIND_PLACES = ['图书馆三楼', '食堂', '健身房', '教学楼', '操场', '宿舍区'];

//__U57 FIND_TIER_COST__
  var FIND_TIER_COST = [500, 1000, 2000, 3000];

//__U58 findTierCost__
  function findTierCost(tier) {
    var t = Math.max(1, Math.min(FIND_TIER_COST.length, Number(tier) || 1));
    return FIND_TIER_COST[t - 1];
  }

//__U59 findPad__
  function findPad(n) { n = Number(n) || 0; return (n < 10 ? '0' : '') + n; }

//__U60 findNow__
  function findNow() {
    try {
      var mi = Number(V().month);
      if (!isFinite(mi) || mi < 0) mi = 0;
      return (mi + 1) + '月' + (Number(V().day) || 1) + '号 ' +
        findPad(V().hour) + ':' + findPad(V().minute);
    } catch (e) {
      return '第 ' + (V().gameday || 0) + ' 天';
    }
  }

//__U61 findPlaceOf__
  function findPlaceOf(name) {
    var h = 0;
    name = String(name || '');
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return FIND_PLACES[h % FIND_PLACES.length];
  }

//__U62 findTagText__
  function findTagText(p) {
    var tags = [];
    if (p && p.flavor) tags.push(p.flavor.name);
    if (p) getSpecials(p).forEach(function (st) { tags.push(st.name); });
    return tags.join(' · ');
  }

//__U63 findNpcPlace__
  function findNpcPlace(name) {
    try {
      if (Array.isArray(V().peopleatlocation) && V().peopleatlocation.indexOf(name) >= 0) {
        return setup.get_location_name(V().location) || V().location;
      }
      var maps = setup.Maps || {};
      var locs = [];
      Object.keys(maps).forEach(function (k) {
        var m = maps[k];
        if (m && m.nodes) Object.keys(m.nodes).forEach(function (n) { locs.push(n); });
      });
      for (var i = 0; i < locs.length; i++) {
        var loc = locs[i];
        try {
          var lb = setup.get_location_block(loc);
          var list = setup.people_at_location(loc, lb);
          if (Array.isArray(list) && list.indexOf(name) >= 0) {
            return setup.get_location_name(loc) || loc;
          }
        } catch (e) { }
      }
    } catch (e) { }
    return null;
  }

//__U64a timeHintOfHour__
  function timeHintOfHour(h) {
    h = Number(h) || 0;
    if (h < 6) return '凌晨';
    if (h < 12) return '上午';
    if (h < 18) return '下午';
    if (h < 22) return '晚上';
    return '深夜';
  }

//__U64b timeHintOfDate__
  /* 线索里存的是“Autumn 8 日 00:48”这种完整时间；评论里的 {time}
   * 只取时段。旧代码直接拿“当前时间”，所以 00:48 的线索会说“下午”。 */
  function timeHintOfDate(date) {
    var text = String(date || '');
    var m = text.match(/(\d{1,2}):(\d{2})/);
    if (m) return timeHintOfHour(Number(m[1]));
    if (/^(凌晨|上午|下午|晚上|深夜)$/.test(text)) return text;
    return '';
  }

//__U64 findTimeHint__
  function findTimeHint() {
    return timeHintOfHour(Number(V().hour) || 0);
  }

//__U65 findWrongPlace__
  function findWrongPlace(exclude) {
    var list = FIND_PLACES.filter(function (p) { return p !== exclude; });
    return list.length ? list[Math.floor(Math.random() * list.length)] : '别处';
  }

//__U66 findMissingVars__
  function findMissingVars(clue) {
    var npc = clue ? clue.npcId : '';
    var name = '他';
    try { name = setup.people.get_display_name(npc) || '他'; } catch (e) { }
    var label = clue && clue.label != null ? clue.label : '';
    var tags = clue && clue.tags != null ? clue.tags : '';
    if (Array.isArray(label)) label = label.join(' · ');
    if (Array.isArray(tags)) tags = tags.join(' · ');
    label = String(label || '').trim();
    tags = String(tags || '').trim();
    var place = clue ? String(clue.place || '').trim() : '';
    if (!place && npc) {
      try { place = findNpcPlace(npc) || findPlaceOf(npc) || ''; } catch (e) { place = ''; }
    }
    return {
      label: label || '那个人',
      place: place || '那边',
      time: clue && clue.date ? clue.date : '',
      tag: tags || label || '那个人',
      name: name, place2: place || '那边',
      time2: timeHintOfDate(clue && clue.date) || findTimeHint()
    };
  }

//__U66a findTextClean__
  /* 旧存档里的寻人帖可能是在 label / place 为空时生成的；
   * 渲染时补一次，避免已经写进存档的“，下午的那边”继续露出来。 */
  function findTextClean(text, p) {
    var t = String(text == null ? '' : text);
    if (!t) return t;
    var name = '';
    try { name = postTargetNameOf(p) || (p && p.targetName) || ''; } catch (e) { name = ''; }
    var place = '';
    if (name) {
      try { place = findNpcPlace(name) || findPlaceOf(name) || ''; } catch (e) { place = ''; }
    }
    t = t.replace(/\{(label|tag|place|time|act)\}/g, function (m, k) {
      if (k === 'place') return place || '那边';
      if (k === 'time') return '最近';
      if (k === 'act') return '在附近';
      return '那个人';
    });
    if (/^[，！？、；：]/.test(t)) t = '那个人' + t;
    if (place && p && p.type === '寻人') t = t.split('那边').join(place);
    var timeHint = '';
    try {
      var clue = postClueOf(p);
      if (clue && clue.date) timeHint = timeHintOfDate(clue.date);
    } catch (e) { timeHint = ''; }
    if (!timeHint && p && isFinite(Number(p.createdAt))) {
      timeHint = timeHintOfHour(Math.floor(Number(p.createdAt) % 24));
    }
    if (timeHint && p && p.type === '寻人') {
      t = t.replace(/凌晨|上午|下午|晚上|深夜/g, timeHint);
    }
    return t;
  }

//__U67 findClueFor__
  function findClueFor(name) {
    var p = npcProfile(name);
    if (!p) return null;
    var label = name;
    try { label = setup.people.anonymous_name(name, { cap: true }); } catch (e) { }
    return {
      id: 'c' + Date.now() + Math.random().toString(36).slice(2, 6),
      npcId: name, label: label, date: findNow(), place: findNpcPlace(name) || findPlaceOf(name),
      tags: findTagText(p), status: 'searching', usedPost: null
    };
  }

//__U68 findCandidatePool__
  function findCandidatePool(s) {
    var pool = [];
    var people = V().people || {};
    var taken = {};
    (s.find.clues || []).forEach(function (c) { taken[c.npcId] = 1; });
    Object.keys(people).forEach(function (name) {
      if (taken[name]) return;
      var p = npcProfile(name);
      if (!p) return;
      var count = (p.flavor ? 1 : 0) + getSpecials(p).length;
      if (count <= 0) return;
      pool.push({ name: name, count: count, profile: p });
    });
    return pool;
  }

//__U69 findPickTarget__
  function findPickTarget(s, tier) {
    var pool = findCandidatePool(s);
    if (!pool.length) return null;
    if (tier === 4) {
      var store = S.app.codexStore(s);
      var un = pool.filter(function (x) {
        var list = [];
        if (x.profile.flavor) list.push(['flavor', x.profile.flavor.name]);
        getSpecials(x.profile).forEach(function (st) { list.push([st.type === 'semen' ? 'semen' : 'body', st.name]); });
        return list.some(function (pair) { return !(store[pair[0]] || {})[pair[1]]; });
      });
      if (un.length) return un[Math.floor(Math.random() * un.length)];
      tier = 1;
    }
    var want;
    if (tier === 1) want = 1;
    else if (tier === 2) want = Math.random() < 0.8 ? 2 : 1;
    else {
      var r = Math.random();
      want = r < 0.2 ? 3 : (r < 0.7 ? 2 : 1);
    }
    for (var w = want; w >= 1; w--) {
      var cand = pool.filter(function (x) { return x.count === w; });
      if (cand.length) return cand[Math.floor(Math.random() * cand.length)];
    }
    return null;
  }

//__U70 findHasTarget__
  function findHasTarget(s, tier) {
    var pool = findCandidatePool(s);
    if (!pool.length) return false;
    if (tier === 4) {
      var store = S.app.codexStore(s);
      var un = pool.some(function (x) {
        var list = [];
        if (x.profile.flavor) list.push(['flavor', x.profile.flavor.name]);
        getSpecials(x.profile).forEach(function (st) { list.push([st.type === 'semen' ? 'semen' : 'body', st.name]); });
        return list.some(function (pair) { return !(store[pair[0]] || {})[pair[1]]; });
      });
      if (un) return true;
      tier = 1;
    }
    if (tier === 1) return pool.some(function (x) { return x.count === 1; });
    if (tier === 2) return pool.some(function (x) { return x.count === 1 || x.count === 2; });
    return pool.some(function (x) { return x.count >= 1; });
  }

//__U70a pcAskTarget__
  /* 主角求屌：在所有男 NPC 里找同时满足全部体征 + 额外分类的人。
   * 找不到就返回 null（帖子照发，但没人回）。 */
  function pcAskTarget(s, wants, extras) {
    var pool = postRoster(s, 'male');
    var cands = pool.filter(function (t) {
      var traits = [];
      try { traits = boardTraits(t.name) || []; } catch (e) { traits = []; }
      if (!wants.every(function (k) { return traits.indexOf(k) >= 0; })) return false;
      if (!extras || !extras.length) return true;
      var p = null;
      try { p = npcProfile(t.name); } catch (e) { p = null; }
      if (!p) return false;
      var cats = [];
      if (p.flavor) cats.push('flavor');
      getSpecials(p).forEach(function (st) { cats.push(st.type === 'semen' ? 'semen' : 'body'); });
      return extras.every(function (c) { return cats.indexOf(c) >= 0; });
    });
    return cands.length ? postPick(cands) : null;
  }

//__U71 renderFindClues__
  function renderFindClues(root, s) {
    root.innerHTML = '';
    var tab = S._findClueTab || 'searching';
    var labels = [['searching', '正在寻找'], ['found', '已找到'], ['trash', '回收站']];
    var h = '<div class="page-head"><div class="eyebrow">Clues</div><div class="h1">线索</div>' +
      '<div class="sub">' + (s.find.clues || []).length + ' 条记录 · 找到就标一下</div></div>' +
      '<div class="ccc-find-seg">';
    labels.forEach(function (x) {
      var n = (s.find.clues || []).filter(function (c) { return c.status === x[0]; }).length;
      h += '<button class="ccc-find-segbtn' + (tab === x[0] ? ' on' : '') + '" data-ct="' + x[0] + '">' + x[1] + ' ' + n + '</button>';
    });
    h += '</div>';
    var list = (s.find.clues || []).filter(function (c) { return c.status === tab; });
    if (!list.length) h += makeNote('这里还没有线索。').outerHTML;
    list.forEach(function (c) {
      h += '<div class="ccc-find-clue"><div class="label">' + escHtml(c.label) + '</div>' +
        '<div class="meta">' + escHtml(formatFindDate(c.date)) + ' · ' + escHtml(c.place) + '</div>' +
        '<div class="tag">' + escHtml(c.tags) + '</div>' +
        (c.usedPost ? '<div class="meta" style="color:#e8b84a">已有帖子记录</div>' : '') +
        (c.foundDay ? '<div class="meta" style="color:#8fd8a8">已找到 · 第 ' + c.foundDay + ' 天</div>' : '') +
        '<div class="acts">' +
        (tab === 'searching' ? '<button class="ccc-btn" data-act="found" data-id="' + c.id + '">标记已找到</button><button class="ccc-btn" data-act="trash" data-id="' + c.id + '">回收站</button>' :
          (tab === 'found' ? '<button class="ccc-btn" data-act="search" data-id="' + c.id + '">移回寻找</button><button class="ccc-btn" data-act="trash" data-id="' + c.id + '">回收站</button>' :
            '<button class="ccc-btn" data-act="search" data-id="' + c.id + '">恢复</button>')) +
        '</div></div>';
    });
    root.innerHTML = h;
    Array.prototype.forEach.call(root.querySelectorAll('[data-ct]'), function (b) {
      b.onclick = function () { S._findClueTab = b.getAttribute('data-ct'); renderFindClues(root, s); };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-act]'), function (b) {
      b.onclick = function () {
        var c = (s.find.clues || []).filter(function (x) { return x.id === b.getAttribute('data-id'); })[0];
        if (!c) return;
        var act = b.getAttribute('data-act');
        c.status = act === 'found' ? 'found' : (act === 'trash' ? 'trash' : 'searching');
        renderFindClues(root, s);
      };
    });
  }

//__U72 findPad2__
  function findPad2(n) {
    n = Math.floor(Number(n) || 0);
    return (n < 10 ? '0' : '') + n;
  }

//__U72b FIND_MONTHS_FALLBACK__
  var FIND_MONTHS_FALLBACK = ['Meltember', 'Springril', 'Solune', 'Jaugust',
    'Autumber', 'Gourdtober', 'Festember', 'Frostuary'];

//__U72c findMonths__
  function findMonths() {
    try {
      var m = setup.Time && setup.Time.months;
      if (Array.isArray(m) && m.length) return m;
    } catch (e) { }
    return FIND_MONTHS_FALLBACK;
  }

//__U72d findMonthLength__
  function findMonthLength() {
    try {
      var n = Number(setup.Time && setup.Time.month_length);
      if (isFinite(n) && n > 0) return n;
    } catch (e) { }
    return 28;
  }

//__U72e findDateOf__
  /* 绝对小时 → 游戏内日期。帖子只存 createdAt；用「当前日期 − 天数差」反推，
   * 跨月 / 跨年都不会错（月长 28，8 个月一年）。 */
  function findDateOf(at) {
    var h = Number(at);
    if (!isFinite(h)) return null;
    var len = findMonthLength();
    var months = findMonths();
    var nowG = Number(V().gameday);
    if (!isFinite(nowG)) nowG = 1;
    var nowM = Number(V().month);
    if (!isFinite(nowM)) nowM = 0;
    var nowD = Number(V().day);
    if (!isFinite(nowD) || nowD < 1) nowD = 1;
    var abs = nowM * len + (nowD - 1) - (nowG - Math.floor(h / 24));
    var mi = Math.floor(abs / len);
    var day = abs - mi * len + 1;
    var idx = ((mi % months.length) + months.length) % months.length;
    return { month: idx + 1, day: day };
  }

//__U72d2 formatFindDate__
  /* 旧存档里的线索日期是 “Autumber 8 日 00:48”；显示时统一成 5月8号 00:48。 */
  function formatFindDate(date) {
    var text = String(date || '');
    var m = text.match(/^(\S+)\s+(\d+)\s*[日号]\s+(\d{1,2}):(\d{2})$/);
    if (m) {
      var months = findMonths();
      var idx = -1;
      var key = String(m[1] || '').toLowerCase();
      for (var i = 0; i < months.length; i++) {
        if (String(months[i] || '').toLowerCase() === key) { idx = i; break; }
      }
      /* 旧档里偶尔会写成季节名；按季节落到对应月份，至少不显示英文。 */
      if (idx < 0) {
        if (key.indexOf('autumn') === 0) idx = 4;
        else if (key.indexOf('spring') === 0) idx = 1;
        else if (key.indexOf('summer') === 0) idx = 2;
        else if (key.indexOf('winter') === 0) idx = 6;
      }
      if (idx < 0) idx = Math.max(0, Math.min(months.length - 1, (Number(V().month) || 0)));
      return (idx + 1) + '月' + Number(m[2]) + '号 ' + findPad2(m[3]) + ':' + m[4];
    }
    return text;
  }

//__U73 findClockText__
  function findClockText(at) {
    var h = Number(at);
    if (!isFinite(h)) return '时间未知';
    var hour = Math.floor(h % 24);
    var min = Math.floor((h - Math.floor(h)) * 60);
    var d = findDateOf(at);
    return (d ? d.month + '月' + d.day + '号 ' : '') + findPad2(hour) + ':' + findPad2(min);
  }

//__U74 findShortClock__
  function findShortClock(at) {
    var h = Number(at);
    if (!isFinite(h)) return '--:--';
    return findPad2(Math.floor(h % 24)) + ':' + findPad2((h - Math.floor(h)) * 60);
  }

//__U75 findPostTimeText__
  function findPostTimeText(p) {
    if (p && isFinite(p.createdAt)) return findClockText(p.createdAt);
    if (p && isFinite(p.createdDay)) return findClockText((Number(p.createdDay) || 0) * 24);
    return '时间未知';
  }

//__U76 findCommentTimeText__
  function findCommentTimeText(p, c, i) {
    if (c && isFinite(c.at)) return findClockText(c.at);
    var base = p && isFinite(p.createdAt) ? p.createdAt : ((Number(p && p.createdDay) || 0) * 24);
    return findClockText(base + (i + 1) * 0.5);
  }

//__U77 findLastReplyText__
  function findLastReplyText(p) {
    var comments = (p && p.comments) || [];
    if (comments.length) {
      var last = comments[comments.length - 1];
      if (last && isFinite(last.at)) return findShortClock(last.at);
    }
    if (p && isFinite(p.createdAt)) return findShortClock(p.createdAt);
    return '--:--';
  }

//__U78 findPostTypeLabel__
  function findPostTypeLabel(p) {
    if (p.type === '求屌') return '重金求屌';
    if (p.type === '求逼') return '重金求逼';
    return '寻人启事';
  }

//__U79 findAwardChips__
  function findAwardChips(name, player, anonymous) {
    if (player) return '<span class="ccc-find-award op">楼主</span>';
    if (!name || anonymous) return '';
    var d = null;
    try { d = npcAwardsData(name); } catch (e) { d = null; }
    if (!d) return '';
    var out = [];
    if (d.cert) out.push('<span class="ccc-find-award cert">3C 认证</span>');
    if (d.badge) {
      out.push('<span class="ccc-find-award champ' + (d.isBrother ? ' pink' : '') + '">' +
        ccc20Esc(boardChampLabel(d.isBrother)) + '</span>');
    }
    if (d.testChamp) out.push('<span class="ccc-find-award champ">头牌</span>');
    if (d.tier) out.push('<span class="ccc-find-award tier">' + ccc20Esc(d.tier.full) + '</span>');
    return out.join('');
  }

//__U80 findCrownHTML__
  function findCrownHTML(name, player, anonymous) {
    if (player || !name || anonymous) return '';
    var d = null;
    try { d = npcAwardsData(name); } catch (e) { d = null; }
    if (!d || !d.badge) return '';
    var color = d.isBrother ? '#e85a9a' : '#2e9e63';
    return '<span class="ccc-find-crown" title="' + (d.isBrother ? '花魁' : '龟冠') + '">' +
      '<svg viewBox="0 0 24 18" aria-hidden="true"><path d="M2 6l5 4 5-8 5 8 5-4-2 10H4z" fill="' + color +
      '" stroke="rgba(0,0,0,.22)" stroke-width=".8"/></svg></span>';
  }

//__U81 findAvatarBlock__
  function findAvatarBlock(name, size, player, anonymous) {
    var shown = player ? 'PC' : (anonymous ? (name === '匿名兄弟' ? '匿名兄弟' : '匿名姐妹') : (name || '匿名'));
    return '<span class="ccc-find-avatar-wrap">' + ccc20Avatar(shown, size) +
      findCrownHTML(name, player, anonymous) + '</span>';
  }

//__U82 renderFindHome__
  function renderFindHome(root, s) {
    if (root.parentNode && typeof root.parentNode.querySelector === 'function') {
      var oldFab = root.parentNode.querySelector('.ccc20-fab');
      if (oldFab && oldFab.parentNode) oldFab.parentNode.removeChild(oldFab);
      var bal = root.parentNode.querySelector('.ccc20-balance');
      if (bal) bal.textContent = '✦ ' + Math.round(Number(s.essence) || 0) + ' · ¥' + Math.round(Number(V().pcmoney) || 0);
    }
    root.innerHTML = '';
    if (S._findCompose) { renderFindCompose(root, s); return; }
    if (S._findPost) { renderFindPost(root, s); return; }
    var filter = S._findFilter || 'all';
    if (['all', '求屌', '求逼', '寻人'].indexOf(filter) < 0) filter = 'all';
    var q = String(S._findQuery || '').trim().toLowerCase();
    var posts = (s.find.posts || []).filter(function (p) {
      if (filter === '求屌' && p.type !== '求屌') return false;
      if (filter === '求逼' && p.type !== '求逼') return false;
      if (filter === '寻人' && p.type !== '寻人') return false;
      if (q && String(p.title || '').toLowerCase().indexOf(q) < 0 &&
        String(p.body || '').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    /* 0.82.3：主角发的帖子全部置顶，组内保持原顺序（新帖在前）。 */
    var pinned = posts.filter(function (p) { return p.player === true; });
    var others = posts.filter(function (p) { return p.player !== true; });
    posts = pinned.concat(others);

    function postHTML(p, i) {
      var label = findPostTypeLabel(p);
      var seek = p.type === '寻人';
      var anon = p.authorGender === 'male' ? '匿名兄弟' : '匿名姐妹';
      var author = p.anonymous ? anon : (p.player ? '你' : displayPersonName(p.author || '你'));
      var avatarName = p.player ? 'PC' : author;
      var awards = findAwardChips(p.player ? 'PC' : p.author, p.player, p.anonymous);
      var gb = p.authorGender === 'male' ? '<span class="ccc-find-gender m">♂</span>'
        : (p.authorGender === 'female' ? '<span class="ccc-find-gender f">♀</span>' : '');
      return '<div class="ccc-find-thread-row" data-post="' + ccc20Esc(p.id) + '">' +
        '<div class="ccc-find-thread-ava">' + findAvatarBlock(avatarName, 42, p.player, p.anonymous) + '</div>' +
        '<div class="ccc-find-thread-main">' +
          '<div class="ccc-find-thread-title"><span class="ccc-find-type' + (seek ? ' seek' : '') + '">' + label + '</span>' +
            '<b>' + ccc20Esc(p.title) + '</b></div>' +
          '<div class="ccc-find-snippet">' + ccc20Esc(
        String(p.player ? (p.body || '') : findTextClean(p.body || '', p)).split('\n')[0]) + '</div>' +
          '<div class="ccc-find-thread-meta"><span class="who">' + ccc20Esc(author) + '</span>' + gb +
            '<span>' + findPostTimeText(p) + '</span><span class="ccc-find-awards">' + awards + '</span></div>' +
        '</div>' +
        '<div class="ccc-find-thread-reply"><b>' + ((p.comments || []).length) + '</b><span>' + findLastReplyText(p) + '</span></div>' +
      '</div>';
    }

    var h = '<div class="ccc-find-page-head"><div class="eyebrow">3C</div><div class="h1">3C 吧</div>' +
      '<div class="sub">' + posts.length + ' 条帖子 · 校园里的最新动静</div></div>' +
      '<div class="search">' + ccc20Icon('search', 16) +
      '<input id="findSearch" type="search" placeholder="搜人、搜线索、搜 tag" value="' + ccc20Esc(S._findQuery || '') + '"></div>' +
      '<div class="ccc-find-tabs">' +
      '<button class="ccc-find-tab' + (filter === 'all' ? ' on' : '') + '" data-f="all">全部</button>' +
      '<button class="ccc-find-tab' + (filter === '求屌' ? ' on' : '') + '" data-f="求屌">重金求屌</button>' +
      '<button class="ccc-find-tab' + (filter === '求逼' ? ' on' : '') + '" data-f="求逼">重金求逼</button>' +
      '<button class="ccc-find-tab' + (filter === '寻人' ? ' on' : '') + '" data-f="寻人">寻人启事</button></div>' +
      '<div class="ccc-find-list">' + posts.map(postHTML).join('') + '</div>' +
      (!posts.length ? '<div class="empty" style="margin-top:11px">没有符合条件的帖子。换个筛选，或者去「线索」看看。</div>' : '') +
      '<button class="ccc20-fab" id="findFab" type="button" title="发帖">' + ccc20Icon('plus', 23) + '</button>';
    root.innerHTML = h;

    Array.prototype.forEach.call(root.querySelectorAll('[data-post]'), function (el) {
      el.onclick = function () { S._findPost = el.getAttribute('data-post'); renderFindHome(root, s); };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-f]'), function (el) {
      el.onclick = function () {
        var f = el.getAttribute('data-f');
        S._findFilter = f === '附近' ? 'all' : f;
        renderFindHome(root, s);
      };
    });
    var input = root.querySelector('#findSearch');
    if (input) {
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          S._findQuery = input.value;
          renderFindHome(root, s);
        }
      });
      input.addEventListener('search', function () {
        S._findQuery = input.value;
        renderFindHome(root, s);
      });
    }
    var fab = root.querySelector('#findFab');
    if (fab) {
      if (root.parentNode) root.parentNode.appendChild(fab);
      fab.onclick = function () {
        S._findCompose = true;
        S._findDraft = { type: '', tier: 0, clueId: null, title: '', body: '', wantTags: [], extraCats: [] };
        renderFindHome(root, s);
      };
    }
  }

//__U83 renderFindCompose__
  function renderFindCompose(root, s) {
    var d = S._findDraft || { type: '', tier: 0, clueId: null, title: '', body: '', wantTags: [], extraCats: [] };
    var h = '<div class="page-head"><div class="eyebrow">Post</div><div class="h1">发帖</div>' +
      '<div class="sub">寻人用线索换信息，求屌花金钱等线索</div></div>' +
      '<div class="ccc-find-compose"><div class="ccc-find-title">发帖</div>' +
      '<div class="ccc-find-row"><span>帖子类型</span>' +
      '<button class="ccc-btn' + (d.type === '寻人' ? ' on' : '') + '" data-type="寻人">寻人贴</button>' +
      '<button class="ccc-btn' + (d.type === '求屌' ? ' on' : '') + '" data-type="求屌">重金求屌</button></div>';
    if (!d.type) {
      h += makeNote('先选类型。寻人贴用线索换信息；重金求屌花金钱等线索。').outerHTML;
    } else {
      h += '<input class="ccc-find-input" id="findTitle" value="' + escHtml(d.title) + '" placeholder="标题">' +
        '<textarea class="ccc-find-input" id="findBody" placeholder="正文">' + escHtml(d.body) + '</textarea>';
      var askTarget = null;
      if (d.type === '寻人') {
        var avail = (s.find.clues || []).filter(function (c) { return c.status === 'searching' && !c.usedPost; });
        if (d.clueId) {
          h += '<div class="ccc-find-attach filled" id="findAttach">✓ 已上传（线索保留在管理器，标记已有帖子记录）</div>';
        } else if (avail.length) {
          h += '<div class="ccc-find-attach" id="findAttach">＋ 上传线索（点下面的线索）</div>';
          h += '<div class="ccc-find-picks">' + avail.map(function (c) {
            return '<button class="ccc-find-pick" data-clue="' + c.id + '">' + escHtml(c.label) +
              '<br><span>' + escHtml(formatFindDate(c.date)) + ' · ' + escHtml(c.place) + '</span></button>';
          }).join('') + '</div>';
        } else {
          h += '<div class="ccc-find-note" style="color:#e08a8a">没有可用的线索：先去「线索」页确认或发现一条线索，再来发寻人贴。</div>';
        }
        if (!d.clueId) {
          h += '<div class="ccc-find-note" style="color:#e08a8a">' +
            escHtml(d.error || '先上传一条线索。') + '</div>';
        }
      } else {
        var wants = d.wantTags || [];
        var extras = d.extraCats || [];
        h += '<div class="ccc-find-note">重金求屌：选你想要的体征（至少 1 个，每个 +¥1000）。</div>';
        h += '<div class="ccc-find-likegrid">' + BOARD_KEYS.map(function (k) {
          return '<button class="ccc-find-like' + (wants.indexOf(k) >= 0 ? ' on' : '') +
            '" data-like="' + escHtml(k) + '">' + escHtml(turnonLabel(k)) + '</button>';
        }).join('') + '</div>';
        if (S.loaded && S.loaded.succ) {
          h += '<div class="ccc-find-note">额外偏好（魅魔，可选，每个 +¥1000，可与上面同时选）：</div>';
          h += '<div class="ccc-find-likegrid extra">' +
            [['flavor', '风味'], ['semen', '精液效果'], ['body', '体质']].map(function (x) {
              return '<button class="ccc-find-like' + (extras.indexOf(x[0]) >= 0 ? ' on' : '') +
                '" data-extra="' + x[0] + '">' + x[1] + '</button>';
            }).join('') + '</div>';
        }
        if (wants.length) {
          try { askTarget = pcAskTarget(s, wants, extras); } catch (e) { askTarget = null; }
        }
        var total = wants.length + extras.length;
        var cost = total * 1000;
        var money = Number(V().pcmoney) || 0;
        h += '<div class="ccc-find-note">已选 ' + total + ' 项 · 合计 <b style="color:#f5c56b">¥' +
          cost + '</b></div>';
        var warn = d.error;
        if (!warn) {
          if (!wants.length) warn = '先选至少一个体征。';
          else if (!askTarget) warn = '没有同时满足这些条件的人：换一两个条件，或者先去认识更多人。';
          else if (cost > money) warn = '余额不足：需要 ¥' + cost + '，你现在只有 ¥' + money + '。';
        }
        if (warn) h += '<div class="ccc-find-note" style="color:#e08a8a">' + escHtml(warn) + '</div>';
        h += '<div class="ccc-find-note">主角模板（超色情，填好还能改）：</div>' +
          '<div class="ccc-find-picks">' + PC_ASK_COPY.map(function (t, i) {
            return '<button class="ccc-find-pick" data-pctpl="' + i + '">模板 ' + (i + 1) +
              '<br><span>' + escHtml(t.title) + '</span></button>';
          }).join('') + '</div>';
      }
      var canPub;
      if (d.type === '寻人') {
        canPub = !!d.clueId;
      } else {
        var wantCount = (d.wantTags || []).length;
        var extraCount = (d.extraCats || []).length;
        canPub = wantCount > 0 && !!askTarget &&
          (wantCount + extraCount) * 1000 <= (Number(V().pcmoney) || 0);
      }
      h += '<div class="ccc-find-actions"><button class="ccc-btn" id="findPublish"' +
        (canPub ? '' : ' disabled') + '>发帖</button>' +
        '<button class="ccc-btn" id="findCancel">取消</button></div>';
    }
    h += '</div>';
    root.innerHTML = h;
    Array.prototype.forEach.call(root.querySelectorAll('[data-type]'), function (b) {
      b.onclick = function () {
        d.type = b.getAttribute('data-type');
        d.error = '';
        d.wantTags = [];
        d.extraCats = [];
        d.title = d.type === '寻人' ? '找人：有眼熟的姐妹吗' : '求屌：推荐一个也行';
        d.body = d.type === '寻人'
          ? '特征：…\n见过的姐妹回我一下，谢了。'
          : '重金求屌。有线索的姐妹回帖就行。';
        S._findDraft = d;
        renderFindCompose(root, s);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-clue]'), function (b) {
      b.onclick = function () { d.clueId = b.getAttribute('data-clue'); S._findDraft = d; renderFindCompose(root, s); };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-tier]'), function (b) {
      b.onclick = function () { d.tier = Number(b.getAttribute('data-tier')); S._findDraft = d; renderFindCompose(root, s); };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-like]'), function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-like');
        var arr = d.wantTags || (d.wantTags = []);
        var i = arr.indexOf(k);
        if (i >= 0) arr.splice(i, 1); else arr.push(k);
        d.error = '';
        S._findDraft = d;
        renderFindCompose(root, s);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-extra]'), function (b) {
      b.onclick = function () {
        var k = b.getAttribute('data-extra');
        var arr = d.extraCats || (d.extraCats = []);
        var i = arr.indexOf(k);
        if (i >= 0) arr.splice(i, 1); else arr.push(k);
        d.error = '';
        S._findDraft = d;
        renderFindCompose(root, s);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-pctpl]'), function (b) {
      b.onclick = function () {
        var t = PC_ASK_COPY[Number(b.getAttribute('data-pctpl'))];
        if (!t) return;
        var keys = (d.wantTags || []).slice();
        if (!keys.length) { try { log('先选至少一个体征再用模板。'); } catch (e) { } return; }
        var traits = joinTraits(keys.map(turnonLabel));
        d.title = String(t.title).replace(/\{traits\}/g, traits);
        d.body = String(t.body).replace(/\{traits\}/g, traits);
        S._findDraft = d;
        renderFindCompose(root, s);
      };
    });
    var ti = root.querySelector('#findTitle');
    if (ti) ti.oninput = function () { d.title = ti.value; };
    var bo = root.querySelector('#findBody');
    if (bo) bo.oninput = function () { d.body = bo.value; };
    var pub = root.querySelector('#findPublish');
    if (pub) pub.onclick = function () { findPublish(root, s, d); };
    var cc = root.querySelector('#findCancel');
    if (cc) cc.onclick = function () { S._findCompose = false; renderFindHome(root, s); };
  }

//__U84 findPostAuthor__
  function findPostAuthor(s) {
    if (s.anonAll) return { author: '匿名姐妹', anonymous: true };
    var nm = '你';
    try { nm = setup.pc().name || V().pcname || '你'; } catch (e) { }
    return { author: nm, anonymous: false };
  }

//__U85 findCommentDelay__
  function findCommentDelay(kind) {
    var r = Math.random();
    if (kind === 'first') return 4 + r * 20;      // 4–24h
    if (kind === 'second') return 22 + r * 20;    // 22–42h
    if (kind === 'third') return 34 + r * 22;     // 34–56h
    if (kind === 'attach') return 60 + r * 12;    // 60–72h
    return 6 + r * 66;
  }

//__U86 POST_COMMENT_MAX__
  var POST_COMMENT_MAX = 50;

//__U87 POST_COMMENT_GAP_H__
  var POST_COMMENT_GAP_H = 3;

//__U88 POST_CLEAN_DAYS__
  var POST_CLEAN_DAYS = 15;

//__U89 scheduleFindComments__
  function scheduleFindComments(post, items) {
    var now = gameHours();
    post.comments = [];
    post.pending = (items || []).slice(0, POST_COMMENT_MAX).map(function (it) {
      return { at: round1(now + (Number(it.delay) || 0)), c: it.c };
    }).sort(function (a, b) { return a.at - b.at; });
    if (!post.pending.length) post.pending = null;
    return post.pending ? post.pending.length : 0;
  }

//__U90 flushFindComments__
  function flushFindComments(p) {
    if (p && p.solved) { p.pending = null; return 0; }
    if (!p || !Array.isArray(p.pending) || !p.pending.length) return 0;
    if (!Array.isArray(p.comments)) p.comments = [];
    if (p.comments.length >= POST_COMMENT_MAX) { p.pending = null; return 0; }
    var now = gameHours();
    var keep = [], moved = 0;
    p.pending.forEach(function (x) {
      if ((Number(x.at) || 0) <= now) {
        if (p.comments.length < POST_COMMENT_MAX) {
          if (x.c && x.c.at == null) x.c.at = x.at;
          p.comments.push(x.c);
          moved++;
        }
      } else keep.push(x);
    });
    p.pending = keep.length ? keep : null;
    applyPostAttachments(p);
    return moved;
  }

//__U91 POST_TEMPLATES__
  var POST_TEMPLATES = {
  "female": {
    "ask": [
      {
        "title": "有偿征个顺眼的男生",
        "body": "生活费月底多出一截，想找个顺眼的男生搭伙。钱我出，地方你挑。私聊报身高和照片，我满意就约在操场碰面细聊。"
      },
      {
        "title": "手里有闲钱，找个人",
        "body": "最近课少得发慌，想找个男生陪我打发晚上。钱我出，别一上来就要照片。先在图书馆坐到闭馆，聊得来再往下说。"
      }
    ],
    "miss": [
      {
        "title": "请问{label}是谁",
        "body": "今天{time}在{place}打球那个男生，好像是{label}，穿灰色卫衣，走的时候笑得挺好看。我想认识你，看到私聊我，奶茶我请。"
      }
    ]
  },
  "male": {
    "ask": [
      {
        "title": "有偿，找女生的那种",
        "body": "周末没什么事，想找个女生陪陪我。价钱你开，别太离谱就行。私聊说清楚时间和要求，我带你去学校后门吃顿好的。"
      },
      {
        "title": "谁愿意，钱不是问题",
        "body": "先说好，我不是找不到对象，就是懒得费那个劲。找个女生周末见，一千起步，要求不多，干净顺眼、别一见面就找借口跑，有意私聊。"
      }
    ],
    "miss": [
      {
        "title": "寻人：{label}",
        "body": "在{place}见过你一次，{label}，长发扎马尾，那天下午跟同学笑着路过。当时没敢开口，现在想想挺后悔，看到回我，想认识你。"
      }
    ]
  }
};

//__U91 ASK_POST_COPY__
  /* 求屌 / 求逼的标题 / 正文：10 个人格核心 × 2 套 = 20 套；主角 5 套。
   * 文案由 ASK-COPY-MAP-v2-polished.xlsx 回填。 */
  var ASK_POST_COPY =   {
    "female": {
      "闷骚": [
        {
          "title": "想认识一个{traits}的男生",
          "body": "不太会发这种帖，有点忐忑。有没有{traits}的男生愿意认识一下？先聊聊就好。"
        },
        {
          "title": "这条帖子，{traits}的男生会看吗",
          "body": "犹豫了好几天才发。想找一个{traits}的男生，先聊两句，觉得合适再说。"
        }
      ],
      "张扬": [
        {
          "title": "要找个{traits}的男生，明说",
          "body": "我不爱拐弯。要找{traits}的男生，开销我来，聊得来就约。"
        },
        {
          "title": "{traits}的男生，别躲了",
          "body": "就找{traits}的男生，条件摆这儿，敢来的私我，费用我包。"
        }
      ],
      "花痴": [
        {
          "title": "好想认识{traits}的男生啊",
          "body": "最近疯狂被{traits}的男生戳到。想见一见，聊得来就成，我请客。"
        },
        {
          "title": "{traits}的男生，看我一眼",
          "body": "{traits}的男生真的让人走不动道。能不能给我一个认识的机会？我出钱。"
        }
      ],
      "毒舌": [
        {
          "title": "找个{traits}的男生，要求不高吧",
          "body": "要求就一条：{traits}。照片别修太狠，合不合适见一面再说，我出钱。"
        },
        {
          "title": "{traits}的男生，敢约吗",
          "body": "{traits}的男生一抓一大把，敢真来的没几个。我掏钱，你出时间，别端着。"
        }
      ],
      "交际花": [
        {
          "title": "帮我找个{traits}的男生",
          "body": "我这边想认识一个{traits}的男生，圈里有合适的多帮我推一推。成了我请客。"
        },
        {
          "title": "{traits}的男生，我这还差一位",
          "body": "最近想找个{traits}的男生一起热闹热闹，我认识的人不少，聊得来就约，开销我来。"
        }
      ]
    },
    "male": {
      "闷骚": [
        {
          "title": "有没有{traits}的女生愿意认识下",
          "body": "不太会说话，发这个有点不好意思。想找个{traits}的女生，地方你挑，不成也没关系。"
        },
        {
          "title": "{traits}的女生，愿意先聊聊吗",
          "body": "第一次发这种帖。想找一位{traits}的女生，先聊两句，觉得行再见。"
        }
      ],
      "直球": [
        {
          "title": "直说，找个{traits}的女生",
          "body": "不绕弯子。找{traits}的女生，时间地点你定，费用我包。"
        },
        {
          "title": "{traits}的女生，来",
          "body": "只要{traits}。我出钱，你出人，合适就见面，别磨叽。"
        }
      ],
      "舔狗": [
        {
          "title": "想认识{traits}的女生，给个机会",
          "body": "姐姐要是有{traits}，能不能赏脸聊聊。什么都好商量，我只想认识一下。"
        },
        {
          "title": "{traits}的女生，抬眼看下我",
          "body": "我知道自己条件一般，但还是想找个{traits}的女生。见一面就够，费用我包。"
        }
      ],
      "毒舌": [
        {
          "title": "{traits}的女生，别糊弄我",
          "body": "就要{traits}。别拿修过的照片来，见面再说，我掏钱。"
        },
        {
          "title": "{traits}的女生，敢接吗",
          "body": "有{traits}的女生是不缺，敢露脸的少。见面定，费用我包，别摆谱。"
        }
      ],
      "海王": [
        {
          "title": "行情我懂，要{traits}的女生",
          "body": "想认识个{traits}的女生。合眼缘最重要，费用好说，聊得来就约。"
        },
        {
          "title": "{traits}的女生，一起出来玩",
          "body": "见过的类型不少，想找个{traits}的女生一起玩，合适就见，费用我包。"
        }
      ]
    }
  };

//__U91a PC_ASK_COPY__
  /* 主角自己的求屌帖：5 套「超色情」模板，带 {traits}。 */
  var PC_ASK_COPY =   [
    {
      "title": "今晚就想要个{traits}的",
      "body": "不装了，就是馋。{traits}的男生，今晚能来的私我，费用我包，别的少问。"
    },
    {
      "title": "高价求个{traits}的",
      "body": "我出钱，你出力。{traits}的优先，干净、听话、能干的来，别的见面再聊。"
    },
    {
      "title": "身子空落落的，找{traits}的",
      "body": "最近浑身都馋，想找个{traits}的男生解解渴。钱不是问题，看对眼就约，别发照片。"
    },
    {
      "title": "有偿，要{traits}的",
      "body": "条件不多：{traits}，硬、持久、干净。我掏钱，地方你定，来了别废话。"
    },
    {
      "title": "馋{traits}的馋得要命",
      "body": "今晚就馋这一口。{traits}的男生能来的私我，我出钱，麻利点。"
    }
  ];

//__U91b ASK_COMMENT_COPY__
  /* 求屌 / 求逼评论：eval（发帖人同性）/ apply（被找方）；
   * 每格赞同 2 / 不赞同 2 / 附件 2；另外 3 条附件在 ASK_ATTACH_EXTRA。 */
  var ASK_COMMENT_COPY =   {
    "eval": {
      "female": {
        "闷骚": {
          "agree": [
            "……{like}这个，我看还行。",
            "{like}的话，我也没意见。"
          ],
          "disagree": [
            "……{like}，会不会有点挑。",
            "{like}这种，我先不表态。"
          ],
          "attach": [
            "……我认识个{like}的，回头替你问一嘴。",
            "{like}的话，我这儿好像有人选。"
          ]
        },
        "张扬": {
          "agree": [
            "{like}？这要求我认。",
            "就要{like}，我没意见。"
          ],
          "disagree": [
            "{like}还挑？上哪儿找去。",
            "{like}这种要求，先摸摸行情。"
          ],
          "attach": [
            "我认识{like}的，回头推你。",
            "{like}？我这儿有人，单独发你。"
          ]
        },
        "花痴": {
          "agree": [
            "{like}！这个我能作证，真不错。",
            "说到{like}，我第一个举手。"
          ],
          "disagree": [
            "{like}……这个会不会太难了。",
            "{like}我有点心里没底。"
          ],
          "attach": [
            "{like}！我认识一个，特别对路！",
            "我这儿有个{like}的，你要不要？"
          ]
        },
        "毒舌": {
          "agree": [
            "{like}还行，算个正经要求。",
            "{like}这条，我不挑。"
          ],
          "disagree": [
            "{like}？先看看自己配不配提。",
            "{like}这种要求，去梦里找更快。"
          ],
          "attach": [
            "我还真认识个{like}的，别抱太大希望。",
            "我这儿有个{like}的，爱见不见。"
          ]
        },
        "交际花": {
          "agree": [
            "{like}我这边风评挺不错的。",
            "{like}这个要求，圈里挺抢手。"
          ],
          "disagree": [
            "{like}？我这边没几个够格的。",
            "{like}这条件，劝你降一点。"
          ],
          "attach": [
            "{like}的我有人，回头给你牵个线。",
            "我这儿有个{like}的，等我问问。"
          ]
        }
      },
      "male": {
        "闷骚": {
          "agree": [
            "……{like}这要求，我觉着可以。",
            "{like}这点，是挺加分的。"
          ],
          "disagree": [
            "……{like}，会不会太挑了点。",
            "{like}我倒没太当回事。"
          ],
          "attach": [
            "……{like}的，我认识一位，帮你问问。",
            "{like}的话，好像有个人选，我去打听。"
          ]
        },
        "直球": {
          "agree": [
            "{like}？行，这个我认。",
            "就得{like}，没别的说的。"
          ],
          "disagree": [
            "{like}还挑三拣四，不好找。",
            "{like}这条件，先问问市价。"
          ],
          "attach": [
            "{like}的我有，直接推给你。",
            "{like}？我这边就有。"
          ]
        },
        "舔狗": {
          "agree": [
            "{like}挺好，这要求一点都不过。",
            "{like}的话，完全合理，我懂。"
          ],
          "disagree": [
            "{like}……我怕是配不上。",
            "{like}这要求，我心里打鼓。"
          ],
          "attach": [
            "{like}的姐姐，我认识一位，帮你去问。",
            "我这边有位{like}的，你要不看看？"
          ]
        },
        "毒舌": {
          "agree": [
            "{like}还算个正经条件，行。",
            "{like}这条，我没意见。"
          ],
          "disagree": [
            "{like}？先照照镜子再说。",
            "{like}这种，梦里想想得了。"
          ],
          "attach": [
            "{like}的，我还真认识，别指望太多。",
            "我这边有个{like}的，敢见吗？"
          ]
        },
        "海王": {
          "agree": [
            "{like}这要求，行情还挺好。",
            "{like}这条，我也点头。"
          ],
          "disagree": [
            "{like}？我认识的人里没几个达标。",
            "{like}这条件，听我句，实际点。"
          ],
          "attach": [
            "{like}的我有货，回头给你牵个线。",
            "我这边有个{like}的，待会帮你问。"
          ]
        }
      }
    },
    "apply": {
      "male": {
        "闷骚": {
          "agree": [
            "……{like}的话，我差不多算。",
            "{like}这条，我估摸能对上。"
          ],
          "disagree": [
            "……{like}，我可能差点。",
            "{like}这种，我不太敢报。"
          ],
          "attach": [
            "……{like}的话，我把自己资料附上了。",
            "{like}我算一个，附件你看看。"
          ]
        },
        "直球": {
          "agree": [
            "{like}？我符合，约。",
            "{like}这条我中了，见不见？"
          ],
          "disagree": [
            "{like}？我不够，撤。",
            "{like}这要求，我报不了。"
          ],
          "attach": [
            "我符合{like}，附件是我。",
            "我就是{like}的，看附件。"
          ]
        },
        "舔狗": {
          "agree": [
            "{like}的话，姐姐看看我。",
            "我可能不够{like}，但想试试。"
          ],
          "disagree": [
            "{like}……我配不上，帮你顶一下。",
            "{like}这种，我不敢报名。"
          ],
          "attach": [
            "姐姐，我{like}虽然一般，附件给你。",
            "{like}我差点，但附件先放这儿。"
          ]
        },
        "毒舌": {
          "agree": [
            "{like}？我勉强算一个。",
            "{like}这条，我够得上。"
          ],
          "disagree": [
            "{like}？那我不奉陪。",
            "{like}这要求，我也挑人。"
          ],
          "attach": [
            "{like}我算，附件自己看。",
            "我就{like}，爱要不要。"
          ]
        },
        "海王": {
          "agree": [
            "{like}？我这方面没问题。",
            "{like}我符合，聊聊。"
          ],
          "disagree": [
            "{like}？那你慢慢找。",
            "{like}这条件，我不缺。"
          ],
          "attach": [
            "{like}我算一个，附件给你。",
            "我{like}，附件里见。"
          ]
        }
      },
      "female": {
        "闷骚": {
          "agree": [
            "……{like}的话，我应该算一个。",
            "{like}这条，我差不多沾边。"
          ],
          "disagree": [
            "……{like}，我还差一点点。",
            "{like}这种，我不敢打包票。"
          ],
          "attach": [
            "……{like}的话，附件放的是我。",
            "{like}我算一个，你瞅瞅。"
          ]
        },
        "张扬": {
          "agree": [
            "{like}？我就是，放马过来。",
            "{like}这条我全中，约呗。"
          ],
          "disagree": [
            "{like}？我还差着，不凑热闹。",
            "{like}这要求，我不接这茬。"
          ],
          "attach": [
            "{like}我全符合，图在附件。",
            "我本人就是{like}，附件见。"
          ]
        },
        "花痴": {
          "agree": [
            "{like}！我可以的！",
            "{like}的话，我第一个报名。"
          ],
          "disagree": [
            "{like}……我有点不敢。",
            "{like}这种，我有点打怵。"
          ],
          "attach": [
            "{like}！附件是我，看看呗。",
            "我就{like}的，附件拿去。"
          ]
        },
        "毒舌": {
          "agree": [
            "{like}？我勉强沾个边。",
            "{like}这条，我刚好过线。"
          ],
          "disagree": [
            "{like}？那你另请高明吧。",
            "{like}这要求，我也得挑挑。"
          ],
          "attach": [
            "{like}我算一个，附件自己看。",
            "我就{like}了，爱看不看。"
          ]
        },
        "交际花": {
          "agree": [
            "{like}？我这边没差。",
            "{like}我符合，可以聊。"
          ],
          "disagree": [
            "{like}？那你慢慢挑吧。",
            "{like}这条件，我还不缺人。"
          ],
          "attach": [
            "{like}我算一个，图在附件。",
            "我{like}，附件见。"
          ]
        }
      }
    }
  };

//__U91c ASK_ATTACH_EXTRA__
  /* 附件评论补足到每格 5 条。 */
  var ASK_ATTACH_EXTRA =   {
    "eval": {
      "female": {
        "闷骚": [
          "……我手头有个{like}的，改天推给你。",
          "{like}这个，我这边有人，你先别急。",
          "……我这儿记了个{like}的，回头翻翻。"
        ],
        "张扬": [
          "{like}的我有，直接甩给你。",
          "要{like}是吧，我认识人，等我信。",
          "{like}？我手上有现成的，别催。"
        ],
        "花痴": [
          "{like}！我手上有一个，等我推你！",
          "有{like}的！我这儿有线索，单独发你。",
          "{like}的话，我朋友认识一个，我去问问。"
        ],
        "毒舌": [
          "{like}的？我手上有一个，不包满意。",
          "有个{like}的，见不见你定。",
          "{like}这种，我还真能给你找一个。"
        ],
        "交际花": [
          "{like}的我这边记了名，等我翻翻。",
          "我认识{like}的，回头介绍给你。",
          "{like}？圈里有个人，我去打听打听。"
        ]
      },
      "male": {
        "闷骚": [
          "……认识一个{like}的，回头跟你细说。",
          "……手头有个{like}的，你先别催。",
          "……印象里有个{like}的，我翻翻通讯录。"
        ],
        "直球": [
          "正好认识个{like}的，拉给你。",
          "要{like}是吧，我认识，等我信。",
          "{like}？现成的有，别急。"
        ],
        "舔狗": [
          "我认识一位{like}的姐姐，我去打听。",
          "有{like}的！我这边有条线索。",
          "{like}的话，我朋友正好认识。"
        ],
        "毒舌": [
          "{like}的？倒有一个，别高兴太早。",
          "我这有个{like}的，见不见你定。",
          "{like}这种，我真能翻出来一个。"
        ],
        "海王": [
          "{like}的我这有名单，等我翻翻。",
          "我认识{like}的，回头搭个线。",
          "{like}？圈子里有个，我去问问。"
        ]
      }
    },
    "apply": {
      "male": {
        "闷骚": [
          "……{like}的话，我的资料在附件里。",
          "{like}我勉强算，附件里放了。",
          "……{like}这条，我附上自己。"
        ],
        "直球": [
          "附件拿去，{like}我符合。",
          "我确实{like}，附件自己看。",
          "{like}？附件里是我。"
        ],
        "舔狗": [
          "姐姐，附件给你，我{like}就那样。",
          "我{like}不太够，也厚着脸把附件放了。",
          "我可能不够{like}，附件你瞅一眼。"
        ],
        "毒舌": [
          "{like}这条，我够得着，附件放那了。",
          "我反正是{like}，你要不要随你。",
          "{like}这条，附件里见。"
        ],
        "海王": [
          "我{like}算拿得出手的，附件里有。",
          "{like}这条，我挺有数，附件自己看。",
          "{like}？附件里有我。"
        ]
      },
      "female": {
        "闷骚": [
          "……{like}这条，我把自己附上了。",
          "{like}的话，我传了张自己的。",
          "……{like}的，我也算，图在附件。"
        ],
        "张扬": [
          "{like}这条我够了，附件自己看。",
          "要{like}就找我，图附上了。",
          "{like}？附件那个就是我。"
        ],
        "花痴": [
          "{like}！图是我，别错过。",
          "我刚好{like}，附件里有。",
          "{like}的话，附件里藏着我！"
        ],
        "毒舌": [
          "{like}我够格，图在附件。",
          "我这人就是{like}，随你。",
          "{like}这条，附件里见真章。"
        ],
        "交际花": [
          "{like}的话，我附上自己了。",
          "我正好{like}，附件有图。",
          "{like}？附件里那个是我。"
        ]
      }
    }
  };

//__U92 postReplyTodoTable__
  var POST_REPLY_TODO_FEMALE = {
  "like": {
    "闷骚": [
      "其实我……也能报名吗，条件都符合。",
      "你这个帖子，我看了好几遍才敢回复。",
      "钱不钱的无所谓，人靠谱就行。",
      "算我一个吧，具体私聊细说。",
      "你在帖子里挺坦率的，这点我先夸。",
      "没别的意思，就是想问还招不招人。",
      "条件我基本都够，就是胆子小了点。",
      "你这人说话挺直的，不讨厌。",
      "要是周末有空，我大概会来。",
      "先留个言占个位，回头私你。"
    ],
    "张扬": [
      "就冲你敢直接开价，我顶一个。",
      "报名报名，条件我看了，都行。",
      "这种帖子早该有人发了，我占个坑。",
      "别的不说，你够敞亮，我先报上名。",
      "楼下的别酸了，人就是图个痛快。",
      "我自荐一下，比照片好看，信不信。",
      "周五晚我有空，你敢约我就敢应。",
      "讲价的话我劝你省省，别怂。",
      "这帖子带劲，帮你把它顶上去。",
      "要就痛快点，别整那些弯弯绕。"
    ],
    "花痴": [
      "楼主这样的，我可以，私你了。",
      "哇，直接开价的男生好少见，蹲一个。",
      "看文字就觉得人挺干脆，喜欢。",
      "一千起步还要求不多，也太好了吧。",
      "我朋友问还有没有名额，算上我。",
      "这态度我太吃这一套了，报个名。",
      "干净顺眼这个标准，我刚好卡线上。",
      "周五晚上我有空，能约的话喊一声。",
      "别的不图，就图你说话不绕。",
      "我先把帖子收藏了，晚上回来细看。"
    ],
    "毒舌": [
      "敢明码标价，也算条汉子。",
      "冲你这份坦率，我帮你顶帖。",
      "要求列得挺全，可惜没照片。",
      "帖子我看了，勇气分给满分。",
      "别的不谈，至少没装清高。",
      "这价码换别人早被骂，你倒还成。",
      "想约的女生估计不少，祝你好运。",
      "我看热闹不嫌事大，帮顶一个。",
      "别怪我说实话，这条件放咱校还行。",
      "楼主这帖子，我挑不出大毛病。"
    ],
    "交际花": [
      "我听说这帖子在几个群都传开了。",
      "帮你转给几个单身的姐妹看。",
      "隔壁宿舍都在聊你，热度不小。",
      "我认识几个爱玩的，回头帮你问问。",
      "这价码在咱圈子里，算比较敞亮。",
      "楼主我帮你顶上去，回头好找人。",
      "听说已经有人私你了，动作挺快。",
      "我这边消息多，帮你留意合适的。",
      "周末要是有局，我喊你一起，别谢我。",
      "你这条在树洞都算爆款了，牛。"
    ]
  },
  "dislike": {
    "闷骚": [
      "帖子是挺敢写，就是细节少了点。",
      "报身高这种事，好歹先说下自己吧。",
      "一千块，也就够请顿饭加杯奶茶。",
      "要人照片之前，先亮亮自己的条件。",
      "说懒是懒，其实就是不想认真谈。",
      "这种帖子见多了，最后都石沉大海。",
      "有钱挺好，但别把女生当买卖讲。",
      "你连自己长相都不说，谁信得过。",
      "先别急着约，多聊两句试试深浅。",
      "看下来就一句，诚意没配得上价码。"
    ],
    "张扬": [
      "一千就想挑人，你把行情想太美。",
      "先问问你自己，配不配这口气。",
      "又要干净又要顺眼，你倒是报个照。",
      "嘴上说不是找不到，鬼才信。",
      "这价码也就能糊弄大一新生。",
      "有钱没诚意的多了，不差你一个。",
      "别拿一千块钱装大款，笑掉牙。",
      "你帖子通篇在挑人，自己啥样不说。",
      "看热闹的别起哄，这楼主经不起。",
      "想约就约，别把话抬得那么满。"
    ],
    "花痴": [
      "人挺好，就是价码报得有点虚。",
      "光说钱，也不说自己长啥样。",
      "要照片前，先发个自己的过来。",
      "听起来是挺心动，就是没句实话。",
      "一千块在咱们这，真干不了啥。",
      "报名的人这么多，估计轮不上我。",
      "别光许愿，先把日子地点敲定。",
      "你说的干净顺眼，范围宽得没边。",
      "这种帖子一多，就没人当回事。",
      "私聊里说得好听，见面就难说了。"
    ],
    "毒舌": [
      "开这个价，也就能请人喝顿奶茶。",
      "说得好听是懒，说白了是没行情。",
      "连照片都不敢贴，还挑三拣四。",
      "一千起步，你当女生没见过钱。",
      "帖子通篇只提要求，诚意没见着。",
      "想约就约，别整得跟选妃似的。",
      "这钱也就够一顿火锅，别吹了。",
      "你有这闲钱，不如先打理下自己。",
      "要求提得越多，越显得心里没底。",
      "看这语气，估计没少被拒过吧。"
    ],
    "交际花": [
      "我听人说过，这种帖子十有八九不靠谱。",
      "圈子里都传你抠，这价码可坐实了。",
      "隔壁班女生说你照片都不敢放。",
      "我帮你打听了，还真没几个想报名。",
      "这帖子我转到群里，基本没人接话。",
      "这价说出去，都替你不好意思。",
      "认识你的都说，你这人嘴上爱吹。",
      "有人托我问，你上一段到底怎么黄的。",
      "别在树洞逞能，线下见了面再说。",
      "帮你问了圈，女生们都说再等等看。"
    ]
  }
};

//__U94 POST_REPLY_TODO_MALE__
  var POST_REPLY_TODO_MALE = {
  "like": {
    "闷骚": [
      "兄弟，你这帖子我看了两遍，有胆。",
      "我其实也想发这种，就是一直没敢。",
      "帮你顶一下，算是过来凑个热闹。",
      "哥几个都支持你，这事不算丢人。",
      "说实话，你比我有勇气多了。",
      "我也想约，先看你这边啥结果。",
      "你这价开得实在，没虚的，服。",
      "楼上的女生多，你等着，肯定有人私你。",
      "我也帮你转群里了，别客气。",
      "顶帖这种小事，我随手就办妥。"
    ],
    "直球": [
      "兄弟，我顶你，早该有人这么干。",
      "这帖子干脆，比那些磨叽的强。",
      "要帮忙吆喝一声，我随叫随到。",
      "哥给你兜着，放心大胆找。",
      "一千起步不算低，这价能谈。",
      "找女的就该明说，别藏着掖着。",
      "我给你作证，这楼主为人实在。",
      "妹子们别墨迹，楼主这条件够意思。",
      "线下的事我熟，需要带路说一声。",
      "别管那些酸的，我支持你继续。"
    ],
    "舔狗": [
      "哥这条件，女生看了都得多聊两句。",
      "我要有你这胆，早约上了。",
      "兄弟大气，换我最多请杯奶茶。",
      "我连私信女生都不敢，你真行。",
      "帮你顶帖，也算我出份力。",
      "这价我都觉得低，女生可能看不上。",
      "哥你收徒弟不，我学学怎么开口。",
      "女生缘这事，我只有羡慕的份。",
      "顶你上热门，就当给自己攒点经验。",
      "我不报名，纯帮你把帖子撑起来。"
    ],
    "毒舌": [
      "帖子敢这么写，多少有点本事。",
      "冲你不装，我也帮你顶一把。",
      "价开得不算离谱，就是口气大了点。",
      "这条件放咱校，说不上差。",
      "我挑不出大毛病，帮你喊一嗓子。",
      "要求明码实价，比那些糊弄的强。",
      "你这人说话直接，我不讨厌。",
      "顶帖可以，夸就算了，你自己争点气。",
      "别的不说，至少没藏着掖着。",
      "这价成不成另说，勇气我给及格。"
    ],
    "海王": [
      "兄弟，这价我劝你再加点，好约。",
      "我约过不少，你这起步价偏保守了。",
      "约女生这事我熟，回头给你支几招。",
      "隔壁校那边行情更高，你这算低。",
      "我帮你物色物色，这事别太急。",
      "你这条件，搁我认识的人里排得上号。",
      "带你去酒吧认识几个，比发帖强。",
      "找女生的路数多得很，别只会开价。",
      "这帖子我转了，兄弟挺住。",
      "回头有靠谱的，我给你介绍。"
    ]
  },
  "dislike": {
    "闷骚": [
      "这种帖子，发出来也不怕被截图。",
      "要我说，这价搁咱校有点拿不出手。",
      "你连照片都不放，谁理你啊。",
      "我早发过类似的，最后删了。",
      "嘴硬说不是找不到，没意思。",
      "想约也得看条件，光喊没用。",
      "这帖子热度有了，靠谱的人没见。",
      "我劝你一句，这事儿别太当真。",
      "你敢发我佩服，能不能成另说。",
      "一千块在这年头，真不算个数。"
    ],
    "直球": [
      "你这价，说实话有点糊弄人。",
      "光会喊价，真约起来谁信你。",
      "有这闲工夫发帖，不如先去收拾自己。",
      "一千块就想挑人，你当谁傻。",
      "帖子发得挺横，本人多半怂。",
      "要真心找，就不会把价挂嘴上。",
      "别拿一千块钱在这儿充大数。",
      "我看你是没谈过，在这瞎喊。",
      "这条件也敢开价，心里没点数啊。",
      "先亮照片，别的都是空话。"
    ],
    "舔狗": [
      "哥，说实话，这价在女生那过不了关。",
      "我试着帮你说话，也没人搭理我。",
      "女生私下都嫌这条件，我也没法圆。",
      "你要求列这么细，女生会嫌烦死。",
      "我劝不动你，就只能在这提一嘴。",
      "连张照片都舍不得放，怎么让人信。",
      "我这种没胆的都看不下去。",
      "哥你要真想约，就把姿态放低点。",
      "这价在咱校，也就哄哄外行。",
      "我本来想跟帖，想想还是别掺和。"
    ],
    "毒舌": [
      "一千块在咱校，连顿像样饭都请不起。",
      "要求列一堆，也不看看自己几斤几两。",
      "照片没有，身高不说，全靠嘴硬撑。",
      "你要真拿得出钱，就不会在这磨牙。",
      "这帖子的诚意，也就值个问号。",
      "说白了你就是在空手套白狼。",
      "想约就多备点，别只耍嘴皮子。",
      "这价糊弄谁呢，心里门儿清。",
      "有胆子发帖，没胆子先亮条件。",
      "楼下的起什么哄，他连面都不敢露。"
    ],
    "海王": [
      "你这起步价，搁十年前还差不多。",
      "我认识的女生，没几个吃这套。",
      "约人都舍不得花钱，还学人发帖。",
      "这价我都不好意思说出口。",
      "有本事线下见，别光在树洞逞强。",
      "我约过的比你多，一眼看出你外行。",
      "连个正经照片都没有，玩呢。",
      "这条件放以前，我朋友都懒得理。",
      "哥给你说实话，这价位约不到正经人。",
      "别喊价了，先把你自己的条件摆摆。"
    ]
  }
};

//__U95 POST_REPLY_TODO_FEMALE_MISS__
  var POST_REPLY_TODO_FEMALE_MISS = {
  "like": {
    "闷骚": [
      "早上在{place}瞥见个{label}的，没敢上前。",
      "他{time}在{place}打球，{label}那个，我偷看了两回。",
      "你要找的人，{label}对吧，我{time}在{place}见过。",
      "别急，{label}的话我{time}在{place}撞见，人挺好。",
      "我{time}见过他，{label}那个，在{place}附近，一眼。",
      "帮你留意着，{label}的，{time}再遇上我告诉你。",
      "那个{label}的，我{place}那边听人提过一嘴。",
      "见过一次，{label}挺显眼，{time}在{place}路口。",
      "{label}他呀，我{time}在{place}扫过一眼，挺高。",
      "别问太多啦，{label}的事我{time}回{place}帮你问。"
    ],
    "张扬": [
      "行，{label}是吧，我{time}在{place}盯着，有信回你。",
      "这不难，{label}我{time}在{place}常撞见，下周指你看。",
      "要我帮你问直说，{label}的，{place}我熟，包我身上。",
      "少废话，{label}我{time}在{place}见过，确认了再讲。",
      "别求神拜佛的，{label}，{time}放学陪你去{place}堵他。",
      "不就找个{label}的嘛，{place}食堂天天碰，我给你盯。",
      "你等着，{label}我接了，{time}起天天蹲{place}门口。",
      "别绕弯子，{label}特征说全，我{time}去{place}比对。",
      "我乐意帮，{label}对吧，{place}那条路{time}人少好找。",
      "这忙我帮定了，{label}你{time}来{place}三楼，我细说。"
    ],
    "花痴": [
      "真的假的，{label}啊，我{time}在{place}瞧见过，真好看。",
      "我也想见，{label}这种，你{time}去{place}二楼，他老晃。",
      "这个我可以，{label}他我{time}在{place}见过，特顺眼。",
      "你眼光不错，{label}我{time}在{place}撞见，真挺精神。",
      "别害羞呀，{label}多打听，{place}门口{time}准碰上。",
      "这单我帮定啦，{label}呀，我{time}下课去{place}摸个底。",
      "有戏有戏，{label}我{time}在{place}盯着，他也朝你瞟。",
      "帮你留意，{label}我熟，{time}晚自习在{place}门口见。",
      "我也爱看，{label}这种男生，{place}操场{time}最常现。",
      "别一个人瞎找，{label}的事，{time}午休陪{place}逛逛。"
    ],
    "毒舌": [
      "行吧，{label}我见过，{time}在{place}，先说找他干嘛。",
      "帮你留意，{label}这条件，{place}那边{time}我扫两眼。",
      "说你眼神好，{label}这人，{time}在{place}我瞄见过。",
      "帮你没问题，{label}但劝你，{time}去{place}前问清点。",
      "别急吼吼的，{label}跑不了，我{time}在{place}替你盯。",
      "见过就见过呗，{label}不稀罕，{place}食堂{time}常碰。",
      "帮你盯着行，{label}，{time}在{place}找，得给点好处。",
      "别太当真，{label}这种话多，我{time}去{place}顺道看。",
      "看你这劲头，{label}算有眼光，{time}去{place}帮你问。",
      "嘴上不留情，{label}这事我帮，{time}你{place}门口等。"
    ],
    "交际花": [
      "我听说啦，{label}有人传，{time}在{place}我撞见过。",
      "帮你问问，{label}这人，圈里{time}在{place}见过几回。",
      "转给你个消息，{label}常去{place}，{time}前后常现身。",
      "听我室友提过，{label}这人，{time}会在{place}出现。",
      "圈里的料我熟，{label}呀，{time}晚上在{place}一带转悠。",
      "托你传个话，{label}我有线索，{time}去{place}南门找。",
      "跟你说句内部话，{label}，{time}我在{place}楼后撞到。",
      "我这情报多，{label}这事儿，{time}在{place}二楼瞅见。",
      "转述个靠谱信，{label}爱在{place}待，{time}点去准碰。",
      "听人转的，{label}，{time}中午在{place}见过，还问路。"
    ]
  },
  "dislike": {
    "闷骚": [
      "我{time}都在{place}这边，真没见过{label}这人。",
      "别费劲了，{label}这种，我们这层楼没人认得。",
      "反正没印象，{label}这名字，{place}这儿没人提过。",
      "劝你别等啦，{label}太普通，你{time}去{place}碰不上。",
      "直说吧，{label}这个，我{time}在{place}压根没见着。",
      "劝你别耗啦，{label}那种，{place}附近没人有印象。",
      "我{time}那会儿在{place}自习，没留意{label}这样。",
      "别抱希望，{label}这边，{time}到{place}的人没提起。",
      "说句实话，{label}我没撞上，你{time}换{place}碰运气。",
      "大概不是这楼的，{label}，我{time}回{place}没听着风声。"
    ],
    "张扬": [
      "说句难听的，{label}这种，{place}满大街是，费这劲。",
      "别找了，{label}要有存在感，早有人发帖，轮到你问？",
      "省省吧，{label}这个，我{time}在{place}瞄过，没人提。",
      "别自我感动，{label}早忘了你，{time}在{place}等白等。",
      "这种帖多了，{label}多半认错，别{time}傻跑{place}去。",
      "抬杠归抬杠，{label}没在{place}见过，你{time}换地儿。",
      "别费心思，{label}八成外校，{time}来{place}晃一圈走。",
      "别天真，{label}哪好找，{place}这么大，{time}耗着。",
      "别赌气，{label}未必在{place}，我{time}路过没碰上。",
      "听我一句，{label}线索太糙，你{time}去{place}也瞎忙。"
    ],
    "花痴": [
      "我也没印象，{label}这号，{time}在{place}晃一天难碰。",
      "劝你别盼啦，{label}这种男生，{place}这儿真没见着。",
      "我{time}一直在{place}，{label}真没撞上，别抱希望。",
      "真没帮上你，{label}这个，我{time}去{place}没遇上。",
      "我挺想帮你，{label}但我{time}在{place}没半点印象。",
      "别一棵树吊着，{label}，{place}这边{time}没人提。",
      "别惦记啦，{label}兴许转学，{time}来{place}很少露脸。",
      "别把心思吊死，{label}这种，我{time}在{place}没碰到。",
      "我正面都没见过{label}，你{time}去{place}蹲，多半空。",
      "别蹲点啦，{label}这人，{time}往{place}那走的，难追。"
    ],
    "毒舌": [
      "不是我泼冷水，{label}这种，{place}里一把抓，省省。",
      "别自我加戏，{label}没记住你，{time}在{place}撞也白搭。",
      "劝你别费这劲，{label}这种，{time}在{place}没正眼瞧。",
      "别自作多情，{label}当你路人，{time}去{place}堵白费。",
      "就事论事，{label}线索约等于零，{time}去{place}捞针。",
      "不是打击你，{label}描述太糙，{place}里{time}谁对上。",
      "劝你冷静，{label}是个背影，{time}去{place}蹲不划算。",
      "说句实在，{label}八成认错，{time}在{place}印象不牢。",
      "说句难听的，{label}这网一撒，{place}里{time}捞十个。",
      "留你点面子，{label}我不看衰，但{time}去{place}白跑。"
    ],
    "交际花": [
      "我帮你打听了，{label}这号，{place}那边{time}没人识。",
      "别问我消息，{label}这条线，{time}在{place}没听着影。",
      "我这边没动静，{label}的事，{time}到{place}没人议论。",
      "转你实话，{label}八成不在，{time}在{place}蹲点没见。",
      "消息灵不顶用，{label}这脸，{time}在{place}从头没记。",
      "别指望我通风，{label}这人，{place}圈里{time}没这名。",
      "别抱这念想，{label}要是本地，{time}在{place}早被扒。",
      "别当我是万事通，{label}这事，{time}在{place}问没准。",
      "给你透个底，{label}没火，{time}在{place}照片没人发。",
      "看架势悬，{label}这线索，{time}去{place}问门卫没谱。"
    ]
  }
};

//__U96 POST_MISS_COPY__
  var POST_MISS_COPY = {
  "female": {
    "big dick": {
      "闷骚": [
        {
          "title": "有件事没好意思说",
          "body": "在{place}见过你一回，你{label}这事我纠结好几天了，还是没胆上去搭话，认识的帮我递个话呗。"
        },
        {
          "title": "算了还是说一下吧",
          "body": "那天{time}在{place}，我其实一直偷看你，{label}我全记住了，就……谁能帮我要到他联系方式。"
        }
      ],
      "张扬": [
        {
          "title": "别装没看见我",
          "body": "就是{place}那个穿黑外套的，你{label}我看得清清楚楚，别躲了，出来认识一下不过分吧。"
        },
        {
          "title": "找个人正面刚一下",
          "body": "别扯别人，就说你，{label}这事我摊开了讲，敢不敢留个联系方式，认识认识又不掉块肉。"
        }
      ],
      "花痴": [
        {
          "title": "真的想认识你",
          "body": "在{place}见到你就走不动了，{label}是真的绝，我念叨了一路，求个联系方式，真的想认识你。"
        },
        {
          "title": "蹲一个联系方式",
          "body": "那天{time}他{label}的样子我到现在都记得，笑着跟人打球，求个联系方式，没有我也天天来蹲。"
        }
      ],
      "毒舌": [
        {
          "title": "这人真不厚道",
          "body": "你说你{label}，还故意晃来晃去，是怕人不知道吗？行吧，算你有点东西，联系方式交出来。"
        },
        {
          "title": "给你留点面子",
          "body": "别误会，我不是夸你，{label}这事也就一般般，但你这人还挺顺眼的，联系方式给不给，给句准话。"
        }
      ],
      "交际花": [
        {
          "title": "听说有人在找你",
          "body": "我姐妹在{place}看到个男生，{label}挺显眼的，回来跟我念叨半天，谁认识他麻烦说一声，我转告。"
        },
        {
          "title": "帮忙传个话呀",
          "body": "有人托我问，{time}在{place}那个{label}的男生是不是住附近，认识的联系下我，我好回话。"
        }
      ]
    },
    "small dick": {
      "闷骚": [
        {
          "title": "有点好奇没敢问",
          "body": "在{place}碰到你，{label}这事我其实注意到了，犹豫半天没吭声，想认识下你，方便留个方式吗。"
        },
        {
          "title": "想跟你说句话",
          "body": "其实那天{time}我就坐在你后面，{label}我看见了，不是想笑你，就是觉得你人挺有意思的，认识一下？"
        }
      ],
      "张扬": [
        {
          "title": "我看见了别装",
          "body": "就直说了，{label}那点事我全看在眼里，没什么好瞒的，男子汉大丈夫，出来聊两句认识下呗。"
        },
        {
          "title": "别躲了来聊聊",
          "body": "你{label}我又不笑话你，怕什么，都是成年人，加个联系方式认识认识，别搞得跟做贼似的。"
        }
      ],
      "花痴": [
        {
          "title": "想认识你本人",
          "body": "在{place}看你打了一下午球，{label}这事我一点不介意，就想跟你聊聊天，留个联系方式好不好。"
        },
        {
          "title": "来要个联系方式",
          "body": "那天{time}你笑起来挺好看的，{label}什么的我才不在乎，就想认识你这个人，联系方式给一个呗。"
        }
      ],
      "毒舌": [
        {
          "title": "都懒得笑话你",
          "body": "别缩着了，{label}这种事也就你自己当个宝，我又没嫌弃，出来露个脸，认识认识不吃亏。"
        },
        {
          "title": "给你个台阶下",
          "body": "你以为我天天闲得看你？{label}的事翻篇了，我就问一句，联系方式给不给，不给拉倒。"
        }
      ],
      "交际花": [
        {
          "title": "有人让我带个话",
          "body": "我朋友在{place}撞见个男生，说{label}还怪可爱的，托我来问联系方式，认识的吱一声，谢啦。"
        },
        {
          "title": "帮忙转述个寻人",
          "body": "听群里说{time}在{place}有个{label}的男生被盯上了，不是坏事，有人想认识他，知情的联系我。"
        }
      ]
    },
    "plumpness": {
      "闷骚": [
        {
          "title": "想问你个事儿",
          "body": "在{place}见到你，你{label}的体型我记挺久，一直没好意思开口，认识的帮我传个联系方式吧。"
        },
        {
          "title": "藏了个小念头",
          "body": "其实{time}那会儿我偷偷看你，{label}的样子挺讨喜的，纠结到现在才发，想认识你，可以留个方式吗。"
        }
      ],
      "张扬": [
        {
          "title": "看的就是你啊",
          "body": "别躲，我找的就是你，{label}有什么见不得人的，我就喜欢这型，痛快点，联系方式拿来。"
        },
        {
          "title": "别问凭什么了",
          "body": "就是看上你了，{label}这身材多好，瘦的我还看不上，别磨叽，认识一下，给个方式咱们细聊。"
        }
      ],
      "花痴": [
        {
          "title": "就是喜欢你这型",
          "body": "在{place}看见你就挪不开眼，{label}真的很有安全感，抱起来肯定舒服，求个联系方式好不好。"
        },
        {
          "title": "想认识小胖哥",
          "body": "那天{time}你坐我对面吃饭，{label}的样子特别治愈，我想认识你，麻烦看到回我一下，联系方式留下。"
        }
      ],
      "毒舌": [
        {
          "title": "胖子别装酷了",
          "body": "你在{place}吃饭那会儿我看见了，{label}没什么好装的，还挺顺眼，联系方式交出来，别让姐姐等。"
        },
        {
          "title": "看你还挺顺眼",
          "body": "别以为我夸你，{label}这身材也就我能欣赏，别人不懂，偷着乐吧，联系方式给不给说句话。"
        }
      ],
      "交际花": [
        {
          "title": "替姐妹打听个人",
          "body": "我闺蜜在{place}瞄上个圆润的男生，说{label}一看就好相处，托我来问联系方式，认识的说下。"
        },
        {
          "title": "群里托我问个人",
          "body": "有人想知道{time}在{place}那个{label}的男生是谁，说想认识下，知情的吱一声，我回去转达。"
        }
      ]
    },
    "muscles": {
      "闷骚": [
        {
          "title": "想问健身的男生",
          "body": "在{place}看到你，{label}的身板我盯了好几秒，没敢上去，想认识你，方便的话留个联系方式。"
        },
        {
          "title": "有句没说的话",
          "body": "其实{time}在{place}，你练完从健身房出来那下，{label}我记在心里了，纠结好久才发，认识下吧。"
        }
      ],
      "张扬": [
        {
          "title": "就找健身那个",
          "body": "别装没看见，{place}练得最勤的就是你吧，{label}我看得真真的，出来认识一下，联系方式给我。"
        },
        {
          "title": "敢不敢过来聊",
          "body": "你{label}这身材一看就天天泡健身房，别谦虚，我就要认识你，给个方式，约你打球敢不敢。"
        }
      ],
      "花痴": [
        {
          "title": "想认识练得好的",
          "body": "在{place}看你打篮球，{label}的身材也太好看了吧，我坐旁边看了一整场，求个联系方式认识下。"
        },
        {
          "title": "那天就记住你了",
          "body": "那天{time}你穿个背心，{label}看得我心跳都快了，就想认识你这个人，联系方式给一个呗。"
        }
      ],
      "毒舌": [
        {
          "title": "练那么壮显摆啥",
          "body": "你在{place}秀肌肉那几下我看见了，{label}练得还行，就是有点臭美，不过联系方式可以交一下。"
        },
        {
          "title": "给你面子说一句",
          "body": "别以为练点肉了不起，{label}也就那样，但你这人还挺有意思的，联系方式给不给，利索点。"
        }
      ],
      "交际花": [
        {
          "title": "替人打听个壮汉",
          "body": "我姐妹在{place}看到个练得很好的男生，说{label}特带劲，托我来问联系方式，认识的说一声呗。"
        },
        {
          "title": "帮朋友传个信",
          "body": "有人想找{time}在{place}出现的那个{label}的男生，好像是练体育的，知情的联系我，谢了。"
        }
      ]
    },
    "big butt": {
      "闷骚": [
        {
          "title": "有件事惦记挺久",
          "body": "在{place}看见你，{label}这事我记到现在，一直没敢提，就想认识你，能不能留个联系方式。"
        },
        {
          "title": "想跟你说件事",
          "body": "其实{time}那会儿我在你后面，{label}我看得有点走神，纠结半天还是想认识你，可以吗。"
        }
      ],
      "张扬": [
        {
          "title": "别装了看见你",
          "body": "就直说，你在{place}那身段我盯着看了半天，{label}挺招人喜欢，别躲，联系方式交出来认识下。"
        },
        {
          "title": "找的就是这身段",
          "body": "你{label}有什么好躲的，我就喜欢这种，别婆婆妈妈的，给个联系方式，出来聊两句敢不敢。"
        }
      ],
      "花痴": [
        {
          "title": "想认识你这型",
          "body": "在{place}看见你就开心，{label}特别好看，我就喜欢这种，求个联系方式，真的想认识你。"
        },
        {
          "title": "蹲你的联系方式",
          "body": "那天{time}你跑步的样子我看了一路，{label}特别抓眼，我想认识你，联系方式留下好不好。"
        }
      ],
      "毒舌": [
        {
          "title": "别显摆了说正事",
          "body": "你在{place}晃来晃去那几下我看见了，{label}也就还行吧，不过你这人不讨厌，联系方式给一下。"
        },
        {
          "title": "跟你说句实话",
          "body": "别误会，我可不是夸你，{label}也就一般，但你走路带风的劲儿我记住了，给个方式认识下。"
        }
      ],
      "交际花": [
        {
          "title": "帮人问个男生",
          "body": "我朋友在{place}看到个男生，说{label}挺有型的，托我来打听联系方式，认识的麻烦吱个声。"
        },
        {
          "title": "群里有人打听你",
          "body": "听说{time}在{place}有个{label}的男生被人惦记上了，想认识他，知情的说一声，我回去转告。"
        }
      ]
    },
    "tight butt": {
      "闷骚": [
        {
          "title": "图书馆撞见的",
          "body": "在图书馆挑书撞见个{label}的男生，我没好意思上前。现在越想越后悔，谁认识他帮我递个联系方式？"
        },
        {
          "title": "昨晚食堂那个背影",
          "body": "中午从食堂出来，前面走个{label}的男生，我多看了几眼。没好意思搭话，现在想找回来，有他联系方式麻烦告诉我。"
        }
      ],
      "张扬": [
        {
          "title": "紧臀的别藏了",
          "body": "在操场看到个{label}的男生，挺打眼的。我不喜欢拐弯抹角，谁认识他就把联系方式给我，谢谢。"
        },
        {
          "title": "操场上那个男生",
          "body": "前天下午操场跑步，前头走个{label}的男生，我直接看愣了。有认识的没有？有就大方点，把联系方式发我。"
        }
      ],
      "花痴": [
        {
          "title": "被一个背影迷住",
          "body": "在篮球场边看到个{label}的男生，我眼睛都挪不开了。他是不是常去那边？求个联系方式，真心想认识他。"
        },
        {
          "title": "那个身材我记很久",
          "body": "傍晚从教学楼出来，迎面走来个{label}的男生，看得我心跳都加快了。有认识他的同学吗？帮我问问他有没有对象，没有的话给个联系方式。"
        }
      ],
      "毒舌": [
        {
          "title": "紧臀那位别得意",
          "body": "图书馆自习，坐对面那{label}的男生，我抬头才看见。人还行，就是坐姿差点。谁认识他把联系方式给我，我当面聊。"
        },
        {
          "title": "找人先别误会",
          "body": "食堂排队，前头那{label}的男生，我多看两眼是他插队，没别的。不过确实顺眼，认识他的麻烦给我个联系方式。"
        }
      ],
      "交际花": [
        {
          "title": "姐妹让我打听你",
          "body": "听姐妹们说，图书馆门口见过个{label}的男生，其中一个想认识他。当时没要号码，现在后悔，有线索的同学麻烦回我。"
        },
        {
          "title": "替姐妹传个话",
          "body": "群里聊起来，说操场边有个{label}的男生，那天不少人都看见了。帮一个姐妹问，谁有他联系方式，或者知道哪个系的。"
        }
      ]
    },
    "tall": {
      "闷骚": [
        {
          "title": "教学楼里见到的",
          "body": "上课铃响前在教学楼楼梯口，撞见个{label}的男生，他比我高一大截。当时没敢搭话，现在想找，谁认识他给我个联系方式吧。"
        },
        {
          "title": "在食堂见到的",
          "body": "中午打饭排队，前头站个{label}的男生，抬头才到他肩膀。没好意思开口，现在想找回来，认识他的麻烦回个话。"
        }
      ],
      "张扬": [
        {
          "title": "别墨迹我要找人",
          "body": "篮球场边见到个{label}的男生，个头很显眼。我不藏着掖着，谁认识他就把联系方式给我，谢了。"
        },
        {
          "title": "那个人个子很高",
          "body": "昨天操场集合，队伍里站个{label}的男生，比别人高一头。有没有认识的？有就干脆点，把联系方式发我。"
        }
      ],
      "花痴": [
        {
          "title": "想认识个高个",
          "body": "在图书馆看到个{label}的男生，长得高就是好看。他是不是常来这边？求个联系方式，我想认识他。"
        },
        {
          "title": "一眼就记住了",
          "body": "上周末在食堂，他拿高处的餐盘时，我才注意到这个{label}的男生。有认识他的同学吗？帮我递个联系方式，谢谢。"
        }
      ],
      "毒舌": [
        {
          "title": "高个子了不起吗",
          "body": "自习室坐我前面那{label}的男生，高是挺高，挡我看黑板。不过人长得还行，认识他的把联系方式给我，我找他理论。"
        },
        {
          "title": "找个人别多想",
          "body": "开会时前头那{label}的男生，坐得笔直，挺显眼。我多看两眼是想说他挡我了，不是别的。认识他的麻烦给我联系方式。"
        }
      ],
      "交际花": [
        {
          "title": "帮朋友带句话",
          "body": "听姐妹们说，前阵子在图书馆见到个{label}的男生，很高，其中一个想认识。当时没要联系方式，现在后悔，有线索麻烦回我。"
        },
        {
          "title": "找人信息有限",
          "body": "群里传，篮球场边有个{label}的男生，好几个人都说有印象。帮一个姐妹问，谁有他联系方式，或者知道他哪个系的。"
        }
      ]
    },
    "short": {
      "闷骚": [
        {
          "title": "图书馆的矮个子",
          "body": "在图书馆挑书，撞见个{label}的男生，他个子不高但挺精神。当时没敢上前，现在想找，谁认识他帮我递个联系方式？"
        },
        {
          "title": "食堂门口那个矮个子",
          "body": "中午从食堂出来，前面走个{label}的男生，步子挺快。我没好意思搭话，现在想找回来，有他联系方式麻烦告诉我。"
        }
      ],
      "张扬": [
        {
          "title": "矮个子我点名找",
          "body": "在操场看到个{label}的男生，个子不高但挺打眼。我不喜欢拐弯抹角，谁认识他就把联系方式给我，谢谢。"
        },
        {
          "title": "操场那个矮个子",
          "body": "前天下午操场跑步，前头走个{label}的男生，我盯着看了半天。有认识的没有？有就大方点，把联系方式发我。"
        }
      ],
      "花痴": [
        {
          "title": "矮个子最可爱",
          "body": "在篮球场边看到个{label}的男生，个子不高但笑起来挺好看。他是不是常去那边？求个联系方式，真心想认识。"
        },
        {
          "title": "小小的最戳我",
          "body": "傍晚从教学楼出来，迎面走来个{label}的男生，看着挺顺眼的。有认识他的同学吗？帮我问问他有没有对象，没有的话给个联系方式。"
        }
      ],
      "毒舌": [
        {
          "title": "矮个子过来聊聊",
          "body": "图书馆自习，坐对面那{label}的男生，个子不高但挺能坐。人还行，就是坐不住。谁认识他把联系方式给我，我当面说。"
        },
        {
          "title": "矮个子别多心",
          "body": "操场边那{label}的男生，个子不高，球打得还行。我多看两眼是他踩了我鞋，不是别的。认识他的把联系方式给我，我讨个说法。"
        }
      ],
      "交际花": [
        {
          "title": "给朋友带个话",
          "body": "听姐妹们聊，前阵子在食堂见过个{label}的男生，个子不高但挺会说话。当时没要联系方式，现在后悔，有线索麻烦回我。"
        },
        {
          "title": "找人线索不多",
          "body": "聊天时听人说，教学楼门口有个{label}的男生，个子不高但挺显眼。帮一个姐妹问，谁有他联系方式，或者知道他哪个班的。"
        }
      ]
    },
    "college-age people": {
      "闷骚": [
        {
          "title": "同届的你记得吗",
          "body": "在图书馆挑书，撞见个{label}的男生，看着像大学生。当时没敢上前，现在想找，谁认识他帮我递个联系方式？"
        },
        {
          "title": "同届的同学你在吗",
          "body": "中午从食堂出来，前面走个{label}的男生，背着个书包。我没好意思搭话，现在想找回来，有他联系方式麻烦告诉我。"
        }
      ],
      "张扬": [
        {
          "title": "同届的站出来",
          "body": "在操场看到个{label}的男生，一看就是学生。我不喜欢拐弯抹角，谁认识他就把联系方式给我，谢谢。"
        },
        {
          "title": "同届的报个到",
          "body": "前天下午操场跑步，前头走个{label}的男生，估计哪个系的。有认识的没有？有就大方点，把联系方式发我。"
        }
      ],
      "花痴": [
        {
          "title": "同届帅哥看过来",
          "body": "在篮球场边看到个{label}的男生，大学生样，笑起来挺阳光。他是不是常去那边？求个联系方式，真心想认识。"
        },
        {
          "title": "同龄人求认识",
          "body": "傍晚从教学楼出来，迎面走来个{label}的男生，背着书包赶路。有认识他的同学吗？帮我问问他有没有对象，没有的话给个联系方式。"
        }
      ],
      "毒舌": [
        {
          "title": "同龄人我看看",
          "body": "自习室坐我前面那{label}的男生，像学生，就是占座还睡觉。人长得还行，认识他的把联系方式给我，我问问。"
        },
        {
          "title": "同届那位出来",
          "body": "食堂排队，前头那{label}的男生，像大学生，点餐磨磨蹭蹭。我多看两眼不是因为他好看。认识他的麻烦给我个联系方式。"
        }
      ],
      "交际花": [
        {
          "title": "同届的我认识几个",
          "body": "听姐妹们说，图书馆门口见过个{label}的男生，像大学生，其中一个想认识。当时没要号码，现在后悔，有线索麻烦回我。"
        },
        {
          "title": "同届熟人不少",
          "body": "群里传，操场边有个{label}的男生，看着年纪不大。帮一个姐妹问，谁有他联系方式，或者知道他哪个系的。"
        }
      ]
    },
    "older people": {
      "闷骚": [
        {
          "title": "图书馆那位学长",
          "body": "在图书馆挑书，撞见个{label}的男生，看着比学生成熟。当时没敢上前，现在想找，谁认识他帮我递个联系方式？"
        },
        {
          "title": "想认识位学长",
          "body": "中午从食堂出来，前面走个{label}的男生，像老师又不太像。我没好意思搭话，现在想找回来，有他联系方式麻烦告诉我。"
        }
      ],
      "张扬": [
        {
          "title": "学长学姐别躲",
          "body": "在操场看到个{label}的男生，看着岁数大点。我不喜欢拐弯抹角，谁认识他就把联系方式给我，谢谢。"
        },
        {
          "title": "操场那位学长",
          "body": "前天下午操场跑步，前头走个{label}的男生，不像学生。有认识的没有？有就大方点，把联系方式发我。"
        }
      ],
      "花痴": [
        {
          "title": "学长我恋爱了",
          "body": "在篮球场边看到个{label}的男生，成熟点也挺帅。他是不是常去那边？求个联系方式，真心想认识。"
        },
        {
          "title": "成熟一点的好",
          "body": "傍晚从教学楼出来，迎面走来个{label}的男生，走路挺有气场。有认识他的同学吗？帮我递个联系方式，谢谢。"
        }
      ],
      "毒舌": [
        {
          "title": "年长那位等下",
          "body": "自习室坐我前面那{label}的男生，像老师来蹭座。人还行，就是看个手机声太大。认识他的把联系方式给我，我提醒下。"
        },
        {
          "title": "年长的别装傻",
          "body": "食堂排队，前头那{label}的男生，不像学生，刷卡有点慢。我多看两眼不是因为他好看。认识他的麻烦给我个联系方式。"
        }
      ],
      "交际花": [
        {
          "title": "学长我这有料",
          "body": "听姐妹们说，图书馆门口见过个{label}的男生，岁数大点，其中一个想认识。当时没要号码，现在后悔，有线索麻烦回我。"
        },
        {
          "title": "年长的那位别走",
          "body": "群里传，操场边有个{label}的男生，看着不像学生。帮一个姐妹问，谁有他联系方式，或者知道他哪个单位的。"
        }
      ]
    },
    "submissive vibe": {
      "闷骚": [
        {
          "title": "那个男生有点顺从",
          "body": "图书馆见过几回，别人让他让座他就让，也不吭声。说不上来，就他身上那种{label}挺少见的。没别的意思，想认识一下。"
        },
        {
          "title": "想认识话少的人",
          "body": "社团活动碰见他，大家说啥他都点头，全顺着别人。我其实挺喜欢那种{label}，就是开不了口。他要是看到，回我一下？"
        }
      ],
      "张扬": [
        {
          "title": "你就是那种人吧",
          "body": "别躲了，说的就是你。{place}排队让你先让让，你真就退到队尾去了。你身上那{label}我一眼就看出来。有意思，来认识认识。"
        },
        {
          "title": "软脾气的那位",
          "body": "食堂打饭你被人插队也没吱声，我在后头全看见了。你这种{label}放别人身上叫没脾气，放你身上我倒想多问两句。敢不敢私我。"
        }
      ],
      "花痴": [
        {
          "title": "好想认识温顺男",
          "body": "{time}见他帮人搬东西，二话不说就上手，忙完还站一边等安排。我大概就是喜欢这种{label}。有他联系方式的好心人，求分享。"
        },
        {
          "title": "想找那个老好人",
          "body": "{place}里他帮一个不认识的女生提东西，人家道谢他还挺不好意思。就是那种{label}，我记了好久。想认识，求个私信。"
        }
      ],
      "毒舌": [
        {
          "title": "那人也太没脾气",
          "body": "也不是非要找，就是{place}见着你一直被人使唤，看得我都有点烦。你身上那{label}，说好听是随和，说难听是没主见。不过，我挺想认识。"
        },
        {
          "title": "被使唤还不吭声",
          "body": "见你被人借这借那的，一句不推。你这种{label}，真不是装出来的吗？要是装的就别来，不是装的我倒想认识认识。"
        }
      ],
      "交际花": [
        {
          "title": "听说有个很顺的男生",
          "body": "有姐妹跟我说，{place}有个男生特别好说话，别人一开口他就点头。说是身上有股{label}，大家都传。谁认识，帮牵个线？"
        },
        {
          "title": "都在传的那个",
          "body": "听人讲起过，说他不跟人争，怎么安排都行，就那种{label}。我转述得不一定准，但人是真有吧。认识的朋友私我一下。"
        }
      ]
    },
    "dominant vibe": {
      "闷骚": [
        {
          "title": "有点凶的那个男生",
          "body": "开会的时候他拍板，大家都不说话，气氛全被他压住。我嘴上没提，其实记他身上那股{label}记了好几天。想私下认识。"
        },
        {
          "title": "想认识管事的",
          "body": "小组作业他直接分配，谁干啥他说了算，没人反对。我当时没敢多看，就记得那种{label}。他要是看见了，回我一下。"
        }
      ],
      "张扬": [
        {
          "title": "那个指挥人的",
          "body": "就你，别装没看见。{place}你手一挥就安排了一群人，气场挺足。你那种{label}，我挺好奇是天生还是装的。出来聊聊？"
        },
        {
          "title": "气场挺大啊你",
          "body": "打球的时候你吼那两句，边上人全听你的。行，算你有两下子。可你身上那{label}，真不收敛点？我倒不讨厌，私我。"
        }
      ],
      "花痴": [
        {
          "title": "好喜欢那个带头的",
          "body": "{time}他几句话就把场面稳住，一群人围着他等安排，真的好帅。我可能就吃这种{label}。求认识他的方式，谁有就分享下。"
        },
        {
          "title": "想找那个话事人",
          "body": "{place}里他几句话就把乱糟糟的场面稳住了，我全程只敢看，就记得他那种{label}。想认识，求个私信。"
        }
      ],
      "毒舌": [
        {
          "title": "管东管西的那位",
          "body": "也不是非你不可，就是{place}见你啥都要插一手，别人干点啥都得听你的。你身上那{label}，是自信还是控制欲，我挺想当面问。"
        },
        {
          "title": "就你能做主？",
          "body": "见你动不动就替人拿主意，别人还没开口你就定了。你这种{label}，放我这儿不一定好使。不过，留个方式，我倒想见识见识。"
        }
      ],
      "交际花": [
        {
          "title": "都在传那个主事的",
          "body": "姐妹们说{place}有个男生特别能镇场，他一开口大家就安静了。说是那{label}很明显，我也就听个转述。谁认识他，帮忙递个话。"
        },
        {
          "title": "听说他挺强势",
          "body": "我听人讲，他带队的时候说一不二，别人插不上话。就那种{label}，传得挺玄。到底真人啥样，认识的朋友私我一句。"
        }
      ]
    },
    "kindness": {
      "闷骚": [
        {
          "title": "那个心善的男生",
          "body": "下雨天见他给流浪猫搭了块纸板，蹲了半天。我隔着路没过去，就记着他那种{label}。有点想认识，一直没好意思开口。"
        },
        {
          "title": "想认识个好人",
          "body": "他捡到东西在{place}原地等了好久，人来齐了才走。我挺吃他那种{label}，就是不知道咋开口。他要是看到，回我一下？"
        }
      ],
      "张扬": [
        {
          "title": "心善的那位站住",
          "body": "别急着走，说的就是你。{place}你把自己伞塞给淋雨的，自己淋着跑了。你身上那{label}藏不住。来，认识一下，我认真的。"
        },
        {
          "title": "就是你，别装",
          "body": "见你给老人让座还给提东西，一路陪着。你这种{label}，现在真不多见，别跟我说顺手。我就想认识，私我。"
        }
      ],
      "花痴": [
        {
          "title": "好喜欢那个温柔的",
          "body": "{time}他帮人指路，还多走一段送过去，笑起来好温柔。我大概就是被这种{label}戳中了。有没有认识他的，求个联系方式。"
        },
        {
          "title": "想找那个暖心男",
          "body": "{place}里他看见有人东西掉了，追出去好远还给人家。就那一瞬间的{label}，我记到现在。想认识，求个私信。"
        }
      ],
      "毒舌": [
        {
          "title": "老好人当累不累",
          "body": "也不是要找你，就是见你谁都帮，忙得团团转还笑。你身上那{label}，是真善还是不会拒绝，我挺想当面问问。留个方式？"
        },
        {
          "title": "瞎热心的那位",
          "body": "见你帮这个帮那个，一句抱怨没有。你这种{label}，放这年头容易被当工具人，我可没兴趣。不过留个信，我倒想看看。"
        }
      ],
      "交际花": [
        {
          "title": "听说有个特好的男生",
          "body": "姐妹们传{place}有个男生心特别软，谁开口他都帮。说是那种{label}，大家都信。我也听个转述，认识他的朋友帮递个话。"
        },
        {
          "title": "都在夸的那个",
          "body": "听人讲，他经常默默做好事，还不声张，就那种{label}。我转述不一定全对，但人应该真有。谁认识，私我一下。"
        }
      ]
    },
    "delinquency": {
      "闷骚": [
        {
          "title": "有点坏的那个男生",
          "body": "{time}见他从后门溜进教室，坐最后一排，外套往头上一蒙就睡。我其实留意他那种{label}挺久了，没敢上去搭话。"
        },
        {
          "title": "想认识翘课的",
          "body": "他经常缺席，偶尔来也是在{place}角落猫着，不跟人说话。我说不清，就他身上那{label}有点勾人。他要是看到，回我一下。"
        }
      ],
      "张扬": [
        {
          "title": "那个爱逃课的啊",
          "body": "就说你呢，天天翻墙进出，以为没人看见？我正好撞见好几回。你身上那{label}挺带劲，装什么乖。出来聊聊，我不告状。"
        },
        {
          "title": "翻墙那个别装",
          "body": "{place}那堵墙你翻得挺利索，我在后头看笑了。你这种{label}，搁电影里是反派，搁这儿我倒想认识。敢不敢私我。"
        }
      ],
      "花痴": [
        {
          "title": "好喜欢那个坏坏的",
          "body": "他靠墙站着，领子乱糟糟的，抽烟的样子又懒又凶。我明知道不该，还是被这种{label}迷住了。求认识他的方式。"
        },
        {
          "title": "想找那个不守规矩的",
          "body": "{place}里他大晚上还不回宿舍，一个人晃荡，我远远看了好久。就是那种{label}，我到现在还惦记。想认识，求个私信。"
        }
      ],
      "毒舌": [
        {
          "title": "不良少年当上瘾？",
          "body": "也不是要管你，就是见你天天那副懒散样，课不上、觉不睡。你身上那{label}，是装酷还是真没救了？留个方式，我倒想弄明白。"
        },
        {
          "title": "那副样装给谁看",
          "body": "见你走路都带风，谁也不放在眼里。你这种{label}，放别人身上我早走了，放你身上我倒想多问两句。私我，别装高冷。"
        }
      ],
      "交际花": [
        {
          "title": "听说有个很野的男生",
          "body": "姐妹们说{place}有个男生总不来上课，常半夜出没，身上有股{label}。我也就听个转述，不知道真假。谁认识，帮递个话。"
        },
        {
          "title": "都在传的坏学生",
          "body": "听人讲，他翻墙、翘课、不守规矩，一样不落，就那种{label}。传得挺神，我倒想见见真人。认识的朋友私我一句。"
        }
      ]
    },
    "natural musk": {
      "闷骚": [
        {
          "title": "那个味道很好闻的",
          "body": "打球的他经过我旁边，带着一股说不清的味儿，不浓，就是很干净。我大概是被他那种{label}勾住了，一直没敢搭话。"
        },
        {
          "title": "想认识有味道的人",
          "body": "{time}排队，他站我前面，风一吹过来我脸都热了。就他身上那种{label}，我说不上来。他要是看到，回我一下？"
        }
      ],
      "张扬": [
        {
          "title": "你身上有股味",
          "body": "就说你呢，刚运动完从{place}出来，那股味儿直接飘过来。别多想，不臭。你身上那{label}挺特别，我倒想多闻会儿。私我。"
        },
        {
          "title": "闻着挺干净啊你",
          "body": "擦肩而过的时候，你身上有股干净的味儿，说不上香，就是让人想靠近。你这种{label}，天生的吧？别装没闻见，私我。"
        }
      ],
      "花痴": [
        {
          "title": "好喜欢他的味道",
          "body": "他好闻，不是香水那种，是晒过的衣服混着一点汗，很干净。我大概就是迷这种{label}。有没有认识他的，求分享。"
        },
        {
          "title": "想找那个闻着舒服的",
          "body": "{place}里他递东西给我，凑近那一下，我整个人都愣住。就是那种{label}，好干净。想认识，求个私信。"
        }
      ],
      "毒舌": [
        {
          "title": "味儿还挺干净",
          "body": "也不是专门闻你，就是{place}你坐我旁边，身上那股味儿挺清。你这种{label}，是天生还是洗得勤？留个方式，我倒想弄明白。"
        },
        {
          "title": "你身上什么味",
          "body": "见你也不喷香水，偏偏有股让人记住的味儿。你这种{label}，别是啥便宜货凑出来的。不是的话，私我聊聊。"
        }
      ],
      "交际花": [
        {
          "title": "听说他味道很好闻",
          "body": "姐妹们传{place}有个男生，身上有股天然的{label}，都说好闻。我也就听个转述，不知道是不是夸大了。谁认识，帮递个话。"
        },
        {
          "title": "都在说那个香香的",
          "body": "听人讲，他不用香水，就自带一股干净的味儿，就那种{label}。传得挺玄，我倒想当面见识见识。认识的朋友私我一下。"
        }
      ]
    }
  },
  "male": {
    "big tits": {
      "闷骚": [
        {
          "title": "想找那个女生，别笑话我",
          "body": "昨天在{place}看到个女生，{label}藏进宽松外套里也能看出来，当时没好意思搭话。想认识她，方便的话能转告一下吗？"
        },
        {
          "title": "只想再见到她一次",
          "body": "上礼拜在{place}碰见个女生，{label}确实明显，我盯着看了两眼又赶紧低头。要是她还没对象，想认识一下，求个联系方式。"
        }
      ],
      "直球": [
        {
          "title": "想找{label}那个女生",
          "body": "{time}在{place}碰见的她，{label}很显眼，当时她在看书。我是认真的，想认识她，能给个联系方式吗？"
        },
        {
          "title": "想认识她，不绕弯",
          "body": "今天{time}在{place}，她{label}太出挑，我一眼就记住了。想认识她，认真那种，方便给个联系方式？"
        }
      ],
      "舔狗": [
        {
          "title": "想认识她，别嫌我",
          "body": "在{place}看到她，{label}很好看，我没敢往前凑，怕她觉得冒犯。想认识她，有认识她的能帮忙说一声吗？"
        },
        {
          "title": "不敢说喜欢，想认识她",
          "body": "{time}在{place}偷看她，{label}很可爱，被她发现后我赶紧挪开视线。我嘴笨，就想认识她，求个联系方式，回我一下。"
        }
      ],
      "毒舌": [
        {
          "title": "说个事，别想多",
          "body": "在{place}她{label}确实扎眼，我承认多看了几眼，但我不是那种盯着看的人。就想认识她，联系方式给不给一句话。"
        },
        {
          "title": "找她，不是搭讪",
          "body": "{time}在{place}，她{label}抢了所有人的视线，我本来想挑她两句。算了，交个朋友，麻烦把联系方式转告我。"
        }
      ],
      "海王": [
        {
          "title": "她这种，我见得多",
          "body": "见过不少身材好的，但她{label}在{place}那个样子，我记到现在。想认识她，有认识她的能帮忙牵个线吗？"
        },
        {
          "title": "印象挺深，想认识她",
          "body": "{time}在{place}路过，她{label}比我之前遇到的都抢眼，这种不多见。想认识她，有空出来聊聊？联系方式方便给一个。"
        }
      ]
    },
    "small tits": {
      "闷骚": [
        {
          "title": "瘦瘦的那个女生",
          "body": "在{place}看到她穿着宽松衣服，{label}不太明显，但她低头笑的样子我记到现在。想认识她，能帮忙转达一下吗？"
        },
        {
          "title": "挺想再见到她的",
          "body": "上回在{place}碰见她，{label}小小的，整个人很清瘦，我没好意思一直看。想认识她，方便留个联系方式吗？"
        }
      ],
      "直球": [
        {
          "title": "想认识她，清瘦那个",
          "body": "{time}在{place}，她{label}虽然不显，但整个人的气质我挺喜欢。直说了，想认识她，方便给个联系方式？"
        },
        {
          "title": "找她，就想认识",
          "body": "今天在{place}看到她，{label}怎么样我不在乎，就是想认识她这个人。方便把联系方式给我一个？"
        }
      ],
      "舔狗": [
        {
          "title": "想认识她，行吗",
          "body": "在{place}看到她，{label}我觉得很自然很好看，没敢上前搭话。想认识她，她要是不嫌弃，能留个联系方式吗？"
        },
        {
          "title": "别嫌我烦就行",
          "body": "{time}在{place}看见她，{label}小小的挺可爱，我没勇气搭话。就想认识她，求个联系方式，成不成回我一声。"
        }
      ],
      "毒舌": [
        {
          "title": "说不上来，想找她",
          "body": "在{place}她{label}没多大，不过整体看着挺舒服，我不爱夸人。就想认识她，联系方式给不给？"
        },
        {
          "title": "她挺特别，想认识",
          "body": "{time}在{place}，她{label}小得我差点没注意到，反倒是她走路的样子让人记住。想认识她，联系方式给个痛快的。"
        }
      ],
      "海王": [
        {
          "title": "她这种类型，少见",
          "body": "见过不少身材好的，但她{label}配那种气质，反而更抓人，在{place}我记到现在。想认识她，有认识她的吗？"
        },
        {
          "title": "印象不错，聊两句",
          "body": "{time}在{place}看见她，{label}虽小，但整体比例很顺，比我之前追过的都有味道。想认识她，有空认识一下？"
        }
      ]
    },
    "plumpness": {
      "闷骚": [
        {
          "title": "有点肉感的那个女生",
          "body": "在{place}看到她，{label}很讨人喜欢，我盯着看了会儿又不敢搭话。想认识她，方便的话帮忙转告一下。"
        },
        {
          "title": "挺想再看见她的",
          "body": "上周末在{place}碰见她，{label}把衣服都撑起来了，我多看了两眼。想认识她，能给个联系方式吗？"
        }
      ],
      "直球": [
        {
          "title": "想认识她，别躲",
          "body": "{time}在{place}，她{label}很对我的胃口。我想认识她，认真那种，方便给个联系方式吗？"
        },
        {
          "title": "对她有意思，想认识",
          "body": "今天在{place}看到她，{label}一眼就记住了。不兜圈子，我想认识她，联系方式发一下？"
        }
      ],
      "舔狗": [
        {
          "title": "想认识她，行不行",
          "body": "在{place}看见她，{label}很可爱，我没好意思凑近。想认识她，她要是不嫌我，能给我个联系方式吗？"
        },
        {
          "title": "别笑我，想认识她",
          "body": "{time}在{place}偷看她，{label}真的很好看，我一看见她就不敢说话。想认识她，求个联系方式，拜托了。"
        }
      ],
      "毒舌": [
        {
          "title": "说她两句，别介意",
          "body": "在{place}她{label}挺明显的，衣服都盖不住，我也不是没见过。就想认识她，联系方式给不给？"
        },
        {
          "title": "她，我想认识",
          "body": "{time}在{place}，她{label}圆润得刚好，比那些瘦成杆的强多了。别误会，就是想认识她，给个方式。"
        }
      ],
      "海王": [
        {
          "title": "她这身段，少见",
          "body": "见过不少苗条的，但她{label}在{place}那股味道，我一眼就记住了。想认识她，有认识她的能帮忙牵线吗？"
        },
        {
          "title": "印象挺深，认识下",
          "body": "{time}在{place}碰见她，{label}比我现在认识的那些都耐看，难得。想认识她，联系方式方便给一个。"
        }
      ]
    },
    "muscles": {
      "闷骚": [
        {
          "title": "练得很好的女生",
          "body": "在{place}看到她，{label}很到位，我没好意思靠太近。想认识她，有认识她的能帮忙传个话吗？"
        },
        {
          "title": "健身房那个女生",
          "body": "上回在{place}看见她，{label}很漂亮，我假装路过看了好几眼。想认识她，方便留个联系方式吗？"
        }
      ],
      "直球": [
        {
          "title": "想认识她，练得不错",
          "body": "{time}在{place}，她{label}练得很漂亮，当时她在练动作。我直说，想认识她，方便给个联系方式吗？"
        },
        {
          "title": "找她，想认识",
          "body": "今天在{place}看到她，{label}一眼就让人觉得有劲儿。不绕弯，我想认识她，联系方式给一个。"
        }
      ],
      "舔狗": [
        {
          "title": "想认识她，别拒绝",
          "body": "在{place}看到她，{label}让我光顾着看，都忘了自己在哪。想认识她，方便留个方式吗？"
        },
        {
          "title": "不敢搭话，想认识她",
          "body": "{time}在{place}看见她，{label}让我紧张得说不上话。想认识她，她要是不嫌我，能给我个联系方式吗？"
        }
      ],
      "毒舌": [
        {
          "title": "她练得还行，想认识",
          "body": "在{place}她{label}算是拿得出手，看得出她没少下功夫。就想认识她，联系方式给不给？"
        },
        {
          "title": "她，想认识一下",
          "body": "{time}在{place}，她{label}比男生还结实，我没别的意思。想认识她，给个联系方式，痛快点。"
        }
      ],
      "海王": [
        {
          "title": "她这身板，难得",
          "body": "见过不少健身的，但她{label}在{place}那种状态，比那些摆拍的强太多。想认识她，有认识她的吗？"
        },
        {
          "title": "想认识她，认真说",
          "body": "{time}在{place}路过，她{label}一看就是真练出来的，跟我以前见过的都不一样。想认识她，有空认识一下？"
        }
      ]
    },
    "big butt": {
      "闷骚": [
        {
          "title": "身材很好的那个女生",
          "body": "在{place}看见她，{label}特别明显，我盯着看了会儿又赶紧挪开。想认识她，有认识她的能帮忙说一声吗？"
        },
        {
          "title": "忘不了那个背影",
          "body": "上礼拜在{place}碰见她，{label}很打眼，我跟了她半路都没敢开口。想认识她，方便留个方式吗？"
        }
      ],
      "直球": [
        {
          "title": "想认识她，直说",
          "body": "{time}在{place}，她{label}让人过目不忘。不绕弯子，我想认识她，方便给个联系方式吗？"
        },
        {
          "title": "对她有好感，认识下",
          "body": "今天在{place}看到她，{label}一眼就记住了。我想认识她，认真那种，联系方式发我。"
        }
      ],
      "舔狗": [
        {
          "title": "想认识她，别嫌弃",
          "body": "在{place}看到她，{label}真的很好看，我没敢凑近。想认识她，她要是不嫌我，能留个联系方式吗？"
        },
        {
          "title": "不敢开口，想认识她",
          "body": "{time}在{place}偷看她，{label}让我挪不开眼。我嘴笨，就想认识她，求个联系方式，回我一下。"
        }
      ],
      "毒舌": [
        {
          "title": "说个事，别多心",
          "body": "在{place}她{label}够抢眼，我承认多看了几眼。不是搭讪，就想认识她，联系方式给不给？"
        },
        {
          "title": "她，交个朋友",
          "body": "{time}在{place}，她{label}太明显，我想装没看见都难。别想歪，想认识她，联系方式发我。"
        }
      ],
      "海王": [
        {
          "title": "她这身材，不多见",
          "body": "各种身材我都见过，但她{label}在{place}那种，确实让我多看了几眼。想认识她，有认识她的能帮忙吗？"
        },
        {
          "title": "印象深，想认识她",
          "body": "{time}在{place}路过，她{label}比我现在身边这些都要出挑，难得一见。想认识她，联系方式方便给一个。"
        }
      ]
    },
    "tight butt": {
      "闷骚": [
        {
          "title": "图书馆后排那个女生",
          "body": "在图书馆看到你，坐我斜前方，我盯了半节课的笔记其实没翻页。{label}，能认识一下吗？"
        },
        {
          "title": "实验楼门口遇见的你",
          "body": "今天下午实验楼门口，你从我旁边过去，我憋了半天没敢开口。{label}，如果看到这条，能回我一下吗？"
        }
      ],
      "直球": [
        {
          "title": "想认识昨天楼梯间那个女生",
          "body": "昨天在楼梯间，你走我前面，我直接看愣了。{label}，我想认识你，能加个好友吗？"
        },
        {
          "title": "食堂打饭排队的女生",
          "body": "中午食堂排队，你在我前面，我一直想拍你肩膀又怕太冒昧。{label}，别绕弯子，我挺想认识你的，留个联系方式。"
        }
      ],
      "舔狗": [
        {
          "title": "那个女生我可能不配",
          "body": "我这种普通男生可能入不了你的眼，但还是想说，{label}，那天在操场你回头那一下，我记到现在。能给我个认识你的机会吗？"
        },
        {
          "title": "给个联系方式好不好",
          "body": "我没什么能拿得出手的，就鼓起勇气发这条。{label}，哪怕只回我一个字也行，别让我一个人瞎想。"
        }
      ],
      "毒舌": [
        {
          "title": "走路很有节奏那位",
          "body": "说真的，你走路的节奏挺特别的，我隔着老远就能认出来。{label}，没别的意思，就是想认识一下，别把我想歪。"
        },
        {
          "title": "体育课那个女生",
          "body": "你跑起步来挺好看，就是老回头看手机，差点撞人。{label}，我帮你数着呢，认识一下，顺便告诉你别在马路上看手机。"
        }
      ],
      "海王": [
        {
          "title": "这个型我见的不多",
          "body": "见过的女生不少，但像你这种气质的确实少见。{label}，我不爱绕圈子，认识一下，聊得来就多聊两句。"
        },
        {
          "title": "球场边那一眼",
          "body": "球场边上那么多人，就你站姿最出挑，我一眼扫过去就停住了。{label}，认识一下呗，别的不说，交个朋友不亏。"
        }
      ]
    },
    "tall": {
      "闷骚": [
        {
          "title": "阶梯教室后排那个高个子",
          "body": "每次上课都坐你后面，其实是想偷看你几眼。{label}，你个子高，回头都看不到我在哪，能不能回个头认识一下。"
        },
        {
          "title": "篮球馆擦肩而过",
          "body": "昨天篮球馆门口，你从我身边走过去，我仰了下头才看清。{label}，想了挺久还是发这条，认识一下行吗？"
        }
      ],
      "直球": [
        {
          "title": "高个子女生我想认识你",
          "body": "在操场练球的时候看到你路过，个子高到我想不注意都难。{label}，我直说了，想认识你，加个联系方式。"
        },
        {
          "title": "食堂二楼那个女生",
          "body": "中午食堂二楼，你站起来收餐盘，比旁边人都高一截。{label}，别看我这来突然，我是真想认识你。"
        }
      ],
      "舔狗": [
        {
          "title": "你太高了我怕够不着",
          "body": "你那么高，站在你旁边我估计都得踮脚，可我还是想认识你。{label}，我不挑，能跟你说上话就满足了。"
        },
        {
          "title": "想认识你但没底气",
          "body": "你在人群里特别显眼，我这种小个子本来不敢开口。{label}，还是厚着脸皮问一句，能不能给我个认识你的机会。"
        }
      ],
      "毒舌": [
        {
          "title": "个高也不能横冲直撞",
          "body": "走廊里你步子大，好几次差点撞到我这种矮的。{label}，不过你走路挺好看，认识一下，下次注意点就行。"
        },
        {
          "title": "图书馆占座那位",
          "body": "你人高腿长，座位下面都能放下半个书包，我看你半天了。{label}，别瞪我，我就是想认识你，顺便说占座不太好。"
        }
      ],
      "海王": [
        {
          "title": "高个子我见多了但",
          "body": "高个子女生我认识不少，但你这个高度再加这个气质，确实压我一头。{label}，认识一下，我不介意你比我高。"
        },
        {
          "title": "这个身高配这个气质",
          "body": "腿长我见得多了，像你这样走两步就出气场的真不多。{label}，别的不说，先认识，以后有机会请你喝杯东西。"
        }
      ]
    },
    "short": {
      "闷骚": [
        {
          "title": "小个子女生好可爱",
          "body": "课间你踮脚去够黑板上的字，没够着，我差点就上去帮你了。{label}，忍住了没说话，现在想认识你，还来得及吗？"
        },
        {
          "title": "食堂窗口那个小个子",
          "body": "食堂排队，你个子小，被后面人挡住都看不到你，我却一眼找到你了。{label}，纠结半天，还是想认识一下。"
        }
      ],
      "直球": [
        {
          "title": "想认识那个小个子女生",
          "body": "上体育课分组，你站我旁边，才到我肩膀，挺有意思。{label}，我直说，想认识你，给个联系方式。"
        },
        {
          "title": "图书馆借书那个女生",
          "body": "昨天图书馆，你够顶层书架的书，我顺手帮你拿下来了。{label}，当时没要你联系方式，现在补一个，行吗？"
        }
      ],
      "舔狗": [
        {
          "title": "小个子你也很好看",
          "body": "你可能觉得个子小是减分项，可我眼里你就是最好看的那个。{label}，我不太会说话，就想认识你，行不行都回我一下。"
        },
        {
          "title": "给我个机会认识你",
          "body": "你个子小，站人群里我得踮脚找，可我愿意。{label}，我知道自己普通，就求个认识的机会，不给也麻烦说一声。"
        }
      ],
      "毒舌": [
        {
          "title": "个子矮也别挡路",
          "body": "下课那会儿你站在教室门口，个子不高但挡得挺严实。{label}，没恶意，其实你挺可爱的，认识一下，下次让让道。"
        },
        {
          "title": "黑板够不着的那位",
          "body": "你擦黑板得搬凳子，我看你爬得挺费劲，差点笑出声。{label}，别介意，我是想认识你，下次够不着喊我，我帮你。"
        }
      ],
      "海王": [
        {
          "title": "小个子这种我见多了",
          "body": "小个子女生我聊过不少，可你这种又灵又讨喜的，真少见。{label}，认识一下，我一般不主动，这次算破例。"
        },
        {
          "title": "这个气质我记下来了",
          "body": "见的人多了，个子高矮都无所谓，关键得对味。{label}，你那天在超市垫脚够饮料那下，我记到现在。认识一下？"
        }
      ]
    },
    "college-age people": {
      "闷骚": [
        {
          "title": "图书馆那个同龄女生",
          "body": "周末图书馆，你坐我对面，翻书的样子我看了好久，没敢抬头。{label}，应该和我差不多大，能认识一下吗？"
        },
        {
          "title": "自习室最后排",
          "body": "自习室我坐你斜后面，看你写笔记，笔停了我跟着心慌。{label}，纠结好多天，还是想认识你，没别的意思。"
        }
      ],
      "直球": [
        {
          "title": "同校的女生想认识你",
          "body": "上周在图书馆看到你，应该也是学生，和我差不多大。{label}，我不爱绕弯，直接问，能不能认识一下。"
        },
        {
          "title": "社团招新那天见到你",
          "body": "社团招新那天，你从我们摊位前路过，我一眼就想认识了。{label}，看年纪也是学生，加个好友聊聊。"
        }
      ],
      "舔狗": [
        {
          "title": "同龄人我可能配不上",
          "body": "你看着跟我差不多大，但我这种普通的，估计你也不会多看一眼。{label}，还是厚着脸皮问，能给个认识的机会吗。"
        },
        {
          "title": "就想要个联系方式",
          "body": "我们年纪差不多，可你比我强太多了，我挺没底的。{label}，不求别的，给个联系方式就行，回不回都随你。"
        }
      ],
      "毒舌": [
        {
          "title": "都是学生别装得那么高冷",
          "body": "看你也就大学生，天天板着脸，跟谁欠你钱似的。{label}，逗你的，其实想认识你，认识一下总可以吧。"
        },
        {
          "title": "走路别总低头玩手机",
          "body": "你上课路上老看手机，差点踩我鞋，我喊你都没听见。{label}，没生气，就是提醒你，顺便想认识一下，赏个脸？"
        }
      ],
      "海王": [
        {
          "title": "大学生我见太多了",
          "body": "大学里女生我认识得不算少，你这种看一眼就记住的，没几个。{label}，认识一下，保证不无聊。"
        },
        {
          "title": "这个年纪对味的不多",
          "body": "身边同龄的女孩子多，能让我想主动搭话的，你是第一个。{label}，先认识，聊得顺再约，不着急。"
        }
      ]
    },
    "older people": {
      "闷骚": [
        {
          "title": "那个比我大的姐姐",
          "body": "经常在图书馆看到你，比我大几岁吧，总坐靠窗那排。{label}，我一直没敢搭话，今天想认识一下，行吗？"
        },
        {
          "title": "咖啡店遇见的姐姐",
          "body": "下午在咖啡店，你坐在角落看文件，我偷瞄了好几眼，没敢过去。{label}，犹豫很久，还是想认识你，可以吗？"
        }
      ],
      "直球": [
        {
          "title": "想认识那个姐姐",
          "body": "你看着比我大几岁，可我就是想认识你，没别的弯弯绕。{label}，我在校门口见过你几次，能加个联系方式吗？"
        },
        {
          "title": "姐姐我想认识你",
          "body": "地铁上看到你，比我大一些，气质很好，我一路都在想怎么开口。{label}，直接点，我想认识你，留个联系方式。"
        }
      ],
      "舔狗": [
        {
          "title": "姐姐我可能高攀了",
          "body": "你比我大，肯定看不上我这种毛头小子，可我还是想试试。{label}，我知道自己不够格，给个联系方式好不好。"
        },
        {
          "title": "姐姐给我个机会吧",
          "body": "您这样的我平时都不敢搭话，这回是真憋不住了。{label}，我不奢望别的，能认识一下，跟我说句话就行。"
        }
      ],
      "毒舌": [
        {
          "title": "姐姐别总皱眉",
          "body": "每次见你都在皱眉，也不知道愁什么，怪让人惦记的。{label}，我没恶意，想认识你，顺便说笑一笑更好看。"
        },
        {
          "title": "年纪大也别端着",
          "body": "你坐我旁边看剧，声音外放有点大，我忍了半集才看你一眼。{label}，别误会，耳机下次戴好，我就是想认识你。"
        }
      ],
      "海王": [
        {
          "title": "年长点的我见多了",
          "body": "比我大的女生我聊过，多数端着，你不一样，一眼就觉得实在。{label}，认识一下，我不在乎年龄，聊得来才重要。"
        },
        {
          "title": "姐姐这种气质太少",
          "body": "看过的姐姐不少，你这个年纪还这么耐看的，不多。{label}，别的不说，先认识，说不定比同龄人聊得来。"
        }
      ]
    },
    "submissive vibe": {
      "闷骚": [
        {
          "title": "想问个很安静的女生",
          "body": "在图书馆碰到她，小声应和别人，整个人{label}。想认识一下，留个联系方式吧。"
        },
        {
          "title": "想找{label}的女生",
          "body": "前天在食堂她排我前面，说话软软的，感觉{label}。有认识她的吗，求个联系方式。"
        }
      ],
      "直球": [
        {
          "title": "想认识{label}的女生",
          "body": "在自习室坐我对面，整个人{label}。想认识你，给个联系方式。"
        },
        {
          "title": "找你，{label}的女生",
          "body": "昨晚{time}在操场边看到你，说话都顺着别人，{label}。想认识，加个联系方式。"
        }
      ],
      "舔狗": [
        {
          "title": "想找{label}的那个她",
          "body": "在社团见到你，别人说话你都轻轻应着，{label}。我就问问，能不能给我个联系方式。"
        },
        {
          "title": "想跟你说声谢谢",
          "body": "那天{place}你帮我捡了东西，说话时头一直低着，{label}。没别的意思，就想要个联系方式。"
        }
      ],
      "毒舌": [
        {
          "title": "那姑娘{label}挺特别",
          "body": "在教室见她回答问题，声音小得像没张嘴，{label}得有点夸张。谁认识，帮忙要个联系方式。"
        },
        {
          "title": "{label}过头了",
          "body": "在{place}看她一直让着别人，{label}是好事，就是太明显了。认识的留个联系方式吧。"
        }
      ],
      "海王": [
        {
          "title": "这种{label}的少见",
          "body": "见过不少女生，{label}成这样的不多。在食堂碰到的那个，想聊聊，来个联系方式。"
        },
        {
          "title": "有点{label}那个姑娘",
          "body": "之前在{place}见到她，比我见过的都{label}，挺有意思。想认识一下，留个联系方式。"
        }
      ]
    },
    "dominant vibe": {
      "闷骚": [
        {
          "title": "想找那个气场强的女生",
          "body": "在自习室看她几句话就把人安排明白了，{label}。有点想认识，谁有她联系方式。"
        },
        {
          "title": "那个{label}的女生",
          "body": "上次{place}见到她指挥别人做事，说一不二，{label}。没敢搭话，现在想认识，求个联系方式。"
        }
      ],
      "直球": [
        {
          "title": "强势的女生出来",
          "body": "在辩论队见到你，说话直接，{label}。想认识你，给个联系方式。"
        },
        {
          "title": "{label}，加个好友吧",
          "body": "昨天{time}你在楼道里跟人说话，全场都听你的，{label}。想认识，直接留个联系方式。"
        }
      ],
      "舔狗": [
        {
          "title": "想跟{label}的她认识",
          "body": "那天{place}你安排事情，大家都服你，{label}。我没什么分量，就是想要个联系方式。"
        },
        {
          "title": "求个认识的机会",
          "body": "你开会时说的话大家都照做，{label}。我知道自己普通，能不能给我个联系方式。"
        }
      ],
      "毒舌": [
        {
          "title": "那女生{label}有点凶",
          "body": "在班里见她安排值日，谁不听就点名，{label}得有点凶。认识的给个联系方式。"
        },
        {
          "title": "{label}得有点吓人",
          "body": "见过她把人训得不敢抬头，{label}过头了。不过挺想认识，谁有她联系方式。"
        }
      ],
      "海王": [
        {
          "title": "这种{label}不好拿捏",
          "body": "交过几任，没碰过这么{label}的。在图书馆那个，想认识，来个联系方式。"
        },
        {
          "title": "少见，{label}的女生",
          "body": "在{place}见到她，气场比我前任还强，{label}。有点意思，想聊聊，留个联系方式。"
        }
      ]
    },
    "kindness": {
      "闷骚": [
        {
          "title": "想找那个热心的女生",
          "body": "在食堂她帮人捡了饭卡，还笑着递过去，{label}。有点想认识，谁有她联系方式。"
        },
        {
          "title": "想谢一个{label}的人",
          "body": "上次{place}我东西掉了，她追上来还给我，{label}。当时没来得及道谢，想认识一下。"
        }
      ],
      "直球": [
        {
          "title": "那个{label}的女孩",
          "body": "今天{time}你帮新生指路，特别耐心，{label}。想认识你，加个联系方式。"
        },
        {
          "title": "{label}的女生想认识",
          "body": "你在社团主动帮大家搬东西，{label}。想认识你，给个联系方式。"
        }
      ],
      "舔狗": [
        {
          "title": "想谢{label}的你",
          "body": "那天你帮我捡起散了一地的书，{label}。我不太会说话，就想要个联系方式。"
        },
        {
          "title": "求认识一个好心人",
          "body": "你给流浪猫放吃的，蹲在地上，{label}。我没别的要求，能不能留个联系方式。"
        }
      ],
      "毒舌": [
        {
          "title": "{label}到有点傻",
          "body": "见她把伞借给不认识的人，自己淋着，{label}得有点傻。认识的给个联系方式。"
        },
        {
          "title": "{label}过头了不累吗",
          "body": "在{place}看她帮一堆人跑腿，{label}是好事，别累着自己。想认识，留个联系方式。"
        }
      ],
      "海王": [
        {
          "title": "这种{label}很难得",
          "body": "见过的女生里，这么{label}的不多。食堂那个帮人打汤的，想认识，来个联系方式。"
        },
        {
          "title": "{label}的女生不多见",
          "body": "之前{place}见到她，比很多人{label}，难得。想认识一下，留个联系方式。"
        }
      ]
    },
    "delinquency": {
      "闷骚": [
        {
          "title": "想找那个抽烟的女生",
          "body": "在教学楼后面见她靠墙抽烟，{label}。有点好奇，想认识，谁有她联系方式。"
        },
        {
          "title": "那姑娘有点{label}",
          "body": "上次在操场边看她跟人打牌，{label}。当时没敢过去，现在想认识。"
        }
      ],
      "直球": [
        {
          "title": "{label}的女生认识下",
          "body": "在巷子里见你抽烟，动作挺熟，{label}。想认识你，给个联系方式。"
        },
        {
          "title": "想认识{label}的你",
          "body": "昨晚{time}你在后门抽烟，{label}。想认识，留个联系方式。"
        }
      ],
      "舔狗": [
        {
          "title": "那个坏女生在哪",
          "body": "那天你翻墙进来，样子挺飒，{label}。我胆小，就是想求个联系方式。"
        },
        {
          "title": "求个联系方式，行吗",
          "body": "你逃课被老师逮到也不慌，{label}。我没别的意思，能不能给我个联系方式。"
        }
      ],
      "毒舌": [
        {
          "title": "{label}得有点飘",
          "body": "在楼道里见她叼着烟，{label}是有，烟味大了点。认识的帮忙要个联系方式。"
        },
        {
          "title": "{label}是挺野",
          "body": "见她把校服穿得歪着，{label}过头，看着不省心。不过想认识，谁有她联系方式。"
        }
      ],
      "海王": [
        {
          "title": "这种{label}有味道",
          "body": "见过不少女生，这么{label}的不多。翻墙那个，想认识，来个联系方式。"
        },
        {
          "title": "{label}的女生挺带劲",
          "body": "之前在{place}见到她，{label}的样子比谁都放得开。想认识一下，留个联系方式。"
        }
      ]
    },
    "natural musk": {
      "闷骚": [
        {
          "title": "想找那个有香气的女生",
          "body": "在图书馆坐她旁边，闻到一股很淡的味道，{label}。有点想认识，谁有她联系方式。"
        },
        {
          "title": "那股{label}忘不掉",
          "body": "上次{place}她从旁边经过，留下一阵{label}。当时没看够，现在想认识。"
        }
      ],
      "直球": [
        {
          "title": "找{label}的你",
          "body": "在教室坐你后面，一直闻到{label}。想认识你，给个联系方式。"
        },
        {
          "title": "{label}的女生好闻",
          "body": "昨天{time}在走廊跟你擦肩，闻到{label}。想认识，加个联系方式。"
        }
      ],
      "舔狗": [
        {
          "title": "求认识{label}的你",
          "body": "那天你坐我旁边，我闻到{label}。我没什么本事，就想求个联系方式。"
        },
        {
          "title": "想谢谢你身上的味道",
          "body": "你经过我旁边时，{label}一下就把我记住了。没别的意思，能不能留个联系方式。"
        }
      ],
      "毒舌": [
        {
          "title": "{label}有点浓",
          "body": "在教室里闻到你身上{label}，是不难闻，就是太明显。想认识，谁有她联系方式。"
        },
        {
          "title": "{label}挺特别",
          "body": "见她体育课后经过，{label}混了点汗味。不过想认识，留个联系方式。"
        }
      ],
      "海王": [
        {
          "title": "这种{label}难得闻",
          "body": "见过不少女生，{label}这么好闻的少。食堂那个，想认识，来个联系方式。"
        },
        {
          "title": "闻过最{label}的人",
          "body": "之前在{place}见到她，那股{label}比我闻过的都自然。想认识一下，留个联系方式。"
        }
      ]
    }
  }
};

//__U97 missTemplate__
  function missTemplate(gender, key, persona, variant) {
    var filled = POST_MISS_COPY[gender] && POST_MISS_COPY[gender][key] && POST_MISS_COPY[gender][key][persona];
    if (filled && filled[variant]) return filled[variant];
    var label = turnonLabel(key);
    var n = variant + 1;
    return {
      title: '【待写】' + label + ' · ' + persona + ' · 标题' + n,
      body: '【文案占位】' + label + ' · ' + persona + ' · 正文' + n + '。正式文案待写。'
    };
  }

//__U97a joinTraits__
  function joinTraits(labels) {
    labels = (labels || []).filter(Boolean);
    if (!labels.length) return '';
    if (labels.length === 1) return labels[0];
    if (labels.length === 2) return labels[0] + '和' + labels[1];
    return labels.slice(0, -1).join('、') + '和' + labels[labels.length - 1];
  }

//__U97b pickAskTraits__
  /* 从发帖人的「喜欢」里抽 1–3 个：
   * 100% 至少 1 个；50% 会到 2 个（含 3 个）；25% 会到 3 个。
   * 也就是 1 个 50% / 2 个 25% / 3 个 25%；likes 不足 3 个时按可用数量封顶。 */
  function pickAskTraits(author, targetGender) {
    var pool = ((author && author.likes) || []).filter(Boolean).slice();
    if (!pool.length) {
      pool = (targetGender === 'female' ? BROTHER_KEYS : BOARD_KEYS).slice();
    }
    var max = Math.min(3, pool.length);
    var r = Math.random();
    var n = 1;
    if (max >= 3) n = r < 0.25 ? 3 : (r < 0.5 ? 2 : 1);
    else if (max === 2) n = r < 0.5 ? 2 : 1;
    return pickN(pool, n);
  }

//__U97b2 pcAskTraits__
  /* 主角的好恶来自原版 $pcturnons；只取 15 个体征里属于「找男生」的那些。 */
  function pcAskTraits() {
    var pool = [];
    try {
      (V().pcturnons || []).forEach(function (t) {
        var k = t && (t.name || t);
        if (typeof k === 'string' && BOARD_KEYS.indexOf(k) >= 0 && pool.indexOf(k) < 0) pool.push(k);
      });
    } catch (e) { }
    if (!pool.length) pool = BOARD_KEYS.slice();
    var max = Math.min(3, pool.length);
    var r = Math.random();
    var n = 1;
    if (max >= 3) n = r < 0.25 ? 3 : (r < 0.5 ? 2 : 1);
    else if (max === 2) n = r < 0.5 ? 2 : 1;
    return pickN(pool, n);
  }

//__U97c askPostTemplate__
  function askPostTemplate(gender, persona, variant) {
    var lib = ASK_POST_COPY[gender] || {};
    var set = lib[persona] || lib['闷骚'] || [];
    return set[variant] || set[0] || null;
  }

//__U97d askAnonName__
  function askAnonName(name) {
    try { return setup.people.anonymous_name(name, { cap: true }) || name; } catch (e) { return name; }
  }

//__U97e askCommentPerson__
  function askCommentPerson(s, gender, exclude) {
    var pool = postRoster(s, gender).filter(function (x) { return x.name !== exclude; });
    return postPick(pool);
  }

//__U97f askCommentLine__
  function askCommentLine(side, gender, persona, cat) {
    var lib = ASK_COMMENT_COPY[side] && ASK_COMMENT_COPY[side][gender];
    var set = lib && (lib[persona] || lib['闷骚']);
    var lines = (set && set[cat]) || [];
    if (cat === 'attach') {
      var exLib = ASK_ATTACH_EXTRA[side] && ASK_ATTACH_EXTRA[side][gender];
      var ex = exLib && (exLib[persona] || exLib['闷骚']);
      if (ex && ex.length) lines = lines.concat(ex);
    }
    if (!lines.length) return '';
    return lines[Math.floor(Math.random() * lines.length)];
  }

//__U97g askAttachmentFor__
  function askAttachmentFor(s, post, side, person, likeKey, likeLabel) {
    var targetName = '';
    if (post.player && post.targetName) {
      /* 主角帖：线索必须指向帖子里筛出来的匹配对象（不分哪一边说话）。 */
      targetName = post.targetName;
    } else if (side === 'apply') {
      targetName = person.name;
    } else {
      var tg = post.targetGender;
      var pool = postRoster(s, tg).filter(function (t) { return t.name !== post.author; });
      var match = pool.filter(function (t) {
        var tr = [];
        try { tr = (tg === 'male' ? boardTraits(t.name) : brotherTraits(t.name)) || []; } catch (e) { tr = []; }
        return tr.indexOf(likeKey) >= 0;
      });
      var pick = postPick(match.length ? match : pool);
      if (!pick) return null;
      targetName = pick.name;
    }
    return {
      npcId: targetName,
      label: askAnonName(targetName),
      date: findNow(),
      place: (findNpcPlace(targetName) || findPlaceOf(targetName) || '那边'),
      tags: likeLabel,
      status: 'searching',
      claimable: !!post.player
    };
  }

//__U97h buildAskCommentItem__
  function buildAskCommentItem(s, post, author, side, cat, likeKey, likeLabel, withAttach) {
    var gender = side === 'eval' ? post.authorGender : post.targetGender;
    var person = askCommentPerson(s, gender, author.name);
    if (!person) return null;
    var persona = person.persona || (gender === 'male' ? '直球' : '张扬');
    var line = askCommentLine(side, gender, persona, cat);
    if (!line) return null;
    var c = {
      who: person.name, gender: gender === 'male' ? 'male' : 'female',
      persona: persona, anonymous: Math.random() < 0.45,
      text: line.replace(/\{like\}/g, likeLabel)
    };
    if (withAttach) {
      var at = askAttachmentFor(s, post, side, person, likeKey, likeLabel);
      if (at) c.attach = at;
    }
    return { delay: 4 + Math.random() * 68, c: c };
  }

//__U97i buildAskComments__
  function buildAskComments(s, post, author) {
    if (post && post.noMatch) return [];
    var wants = (post.wantTags || []).filter(Boolean);
    if (!wants.length) return [];
    var items = [];
    wants.forEach(function (key, idx) {
      var label = turnonLabel(key);
      var agreeSide = idx % 2 === 0 ? 'eval' : 'apply';
      var disagreeSide = agreeSide === 'eval' ? 'apply' : 'eval';
      var a = buildAskCommentItem(s, post, author, agreeSide, 'agree', key, label, false);
      if (a) items.push(a);
      var d = buildAskCommentItem(s, post, author, disagreeSide, 'disagree', key, label, false);
      if (d) items.push(d);
    });
    /* 每个帖子额外一条带附件的评论；NPC 之间的附件主角只能看，不能领。 */
    var key = wants[Math.floor(Math.random() * wants.length)];
    var side = Math.random() < 0.5 ? 'eval' : 'apply';
    var at = buildAskCommentItem(s, post, author, side, 'attach', key, turnonLabel(key), true);
    if (at) items.push(at);
    return items;
  }

//__U97j addAskComment__
  function addAskComment(s, p) {
    if (p && p.noMatch) return false;
    var wants = (p.wantTags || []).filter(Boolean);
    if (!wants.length) return false;
    var key = wants[Math.floor(Math.random() * wants.length)];
    var cat = Math.random() < 0.5 ? 'agree' : 'disagree';
    var side = Math.random() < 0.5 ? 'eval' : 'apply';
    var item = buildAskCommentItem(s, p, { name: p.author }, side, cat, key, turnonLabel(key), false);
    if (!item || !item.c || !item.c.text) return false;
    item.c.at = gameHours();
    p.comments.push(item.c);
    return true;
  }

//__U98 POST_LINES__
  var POST_LINES = {
    ask: {
      praise: {
        '闷骚': [
          '……{label}啊，我可以，就是不想当第一个开口的。',
          '{label}的话，我会假装没搜过这个词。',
          '{label}……我记下了，别来问我怎么记住的。',
          '要是{label}，我今晚会破例多刷一遍。',
          '{label}这种，我平时划过去，今天手停了一秒。',
          '……{label}，我排个队，站在最后。',
          '{label}，我先不表态，你们上。',
          '我本来要划走，看到{label}又停住了。',
          '{label}……行，算我一个。',
          '这种{label}，我会记住，然后装忘了。'
        ],
        '张扬': [
          '{label}？我认了，谁认识，推个联系方式。',
          '就冲{label}，这队我排第一。',
          '{label}我要了，先到先得。',
          '谁手里有{label}的消息，私我一个。',
          '{label}这种，我不绕弯子，直接报。',
          '先划条线，{label}归我。',
          '{label}？这题我来，别抢。',
          '有{label}微信的，麻烦推一下。',
          '{label}不冲？我先冲。',
          '磨叽啥，{label}这边我先约。'
        ],
        '花痴': [
          '{label}！我这边心动了，谁有联系方式？',
          '{label}……我盯着这行看了三遍。',
          '{label}！我愿意！联系方式交出来。',
          '看到{label}，我坐都坐不住了。',
          '{label}这种，我见一个爱一个，今天最爱这个。',
          '我不管，{label}我第一个报名。',
          '{label}！现在就想知道是谁！',
          '谁认识{label}，求介绍，我请奶茶。',
          '{label}……我先留个脚印，人齐了叫我。',
          '{label}！我今晚大概要失眠。'
        ],
        '毒舌': [
          '{label}还行吧，及格线往上一点。',
          '行，{label}这条，我勉强给个通过。',
          '{label}？先把条件摆齐了再说。',
          '{label}也就那样，传得神了点。',
          '我不否认{label}，但也夸不出口。',
          '{label}这种，看看就好，别入戏。',
          '{label}？行吧，算你走运。',
          '{label}能看，但别指望我排队。',
          '{label}，及格分，下一个。',
          '{label}这条件，也就唬唬没见过世面的。'
        ],
        '交际花': [
          '{label}我这边有内部消息，蹲一个不过分吧。',
          '{label}这种行情好，我替你们盯着。',
          '{label}我认识两个同款的，要不要搭个线。',
          '{label}？我这边资源多，等我翻翻。',
          '{label}我打听过一圈，没人说不好。',
          '{label}这种，我一句话就能约上人。',
          '{label}我这里有现成的人选，回头推你。',
          '{label}？老熟人，改天攒个局。',
          '{label}这种不愁没人要，下手要快。',
          '{label}我去问一圈，稍等。'
        ]
      },
      dislike: {
        '闷骚': [
          '……{label}，这一条我先让了。',
          '{label}的话，我还是保持沉默。',
          '{label}……不了，谢谢美意。',
          '{label}这种，我见到会拐弯。',
          '{label}，我不太行。',
          '{label}的话，你们去，我留下看包。',
          '{label}……我装没看见。',
          '{label}，别算我。',
          '{label}这种，我接不住。',
          '{label}，我退出。'
        ],
        '张扬': [
          '{label}？这也能拿出来说，谁爱抢谁抢。',
          '{label}就别摆上来了。',
          '{label}？您留着吧，不用。',
          '{label}这种，倒贴我都不要。',
          '{label}，我让位。',
          '{label}？谁给的自信。',
          '{label}我劝你们别碰。',
          '{label}？得了吧。',
          '{label}这种，我连看都懒得看。',
          '{label}，翻篇。'
        ],
        '花痴': [
          '{label}我不行，别算我。',
          '{label}我害怕，你们先上。',
          '{label}……我有点怵，算了吧。',
          '{label}这种，我怂。',
          '{label}，我躲远点。',
          '{label}，我接受不了。',
          '{label}？我怕，不是装的。',
          '{label}，别让我去。',
          '{label}这种，我应付不来。',
          '{label}……我举手退出。'
        ],
        '毒舌': [
          '{label}还挑？先看看自己开什么价。',
          '{label}这种也配？排不上。',
          '{label}？哪来的脸。',
          '{label}，别逗了，这算条件？',
          '{label}？我建议你们放低标准。',
          '{label}这种，送我都嫌占地方。',
          '{label}？别侮辱大家。',
          '{label}，早点睡。',
          '{label}这种要求，去梦里提比较快。',
          '{label}？这题我弃权。'
        ],
        '交际花': [
          '{label}这种我劝你们绕开，我听来的评价一般。',
          '{label}？我这边没这号记录。',
          '{label}这种，我这边劝退。',
          '{label}我听过，口碑平平。',
          '{label}？我这边没好听的。',
          '{label}这种，别找我搭线。',
          '{label}，我这边接不了。',
          '{label}？换一个吧。',
          '{label}这种，我这边不搭。',
          '{label}，这条我跳过。'
        ]
      }
    },
    miss: {
      praise: {
        '闷骚': [
          '……{label}，我在{place}附近晃过，{time}那会儿。',
          '{label}的话，{time}去{place}碰碰看。',
          '{label}……{place}，{time}，我就说这么多。',
          '{label}？{time}在{place}，我路过瞥了一眼。',
          '{label}，{place}那一带，{time}前后。',
          '{label}……{time}，{place}，别问我哪来的消息。',
          '{label}我好像有印象，{place}，{time}。',
          '{label}，{time}的{place}，信我一半。',
          '{label}……{place}，{time}，我只说一次。',
          '{label}，{time}，{place}，点到为止。'
        ],
        '张扬': [
          '{label}？我知道！{time}在{place}，去蹲就完事。',
          '{place}，{time}，我见过同款。',
          '{label}！{place}，{time}，麻利点去！',
          '{label}我见过，{time}在{place}，正{act}。',
          '{label}？{place}，{time}，别问，去了就知道。',
          '{time}的{place}，{label}就在那一带。',
          '{label}！我在{place}撞见过，{time}！',
          '{place}，{time}，{label}，听我的。',
          '{label}这种，{time}去{place}蹲着。',
          '{place}，{time}，{label}，错不了。'
        ],
        '花痴': [
          '{label}！{time}在{place}，快去！',
          '{label}我见过，就在{place}，当时还{act}。',
          '{label}！{place}！{time}！我亲眼撞见的！',
          '{label}，{time}在{place}，蹲点很有戏。',
          '{label}！我知道！{place}，{time}。',
          '{label}在{place}！{time}！我发誓。',
          '{label}，{time}的{place}，我碰见过。',
          '{label}！{place}！别磨蹭。',
          '{label}……{time}在{place}，我站那看了半天。',
          '{label}！{place}，{time}，我确定。'
        ],
        '毒舌': [
          '{label}，{place}，{time}。信就信，不信拉倒。',
          '{time}去{place}守着，别说我没提醒。',
          '{label}？{place}，{time}，自己去对。',
          '{label}，{time}，{place}。就这些。',
          '{label}在{place}，{time}，别让我说第二遍。',
          '{place}，{time}，{label}，自己去找。',
          '{label}？{time}的{place}，去不去随你。',
          '{label}，{place}，{time}，我就说这一回。',
          '{place}，{time}，{label}，爱谁信谁信。',
          '{label}？{place}，{time}，希望别太大。'
        ],
        '交际花': [
          '{label}我这边有消息，{time}在{place}露过面。',
          '{place}那边，{time}，可以问问。',
          '{label}？{time}在{place}，我朋友撞见的。',
          '{label}，{place}，{time}，我帮你牵个线。',
          '{label}这种，{time}去{place}，概率不小。',
          '{place}，{time}，{label}，我这里有备案。',
          '{label}我听人提过，{time}，{place}。',
          '{label}，{time}在{place}，要牵线说一声。',
          '{place}，{time}，{label}，消息来源靠谱。',
          '{label}？{time}，{place}，我替你盯着。'
        ]
      },
      dislike: {
        '闷骚': [
          '……{label}，{place}那边我瞄过，没见着。',
          '{label}？我看还是算了。',
          '……{label}，{place}，不在。',
          '{label}，别费这个劲。',
          '{label}，{place}没这么个人。',
          '{label}……换个人找。',
          '{label}，{time}去{place}也是白费。',
          '{label}，我劝你放手。',
          '{label}不会在{place}，别跑这趟。',
          '{label}，省下这点力气。'
        ],
        '张扬': [
          '{label}还找？{place}那种地方早点划掉。',
          '{label}根本不在{place}，去了也白去。',
          '{label}？{place}没有，别白跑。',
          '{label}，放弃吧，{place}去了也白搭。',
          '{label}不在那，我打包票。',
          '{place}？{label}怎么可能在。',
          '{label}，别找了，省点力气。',
          '{label}？{place}没指望。',
          '{label}，{place}那边别拐进去。',
          '{label}，没下文。'
        ],
        '花痴': [
          '{label}我不熟，{place}我都不敢去。',
          '{label}？我有点怕，你们找吧。',
          '{label}……{place}我迈不开腿。',
          '{label}，我胆小，别找我。',
          '{label}？{place}那种地方我绕着走。',
          '{label}，我帮不上忙。',
          '{label}，{place}我怂。',
          '{label}……你们去，我留下看家。',
          '{label}，{place}我有点怕。',
          '{label}？我绕道还来不及。'
        ],
        '毒舌': [
          '{label}？{place}？编得挺像回事。',
          '这种{label}，也值当找？',
          '{label}，{place}，假到懒得拆。',
          '{label}？别找了，找不着的。',
          '{label}，{place}连人影都没有，别抱幻想。',
          '{label}？{place}？笑死个人。',
          '{label}，{place}，自己掂量可能吗。',
          '{label}？{place}？歇着吧。',
          '{label}，{place}，白折腾。',
          '{label}？{place}？不存在。'
        ],
        '交际花': [
          '{label}我没听人提过，{place}那边机会不大。',
          '{label}？我这边没听说。',
          '{label}，{place}，我这边没有记录。',
          '{label}这种，{place}没备案。',
          '{label}？我建议换个思路。',
          '{label}，{place}，我帮不上。',
          '{label}我没印象，{place}更没影。',
          '{label}，{place}，希望别放这。',
          '{label}？{place}，我这边是空白页。',
          '{label}，{place}，翻篇吧。'
        ]
      }
    }
  };

//__U99 POST_LINES_MALE__
  var POST_LINES_MALE = {
    self: {
      '闷骚': [
        '……条件我大致够得上，就是嘴笨。',
        '你要是不嫌我闷，见一面也行。',
        '我大概对得上，细节你定。',
        '我练过，个子也够，你看成不成。',
        '我不太会推销自己，条件倒是对得上。',
        '这种，我应该能顶。',
        '……行吧，我直说，想试试。',
        '条件我逐条看过，基本都中。',
        '我平时不冒头，这次可以破个例。',
        '你要是不急，先聊两句也好。'
      ],
      '直球': [
        '条件对得上，几时见？',
        '我不绕弯子，我要报名。',
        '你说的我全中，约不约。',
        '别绕了，我就是帖子里要的人。',
        '时间地点你定，我不迟到。',
        '废话不多说，条件够，来。',
        '我练了三年，个头也够，见不见。',
        '你点的我全有，敢不敢试。',
        '我报名，排第一。',
        '条件对，人就在这。'
      ],
      '舔狗': [
        '姐姐看这边，我什么都肯做。',
        '我可能不够好，但特别想见姐姐一面。',
        '姐姐的条件我尽量凑，给个机会就行。',
        '我知道自己排不上，可还是想试试。',
        '姐姐让干什么都行，见一面就成。',
        '我条件平平，但会尽力对姐姐好。',
        '姐姐别嫌我，我是真心想。',
        '我先跪为敬，求姐姐看一眼。',
        '姐姐要什么我给什么，见一面就够。',
        '我知道自己差一截，还是求姐姐看看。'
      ],
      '毒舌': [
        '条件倒是对得上，就不知道你配不配。',
        '行吧，我勉为其难报个名。',
        '对得上是对得上，别指望我热络。',
        '我条件够，你这边眼光别太高。',
        '可以，但先说好，我难伺候。',
        '行，见一面，别让我干等。',
        '条件对上了，最好别让我失望。',
        '我勉强够线，别得意。',
        '可以试试，不过期望先放低。',
        '我来了，你最好值这个价。'
      ],
      '海王': [
        '条件不差，我最近刚好有空，聊聊？',
        '我这边约的不少，你可以先排队。',
        '对得上，先加个联系方式。',
        '更出挑的我也见过，你可以试试。',
        '条件够，就看留不留得住我。',
        '可以，我档期紧，抓紧。',
        '我这边名单长，排第几看表现。',
        '对得上，不过建议先打听我。',
        '行，我有空，你那边呢。',
        '条件可以，我可以给个机会。'
      ]
    },
    heckle: {
      '闷骚': [
        '……要求不少，祝早日遇到。',
        '这种条件，我看个热闹。',
        '祝你找得到。',
        '要求不低，慢慢等。',
        '我够不上，帮你顶个楼。',
        '……这种条件，我看悬。',
        '我就看看，不掺和。',
        '要求高，祝好运。',
        '我纯围观。',
        '这……算了。'
      ],
      '直球': [
        '要求这么高，先看看自己。',
        '别开玩笑，哪有那么多人对得上。',
        '这条件，梦里找去。',
        '要求不低，自己几斤几两。',
        '挑这么多，等去吧。',
        '这条件，我看够呛。',
        '别挑了，差不多就收。',
        '要求这么细，点菜呢。',
        '我看没戏。',
        '别睡了。'
      ],
      '舔狗': [
        '姐姐的要求我够不着，但可以帮顶。',
        '我配不上，帮姐姐顶一层。',
        '姐姐条件高，我够不着。',
        '我达不到，祝姐姐早点找到。',
        '姐姐别急，合适的人会有的。',
        '我不行，帮姐姐顶上去。',
        '姐姐要求高，我够不上。',
        '我达不到，就在这支持姐姐。',
        '姐姐加油，我多顶几层。',
        '我不配，祝姐姐顺利。'
      ],
      '毒舌': [
        '这条件，梦里什么都有。',
        '挑成这样，等着吧。',
        '要求挺高，自己什么样。',
        '这条件，预期放低点。',
        '别挑了，先照照自己。',
        '这么挑，继续单着。',
        '要求这么多，谁给的底气。',
        '这条件，有得等。',
        '睁眼看看，别做梦。',
        '挑吧，看你能挑到几时。'
      ],
      '海王': [
        '这种要求，我认识的人里没一个够。',
        '要求不低，不过行情就这水平。',
        '条件挺细，慢慢碰。',
        '我这边没这么齐的。',
        '要求高，祝你顺利。',
        '这种，得看运气。',
        '我认识几个，凑不齐这条件。',
        '条件是好，就是不好找。',
        '慢慢来，总会有。',
        '要求高，就看时间。'
      ]
    },
    claim: {
      '闷骚': [
        '……这说的，不会是我吧。',
        '那几天我好像真在那边。',
        '时间地点对得上，可能是我。',
        '那天我好像也在场。',
        '……这描述，越看越像自己。',
        '你找的，可能就是我本人。',
        '我不太确定，但挺像。',
        '那几天我在那一带。',
        '会是我吗。',
        '我好像对得上。'
      ],
      '直球': [
        '那不就是我？时间地点都对。',
        '说的就是我，我来认领。',
        '是我，直接来找。',
        '对上了，就是我。',
        '别找了，本人在此。',
        '时间地点全对，人没跑。',
        '这描述套我身上，刚刚好。',
        '我认领，没别人。',
        '不用找了，我在这。',
        '是我，来吧。'
      ],
      '舔狗': [
        '姐姐找的是我吗？那天我也去了。',
        '要真是我，姐姐一定来认。',
        '姐姐形容的好像是我，那天我在场。',
        '好希望是我，那天我也在。',
        '姐姐，会不会是你找的那个。',
        '那天我也在那边，说不定有我一份。',
        '姐姐找的人，没准在这。',
        '会是我吗，姐姐。',
        '那天我在，姐姐看过来。',
        '盼着是我。'
      ],
      '毒舌': [
        '特征倒是对得上，别高兴太早。',
        '这描述，我勉勉强强对上。',
        '可能是我，不过希望别放太高。',
        '是像，但说不准。',
        '我勉强够格，先别激动。',
        '有可能，那天我在。',
        '特征对得上，人不一定是我。',
        '我算一个，认不认再看。',
        '是有点像我，自己掂量。',
        '有可能，但别当真。'
      ],
      '海王': [
        '这人我认识，不过是不是我，说不准。',
        '那天的确在，但不知道是不是你讲的那个。',
        '可能是我，我常在那片转。',
        '是像我，不过我记不清了。',
        '那天我在，就是人多。',
        '可能吧，我记性一般。',
        '这描述挺像我，可以当面确认。',
        '我在，但不一定是你找的。',
        '说不准是我，聊两句？',
        '没把握，但见一面也行。'
      ]
    },
    fake: {
      '闷骚': [
        '……我好像见过，但拿不准。',
        '听说他最近不往那边跑。',
        '像是挪了地方。',
        '我印象里他不在那。',
        '没准的事，别抱希望。',
        '听说他很少再去。',
        '……多半不在。',
        '我好像听谁说他搬走了。',
        '记不真了。',
        '那边怕是没有。'
      ],
      '直球': [
        '那人我熟，早不去了。',
        '别找了，他早挪窝。',
        '不在那，我敢担保。',
        '他最近没露过面。',
        '那边没这号人。',
        '别跑空了，人早不在。',
        '人搬走了。',
        '那边没有，别白去。',
        '人早没影。',
        '去了也扑空。'
      ],
      '舔狗': [
        '我好像瞄到过，不敢确定。',
        '姐姐别急，我去打听。',
        '我听说他去了别处。',
        '姐姐，我好像见过同款。',
        '我不敢打包票，怕误导姐姐。',
        '姐姐再等等，我去问问。',
        '听说人不在那边。',
        '姐姐，我替你留意。',
        '好像不是那块。',
        '姐姐别折腾。'
      ],
      '毒舌': [
        '编的吧，那地方压根没人。',
        '别耗了，找不到。',
        '现编的段子。',
        '那地方没这个人，别去。',
        '没这回事。',
        '白费力气。',
        '别找了，没有的。',
        '唬你的。',
        '那地方没戏唱。',
        '竹篮打水。'
      ],
      '海王': [
        '我听说他最近换了地方，具体没问清。',
        '那人我有印象，只是不在你说的地方。',
        '好像去了别处，我找人问问。',
        '他最近没在那边。',
        '我这边收到的消息，他搬了。',
        '说不准，但听说不在。',
        '我去帮你问，别急。',
        '那边怕是没人。',
        '听过这号，但人不在那。',
        '有点印象，但不在你讲的那块。'
      ]
    }
  };

//__U100 malePostCommentLine__
  function malePostCommentLine(kind, persona) {
    var lib = POST_LINES_MALE[kind] || {};
    var set = lib[persona] || lib['闷骚'] || [];
    if (!set.length) return '';
    return set[Math.floor(Math.random() * set.length)];
  }

//__U101 POST_INTENT_MAP__
  var POST_INTENT_MAP = {
    self: { kind: 'ask', tone: 'praise' },     /* 自荐 / 应征 */
    heckle: { kind: 'ask', tone: 'dislike' },  /* 嘲讽 / 嫌弃 */
    claim: { kind: 'miss', tone: 'praise' },   /* 认领 / 情报 */
    fake: { kind: 'miss', tone: 'dislike' }    /* 假线索 / 劝退 */
  };

//__U102 POST_PERSONA_MAP__
  var POST_PERSONA_MAP = {
    '闷骚': '闷骚',
    '张扬': '直球',
    '花痴': '舔狗',
    '毒舌': '毒舌',
    '交际花': '海王'
  };

//__U103 postLinePair__
  function postLinePair(intent, femalePersona, i) {
    var m = POST_INTENT_MAP[intent];
    if (!m) return null;
    var f = ((POST_LINES[m.kind] || {})[m.tone] || {})[femalePersona] || [];
    var malePersona = POST_PERSONA_MAP[femalePersona] || '闷骚';
    var mm = (POST_LINES_MALE[intent] || {})[malePersona] || [];
    return { female: f[i] || null, male: mm[i] || null, malePersona: malePersona };
  }

//__U104 postCommentLine__
  function postCommentLine(kind, tone, persona, vars) {
    var lib = POST_LINES[kind] && POST_LINES[kind][tone];
    var set = (lib && (lib[persona] || lib['闷骚'])) || [];
    if (!set.length) return '';
    var line = set[Math.floor(Math.random() * set.length)];
    return line.replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] != null ? String(vars[k]) : '';
    });
  }

//__U105 postCommentWho__
  function postCommentWho(c) {
    if (c && c.anonymous) return c.gender === 'male' ? '匿名兄弟' : '匿名姐妹';
    var who = (c && c.who) || '匿名姐妹';
    if (who === 'PC') return '你';
    return displayPersonName(who);
  }

  /* 只负责显示：内部仍存原始名字，避免存档/匹配逻辑被中文名污染。 */
  function displayPersonName(name) {
    if (!name || name === 'PC' || name === '你') return name;
    if (name === '匿名姐妹' || name === '匿名兄弟' || name === '匿名观众') return name;
    try {
      var shown = setup.people.get_display_name(name);
      return shown || name;
    } catch (e) {
      return name;
    }
  }

//__U106 findMaleCommenters__
  function findMaleCommenters(s, wantTraits, excludeName) {
    try { broEnsure(s); } catch (e) { }
    var roster = ((s.bro && s.bro.brothers) || []).filter(function (bro) {
      return bro && bro.name && postBrotherIsMale(bro);
    });
    var out = [];
    roster.forEach(function (bro) {
      if (excludeName && bro.name === excludeName) return;
      var traits = [];
      try { traits = boardTraits(bro.name) || []; } catch (e) { }
      var hit = traits.filter(function (t) { return (wantTraits || []).indexOf(t) >= 0; });
      out.push({ bro: bro, hit: !!hit.length, key: hit[0] || '' });
    });
    return out;
  }

//__U107 pickN__
  function pickN(arr, n) {
    var a = (arr || []).slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a.slice(0, Math.max(0, n));
  }

//__U108 maleCommentItems__
  function maleCommentItems(s, wantTraits, excludeName, maxN) {
    var males = findMaleCommenters(s, wantTraits, excludeName);
    if (!males.length) return [];
    return pickN(males, maxN || 2).map(function (m) {
      var kind = m.hit ? 'self' : 'heckle';
      return {
        delay: 4 + Math.random() * 68,
        c: {
          who: m.bro.name, gender: 'male', anonymous: Math.random() < 0.5,
          persona: m.bro.persona, text: malePostCommentLine(kind, m.bro.persona)
        }
      };
    });
  }

//__U109 maleClueItems__
  function maleClueItems(s, wantTraits, excludeName, maxN) {
    var males = findMaleCommenters(s, wantTraits, excludeName);
    if (!males.length) return [];
    return pickN(males, maxN || 2).map(function (m) {
      var kind = m.hit ? 'claim' : 'fake';
      return {
        delay: 4 + Math.random() * 68,
        c: {
          who: m.bro.name, gender: 'male', anonymous: Math.random() < 0.5,
          persona: m.bro.persona, text: malePostCommentLine(kind, m.bro.persona)
        }
      };
    });
  }

//__U110 postSisterIsFemale__
  function postSisterIsFemale(sis) {
    if (!sis) return false;
    var g = sis.gender;
    if (!g) { try { g = strictGender(sis.name); } catch (e) { } }
    return g === 'female';
  }

//__U111 postBrotherIsMale__
  function postBrotherIsMale(bro) {
    if (!bro) return false;
    var g = bro.gender;
    if (!g) { try { g = strictGender(bro.name); } catch (e) { } }
    return g === 'male';
  }

//__U112 findPostCommenters__
  function findPostCommenters(s, npcName, traitsOverride) {
    boardEnsure(s);
    var traits = [];
    if (traitsOverride && traitsOverride.length) traits = traitsOverride.slice();
    else { try { traits = boardTraits(npcName) || []; } catch (e) { traits = []; } }
    /* 0.81.3：品味（taste）和围观（watch）都可评论；围观 2+1，品味 3+2。 */
    var pool = ((s.board && s.board.sisters) || []).filter(postSisterIsFemale);
    var out = [];
    pool.forEach(function (sis) {
      var likes = traits.filter(function (t) { return (sis.likes || []).indexOf(t) >= 0; });
      var dislikes = traits.filter(function (t) { return (sis.dislikes || []).indexOf(t) >= 0; });
      if (likes.length) {
        out.push({ sis: sis, tone: 'praise', key: likes[Math.floor(Math.random() * likes.length)] });
      } else if (dislikes.length) {
        out.push({ sis: sis, tone: 'dislike', key: dislikes[Math.floor(Math.random() * dislikes.length)] });
      }
    });
    return out;
  }

//__U113 fallbackPosters__
  function fallbackPosters(s, n) {
    var pool = ((s.board && s.board.sisters) || []).filter(postSisterIsFemale);
    return pickSisters(pool, n).map(function (sis) {
      return { sis: sis, tone: 'praise', key: '' };
    });
  }

//__U113a postTargetGender__
  /* 寻人帖按“目标性别”统一取词，不再按作者性别分两套。 */
  function postTargetGender(p) {
    if (!p) return 'male';
    if (p.targetGender === 'female' || p.targetGender === 'male') return p.targetGender;
    return p.authorGender === 'male' ? 'female' : 'male';
  }

//__U113b mirrorMissText__
  /* 女作者寻人的男评（claim/fake）→ 男作者寻人的女评：只动人称。
   * 姐姐→哥哥；他→她，但别碰“其他”里的“他”。 */
  function mirrorMissText(text) {
    return String(text == null ? '' : text)
      .replace(/姐姐/g, '哥哥')
      .replace(/(^|[^其])他/g, '$1她');
  }

//__U113c findBrotherCommenters__
  /* findPostCommenters 的镜像：兄弟里喜欢 / 讨厌“女目标”特征的人。 */
  function findBrotherCommenters(s, npcName, excludeName) {
    try { broEnsure(s); } catch (e) { }
    var traits = [];
    try { traits = brotherTraits(npcName) || []; } catch (e) { }
    var pool = ((s.bro && s.bro.brothers) || []).filter(postBrotherIsMale);
    var out = [];
    pool.forEach(function (bro) {
      if (!bro || !bro.name) return;
      if (excludeName && bro.name === excludeName) return;
      var likes = traits.filter(function (t) { return (bro.likes || []).indexOf(t) >= 0; });
      var dislikes = traits.filter(function (t) { return (bro.dislikes || []).indexOf(t) >= 0; });
      if (likes.length) {
        out.push({ bro: bro, tone: 'praise', key: likes[Math.floor(Math.random() * likes.length)] });
      } else if (dislikes.length) {
        out.push({ bro: bro, tone: 'dislike', key: dislikes[Math.floor(Math.random() * dislikes.length)] });
      }
    });
    return out;
  }

//__U113d fallbackBrothers__
  function fallbackBrothers(s, n, excludeName) {
    try { broEnsure(s); } catch (e) { }
    var pool = ((s.bro && s.bro.brothers) || []).filter(function (bro) {
      return postBrotherIsMale(bro) && (!excludeName || bro.name !== excludeName);
    });
    return pickN(pool, n).map(function (bro) {
      return { bro: bro, tone: 'praise', key: '' };
    });
  }

//__U113e femaleClueItems__
  /* maleClueItems 的镜像：姐妹来认领 / 放假线索，文案用男库的同一句、只翻人称。 */
  function femaleClueItems(s, wantTraits, excludeName, maxN) {
    try { boardEnsure(s); } catch (e) { }
    var pool = ((s.board && s.board.sisters) || []).filter(postSisterIsFemale);
    var cand = [];
    pool.forEach(function (sis) {
      if (!sis || !sis.name) return;
      if (excludeName && sis.name === excludeName) return;
      var own = [];
      try { own = brotherTraits(sis.name) || []; } catch (e) { }
      var hit = own.filter(function (t) { return (wantTraits || []).indexOf(t) >= 0; });
      cand.push({ sis: sis, hit: hit.length > 0 });
    });
    return pickN(cand, maxN || 2).map(function (x) {
      var kind = x.hit ? 'claim' : 'fake';
      var mp = POST_PERSONA_MAP[x.sis.persona] || '闷骚';
      return {
        delay: 4 + Math.random() * 68,
        c: {
          who: x.sis.name, gender: 'female', anonymous: Math.random() < 0.5,
          persona: x.sis.persona, text: mirrorMissText(malePostCommentLine(kind, mp))
        }
      };
    });
  }

//__U114 buildMissItems__
  function buildMissItems(s, clue, targetGender) {
    targetGender = targetGender === 'female' ? 'female' : 'male';
    var femaleTarget = targetGender === 'female';
    var npc = clue ? clue.npcId : '';
    var people = femaleTarget
      ? findBrotherCommenters(s, npc)
      : findPostCommenters(s, npc);
    if (!people.length) people = femaleTarget ? fallbackBrothers(s, 3) : fallbackPosters(s, 3);
    var real = findMissingVars(clue);
    var acts = ['在图书馆看书', '在食堂吃饭', '在健身房练', '在教学楼上课', '在操场跑步', '在宿舍楼下等人'];
    var times = ['凌晨', '上午', '下午', '晚上', '深夜'];
    var fakeKeys = femaleTarget ? BROTHER_KEYS : BOARD_KEYS;
    var out = people.map(function (x) {
      var fake = Math.random() < 0.5;
      var fakeLabel = turnonLabel(fakeKeys[Math.floor(Math.random() * fakeKeys.length)]);
      var vars = {
        label: fake ? fakeLabel : (real.tag || real.label),
        tag: fake ? fakeLabel : (real.tag || real.label),
        place: fake ? findWrongPlace(real.place) : real.place,
        time: fake ? times[Math.floor(Math.random() * times.length)] : (real.time2 || '最近'),
        act: acts[Math.floor(Math.random() * acts.length)]
      };
      var persona = femaleTarget ? (BOARD_PERSONA_PAIR_REV[x.bro.persona] || '闷骚') : x.sis.persona;
      return {
        delay: 4 + Math.random() * 68,
        c: {
          who: femaleTarget ? x.bro.name : x.sis.name,
          gender: femaleTarget ? 'male' : undefined,
          anonymous: Math.random() < 0.5,
          persona: femaleTarget ? x.bro.persona : x.sis.persona,
          text: postCommentLine('miss', x.tone, persona, vars)
        }
      };
    });
    /* 目标同性别的人来认领 / 放假线索：找男生→兄弟，找女生→姐妹 */
    var wants = [];
    if (npc) {
      try { wants = (femaleTarget ? brotherTraits(npc) : boardTraits(npc)) || []; } catch (e) { }
    }
    if (!wants.length && real.tag) wants = [real.tag];
    return out.concat(femaleTarget
      ? femaleClueItems(s, wants, npc, out.length)
      : maleClueItems(s, wants, npc, out.length));
  }

//__U115 findPublish__
  function findPublish(root, s, d) {
    var fa = findPostAuthor(s);
    d.error = '';
    if (!d.type) { log('先选帖子类型。'); return; }
    boardEnsure(s);
    if (d.type === '寻人') {
      if (!d.clueId) {
        d.error = '先上传一条线索。';
        S._findDraft = d;
        log(d.error);
        renderFindCompose(root, s);
        return;
      }
      var clue = s.find.clues.filter(function (c) { return c.id === d.clueId; })[0];
      var pid = 'm' + Date.now();
      if (clue) clue.usedPost = pid;
      var qitems = buildMissItems(s, clue);
      var qpost = {
        id: pid, type: '寻人', author: fa.author, authorGender: 'female', anonymous: fa.anonymous, title: d.title || '找人：求线索', body: d.body,
        clueId: d.clueId, targetName: clue ? clue.npcId : '', targetTag: clue ? clue.tags : '',
        player: true, createdAt: gameHours(), nextCommentAt: null, comments: []
      };
      scheduleFindComments(qpost, qitems);
      s.find.posts.unshift(qpost);
    } else {
      var wants = (d.wantTags || []).filter(Boolean);
      if (!wants.length) { log('先选至少一个特征。'); return; }
      var extras = (d.extraCats || []).filter(Boolean);
      if (!(S.loaded && S.loaded.succ)) extras = [];
      var cost = (wants.length + extras.length) * 1000;
      var target = pcAskTarget(s, wants, extras);
      if (!target) {
        var noTarget = '没有同时满足这些条件的人：换一两个条件，或者先去认识更多人。';
        d.error = noTarget;
        S._findDraft = d;
        log(noTarget);
        renderFindCompose(root, s);
        return;
      }
      if ((V().pcmoney || 0) < cost) {
        var msg = '钱不够：找到匹配的人需要 ¥' + cost + '，你现在只有 ¥' + (Number(V().pcmoney) || 0) + '。';
        d.error = msg;
        S._findDraft = d;
        log(msg);
        renderFindCompose(root, s);
        return;
      }
      V().pcmoney = (Number(V().pcmoney) || 0) - cost;
      var cpost = {
        id: 'm' + Date.now(), type: '求屌', author: fa.author, authorGender: 'female', anonymous: fa.anonymous,
        title: d.title || '重金求屌：求个推荐', body: d.body,
        paid: true, accepted: false, solved: false, player: true,
        targetName: target ? target.name : '', targetGender: 'male',
        targetTag: wants.length ? turnonLabel(wants[0]) : '',
        wantTags: wants, extraCats: extras, noMatch: false,
        createdAt: gameHours(), nextCommentAt: null, comments: []
      };
      /* 走到这里一定有匹配对象：生成评论，正常收费。 */
      var cauthor = { name: fa.author, persona: '闷骚' };
      var citems = buildAskComments(s, cpost, cauthor);
      scheduleFindComments(cpost, citems);
      s.find.posts.unshift(cpost);
    }
    S._findCompose = false;
    S._findPost = s.find.posts[0].id;
    renderFindHome(root, s);
  }

//__U116 renderFindPost__
  function renderFindPost(root, s) {
    var p = (s.find.posts || []).filter(function (x) { return x.id === S._findPost; })[0];
    if (!p) { S._findPost = null; renderFindHome(root, s); return; }
    var clueFound = !!p.clueFound;
    if (!clueFound && p.clueId) {
      clueFound = (s.find.clues || []).some(function (c) { return c.id === p.clueId && c.status === 'found'; });
    }
    root.innerHTML = '';
    var anon = p.authorGender === 'male' ? '匿名兄弟' : '匿名姐妹';
    var author = p.anonymous ? anon : (p.player ? '你' : displayPersonName(p.author || '你'));
    var avatarName = p.player ? 'PC' : author;
    var awards = findAwardChips(p.player ? 'PC' : p.author, p.player, p.anonymous);
    var h = '<button class="ccc-btn ccc-find-back" id="findBack">‹ 返回 3C 吧</button>' +
      '<div class="ccc-find-detail">' +
      '<div class="ccc-find-detail-title">' + escHtml(p.title) + '</div>' +
      '<div class="ccc-find-detail-meta"><span class="ccc-find-type' + (p.type === '寻人' ? ' seek' : '') + '">' +
        findPostTypeLabel(p) + '</span><span>' + findPostTimeText(p) + '</span><span>·</span>' +
        '<span>' + ((p.comments || []).length) + ' 条回复</span>' +
        (((p.type === '求屌' && p.accepted) || (p.type === '寻人' && clueFound)) && !p.solved ? '<button class="ccc-btn ccc-find-solvedbtn" id="findSolved">已解决</button>' : '') +
      '</div>' +
      '<div class="ccc-find-author-block">' + findAvatarBlock(avatarName, 46, p.player, p.anonymous) +
        '<div class="ccc-find-author-main"><div class="ccc-find-author-line"><b>' + escHtml(author) + '</b>' +
          '<span>' + findPostTimeText(p) + '</span></div>' +
          '<div class="ccc-find-awards">' + awards + '</div></div></div>' +
      '<div class="ccc-find-detail-body">' + escHtml(p.player ? (p.body || '') : findTextClean(p.body || '', p)) + '</div>' +
      (p.solved ? '<div class="ccc-find-solved">✓ 已解决 · 评论已关闭</div>' : '') +
      '<div class="ccc-find-cmt-head-row"><b>全部回复</b><span>' + ((p.comments || []).length) + ' 条</span></div>' +
      '<div class="ccc-find-cmt-list">';
    (p.comments || []).forEach(function (c, i) {
      var who = postCommentWho(c);
      var maleCls = c.gender === 'male' ? ' ccc-find-cmt-male' : '';
      h += '<div class="ccc-find-cmt' + maleCls + '">' +
        '<div class="ccc-find-cmt-ava">' + findAvatarBlock(who, 34, false, !!c.anonymous) + '</div>' +
        '<div class="ccc-find-cmt-main">' +
          '<div class="ccc-find-cmt-head"><span class="who">' + escHtml(who) + '</span>' +
            (c.gender === 'male' ? '<span class="ccc-find-gender m">♂</span>' : '') +
            '<span class="floor">#' + (i + 1) + '</span>' +
            '<span class="ccc-find-cmt-time">' + findCommentTimeText(p, c, i) + '</span>' +
            (c.truth === true ? '<span class="mark ok">✓ 真</span>' : (c.truth === false ? '<span class="mark no">✗ 假</span>' : '')) +
          '</div>' +
          '<div class="ccc-find-awards">' + findAwardChips(c.who, false, !!c.anonymous) + '</div>' +
          '<div class="ccc-find-cmt-text">' + escHtml(c.who === 'PC' ? c.text : findTextClean(c.text, p)) + '</div>';
      if (c.attach) {
        if (c.attach.fake) {
          if (c.fakeTried) h += '<div class="ccc-find-note" style="color:#c9a2b4">这条附件对不上，没有可用线索。</div>';
          else h += '<button class="ccc-btn" data-fake="' + i + '">查看附件</button>';
        } else if (p.player) {
          h += '<button class="ccc-btn" data-expand="' + i + '">' + (c.expanded ? '收起附件' : '查看附件') + '</button>';
          if (c.expanded) {
            h += '<div class="ccc-find-attachclip"><b>附件：' + escHtml(c.attach.label) + '</b><br>' +
              '<span>' + escHtml(formatFindDate(c.attach.date)) + ' · ' + escHtml(c.attach.place) + '</span><br>' +
              '<button class="ccc-btn" data-accept="' + i + '">接受附件</button></div>';
          }
        } else if (c.attach.claimable === false) {
          /* NPC 之间传的附件：主角可以点开看，但只能选「不感兴趣」。 */
          if (c.attachDismissed) {
            h += '<div class="ccc-find-note">不感兴趣。</div>';
          } else {
            h += '<button class="ccc-btn" data-expand="' + i + '">' + (c.expanded ? '收起附件' : '查看附件') + '</button>';
            if (c.expanded) {
              h += '<div class="ccc-find-attachclip"><b>附件：' + escHtml(c.attach.label) + '</b><br>' +
                '<span>' + escHtml(formatFindDate(c.attach.date)) + ' · ' + escHtml(c.attach.place) + '</span><br>' +
                '<button class="ccc-btn" data-nope="' + i + '">不感兴趣</button></div>';
            }
          }
        } else {
          h += '<div class="ccc-find-note">这是别人的帖子，附件无法领取。</div>';
        }
      }
      h += '</div></div>';
    });
    h += '</div></div>';
    root.innerHTML = h;
    var backBtn = root.querySelector('#findBack');
    if (backBtn) backBtn.onclick = function () { S._findPost = null; renderFindHome(root, s); };
    var sv = root.querySelector('#findSolved');
    if (sv) sv.onclick = function () { p.solved = true; p.pending = null; renderFindPost(root, s); };
    Array.prototype.forEach.call(root.querySelectorAll('[data-expand]'), function (b) {
      b.onclick = function () { var c = p.comments[Number(b.getAttribute('data-expand'))]; c.expanded = !c.expanded; renderFindPost(root, s); };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-fake]'), function (b) {
      b.onclick = function () {
        var c = p.comments[Number(b.getAttribute('data-fake'))];
        if (!c) return;
        c.fakeTried = true;
        renderFindPost(root, s);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-accept]'), function (b) {
      b.onclick = function () {
        var c = p.comments[Number(b.getAttribute('data-accept'))];
        if (!p.player || !c || !c.attach || c.attach.fake) return;
        var clue = c.attach;
        if (!(s.find.clues || []).some(function (x) { return x.npcId === clue.npcId; })) s.find.clues.push(clue);
        c.attach = null;
        c.expanded = false;
        c.text = '附件已接收。';
        p.accepted = true;
        p.attachUsed = true;
        p.attachShown = true;
        renderFindPost(root, s);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-nope]'), function (b) {
      b.onclick = function () {
        var c = p.comments[Number(b.getAttribute('data-nope'))];
        if (!c) return;
        c.attachDismissed = true;
        c.expanded = false;
        renderFindPost(root, s);
      };
    });
  }

//__U117 pickSisters__
  function pickSisters(sisters, n) {
    var arr = (sisters || []).slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr.slice(0, n);
  }

//__U118 findClueForNpc__
  function findClueForNpc(name) {
    var s = ensureState();
    var list = (s.find.clues || []).filter(function (c) {
      return c.npcId === name && (c.status === 'searching' || c.status === 'found');
    });
    return list.length ? list[0] : null;
  }

//__U119 discoverClue__
  function discoverClue(clue, name) {
    if (!clue || clue.status !== 'searching') return;
    var s = ensureState();
    clue.status = 'found';
    clue.foundDay = V().gameday || 0;
    clue.discoveredAt = gameHours();
    clue.discoveredUntil = clue.discoveredAt + 12;
    try { setup.people.become_known(name); } catch (e) { }
    var label = name;
    try { label = setup.people.get_display_name(name) || name; } catch (e) { }
    try { log('你发现了线索里的人：' + label + '。'); } catch (e) { }
    (s.find.posts || []).forEach(function (p) {
      if (p.type === '寻人' && p.clueId === clue.id) p.clueFound = true;
    });
  }

//__U120 updateNpcDiscover__
  function updateNpcDiscover() {
    var btn = document.getElementById('ccc-npc-discover');
    if (!btn) return;
    var name = V().npctodisplay || V().eventnpc;
    if (name && typeof name === 'object') name = name.person;
    var clue = findClueForNpc(name);
    if (!clue) {
      if (btn.parentNode) btn.parentNode.removeChild(btn);
      return;
    }
    if (clue.status === 'found' && clue.discoveredUntil && gameHours() >= clue.discoveredUntil) {
      if (btn.parentNode) btn.parentNode.removeChild(btn);
      return;
    }
    if (clue.status === 'found' && clue.discoveredUntil && gameHours() < clue.discoveredUntil) {
      if (btn.textContent !== '已发现') btn.textContent = '已发现';
      if (!btn.disabled) btn.disabled = true;
    }
  }

//__U121 boardTick__
  var BOARD_COMMENT_CAP = 30;

  function trimBoardComments(e, cap) {
    if (!e || !Array.isArray(e.comments)) return;
    var max = cap || BOARD_COMMENT_CAP;
    if (e.comments.length > max) e.comments.splice(0, e.comments.length - max);
  }

  function boardTick(s) {
    if (!s.board || !Array.isArray(s.board.entries)) return;
    var day = V().gameday || 0;
    if (s.board._cccTickDay === day) return;
    s.board._cccTickDay = day;
    boardSistersNominate(s);
    s.board.entries.forEach(function (e) {
      if (!Array.isArray(e.comments)) e.comments = [];
      boardComment(s, e);
      trimBoardComments(e);
    });
  }

//__U122 maybeCleanFindPosts__
  function maybeCleanFindPosts(s) {
    var now = gameHours();
    var cutoff = POST_CLEAN_DAYS * 24;
    var removed = {};
    var before = (s.find.posts || []).length;
    s.find.posts = (s.find.posts || []).filter(function (p) {
      if (!p) return false;
      var at = Number(p.createdAt);
      if (!isFinite(at)) {
        var createdDay = Number(p.createdDay);
        at = isFinite(createdDay) ? createdDay * 24 : now;
      }
      if (now - at >= cutoff) {
        removed[p.id] = true;
        return false;
      }
      return true;
    });
    if (s.find.posts.length === before) return false;
    /* 只清掉被这批发帖带走的线索；别人的线索和已找到的都留着。 */
    s.find.clues = (s.find.clues || []).filter(function (c) {
      return !removed[c.usedPost];
    });
    if (S._findPost && removed[S._findPost]) { S._findPost = null; S._findCompose = false; }
    return true;
  }

//__U123 postClueOf__
  function postClueOf(p) {
    if (!p) return null;
    if (p.pcClue) return p.pcClue;
    if (p.targetPc) {
      /* 旧存档的 PC_SEEK 帖没有 pcClue：按已记录的目击补一条，供通用评论取变量。 */
      p.pcClue = {
        id: 'pcclue' + (p.id || ''),
        npcId: 'PC',
        label: p.targetTag || '',
        tags: p.targetTag || '',
        place: p.seenPlace || '',
        date: p.seenAt != null ? hourBucketOf(Number(p.seenAt)) : '',
        status: 'searching'
      };
      return p.pcClue;
    }
    if (!p.clueId) return null;
    var list = (ensureState().find.clues || []).filter(function (c) { return c.id === p.clueId; });
    return list[0] || null;
  }

//__U124 postTargetNameOf__
  function postTargetNameOf(p) {
    if (!p) return '';
    if (p.targetName) return p.targetName;
    if (p.npcId) return p.npcId;
    var c = postClueOf(p);
    return c ? c.npcId : '';
  }

//__U125 postCommentVarsFor__
  function postCommentVarsFor(p) {
    var acts = ['在图书馆看书', '在食堂吃饭', '在健身房练', '在教学楼上课', '在操场跑步', '在宿舍楼下等人'];
    var times = ['凌晨', '上午', '下午', '晚上', '深夜'];
    var clue = postClueOf(p);
    if (clue) {
      var real = findMissingVars(clue);
      var fake = Math.random() < 0.5;
      if (fake) {
        var fakeKeys = p.authorGender === 'male' ? BROTHER_KEYS : BOARD_KEYS;
        return {
          label: turnonLabel(fakeKeys[Math.floor(Math.random() * fakeKeys.length)]),
          tag: turnonLabel(fakeKeys[Math.floor(Math.random() * fakeKeys.length)]),
          place: findWrongPlace(real.place),
          time: times[Math.floor(Math.random() * times.length)],
          act: acts[Math.floor(Math.random() * acts.length)]
        };
      }
      return {
        label: real.tag || real.label,
        tag: real.tag || real.label,
        place: real.place,
        time: real.time2 || '最近',
        act: acts[Math.floor(Math.random() * acts.length)]
      };
    }
    var name = postTargetNameOf(p);
    var place = '';
    try { place = findNpcPlace(name) || ''; } catch (e) { }
    return {
      label: p.targetTag || '这种',
      tag: p.targetTag || '这种',
      place: place || '那边',
      time: '最近',
      act: acts[Math.floor(Math.random() * acts.length)]
    };
  }

//__U126 makePostAttachPlan__
  function makePostAttachPlan() {
    var at = 1 + Math.floor(Math.random() * 20);
    var fakes = [];
    var guard = 0;
    while (fakes.length < 2 && guard < 60) {
      guard++;
      var idx = 1 + Math.floor(Math.random() * POST_COMMENT_MAX);
      if (idx === at || fakes.indexOf(idx) >= 0) continue;
      fakes.push(idx);
    }
    return { at: at, fakes: fakes };
  }

//__U127 applyPostAttachments__
  function applyPostAttachments(p) {
    if (!p || !p.player || p.type !== '求屌' || p.attachUsed || !Array.isArray(p.comments)) return;
    var comments = p.comments;
    if (Array.isArray(p.fakeAttachAt)) {
      p.fakeAttachAt.forEach(function (idx) {
        if (idx >= 1 && idx <= comments.length && !comments[idx - 1].attach) {
          comments[idx - 1].attach = { fake: true, claimable: false };
        }
      });
    }
    if (!p.attachShown && !p.attachUsed && p.attachAt >= 1 && p.attachAt <= comments.length) {
      var c = comments[p.attachAt - 1];
      if (c) {
        c.attach = p.attachClue || { fake: true, claimable: false };
        p.attachShown = true;
      }
    }
  }

//__U127a addMissComment__
  /* 寻人帖的自动补评论：按目标性别取人。
   * 25% 目标同性别的人来认领 / 放假的线索；其余由目标的异性给真/假线索。 */
  function addMissComment(s, p) {
    if (!p || !Array.isArray(p.comments) || p.comments.length >= POST_COMMENT_MAX) return false;
    var femaleTarget = postTargetGender(p) === 'female';
    var targetName = postTargetNameOf(p);
    var vars = postCommentVarsFor(p);
    var c = null;

    if (Math.random() < 0.25) {
      if (femaleTarget) {
        var sis = postCommenter(s, 'female', p.author);
        if (sis) {
          var fkind = Math.random() < 0.5 ? 'claim' : 'fake';
          var fmp = POST_PERSONA_MAP[sis.persona] || '闷骚';
          c = {
            who: sis.name, persona: sis.persona, anonymous: Math.random() < 0.45,
            text: mirrorMissText(malePostCommentLine(fkind, fmp))
          };
        }
      } else {
        var bro = postCommenter(s, 'male', p.author);
        if (bro) {
          var mkind = Math.random() < 0.5 ? 'claim' : 'fake';
          c = {
            who: bro.name, gender: 'male', persona: bro.persona, anonymous: Math.random() < 0.45,
            text: malePostCommentLine(mkind, bro.persona)
          };
        }
      }
    }

    if (!c) {
      var people = femaleTarget
        ? findBrotherCommenters(s, targetName, p.author)
        : (function () {
          var list = [];
          try { list = findPostCommenters(s, targetName) || []; } catch (e) { list = []; }
          return list.filter(function (x) { return x && x.sis && x.sis.name !== p.author; });
        })();
      if (!people.length) {
        people = femaleTarget
          ? fallbackBrothers(s, 1, p.author)
          : fallbackPosters(s, 1).filter(function (x) { return x.sis.name !== p.author; });
      }
      var pick = people.length ? people[Math.floor(Math.random() * people.length)] : null;
      if (!pick) return false;
      var fPersona = femaleTarget ? (BOARD_PERSONA_PAIR_REV[pick.bro.persona] || '闷骚') : pick.sis.persona;
      c = {
        who: femaleTarget ? pick.bro.name : pick.sis.name,
        gender: femaleTarget ? 'male' : undefined,
        persona: femaleTarget ? pick.bro.persona : pick.sis.persona,
        anonymous: Math.random() < 0.45,
        text: postCommentLine('miss', pick.tone || 'praise', fPersona, vars)
      };
    }
    if (!c || !c.text) return false;
    if (c.at == null) c.at = gameHours();
    p.comments.push(c);
    applyPostAttachments(p);
    return true;
  }

//__U128 addAutoPostComment__
  function addAutoPostComment(s, p) {
    if (!p || !Array.isArray(p.comments) || p.comments.length >= POST_COMMENT_MAX) return false;
    /* NPC 求屌 / 求逼，以及用了模板的主角求屌：按 wantTags 随机补一条正/反评论。 */
    if ((p.type === '求屌' || p.type === '求逼') &&
      (p.npc || (p.wantTags && p.wantTags.length))) return addAskComment(s, p);
    /* 寻人帖：按目标性别选人（男找女 / 女找男同一套机制）。 */
    if (p.type === '寻人') return addMissComment(s, p);
    var targetName = postTargetNameOf(p);
    var vars = postCommentVarsFor(p);
    var c = null;

    if (p.authorGender === 'male') {
      if (Math.random() < 0.25) {
        var m = postCommenter(s, 'male', p.author);
        if (m) {
          c = {
            who: m.name, gender: 'male', persona: m.persona, anonymous: Math.random() < 0.45,
            text: postReplyTodo('male', m.persona, Math.random() < 0.6 ? 'like' : 'dislike')
          };
        }
      }
      if (!c) {
        var f = postCommenter(s, 'female', p.author);
        if (f) {
          c = {
            who: f.name, persona: f.persona, anonymous: Math.random() < 0.45,
            text: postReplyTodo('female', f.persona, Math.random() < 0.7 ? 'like' : 'dislike')
          };
        }
      }
      if (!c) return false;
    } else {
      if (Math.random() < 0.25) {
        var bro = postCommenter(s, 'male', p.author);
        if (bro) {
          var intent = Math.random() < 0.6 ? 'self' : 'heckle';
          c = {
            who: bro.name, gender: 'male', persona: bro.persona, anonymous: Math.random() < 0.45,
            text: malePostCommentLine(intent, bro.persona)
          };
        }
      }
      if (!c) {
        var people = [];
        try { people = findPostCommenters(s, targetName, p.wantTags || null) || []; } catch (e) { people = []; }
        people = people.filter(function (x) { return x && x.sis && x.sis.name !== p.author; });
        if (!people.length) {
          people = fallbackPosters(s, 1).filter(function (x) { return x.sis.name !== p.author; });
        }
        var pick = people.length ? people[Math.floor(Math.random() * people.length)] : null;
        if (!pick) return false;
        c = {
          who: pick.sis.name, persona: pick.sis.persona, anonymous: Math.random() < 0.45,
          text: postCommentLine('ask', pick.tone || 'praise', pick.sis.persona, { label: vars.label || '这种' })
        };
      }
    }
    if (!c || !c.text) return false;
    if (c.at == null) c.at = gameHours();
    p.comments.push(c);
    applyPostAttachments(p);
    return true;
  }

//__U129 postTick__
  function postTick(s) {
    maybeCleanFindPosts(s);
    var now = gameHours();
    (s.find.posts || []).forEach(function (p) {
      if (p.solved) return;
      if (!Array.isArray(p.comments)) p.comments = [];
      if (p.comments.length > POST_COMMENT_MAX) p.comments = p.comments.slice(0, POST_COMMENT_MAX);
      var hadPending = !!(Array.isArray(p.pending) && p.pending.length);
      flushFindComments(p);
      if (Array.isArray(p.pending) && p.pending.length) return;
      if (p.comments.length >= POST_COMMENT_MAX) return;
      if (hadPending) { p.nextCommentAt = now + POST_COMMENT_GAP_H; return; }
      if (p.nextCommentAt == null || !isFinite(p.nextCommentAt)) {
        p.nextCommentAt = now + POST_COMMENT_GAP_H;
        return;
      }
      var guard = 0;
      while (p.comments.length < POST_COMMENT_MAX && now >= p.nextCommentAt && guard < POST_COMMENT_MAX) {
        guard++;
        if (!addAutoPostComment(s, p)) {
          p.nextCommentAt = now + POST_COMMENT_GAP_H;
          break;
        }
        p.nextCommentAt = Number(p.nextCommentAt) + POST_COMMENT_GAP_H;
      }
    });
    try { maybeSpawnNpcPost(s); } catch (e) { console.error('[CCC] npc post spawn', e); }
    try { maybeSpawnPcSeek(s); } catch (e) { console.error('[CCC] pc seek spawn', e); }
  }

//__U130 POST_NPC_MAX__
  var POST_NPC_MAX = 24;

//__U131 POST_NPC_PER_WEEK__
  var POST_NPC_PER_WEEK = 2;

//__U132 POST_NPC_WEEK_H__
  var POST_NPC_WEEK_H = 7 * 24;

//__U133 POST_SPAWN_GAP_H__
  var POST_SPAWN_GAP_H = 6;

//__U134 postRoster__
  function postRoster(s, gender, tasteOnly) {
    try {
      var list;
      if (gender === 'female') {
        boardEnsure(s);
        list = (s.board.sisters || []).filter(postSisterIsFemale);
      } else {
        broEnsure(s);
        list = (s.bro.brothers || []).filter(postBrotherIsMale);
      }
      if (tasteOnly) {
        list = list.filter(function (x) { return x.taste; });
      }
      return list;
    } catch (e) { console.error('[CCC] postRoster', e); return []; }
  }

//__U135 postPick__
  function postPick(arr) {
    return arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : null;
  }

//__U136 postLogOk__
  function postLogOk(s, name, now) {
    var log = s.find.postLog || (s.find.postLog = {});
    var arr = (log[name] || []).filter(function (h) { return now - h < POST_NPC_WEEK_H; });
    log[name] = arr;
    return arr.length < POST_NPC_PER_WEEK;
  }

//__U137 postMarkLog__
  function postMarkLog(s, name, now) {
    var log = s.find.postLog || (s.find.postLog = {});
    if (!log[name]) log[name] = [];
    log[name].push(now);
  }

//__U138 postTrim__
  function postTrim(s) {
    var posts = s.find.posts || [];
    var n = posts.filter(function (p) { return p.npc; }).length;
    while (n > POST_NPC_MAX) {
      var idx = -1;
      for (var i = posts.length - 1; i >= 0; i--) {
        if (posts[i].npc) { idx = i; break; }
      }
      if (idx < 0) break;
      posts.splice(idx, 1);
      n--;
    }
  }

//__U139 postTargetInfo__
  function postTargetInfo(name, focusTag) {
    var tag = focusTag || '';
    if (!tag) {
      try {
        var traits = strictGender(name) === 'male' ? boardTraits(name) : brotherTraits(name);
        tag = (traits || [])[0] || '';
      } catch (e) { }
    }
    var place = '';
    try { place = findNpcPlace(name) || ''; } catch (e) { }
    var time = '';
    try { time = findTimeHint() || ''; } catch (e) { }
    return {
      name: name,
      tag: tag,
      place: place || postPick(FIND_PLACES) || '图书馆三楼',
      time: time || postPick(['凌晨', '上午', '下午', '晚上', '深夜']) || '晚上'
    };
  }

//__U140 postReplyTodo__
  function postReplyTodo(side, persona, tone, vars, miss) {
    var table = side === 'female'
      ? (miss ? POST_REPLY_TODO_FEMALE_MISS : POST_REPLY_TODO_FEMALE)
      : POST_REPLY_TODO_MALE;
    var set = table[tone] && table[tone][persona];
    var line = postPick(set) || ('【占位】' + (side === 'female' ? '女评男帖' : '男评男帖') + '：文案待写');
    if (vars) {
      line = String(line).replace(/\{(\w+)\}/g, function (m, k) {
        return vars[k] != null ? String(vars[k]) : '';
      });
    }
    return line;
  }

//__U141 postMatchTarget__
  function postMatchTarget(s, gender, author) {
    var targetGender = gender === 'female' ? 'male' : 'female';
    var pool = postRoster(s, targetGender).filter(function (t) { return t.name !== author.name; });
    var out = [];
    pool.forEach(function (t) {
      var traits = [];
      try { traits = (gender === 'female' ? boardTraits(t.name) : brotherTraits(t.name)) || []; } catch (e) { }
      var likes = author.likes || [];
      var dislikes = author.dislikes || [];
      if (traits.some(function (k) { return dislikes.indexOf(k) >= 0; })) return;
      var hit = traits.filter(function (k) { return likes.indexOf(k) >= 0; });
      if (hit.length) {
        out.push({ npc: t, tag: hit[Math.floor(Math.random() * hit.length)], likes: hit.length });
      }
    });
    return out;
  }

//__U142 postPickMatch__
  function postPickMatch(matches) {
    if (!matches || !matches.length) return null;
    var total = 0;
    var weighted = matches.map(function (m) {
      var w = m.likes >= 3 ? 1 : (m.likes === 2 ? 0.75 : 0.25);
      total += w;
      return { m: m, w: w };
    });
    var r = Math.random() * total;
    for (var i = 0; i < weighted.length; i++) {
      r -= weighted[i].w;
      if (r <= 0) return weighted[i].m;
    }
    return matches[matches.length - 1];
  }

//__U143 postCommenter__
  function postCommenter(s, gender, exclude) {
    var pool = postRoster(s, gender).filter(function (x) {
      return x && x.name && x.name !== exclude;
    });
    return postPick(pool);
  }

//__U144 buildNpcPostComments__
  function buildNpcPostComments(s, post, author, target, kind) {
    if (kind === 'miss') {
      if (post.authorGender === 'female') return buildFemaleMissComments(s, post, author, target);
      return buildMaleMissComments(s, post, author, target);
    }
    /* NPC 求屌 / 求逼：按 post.wantTags 由两边（同性评价 + 异性自荐）逐条回。 */
    if (post.npc || (post.wantTags && post.wantTags.length)) return buildAskComments(s, post, author);
    if (post.authorGender === 'female') return buildFemaleAskComments(s, post, author, target);
    return buildMaleAskComments(s, post, author, target);
  }

//__U145 buildFemaleAskComments__
  function buildFemaleAskComments(s, post, author, target) {
    /* NPC 求屌帖只看 post.wantTags（不指向具体人）；PC 求屌帖还带着隐藏目标。 */
    var traits = [];
    if (post && Array.isArray(post.wantTags) && post.wantTags.length) {
      traits = post.wantTags.slice();
    } else if (target) {
      try { traits = boardTraits(target.name) || []; } catch (e) { }
    }
    var targetName = target ? target.name : '';
    var people = findPostCommenters(s, targetName, traits).filter(function (x) {
      return x.sis.name !== author.name;
    });
    if (!people.length) {
      people = fallbackPosters(s, 2).filter(function (x) { return x.sis.name !== author.name; });
    }
    var items = [];
    pickN(people, 2).forEach(function (x) {
      var key = x.key || traits[0] || '';
      items.push({
        delay: 4 + Math.random() * 66,
        c: {
          who: x.sis.name, persona: x.sis.persona, anonymous: Math.random() < 0.45,
          text: postCommentLine('ask', x.tone, x.sis.persona, { label: turnonLabel(key) })
        }
      });
    });
    return items.concat(maleCommentItems(s, traits, targetName, 1));
  }

//__U146 buildMaleAskComments__
  function buildMaleAskComments(s, post, author, target) {
    var items = [];
    function add(c) { items.push({ delay: 4 + Math.random() * 66, c: c }); }
    for (var i = 0; i < 2; i++) {
      var f = postCommenter(s, 'female', author.name);
      if (!f) break;
      add({
        who: f.name, persona: f.persona, anonymous: Math.random() < 0.45,
        text: postReplyTodo('female', f.persona, Math.random() < 0.7 ? 'like' : 'dislike')
      });
    }
    var m = postCommenter(s, 'male', author.name);
    if (m) {
      add({
        who: m.name, gender: 'male', persona: m.persona, anonymous: Math.random() < 0.45,
        text: postReplyTodo('male', m.persona, Math.random() < 0.6 ? 'like' : 'dislike')
      });
    }
    return items;
  }

//__U147 buildFemaleMissComments__
  function buildFemaleMissComments(s, post, author, target) {
    var clue = {
      id: 'npcclue' + post.id,
      npcId: target.name,
      label: turnonLabel(target.tag),
      place: target.place,
      date: target.time,
      tags: turnonLabel(target.tag),
      status: 'searching'
    };
    var items = [];
    try { items = buildMissItems(s, clue, 'male') || []; } catch (e) { items = []; }
    return items.filter(function (it) { return it && it.c && it.c.who !== author.name; });
  }

//__U148 buildMaleMissComments__
  /* 男作者找女生：和女作者找男生走同一套线索机制，只是目标性别翻过来。
   * 男评（线索）→ 兄弟；女评（claim/fake）→ 姐妹，文案用男库同一句、只翻人称。 */
  function buildMaleMissComments(s, post, author, target) {
    var clue = {
      id: 'npcclue' + post.id,
      npcId: target.name,
      label: turnonLabel(target.tag),
      place: target.place,
      date: target.time,
      tags: turnonLabel(target.tag),
      status: 'searching'
    };
    var items = [];
    try { items = buildMissItems(s, clue, 'female') || []; } catch (e) { items = []; }
    return items.filter(function (it) { return it && it.c && it.c.who !== author.name; });
  }

//__U149 spawnNpcPost__
  function spawnNpcPost(s, opts) {
    opts = opts || {};
    try {
      var now = gameHours();
      if (!opts.force && s.find.lastNpcPost != null && now - s.find.lastNpcPost < POST_SPAWN_GAP_H) return null;
      var gender = opts.gender || (Math.random() < 0.5 ? 'female' : 'male');
      var kind = opts.kind || (Math.random() < 0.3 ? 'miss' : 'ask');
      var authors = postRoster(s, gender, true);
      var author = null;
      if (opts.author) {
        author = authors.filter(function (a) { return a.name === opts.author; })[0] || null;
        if (!author || !postLogOk(s, author.name, now)) return null;
      } else {
        var eligible = authors.filter(function (a) { return postLogOk(s, a.name, now); });
        if (!eligible.length && !opts.gender) {
          gender = gender === 'female' ? 'male' : 'female';
          authors = postRoster(s, gender, true);
          eligible = authors.filter(function (a) { return postLogOk(s, a.name, now); });
        }
        author = postPick(eligible);
      }
      if (!author) return null;
      var targetGender = gender === 'female' ? 'male' : 'female';
      var targetNpc = null;
      var focusTag = '';
      var wantTags = null;
      if (kind === 'miss') {
        var matches = postMatchTarget(s, gender, author);
        if (!matches.length) {
          if (!opts.force) return null;   /* 0.81.1：没有符合她 15 好恶的目标就不发 */
          targetNpc = postPick(postRoster(s, targetGender).filter(function (t) { return t.name !== author.name; }));
          focusTag = (author.likes || [])[0] || '';
        } else {
          var mt = postPickMatch(matches);
          targetNpc = mt.npc;
          focusTag = mt.tag;
        }
      } else {
        /* 求屌 / 求逼：只看发帖人自己的好恶，不挑具体目标——她 / 他也不确定有没有这种人。 */
        wantTags = pickAskTraits(author, targetGender);
        focusTag = wantTags[0] || '';
      }
      var target = null;
      if (kind === 'miss') {
        if (!targetNpc) return null;
        target = postTargetInfo(targetNpc.name, focusTag);
      }
      var tpl;
      if (kind === 'miss') {
        tpl = missTemplate(gender, focusTag || target.tag, author.persona, Math.floor(Math.random() * 2));
      } else {
        tpl = askPostTemplate(gender, author.persona, Math.floor(Math.random() * 2));
      }
      if (!tpl) return null;
      var tvars = {
        label: turnonLabel(focusTag || (target ? target.tag : '')) || (kind === 'miss' ? '那个人' : '这种'),
        traits: joinTraits((wantTags || []).map(turnonLabel)),
        place: target ? target.place : '',
        time: target ? target.time : '',
        name: target ? target.name : ''
      };
      function fillTpl(str) {
        return String(str).replace(/\{(\w+)\}/g, function (m, k) {
          return tvars[k] != null ? String(tvars[k]) : '';
        });
      }
      var type = kind === 'ask' ? (gender === 'female' ? '求屌' : '求逼') : '寻人';
      var post = {
        id: 'npc' + (++s.find.npcSeq),
        type: type, author: author.name, authorGender: gender,
        targetGender: targetGender, anonymous: Math.random() < 0.35,
        persona: author.persona, npc: true, player: false, nextCommentAt: null,
        createdDay: Number(V().gameday) || 0, createdAt: now,
        title: fillTpl(tpl.title), body: fillTpl(tpl.body),
        wantTags: wantTags ? wantTags.slice() : [],
        targetName: target ? target.name : '',
        targetTag: wantTags && wantTags.length ? turnonLabel(wantTags[0]) : (target ? turnonLabel(focusTag || target.tag) : ''),
        focusTag: focusTag || (target ? target.tag : ''),
        comments: []
      };
      scheduleFindComments(post, buildNpcPostComments(s, post, author, target, kind));
      s.find.posts.unshift(post);
      s.find.lastNpcPost = now;
      postMarkLog(s, author.name, now);
      postTrim(s);
      return post;
    } catch (e) {
      console.error('[CCC] spawnNpcPost', e);
      return null;
    }
  }

//__U150 maybeSpawnNpcPost__
  function maybeSpawnNpcPost(s) {
    if (Math.random() > 0.55) return null;
    return spawnNpcPost(s);
  }

//__U150a pcSeek（PC 专属男性寻人帖，只做氛围）__
  /* 规则与文案见 docs/DESIGN-PC-SEEK-v1.md / docs/copy/pc-seek-templates.json。
   * 和通用 NPC 发帖完全独立：自己的目击记录、自己的冷却、自己的模板；
   * 帖子仍进同一个 s.find.posts 列表，所以首页 / 评论 / 15 天清帖都复用。 */
  var PC_SEEK_TTL_H = 48;            /* 目击记录有效期 */
  var PC_SEEK_GAP_H = 72;            /* 全服 3 天一条 */
  var PC_SEEK_SAME_AUTHOR_H = 30 * 24;
  var PC_SEEK_MAX = 12;              /* 环形缓冲上限 */
  var PC_SEEK_CHANCE = 0.25;

  var PC_SEEK_TEMPLATES = {
    clothed: {
      '闷骚': { title: '有几句话没敢说', body: '{time}在{place}，你穿{clothes}。我看了好几眼，最后还是没开口。有人认识吗？' },
      '直球': { title: '想认识你直说', body: '{time}在{place}，你穿{clothes}。我记住了，想认识你，看到回我。' },
      '舔狗': { title: '求一个联系方式', body: '{time}在{place}看到你，穿{clothes}，我当场愣住。知道很唐突，还是想认识你。' },
      '毒舌': { title: '谁认识这个人', body: '{time}在{place}，穿{clothes}那个，走路挺招摇。没别的事，就想知道是谁。' },
      '海王': { title: '找个眼熟的人', body: '{time}在{place}，你穿{clothes}。聊两句应该挺有意思，认识一下？' }
    },
    nude: {
      '闷骚': { title: '那天的我没敢看', body: '{time}在{place}，你没穿衣服，我愣了一下就走了。现在有点后悔，想认识你。' },
      '直球': { title: '找那个光着的', body: '{time}在{place}，你什么都没穿。我看到了，想认识你，认真的。' },
      '舔狗': { title: '我可能见过你', body: '{time}在{place}，你没穿衣服，我眼睛都不知道往哪放。能给个联系方式吗。' },
      '毒舌': { title: '胆子是真不小', body: '{time}在{place}，光着身子那个，胆子是真不小。我不评价，就想知道你是谁。' },
      '海王': { title: '这事有点意思', body: '{time}在{place}，你什么都没穿，还挺自在。这种人不多见，认识一下？' }
    }
  };

  function hourBucketOf(h) {
    var hour = ((Number(h) || 0) % 24 + 24) % 24;
    if (hour < 6) return '凌晨';
    if (hour < 12) return '上午';
    if (hour < 18) return '下午';
    if (hour < 22) return '晚上';
    return '深夜';
  }

  /* 取 PC 当时的穿着：只读衣服名字，不经过 display_outfit，
   * 所以脏污 / 血迹这些标记不会出现（0.84.x 决定：忽略脏污）。 */
  function pcOutfitSnapshot() {
    var pc = null, clothes = null;
    try { pc = V().pc; } catch (e) { pc = null; }
    if (!pc) return null;
    try { clothes = pc.clothes; } catch (e) { clothes = null; }
    if (!Array.isArray(clothes) || !clothes.length) return { nude: true, text: '' };
    var names = [];
    clothes.forEach(function (it) {
      var n = '';
      try { if (typeof pc.clothing_name === 'function') n = pc.clothing_name(it) || ''; } catch (e) { n = ''; }
      if (!n && it && typeof it === 'object') n = it.name || it.item || '';
      n = String(n)
        .replace(/<<[^>]*>>/g, '')
        .replace(/\b(stained|dirty|soiled|bloody)\b/gi, '')
        .replace(/脏(的|污)?|沾血/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (n) names.push(n);
    });
    if (!names.length) return null;
    var text = names.length === 1
      ? names[0]
      : names.slice(0, -1).join('、') + (/[\u4e00-\u9fa5]/.test(names.join('')) ? '和' : ' and ') + names[names.length - 1];
    if (Array.from(text).length > 30) text = Array.from(text).slice(0, 30).join('') + '等';
    return { nude: false, text: text };
  }

  function pcSeekPeopleHere() {
    var list = [];
    try { if (Array.isArray(V().peopleatlocation)) list = V().peopleatlocation.slice(); } catch (e) { list = []; }
    if (list.length) return list;
    try {
      var lb = (setup.get_location_block ? setup.get_location_block(V().location) : null);
      var arr = (setup.people_at_location ? setup.people_at_location(V().location, lb) : null);
      if (Array.isArray(arr)) list = arr.slice();
    } catch (e) { }
    return list;
  }

  function pcSeekPlaceHere() {
    try { return setup.get_location_name(V().location) || V().location || ''; } catch (e) { return String(V().location || ''); }
  }

  function pcSeekBrotherOf(s, name) {
    var list = (s && s.bro && Array.isArray(s.bro.brothers)) ? s.bro.brothers : [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].name === name) return list[i];
    return null;
  }

  /* passage 钩子：把「同地点 + 他喜欢她身上某一点」的男 NPC 记成一条目击。 */
  function pcSeekRecord() {
    try {
      var s = ensureState();
      var here = pcSeekPeopleHere();
      if (!here.length) return;
      var place = pcSeekPlaceHere();
      if (!place) return;
      var traits = [];
      try { traits = brotherTraits('PC') || []; } catch (e) { traits = []; }
      if (!traits.length) return;
      var outfit = pcOutfitSnapshot();
      if (!outfit) return;
      var now = gameHours();
      var list = (Array.isArray(s.pcSeen) ? s.pcSeen : []).filter(function (x) {
        return x && x.npc && now - (Number(x.at) || 0) < PC_SEEK_TTL_H;
      });
      here.forEach(function (name) {
        if (!name || name === 'PC') return;
        var male = false;
        try { male = brotherIsMale(name); } catch (e) { male = false; }
        if (!male) return;
        var bro = pcSeekBrotherOf(s, name);
        if (!bro) return;
        var hit = traits.filter(function (k) { return (bro.likes || []).indexOf(k) >= 0; });
        if (!hit.length) return;
        var dislike = traits.filter(function (k) { return (bro.dislikes || []).indexOf(k) >= 0; });
        var rec = list.filter(function (x) { return x.npc === name && x.place === place; })[0];
        if (rec) { rec.at = now; rec.nude = outfit.nude; rec.text = outfit.text; rec.tag = hit[0]; rec.dislikes = dislike; return; }
        list.push({ npc: name, place: place, at: now, nude: outfit.nude, text: outfit.text, tag: hit[0], dislikes: dislike, used: false });
      });
      if (list.length > PC_SEEK_MAX) list = list.slice(-PC_SEEK_MAX);
      s.pcSeen = list;
    } catch (e) { console.error('[CCC] pcSeekRecord', e); }
  }

  function pcSeekFill(str, vars) {
    return String(str || '').replace(/\{(\w+)\}/g, function (m, k) {
      return vars[k] != null ? String(vars[k]) : '';
    });
  }

  /* opts.force 只跳过随机概率，不跳过冷却（测试 / 调试用）。 */
  function maybeSpawnPcSeek(s, opts) {
    opts = opts || {};
    try {
      s = s || ensureState();
      var now = gameHours();
      var cand = (Array.isArray(s.pcSeen) ? s.pcSeen : []).filter(function (x) {
        return x && !x.used && now - (Number(x.at) || 0) < PC_SEEK_TTL_H;
      });
      if (!cand.length) return null;
      var log = s.pcSeekLog || (s.pcSeekLog = {});
      cand = cand.filter(function (x) {
        return log[x.npc] == null || now - log[x.npc] >= PC_SEEK_SAME_AUTHOR_H;
      });
      if (!cand.length) return null;
      var recent = cand.slice(-3);
      var rec = recent[Math.floor(Math.random() * recent.length)];
      var bro = pcSeekBrotherOf(s, rec.npc) || {};
      var persona = bro.persona || '闷骚';
      var set = rec.nude ? PC_SEEK_TEMPLATES.nude : PC_SEEK_TEMPLATES.clothed;
      var tpl = set[persona] || set['闷骚'];
      if (!tpl) return null;

      var posts = Array.isArray(s.find.posts) ? s.find.posts : [];
      var active = posts.filter(function (p) { return p && p.targetPc && !p.solved; });
      var same = active.filter(function (p) { return p.author === rec.npc; })[0];
      if (same) {
        /* 同一个 NPC 已经有一条找 PC 的帖子：更新目击，并补一条通用评论。 */
        same.seenPlace = rec.place;
        same.seenAt = rec.at;
        same.seenNude = !!rec.nude;
        same.seenClothes = rec.text || '';
        if (same.pcClue) {
          same.pcClue.place = rec.place;
          same.pcClue.date = hourBucketOf(rec.at);
          same.pcClue.label = turnonLabel(rec.tag || '');
          same.pcClue.tags = turnonLabel(rec.tag || '');
        }
        try { addMissComment(s, same); } catch (e) { }
        rec.used = true;
        return same;
      }
      if (active.length) return null;

      /* force 只跳过概率，冷却仍然生效；命中 dislike 时再降一半概率。 */
      var chance = PC_SEEK_CHANCE;
      if (Array.isArray(rec.dislikes) && rec.dislikes.length) chance *= 0.5;
      if (!opts.force && Math.random() > chance) return null;
      if (s.find.lastPcSeek != null && now - s.find.lastPcSeek < PC_SEEK_GAP_H) return null;

      var pid = 'npc' + (++s.find.npcSeq);
      var pcClue = {
        id: 'pcclue' + pid,
        npcId: 'PC',
        label: turnonLabel(rec.tag || ''),
        tags: turnonLabel(rec.tag || ''),
        place: rec.place,
        date: hourBucketOf(rec.at),
        status: 'searching'
      };
      var vars = { place: rec.place, time: hourBucketOf(rec.at), clothes: rec.text || '那身衣服' };
      var post = {
        id: pid, type: '寻人',
        author: rec.npc, authorGender: 'male', targetGender: 'female',
        anonymous: Math.random() < 0.35, persona: persona,
        npc: true, player: false, nextCommentAt: null,
        createdDay: Number(V().gameday) || 0, createdAt: now,
        title: pcSeekFill(tpl.title, vars), body: pcSeekFill(tpl.body, vars),
        targetPc: true, targetName: 'PC', targetTag: turnonLabel(rec.tag || ''), focusTag: rec.tag || '',
        pcClue: pcClue,
        seenPlace: rec.place, seenAt: rec.at, seenNude: !!rec.nude, seenClothes: rec.text || '',
        comments: []
      };
      var items = [];
      try { items = buildMissItems(s, pcClue, 'female') || []; } catch (e) { items = []; }
      items = items.filter(function (it) { return it && it.c && it.c.who !== rec.npc; });
      rec.used = true;
      log[rec.npc] = now;
      s.find.lastPcSeek = now;
      scheduleFindComments(post, items);
      s.find.posts.unshift(post);
      postTrim(s);
      return post;
    } catch (e) { console.error('[CCC] spawnPcSeek', e); return null; }
  }

//__U151 BOARD_KEYS__
  var BOARD_KEYS = CORE.taste.KEYS;

//__U152 BOARD_SISTERS__
  var BOARD_SISTERS = CORE.npc.FAKE_SISTERS;

//__U153 BOARD_NPC_CAP__
  var BOARD_NPC_CAP = 20;

//__U154 BOARD_CUT_LOW__
  var BOARD_CUT_LOW = 15;

//__U155 BOARD_PERSONAS__
  var BOARD_PERSONAS = CORE.npc.PERSONAS_FEMALE;

//__U156 BOARD_LINES__
  var BOARD_LINES = {
    rational: {
      praise: {
        'big dick': {
          '闷骚': ['……我不是故意要看的，视线扫过去就停在那里了。', '他换衣服的时候我假装玩手机，其实在估尺寸。', '这种事我本来不想说的，他那条裤子实在藏不住。'],
          '张扬': ['大就是大，我直说，这一票我认了。', '尺寸这块我不吹，看到实物你就明白我在讲什么。', '光这一项，就够我在宿舍吹三天。'],
          '花痴': ['这个尺寸我盯着看了两秒，才想起把嘴合上。', '我宣布，这条我先收藏了，谁都不许抢。', '好想亲眼确认一下，我可不是说着玩的。'],
          '毒舌': ['行吧，尺寸这关他过了，我不嘴硬。', '本来想挑点毛病，看到实物我先闭嘴了。', '这个尺寸我勉强认，别追问我怎么知道。'],
          '交际花': ['我朋友亲眼确认过，回来在群里讲了半小时。', '这条的口碑不用我编，是一票一票投出来的。', '我问过一圈，没人对尺寸有意见，很难得。']
        },
        'small dick': {
          '闷骚': ['……小一点其实更好，我不用每次都那么紧张。', '尺寸刚好的话，人会放松很多，我反正是这么觉得。', '说句不好意思的，我更喜欢这种不费力的。'],
          '张扬': ['小有什么不好，不撑不疼，我明说。', '这个尺寸我能天天要，你们别笑。', '别一天到晚吹大的，好用才是硬道理。'],
          '花痴': ['小的很可爱啊，而且一点都不会难受。', '这个尺寸我很可以，是可以天天惦记的那种。', '舒服这件事，跟大小没关系，我试过了。'],
          '毒舌': ['小归小，用着顺手，我不挑。', '尺寸合不合适，自己知道，我不多嘴。', '行，这一项我不抬杠，舒服就够了。'],
          '交际花': ['这个尺寸回头客不少，我是听人说的。', '我姐妹的原话：不折腾人，省心。', '别一听小就摇头，群里用过的人都说好。']
        },
        'plumpness': {
          '闷骚': ['……肉一点其实更暖，我是说抱起来的那种暖。', '软软的很好靠，我偷偷想过很多次。', '这种身材让我很安心，我不太会说。'],
          '张扬': ['有肉怎么了，抱起来舒服，我就喜欢。', '瘦得一把骨头有什么好，软乎乎的才香。', '这种身材我直接夸，谁有意见找我。'],
          '花痴': ['好想把脸埋进去，一定又软又暖。', '冬天抱着这个，暖气费都能省一半，我算过了。', '这种肉感我贴上去就不想下来。'],
          '毒舌': ['肉感这块没得黑，至少不硌人。', '丰腴是优点，我勉强夸一句，别得意。', '行，抱起来应该不差，这一条过了。'],
          '交际花': ['这种身材冬天最抢手，我群里有名单。', '我朋友就爱这款，说抱着睡得特别踏实。', '想约的要趁早，我听说的排队都到下个月了。']
        },
        'muscles': {
          '闷骚': ['……他卷袖子的时候，手臂线条我偷偷看了好几眼。', '那种结实不是练来秀的，是靠上去很稳当。', '我试过一次抓他胳膊，后来走路都在想。'],
          '张扬': ['这手臂我认，练过的一眼就看得出来。', '力气大很加分，我直接说，谁不服。', '这个背我夸爆，拦着我都没用。'],
          '花痴': ['这个背我可以，不用商量。', '好想被这双手抱一下，就抱一下。', '肌肉练得刚刚好，再多就腻了。'],
          '毒舌': ['练得还行，不油腻，我给个赞。', '这个线条我没挑出毛病，算你走运。', '总算有个不是白斩鸡的，我高看一眼。'],
          '交际花': ['这种身材在圈里很吃香，不用我多介绍。', '我朋友跟他一起健身，说练得挺狠。', '体力这块的口碑，群里传得最凶。']
        },
        'big butt': {
          '闷骚': ['……他转身的时候，我会假装找东西多看两眼。', '那种弧度，我承认我盯得有点久。', '很翘，也很软，这个我不装了。'],
          '张扬': ['这个屁股我给满分，手感不用试也知道。', '臀形这一项，我直接夸，别跟我争。', '我赌一包辣条，现场看过的人挑不出毛病。'],
          '花痴': ['好想拍一下，就轻轻一下，我发誓。', '这个弧度我盯了十秒，最后是自己转头的。', '屁股翘的人，运气不会太差，我信。'],
          '毒舌': ['这块确实可以，我多看了两眼，不多。', '臀形这关，他过了，我无话可说。', '行，这个我不挑，算他过关。'],
          '交际花': ['手感好这件事，不是我编的，是听来的。', '群里已经有人现场验证过了，评价很高。', '这种身材不愁没人要，我这话放这里。']
        },
        'tight butt': {
          '闷骚': ['……很紧实，穿裤子确实好看，我注意到了。', '线条干净利落，我挺喜欢的，没别的。', '我从后面多看了几眼，就几眼。'],
          '张扬': ['这个臀线我直接夸，穿牛仔裤绝了。', '紧实才好看，这话我放这里，谁反对。', '这种线条不用修图，我亲眼见过。'],
          '花痴': ['好翘，好紧，我眼睛不知道该放哪。', '这个线条我能看很久，而且不腻。', '他穿牛仔裤那天，我全程没看路。'],
          '毒舌': ['线条不错，没赘肉，我服气。', '总算有个知道练的，我勉强点个头。', '行，臀形这关过了，下一项。'],
          '交际花': ['这种身材是衣架子，我亲眼作证。', '我朋友说回头率很高，我一开始还不信。', '群里讨论过，这条的口碑没掉过。']
        },
        'tall': {
          '闷骚': ['……他站我旁边的时候，我要仰起头才看得到他。', '那种被罩住的感觉，我居然不讨厌。', '身高差这件事，我其实偷偷喜欢很久了。'],
          '张扬': ['高个子就是好看，这个身高差我认了。', '站一起很配，我不管别人怎么说。', '这个身高我直接加分，加满。'],
          '花痴': ['好想被他举起来，就那种感觉。', '抬头看他的时候，我脖子都愿意酸。', '身高差绝了，我这话说得很大声。'],
          '毒舌': ['身高这块没得说，高是真高，别驼背。', '这个身高算加分，我捏着鼻子认。', '行，至少不用我低头跟他说话。'],
          '交际花': ['高个子有多抢手，看群里那个接龙就懂了。', '站旁边有面子，这是有人亲口跟我讲的。', '拍照显高这件事，我拿群里的合照作证。']
        },
        'short': {
          '闷骚': ['……矮一点，我抱他的时候不用踮脚。', '不用仰着头说话，这样其实很舒服。', '平视的感觉，我试过一次就记住了。'],
          '张扬': ['矮个子可爱，我一把就能抱住，怎么了。', '别嫌矮，好用就行，我这话没开玩笑。', '这个身高我直接给可爱分，不接受反驳。'],
          '花痴': ['好想搓他脑袋，手感一定很好。', '小小的一个，抱起来刚刚好，我可太喜欢了。', '这个身高，我路过都要多看两眼。'],
          '毒舌': ['矮是矮，比例不差，这我认。', '这个高度跟我说话刚好，省得我仰头。', '行，这个我不吐槽，算你过关。'],
          '交际花': ['矮个子吃香得很，群里的应援名单能拉到楼下。', '抱着顺手这句，是我姐妹的原话。', '别不信，我这儿还存着两条好评截图。']
        },
        'college-age people': {
          '闷骚': ['……同龄人，聊什么都能接上，这种感觉很好。', '干干净净的，我喜欢，没别的意思。', '一起上课的时候，我会多看他的座位一眼。'],
          '张扬': ['就要大学年纪的，别整那些代沟。', '同龄才玩得到一块儿，这话我认。', '这岁数正合适，加分不用商量。'],
          '花痴': ['少年感这个东西，我吃，我大方承认。', '好干净，好清爽，像早八那口冰豆浆。', '同龄男生真的很香，我这话不是客套。'],
          '毒舌': ['年纪合适，没代沟，这条我认了。', '这个年纪算清爽，别油腻就行。', '至少不是油腻大叔，我谢天谢地。'],
          '交际花': ['同龄的约起来最快，我这边消息灵通。', '聊两句就能熟，这是大家的共识。', '我手里有数据，这个年纪段好评最多。']
        },
        'older people': {
          '闷骚': ['……年长一点，会照顾人，我其实很吃这一套。', '那种稳当的感觉，让我很安心。', '我不排斥比我大的，这点我早就想通了。'],
          '张扬': ['年长的才懂怎么疼人，这话我不绕弯。', '我就吃成熟这一套，别拦我。', '别找小男孩了，找这样的，听我的。'],
          '花痴': ['被照顾的感觉太好了，我全部收下。', '成熟男人稳当，办事利索，我吃这套。', '这种安全感，我想要，也敢要。'],
          '毒舌': ['年纪大点至少不幼稚，这条我过了。', '阅历算加分，我点头，别得意。', '总算有个会说话的，我多听两句。'],
          '交际花': ['年长这批，群里给的都是稳字开头。', '会照顾人这条，不止一个人跟我夸过。', '我数了数，夸他的人比我认识的都多。']
        },
        'submissive vibe': {
          '闷骚': ['……他乖乖应声的时候，我心里会痒一下。', '那种听话的样子，我居然有点心动。', '我是不是很坏，反正这种我抗拒不了。'],
          '张扬': ['听话的男生最可爱，我直说，怎么了。', '我说了算，这种感觉很爽，懂不懂。', '乖一点，姐姐疼你，别怕。'],
          '花痴': ['好乖，我差点当众揉他脑袋。', '他低头应声的样子，我记了三天。', '这种乖法，我完全抵抗不了。'],
          '毒舌': ['听话，省心，我没什么可挑的。', '这种顺从感算优点，我不装没看见。', '至少不跟我抬杠，省我不少力气。'],
          '交际花': ['乖的有多抢手，你看群里求介绍的帖子。', '好带这两个字，我听过不下五回。', '有人托我牵线，我还没答应。']
        },
        'dominant vibe': {
          '闷骚': ['他目光扫过来，我连呼吸都放轻了，人就那么定着。', '手腕被扣住的那下，我忘了挣扎。晚上躺床上，我把那个瞬间又过了一遍。', '他语气一沉，我第一个念头是听他的。'],
          '张扬': ['强势的我直接认，别客气，票都投好了。', '就喜欢这种压得住我的，我直说。', '别跟我商量，我听安排，这话够意思吧。'],
          '花痴': ['他下命令的样子，我偷偷记下来了。', '这种压迫感，我居然不讨厌，还想要更多。', '我吃这套，而且吃得很彻底。'],
          '毒舌': ['气场够，不装，我没什么好说的。', '这种强势算本事，我认，别得意。', '总算有个能拿主意的，我省得操心。'],
          '交际花': ['强势的行情，我这边一直看好。', '有感觉这句，是我朋友的原话。', '想约他的，我这儿已经排了两个。']
        },
        'kindness': {
          '闷骚': ['……他对谁都好，我观察了很久，不是装的。', '温柔这种东西藏不住，我看得出来。', '细节里全是体贴，我偷偷记了一小本。'],
          '张扬': ['善良的人少见，我直接加分，加满。', '对服务员都客气的，人品差不到哪去。', '这种人才值得，我这话不收回。'],
          '花痴': ['他笑起来好暖，我整个人都跟着松下来。', '温柔的人自带光，我眼睛移不开。', '这种好，我想天天见到。'],
          '毒舌': ['人不错，不装，我挑不出刺。', '教养这东西装不出来，这点我服。', '总算有个正常的，我松了口气。'],
          '交际花': ['他人缘很好，我作证，不是客套话。', '靠谱这两个字，我从三个人嘴里听过。', '好话不用我传，传的人也排不上我。']
        },
        'delinquency': {
          '闷骚': ['……他笑起来那一下，很不乖，我却记到现在。', '坏坏的，我居然有点心动，我是不是没救了。', '危险的感觉，我嘴上说不好，心里在打鼓。'],
          '张扬': ['坏一点才有意思，我直说，怎么了。', '我就吃这种不乖的，别拦我。', '太乖的没劲，这个刚刚好，我认。'],
          '花痴': ['他那个眼神，我看一眼就挪不开。', '坏男人的魅力，我大方承认。', '这种类型，我嘴上说不要，票投得比谁都快。'],
          '毒舌': ['坏得挺有型，不油腻，我给他留个座。', '这种痞气算特色，我不拆穿。', '至少不是装乖的，放他一马。'],
          '交际花': ['这种类型的行情，群里天天有人问。', '会撩这条，我不否认，亲耳听来的。', '口碑很火，但我提醒过了，小心点。']
        },
        'natural musk': {
          '闷骚': ['……他身上的味道，我闻过一次就记住了。', '不是香水，是那种很自然的气息，我偷偷多吸了两下。', '靠近他的时候，我会不自觉地放慢呼吸。'],
          '张扬': ['这个味道我认，不是香水能比的。', '男人味就是比香水强，这我承认。', '闻过一次就忘不掉，这话我不吹。'],
          '花痴': ['好想凑近一点，就一点点。', '这个味道比香水还抓人，我承认。', '我记住这个味道了，走在路上都会找。'],
          '毒舌': ['味道不冲，挺好闻，我鼻子挑不出错。', '体味能到这个程度，我没什么话说。', '至少不是汗味，我不皱眉了。'],
          '交际花': ['这个味道在群里被夸过，我作证。', '靠近就沦陷，这话是我朋友的原话。', '口碑很特别，说不清，你们自己体会。']
        }
      },
      critique: {
        'big dick': {
          '闷骚': ['……太大了，我其实有点怕，感觉会受伤。', '这种尺寸，我下意识往后躲，不是不喜欢，是怕。', '我承认它很唬人，但我更想要舒服一点的。'],
          '张扬': ['大就了不起啊，我最烦拿尺寸说事。', '尺寸吓人有什么用，我直接撤。', '别拿大当唯一卖点，看腻了。'],
          '花痴': ['太大我会疼的，看着就害怕，先撤了。', '这个尺寸我接不住，实话实说。', '心动谈不上，就是怕，别搞混。'],
          '毒舌': ['尺寸唬人没用，技术不行照样白搭。', '大是大了，技术含量我是没看到。', '建议先学会怎么用，再出来谈尺寸。'],
          '交际花': ['这个尺寸我听过反馈，劝退。', '大归大，不好用，群里有人踩过。', '我朋友原话：看着行，实战不行，自己掂量。']
        },
        'small dick': {
          '闷骚': ['……太小了，我努力了，还是觉得空空的。', '我没什么感觉，又不好意思直说。', '这个尺寸，我确实不太行。'],
          '张扬': ['这也太没存在感了，我不装了。', '小的我忍不了，下一个。', '就这，兄弟，别怪我说话直。'],
          '花痴': ['不够，我一点感觉都没有。', '这个尺寸我会走神的，对不起。', '我很想夸，可夸不出口。'],
          '毒舌': ['小不是问题，没技术才是。', '这条路走不通，趁早转行。', '这尺寸还想上榜，谁给的勇气。'],
          '交际花': ['这个尺寸我就不帮传了，传了也没人接。', '问了一圈，没人回购，自己体会。', '算了吧，别互相耽误，这是原话。']
        },
        'plumpness': {
          '闷骚': ['……太胖了，我有点抱不动，这是实话。', '软是软，可压下来会喘不过气。', '这个我欣赏不来，别怪我。'],
          '张扬': ['胖就是胖，别说是丰腴，这词我不认。', '这体格，先减减吧，我说话难听。', '我不行，下一个，别劝。'],
          '花痴': ['太壮了，我怕被压扁，先跑。', '这个肉感有点过头，我接不住。', '不是我的菜，我先走了，别拦。'],
          '毒舌': ['丰腴和胖，差一个健身房的距离。', '腰围先报一下，再谈身材。', '这也叫身材，先去照照镜子。'],
          '交际花': ['照片和本人，差得有点多，我不好说。', '打听到的反馈不太好，自己掂量。', '口碑一般，别抱太大期望。']
        },
        'muscles': {
          '闷骚': ['……块头太大，我有点压力，不太敢凑近。', '硬邦邦的，抱着不舒服，我还是喜欢软一点的。', '这个体型，我有点紧张。'],
          '张扬': ['练这么大块干嘛，吓人，欣赏不来。', '肌肉练得大不等于好使，别搞错。', '我不吃这一套，下一个，别秀。'],
          '花痴': ['太壮了我会怕，不是开玩笑。', '这个体格压过来，我跑不掉。', '不是我的类型，我喜欢温柔一点的。'],
          '毒舌': ['练了半天只会秀，别的呢。', '肌肉练到脑子里去了，建议读点书。', '举铁救不了没品，我认这个理。'],
          '交际花': ['这种我一般不推荐，太爱秀了。', '除了身材没别的可聊，这是亲耳听来的。', '健身房自拍型，避雷，别怪我没提醒。']
        },
        'big butt': {
          '闷骚': ['……太大只了，显得笨重，我容易出戏。', '走起来晃得厉害，我管不住眼睛。', '这个我不太行，太大了。'],
          '张扬': ['屁股大不等于好看，别搞混。', '这个尺寸我欣赏不动，实话。', '别拿这个当卖点，我见多了。'],
          '花痴': ['太大了，有点油腻，我先闪了。', '这个我不可以，太有分量。', '看着好重，我替他觉得累。'],
          '毒舌': ['这屁股一坐占俩座，我说的。', '建议先练练形，别光长肉。', '大是大，形在哪，我没找到。'],
          '交际花': ['这个我不好帮传，传了也白传。', '见面有点幻灭，这话我没敢细问。', '两极分化，别怪我没提前说。']
        },
        'tight butt': {
          '闷骚': ['……太紧了，看着硬邦邦，我不太喜欢。', '没什么肉，抱着会硌，我实话实说。', '这个我不太喜欢，太干瘪。'],
          '张扬': ['紧过头，跟块板似的，我不行。', '没肉感，下一个，别耽误。', '这个臀形太干瘪了，实话。'],
          '花痴': ['太瘦了，不好抱，我叹气。', '一点肉都没有，我接不住。', '看着就硌得慌，我不敢靠。'],
          '毒舌': ['紧是紧，扁平也是真扁平，我骗不了自己。', '瘦成纸片很有成就感吗，我不懂。', '这也能夸，你们要求真低。'],
          '交际花': ['太瘦了没手感，这是群里有人讲的。', '有人跟我讲，抱着硌，我就没再问。', '这条我就不多说了，自己品。']
        },
        'tall': {
          '闷骚': ['……太高了，说话要仰头，我有点累。', '距离感太强，我总觉得够不着。', '我还是喜欢平视的感觉。'],
          '张扬': ['高能当饭吃吗，不能。', '太高了，亲一下都费劲，我试过。', '身高在我这儿不加分，说破天也没用。'],
          '花痴': ['太高了，我够不着，好气。', '脖子会酸的，不信你试试。', '这个身高差有点吓人，我有点慌。'],
          '毒舌': ['高是高了，比例呢，我找不到。', '电线杆子也算优点，你们真行。', '比例这东西，练不出来，认命吧。'],
          '交际花': ['这个身高我不好搭，实话。', '太高压迫感强，这话我朋友亲口说过。', '身高口碑看人，我不帮担保。']
        },
        'short': {
          '闷骚': ['……太矮了，我总出戏，像领弟弟。', '站一起像带弟弟，我实在没办法。', '这个我不太行，太矮了。'],
          '张扬': ['太矮，压不住场，我兴致全无。', '这身高，还是算了。', '我不行，劝也白劝。'],
          '花痴': ['太矮了，没安全感，我提不起劲。', '像小朋友，这让我很为难。', '抱起来像抱弟弟，我过不了自己这关。'],
          '毒舌': ['矮不是问题，没自信才是。', '身高不够，气场也补不上，认了吧。', '这个身高也想上榜，勇气可嘉。'],
          '交际花': ['这个身高我不好推，推了怕挨骂。', '见面有落差，这反馈我收到了。', '这个身高我推不动，你们自己看。']
        },
        'college-age people': {
          '闷骚': ['……太嫩了，像弟弟，我没什么兴趣。', '话不投机，我有点累。', '我没什么兴趣，就这样。'],
          '张扬': ['太幼稚，我吃不消。', '这个年纪还是算了吧，我等不起。', '我要的是男人，不是同学。'],
          '花痴': ['太嫩了，我提不起那个心思。', '像带小孩，好累，我撤了。', '这个年纪我不行，实话实说。'],
          '毒舌': ['年纪小不打紧，脑子小才要命。', '先学会自己洗衣服，再谈别的。', '这个年纪还想上榜，回去写作业。'],
          '交际花': ['这个年纪我不好带，带了像当妈。', '太闹了，这句话我听过两回。', '年纪小的我这边问过，没几个回的。']
        },
        'older people': {
          '闷骚': ['……太老了，中间隔着代沟，我聊不下去。', '话都说不到一起，我挺累的。', '我还是喜欢同龄的，抱歉。'],
          '张扬': ['太老了，我爸都比他年轻。', '这个年纪我下不去手，别劝。', '别了吧，我求你了。'],
          '花痴': ['太老了，我有点抗拒。', '像长辈，好奇怪，我浑身不自在。', '这个年纪，我还是算了吧。'],
          '毒舌': ['岁数大不是事，油腻才是事。', '叔叔，别装了，我看得出来。', '这个年纪还想装嫩，省省吧。'],
          '交际花': ['这个年纪我不好介绍，怕被说闲话。', '太油了，这句反馈我转达一下。', '反应平平，我就不多嘴了。']
        },
        'submissive vibe': {
          '闷骚': ['……太软了，没个主见，我有点无聊。', '事事都听我的，我反而更累。', '我还是想要个能拿主意的。'],
          '张扬': ['太听话，没劲，我提不起兴致。', '跟班我不要，我要的是能抬杠的。', '软成这样，我不行，别怪我。'],
          '花痴': ['太乖了，没火花，我坐不住了。', '我都替他着急，真的着急。', '这个类型我不太可以，别劝。'],
          '毒舌': ['顺从是顺从，可像个影子，没意思。', '憋出点自己的想法，很难吗。', '这也叫魅力，我看不懂。'],
          '交际花': ['这个类型我不好推，推了也没人领。', '太闷了，这是不止一个人的评价。', '这个类型传了两句，没人接。']
        },
        'dominant vibe': {
          '闷骚': ['……气势太足，我有点怕。', '事无巨细都要管，我受不了。', '我不喜欢被命令，抱歉。'],
          '张扬': ['强势过头就是控制狂，我直说。', '我不吃这一套，别对我指手画脚。', '别对我指手画脚，我脾气不好。'],
          '花痴': ['太凶了，我会哭的。', '这个压迫感我受不了，先跑为敬。', '心动个鬼，我就是害怕，别搞错。'],
          '毒舌': ['强势跟没礼貌，差着十万八千里。', '控制欲别包装成魅力，我看得出来。', '气场没看到，教养也没有。'],
          '交际花': ['有人跟我吐槽太压人，我信了。', '我朋友说处着累，我理解。', '有人夸有人骂，我不掺和。']
        },
        'kindness': {
          '闷骚': ['……老好人过头，软塌塌的，我有点烦。', '谁求他都答应，我看着都累。', '善良过头就是软弱，这话我敢讲。'],
          '张扬': ['老好人最没意思，我提不起兴趣。', '善良能当饭吃吗，我问你。', '善良我信，但别拿它当卖点。'],
          '花痴': ['太软了，没心跳，我直打哈欠。', '好人卡发一张，别怪我。', '善良是善良，就是没劲。'],
          '毒舌': ['优点归优点，无趣我照实说。', '好人卡我收下了，谢了。', '魅力这东西，他身上我没有找到。'],
          '交际花': ['好人缘不等于好对象，这话我放这。', '处着像同事，这评价我听过。', '好人卡我这儿发完了，别怨我。']
        },
        'delinquency': {
          '闷骚': ['……太混了，我心里发怵。', '那种不靠谱，我下意识退一步。', '我还是想要安稳的，抱歉。'],
          '张扬': ['混社会的，别来沾边，我不投。', '坏点没事，蠢我不行。', '这个我直接不投，别劝。'],
          '花痴': ['太坏了，我会受伤的。', '看着就不靠谱，我不敢。', '这个类型我躲远点，惹不起。'],
          '毒舌': ['不良习气不算魅力，算扣分项。', '先把作业交了，再谈别的。', '帅没看到，欠管教倒是实打实。'],
          '交际花': ['打听到的都不是好话。', '离远点，我朋友反复交代。', '口碑很差，避雷，我不多嘴。']
        },
        'natural musk': {
          '闷骚': ['……味道有点冲，我退了半步。', '问题不在香水，在于没洗干净。', '这个我接受不了，抱歉。'],
          '张扬': ['味太大了，先洗个澡再来。', '这不是男人味，是汗味，别搞混。', '这味儿我受不了，撤了。'],
          '花痴': ['味道好冲，我有点晕。', '靠近会想打喷嚏，我不敢靠。', '这个味道我扛不住，先走了。'],
          '毒舌': ['体味离体臭，就差一个字。', '洗衣液不贵，了解一下。', '天然？我只闻出一股没洗澡。'],
          '交际花': ['味道这事我不帮担保。', '有点顶不住，这句我转述。', '口碑不行，我先劝退，别说我没提醒。']
        }
      }
    },
    chaos: {
      praise: {
        '闷骚': ['……我投了，别问理由，问了我也编不出来。', '嗯，就……马马虎虎，我其实没细看。', '我其实没看懂，但点都点了，就这样。', '这也能上榜，行吧，我跟着点。',
          '随便了，反正我这一票已经给了，你们随意。', '看着还行，我没骗你，票真投了。', '我本来想划走的，手滑了一下，就当缘分吧。', '嗯，{label}是吧，行，名字我记下。',
          '我不管了，先支持一下，理由别问。', '说公道话：我不懂，但我觉得可以。', '……好。投了。别看我。', '今天心情好，顺手投了，明天说不准。'],
        '张扬': ['哈哈哈哈哈我投了，别问，我自己高兴。', '投就完事了，别想那么多。', '这个我不管，先赞为敬，废话不多说。', '别问理由，我支持，说话算话。',
          '我直接一个五星甩出去，谁也别拦。', '笑死，这也太离谱了，我偏喜欢。', '已经投了，下一个，别墨迹。', '{label}？行，我投，我认。',
          '别人爱怎么说怎么说，我站他这边。', '姐妹们跟我一起按赞，手快有。', '这榜我包了哈哈哈哈哈，别跟我抢。', '先赞后看，良好习惯，跟我学。'],
        '花痴': ['我不管，我先投，手已经按下去了。', '我也说不上为什么，点完才回过神。', '反正我投得心甘情愿，别管我。', '我手比脑子快，点完才想起来看是谁。',
          '先赞一个，回头细聊，我记着呢。', '投了投了，别拦我，我停不下来。', '先爱一下，就一下，这票我认领。', '{label}？我投，我直接投。',
          '我居然点了赞，现在手还在抖。', '反正我就是喜欢，拦不住。', '我闭眼投的，现在才敢睁眼。', '我又投了，手不听使唤，怪我咯。'],
        '毒舌': ['行吧，我投了，别问为什么，问了也是白问。', '这也能上榜，我笑了，笑出声。', '点到哪个算哪个，我无所谓。', '我这一票是同情票，别误会。',
          '就这？……行吧，来都来了，投。', '{label}？我没什么可说的，赞，下一个。', '我怀疑我被盗号了，这票不像我投的。', '这一票我投得不情不愿，记着。',
          '行，给个面子，仅此一次。', '我投了，意见我保留，永久保留。', '这榜越来越离谱，我懒得说。', '算了，来都来了，就当捧场。'],
        '交际花': ['我帮你们传个话，先赞，细节回头聊。', '这个我认识，我投了，别追问。', '姐妹们都说好，我跟风一票，随大流。', '我这边听到风声，可以投，听我的。',
          '群里早传开了，我跟着补了一票。', '这个我不好说，但先赞着，回头再讲。', '{label}？我这儿有瓜，先投一票，回头细说。', '我朋友让我投的，我照单全收。',
          '这人有点来头，我投了，别声张。', '口碑还行，我跟一票，别掉队。', '我帮他说句好话，只说一句。', '先赞，细节回头聊，我这还有瓜。']
      },
      critique: {
        '闷骚': ['……我踩了，别问理由，就是没感觉。', '嗯，不太行，我说不上来哪儿不行。', '我没什么感觉，随手一踩，别怪我。', '这都能上？我有点看不懂。',
          '我本来不想说的，但我还是踩了。', '对不起，手一滑点成踩了，将错就错。', '……不行就是不行，别劝。', '嗯。踩了。就这样。'],
        '张扬': ['哈哈哈哈哈我踩了，别问，踩得就是爽。', '这什么玩意儿，踩了，别废话。', '不行，下一个，我赶时间。', '我直接一个踩下去，谁也别拦。',
          '别闹了，踩，我不犹豫。', '笑死，这也配上榜，我笑了。', '我踩得毫不犹豫，手起刀落。', '冲这个，我反手就是一踩。'],
        '花痴': ['我踩了，对不起，我实在没词夸。', '这不是我的口味，我踩了，别怪我。', '我夸不出口，只能踩。', '我点了踩，现在心里过意不去。',
          '这个我不可以，我踩了，不商量。', '别怪我，我是真的一点感觉没有。', '我本来想投的，结果手滑踩了。', '踩都踩了，手停不下来。'],
        '毒舌': ['就这？踩，下一个，走你。', '我笑了，踩，笑得很大声。', '建议下榜，位置留给别人，谢谢。', '这票踩得我心安理得，一点不亏。',
          '我没什么可说的，踩，就这样。', '{label}？笑死，踩，别怨我。', '这榜的门槛呢？我认真问。', '踩了，不用谢，我自愿的。'],
        '交际花': ['这个我不好帮腔，踩了，别怪我。', '我朋友说不行，我踩了，听我的。', '群里都在喊撤，我跟着补一脚。', '我这边听到的反馈不太行，先劝退。',
          '{label}？我这儿有黑料，这票给踩。', '别传了，踩了，这事到此为止。', '口碑已经崩了，我踩，不解释。', '我帮你们避个雷，踩了，记着。']
      }
    }
  };

//__U157 BOARD_DOUBT__
  var BOARD_DOUBT = {
    '闷骚': ['……我怎么记得他之前是{label}。', '昨晚翻榜还写着{label}，今天一刷就变了。'],
    '张扬': ['前天才说他是{label}，这就改口了？', '我截图都留着，上面明明写的{label}。'],
    '花痴': ['我盯着看了三遍，他之前就是{label}呀。', '标签说改就改，我差点以为认错人。'],
    '毒舌': ['改得挺快，之前{label}的时候怎么不吭声。', '我记性可没坏，原来写的就是{label}。'],
    '交际花': ['姐妹群昨天还传他是{label}，今天就换说法了。', '两个版本我这儿都有：之前{label}，现在不是。']
  };

//__U158 BROTHER_LINES__
  var BROTHER_LINES = {
    rational: {
      praise: {
        'big tits': {
          '闷骚': ['……那对奶子一晃，我连她说了什么都没听清。', '我不是故意盯的，是它自己撞进我眼里。', '这种尺寸，埋进去估计会喘不上气，我瞎猜的。'],
          '直球': ['这奶子够大，我明说，我喜欢。', '一眼看过去全是胸，这票我投定了。', '这个尺寸摆出来，谁不服我帮谁治眼睛。'],
          '舔狗': ['姐姐这尺寸，我看一眼就怂了，都不敢正眼看第二下。', '让我埋一下就行，别的我什么都不要。', '我跪着夸都行，姐姐给个机会。'],
          '毒舌': ['大是挺大，形状我再观察观察，先不给满分。', '这尺寸挑不出毛病，行，算她有货。', '我不吹，这对放人群里也压得住场。'],
          '海王': ['我见过比这大的，但她的形状更趁手。', '上一个这么大的，手感记到现在。', '这对能打，回头再验。']
        },
        'small tits': {
          '闷骚': ['……小点其实更好看，衣服穿什么都利索。', '我反而喜欢这种，一手刚好，不多不少。', '别笑我，这个尺寸最耐看。'],
          '直球': ['个子小有小的妙处，我直说，就吃这一口。', '一手能扣住，这手感比大的实在。', '这个尺寸我能盯一下午，不吹。'],
          '舔狗': ['姐姐小小的才可爱，我连说话都不敢大声。', '大小我不挑，是姐姐的我都要。', '我一只手就能把你圈住，正好。'],
          '毒舌': ['小归小，形状没垮，我不黑。', '这个尺寸穿紧身的才显线条，会打扮。', '我不挑刺了，这次真挑不出。'],
          '海王': ['小的我处过几个，她的算上等，我实话实说。', '别嫌小，够挺就赢一半。', '这种尺寸我记不住脸，但记得住形状。']
        },
        'plumpness': {
          '闷骚': ['……肉乎乎的，看着就想抱一下，我控制不住这个念头。', '冬天挨着肯定暖和，我瞎想的。', '软一点的抱起来踏实，这话我藏了好几年。'],
          '直球': ['有肉才叫女人，我这话放这，谁来都一样。', '抱起来不硌手，这优点实在。', '肉感比骨感强十倍，不服来辩。'],
          '舔狗': ['姐姐别减肥，现在这样我抱得最舒服。', '软软的，我头靠上去就不想挪。', '姐姐吃好睡好就行，我负责夸。'],
          '毒舌': ['有肉可以，但得长对地方，这个算长对了。', '比那些干巴巴的强，我这话不违心。', '抱起来不硌，这条我认。'],
          '海王': ['这种身材我试过，抱一宿都不嫌累。', '那回在车上挨着她，胳膊都不想收回来。', '软的硬的我都熟，她这个肉感排得进前三。']
        },
        'muscles': {
          '闷骚': ['……她小臂的线条我偷看了半天，没敢夸。', '不是那种大块头，但结实，我服。', '这种身材，打架估计能撂倒我。'],
          '直球': ['练过的一眼就看出来，这腰这腿，硬货。', '有肌肉的才带劲，这还用争。', '这个线条我给满分，不接受反驳。'],
          '舔狗': ['姐姐练得这么好，我站旁边像充数的。', '姐姐挥一拳我估计得飞出去，但我愿意。', '这线条我看一眼就挪不开眼，真的服。'],
          '毒舌': ['练得不错，但别绷着显摆，减分。', '这线条没得黑，算她真下过功夫。', '总算有个有块头的，我之前看的那几个都是纸片。'],
          '海王': ['有肌肉的我见过几个，她的比例最顺眼。', '这种身板抱着有劲，我试过一次。', '练出来的和饿出来的两回事，她这个是真练。']
        },
        'big butt': {
          '闷骚': ['……她转过去那一下，我把水杯都拿反了。', '从后面看太容易走神，我吃过这个亏。', '这个臀形，我回去还能想起来。'],
          '直球': ['这屁股没得挑，我直接投。', '手感我还没试，光看就值高分。', '后入的时候这个弧度绝了，我先把话放这。'],
          '舔狗': ['姐姐这臀形，我偷看一眼都要做贼一样。', '让我多站你后面一会儿就行，别赶我。', '我嘴笨，就一句：这个我打满分。'],
          '毒舌': ['屁股大不难，大得还翘才难，这个算后者。', '这臀形我不挑了，确实能打。', '就是别老背对着人晃，容易出事故。'],
          '海王': ['我见过翘的，她这个翘得更自然。', '那回酒吧有人搭讪我，就因为她走前面。', '这种臀形上手才知道多好，我先排上号。']
        },
        'tight butt': {
          '闷骚': ['……紧实的臀线，穿牛仔裤太要命了，我少看为妙。', '我没别的意思，就是线条太干净，多扫了一眼。', '这种臀形走起路来好看，我承认。'],
          '直球': ['这臀线我一百分，没商量。', '紧实才有看头，松松垮垮的我直接划走。', '她穿牛仔裤我都不看脸了，就这句。'],
          '舔狗': ['姐姐这线条，我夸都怕自己说错话。', '姐姐穿什么裤子都好看，我负责看。', '我站你后面当跟班就行，别的我不敢想。'],
          '毒舌': ['线条没毛病，就是裤腰别提那么高，掉价。', '紧实这块算她赢，我不嘴硬。', '难得，练过和没练过就是不一样。'],
          '海王': ['这种臀线我在健身房见过，她的不输教练。', '紧实的我懂，穿什么版型都撑得起来。', '这个臀形我认，先留在名单里。']
        },
        'tall': {
          '闷骚': ['……她站我旁边，我后脖颈仰得酸，也不敢换位置。', '高个子走近一点，我就有点不知道手往哪放。', '腿长的女生走起路来，我总要多看两步。'],
          '直球': ['腿长个高，我明说，馋。', '高个子站出去就赢一半，气场摆那。', '我投了，就冲这身高，谁劝都没用。'],
          '舔狗': ['姐姐好高，我仰头跟你说话，脖子酸也乐意。', '姐姐牵着我走，我步子都迈得特别乖。', '姐姐蹲下来摸我头的时候，我整个人都老实了。'],
          '毒舌': ['高是真高，就是别驼背，白瞎这骨架。', '这个身高配平底鞋就够看，我这话算夸。', '站我旁边显得我更有面子，我认了。'],
          '海王': ['高个子的我约过两个，她的腿形最直。', '这种身高带出去有面子。', '这身高我挑不出话，比例也过关。']
        },
        'short': {
          '闷骚': ['……小小一只，走到哪我都想顺手护着，这话我只说一次。', '不用仰头，说话刚好对得上眼。', '娇小的抱着省力，我私心喜欢。'],
          '直球': ['矮怎么了，一把抱起来多顺手。', '我就喜欢娇小的，跟人说话还不用抬脖子。', '这个身高我直接投，可爱分给足。'],
          '舔狗': ['姐姐小小的，我一把就能抱起来。', '姐姐别嫌自己矮，这样我刚好抱得动。', '姐姐站我旁边，我手搭你头上正合适。'],
          '毒舌': ['矮就矮，但比例扛得住，我不多话。', '这个身高站我边上，我胳膊都有地方放。', '说话不费脖子，这点加分。'],
          '海王': ['娇小的我处过，抱起来确实省事。', '那回下雨，她往我伞下一钻，刚到我下巴。', '这个身高耐看，处久了越看越顺。']
        },
        'college-age people': {
          '闷骚': ['……同龄的才聊得到一块，这话我认同。', '一起上课坐隔壁，那段时间挺好。', '年纪差不多，说什么都接得上。'],
          '直球': ['就要同龄的，差了辈分玩不到一块。', '大学年纪刚好，我话放这。', '这个年纪不装也不老，正中我下怀。'],
          '舔狗': ['姐姐跟我同岁，我是不是还有机会。', '同龄的姐姐最好说话了，我敢张嘴。', '姐姐别嫌我幼稚，我再长两年就追你。'],
          '毒舌': ['同龄的没代沟，这点不假。', '至少说话不用猜心思，省我事。', '这个年纪还能熬夜写论文，体力在线。'],
          '海王': ['同龄的女生我聊得多，约也约得顺。', '上次社团散场，顺路送回去一个，就这么熟起来的。', '这年纪玩得开，也聊得来，名单里不少。']
        },
        'older people': {
          '闷骚': ['……大我几岁的会照顾人，我挺吃这套的。', '她在旁边，我就觉得稳，说不出为什么。', '年长一点的不慌不忙，我学不来。'],
          '直球': ['年长的懂事，我就要这个。', '小女生的哭哭啼啼我受够了，换这款。', '会疼人的加分，我这一票给她。'],
          '舔狗': ['姐姐大我几岁，管我的时候我特别听话。', '姐姐教我什么我都能学会，别嫌我笨。', '姐姐照顾人的样子，我看一眼就踏实。'],
          '毒舌': ['年长点至少不闹腾，这点没话说。', '会照顾人这一条，够我给个及格分。', '总算有个说话过脑子的，难得。'],
          '海王': ['年长的我试过，分寸感确实不一样。', '有回加班晚了，她一个电话把我安排得明明白白。', '成熟的可以，就怕她太管着。']
        },
        'submissive vibe': {
          '闷骚': ['……她回什么都是小声应，我有点想再听一遍。', '我说东她不往西，这种顺从我居然很受用。', '她低头笑的样子，我记住了。'],
          '直球': ['听话的女生最难得，我这话不绕。', '主意我拿，她听着，这搭配顺。', '这种乖的，我不抢就亏了。'],
          '舔狗': ['姐姐这么乖，我都不好意思大声说话。', '姐姐吩咐什么我都照办，我先表态。', '我跟着姐姐的节奏来，你说了算。'],
          '毒舌': ['乖是乖，就是没什么主见，先记一笔。', '不过省心是真的，不闹不折腾。', '这条我给个好评，起码不抬杠。'],
          '海王': ['乖的我处过两个，确实省心。', '上次我迟到半小时，她一句重话都没有。', '这种类型好带，就是怕她太没脾气。']
        },
        'dominant vibe': {
          '闷骚': ['她语气一重，我第一反应是照做，过后才反应过来。', '被她摁住那阵，我居然没想躲。', '她下命令的样子，谁顶得住。'],
          '直球': ['强势的姐姐我直接投降，不丢人。', '就喜欢被压着管，我认。', '这气场一出来，我话都顺了。'],
          '舔狗': ['姐姐凶我的时候，我大气都不敢出，但觉得安全。', '姐姐让我往东我绝不往西，这还用问。', '姐姐管我管得越细，我越觉得被在意。'],
          '毒舌': ['气场是真的有，不靠吼，这点我服。', '强势但不蛮横，拿捏得刚好。', '总算有个镇得住场的，之前那些都太软。'],
          '海王': ['强势的我试过，处起来确实带劲。', '上回我在场子吹牛，她一句就把我摁回去了。', '这种气场压得住场，也压得住我。']
        },
        'kindness': {
          '闷骚': ['……她对谁都轻言细语，我私下记了很久。', '别人没座位她让座，这种细节我撞见好几次。', '这股柔和劲藏不住，我亲眼见到的。'],
          '直球': ['善良的女生现在不多，我见到一个算一个。', '她对打饭阿姨都客客气气，没得说。', '这种品性我直接投，没二话。'],
          '舔狗': ['姐姐对谁都好，我有点酸，但更想被她照顾。', '姐姐分我半瓶水那回，我记到现在。', '姐姐这么温柔，我得多努力才配站你旁边。'],
          '毒舌': ['人确实不错，不是装出来的那种。', '善良归善良，别到处当好人，这句算我提醒。', '这条我不黑了，给个好评。'],
          '海王': ['好脾气的我见过，她这个是真不端。', '有回我喝多了，她一声没吭把我扶回宿舍。', '性格加分的，处着不累。']
        },
        'delinquency': {
          '闷骚': ['……她坏笑那一下，我记了好几天。', '不乖的样子，反而让人想多看一眼。', '危险一点的，我偷偷欣赏。'],
          '直球': ['坏一点的才有味道，这话我放这。', '太温顺的没意思，这款正合我。', '这个类型我投，拦不住。'],
          '舔狗': ['姐姐坏一点我更喜欢，就是别当真。', '姐姐冲我使坏，我照单全收。', '姐姐说什么我都听，坏的也听。'],
          '毒舌': ['坏得有分寸，不是瞎混，这条算数。', '痞气但不油腻，会拿分寸。', '这条好评，至少不是装的。'],
          '海王': ['坏得有趣的我碰过，她算机灵的。', '上回她说要逃课，我跟着就翻墙了。', '这种带点野的，进名单不亏。']
        },
        'natural musk': {
          '闷骚': ['……她走过去带起来的风，我先记住了味道。', '跟香水不是一个路数，是她自带的，我分得清。', '离得近一点，我心跳会快。'],
          '直球': ['这个味道我闻一次就记住，不是香水能比的。', '女人味这东西，装不出来。', '我投了，凭这个味道，纯天然。'],
          '舔狗': ['姐姐身上的味，我隔两步就闻到了，说不上来是什么。', '姐姐别换沐浴露，现在这样最好。', '让我离近一点，闻一下就好，我保证不声张。'],
          '毒舌': ['味道不冲，也不腻，算她懂分寸。', '这体味居然不难闻，我意外。', '没喷香水就这味道，这条加分。'],
          '海王': ['这类型的气味我熟，她这份更淡更自然。', '有回坐她旁边一节课，就记得这个味。', '体味这东西看人，她这个刚刚好。']
        }
      },
      critique: {
        'big tits': {
          '闷骚': ['……这么大，我反而有点不敢靠近。', '说不上来，就是感觉压得慌，我自己的问题。', '这种尺寸我欣赏不来，别逼我说原因。'],
          '直球': ['大是大，形状垮了，我不投。', '光有尺寸没用，垂成这样我直说。', '这奶子除了大没别的，先看别的。'],
          '舔狗': ['姐姐的我不敢乱说，可这个尺寸我确实有点怵。', '我怕我说了实话，姐姐会生气，还是不说了。', '姐姐别恼我，我嘴笨，就当没看见。'],
          '毒舌': ['大是资本，但形状管理没跟上，白瞎。', '建议先塑形，再出来显摆，我这话算好心。', '就这形状还想上兄弟榜，拉倒。'],
          '海王': ['这个尺寸我上手过类似的，手感一般般。', '上回以为捡到宝，一解衣服全露馅。', '光大不挺，回头率骗不了我。']
        },
        'small tits': {
          '闷骚': ['……小是小，我也不是不能接受，就是有点空落落。', '手放上去，找半天没找着该抓的。', '这个尺寸，我确实少了点兴致。'],
          '直球': ['这也太省布料了，我都不忍心说。', '平得没边，我直说，不行。', '这个尺寸我就不凑热闹了，换一个。'],
          '舔狗': ['姐姐的我怎么都行，可一上手，我还是愣住了。', '我想说点什么圆场，憋半天没憋出来。', '姐姐别怪我，我只会实话实说。'],
          '毒舌': ['小不是原罪，小还平才是。', '这尺寸穿什么都撑不起来，白搭。', '上榜这种事，先量量再说。'],
          '海王': ['这个尺寸我处过，确实提不起兴致。', '有次我还以为是衣服的问题，结果不是。', '小的我没少碰，这种真没手感。']
        },
        'plumpness': {
          '闷骚': ['说句实话，肉有点多了，我抱不动。', '我想夸两句，话到嘴边又咽回去。', '这个体型我真夸不出口。'],
          '直球': ['胖就是胖，别拿丰腴找补，我不买账。', '这体格，我是真抱不动，直说。', '我不行，下一个，别耽误。'],
          '舔狗': ['姐姐我不嫌，可我胳膊确实没那个力气。', '姐姐让我抱的时候，我腰先撑不住了。', '我得多练几年，才配抱得动姐姐。'],
          '毒舌': ['丰腴和胖是两码事，别混着说。', '先上秤，再谈线条。', '这体型想上榜，我第一个反对。'],
          '海王': ['这个体型我试过，压得我胳膊半天抬不起来。', '那回抱她下台阶，差点闪了腰。', '肉多了就是负担，我这话糙理不糙。']
        },
        'muscles': {
          '闷骚': ['这肌肉块头，我有点不敢站旁边。', '胳膊比我大腿粗，我都不敢直视。', '这种身板，我抱一下都怕折。'],
          '直球': ['块头练这么大干嘛，上台打擂啊。', '肌肉不等于好看，这个我直说。', '这套我不吃，先看看别的。'],
          '舔狗': ['姐姐很厉害，可我伸手过去都抖。', '姐姐捏我一下，我胳膊能青三天。', '我哪配得上，也不敢抱，就这样。'],
          '毒舌': ['练得再壮，脑子不练也白费。', '这是姐妹还是保镖，我分不清。', '块头大不代表有美感，收收。'],
          '海王': ['这种身板我处过，抱着硌得慌。', '那次她搭我肩膀，跟夹个包似的。', '块头过了头，抱起来只剩硬。']
        },
        'big butt': {
          '闷骚': ['这尺寸走路都在晃，我眼睛没处放。', '坐下去一占就是大半条椅子。', '这个尺寸，我实在是提不起兴趣。'],
          '直球': ['大屁股不等于好看，这道理浅显。', '光长尺寸不长形，看着就累。', '这个我不投，再议。'],
          '舔狗': ['姐姐这个尺寸，我接都接不住。', '我想说好看，可确实夸张了点。', '姐姐别恼，我眼神不好，就当我看错。'],
          '毒舌': ['这屁股一坐下去，邻座都得让位。', '大是大了，形呢，我找半天没找着。', '建议先减减，再谈名次。'],
          '海王': ['这个尺寸我试过，动作都受影响。', '有次电梯里挤着，我全程贴墙站。', '大得笨重，上手就知道。']
        },
        'tight butt': {
          '闷骚': ['瘦成这样，我抱着都怕硌。', '光看就硌得慌，我没上手，猜的。', '这个臀形我提不起精神。'],
          '直球': ['紧过头就是干瘪，我不投。', '没肉的臀形，看着都累。', '这种没肉的，我看不上。'],
          '舔狗': ['姐姐很瘦，我手都不敢使力。', '怕一抱就折了，真不是嫌弃。', '姐姐多吃两口饭吧，就当我求你了。'],
          '毒舌': ['紧是紧，平也是真平，别骗自己。', '这臀形撑不起裤子，白买。', '瘦成这样还想上榜，门槛该涨涨了。'],
          '海王': ['这种臀形我见过，硌手。', '上回搭她肩，跟搭衣架一样。', '太瘦没肉感，我实话实说。']
        },
        'tall': {
          '闷骚': ['这么高，我站旁边像她带出来的小弟。', '说话得仰头，脖子先扛不住。', '这种身高，我有点发怵。'],
          '直球': ['个子高又不能顶饭吃。', '太高了，亲一下都得踮脚。', '这身高我不吃，直说。'],
          '舔狗': ['姐姐太高了，我站你旁边像个小矮人。', '姐姐弯腰跟我说话，我怪不好意思的。', '我想抱你的腰，手都够不着。'],
          '毒舌': ['高是高，比例要是跟不上就白长。', '电线杆子都直，有用吗。', '进门还得先低头，图什么。'],
          '海王': ['这个身高我试过，站一起像助理。', '跟她并排走，我步子都跟得费劲。', '高是高了，匀称差口气。']
        },
        'short': {
          '闷骚': ['矮了点，站一块我像带妹妹出门。', '低头跟她说话，时间一长脖子酸。', '这个身高，我有点过不去。'],
          '直球': ['这个身高我提不起劲，不装。', '太矮了，站在一块像两代人。', '我不行，真没那心思。'],
          '舔狗': ['姐姐我不嫌矮，可说话时老得弓着背。', '姐姐别恼，我腰不太好，你体谅一下。', '我很想夸，可这个身高我确实有点没辙。'],
          '毒舌': ['个矮不致命，比例不行才致命。', '这身高还想出线，先长个再说。', '跟我说话得仰头，累的是你。'],
          '海王': ['这个身高我处过，出门像带小辈。', '上回朋友问她是不是我妹，我愣了三秒。', '矮点也行，得有曲线，她没占。']
        },
        'college-age people': {
          '闷骚': ['太嫩了，聊天都不在一个频道。', '她说的话题，我接都接不上。', '这种年纪，我迈不出那步。'],
          '直球': ['太嫩了，我张不开嘴。', '这种年纪，我没法下手。', '代沟太深，处不动。'],
          '舔狗': ['姐姐嫌我小也没用，我会长大的。', '我晓得自己幼稚，但我真心。', '姐姐再给我两年，我保准像样。'],
          '毒舌': ['岁数小不碍事，脑子空才碍事。', '先学会照顾自己再谈别的。', '这个年纪想出头，作业写完了吗。'],
          '海王': ['这个年纪的处过，闹腾，累。', '有次约饭，她全程聊段子。', '嫩点无所谓，不懂事才要命。']
        },
        'older people': {
          '闷骚': ['年纪差得多，聊起来总冷场。', '她讲的事，我插不上嘴。', '代沟这东西，藏不住。'],
          '直球': ['太老了，我妈那辈的，我躲。', '这个年纪装嫩，看不过眼。', '我不投，真不投。'],
          '舔狗': ['姐姐我不嫌大，就是怕我家里有意见。', '姐姐别急，我这个年纪确实有点虚。', '我想陪你，可手都不知道往哪放。'],
          '毒舌': ['岁数大没什么，拿岁数压人才烦。', '岁数是你的，别总挂嘴上。', '这把岁数还装嫩，我牙酸。'],
          '海王': ['岁数大的我试过，处处是心眼。', '有次她说请我吃饭，点菜先看折扣。', '岁数大点无所谓，世故就倒胃口。']
        },
        'submissive vibe': {
          '闷骚': ['乖得没边，问什么都是随便，我没辙。', '她什么都点头，我反而不知道聊什么。', '没主见的，我处着没劲。'],
          '直球': ['顺从过头，没劲。', '我要的是女朋友，不是跟班。', '一问她意见，永远是我都行，没意思。'],
          '舔狗': ['姐姐太乖了，我反而不敢大声喘气。', '姐姐什么都听我的，我压力大。', '我想你多说两句，哪怕骂我也行。'],
          '毒舌': ['乖得像个复读机，说一句应一句。', '没主见比没长相还减分。', '这算哪门子魅力，我笑了。'],
          '海王': ['这个类型的处过，没劲，三天就淡了。', '有次我问去哪，她回我两个字，随你。', '乖过头就是没意思，实话。']
        },
        'dominant vibe': {
          '闷骚': ['管得太宽，我在旁边喘气都不敢大声。', '她说话跟下通知一样，我接不住。', '被管着的日子，我过不惯。'],
          '直球': ['强势过了火，就是控制狂。', '别跟我指指点点，没得商量。', '这种管法，我妈都不这么管我。'],
          '舔狗': ['姐姐凶起来我腿肚子都抖，是真怕。', '姐姐让我跪可以，但别当众，我脸皮薄。', '我听话，可别让我喘不过气。'],
          '毒舌': ['强势和没礼貌是两码事，别混。', '控制欲别包装成个性。', '这叫气场，我只看到不讲理。'],
          '海王': ['太压人的我试过，头疼。', '有次我回消息慢了，她打来八个电话。', '讲道理可以压我，不讲理免谈。']
        },
        'kindness': {
          '闷骚': ['好得没边，谁求她都应，我看着都累。', '烂好人的好，我不太敢领。', '这种善良，早晚被人拿捏。'],
          '直球': ['老好人没意思，我明说。', '心地好能当饭吃吗，不能。', '好得没边，我反而不信。'],
          '舔狗': ['姐姐对谁都好，我排队都排不上。', '姐姐把伞借给路人，我在雨里看着。', '你太好了，好得我有点慌。'],
          '毒舌': ['善良是优点，没脾气就是缺点了。', '好人卡你自己收好，我不领。', '对谁都笑，也不怕脸抽筋。'],
          '海王': ['人太好的我见过，跟同事似的。', '有次请她喝奶茶，她转身给了流浪汉。', '人好归好，处着没火花。']
        },
        'delinquency': {
          '闷骚': ['性子太野，我心里发虚，躲着走。', '跟她站一块，我总觉得要出事。', '这种路子，我玩不转。'],
          '直球': ['混社会的我惹不起，躲远点。', '坏可以，蠢不行，这个占齐了。', '这款我不碰，就这一句。'],
          '舔狗': ['姐姐别干坏事，我替你害怕。', '姐姐坏一点我可以，过头了我就哭。', '我胆子小，姐姐玩归玩，别叫上我。'],
          '毒舌': ['不良习气不是个性，是麻烦。', '先把处分消了，再说别的。', '这气质，保安都得多看两眼。'],
          '海王': ['这种路子我碰过，天天出乱子。', '有次她说去兜风，我在派出所做的笔录。', '坏得有底线才刺激，这个过了。']
        },
        'natural musk': {
          '闷骚': ['这个味道，我往后退了半步。', '跟香水没关系，是汗味压不住。', '这股味，我接受不来。'],
          '直球': ['这味儿我闻不了，先走了。', '汗味就是汗味，别包装成女人味。', '先去洗个澡，别的之后再说。'],
          '舔狗': ['姐姐我不嫌，可我鼻子确实有点受罪。', '姐姐别恼，我捏着鼻子夸你行不行。', '我想凑近，可这味儿我有点晕。'],
          '毒舌': ['汗味和体味，听着像，差得远。', '先买瓶洗衣液吧，不贵。', '管这个叫天然，化学老师都哭了。'],
          '海王': ['这个味道处过，冲，回头就忘。', '有次靠得近，我喷嚏打了一路。', '味道淡点行，干净是底线，这个没守住。']
        }
      }
    },
    chaos: {
      praise: {
        '闷骚': ['我投了，别追问我为什么，我说不上来。', '就……还行吧，其实我没细看。', '点完才发现投了票，算了，不撤。', '……她能上榜，说明大家眼睛还行。',
          '我随手点的，别细究。', '这个我有点印象，直接点。', '本来想划开，手先动的。', '{label}是吧，行，记心里了。',
          '理由没有，感觉有，就这样。', '我一般不评论，这次破例。', '……好，投了，别看我。', '今天心情不差，投了，明天再看。'],
        '直球': ['我投了，不解释，票在我手。', '冲就完了，想那么多干嘛。', '这票我认了，谁拦得住。', '这票我投得痛快，谁劝都不好使。',
          '先赞为敬，理由待会儿补。', '看着不靠谱，我也投。', '投了，下一个，别磨叽。', '{label}？行，投了，我认。',
          '别人怎么讲我不在乎，这票我投了。', '跟我投的举个手，不举也行。', '这榜我一天能投八回。', '先投后看，习惯成自然。'],
        '舔狗': ['我投了，姐姐别笑我手快。', '我也讲不清为什么，就是手滑。', '姐姐看看我，我这一票是你的。', '我手比脑子快，反应过来已经投完。',
          '先投一票，别的我慢慢想。', '投了投了，姐姐别拦我。', '不管了，先支持，就这一下。', '{label}？我投，摸着良心投。',
          '我居然点了，姐姐就当没看见。', '反正我认了，票也追不回了。', '就冲这一眼，这票归她。', '我又投了，手自己动的，怪它。'],
        '毒舌': ['我投了，纯属顺手。', '这种也能上榜，行吧，我无话可说。', '闭眼点一个，都差不多。', '我这张票算同情票，别多想。',
          '就这……算了，点都点开了。', '{label}？没话说，赞，下一个。', '我怀疑我手不听使唤。', '这票投得我不太情愿，记上。',
          '行，卖个面子，就一票。', '我投了，意见先收着。', '这榜的含金量，我不评价。', '算了，木已成舟，懒得撤。'],
        '海王': ['我帮你们带个话，先投，细节回头聊。', '这人我有点耳熟，投了。', '群里都投了，我不掉队。', '我这边收到风了，可以投，信我。',
          '传开了，我追了一票。', '这个我不多说，先投为敬。', '{label}？我手里有瓜，投完讲。', '朋友托我投的，我给面子。',
          '这人有点来路，投了不亏。', '口碑过得去，我跟。', '我替她说句好话，就一句。', '先投，细节我真有，回头细说。']
      },
      critique: {
        '闷骚': ['我踩了，别问原因，说不上来。', '不太行，我讲不出具体哪不行。', '说不上哪不对，顺手点了个踩，别怪我。', '……这也能上，我不太理解。',
          '本来不想说，可这一脚已经下去。', '手滑点了个踩，算了，认了。', '……不行，别劝。', '踩。就这个字。'],
        '直球': ['我踩了，不解释，就是看不上。', '这算什么水平，踩，别废话。', '不行就下，别占着。', '这一脚踩得果断，谁说都不行。',
          '别闹，这一脚算我的。', '这也配？我踩。', '我踩得半点不带犹豫。', '就冲这个，我反手就是一脚。'],
        '舔狗': ['我踩了，姐姐别怪我，我说不出口夸。', '不合我胃口，踩，姐姐别生气。', '我实在憋不出好话，只能踩。', '我点了，是踩，姐姐。',
          '这个我不行，踩了，别劝。', '别怪我，我是真起不了劲。', '原本想投的，结果点错了，将错就错。', '踩都点下去了，停不下来。'],
        '毒舌': ['就这？踩，下一个，别磨叽。', '我笑了，是真没忍住。', '建议挪榜，别占位。', '这一脚我踩得心安理得。',
          '没话可讲，踩，就这样。', '{label}？这票我给不下去。', '这榜的门槛在哪，我找不着。', '踩了，就这态度。'],
        '海王': ['这个我帮不了，踩了，别怨我。', '我熟人说不成，我信他。', '群里都在劝别投，我补一脚。', '我这边打听到的，不太行。',
          '{label}？我这儿有料，踩。', '别传了，就让它凉着。', '风评不行，我不解释。', '我替你们避个雷，踩，记上。']
      }
    }
  };

//__U159 BROTHER_DOUBT__
  var BROTHER_DOUBT = {
    '闷骚': ['……我记着她原来是{label}，可能记岔了。', '我印象里她是{label}，改得有点突然。'],
    '直球': ['等等，她原来是{label}，谁动的手。', '她之前{label}，现在这算什么。'],
    '舔狗': ['咦，她不是{label}吗，是我看花眼了？', '改之前是{label}吧，姐姐，你别吓我。'],
    '毒舌': ['这人原来是{label}吧，什么时候改的，没人通知我。', '改口之前是不是{label}，给个解释。'],
    '海王': ['我拿到的版本是{label}，现在变了？', '群里传的都是{label}，这一下改得不声不响。']
  };

//__U160 GAY_LINES__
  var GAY_LINES = {
    rational: {
      praise: {
        'big dick': {
          '闷骚': ['……他换衣服的时候我正好路过，眼睛都没地方放。', '我没有故意去量，可那条裤线实在遮不住。', '嗯，这个尺寸，确实唬人，我想再确认一次。'],
          '直球': ['这尺寸我认，一个字，服。', '够猛，我看第一眼就决定投他了。', '这分量摆在这，票我给了。'],
          '舔狗': ['哥的尺寸，我光是听见别人提就心跳。', '我嘴笨，夸不出来，就知道一直咽口水。', '哥别笑我，我这是第一次离这么近。'],
          '毒舌': ['我准备了一晚上的挑刺，看到实物全删了。', '就冲这尺寸，我的毒舌今天歇业。', '行，这个我服，心服，但我不说第二遍。'],
          '海王': ['我摸过的不算少，他这个能排进前三。', '见过大的，没见过这么称手的。', '我第一眼就知道，这货进名单没悬念。']
        },
        'small dick': {
          '闷骚': ['……小小一只，其实最顺手，我私下这么想。', '个头不大，形状很精神，我记下了。', '嗯，这种握起来踏实，我不图排场。'],
          '直球': ['小有小的好，我从不嘴硬。', '一把能攥住，踏实。', '这尺寸，省力气，还好看。'],
          '舔狗': ['哥，小小的多好，我一只手就能护全。', '我不挑大小，哥愿意理我就行。', '哥别在意别人怎么说，我稀罕。'],
          '毒舌': ['尺寸吃亏，形状倒是争气。', '小没事，别软塌塌就行。', '这票我给了，小但没毛病。'],
          '海王': ['小号的我也有过，这个品相算上乘。', '别急着下结论，小号也有好货。', '放人堆里不显，放手里刚好。']
        },
        'plumpness': {
          '闷骚': ['……有点肉，抱起来肯定踏实。', '软乎乎的，看着就想靠上去。', '嗯，冬天抱着这种，比暖气管用。'],
          '直球': ['有肉才有意思，骨头架子一边去。', '这肉感，我举双手投票。', '这肉感摆在这，票跑不了。'],
          '舔狗': ['哥，肉肉的多好，靠着像抱了床被子。', '哥软乎乎的，我看了就想黏上去。', '哥千万别节食，这手感千金不换。'],
          '毒舌': ['有点肉，至少不硌人，这点我夸。', '这个分量，好评，但别再加了。', '及格了，肉长对了地方。'],
          '海王': ['这身板我枕过，回弹手感一流。', '肉感在线，名字我记下了。', '嫌肉的都不懂行，这种才禁得住抱。']
        },
        'muscles': {
          '闷骚': ['……他挽袖子时露出的手臂，我记到现在。', '不夸张，胜在匀称，这种最耐看。', '嗯，一看就是能扛事的身板。'],
          '直球': ['这胳膊这腿，一看就是天天泡健身房。', '肌肉就是名片，这张我收了。', '这线条，我给满分，不多说。'],
          '舔狗': ['哥这身肌肉，我站旁边像根竹竿。', '哥能教我练吗，我请客都行。', '哥别笑我，我刚才看入迷了。'],
          '毒舌': ['练得可以，至少不是充气的。', '线条我给过，比我预想的好。', '总算来个不糊弄的，勉强入眼。'],
          '海王': ['这身板我见过不少，他的比例最顺眼。', '练过的人，体力就是不一样，我试过。', '名字我记下了，回头约着一起练。']
        },
        'big butt': {
          '闷骚': ['……他走路时那个弧度，我没敢多看。', '从背后看，我确实走了几次神。', '嗯，这臀形，看一眼就忘不掉。'],
          '直球': ['这臀形，我直接给满分。', '后边这个弧度，谁看谁迷糊。', '从后面看过去，绝了，不夸张。'],
          '舔狗': ['哥这臀形，我多看两眼都怕冒犯。', '哥，我就想轻轻拍一下，行吗。', '哥别转过来，我怕我脸红，哥。'],
          '毒舌': ['臀形这块，我挑不出毛病。', '弧度是真好，但人别飘。', '过关了，这票我投得不冤。'],
          '海王': ['我见过的不少，他的翘法最正。', '这弧度进名单，没什么好商量的。', '先不看别的，光这个就值一票。']
        },
        'tight butt': {
          '闷骚': ['……他的臀线收得很干净，我偷看了几眼。', '紧实，穿什么裤子都撑得住。', '嗯，背影很精神，我没撒谎。'],
          '直球': ['这臀线，穿牛仔裤就是海报。', '紧实才上镜，这票我给了。', '这线条，我能站在他后面看一天。'],
          '舔狗': ['哥的臀线，比我画的速写还标准。', '哥随便套条裤子都好看，我没开玩笑。', '哥别赶我，我就站后边多看两眼。'],
          '毒舌': ['线条利落，没有多余的东西。', '知道练臀的，好歹上点心。', '好评，这票投得我心服。'],
          '海王': ['这臀线我描过，他的比例能打。', '紧实的手感，摸过才知道妙。', '先记进名单，别的回头再验。']
        },
        'tall': {
          '闷骚': ['……他个子高，我站旁边自动矮半头。', '腿长，走两步我眼睛就跟过去了。', '嗯，个子高，气场就是足。'],
          '直球': ['这腿长，我服，不服不行。', '个子高就是优势，还用说。', '这身高，加分加满，别客气。'],
          '舔狗': ['哥好高，我跟哥说话得仰着脖子。', '哥站我旁边，我像被领去开家长会。', '哥要牵我，我踮脚也够，哥。'],
          '毒舌': ['身高这块，确实没得黑。', '加分可以，站直了别浪费。', '还行，起码省得我低头找他。'],
          '海王': ['高个子我约过，腿一迈开气场全开。', '这身高站身边，排面是有了。', '个子高不算完，比例对了才值钱。']
        },
        'short': {
          '闷骚': ['……小小的，抱起来刚好拢在怀里。', '不用仰头，说话刚刚好。', '嗯，这种个头，看着就想护一下。'],
          '直球': ['矮点怎么了，一把就能扛走，多好。', '个头小不占地方，我喜欢。', '这身高，加分，可爱加分。'],
          '舔狗': ['哥，小小的多好，我一伸手就能搂住。', '哥别在意个子，我反而觉得亲近。', '哥让我抱一下，这回不用踮脚了。'],
          '毒舌': ['个头吃亏，好在比例没垮。', '矮点没事，至少省得我仰头。', '这高度，跟我并排走不突兀。'],
          '海王': ['小个子我抱过，单手就拎得动。', '身高不抢戏，反倒耐看。', '小个子的好，得细品，我不多解释。']
        },
        'college-age people': {
          '闷骚': ['……同龄的，说话不用费劲。', '清清爽爽的，看着就舒服。', '嗯，能一起抢食堂的，差不到哪去。'],
          '直球': ['就要这岁数的，再大就聊不来了。', '同届才好混，没代沟。', '这年纪，加分，正是好玩的时候。'],
          '舔狗': ['哥跟我差不多大，是不是说明我有戏。', '同岁的哥，逃课我都陪着。', '哥别嫌我毛躁，我会改的。'],
          '毒舌': ['岁数合适，说话不费劲。', '这个年纪，至少没被社会腌入味。', '至少是个学生样，不算亏。'],
          '海王': ['同龄的最好约，一个电话就出门。', '这岁数放得开，玩什么都尽兴。', '先别急着定，这个年纪的我还认识一打。']
        },
        'older people': {
          '闷骚': ['……年长些的，一个眼神就知道你要什么。', '稳稳当当的，待着踏实。', '嗯，比我大的，我反而更放心。'],
          '直球': ['年长的会疼人，我直说。', '成熟就是加分项，没得辩。', '别找毛头小子了，要找就找这种。'],
          '舔狗': ['哥比我大也没事，我全听哥的。', '哥说话做事都稳，我学着点。', '哥让我照顾你，我学东西很快的。'],
          '毒舌': ['岁数大点，至少不毛躁。', '阅历摆在这，加分没毛病。', '至少聊得来，不费劲。'],
          '海王': ['年长的我交往过，省心是真省心。', '这岁数懂分寸，不用教。', '别嫌年纪，熟透了才入味。']
        },
        'submissive vibe': {
          '闷骚': ['……他乖乖的，我总想使点坏，是不是过分了。', '他点头说好的样子，我记了好几天。', '嗯，我说东他不往西，这感觉挺妙。'],
          '直球': ['听话的才省心，没别的。', '这种我说了算的，投了。', '乖的招人疼，这票我给了。'],
          '舔狗': ['哥让我往东，我绝不往西。', '哥别嫌我黏，我就想跟在哥身后。', '哥说什么都对，我负责点头。'],
          '毒舌': ['听话是听话，省心是省心。', '乖是乖，别乖得没魂了。', '不抬杠这点，算他过关。'],
          '海王': ['乖的我带过，怎么安排怎么是。', '这类型好带，不费口舌。', '乖要有度，太顺从就没劲了。']
        },
        'dominant vibe': {
          '闷骚': ['……他盯着我的时候，我连呼吸都不敢出声。', '被他按住那一下，我居然没有挣开。事后想起，还有点回味。', '他语气一沉，我整个人就老实了。'],
          '直球': ['这气场，我当场服软。', '这种能镇住我的，投了。', '别对我客气，我吃这一套。'],
          '舔狗': ['哥凶我的样子，我其实也喜欢。', '哥让我做什么，我麻溜照办。', '哥愿意管我，说明哥还拿我当自己人。'],
          '毒舌': ['气场够硬，好在不装。', '这份强势，我给过。', '能镇场，这我认。'],
          '海王': ['强势的我处过，节奏都被他带着走。', '这气场，站在人群里一眼就是头。', '先别服软，我还想再扛两轮。']
        },
        'kindness': {
          '闷骚': ['……他对谁都好，我偷偷记下来了。', '温柔是藏不住的，我一眼就看出来了。', '嗯，小事上都替人想着，很难得。'],
          '直球': ['善良的男生不多见，加分。', '对食堂阿姨都客气的，错不了。', '这种才值得托付，我投了。'],
          '舔狗': ['哥这么温柔，我把自己搭上都行。', '哥对谁都好，我酸归酸，还是喜欢哥。', '哥别对别人也这么好，我会难受。'],
          '毒舌': ['人确实不错，不装。', '这教养，好评，没话说。', '这榜总算有个正常人，行。'],
          '海王': ['人缘好的不少，温柔到这个份上的少见。', '善良是好事，但得有点意思，这个正好。', '名字记下了，性格分拉满。']
        },
        'delinquency': {
          '闷骚': ['……他坏坏的样子，我多看了好几眼。', '他斜眼笑的那一下，我心跳漏拍。', '嗯，这种危险劲儿，怪有吸引力的。'],
          '直球': ['坏点才有意思，我投了。', '我就吃这种不乖的，来劲。', '太乖的没劲，这种带感。'],
          '舔狗': ['哥坏坏的样子，我反而更心动了。', '哥别对我使坏，我会当真的。', '哥让我做什么都行，使坏我也认。'],
          '毒舌': ['坏得有型，好在不油。', '这股痞劲，我给过。', '真痞不装，这点还行。'],
          '海王': ['这类型我混过，够野。', '坏行，但得带脑子，这个还行。', '先说好，坏男人的嘴，听一半就够。']
        },
        'natural musk': {
          '闷骚': ['……他身上的味道，我偷偷记在心里了。', '不是香水味，是洗过澡的干净气。', '嗯，一靠近，我心跳就快了半拍。'],
          '直球': ['这味道，我闻一次就记住。', '不是香水，是纯男人味。', '这味儿，我投了，不解释。'],
          '舔狗': ['哥身上的味道，我闻一次就记一辈子。', '哥别喷香水，本来的味道最好闻。', '哥让我靠近一点，我就闻一下，哥。'],
          '毒舌': ['味道不冲，算好闻。', '这体味，我勉强点个头。', '难得，不是化学香精味。'],
          '海王': ['这味儿我闻过不少，他的最自然。', '体味行，淡一点最好，这个合适。', '先别急着下结论，味儿好不代表人好。']
        }
      },
      critique: {
        'big dick': {
          '闷骚': ['……太大了，我第一反应是往后躲，说不上为什么。', '看着唬人，可我不太敢靠近，怕疼。', '嗯，这种我还是不投了，心里发怵。'],
          '直球': ['大管什么用，我又不是来搬砖的。', '光有个尺寸，别的我不买单。', '票我不给了，原因就一条：太大。'],
          '舔狗': ['哥，我不是嫌，我是不敢接。', '哥别生气，我腰板脆，接不住这尺寸。', '我实话讲，这个尺寸我有点怵，哥。'],
          '毒舌': ['光长个头，形状像半成品，白瞎这尺寸。', '尺寸是有了，美感还在路上。', '榜是这么上的？评委今天集体放假？'],
          '海王': ['这种尺寸我上手过，十有八九中看不中用。', '大而不挺，就像盖了层棉被，没劲。', '见过世面的都知道，光会大没用。']
        },
        'small dick': {
          '闷骚': ['……说实话，太小了，握上去心里空落落的。', '我给了它机会，手感还是差点意思。', '嗯，这票我留一留，下次再看。'],
          '直球': ['这也太含蓄了，我直说：不够。', '我手大，握不住，没辙。', '我不投，理由就俩字：太小。'],
          '舔狗': ['哥，我哪敢嫌，就是握上去空空的。', '我想夸，可手一放上去，词穷了。', '哥别怪我，我是真没摸出名堂。'],
          '毒舌': ['小就算了，形状也摆烂，这票难给。', '小就小吧，精气神总得有。', '上榜标准是抓阄定的吧。'],
          '海王': ['这号我经手过，跟喝白开水似的。', '小我不嫌，手感为零，这就说不过去。', '好不好用，手一搭就知道，这单得退。']
        },
        'plumpness': {
          '闷骚': ['……这个分量，我胳膊真架不住。', '软过头了，压下来我半天喘不上气。', '嗯，这票我下不去手。'],
          '直球': ['胖就是胖，别拿丰腴当掩护。', '这体格，先跟跑步机处一处。', '这票我不投，下一位。'],
          '舔狗': ['哥，我不嫌，就是腰实在吃不住。', '哥别生气，我这小身板不争气。', '我想抱来着，试了两下没挪动，哥。'],
          '毒舌': ['丰腴和胖之间，隔着一张健身卡。', '先量量腰围，再谈曲线。', '这都能叫身材，衣柜里的镜子会哭。'],
          '海王': ['这体量我抱过，半夜胳膊麻到天亮。', '肉多不怪你，压人就是你的错。', '经验告诉我，这号费床垫。']
        },
        'muscles': {
          '闷骚': ['……太壮了，站他旁边我喘气都小声。', '硬邦邦的，像抱着块门板。', '嗯，这票我让给别人。'],
          '直球': ['练这么大块，是要去参加比赛吗。', '肌肉不等于好用，我直说了。', '这票我不给，告辞。'],
          '舔狗': ['哥是很厉害，可我胳膊短，抱不过来。', '哥，我怕您稍微用力，我就散架了。', '我配不上哥，我这体格像棵豆芽。'],
          '毒舌': ['练成这样，除了摆造型还会别的吗。', '肌肉是长了，脑子还在原地。', '这票我给不了，观赏性为零。'],
          '海王': ['这体格我掂量过，硬得咯手。', '肌肉过了头，手感像搓衣板。', '过来人一句话：太壮的，觉都睡不安稳。']
        },
        'big butt': {
          '闷骚': ['……太大了，走起路来晃得我眼花。', '我不是故意看，是它自己往眼里跑。', '嗯，这票我投不下去。'],
          '直球': ['大不等于好看，这道理很难懂吗。', '这尺寸入不了我的眼，直说。', '这票不投，晃得我眼晕。'],
          '舔狗': ['哥，我不嫌，就是有点看不过来。', '哥别生气，我怕我抱不结实。', '词到嘴边全咽了，实在夸不出口，哥。'],
          '毒舌': ['这臀围，教室椅子在抗议。', '光长肉不长形，白搭。', '形都散了，这票免谈。'],
          '海王': ['这种我见识过，转个身都费劲。', '大有大的讲究，没形就是灾难。', '老手一眼就能看出，这号虚有其表。']
        },
        'tight butt': {
          '闷骚': ['……太紧了，看着像木雕，我不敢碰。', '没肉，抱起来硌得肋骨疼。', '嗯，这票我不投了。'],
          '直球': ['紧过头了，跟木板似的。', '没肉感，这票给不了。', '这臀形太干瘪，我欣赏不来。'],
          '舔狗': ['哥，你太瘦了，我怕抱着硌手。', '哥别怪我，我这双手没地方放。', '我搜肠刮肚想夸，最后只憋出一句对不起，哥。'],
          '毒舌': ['紧是紧，可惜是往瘪里紧。', '瘦成一张纸，风一吹就贴墙了？', '这都能夸，评委是闭眼投的吧。'],
          '海王': ['这臀形我试过手，两手一拢全是骨头。', '紧要有肉垫着，光紧没用。', '过来人劝一句，这种硌得慌。']
        },
        'tall': {
          '闷骚': ['……太高了，我跟他说话脖子累。', '差太多了，我踮脚也够不着他的肩。', '嗯，个头这事，我图个够得着。'],
          '直球': ['高能当饭吃吗，我反正不买单。', '亲一口要踩凳子，太折腾。', '不投，我脖子不答应。'],
          '舔狗': ['哥太高了，我抱过去只到哥的胸口。', '哥别笑我，我踮脚也没用。', '我酝酿了半天，一仰头就全忘了，哥。'],
          '毒舌': ['高是高，上半身和下半身五五开？', '瘦高一条，像根晾衣杆。', '票就不给了，光长个没长开。'],
          '海王': ['这身高我相看过，站旁边像被审问。', '高没问题，别驼成虾米。', '高个子的苦，处过的都懂。']
        },
        'short': {
          '闷骚': ['……太矮了，走一起像带着表弟出门。', '并排走的时候，我总想帮他背书包。', '嗯，这票我先放着。'],
          '直球': ['太矮了，站一起我像他监护人。', '这身高，恕我不投票。', '太迷你了，这票没法给。'],
          '舔狗': ['哥，我不嫌，就是总得弯着腰讲话。', '哥别生气，我怕一抱起来哥就腾空了。', '我抓了半天词，最后只能说一句可爱，哥。'],
          '毒舌': ['矮不是事，矮还五短才是事。', '这身高上榜，评委是蹲着评的吗。', '先回去睡够长个，再谈上榜。'],
          '海王': ['这号我揽过肩，跟拐了个学弟似的。', '矮不怕，怕的是又矮又没看头。', '行家都摇头，这号带出去像接孩子。']
        },
        'college-age people': {
          '闷骚': ['……太嫩了，说话像隔了辈。', '聊不到一块，我干笑了好几回。', '嗯，这票我不投。'],
          '直球': ['太幼稚，我处不来。', '这岁数，算了，等两年再看。', '我要的是男的，不是同班同学。'],
          '舔狗': ['哥别嫌我小，我会学着懂事的。', '我承认我嫩，可心意不假。', '哥给个机会，我保证不拖后腿。'],
          '毒舌': ['岁数小没事，脑子没长才是事。', '先把袜子洗明白，再谈别的。', '这岁数上榜，是来评选三好学生？'],
          '海王': ['这岁数我处过几任，精力旺得烦人。', '嫩是嫩，可惜不懂事。', '处过的都说，这号谈起来像当爹。']
        },
        'older people': {
          '闷骚': ['……太年长了，聊天像面试。', '他说的话题，我接不上几句。', '嗯，我还是想找同龄的。'],
          '直球': ['太老了，我爸见了都得喊哥。', '这年纪，恕我下不去手。', '太熟了，我过不去心里那关。'],
          '舔狗': ['哥，我不嫌大，就是我爸妈那边难说。', '哥别生气，我总怕自己太幼稚配不上。', '我想陪哥，可步子总有点跟不上，哥。'],
          '毒舌': ['岁数大没事，油腻才要命。', '叔，别硬装年轻人。', '这岁数装嫩，镜子同意吗。'],
          '海王': ['这个岁数我接触过，三句话不离当年勇。', '年纪大不怕，怕的是不修边幅。', '圈子里的都说，这号处起来像开班会。']
        },
        'submissive vibe': {
          '闷骚': ['……太软了，问他吃什么都回随便。', '事事都听我的，我反而不踏实。', '嗯，我还是想找个有主意的。'],
          '直球': ['太听话了，一点脾气没有，没劲。', '我要的是男朋友，不是跟班。', '软成这样，我不投。'],
          '舔狗': ['哥太乖了，我反而不太会处。', '哥别事事都顺着我，我接不住。', '我想护着哥，可哥软得我使不上劲，哥。'],
          '毒舌': ['顺从是顺从，可存在感约等于零。', '有点主见，是犯法吗？', '这也算魅力，评委睡醒了没。'],
          '海王': ['这类型我约过，问十句答半句。', '乖可以，别乖得像张白纸。', '过来人都明白，这种处着像唱独角戏。']
        },
        'dominant vibe': {
          '闷骚': ['……太强势了，他说话我大气都不敢出。', '连我先迈哪只脚都要管，喘不过气。', '嗯，我不喜欢被指挥。'],
          '直球': ['强势过了头，就是控制欲。', '这气场我不买账，明说。', '少对我发号施令，这票不投。'],
          '舔狗': ['哥凶起来我腿肚子打转，可我还是喜欢。', '哥别真生气，我听话还不行吗。', '哥，我撑不住这气场，可我不走，哥。'],
          '毒舌': ['强势和没教养，隔着一条线。', '控制欲就别包装成魅力了。', '这也能叫气场，我只闻到爹味。'],
          '海王': ['这类型我试过，说一不二，累得慌。', '强势行，分寸感得跟上，这个差点。', '我是过来人，这种处着像蹲号子。']
        },
        'kindness': {
          '闷骚': ['……太老好人了，谁开口都答应。', '帮人帮到自己吃亏，我看不下去。', '嗯，好过头了，反而不真实。'],
          '直球': ['老好人，我提不起劲。', '善良不能当饭吃，省省。', '这票我不投，没商量。'],
          '舔狗': ['哥太善良了，我怕哥被人白使唤。', '哥别对谁都掏心窝，我看了心疼。', '我喜欢哥，可哥好说话得让我着急，哥。'],
          '毒舌': ['善良是优点，无聊是副作用。', '好人卡收好，我就不谢了。', '这也叫魅力？我只看到个应声虫。'],
          '海王': ['这类型我深聊过，无聊到打哈欠。', '善良没问题，但得有趣，这个缺货。', '朋友处过的都说，这号像开公司例会。']
        },
        'delinquency': {
          '闷骚': ['……太混了，我见了他绕着走。', '没谱的感觉，让我想退后一步。', '嗯，我还是想要踏实点的。'],
          '直球': ['混社会的，恕不投票。', '坏可以，蠢是真不行。', '这票我不给，别问为什么。'],
          '舔狗': ['哥别真去闯祸，我会担心的。', '哥坏一点我稀罕，可别犯浑。', '我想陪哥疯，可我胆子小，哥。'],
          '毒舌': ['不良习气不是魅力，是扣分项。', '先把作业交齐，再谈帅。', '这也能叫帅，我只看到通报栏。'],
          '海王': ['这类型我打过交道，三天两头有人找上门。', '坏不是不行，底线得有，这个没谱。', '听我的，这种人沾上甩不掉。']
        },
        'natural musk': {
          '闷骚': ['……味道有点重，我不动声色地退了半步。', '不是香水的事，是没洗干净。', '嗯，这个我真受不了。'],
          '直球': ['味儿太大了，先去冲个澡。', '这不是男人味，是汗臭味。', '这票不投，我鼻子受不了。'],
          '舔狗': ['哥，我不嫌，就是鼻子有点扛不住。', '哥别生气，我打个喷嚏不是有意的。', '我想靠近，可这味儿冲得我发晕，哥。'],
          '毒舌': ['体味和体臭，一字之差。', '洗衣液了解一下，三块九一袋。', '这也叫天然，我只闻到隔夜汗。'],
          '海王': ['这味儿我领教过，太冲，绕道走。', '味儿不冲就行，但得干净，这个打折扣。', '我身边人都捂鼻子，这号得先洗澡。']
        }
      }
    },
    chaos: {
      praise: {
        '闷骚': ['……我投了，没想那么多，就看着顺眼。', '我本来想划走的，手滑点了，就随它去吧。', '说不出哪好，反正这一票我给了。', '……行吧，我投都投了，别追着我问理由。',
          '我投票的时候心挺虚的，现在也说不清。', '先声明，我没认真看，票已经投了。', '这一票投完，我心里居然挺踏实。', '{label}？行，这人我有印象了。',
          '投票界面我看了三遍才点的确认。', '没人知道是我投的，挺好。', '公道讲，这人我看着不讨厌。', '今天心情还行，这票就当攒个人情。'],
        '直球': ['我投了，理由简单：顺眼。', '这票我给了，干脆点。', '不用纠结，投就完了。', '我这一票，闭着眼按的，不后悔。',
          '支持，没二话。', '这人不差，我投得不含糊。', '{label}？行，我认，这票给了。', '我看行，先赞一个，剩下再说。',
          '投了，下一位，动作快点。', '这榜我投了，谁拦跟谁急。', '票我给了，懒得多说。', '票先投了，回头再看人。'],
        '舔狗': ['我投了，哥要是看到就好了。', '手比脑子快，点完才发现自己投了。', '这票我投得心甘情愿，哥别笑我。', '哥上榜，我第一票就是哥的。',
          '我谁都不看，就投哥一个。', '投完这一票，我今天就没白过。', '{label}？我投，我闭着眼也投。', '哥的名字出现在榜上，我手都抖了。',
          '我这一票不算什么，可心意很足。', '哥要是来谢我一句，我能乐一整天。', '先投了，哥回头看我一眼就值。', '我投完了，还帮哥喊了几个同学。'],
        '毒舌': ['行，这票我投了，别指望我夸。', '这票我点得挺不乐意，但没撤回。', '我投的是同情票，别多想。', '随手一点，没想到这人还行。',
          '我这票给得勉强，可没打算收回来。', '这票点下去，我心里堵得慌。', '{label}？呵，我投了，仅此一票。', '这票我投了，回头别让我后悔。',
          '榜里一堆充数的，这人算能看的。', '我投了，就当给榜上留点活口。', '这票不白投，我记着账呢。', '行吧，这票算我发善心。'],
        '海王': ['这票我先投着，人我回头再细品。', '圈里风声还行，我随一票。', '我上过手的不算少，这个可以赌一把。', '榜单这东西，我信数据，票先给了。',
          '这人的事我听过几句，这票值。', '先赞一个，细节改天单独聊。', '{label}？有意思，这票我押了。', '跟票，我这一票压在他身上。',
          '这人有点门道，我投得挺有底。', '口碑没崩，票我先放这。', '我帮你们投了，回头请我喝奶茶。', '这票算长线投资，等着看吧。']
      },
      critique: {
        '闷骚': ['……我踩了，没什么特别的原因。', '嗯，不太行，我也说不上来哪不好。', '这票我下不去手，只能踩。', '……说实话，我连解释都懒得解释。',
          '我本来不想表态的，可实在没忍住。', '对不起，我手滑点了踩，就没改。', '算了，这一踩我不撤回。', '踩完我又有点不忍，可票已经出去了。'],
        '直球': ['我踩了，理由就一个：不行。', '这什么水平，也敢上榜。', '不用废话，踩。', '这票给不了，没得说。',
          '我踩得不带犹豫。', '别占着位置了，下去。', '这都能上榜，榜单是没人了。', '踩了，有话当面讲。'],
        '舔狗': ['我踩了，哥别怪我，我真下不去手夸。', '不是哥不好，是我跟哥没缘分。', '这一踩，我心疼了自己好半天。', '哥，对不起，这票我实在投不动。',
          '我本来想昧着良心投的，没做到。', '踩完我都不敢看哥的脸色。', '这票踩得我手都在抖，哥。', '哥要是生气，我这就去面壁。'],
        '毒舌': ['我踩了，别问我为什么，明摆着。', '这票踩得我心安理得。', '建议下榜，把位置让给别人。', '上榜的门槛，是越来越低了。',
          '我没什么好说的，只能踩。', '{label}？恕我笑不出来，踩。', '踩了，不用谢，应该的。', '这榜单再这么下去，我改行当评委算了。'],
        '海王': ['这票我没法帮，踩了，别怪我。', '圈里反馈一般，我跟踩。', '我收到的小道消息，不太妙，这票不能留。', '这单我帮你们避个雷，记住欠我个人情。',
          '口碑已经崩了，我不踩说不过去。', '{label}？我这儿的说法可不好听，这票我不押。', '这票我先踩，回头再跟你们细说。', '这票踩得没悬念，明眼人都看得出。']
      }
    }
  };

//__U161 GAY_DOUBT__
  var GAY_DOUBT = {
    '闷骚': ['……我印象里他本来是{label}。', '前两天看还是{label}，改得挺突然。'],
    '直球': ['等等，他原来不是{label}吗，谁改的。', '之前明明写的{label}，这一下算什么。'],
    '舔狗': ['哥不是{label}吗，是我记岔了？', '改之前写的{label}，哥你别吓我。'],
    '毒舌': ['原来标的是{label}吧，什么时候换的，没人通知。', '改口前是不是{label}，给句准话。'],
    '海王': ['我这边记的是{label}，突然就变了。', '群里口径一直是{label}，改得没声没响。']
  };

//__U162 LESBIAN_LINES__
  var LESBIAN_LINES = {
    rational: {
      praise: {
        'big tits': {
          '闷骚': ['……她那里是真的软，我瞄一眼就赶紧看别处。', '我不是故意盯着看，可那轮廓实在太显眼。', '嗯，这种尺寸，埋进去应该很舒服。'],
          '张扬': ['这胸也太犯规了，我夸得很大声。', '别的不说，这尺寸摆在那，我服。', '姐妹们，这条我第一个投，谁有意见来找我。'],
          '花痴': ['好软，好想埋进去，我光是想想就笑。', '这个尺寸长在姐姐身上，我眼睛都看直了。', '女孩子就是可以又软又满，我夸都夸不过来。'],
          '毒舌': ['行吧，胸确实大，我勉强给个高分。', '本来想挑刺的，看到这个我先闭嘴。', '就冲这个尺寸，我给个临时好评。'],
          '交际花': ['这个我听过，手感是真好，不是吹的。', '姐妹群里已经讨论过了，评价很高。', '这种身材很抢手，别犹豫。']
        },
        'small tits': {
          '闷骚': ['……小的其实更合手，我不好意思说。', '不大，但很挺，我看着就精神。', '嗯，这种尺寸刚好，手放上去正合适。'],
          '张扬': ['小的才好，别笑，我话就放这儿。', '一手刚好握住，这叫合手。', '这个尺寸我能玩一晚上，信不信由你。'],
          '花痴': ['小小的也很可爱，我什么都喜欢。', '大小我都不挑，她让我碰就行。', '小小的，我一手就能护住，姐姐。'],
          '毒舌': ['尺寸不大，但形状还行，我不挑。', '小不是问题，挺才是硬道理。', '行，这个我不吐槽，够用。'],
          '交际花': ['上次见她就注意到了，小小一只，但站姿很挺。', '别嫌小，手感好的话一样加分。', '这个尺寸不抢眼，可越看越顺眼。']
        },
        'plumpness': {
          '闷骚': ['……肉肉的，抱着应该很暖和。', '软一点的，靠上去整个人都松下来。', '嗯，冬天抱着这样的，比什么都实在。'],
          '张扬': ['我就喜欢有肉的，抱着才有实感。', '软乎乎的，比骨头架子强一百倍。', '这个肉感我可以，你们别跟我抢。'],
          '花痴': ['姐姐肉肉的好可爱，我抱着就不想松手。', '软软的，我整个人都能陷进去，太幸福了。', '姐姐别减肥，这个手感天下第一。'],
          '毒舌': ['肉感这块我认，比干瘦的好太多。', '丰腴是加分项，我不多嘴。', '行，抱着不硌人，这点没得挑。'],
          '交际花': ['这种我抱过，靠上去那叫一个踏实。', '肉感够，手感稳，可以进我名单。', '别嫌肉，软的有软的好处，这是实话。']
        },
        'muscles': {
          '闷骚': ['……她手臂的线条很利落，我忍不住多瞄几下。', '不夸张，但绷起来那一下很结实。', '嗯，被她揽住的话，我大概挣不开。'],
          '张扬': ['这腰这腿，练过的一眼就看得出。', '有肌肉的女生才带劲，这事不用争。', '这个线条我当众夸，谁都别拦。'],
          '花痴': ['姐姐这身材太绝了，我站旁边像根豆芽菜。', '姐姐练得这么好，肯定很自律，我学都学不来。', '这线条我蹲着看，姐姐别笑我。'],
          '毒舌': ['练得还行，没到吓人的份上，给过。', '这个线条我挑不出毛病，算你过关。', '不是纸片人这点，我先给个辛苦分。'],
          '交际花': ['这种我见过不少，她这个比例排得上前几。', '有肌肉的女生，动起来是真有劲。', '练得不错，我给她记了一笔。']
        },
        'big butt': {
          '闷骚': ['……她屁股很翘，我尽量管住自己的眼睛。', '从后面看会走神，这不能全怪我。', '嗯，这个臀形，我看一眼就忘不掉。'],
          '张扬': ['这屁股我给满分，扣分的都是外行。', '这个臀形我抢着夸，排队去。', '别的不说，这臀形绝了，我投她。'],
          '花痴': ['姐姐这屁股也太犯规了，我站在后面腿都挪不动。', '姐姐让我拍一下就好，我不贪心。', '这臀形我看一下午都不腻，姐姐。'],
          '毒舌': ['屁股这块确实可以，我不抬杠。', '这个臀形勉强夸一句，记得请我吃饭。', '行，这条我放行，别骄傲。'],
          '交际花': ['这个我见过差不多的，她这个更翘一点。', '手感应该不错，先记上。', '别急着夸，等我上手再下结论，目前看着行。']
        },
        'tight butt': {
          '闷骚': ['……她臀线很利落，我没忍住多看了几眼。', '紧实，穿牛仔裤特别有型。', '嗯，从后面看，整个人都利索。'],
          '张扬': ['这臀线我当场夸，牛仔裤随便穿。', '紧实才好看，松垮的不入我眼。', '这个线条我能盯着看一整天。'],
          '花痴': ['我跟你说，姐姐这臀线也太好看了，我走她后面会忘路。', '姐姐穿什么都好看，我排队夸。', '这线条我看一次记一年，姐姐别赶我。'],
          '毒舌': ['线条不错，没赘肉，这回我没话说。', '知道练的没几个，这算一个。', '行，这个臀形我给过，不刁难你。'],
          '交际花': ['上次见她穿牛仔裤，这臀线我记到现在。', '紧实有紧实的好处，信我没错。', '先记一笔，剩下的回头再看。']
        },
        'tall': {
          '闷骚': ['……她个子很高，我站旁边只到她肩膀。', '腿真长，我偷看了不止两眼。', '嗯，高个子女生，气场压我一头。'],
          '张扬': ['这腿这身高，我服气。', '高个子才带劲，我跟你说，走街上都亮眼。', '这个身高我给她加到满分。'],
          '花痴': ['姐姐好高，我看她得仰起整个脑袋。', '姐姐这身高，我站旁边像她跟班。', '姐姐让我牵一下手就好，踮脚我也够。'],
          '毒舌': ['身高这块没得说，我站直了还矮一截。', '这个身高给你加分，前提是别驼背。', '行，至少我不用低头找她。'],
          '交际花': ['我认识一个高个子，腿长的确实不一样。', '这个身高可以，并排走有排面。', '先别吹，比例好才算数。']
        },
        'short': {
          '闷骚': ['……她个子小小的，正好能搂进怀里。', '不用仰头，说话能看着眼睛，很舒服。', '嗯，娇小一点，让人想挡在前面。'],
          '张扬': ['矮个子才可爱，我单手就能拎起来。', '小小的，抱着顺手，这事我站她。', '这个身高我给满可爱分。'],
          '花痴': ['姐姐小小的好可爱，我一把就搂得住。', '姐姐别嫌自己矮，我就吃这一款。', '姐姐让我抱一下就好，这回不用踮脚。'],
          '毒舌': ['矮归矮，比例还行，我这次不挑。', '这个身高我不多嘴，至少她不用踮脚看我。', '行，这个高度跟我说话正合适。'],
          '交际花': ['娇小的我抱过，确实顺手。', '我跟你说，这个身高不显眼，但属于耐看型。', '别嫌矮，顺手最重要，听我的。']
        },
        'college-age people': {
          '闷骚': ['……同龄的，聊得来，话题都在一个频道上。', '清清爽爽的，我喜欢这一挂。', '嗯，一起上课，一起赶作业，很安心。'],
          '张扬': ['就要大学年纪的，太老的不来电。', '同龄才玩得到一块儿，有代沟太累。', '这个年纪刚刚好，我直接给高分。'],
          '花痴': ['姐姐跟我差不多大，我是不是有戏。', '同龄的姐姐，我陪你上自习都不困。', '姐姐别嫌我幼稚，我很快就懂事了。'],
          '毒舌': ['年纪合适，没代沟，这个我不杠。', '这个年纪勉强算清爽，及格了。', '至少不是老油条，我谢天谢地。'],
          '交际花': ['同龄的女生最好约，这我门儿清。', '这个年纪放得开，玩得到一起。', '别急着定，同龄的我还认识一打。']
        },
        'older people': {
          '闷骚': ['……年长一点，会照顾人，我在旁边待着很安心。', '说话稳稳的，节奏都由她带着。', '嗯，我不排斥比我大的，反而省心。'],
          '张扬': ['年长的才懂疼人，我明说。', '成熟这套我吃定了。', '别找小女生了，找这样的不吃亏。'],
          '花痴': ['姐姐比我大也没关系，我什么都听你的。', '姐姐成熟的样子，我看着就踏实。', '姐姐让我照顾你，我上手很快。'],
          '毒舌': ['年纪大点至少不幼稚，这点没毛病。', '这个阅历勉强算加分项。', '碰见个会聊天的，不容易。'],
          '交际花': ['年长的我打过交道，确实会照顾人。', '这个年纪懂分寸，不闹人。', '别嫌大，跟成熟的相处最省事。']
        },
        'submissive vibe': {
          '闷骚': ['……她乖乖的，让人想欺负，我是不是很坏。', '她听话的样子，我有点心动。', '嗯，我说什么她都应，我心里有点飘。'],
          '张扬': ['听话的女生最可爱，这话我公开说。', '我说了算，这感觉痛快。', '乖一点，姐姐罩你，别怕。'],
          '花痴': ['姐姐让我做什么我就做什么，绝不反着来。', '姐姐别嫌我黏，我就想跟着你。', '姐姐说什么就是什么，我绝不顶嘴。'],
          '毒舌': ['听话，省心，这一条我过。', '这个顺从感，我凑合给过。', '至少不跟我顶嘴，省我不少口舌。'],
          '交际花': ['乖的我见过，确实省心。', '这个类型好带，我推荐给熟人。', '太乖的处久了也闷，听我一句。']
        },
        'dominant vibe': {
          '闷骚': ['她看过来的时候，我整个人定在原地，连呼吸都放轻了。', '被按住那一下，我没有推开。事后想起来，还有点想再来一次。', '她语气一硬，我的膝盖先认输了。'],
          '张扬': ['强势的姐姐我直接缴械。', '就喜欢这种压得住我的。', '别客气，我就吃这一套。'],
          '花痴': ['姐姐凶我我也喜欢，越凶越喜欢。', '姐姐让我跪我就跪，别赶我走。', '姐姐管着我，我反而睡得着。'],
          '毒舌': ['气场够，不装，没得挑。', '这个强势劲儿，我认账。', '总算有个不像服务员的。'],
          '交际花': ['强势的我见过，确实镇得住场。', '这个气场可以，往那一站没人吵。', '别急着服软，我还能顶两轮。']
        },
        'kindness': {
          '闷骚': ['……她对谁都很好，我注意到了。', '温柔这种东西，藏是藏不住的。', '嗯，小细节里全是体贴。'],
          '张扬': ['善良的女生不多见，这个分我给了。', '对服务员都客客气气的，冲这一点我站她。', '这种人才值得处，我认准了。'],
          '花痴': ['姐姐这么温柔，我什么都愿意给你。', '姐姐对谁都好，我有点吃醋，可还是喜欢。', '姐姐别对别人也这么好，我会难受。'],
          '毒舌': ['人不错，不装，我这次闭嘴。', '这个教养，挑不出刺。', '碰见个正常的，运气不错。'],
          '交际花': ['人缘好的我见过，她这个是骨子里的温柔。', '善良可以，但别当圣母，她这个尺度正好。', '性格这一栏，我直接给满分。']
        },
        'delinquency': {
          '闷骚': ['……她坏坏的，我居然有点心动。', '她笑起来那一下，很不乖。', '嗯，危险的感觉，我居然不讨厌。'],
          '张扬': ['坏一点才有意思，我明说。', '我就吃这种不乖的。', '太乖的没劲，这个带感。'],
          '花痴': ['姐姐坏坏的，我反而更喜欢了。', '姐姐别对我太坏，我很容易认真。', '姐姐让我做什么都行，坏的也行。'],
          '毒舌': ['坏得挺有型，不油腻，难挑刺。', '这个痞气，我认了。', '至少不是装出来的乖。'],
          '交际花': ['这种我接触过，确实带劲。', '坏可以，但得聪明，她这个脑子够用。', '先冷静，我跟你讲，坏女人最会哄人。']
        },
        'natural musk': {
          '闷骚': ['……她身上的味道，我记住了。', '不是香水，是那种很自然的气息。', '嗯，靠得近一点，心跳会漏一拍。'],
          '张扬': ['这个味道我直接说，闻过难忘。', '不是香水味，是女人味，我鼻子不骗人。', '我闻一次就记住这个人。'],
          '花痴': ['姐姐身上的味道，我闻一次就记住。', '姐姐别喷香水，这样就很好闻。', '姐姐让我靠近一点，就一小步。'],
          '毒舌': ['味道不冲，挺好闻，这次不挑。', '这个体味，勉强算个优点。', '至少不是香精味，这个难得。'],
          '交际花': ['这个味道我闻过类似的，她这个更自然。', '体味可以，别太浓，她这个浓淡合适。', '先别急，味道好不代表别的也行。']
        }
      },
      critique: {
        'big tits': {
          '闷骚': ['……太大了，我其实有点压不住。', '这个尺寸看着就累，我有点退缩。', '嗯，我还是喜欢小一点的。'],
          '张扬': ['大是大，可垂了，我不吃这套。', '尺寸唬人，形状不行，下一个。', '除了大没别的了，我看腻了。'],
          '花痴': ['太大了，我有点应付不来，姐姐。', '这个尺寸我接不住，姐姐别凶我。', '不是心动，是有点怕。'],
          '毒舌': ['大有什么用，形状塌了就是塌了。', '建议先练练，再谈尺寸。', '好在哪里，我看不出来，你们真不挑。'],
          '交际花': ['这个尺寸我上手过，没有想象中好。', '大归大，不够挺，看一眼就翻篇。', '听我朋友讲，看着行，上手一般。']
        },
        'small tits': {
          '闷骚': ['……太小了，我手放上去，什么也抓不住。', '我努力找感觉，还是差了点。', '嗯，这个尺寸我确实不太行。'],
          '张扬': ['这也太平了吧，我都不好意思说。', '小的我下不去手。', '不是，就这？你认真的吗？'],
          '花痴': ['姐姐的我都不敢嫌，可确实有点小。', '我很想夸，可手一放上去就沉默了。', '姐姐别怪我，这个尺寸我实在夸不出。'],
          '毒舌': ['小不是问题，小还没形才是问题。', '建议换个赛道，别硬撑。', '这也想上榜？谁给的勇气。'],
          '交际花': ['这个尺寸我摸过，确实差点意思。', '小点没关系，可一点手感都没有就难办了。', '听人讲，太平得很，我半信半疑。']
        },
        'plumpness': {
          '闷骚': ['……太胖了，我抱不动。', '软是软，可压下来我喘不过气。', '嗯，这个我欣赏不来。'],
          '张扬': ['胖就是胖，跟丰腴是两码事。', '这体格，先减减吧，别犟。', '我抱不动，直接换人。'],
          '花痴': ['姐姐胖胖的也好，可我确实抱不动。', '姐姐别气，这个体重我腰受不了。', '我很想抱，可试了三次都没成功，姐姐。'],
          '毒舌': ['丰腴和胖，中间隔着一个健身房。', '先报个腰围，再谈身材。', '身材这两个字，先量量体重再谈。'],
          '交际花': ['这个体型我抱过，腰都要断了。', '肉可以，太多就是负担，我实话实说。', '有姐妹跟我讲，见面挺震撼。']
        },
        'muscles': {
          '闷骚': ['……太壮了，我有点压力，不太敢靠近。', '硬邦邦的，抱着不舒服。', '嗯，软和的更对我胃口。'],
          '张扬': ['练这么大块干嘛，比我还壮，我不行。', '肌肉不等于好用，别搞错。', '我不吃这套，到此为止。'],
          '花痴': ['姐姐很厉害，可我有点不敢抱。', '姐姐别打我，这个体格我有点怵。', '我小声说，我配不上这么壮的姐姐。'],
          '毒舌': ['练了半天，只会秀，别的呢？', '肌肉练到脑子里去了吧。', '光练块头不练脑子，白搭。'],
          '交际花': ['这个体格我见过，抱一下像抱衣柜。', '有肌肉可以，太多就没手感了。', '隔壁宿舍的说，像抱了块石头。']
        },
        'big butt': {
          '闷骚': ['……太大了，有点笨重，我出戏。', '走路都在晃，我没办法不看。', '嗯，这个我不太行。'],
          '张扬': ['屁股大不等于好看，谢谢。', '这个尺寸我消受不起。', '别拿这个当卖点，我不吃。'],
          '花痴': ['姐姐这身材我认，可尺寸我看着发怵。', '姐姐息怒，这个屁股我确实接不住。', '夸不出口，这个尺寸真的太大了，姐姐。'],
          '毒舌': ['这屁股，坐下来能占两个座。', '先减减量，光长不顶用。', '大是大了，形呢？我找不到。'],
          '交际花': ['这个尺寸我远远见过，太笨重，不灵活。', '大得有形才算数，她这个形还差点。', '我认识的人说，脱了外套判若两人。']
        },
        'tight butt': {
          '闷骚': ['……太紧了，看着有点硬，我不喜欢。', '没什么肉，抱着会硌。', '嗯，这个我不太对味。'],
          '张扬': ['紧过头了，像块板，我欣赏不来。', '没肉感，直接过。', '这个臀形干瘪得没话说。'],
          '花痴': ['姐姐很瘦，可我抱上去怕硌。', '姐姐别怪我，这个臀形我抱不住。', '这个臀线我夸不动，肉太少了，姐姐。'],
          '毒舌': ['紧是紧，扁平也是真扁平。', '瘦成纸片很有成就感吗？', '这也能夸？我持保留意见。'],
          '交际花': ['这个臀线我瞅过，坐上去硌得慌。', '紧是好事，可一点肉没有就打了折。', '群里聊过，抱着硌得厉害。']
        },
        'tall': {
          '闷骚': ['……太高了，我说话要仰头，有点累。', '距离感太强，我够不着。', '嗯，娇小一点的更合我意。'],
          '张扬': ['高有什么用，又不能当饭吃。', '太高了，亲一下都费劲。', '我不吃身高这套，下一位。'],
          '花痴': ['姐姐太高了，我抱都抱不到腰。', '姐姐别笑我，我确实够不着。', '我憋了半天，还是被这个身高唬住了。'],
          '毒舌': ['高是高了，比例呢？', '电线杆子也算优点？', '比例这东西，练不出来的。'],
          '交际花': ['这个身高我接触过，压迫感太强。', '个子高要搭配比例，她这个一般。', '有学姐说，并排走压力很大。']
        },
        'short': {
          '闷骚': ['……太矮了，我有点出戏，像带妹妹。', '并排走像牵小孩，我心里过不去。', '嗯，这个身高我处不来。'],
          '张扬': ['太矮了，没气势，我看着别扭。', '这个身高，算了吧。', '我就是不行，没得商量。'],
          '花痴': ['姐姐矮一点很可爱，可我确实有点够不着。', '姐姐别恼，这个身高我抱起来像抱小孩。', '我踮起脚也只到她下巴，姐姐。'],
          '毒舌': ['矮不是问题，矮还没比例才是。', '这个身高也来凑热闹？', '省省吧，回去长个。'],
          '交际花': ['这个身高我碰见过，太娇小，不尽兴。', '矮个子更要曲线撑着，她偏平。', '有人跟我讲，像领了个小朋友。']
        },
        'college-age people': {
          '闷骚': ['……太嫩了，像妹妹，我没什么兴趣。', '聊不到一块儿去，我有点累。', '嗯，我跟她擦不出火花。'],
          '张扬': ['太幼稚了，我受不了。', '这个年纪还是算了吧。', '我要的是女人，不是同学。'],
          '花痴': ['姐姐别嫌我小，我会努力的。', '我知道我幼稚，可我是真心的。', '姐姐给我一次机会，就一次。'],
          '毒舌': ['年纪小不是问题，脑子小才是。', '先学会自己洗衣服吧。', '这个年纪还想学人上榜？'],
          '交际花': ['这个年纪的我也带过，太闹。', '嫩不是坏事，但她这个还差得远。', '同学里有人试过，说像带了半个班。']
        },
        'older people': {
          '闷骚': ['……太老了，有代沟，我聊不下去。', '话题对不上，我接话都费劲。', '嗯，我还是喜欢同龄的。'],
          '张扬': ['太老了，我妈都比你年轻。', '这个年纪我下不去手。', '别了吧，打住。'],
          '花痴': ['姐姐我不嫌大，可我家里可能不同意。', '姐姐别生气，这个年纪我有点慌。', '我很想陪你，可我确实有点怕。'],
          '毒舌': ['年纪大不是问题，油腻才是。', '年纪摆在那，别硬凑大学生。', '这个年纪还装嫩，就有点过了。'],
          '交际花': ['这个年纪的我也聊过，太油，不回头。', '年纪大我不挑，但不修边幅就有点劝退。', '我听说，处起来像长辈。']
        },
        'submissive vibe': {
          '闷骚': ['……太软了，没主见，我有点无聊。', '什么都听我的，我反而提不起劲。', '嗯，我还是想要个有想法的。'],
          '张扬': ['太听话了，没劲，像对复读机。', '我要的是对象，不是跟班。', '软成这样，我没辙。'],
          '花痴': ['姐姐太乖了，我反而不知道怎么好。', '姐姐别什么都听我的，我会慌。', '我很想保护你，可你太软了，姐姐。'],
          '毒舌': ['顺从是顺从，可像个影子。', '有点自己的想法会死吗？', '这也叫魅力？'],
          '交际花': ['这个类型我聊过，太闷，没意思。', '乖是乖，就是没什么活人气。', '同楼层的说，太费耐心。']
        },
        'dominant vibe': {
          '闷骚': ['……太强势了，我有点怕，真的怕。', '什么都要管，我会窒息。', '嗯，我不喜欢被命令。'],
          '张扬': ['强势过头就是控制狂。', '这一套我不吃，谢了。', '别对我指手画脚。'],
          '花痴': ['姐姐凶起来我有点怕，可我还是喜欢你。', '姐姐别真的生气，我听话就是了。', '我缩着脖子说，这个强势我有点受不住。'],
          '毒舌': ['强势和没礼貌，是两回事。', '控制欲别包装成魅力。', '这算气场？我只看到没教养。'],
          '交际花': ['这个类型我处过，太压人，累。', '强势要有分寸，她这个压得太满。', '有姐妹说，待着像坐牢。']
        },
        'kindness': {
          '闷骚': ['……太老好人了，没棱角，我有点烦。', '谁求她都答应，我看着都累。', '嗯，善良过头就是软弱。'],
          '张扬': ['老好人最没意思了。', '善良能当饭吃吗？', '这套我不接。'],
          '花痴': ['姐姐太善良了，我怕你被人欺负。', '姐姐别对谁都好，我会吃醋。', '我很喜欢你，可你太好说话了，姐姐。'],
          '毒舌': ['善良是优点，无聊也是事实。', '好人卡收好，不谢。', '这叫魅力？我只看到没脾气。'],
          '交际花': ['这个类型我见过，好是好，就是闷。', '人是好，就是处着像喝白开水。', '听人说，处久了像开会。']
        },
        'delinquency': {
          '闷骚': ['……太混了，我心里发毛。', '不靠谱的感觉，让我退一步。', '嗯，我还是想要安稳的。'],
          '张扬': ['混混就算了，别来沾边。', '坏可以，蠢不行。', '这个我直接跳过。'],
          '花痴': ['姐姐别真的做坏事，我会担心的。', '姐姐坏一点我喜欢，可别太过。', '我很想陪你疯，可我胆子小，姐姐。'],
          '毒舌': ['不良习气不是魅力，是减分项。', '先把作业交了。', '帅在哪？我只看到没救。'],
          '交际花': ['这个类型我处过，太麻烦，半途撤了。', '坏我不反对，可没底线就危险了。', '我朋友提醒我，离远点。']
        },
        'natural musk': {
          '闷骚': ['……味道有点重，我退半步。', '不是香水的问题，是没洗干净。', '嗯，这个我接受不了。'],
          '张扬': ['味太大了，先去洗澡。', '这不是女人味，是汗味。', '这味儿我闻一下就皱眉头。'],
          '花痴': ['姐姐我不是挑，可这味道确实有点冲。', '姐姐别生气，我鼻子有点顶不住。', '我很想靠近，可这个味道我有点晕，姐姐。'],
          '毒舌': ['体味和体臭，差一个字差很多。', '洗衣液了解一下。', '天然不是这个意思，我只闻到没洗澡。'],
          '交际花': ['这个味道我闻过，太冲，转身就走。', '味道浓点没事，不干净就难顶。', '熟人圈子说，靠近想打喷嚏。']
        }
      }
    },
    chaos: {
      praise: {
        '闷骚': ['……我投了，别追着问。', '我其实没细看，就先点了个赞。', '没看懂，但顺手投了，就当捧个场。', '……这也能上榜啊，行吧，我点了。',
          '随便吧，反正我点了，你们随意。', '看起来还行，我没骗你。', '我本来想划走的，手一滑，就当缘分。', '{label}是吧，行，我记住了。',
          '我不纠结了，先支持一下，别问我。', '公道话：我不了解，但我觉得可以。', '投票而已，别看我。', '今天心情好，投了，明天不一定。'],
        '张扬': ['哈哈哈哈哈我投了，别多嘴。', '先赞为敬，别想那么多。', '这个我不管，赞了再说。', '我说话算话，说了投就投。',
          '我直接打五星，谁也别拦我。', '离谱归离谱，我喜欢。', '投了投了，下一位，别磨叽。', '{label}？行吧，我投，不后悔。',
          '别人怎么说我不管，我站她。', '姐妹们跟着我按赞，快点。', '这榜我承包了，别抢。', '先赞后看，学我。'],
        '花痴': ['我不管，这票我先投了。', '我也不知道为什么，手自己就动了。', '反正我很中意，别管我。', '我手指比脑子先动，已经点了。',
          '先点个赞，回头再说。', '投了投了，别挡我。', '不管了，先喜欢一下，就一下。', '{label}？我投了，拦都拦不住。',
          '我稀里糊涂点了赞，自己都没想到。', '反正我认准了，别拦我，拦不住。', '我闭着眼投的，眼睛真闭了。', '我怎么又点了，这手不归我管。'],
        '毒舌': ['行吧，我投了，别打听。', '这也能上榜，行，我笑了。', '随手点一个，反正都差不多。', '我这一票纯属可怜她，别误会。',
          '就这？算了，投了，来都来了。', '{label}？我没什么好说的，赞。', '我怀疑号被人动了。', '这票投得我很不情愿，记着。',
          '行，给个面子，就一个。', '我投了，但我保留意见，永远保留。', '这榜的水准越来越飘，我懒得多嘴。', '算了，人都来了，点一个。'],
        '交际花': ['我帮你们传一下，先赞，细节回头我讲。', '这个我认识，投了，别问细节。', '姐妹群里说好，我跟一个，随大流。', '我这边有风声，可以投，信我。',
          '群里都在传了，我补一票。', '这个我不好说，先点个赞放着。', '{label}？我这有瓜，先投，回头我讲。', '我朋友喊我投的，我照做。',
          '这人有点背景，我投了，你们懂。', '口碑还行，我跟票，别掉队。', '我帮她说句好话，就一句。', '先赞，回头我把料讲细。']
      },
      critique: {
        '闷骚': ['……我踩了，别追着问。', '我也说不上来，就是不太行。', '我没什么感觉，就踩一下，别怪我。', '……这也能上？我有点想不通。',
          '本来不想吭声的，但我踩了。', '对不住，我手滑点了踩，将错就错。', '不行就是不行，劝不动的。', '踩了就踩了，就这样。'],
        '张扬': ['哈哈哈哈哈我踩了，别细问。', '什么玩意儿这是，踩，别废话。', '不行，直接换。', '我直接一个踩，谁也别拦我。',
          '别闹了，就踩。', '这也配上榜？我笑了。', '我这一踩没半点犹豫。', '我反手就是一个踩。'],
        '花痴': ['我踩了，对不住。', '不是我的菜，踩，别怪我。', '我下不去手夸，只能踩。', '我点了踩，自己都吓了一跳。',
          '这个我不可以，踩了，别劝我。', '别怪我，我确实没那感觉。', '我本来想投的，结果踩了，手滑。', '踩了踩了，停不下来。'],
        '毒舌': ['就这？踩了，下一个，别磨叽。', '我笑了，就踩。', '建议下榜，别占位置，谢谢。', '这票踩得我理直气壮。',
          '我没什么好说的，踩，就这样。', '{label}？踩，别怪我。', '这榜还有门槛吗？', '踩了，别谢我，应该的。'],
        '交际花': ['这个我不好帮，踩了，别怪我。', '朋友说不行，我跟着踩。', '群里都在劝，我补一脚。', '我这边收到的反馈不怎么样，踩。',
          '{label}？我这手上有黑料，直接踩。', '别传了，都打住。', '口碑早就崩了，我踩，不解释。', '我帮你们避雷，踩了，记着。']
      }
    }
  };

//__U163 LESBIAN_DOUBT__
  var LESBIAN_DOUBT = {
    '闷骚': ['……我明明记得她是{label}呀。', '上次见她的时候还是{label}，才多久就改了。'],
    '张扬': ['不是吧，她之前不是{label}吗，谁改的。', '我收藏夹里还写着{label}呢，这算什么。'],
    '花痴': ['姐姐之前不是{label}吗，我还专门记过。', '标签说换就换，我差点不敢认。'],
    '毒舌': ['原来是{label}，改得倒是快，怎么，心虚？', '我可没记错，榜上原来挂的是{label}。'],
    '交际花': ['我跟你说，之前圈里都传她{label}。', '两个版本对不上：昨天还{label}，今天就换了。']
  };

//__U164 boardLine__
  function boardLine(style, dir, key, persona, seed) {
    /* 0.76.0：已重写的键优先走男女配对库 */
    if (style === 'rational') {
      var pp = BOARD_PAIRS[key];
      var pt = pp && (pp[dir] || pp.praise);
      var pl = pt && (pt[persona] || pt['闷骚']);
      if (pl && pl.length) {
        var pr = pl[boardHash(seed + '|bp' + dir + '|' + key + '|' + persona) % pl.length];
        if (pr) return pr[0];
      }
    }
    var group;
    if (style === 'chaos') {
      var chaosDir = BOARD_LINES.chaos[dir] || BOARD_LINES.chaos.praise;
      group = chaosDir[persona] || chaosDir['闷骚'] || [];
    } else {
      var table = BOARD_LINES.rational[dir] || BOARD_LINES.rational.praise;
      var byKey = table[key] || table['big dick'] || {};
      group = byKey[persona] || byKey['闷骚'] || [];
    }
    if (!group || !group.length) return '';
    var line = group[boardHash(seed + '|' + dir + '|' + key + '|' + persona) % group.length];
    return String(line).replace(/\{label\}/g, turnonLabel(key));
  }

//__U165 boardDoubtLine__
  function boardDoubtLine(persona, key, seed) {
    var arr = BOARD_DOUBT[persona] || BOARD_DOUBT['毒舌'];
    return arr[boardHash(seed + '|doubt') % arr.length].replace(/\{label\}/g, turnonLabel(key));
  }

//__U166 boardHash__
  var boardHash = CORE.npc.hash;

//__U167 boardTraits__
  var boardTraits = function (name) { return CORE.taste.traits(name, BOARD_KEYS, boardHash); };

//__U168 npcAttractedTo__
  var npcAttractedTo = CORE.npc.attractedTo;

//__U169 sisterKeys__
  function sisterKeys(name, n, salt, exclude) { return CORE.npc.keysOf(name, 'sister', n, salt, exclude); }

//__U170 isSpecialNpc__
  var isSpecialNpc = CORE.npc.isSpecial;

//__U171 vanillaTurnons__
  var vanillaTurnons = CORE.taste.turnons;

//__U172 vanillaTurnoffs__
  var vanillaTurnoffs = CORE.taste.turnoffs;

//__U173 intersectKeys__
  var intersectKeys = CORE.taste.intersect;

//__U174 sameKeySet__
  var sameKeySet = CORE.taste.sameSet;

//__U175 sisterTier__
  function sisterTier(name) { return CORE.npc.tierOf(name, 'sister'); }

//__U176 sisterSignature__
  function sisterSignature(name) {
    var tier = sisterTier(name);
    if (!tier) return null;
    var taste = tier === 'taste';
    var likes = sisterKeys(name, taste ? 3 : 2, 'like', []);
    var dislikes = sisterKeys(name, taste ? 2 : 1, 'dislike', likes);
    return { likes: likes, dislikes: dislikes };
  }

//__U177 repairSpecialPdata__
  function repairSpecialPdata(name) {
    var sig = sisterSignature(name);
    if (!sig) return;
    try {
      var pdata = setup.people.get_person(name);
      if (!pdata) return;
      if (sameKeySet(pdata.turnons, sig.likes) && sameKeySet(pdata.turnoffs, sig.dislikes)) {
        delete pdata.turnons;
        delete pdata.turnoffs;
        delete pdata.knownturnons;
      }
    } catch (e) { }
  }

//__U178 admirerRoster__
  function admirerRoster(target) {
    var kind = target === 'male' ? 'sister' : 'brother';
    return CORE.npc.roster(kind).map(function (e) {
      return {
        name: e.name, gender: e.gender, target: target,
        style: e.style, persona: e.persona,
        likes: e.likes.slice(), dislikes: e.dislikes.slice(),
        taste: e.taste, special: false,
        pdataWritten: !!e.pdataWritten,
        week: -1, count: 0, tags: {}, lastDay: -1, nominatedWeek: -1
      };
    });
  }

//__U179 boardSisters__
  function boardSisters() {
    return admirerRoster('male');
  }

//__U180 sisterOverlap__
  function sisterOverlap(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
      for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) >= 0) return true;
    }
    if (typeof a === 'string' && typeof b === 'string' && a && b && a === b) return true;
    return false;
  }

//__U181 hasHadSexWithPc__
  function hasHadSexWithPc(npcName) {
    try { return !!setup.people.has_had_sex(npcName); } catch (e) { return false; }
  }

//__U182 sisterIntimacy__
  function sisterIntimacy(sisName, manName) {
    if (manName === 'PC') return hasHadSexWithPc(sisName) ? 100 : 0;
    var score = 0;
    var anyGroup = false;
    try {
      var sim = setup.NPCSimulation;
      var rel = sim && typeof sim.get_relationship === 'function' ? sim.get_relationship(sisName, manName) : null;
      var info = null;
      if (rel && setup.Relationships && setup.Relationships.db) {
        info = (typeof rel === 'object') ? rel : setup.Relationships.db[rel];
      }
      if (info) {
        var type = String(info.type || '');
        var label = String(info.subtype || info.label || info.name || '');
        if (type === 'romantic') score = 70;
        else if (type === 'friendship') score = /fuck|benefit/i.test(label) ? 55 : 40;
        else if (type === 'enemy') score = 10;
        else score = 20;
        if (/fuck|sex|benefit/i.test(type + ' ' + label)) score += 10;
      }
    } catch (e) { }
    try {
      var a = setup.people.get_person(sisName), b = setup.people.get_person(manName);
      if (a && b) {
        if (sisterOverlap(a.courses, b.courses)) { anyGroup = true; score += 10; }
        if (sisterOverlap(a.clubs, b.clubs) || sisterOverlap(a.teams, b.teams) || sisterOverlap(a.team, b.team)) { anyGroup = true; score += 10; }
        if (sisterOverlap(a.dorms, b.dorms) || sisterOverlap(a.dorm, b.dorm) || sisterOverlap(a.greek, b.greek) || sisterOverlap(a.greekhouse, b.greekhouse)) { anyGroup = true; score += 10; }
      }
    } catch (e) { }
    if (!score && anyGroup) score = 20;
    return Math.max(0, Math.min(100, score));
  }

//__U183 sisterKnows__
  function sisterKnows(sisName, manName) {
    return sisterIntimacy(sisName, manName) > 25;
  }

//__U184 pcKnowsNpc__
  function pcKnowsNpc(name) {
    try { return !!setup.people.is_known(name); } catch (e) { return false; }
  }

//__U185 boardEntry__
  function boardEntry(name, base, reasons, day) {
    return { name: name, base: base, reasons: reasons || [], traits: boardTraits(name),
      snapshot: boardSnapshot(name), changedKeys: [],
      comments: [], hearts: {}, pcHearts: {}, addedDay: day, badge: false, doubt: false };
  }

//__U186 boardSnapshot__
  function boardSnapshot(name) {
    var out = {};
    var per = null;
    try { per = setup.people.expand(name); } catch (e) { per = null; }
    BOARD_KEYS.forEach(function (k) {
      var v = false;
      try { v = !!(per && per.has_turnon_characteristic && per.has_turnon_characteristic(k)); } catch (e) { }
      out[k] = v;
    });
    return out;
  }

//__U187 boardCheckChanged__
  function boardCheckChanged(b) {
    var all = b.entries;
    all.forEach(function (e) {
      if (!e.snapshot) return;
      var per = null;
      try { per = setup.people.expand(e.name); } catch (err) { return; }
      if (!per) return;
      var changed = [];
      BOARD_KEYS.forEach(function (k) {
        var now = false;
        try { now = !!per.has_turnon_characteristic(k); } catch (err) { }
        if (now !== !!e.snapshot[k]) changed.push(k);
      });
      if (changed.length) {
        e.doubt = true;
        e.changedKeys = changed;
      }
    });
  }

//__U188a nominatorScore__
  /* 提名打分（2026-12 改）：先数「喜欢」——目标身上有几个 +100；再数「不喜欢」——有几个 -50。
   * 只算目标真有的特征（一个特征最多计一次）。分数 > 0 才提名，分数直接当上榜基础分。
   * 改这里会同时影响姐妹榜（女提男）和兄弟榜（男提女）。 */
  var nominatorScore = CORE.taste.score;

//__U188 boardSistersNominate__
  function boardSistersNominate(s) {
    var b = s.board;
    var week = b.week;
    var day = V().gameday || 0;
    b.sisters.forEach(function (sis) {
      if (!sis.taste) return;
      if (b.entries.length >= BOARD_NPC_CAP) return;
      if (sis.nominatedWeek === week) return;
      if (sis.lastScanDay === day) return;
      sis.lastScanDay = day;
      var names = boardCandidates(s).filter(function (n) { return sisterKnows(sis.name, n); });
      var pick = null;
      names.forEach(function (name) {
        if (pick) return;
        if (b.entries.some(function (e) { return e.name === name; })) return;
        var per = null;
        try { per = setup.people.expand(name); } catch (err) { }
        if (!per) return;
        var sc = nominatorScore(sis.likes, sis.dislikes, function (k) {
          try { return !!per.has_turnon_characteristic(k); } catch (e) { return false; }
        }, BOARD_KEYS);
        if (sc.score <= 0) return;
        pick = { name: name, score: sc.score, likeKeys: sc.likeKeys };
      });
      if (!pick) return;
      sis.nominatedWeek = week;
      var e = boardEntry(pick.name, Math.min(300, pick.score), pick.likeKeys.map(turnonLabel), V().gameday || 0);
      e.nominator = sis.name;
      e.anonymous = Math.random() < 0.5;
      b.entries.push(e);
    });
  }

//__U189 boardScore__
  function boardScore(e) {
    var pts = 0;
    (e.comments || []).forEach(function (c) { pts += c.pts || 0; });
    return Math.max(-100, (e.base || 0) + pts);
  }

//__U190 boardControversy__
  function boardControversy(e) {
    var like = 0, dislike = 0;
    (e.comments || []).forEach(function (c) { if (c.pts > 0) like++; else if (c.pts < 0) dislike++; });
    return like + dislike + 2 * Math.min(like, dislike);
  }

//__U191 BOARD_TIER_SPLIT__
  var BOARD_TIER_SPLIT = 3;

//__U192 BOARD_TIER_TOP__
  var BOARD_TIER_TOP = 10;

//__U193 BOARD_TIER_LIMIT__
  var BOARD_TIER_LIMIT = 30;

//__U194 boardTier__
  function boardTier(rank, isBrother) {
    var r = Math.floor(Number(rank) || 0);
    if (r < 1 || r > BOARD_TIER_LIMIT) return null;
    if (r <= BOARD_TIER_SPLIT) {
      return isBrother
        ? { key: 'table', label: '上桌', full: '上桌女' }
        : { key: 'main', label: '正牌', full: '正牌男' };
    }
    if (r <= BOARD_TIER_TOP) {
      return isBrother
        ? { key: 'runner', label: '陪跑', full: '陪跑女' }
        : { key: 'spare', label: '备胎', full: '备胎男' };
    }
    return isBrother
      ? { key: 'bus', label: '公交车', full: '公交车女' }
      : { key: 'simp', label: '舔狗', full: '舔狗男' };
  }

//__U195 boardChampLabel__
  function boardChampLabel(isBrother) {
    return isBrother ? '花魁' : '龟冠';
  }

//__U196 boardRankOf__
  function boardRankOf(entries, name) {
    var list = (entries || []).slice().sort(function (a, c) { return boardScore(c) - boardScore(a); });
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return i + 1;
    return 0;
  }

//__U197 boardCommentStars__
  function boardCommentStars(pts) {
    if (pts > 0) return '<span class="ccc-comment-stars">' + '★'.repeat(Math.min(5, pts)) + '</span>';
    if (pts < 0) return '<span class="ccc-comment-stars broken">' + '💔'.repeat(Math.min(5, -pts)) + '</span>';
    return '<span class="ccc-comment-stars">—</span>';
  }

//__U198 boardComment__
  function boardComment(s, e) {
    var b = s.board;
    var day = V().gameday || 0;
    var week = Math.floor(day / 7);
    if (e._week !== week) { e._week = week; e._weekComments = 0; }
    b.sisters.forEach(function (sis) {
      if (e._weekComments >= 30) return;
      if (sis.week !== week) { sis.week = week; sis.tags = {}; sis.count = 0; }
      if (!sis.tags || typeof sis.tags !== 'object') sis.tags = {};
      if (sis.lastDay === day) return;
      var usedTags = sis.tags[e.name] || (sis.tags[e.name] = {});
      var likeAll = e.traits.filter(function (t) { return sis.likes.indexOf(t) >= 0; });
      var dislikeAll = e.traits.filter(function (t) { return sis.dislikes.indexOf(t) >= 0; });
      var likeOpen = likeAll.filter(function (k) { return !usedTags[k]; });
      var dislikeOpen = dislikeAll.filter(function (k) { return !usedTags[k]; });
      if (!likeOpen.length && !dislikeOpen.length) return;
      var seed = e.name + '|' + sis.name + '|' + week + '|' + day;
      var changedHit = likeOpen.concat(dislikeOpen).filter(function (k) {
        return (e.changedKeys || []).indexOf(k) >= 0;
      })[0];
      if (changedHit) {
        var qpts = -(1 + (boardHash(seed + 'q') % 2));
        e.comments.push({ who: sis.name, style: sis.style, pts: qpts,
          text: sis.gender === 'male' ? gayDoubtLine(sis.persona, changedHit, seed) : boardDoubtLine(sis.persona, changedHit, seed), key: changedHit, doubt: true,
          anonymous: Math.random() < 0.5, day: day });
        usedTags[changedHit] = 1;
        sis.lastDay = day;
        sis.count++;
        e._weekComments++;
        return;
      }
      var kind = likeOpen.length ? 'like' : 'dislike';
      var open = kind === 'like' ? likeOpen : dislikeOpen;
      var all = kind === 'like' ? likeAll : dislikeAll;
      var weight = kind === 'like'
        ? (all.length >= 3 ? 10 : (all.length === 2 ? 7 : 4))
        : (all.length >= 2 ? 3 : 1);
      if ((boardHash(seed + 'w') % 10) >= weight) return;
      var pts;
      if (sis.style === 'rational') {
        if (kind === 'like') {
          var n = all.length;
          pts = n >= 3 ? 4 + (boardHash(seed + 'p') % 2) : (n === 2 ? 2 + (boardHash(seed + 'p') % 3) : 1 + (boardHash(seed + 'p') % 3));
        } else {
          pts = -(all.length >= 2 ? 3 + (boardHash(seed + 'p') % 3) : 1 + (boardHash(seed + 'p') % 5));
        }
      } else {
        if (kind === 'like') pts = -1 + (boardHash(seed + 'c') % 7);
        else pts = -5 + (boardHash(seed + 'c') % 7);
      }
      var key = open[boardHash(seed + '|k') % open.length] || open[0];
      var text = sis.gender === 'male' ? gayLine(sis.style, kind === 'like' ? 'praise' : 'critique', key, sis.persona, seed) : boardLine(sis.style, kind === 'like' ? 'praise' : 'critique', key, sis.persona, seed);
      e.comments.push({ who: sis.name, style: sis.style, pts: pts, text: text, key: key,
        anonymous: Math.random() < 0.5, day: day });
      if (kind === 'like') {
        var r = e.reasons[0] || '上榜';
        e.hearts[r] = (e.hearts[r] || 0) + 1;
      }
      usedTags[key] = 1;
      sis.lastDay = day;
      sis.count++;
      e._weekComments++;
    });
    trimBoardComments(e);
  }

//__U199 boardCandidates__
  function boardCandidates(s) {
    var b = s.board;
    var out = [], seen = {};
    function add(name) {
      if (!name || seen[name]) return;
      if (b.entries.some(function (e) { return e.name === name; })) return;
      if (!brotherIsMale(name)) return;
      var p = npcProfile(name);
      if (!p) return;
      seen[name] = 1;
      out.push(name);
    }
    Object.keys(s.npcStats || {}).forEach(add);
    var people = V().people || {};
    Object.keys(people).forEach(add);
    return out;
  }

//__U200 isSeedEntry__
  function isSeedEntry(e) {
    var r = e && e.reasons;
    return Array.isArray(r) && r.length === 1 && (r[0] === '姐姐提名' || r[0] === '兄弟提名');
  }

//__U201 syncBiPdata__
  function syncBiPdata(s) {
    if (!s.board || !s.bro || !Array.isArray(s.board.sisters) || !Array.isArray(s.bro.brothers)) return;
    s.bro.brothers.forEach(function (bro) {
      if (bro.special || !bro.pdataWritten) return;
      var sis = s.board.sisters.filter(function (x) { return x.name === bro.name; })[0];
      if (!sis || sis.special || !sis.pdataWritten) return;
      var likes = sis.likes.concat(bro.likes).filter(function (x, i, a) { return a.indexOf(x) === i; });
      var dislikes = sis.dislikes.concat(bro.dislikes).filter(function (x, i, a) {
        return a.indexOf(x) === i && likes.indexOf(x) < 0;
      });
      CORE.npc.syncPdata(bro.name, likes, dislikes);
    });
  }

//__U202 boardEnsure__
  function boardEnsure(s) {
    var day = V().gameday || 0;
    var week = Math.floor(day / 7);
    if (!s.board || typeof s.board !== 'object' || !Array.isArray(s.board.entries)) {
      s.board = { day: day, week: week, month: Math.floor((day - 1) / findMonthLength()), entries: [],
        sisters: boardSisters(), cutMonth: -1 };
    }
    var b = s.board;
    b.entries = b.entries.filter(function (e) { return brotherIsMale(e.name); });
    if (!s.boardSeedCleanV1) {
      b.entries = b.entries.filter(function (e) { return !isSeedEntry(e); });
      s.boardSeedCleanV1 = true;
    }
    if (!s.sistersV3 || !s.admirersV1 || !Array.isArray(b.sisters) || !b.sisters.length) {
      // 先修特殊 NPC 的 pdata，再建 roster；否则读到的是旧版本我们写进去的值。
      Object.keys(V().people || {}).forEach(function (name) {
        if (!name || name === 'PC') return;
        if (isSpecialNpc(name) && npcAttractedTo(name, 'male')) repairSpecialPdata(name);
      });
      b.sisters = boardSisters();
      s.sistersV3 = true;
      s.admirersV1 = true;
    }
    b.sisters.forEach(function (sis) {
      /* 中途变成 special 的：先修 pdata，再改写为原版偏好，不写自己的。 */
      if (!sis.special && isSpecialNpc(sis.name)) {
        repairSpecialPdata(sis.name);
        sis.special = true;
        sis.likes = intersectKeys(vanillaTurnons(sis.name), BOARD_KEYS);
        sis.dislikes = intersectKeys(vanillaTurnoffs(sis.name), BOARD_KEYS);
        sis.pdataWritten = true;
      }
      if (sis.special) {
        if (!sis.pdataWritten) { repairSpecialPdata(sis.name); sis.pdataWritten = true; }
        return;
      }
      if (sis.pdataWritten) return;
      CORE.npc.syncPdata(sis.name, sis.likes, sis.dislikes);
      sis.pdataWritten = true;
    });
    syncBiPdata(s);
    if (b.week !== week) {
      b.week = week;
      b.sisters.forEach(function (x) { x.week = week; x.count = 0; x.tags = {}; });
    }
    boardSistersNominate(s);
    /* 0.75.10：PC 提名和姐姐提名走同一套生命周期——只导入一次，被周期清掉就不再回来。 */
    (s.nominations || []).forEach(function (n) {
      if (n.imported) return;
      if (b.entries.some(function (e) { return e.name === n.name; })) { n.imported = true; return; }
      if (b.entries.length >= BOARD_CAP) {
        n.imported = true;
        log('榜单已满（' + BOARD_CAP + ' 人），这次的提名没进榜。');
        return;
      }
      var e = boardEntry(n.name, Math.min(350, n.score || 0), n.reasons || [], n.day || day);
      e.nominator = 'PC';
      e.anonymous = !!n.anonymous;
      b.entries.push(e);
      n.imported = true;
    });
    boardCheckChanged(b);
    b.entries.forEach(function (e) {
      try { e.traits = boardTraits(e.name); } catch (err) { }
    });
    b.entries.forEach(function (e) {
      if (!Array.isArray(e.comments)) e.comments = [];
      if (!e.hearts || typeof e.hearts !== 'object') e.hearts = {};
      if (!e.pcHearts || typeof e.pcHearts !== 'object') e.pcHearts = {};
      trimBoardComments(e);
    });
    boardCycle(s);
    b.day = day;
  }

//__U203 boardCycle__
  function boardCycle(s) {
    var b = s.board;
    var day = V().gameday || 0;
    var month = Math.floor((day - 1) / findMonthLength());
    var dayOfMonth = Number(V().day) || (((day - 1) % findMonthLength()) + 1);
    if (b.month == null) b.month = month;
    if (month !== b.month) {
      var top = b.entries.slice().sort(function (a, c) { return boardScore(c) - boardScore(a); })[0];
      if (top) {
        top.badge = true;
        top.comments = [];
        top.hearts = {};
        top.pcHearts = {};
        top.doubt = false;
      }
      /* 过月：只留榜首，其余全清；之后靠每周提名与玩家提名重新长回来。 */
      b.entries = top ? [top] : [];
      b.month = month;
    }
    if (dayOfMonth >= 15 && b.cutMonth !== month) {
      b.cutMonth = month;
      /* 月中：按争议度升序，清掉最低的 15 个（不额外保护榜首）。
       * 不足 15 人时不动，避免把刚过月的小榜直接清空。 */
      if (b.entries.length > BOARD_CUT_LOW) {
        var sorted = b.entries.slice().sort(function (a, c) { return boardControversy(a) - boardControversy(c); });
        b.entries = sorted.slice(BOARD_CUT_LOW);
      }
    }
  }

//__U204 BROTHER_KEYS__
  var BROTHER_KEYS = CORE.taste.FEMALE_KEYS;

//__U205 BROTHER_PERSONAS__
  var BROTHER_PERSONAS = CORE.npc.PERSONAS_MALE;

//__U206 BROTHER_NAMES__
  var BROTHER_NAMES = CORE.npc.FAKE_BROTHERS;

//__U207 brotherTier__
  function brotherTier(name) { return CORE.npc.tierOf(name, 'brother'); }

//__U208 brotherKeys__
  function brotherKeys(name, n, salt, exclude) { return CORE.npc.keysOf(name, 'brother', n, salt, exclude); }

//__U209 brotherSignature__
  function brotherSignature(name) {
    var tier = brotherTier(name);
    if (!tier) return null;
    var taste = tier === 'taste';
    var likes = brotherKeys(name, taste ? 3 : 2, 'like', []);
    var dislikes = brotherKeys(name, taste ? 2 : 1, 'dislike', likes);
    return { likes: likes, dislikes: dislikes };
  }

//__U210 repairBrotherPdata__
  function repairBrotherPdata(name) {
    var sig = brotherSignature(name);
    if (!sig) return;
    try {
      var pdata = setup.people.get_person(name);
      if (!pdata) return;
      if (sameKeySet(pdata.turnons, sig.likes) && sameKeySet(pdata.turnoffs, sig.dislikes)) {
        delete pdata.turnons;
        delete pdata.turnoffs;
        delete pdata.knownturnons;
      }
    } catch (e) { }
  }

//__U211 brotherRoster__
  function brotherRoster() {
    return admirerRoster('female');
  }

//__U212 pcHasCharacteristic__
  function pcHasCharacteristic(k) {
    var pc = null;
    try { pc = V().pc; } catch (e) { pc = null; }
    if (!pc) return false;
    if (typeof pc.has_turnon_characteristic === 'function') {
      try { return !!pc.has_turnon_characteristic(k); } catch (e) { }
    }
    function num(v) { return Number(v) || 0; }
    function hasIncl(o, n) {
      try { if (typeof o.has_inclination === 'function') return !!o.has_inclination(n); } catch (e) { }
      return false;
    }
    function hasBreasts() {
      try { if (typeof pc.has_breasts === 'function') return !!pc.has_breasts(); } catch (e) { }
      return num(pc['breast size']) > 0;
    }
    var breast = num(pc['breast size']);
    var ass = num(pc['ass size']);
    var age = num(pc.age);
    if (k === 'big tits') return hasBreasts() && breast >= 500;
    if (k === 'small tits') return hasBreasts() && breast < 500;
    if (k === 'big butt') return ass >= 600;
    if (k === 'tight butt') return ass < 600;
    if (k === 'muscles') return num(pc.muscle) >= 600;
    if (k === 'plumpness') return num(pc.plumpness) >= 600;
    if (k === 'tall') return num(pc.height) >= 600;
    if (k === 'short') return num(pc.height) > 0 && num(pc.height) < 400;
    if (k === 'college-age people') return age > 0 && age <= 22;
    if (k === 'older people') return age >= 40;
    if (k === 'submissive vibe') return hasIncl(pc, 'Submissive Vibe');
    if (k === 'dominant vibe') return hasIncl(pc, 'Dominant Vibe');
    if (k === 'kindness') return hasIncl(pc, 'Kind');
    if (k === 'delinquency') return hasIncl(pc, 'Bully');
    if (k === 'natural musk') return hasIncl(pc, 'Natural Odor');
    return false;
  }

//__U213 brotherTraits__
  function brotherTraits(name) {
    var out = [];
    var per = null;
    try { per = setup.people.expand(name); } catch (e) { per = null; }
    if (per && typeof per.has_turnon_characteristic === 'function') {
      BROTHER_KEYS.forEach(function (k) {
        try { if (per.has_turnon_characteristic(k)) out.push(k); } catch (e) { }
      });
      return out;
    }
    if (name === 'PC') {
      BROTHER_KEYS.forEach(function (k) {
        try { if (pcHasCharacteristic(k)) out.push(k); } catch (e) { }
      });
      return out;
    }
    for (var i = 0; i < 3; i++) {
      var k = BROTHER_KEYS[boardHash(name + '|bt' + i) % BROTHER_KEYS.length];
      if (out.indexOf(k) < 0) out.push(k);
    }
    return out;
  }

//__U214 brotherSnapshot__
  function brotherSnapshot(name) {
    var out = {};
    var per = null;
    try { per = setup.people.expand(name); } catch (e) { per = null; }
    BROTHER_KEYS.forEach(function (k) {
      var v = false;
      try { v = !!(per && per.has_turnon_characteristic && per.has_turnon_characteristic(k)); } catch (e) { }
      out[k] = v;
    });
    return out;
  }

//__U215 brotherCheckChanged__
  function brotherCheckChanged(b) {
    var all = b.entries;
    all.forEach(function (e) {
      if (!e.snapshot) return;
      var per = null;
      try { per = setup.people.expand(e.name); } catch (err) { return; }
      if (!per) return;
      var changed = [];
      BROTHER_KEYS.forEach(function (k) {
        var now = false;
        try { now = !!per.has_turnon_characteristic(k); } catch (err) { }
        if (now !== !!e.snapshot[k]) changed.push(k);
      });
      if (changed.length) {
        e.doubt = true;
        e.changedKeys = changed;
      }
    });
  }

//__U216 brotherEntry__
  function brotherEntry(name, base, reasons, day) {
    return { name: name, base: base, reasons: reasons || [], traits: brotherTraits(name),
      snapshot: brotherSnapshot(name), changedKeys: [],
      comments: [], hearts: {}, pcHearts: {}, addedDay: day, badge: false, doubt: false };
  }

//__U217 brotherCandidates__
  function brotherCandidates(s) {
    var b = s.bro;
    var out = [], seen = {};
    function add(name) {
      if (!name || name === 'PC' || seen[name]) return;
      if (b.entries.some(function (e) { return e.name === name; })) return;
      if (!sisterIsFemale(name)) return;
      seen[name] = 1;
      out.push(name);
    }
    Object.keys(V().people || {}).forEach(add);
    if (sisterIsFemale('PC') && !b.entries.some(function (e) { return e.name === 'PC'; })) out.push('PC');
    return out;
  }

//__U218 brotherNominate__
  function brotherNominate(s) {
    var b = s.bro;
    var week = b.week;
    var day = V().gameday || 0;
    b.brothers.forEach(function (bro) {
      if (!bro.taste) return;
      if (b.entries.length >= BOARD_NPC_CAP) return;
      if (bro.nominatedWeek === week) return;
      if (bro.lastScanDay === day) return;
      bro.lastScanDay = day;
      var names = brotherCandidates(s).filter(function (n) {
        /* 0.76.0：男提名女玩家时，PC 必须已经知道这个男 NPC 的名字 */
        if (n === 'PC' && !pcKnowsNpc(bro.name)) return false;
        return sisterIntimacy(bro.name, n) > 25;
      });
      var pick = null;
      names.forEach(function (name) {
        if (pick) return;
        if (b.entries.some(function (e) { return e.name === name; })) return;
        var per = null;
        try { per = setup.people.expand(name); } catch (err) { }
        if (!per && name !== 'PC') return;
        var hasChar = (per && typeof per.has_turnon_characteristic === 'function')
          ? function (k) { return per.has_turnon_characteristic(k); }
          : (name === 'PC' ? pcHasCharacteristic : null);
        if (!hasChar) return;
        var sc = nominatorScore(bro.likes, bro.dislikes, hasChar, BROTHER_KEYS);
        if (sc.score <= 0) return;
        pick = { name: name, score: sc.score, likeKeys: sc.likeKeys };
      });
      if (!pick) return;
      bro.nominatedWeek = week;
      var e = brotherEntry(pick.name, Math.min(300, pick.score), pick.likeKeys.map(turnonLabel), day);
      e.nominator = bro.name;
      e.anonymous = Math.random() < 0.5;
      b.entries.push(e);
    });
  }

//__U219 libLine__
  function libLine(LIB, style, dir, key, persona, seed, fallbackKey) {
    var group;
    if (style === 'chaos') {
      var chaosDir = LIB.chaos[dir] || LIB.chaos.praise;
      group = chaosDir[persona] || chaosDir['闷骚'] || [];
    } else {
      var table = LIB.rational[dir] || LIB.rational.praise;
      var byKey = table[key] || table[fallbackKey] || {};
      group = byKey[persona] || byKey['闷骚'] || [];
    }
    if (!group || !group.length) return '';
    var line = group[boardHash(seed + '|' + dir + '|' + key + '|' + persona) % group.length];
    return String(line).replace(/\{label\}/g, turnonLabel(key));
  }

//__U220 BOARD_KEY_PAIR__
  var BOARD_KEY_PAIR = { 'big dick': 'big tits', 'small dick': 'small tits' };

//__U221 BOARD_KEY_PAIR_REV__
  var BOARD_KEY_PAIR_REV = { 'big tits': 'big dick', 'small tits': 'small dick' };

//__U222 BOARD_PERSONA_PAIR__
  var BOARD_PERSONA_PAIR = { '闷骚': '闷骚', '张扬': '直球', '花痴': '舔狗', '毒舌': '毒舌', '交际花': '海王' };

//__U223 BOARD_PERSONA_PAIR_REV__
  var BOARD_PERSONA_PAIR_REV = { '闷骚': '闷骚', '直球': '张扬', '舔狗': '花痴', '毒舌': '毒舌', '海王': '交际花' };

//__U224 BOARD_PAIRS__
  var BOARD_PAIRS = {
    'big dick': {
      praise: {
        '闷骚': [
          ['……我本来只想扫一眼，结果那个轮廓怎么也忽略不掉。', '……我本来只想扫一眼，结果那对胸的轮廓怎么也忽略不掉。'],
          ['尺寸这种事我本来不想提，可他确实……分量足。', '胸这种事我本来不想提，可她确实……分量足。'],
          ['我试着把目光挪开，最后又看回去了。', '我也想把眼睛挪开，没成功，干脆多看了两眼。']
        ],
        '张扬': [
          ['这个尺寸我直接认，谁也别跟我抢。', '这对胸我直接认，谁也别跟我抢。'],
          ['不用多说，光这个尺寸就够我吹一整年。', '不用多说，光这对胸就够我记一学期。'],
          ['这一票我投得明明白白，就为这个尺寸。', '这一票我投得明明白白，就为这对胸。']
        ],
        '花痴': [
          ['光是想想那个尺寸，我盯着手机傻笑了半天。', '光是想想那对胸，我盯着手机傻笑了半天。'],
          ['这种我看一眼就能记一整天，还不好意思说。', '这种我看一眼就记一整天，还不敢跟人说。'],
          ['看完这条，我脑子里全是那个尺寸。', '看完这条，我脑子里全是那对胸。']
        ],
        '毒舌': [
          ['成，这一项先记一功，别的再议。', '行，这项记一功，剩下看表现。'],
          ['我本来要开嘲讽的，看到实物先收声三秒。', '我本来要开嘲讽的，看到这对胸先收声三秒。'],
          ['看在这个尺寸的份上，好评我先挂上。', '看在这对胸的份上，好评我先挂上。']
        ],
        '交际花': [
          ['我这边问过好几个，尺寸这块的口碑很稳。', '我见过的不少，这对胸算拿得出手的。'],
          ['群里早就传遍了，这条基本没什么差评。', '对比下来，这对胸在同届里能排前面。'],
          ['本来我半信半疑，现在有人把细节讲清楚了。', '我本来也不信，听完细节，这票稳了。']
        ]
      },
      critique: {
        '闷骚': [
          ['……太大我心里发毛，说出来你们别乐。', '……太大我反而不知道从哪夸起，你们别乐。'],
          ['尺寸不是全部，可这个确实让人犯怵。', '胸不是全部，可这个确实让人犯怵。'],
          ['我不太敢说，但我更想要能喘口气的。', '这话我憋着没说：我更想要能喘口气的。']
        ],
        '张扬': [
          ['大是大，可不是所有人都受得了，别硬吹。', '大归大，不是谁都接得住，别吹太满。'],
          ['尺寸大有什么用，真上场就现原形。', '胸大有什么用，真处起来就现原形。'],
          ['光有尺寸可撑不住场面，别的呢？', '光有胸可撑不住场面，别的呢？']
        ],
        '花痴': [
          ['我承认我怂，这个尺寸我第一眼就慌。', '我承认我怂，这对胸我第一眼就慌。'],
          ['太大的我消受不起，这话先说在前头。', '太大我这边也虚，丑话说前头。'],
          ['这个尺寸，我顶多看看，不试。', '这对胸，我顶多看看，不试。']
        ],
        '毒舌': [
          ['尺寸大就捧上天？我看也就那样。', '胸大就捧上天？我看也就那样。'],
          ['光长尺寸不长本事，数都数不过来。', '光长胸不长本事，数都数不过来。'],
          ['只剩尺寸，别的方面一塌糊涂，有什么用。', '只剩胸，别的方面一塌糊涂，有什么用。']
        ],
        '交际花': [
          ['尺寸这块风评两边倒，我劝你们别只看这个。', '胸这块风评两边倒，我劝你们别只看这个。'],
          ['喊顶不住的有几个，你们自己琢磨。', '栽在这上面的有几个，你们自己琢磨。'],
          ['大是加分，但不是唯一，这话是圈里传的。', '大是加分项，不是全部，圈里都这么说。']
        ]
      }
    },
    'small dick': {
      praise: {
        '闷骚': [
          ['小一点其实更舒服，我不用每次都绷着。', '小有小的好，看惯了挺舒坦。'],
          ['尺寸不大，但刚好，我反而能彻底放松。', '胸不大，但刚好，我反而更自在。'],
          ['这种刚刚好的，我其实更中意。', '刚好的反而耐看，我更认这种。']
        ],
        '张扬': [
          ['小的才好用，谁笑我跟谁急。', '小的才好，谁笑我跟谁急。'],
          ['用着不累，这才叫会选。', '看着不累，这才叫会挑。'],
          ['这个尺寸我处得来，别拿大的来比。', '小的我也处得来，别拿大的来比。']
        ],
        '花痴': [
          ['小也有小的可爱，我完全不慌。', '小也有小的可爱，完全不磨人。'],
          ['刚好这个尺寸，我巴不得天天碰上。', '就这个尺寸，我天天碰都不腻。'],
          ['这种尺寸反而让人心里踏实，信我。', '这种反而让人心里踏实，信我。']
        ],
        '毒舌': [
          ['尺寸不大，但意外地合适，我没什么意见。', '胸不大，但意外地合适，我没什么意见。'],
          ['小点就小点，舒不舒服自己最清楚。', '小点就小点，顺不顺手自己最清楚。'],
          ['行，这条我不多嘴，给个中评。', '行，这条我闭嘴，给个中评。']
        ],
        '交际花': [
          ['这个尺寸口碑不错，别一听小就皱眉。', '小胸的口碑不差，别一听小就皱眉。'],
          ['我姐妹说，这种处起来最省事。', '我认识的都说，这种处起来最省事。'],
          ['别看小，点单率不低，圈里都认这个数。', '小归小，回头客不少，圈里认账。']
        ]
      },
      critique: {
        '闷骚': [
          ['……太小了，我实在感受不到，先说声抱歉。', '小到没存在感，这话我直说了，抱歉。'],
          ['尺寸这块，我多少有点想叹气。', '胸这块，我多少有点想叹气。'],
          ['我不太想评价，但确实差着点意思。', '我不爱点评这种，但确实差口气。']
        ],
        '张扬': [
          ['小就别吹了，实在没什么可夸的。', '小就小，硬夸我也下不去嘴。'],
          ['这个尺寸，我实在凑不出一句好话。', '这种胸，我实在凑不出一句好话。'],
          ['别拿刚好当借口，小就是小。', '别拿合适当遮羞布，小就是小。']
        ],
        '花痴': [
          ['这个尺寸，我试过了，一点反应都没有。', '这种胸，我一点反应都没有，别骂我。'],
          ['太小了，我会分心的，对不起。', '太小了，我会分心的，别见怪。'],
          ['我已经尽力夸了，但确实不行。', '我努力想夸，实在张不开嘴。']
        ],
        '毒舌': [
          ['小就小，别硬拗成优点。', '小就承认，别硬洗成优点。'],
          ['这个尺寸，建议先磨磨功夫。', '这水平，建议先磨点别的。'],
          ['我不是刻薄，确实撑不起排面。', '不是我嘴毒，是真撑不起场面。']
        ],
        '交际花': [
          ['这个尺寸口碑一般，我照实说了。', '小胸的口碑一般，我照实说了。'],
          ['我听过几个吐槽的，你们自己判断。', '我见过几个摇头的，你们自己判断。'],
          ['小不是罪，但别往天上吹。', '小不丢人，硬吹才丢人。']
        ]
      }
    }
  };

//__U225 boardPairFor__
  function boardPairFor(key) {
    return BOARD_PAIRS[key] || BOARD_PAIRS[BOARD_KEY_PAIR_REV[key]] || null;
  }

//__U226 boardPairLine__
  function boardPairLine(key, dir, femalePersona, i) {
    var p = boardPairFor(key);
    if (!p) return null;
    var table = p[dir] || p.praise;
    var list = table[femalePersona] || table['闷骚'] || [];
    var pair = list[i];
    return pair ? { female: pair[0], male: pair[1], malePersona: BOARD_PERSONA_PAIR[femalePersona] } : null;
  }

//__U227 gayLine__
  function gayLine(style, dir, key, persona, seed) {
    return libLine(GAY_LINES, style, dir, key, persona, seed, 'big dick');
  }

//__U228 lesbianLine__
  function lesbianLine(style, dir, key, persona, seed) {
    return libLine(LESBIAN_LINES, style, dir, key, persona, seed, 'big tits');
  }

//__U229 gayDoubtLine__
  function gayDoubtLine(persona, key, seed) {
    var arr = GAY_DOUBT[persona] || GAY_DOUBT['毒舌'];
    return arr[boardHash(seed + '|gdoubt') % arr.length].replace(/\{label\}/g, turnonLabel(key));
  }

//__U230 lesbianDoubtLine__
  function lesbianDoubtLine(persona, key, seed) {
    var arr = LESBIAN_DOUBT[persona] || LESBIAN_DOUBT['毒舌'];
    return arr[boardHash(seed + '|ldoubt') % arr.length].replace(/\{label\}/g, turnonLabel(key));
  }

//__U231 brotherDoubtLine__
  function brotherDoubtLine(persona, key, seed) {
    var arr = BROTHER_DOUBT[persona] || BROTHER_DOUBT['毒舌'];
    return arr[boardHash(seed + '|bdoubt') % arr.length].replace(/\{label\}/g, turnonLabel(key));
  }

//__U232 brotherLine__
  function brotherLine(style, dir, key, persona, seed) {
    /* 0.76.0：已重写的键优先走男女配对库（男评论者的人格反向映射回女性人格） */
    if (style === 'rational') {
      var mk = BOARD_KEY_PAIR_REV[key] || key;
      var pp = BOARD_PAIRS[mk];
      var fp = BOARD_PERSONA_PAIR_REV[persona] || '闷骚';
      var pt = pp && (pp[dir] || pp.praise);
      var pl = pt && (pt[fp] || pt['闷骚']);
      if (pl && pl.length) {
        var pr = pl[boardHash(seed + '|bp' + dir + '|' + mk + '|' + fp) % pl.length];
        if (pr) return String(pr[1]).replace(/\{label\}/g, turnonLabel(key));
      }
    }
    var group;
    if (style === 'chaos') {
      var chaosDir = BROTHER_LINES.chaos[dir] || BROTHER_LINES.chaos.praise;
      group = chaosDir[persona] || chaosDir['闷骚'] || [];
    } else {
      var table = BROTHER_LINES.rational[dir] || BROTHER_LINES.rational.praise;
      var byKey = table[key] || table['big tits'] || {};
      group = byKey[persona] || byKey['闷骚'] || [];
    }
    if (!group || !group.length) return '';
    return String(group[boardHash(seed + '|b' + dir + '|' + key + '|' + persona) % group.length]).replace(/\{label\}/g, turnonLabel(key));
  }

//__U233 brotherComment__
  function brotherComment(s, e) {
    var b = s.bro;
    var day = V().gameday || 0;
    var week = Math.floor(day / 7);
    if (e._week !== week) { e._week = week; e._weekComments = 0; }
    b.brothers.forEach(function (bro) {
      if (e._weekComments >= 30) return;
      if (bro.week !== week) { bro.week = week; bro.tags = {}; bro.count = 0; }
      if (!bro.tags || typeof bro.tags !== 'object') bro.tags = {};
      if (bro.lastDay === day) return;
      var usedTags = bro.tags[e.name] || (bro.tags[e.name] = {});
      var likeAll = e.traits.filter(function (t) { return bro.likes.indexOf(t) >= 0; });
      var dislikeAll = e.traits.filter(function (t) { return bro.dislikes.indexOf(t) >= 0; });
      var likeOpen = likeAll.filter(function (k) { return !usedTags[k]; });
      var dislikeOpen = dislikeAll.filter(function (k) { return !usedTags[k]; });
      if (!likeOpen.length && !dislikeOpen.length) return;
      var seed = e.name + '|' + bro.name + '|b' + week + '|' + day;
      var changedHit = likeOpen.concat(dislikeOpen).filter(function (k) {
        return (e.changedKeys || []).indexOf(k) >= 0;
      })[0];
      if (changedHit) {
        var qpts = -(1 + (boardHash(seed + 'q') % 2));
        e.comments.push({ who: bro.name, style: bro.style, pts: qpts,
          text: bro.gender === 'female' ? lesbianDoubtLine(bro.persona, changedHit, seed) : brotherDoubtLine(bro.persona, changedHit, seed), key: changedHit, doubt: true,
          anonymous: Math.random() < 0.5, day: day });
        usedTags[changedHit] = 1;
        bro.lastDay = day;
        bro.count++;
        e._weekComments++;
        return;
      }
      var kind = likeOpen.length ? 'like' : 'dislike';
      var open = kind === 'like' ? likeOpen : dislikeOpen;
      var all = kind === 'like' ? likeAll : dislikeAll;
      var weight = kind === 'like'
        ? (all.length >= 3 ? 10 : (all.length === 2 ? 7 : 4))
        : (all.length >= 2 ? 3 : 1);
      if ((boardHash(seed + 'w') % 10) >= weight) return;
      var pts;
      if (bro.style === 'rational') {
        if (kind === 'like') {
          var n = all.length;
          pts = n >= 3 ? 4 + (boardHash(seed + 'p') % 2) : (n === 2 ? 2 + (boardHash(seed + 'p') % 3) : 1 + (boardHash(seed + 'p') % 3));
        } else {
          pts = -(all.length >= 2 ? 3 + (boardHash(seed + 'p') % 3) : 1 + (boardHash(seed + 'p') % 5));
        }
      } else {
        if (kind === 'like') pts = -1 + (boardHash(seed + 'c') % 7);
        else pts = -5 + (boardHash(seed + 'c') % 7);
      }
      var key = open[boardHash(seed + '|k') % open.length] || open[0];
      var text = bro.gender === 'female' ? lesbianLine(bro.style, kind === 'like' ? 'praise' : 'critique', key, bro.persona, seed) : brotherLine(bro.style, kind === 'like' ? 'praise' : 'critique', key, bro.persona, seed);
      e.comments.push({ who: bro.name, style: bro.style, pts: pts, text: text, key: key,
        anonymous: Math.random() < 0.5, day: day });
      if (kind === 'like') {
        var r = e.reasons[0] || '上榜';
        e.hearts[r] = (e.hearts[r] || 0) + 1;
      }
      usedTags[key] = 1;
      bro.lastDay = day;
      bro.count++;
      e._weekComments++;
    });
    trimBoardComments(e);
  }

//__U234 broEnsure__
  function broEnsure(s) {
    var day = V().gameday || 0;
    var week = Math.floor(day / 7);
    if (!s.bro || typeof s.bro !== 'object' || !Array.isArray(s.bro.entries)) {
      s.bro = { day: day, week: week, month: Math.floor((day - 1) / findMonthLength()), entries: [],
        brothers: brotherRoster(), cutMonth: -1 };
    }
    var b = s.bro;
    b.entries = b.entries.filter(function (e) { return sisterIsFemale(e.name); });
    if (!s.broSeedCleanV1) {
      b.entries = b.entries.filter(function (e) { return !isSeedEntry(e); });
      s.broSeedCleanV1 = true;
    }
    if (!s.broSeen || typeof s.broSeen !== 'object') s.broSeen = {};
    if (!s.broV1 || !s.broAdmirersV1 || !Array.isArray(b.brothers) || !b.brothers.length) {
      // 先修特殊 NPC 的 pdata，再建 roster；否则读到的是旧版本我们写进去的值。
      Object.keys(V().people || {}).forEach(function (name) {
        if (!name || name === 'PC') return;
        if (isSpecialNpc(name) && npcAttractedTo(name, 'female')) repairBrotherPdata(name);
      });
      b.brothers = brotherRoster();
      s.broV1 = true;
      s.broAdmirersV1 = true;
    }
    b.brothers.forEach(function (bro) {
      if (!bro.special && isSpecialNpc(bro.name)) {
        repairBrotherPdata(bro.name);
        bro.special = true;
        bro.likes = intersectKeys(vanillaTurnons(bro.name), BROTHER_KEYS);
        bro.dislikes = intersectKeys(vanillaTurnoffs(bro.name), BROTHER_KEYS);
        bro.pdataWritten = true;
      }
      if (bro.special) {
        if (!bro.pdataWritten) { repairBrotherPdata(bro.name); bro.pdataWritten = true; }
        return;
      }
      if (bro.pdataWritten) return;
      CORE.npc.syncPdata(bro.name, bro.likes, bro.dislikes);
      bro.pdataWritten = true;
    });
    syncBiPdata(s);
    if (b.week == null) b.week = week;
    if (b.week !== week) {
      b.week = week;
      b.brothers.forEach(function (x) { x.week = week; x.count = 0; x.tags = {}; });
    }
    brotherNominate(s);
    (s.broNominations || []).forEach(function (n) {
      if (n.imported) return;
      if (b.entries.some(function (e) { return e.name === n.name; })) { n.imported = true; return; }
      if (b.entries.length >= BOARD_CAP) {
        n.imported = true;
        log('兄弟榜已满（' + BOARD_CAP + ' 人），这次提名没有进榜。');
        return;
      }
      var e = brotherEntry(n.name, Math.min(350, n.score || 0), n.reasons || [], n.day || day);
      e.nominator = 'PC';
      e.anonymous = !!n.anonymous;
      b.entries.push(e);
      n.imported = true;
    });
    brotherCheckChanged(b);
    b.entries.forEach(function (e) {
      try { e.traits = brotherTraits(e.name); } catch (err) { }
    });
    b.entries.forEach(function (e) {
      if (!Array.isArray(e.comments)) e.comments = [];
      if (!e.hearts || typeof e.hearts !== 'object') e.hearts = {};
      if (!e.pcHearts || typeof e.pcHearts !== 'object') e.pcHearts = {};
      trimBoardComments(e);
    });
    brotherCycle(s);
    b.day = day;
  }

//__U235 brotherCycle__
  function brotherCycle(s) {
    var b = s.bro;
    var day = V().gameday || 0;
    var month = Math.floor((day - 1) / findMonthLength());
    var dayOfMonth = Number(V().day) || (((day - 1) % findMonthLength()) + 1);
    if (b.month == null) b.month = month;
    if (month !== b.month) {
      var top = b.entries.slice().sort(function (a, c) { return boardScore(c) - boardScore(a); })[0];
      if (top) {
        top.badge = true;
        top.comments = [];
        top.hearts = {};
        top.pcHearts = {};
        top.doubt = false;
      }
      /* 过月：只留榜首，其余全清；之后靠每周提名与玩家提名重新长回来。 */
      b.entries = top ? [top] : [];
      b.month = month;
    }
    if (dayOfMonth >= 15 && b.cutMonth !== month) {
      b.cutMonth = month;
      /* 月中：按争议度升序，清掉最低的 15 个（不额外保护榜首）。
       * 不足 15 人时不动，避免把刚过月的小榜直接清空。 */
      if (b.entries.length > BOARD_CUT_LOW) {
        var sorted = b.entries.slice().sort(function (a, c) { return boardControversy(a) - boardControversy(c); });
        b.entries = sorted.slice(BOARD_CUT_LOW);
      }
    }
  }

//__U236 brotherTick__
  function brotherTick(s) {
    if (!s.bro || !Array.isArray(s.bro.entries) || !Array.isArray(s.bro.brothers)) return;
    var day = V().gameday || 0;
    if (s.bro._cccTickDay === day) return;
    s.bro._cccTickDay = day;
    brotherNominate(s);
    s.bro.entries.forEach(function (e) {
      if (!Array.isArray(e.comments)) e.comments = [];
      brotherComment(s, e);
      trimBoardComments(e);
    });
  }

//__U237 boardName__
  function boardName(e) {
    try { return setup.people.get_display_name(e.name); } catch (err) { return e.name; }
  }

//__U238 boardNominatorLine__
  function boardNominatorLine(e) {
    if (e.nominator === 'PC') {
      if (e.anonymous) return '匿名姐妹';
      var pcname = '你';
      try { pcname = setup.pc().name || V().pcname || '你'; } catch (err) { }
      return pcname + ' 力推';
    }
    if (e.anonymous) return '某位观众力推';
    var nm = e.nominator || '';
    if (!nm || nm === '姐姐') return '某位观众力推';
    return displayPersonName(nm) + ' 力推';
  }

//__U239 ccc20TagLabels__
  function ccc20TagLabels(e) {
    var labels = (e.reasons || []).map(function (x) { return turnonLabel(x); });
    if (!labels.length) labels = (e.traits || []).slice(0, 3).map(function (x) { return turnonLabel(x); });
    return labels.filter(Boolean).slice(0, 3);
  }

//__U240 ccc20BoardHero__
  function ccc20BoardHero(e, isBrother) {
    var name = boardName(e);
    var labels = ccc20TagLabels(e);
    var hearts = ccc20HeartTotal(e);
    var score = boardScore(e);
    return '<div class="hero-rank" data-board="' + ccc20Esc(e.name) + '">' +
      '<div class="hero-kicker">◆ 本周第一' + (e.badge ? ' · ' + boardChampLabel(isBrother) : '') + '</div>' +
      '<div class="hero-name">' + ccc20Avatar(name, 44) +
      '<div><b>' + ccc20Esc(name) + '</b><span>第 1 名 · ' + (boardTier(1, isBrother) || { full: '' }).full + ' · 争议 ' + boardControversy(e) + '</span></div></div>' +
      '<div class="hero-score"><b>' + score + '</b><span>' + (isBrother ? '兄弟分' : '姐妹分') + '</span></div>' +
      '<div class="hero-tags">' + labels.map(function (l) { return '<span class="chip gold">' + ccc20Esc(l) + '</span>'; }).join('') +
      '<span class="chip rose">❤ ' + hearts + '</span></div></div>';
  }

//__U241 ccc20BoardRow__
  function ccc20BoardRow(e, i, isBrother) {
    var name = boardName(e);
    var labels = ccc20TagLabels(e);
    var hearts = ccc20HeartTotal(e);
    var cls = i === 1 ? ' r2' : (i === 2 ? ' r3' : '');
    return '<div class="brow" data-board="' + ccc20Esc(e.name) + '">' +
      '<div class="rank' + cls + '">' + (i + 1) + '</div>' + ccc20Avatar(name, 38) +
      '<div class="bmain"><div class="bname">' + ccc20Esc(name) +
      (function () {
        var tr = boardTier(i + 1, isBrother);
        return tr ? '<span class="v tier' + (isBrother ? ' pink' : '') + '">' + tr.full + '</span>' : '';
      })() +
      (e.badge ? '<span class="v">' + boardChampLabel(isBrother) + '</span>' : '') + (e.doubt ? '<span class="v">存疑</span>' : '') + '</div>' +
      '<div class="btags">' + labels.map(function (l) { return '<span class="chip">' + ccc20Esc(l) + '</span>'; }).join('') + '</div></div>' +
      '<div class="bscore"><b>' + boardScore(e) + '</b><span><i class="hi">❤ ' + hearts + '</i> · 🔥 ' + boardControversy(e) + '</span></div></div>';
  }

//__U242 renderBoardPage__
  function renderBoardPage(root, s) {
    boardEnsure(s);
    if (s.boardTab === 'brother') { S._boardDetail = null; renderBrotherBoardPage(root, s); return; }
    if (S._boardDetail) { renderBoardDetail(root, s); return; }
    root.innerHTML = '';

    var b = s.board;
    var list = b.entries.slice().sort(function (a, c) { return boardScore(c) - boardScore(a); });
    var h = '<div class="board-head"><div class="board-top"><div>' +
      '<div class="eyebrow">The Board</div><div class="h1">姐妹榜</div>' +
      '<div class="sub">本周 ' + list.length + ' / ' + BOARD_CAP + ' 人 · 周一换榜</div></div>' +
      '<div class="spacer"></div>' +
      '</div><div class="seg"><button class="on" type="button">姐妹榜</button>' +
      '<button type="button" data-ccc-key="btn:board:brother">兄弟榜</button></div></div>';

    if (!list.length) {
      h += '<div class="empty">还没有人上姐妹榜。<br>去魅魔手记提名一个男人，或者等观众们的真实提名。</div>';
      root.innerHTML = h;
      attachBoardPageEvents(root, s);
      return;
    }
    h += ccc20BoardHero(list[0], false);
    for (var i = 1; i < list.length; i++) h += ccc20BoardRow(list[i], i, false);
    h += '<div class="board-note"><span>本周还剩 <b>' + Math.max(1, 7 - ((V().gameday || 0) % 7)) + ' 天</b> · 周一 0 点换榜</span><button type="button" class="board-rule" data-app-help="1">规则 ›</button></div>';
    root.innerHTML = h;
    attachBoardPageEvents(root, s);
  }

//__U243 attachBoardPageEvents__
  function attachAppHelp(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-app-help]'), function (el) {
      el.onclick = function (ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        S.appDoc('help');
      };
    });
  }

  function attachBoardPageEvents(root, s) {
    attachAppHelp(root);
    Array.prototype.forEach.call(root.querySelectorAll('[data-board]'), function (el) {
      el.onclick = function () {
        var key = el.getAttribute('data-board');
        var list = s.board.entries.slice().sort(function (a, c) { return boardScore(c) - boardScore(a); });
        var idx = list.findIndex(function (x) { return x.name === key; });
        s.boardSeen[key] = { day: V().gameday || 0, rank: idx + 1, score: idx >= 0 ? boardScore(list[idx]) : 0 };
        S._boardDetail = key;
        renderBoardPage(root, s);
      };
    });
    var toBro = root.querySelector('[data-ccc-key="btn:board:brother"]');
    if (toBro) toBro.onclick = function () {
      s.boardTab = 'brother';
      S._boardDetail = null;
      renderBoardPage(root, s);
    };
  }

//__U244 renderBrotherBoardPage__
  function renderBrotherBoardPage(root, s) {
    broEnsure(s);
    if (S._broDetail) { renderBrotherDetail(root, s); return; }
    root.innerHTML = '';

    var b = s.bro;
    var list = b.entries.slice().sort(function (a, c) { return boardScore(c) - boardScore(a); });
    var h = '<div class="board-head"><div class="board-top"><div>' +
      '<div class="eyebrow">The Board</div><div class="h1">兄弟榜</div>' +
      '<div class="sub">兄弟分 · 容量 ' + BOARD_CAP + ' · 周一换榜</div></div>' +
      '<div class="spacer"></div></div>' +
      '<div class="seg"><button type="button" data-ccc-key="btn:board:sister">姐妹榜</button>' +
      '<button class="on" type="button">兄弟榜</button></div></div>';

    if (!list.length) {
      h += '<div class="empty">兄弟榜还没有人。<br>等观众们自己提名，或者去姐妹榜看看。</div>';
      root.innerHTML = h;
      attachBrotherPageEvents(root, s);
      return;
    }
    h += ccc20BoardHero(list[0], true);
    for (var i = 1; i < list.length; i++) h += ccc20BoardRow(list[i], i, true);
    h += '<div class="board-note"><span>本周还剩 <b>' + Math.max(1, 7 - ((V().gameday || 0) % 7)) + ' 天</b> · 周一 0 点换榜</span><button type="button" class="board-rule" data-app-help="1">规则 ›</button></div>';
    root.innerHTML = h;
    attachBrotherPageEvents(root, s);
  }

//__U245 attachBrotherPageEvents__
  function attachBrotherPageEvents(root, s) {
    attachAppHelp(root);
    Array.prototype.forEach.call(root.querySelectorAll('[data-board]'), function (el) {
      el.onclick = function () {
        var key = el.getAttribute('data-board');
        var list = s.bro.entries.slice().sort(function (a, c) { return boardScore(c) - boardScore(a); });
        var idx = list.findIndex(function (x) { return x.name === key; });
        s.broSeen[key] = { day: V().gameday || 0, rank: idx + 1, score: idx >= 0 ? boardScore(list[idx]) : 0 };
        S._broDetail = key;
        renderBrotherBoardPage(root, s);
      };
    });
    var toSis = root.querySelector('[data-ccc-key="btn:board:sister"]');
    if (toSis) toSis.onclick = function () {
      s.boardTab = 'sister';
      S._broDetail = null;
      renderBoardPage(root, s);
    };
  }

//__U246 brotherNominatorLine__
  function brotherNominatorLine(e) {
    if (e.nominator === 'PC') {
      if (e.anonymous) return '匿名姐妹';
      var pcname = '你';
      try { pcname = setup.pc().name || V().pcname || '你'; } catch (err) { }
      return pcname + ' 力推';
    }
    if (e.anonymous) return '某位观众力推';
    var nm = e.nominator || '';
    if (!nm || nm === '某个兄弟') return '某位观众力推';
    return displayPersonName(nm) + ' 力推';
  }

//__U247 renderBrotherDetail__
  function renderBrotherDetail(root, s) {
    var name = S._broDetail;
    var e = (s.bro.entries || []).filter(function (x) { return x.name === name; })[0];
    if (!e) { S._broDetail = null; renderBrotherBoardPage(root, s); return; }
    var displayName = boardName(e);
    root.innerHTML = '';

    var rec = (s.broSeen || {})[name] || {};
    var reasons = e.reasons || [];
    var labels = (e.traits || []).map(turnonLabel);
    var hearts = ccc20HeartTotal(e);
    var rankText = rec.rank ? '第 ' + rec.rank + ' 名' : '未记录排名';
    var tier = boardTier(boardRankOf(s.bro.entries, name), true);

    var h = '<div class="detail-nav"><div class="back" data-ccc-key="btn:bro:back">' + ccc20Icon('back', 19) + '</div>' +
      '<div class="crumb">兄弟榜 / ' + rankText + (tier ? ' · ' + tier.full : '') + '</div>' +
      '<button class="iconbtn" type="button" title="分享" data-share="1">' + ccc20Icon('share', 17) + '</button></div>' +
      '<div class="profile">' + ccc20Avatar(displayName, 68) +
      '<div class="pt"><b>' + ccc20Esc(displayName) + '</b><div class="meta">' +
      '<span class="rankpill">◆ ' + rankText + '</span>' +
      (e.badge ? '<span class="chip gold">' + boardChampLabel(true) + '</span>' : '') +
      (e.doubt ? '<span class="chip">存疑</span>' : '') +
      '<span>' + boardScore(e) + ' 分</span></div></div></div>' +
      '<div class="statcard"><div class="big"><b>' + boardScore(e) + '</b><span>兄弟分</span></div>' +
      '<div><b>' + hearts + '</b><span>红心</span></div>' +
      '<div><b>' + boardControversy(e) + '</b><span>争议</span></div></div>';

    h += '<div class="sec" style="margin-top:2px"><h3>她的 tag</h3><span>' + labels.length + ' 个</span></div>' +
      '<div class="tags">' + labels.map(function (l) {
        var gold = reasons.indexOf(l) >= 0;
        return '<span class="chip' + (gold ? ' gold' : '') + '">' + ccc20Esc(l) +
          (gold ? ' <b>❤ ' + (e.hearts[l] || 0) + '</b>' : '') + '</span>';
      }).join('') + '</div>';

    h += '<div class="sec"><h3>应援</h3><span>仅红心</span></div>';
    if (!labels.length) h += '<div class="empty">她还没有可应援的 tag。</div>';
    if (!e.pcHearts || typeof e.pcHearts !== 'object') e.pcHearts = {};
    labels.forEach(function (label) {
      var isReason = reasons.indexOf(label) >= 0;
      var hv = e.hearts[label] || 0;
      h += '<div class="why"><div class="l"><i style="' + (isReason ? '' : 'opacity:.3') + '"></i><b>' + ccc20Esc(label) + '</b></div><div class="why-actions">' +
        '<button class="heart" type="button" data-heart="' + ccc20Esc(label) + '" data-ccc-key="btn:broheart:' + ccc20Esc(name) + ':' + ccc20Esc(label) + '">❤ ' + hv + '</button>' +
        '</div></div>';
    });

    h += '<div class="sec"><h3>大家在说</h3><span>' + (e.comments || []).length + ' 条</span></div>';
    if (!(e.comments || []).length) {
      h += '<div class="empty">还没有评论。</div>';
    } else {
      e.comments.forEach(function (c) {
        var who = c.anonymous ? '匿名观众' : (c.who === 'PC' ? (pcName() || '你') : displayPersonName(c.who || '匿名观众'));
        var keyLabel = c.key && !c.doubt ? turnonLabel(c.key) : '';
        h += '<div class="cmt">' + ccc20Avatar(who, 29) + '<div class="cmain">' +
          '<div class="who"><b>' + ccc20Esc(who) + '</b>' +
          (keyLabel && String(c.text || '').indexOf(keyLabel + '：') !== 0 ? '<span class="ccc-board-comment-key">' + ccc20Esc(keyLabel) + '</span>' : '') +
          '</div><p>' + ccc20Esc(c.text) + '</p>' +
          '<div class="act"><span title="' + (c.pts > 0 ? '+' : '') + c.pts + '">' + boardCommentStars(c.pts) + '</span><span>回复</span></div>' +
          '</div></div>';
      });
    }
    if (e.changedKeys && e.changedKeys.length) {
      h += '<div class="sub" style="margin-top:9px">数据已变：' + ccc20Esc(e.changedKeys.map(turnonLabel).join('、')) + '</div>';
    }
    h += '<div class="sub" style="margin-top:10px">提名者：' + ccc20Esc(brotherNominatorLine(e)) + '</div>';
    root.innerHTML = h;

    var back = root.querySelector('[data-ccc-key="btn:bro:back"]');
    if (back) back.onclick = function () { S._broDetail = null; renderBrotherBoardPage(root, s); };
    var share = root.querySelector('[data-share]');
    if (share) share.onclick = function () { try { log('分享：' + displayName + ' 的榜单页面（示意）。'); } catch (e) { } };

    Array.prototype.forEach.call(root.querySelectorAll('[data-heart]'), function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute('data-heart');
        if (e.pcHearts[key]) {
          e.pcHearts[key] = false;
          e.hearts[key] = Math.max(0, (e.hearts[key] || 0) - 1);
        } else {
          e.pcHearts[key] = true;
          e.hearts[key] = (e.hearts[key] || 0) + 1;
        }
        renderBrotherDetail(root, s);
      };
    });
  }

//__U248 PC_POS_LINES__
  var PC_POS_LINES = [
    '想起他的{r}，我上课都容易走神。',
    '光是他的{r}，就够我在睡前想好久了。',
    '他的{r}……我承认，这招对我管用。',
    '别的先不论，{r}这一项我直接给满分。',
    '我本来憋着要挑刺，看到{r}就没词了。',
    '单看他的{r}，我会想主动约第二次。',
    '我劝自己冷静点，结果{r}在脑子里转个没完。',
    '冲着他的{r}，排多久队我都愿意。',
    '他的{r}？我当时眼睛都不知道往哪放。',
    '我可以装得无所谓，偏偏{r}装不出来。',
    '别笑我，{r}这条我能记很久。',
    '他的{r}让我把打好的差评整段删了。'
  ];

//__U249 PC_NEG_LINES__
  var PC_NEG_LINES = [
    '他的{r}……也就这样，我没什么可说的。',
    '别拿{r}当卖点，更好的我见过不少。',
    '看他的{r}，我比路过的人都冷静。',
    '我本来想给点面子，但{r}这一项实在说服不了我。',
    '看到他的{r}，我就知道这一票给不出去。',
    '他的{r}？不如早点回去睡觉。',
    '我没有针对他的意思，但{r}确实不行。',
    '也许有人吃这套，反正{r}不在我的名单里。',
    '他的{r}让我开始怀疑姐妹们的品味。',
    '我可以写得很客气，但{r}不值得。',
    '连我都夸不出口，{r}这钱花得有点冤。',
    '看了他的{r}，我把刚写的好评整个收回了。'
  ];

//__U250 pcCommentText__
  function pcCommentText(reason, dir) {
    var arr = dir > 0 ? PC_POS_LINES : PC_NEG_LINES;
    return arr[Math.floor(Math.random() * arr.length)].replace('{r}', reason);
  }

//__U251 pcCommentStatus__
  function pcCommentStatus(s, e) {
    var week = Math.floor((V().gameday || 0) / 7);
    var count = 0, onTarget = false, targetCount = 0;
    (s.board.entries || []).forEach(function (x) {
      (x.comments || []).forEach(function (c) {
        var cw = Math.floor((c.day == null ? -1 : c.day) / 7);
        if (cw !== week) return;
        if (x.name === e.name) targetCount++;
        if (c.who === 'PC') {
          count++;
          if (x.name === e.name) onTarget = true;
        }
      });
    });
    return { count: count, onTarget: onTarget, targetCount: targetCount,
      can: count < 3 && !onTarget && targetCount < 10 };
  }

//__U252 openPcCommentModal__
  function openPcCommentModal(root, s, e, reason, dir) {
    var existing = document.querySelector('.ccc-pc-comment-back');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    var back = document.createElement('div');
    back.className = 'ccc-pc-comment-back';
    var box = document.createElement('div');
    box.className = 'ccc-pc-comment-box';

    var title = document.createElement('div');
    title.className = 'ccc-pc-comment-title';
    title.textContent = (dir > 0 ? '好评' : '差评') + ' · ' + reason;
    box.appendChild(title);

    var preview = document.createElement('div');
    preview.className = 'ccc-pc-comment-preview';
    var text = pcCommentText(reason, dir);
    preview.textContent = text;
    box.appendChild(preview);

    var reroll = makeButton('换一句', function () {
      text = pcCommentText(reason, dir);
      preview.textContent = text;
    }, 'btn:pc:reroll');
    reroll.className += ' ccc-pc-comment-reroll';
    box.appendChild(reroll);

    var score = 3;
    var srow = document.createElement('div');
    srow.className = 'ccc-pc-comment-score';
    var stars = [];
    for (var i = 1; i <= 5; i++) {
      (function (n) {
        var b = makeButton(dir > 0 ? '★' : '💔', function () {
          score = n;
          stars.forEach(function (x, idx) { x.classList.toggle('on', idx < n); });
        }, 'btn:pc:score:' + n);
        b.className += ' ccc-pc-comment-star' + (dir < 0 ? ' broken' : '') + (n <= score ? ' on' : '');
        srow.appendChild(b);
        stars.push(b);
      }(i));
    }
    box.appendChild(srow);

    var actions = document.createElement('div');
    actions.className = 'ccc-pc-comment-actions';
    function close() {
      if (back.parentNode) back.parentNode.removeChild(back);
    }
    actions.appendChild(makeButton('发送', function () {
      e.comments.push({
        who: 'PC', style: 'super', pts: dir * score, text: text,
        key: reason, day: V().gameday || 0, anonymous: !!s.anonAll
      });
      close();
      renderBoardDetail(root, s);
    }, 'btn:pc:send'));
    actions.appendChild(makeButton('取消', close, 'btn:pc:cancel'));
    box.appendChild(actions);

    back.appendChild(box);
    mountOverlay(back);
  }

//__U253 renderBoardDetail__
  function renderBoardDetail(root, s) {
    var name = S._boardDetail;
    var e = (s.board.entries || []).filter(function (x) { return x.name === name; })[0];
    if (!e) { S._boardDetail = null; renderBoardPage(root, s); return; }
    var displayName = boardName(e);
    root.innerHTML = '';

    var rec = s.boardSeen[name] || {};
    var reasons = e.reasons || [];
    var labels = (e.traits || []).map(turnonLabel);
    var hearts = ccc20HeartTotal(e);
    var status = pcCommentStatus(s, e);
    var rankText = rec.rank ? '第 ' + rec.rank + ' 名' : '未记录排名';
    var tier = boardTier(boardRankOf(s.board.entries, name), false);

    var h = '<div class="detail-nav"><div class="back" data-ccc-key="btn:board:back">' + ccc20Icon('back', 19) + '</div>' +
      '<div class="crumb">姐妹榜 / ' + rankText + (tier ? ' · ' + tier.full : '') + '</div>' +
      '<button class="iconbtn" type="button" title="分享" data-share="1">' + ccc20Icon('share', 17) + '</button></div>' +
      '<div class="profile">' + ccc20Avatar(displayName, 68) +
      '<div class="pt"><b>' + ccc20Esc(displayName) + '</b><div class="meta">' +
      '<span class="rankpill">◆ ' + rankText + '</span>' +
      (e.badge ? '<span class="chip gold">' + boardChampLabel(false) + '</span>' : '') +
      (e.doubt ? '<span class="chip">存疑</span>' : '') +
      '<span>' + boardScore(e) + ' 分</span></div></div></div>' +
      '<div class="statcard"><div class="big"><b>' + boardScore(e) + '</b><span>姐妹分</span></div>' +
      '<div><b>' + hearts + '</b><span>红心</span></div>' +
      '<div><b>' + boardControversy(e) + '</b><span>争议</span></div></div>';

    h += '<div class="sec" style="margin-top:2px"><h3>他的 tag</h3><span>' + labels.length + ' 个 · 可应援</span></div>' +
      '<div class="tags">' + labels.map(function (l) {
        return '<span class="chip' + (reasons.indexOf(l) >= 0 ? ' gold' : '') + '">' + ccc20Esc(l) + '</span>';
      }).join('') + '</div>';

    h += '<div class="sec"><h3>应援</h3><span>' + (status.can ? '可以评论' : '本周评论已用完') + '</span></div>';
    if (!labels.length) h += '<div class="empty">这个人还没有可应援的 tag。</div>';
    labels.forEach(function (label) {
      var isReason = reasons.indexOf(label) >= 0;
      var hv = e.hearts[label] || 0;
      var disabled = status.can ? '' : ' disabled';
      var title = status.can ? '' : (status.onTarget ? '本周已评过这个人' : (status.count >= 3 ? '本周评论已满 3 条' : '这个目标本周评论已满'));
      h += '<div class="why"><div class="l"><i style="' + (isReason ? '' : 'opacity:.3') + '"></i><b>' + ccc20Esc(label) + '</b></div><div class="why-actions">' +
        '<button class="heart" type="button" data-heart="' + ccc20Esc(label) + '" data-ccc-key="btn:heart:' + ccc20Esc(name) + ':' + ccc20Esc(label) + '">❤ ' + hv + '</button>' +
        '<button class="vote" type="button" data-vote="1" data-reason="' + ccc20Esc(label) + '" title="' + ccc20Esc(title || '好评') + '"' + disabled + '>👍</button>' +
        '<button class="vote" type="button" data-vote="-1" data-reason="' + ccc20Esc(label) + '" title="' + ccc20Esc(title || '差评') + '"' + disabled + '>👎</button>' +
        '</div></div>';
    });

    h += '<div class="sec"><h3>大家在说</h3><span>' + (e.comments || []).length + ' 条</span></div>';
    if (!(e.comments || []).length) {
      h += '<div class="empty">还没有评论。</div>';
    } else {
      e.comments.forEach(function (c) {
        var who = c.anonymous ? '匿名观众' : (c.who === 'PC' ? (pcName() || '你') : displayPersonName(c.who || '匿名观众'));
        var keyLabel = c.key && !c.doubt ? turnonLabel(c.key) : '';
        h += '<div class="cmt">' + ccc20Avatar(who, 29) + '<div class="cmain">' +
          '<div class="who"><b>' + ccc20Esc(who) + '</b>' +
          (keyLabel && String(c.text || '').indexOf(keyLabel + '：') !== 0 ? '<span class="ccc-board-comment-key">' + ccc20Esc(keyLabel) + '</span>' : '') +
          '</div><p>' + ccc20Esc(c.text) + '</p>' +
          '<div class="act"><span title="' + (c.pts > 0 ? '+' : '') + c.pts + '">' + boardCommentStars(c.pts) + '</span><span>回复</span></div>' +
          '</div></div>';
      });
    }
    if (e.changedKeys && e.changedKeys.length) {
      h += '<div class="sub" style="margin-top:9px">数据已变：' + ccc20Esc(e.changedKeys.map(turnonLabel).join('、')) + '</div>';
    }
    h += '<div class="sub" style="margin-top:10px">提名者：' + ccc20Esc(boardNominatorLine(e)) + '</div>';
    root.innerHTML = h;

    var back = root.querySelector('[data-ccc-key="btn:board:back"]');
    if (back) back.onclick = function () { S._boardDetail = null; renderBoardPage(root, s); };
    var share = root.querySelector('[data-share]');
    if (share) share.onclick = function () { try { log('分享：' + displayName + ' 的榜单页面（示意）。'); } catch (e) { } };

    Array.prototype.forEach.call(root.querySelectorAll('[data-heart]'), function (btn) {
      btn.onclick = function () {
        var key = btn.getAttribute('data-heart');
        if (e.pcHearts[key]) {
          e.pcHearts[key] = false;
          e.hearts[key] = Math.max(0, (e.hearts[key] || 0) - 1);
        } else {
          e.pcHearts[key] = true;
          e.hearts[key] = (e.hearts[key] || 0) + 1;
        }
        renderBoardDetail(root, s);
      };
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-vote]'), function (btn) {
      btn.onclick = function () {
        if (!status.can) return;
        openPcCommentModal(root, s, e, btn.getAttribute('data-reason'), Number(btn.getAttribute('data-vote')));
      };
    });
  }

  Object.assign(S.app = S.app || {}, {
    open: openLedger,
    tabs: function () { return ['home', 'clues', 'board']; },
    render: {
      home: renderFindHome,
      clues: renderFindClues,
      board: renderBoardPage,
      brother: renderBrotherBoardPage
    },
    /* 3C 读魅魔图鉴数据的唯一入口；没有 succ 时给空表，tier 4 自动降级。 */
    codexStore: function (s) { return (S.succ && S.succ.codexStore) ? S.succ.codexStore(s) : {}; },
    /* 魅魔手记卡上的 3C 入口（没有 3C 时魅魔侧不显示） */
    nominate: openNominationPage,
    nominateBrother: openBrotherNominationPage,
    canNominate: canNominate,
    canBrotherNominate: canBrotherNominate,
    canNominateBrother: function (name) { return brotherIsMale(name); },
    clueForNpc: findClueForNpc,
    discoverClue: discoverClue,
    refreshDiscover: updateNpcDiscover,
    refreshAwards: renderNpcAwardsOnPage
  });

  S.debug.canNominate = canNominate;

  S.debug.boardTier = boardTier;

  S.debug.boardChampLabel = boardChampLabel;

  S.debug.nominationHits = nominationHits;

  S.debug.canBrotherNominate = canBrotherNominate;

  S.debug.hasHadSexWithPc = hasHadSexWithPc;

  S.debug.sisterIntimacy = sisterIntimacy;

  S.debug.pcSeekRecord = pcSeekRecord;

  S.debug.pcSeekSpawn = maybeSpawnPcSeek;

  S.debug.pcOutfitSnapshot = pcOutfitSnapshot;

  S.debug.pcSeekSeen = function () { return ensureState().pcSeen || []; };

  S.debug.nominatorScore = nominatorScore;

  S.debug.boardSistersNominate = boardSistersNominate;

  S.debug.boardEnsure = boardEnsure;

  S.debug.broEnsure = broEnsure;

  S.debug.brotherNominate = brotherNominate;

  S.debug.brotherCandidates = brotherCandidates;

  S.debug.brotherNominationHits = brotherNominationHits;

  S.debug.npcAwardsData = npcAwardsData;

  S.debug.boardRankOf = boardRankOf;

  S.debug.inject3cCard = inject3cCard;
  S.debug.nominationTagCats = nominationTagCats;
  S.debug.nominationShowProfile = nominationShowProfile;
  S.debug.ensureNpc3cTab = ensureNpc3cTab;
  S.debug.npc3cSelect = npc3cSelect;
  S.debug.npc3cApply = npc3cApply;

  S.debug.ledgerBody = function (root, tab) {
      // 测试用：直接渲染 3C app 的 tab 正文（不走 Dialog）
      if (tab) S._ledgerTab = tab;
      var host = root || document.createElement('div');
      renderLedgerBody(host, ensureState());
      return host;
    };

  S.debug.boardLines = BOARD_LINES;

  S.debug.boardDoubt = BOARD_DOUBT;

  S.debug.brotherDoubt = BROTHER_DOUBT;

  S.debug.gayDoubt = GAY_DOUBT;

  S.debug.lesbianDoubt = LESBIAN_DOUBT;

  S.debug.boardLine = boardLine;

  S.debug.boardPairLine = boardPairLine;

  S.debug.pcKnowsNpc = pcKnowsNpc;

  S.debug.pcHasCharacteristic = pcHasCharacteristic;

  S.debug.admirerNames = function (target) {
      var out = [];
      try {
        Object.keys(V().people || {}).forEach(function (name) {
          if (!name || name === 'PC') return;
          var g = strictGender(name);
          if (g !== 'male' && g !== 'female') return;
          if (!npcAttractedTo(name, target)) return;
          out.push(name);
        });
      } catch (e) { }
      return out;
    };

  S.debug.gayLines = GAY_LINES;

  S.debug.gayLine = gayLine;

  S.debug.lesbianLines = LESBIAN_LINES;

  S.debug.lesbianLine = lesbianLine;

  S.debug.boardComment = boardComment;

  S.debug.brotherLines = BROTHER_LINES;

  S.debug.brotherLine = brotherLine;

  S.debug.brotherComment = brotherComment;

  S.debug.boardKeys = BOARD_KEYS;

  S.debug.personas = BOARD_PERSONAS;

  S.debug.boardTraits = boardTraits;

  S.debug.sisterSignature = sisterSignature;

  S.debug.special = isSpecialNpc;

  S.debug.brotherKeys = BROTHER_KEYS;

  S.debug.brotherPersonas = BROTHER_PERSONAS;

  S.debug.brotherRoster = brotherRoster;

  S.debug.brotherTraits = brotherTraits;

  S.debug.brotherTick = brotherTick;

  S.debug.renderBoard = function (root) {
      var s = ensureState();
      s.boardTab = 'sister';
      S._broDetail = null;
      boardEnsure(s);
      renderBoardPage(root || document.createElement('div'), s);
      return root;
    };

  S.debug.findPostAuthor = findPostAuthor;

  S.debug.boardNominatorLine = boardNominatorLine;

  S.debug.setBoardTab = function (tab) {
      var s = ensureState();
      s.boardTab = tab === 'brother' ? 'brother' : 'sister';
      S._boardDetail = null;
      S._broDetail = null;
      var root = document.createElement('div');
      if (s.boardTab === 'brother') renderBrotherBoardPage(root, s);
      else renderBoardPage(root, s);
      return root;
    };

  S.debug.renderBoardDetail = function (root) {
      var s = ensureState();
      s.boardTab = 'sister';
      S._broDetail = null;
      boardEnsure(s);
      var e = (s.board.entries || [])[0];
      if (!e) return root;
      S._boardDetail = e.name;
      renderBoardPage(root || document.createElement('div'), s);
      return root;
    };

  S.debug.renderBrotherBoard = function (root) {
      var s = ensureState();
      s.boardTab = 'brother';
      S._broDetail = null;
      renderBrotherBoardPage(root || document.createElement('div'), s);
      return root;
    };

  S.debug.renderBrotherBoardDetail = function (root) {
      var s = ensureState();
      s.boardTab = 'brother';
      broEnsure(s);
      var e = (s.bro.entries || [])[0];
      if (!e) return root;
      var list = (s.bro.entries || []).slice().sort(function (a, c) { return boardScore(c) - boardScore(a); });
      s.broSeen = s.broSeen || {};
      s.broSeen[e.name] = { day: V().gameday || 0, rank: list.indexOf(e) + 1, score: boardScore(e) };
      S._broDetail = e.name;
      renderBrotherDetail(root || document.createElement('div'), s);
      return root;
    };

  S.debug.registerApp = registerModernUtility;

  S.debug.renderLedger = function (root) {
      S._ledgerTab = 'home';
      renderLedger(root || document.createElement('div'), { host: 'modernutility' });
      return root;
    };

  S.debug.renderFindHome = function (root) {
      S._findCompose = false;
      S._findPost = null;
      renderFindHome(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.renderFindClues = function (root) {
      renderFindClues(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.findTierCost = findTierCost;

  S.debug.scheduleFindComments = scheduleFindComments;

  S.debug.flushFindComments = flushFindComments;

  S.debug.findCommentDelay = findCommentDelay;

  S.debug.findPostCommenters = findPostCommenters;

  S.debug.postLines = POST_LINES;

  S.debug.postLinesMale = POST_LINES_MALE;

  S.debug.postIntentMap = POST_INTENT_MAP;

  S.debug.postPersonaMap = POST_PERSONA_MAP;

  S.debug.postLinePair = postLinePair;

  S.debug.malePostCommentLine = malePostCommentLine;

  S.debug.findMaleCommenters = function (traits, exclude) {
      return findMaleCommenters(ensureState(), traits || [], exclude || '');
    };

  S.debug.buildMissItems = buildMissItems;

  S.debug.buildAskComments = buildAskComments;

  S.debug.mirrorMissText = mirrorMissText;

  S.debug.postTargetGender = postTargetGender;

  S.debug.addMissComment = function (p) { return addMissComment(ensureState(), p); };

  S.debug.findBrotherCommenters = function (name, exclude) {
      return findBrotherCommenters(ensureState(), name || '', exclude || '');
    };

  S.debug.postCommentLine = postCommentLine;

  S.debug.postCommentWho = postCommentWho;

  S.debug.renderFindCompose = function (root) {
      S._findCompose = true;
      S._findPost = null;
      S._findDraft = { type: '寻人', tier: 0, clueId: null, title: '找人：求线索', body: '特征：…', wantTags: [], extraCats: [] };
      renderFindCompose(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.renderFindComposeAsk = function (root) {
      S._findCompose = true;
      S._findPost = null;
      S._findDraft = { type: '求屌', tier: 0, clueId: null, title: '', body: '', wantTags: [], extraCats: [] };
      renderFindCompose(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.pcAskTarget = function (wants, extras) {
      return pcAskTarget(ensureState(), wants || [], extras || []);
    };

  S.debug.renderFindPost = function (root) {
      var s = ensureState();
      var el = root || document.createElement('div');
      if (!s.find.posts.length) { el.innerHTML = ''; return el; }
      S._findCompose = false;
      S._findPost = s.find.posts[0].id;
      renderFindPost(el, s);
      return el;
    };

  S.selfCheck = runSelfCheck;

  S.posts = {
    spawn: function (s, opts) { return spawnNpcPost(s || ensureState(), opts); },
    tick: function (s) { return postTick(s || ensureState()); },
    trim: function (s) { return postTrim(s || ensureState()); },
    roster: function (gender, s) { return postRoster(s || ensureState(), gender); },
    ensure: function (s) { s = s || ensureState(); boardEnsure(s); broEnsure(s); },
    clean: maybeCleanFindPosts,
    attachPlan: makePostAttachPlan,
    applyAttach: applyPostAttachments,
    match: postMatchTarget,
    missTemplate: missTemplate,
    missCopy: POST_MISS_COPY,
    askTemplate: askPostTemplate,
    askCopy: ASK_POST_COPY,
    pcAskCopy: PC_ASK_COPY,
    pcAskTraits: function () { return pcAskTraits(); },
    pickAskTraits: function (author, targetGender) {
      return pickAskTraits(author, targetGender === 'female' ? 'female' : 'male');
    },
    tier: function (name, gender) { return gender === 'male' ? brotherTier(name) : sisterTier(name); },
    signature: function (name, gender) { return gender === 'male' ? brotherSignature(name) : sisterSignature(name); },
    traits: function (name) { return boardTraits(name); },
    brotherTraits: function (name) { return brotherTraits(name); },
    templates: POST_TEMPLATES,
    todo: { female: POST_REPLY_TODO_FEMALE, male: POST_REPLY_TODO_MALE, femaleMiss: POST_REPLY_TODO_FEMALE_MISS }
  };

  S.appNotice = showAppNotice;

  S.appDoc = showAppDoc;

  S.appClaim = claimAupReward;

  S.cc = {
    install: installCreditCard,
    schedule: scheduleCreditCard,
    usable: ccCardUsable,
    remaining: ccRemainingHours,
    dept: isCCDeptShop,
    ui: applyCardShopUI
  };

  ['_ledgerOpen', '_ledgerTab', '_boardDetail', '_broDetail', '_findPost', '_findCompose',
    '_findDraft', '_findFilter', '_findQuery', '_findClueTab']
    .forEach(function (n) { coreMoveField(n, S.app, null); });

  S.app._ledgerTab = S.app._ledgerTab || 'home';

  S.app._findFilter = S.app._findFilter || 'all';

  S.app._findQuery = S.app._findQuery || '';

  S.app._findClueTab = S.app._findClueTab || 'searching';

  CORE.ready.push({ id: 'app.modernutility', fn: function () {
    var t = 0;
    var timer = setInterval(function () {
      if (registerModernUtility() || ++t > 30) clearInterval(timer);
    }, 500);
  } });

  CORE.ready.push({ id: 'app.creditcard', fn: function () {
    var t = 0;
    var timer = setInterval(function () {
      if (installCreditCard() || ++t > 30) clearInterval(timer);
    }, 500);
  } });

  /* NPC 窗口有时是 Dialog 打开的（不走 passage 渲染），用观察器兜底把「3C」tab 补上。 */
  CORE.ready.push({ id: 'app.npc3cTab', fn: function () { watchNpc3cDialogs(); } });

  CORE.passage.push({ id: 'core.npc3c', fn: injectNpcCardsCore });
  CORE.passage.push({ id: 'app.awards', fn: renderNpcAwardsOnPage });

  CORE.passage.push({ id: 'app.boardSeen', fn: checkBoardSeen });

  CORE.passage.push({ id: 'app.discover', fn: updateNpcDiscover });

  CORE.passage.push({ id: 'app.pcSeek', fn: pcSeekRecord });

  CORE.passage.push({ id: 'app.cardShop', fn: applyCardShopUI });

  CORE.tick.push({ id: 'app.board', fn: boardTick });

  CORE.tick.push({ id: 'app.brother', fn: brotherTick });

  CORE.tick.push({ id: 'app.post', fn: postTick });

  CORE.npcSections.push({ id: 'app.awards', fn: placeNpcAwards });

  S.core.phone.register({
    id: 'ccc',
    label: APP_NAME,
    icon: appIconDataUri(),
    open: function () { openLedger('home'); }
  });

  S.app._ = {
    APP_NAME: APP_NAME,
    APP_TERMS: APP_TERMS,
    BOARD_CUT_LOW: BOARD_CUT_LOW,
    BOARD_DOUBT: BOARD_DOUBT,
    BOARD_KEYS: BOARD_KEYS,
    BOARD_KEY_PAIR: BOARD_KEY_PAIR,
    BOARD_KEY_PAIR_REV: BOARD_KEY_PAIR_REV,
    BOARD_LINES: BOARD_LINES,
    BOARD_NPC_CAP: BOARD_NPC_CAP,
    BOARD_PAIRS: BOARD_PAIRS,
    BOARD_PERSONAS: BOARD_PERSONAS,
    BOARD_PERSONA_PAIR: BOARD_PERSONA_PAIR,
    BOARD_PERSONA_PAIR_REV: BOARD_PERSONA_PAIR_REV,
    BOARD_SISTERS: BOARD_SISTERS,
    BOARD_TIER_LIMIT: BOARD_TIER_LIMIT,
    BOARD_TIER_SPLIT: BOARD_TIER_SPLIT,
    BOARD_TIER_TOP: BOARD_TIER_TOP,
    BROTHER_DOUBT: BROTHER_DOUBT,
    BROTHER_KEYS: BROTHER_KEYS,
    BROTHER_LINES: BROTHER_LINES,
    BROTHER_NAMES: BROTHER_NAMES,
    BROTHER_PERSONAS: BROTHER_PERSONAS,
    CCC20_ICON: CCC20_ICON,
    CC_DEPT_SHOPS: CC_DEPT_SHOPS,
    CC_MAIL_NAME: CC_MAIL_NAME,
    FIND_PLACES: FIND_PLACES,
    FIND_TIER_COST: FIND_TIER_COST,
    GAY_DOUBT: GAY_DOUBT,
    GAY_LINES: GAY_LINES,
    LESBIAN_DOUBT: LESBIAN_DOUBT,
    LESBIAN_LINES: LESBIAN_LINES,
    PC_NEG_LINES: PC_NEG_LINES,
    PC_POS_LINES: PC_POS_LINES,
    POST_CLEAN_DAYS: POST_CLEAN_DAYS,
    POST_COMMENT_GAP_H: POST_COMMENT_GAP_H,
    POST_COMMENT_MAX: POST_COMMENT_MAX,
    POST_INTENT_MAP: POST_INTENT_MAP,
    POST_LINES: POST_LINES,
    POST_LINES_MALE: POST_LINES_MALE,
    POST_MISS_COPY: POST_MISS_COPY,
    POST_NPC_MAX: POST_NPC_MAX,
    POST_NPC_PER_WEEK: POST_NPC_PER_WEEK,
    POST_NPC_WEEK_H: POST_NPC_WEEK_H,
    POST_PERSONA_MAP: POST_PERSONA_MAP,
    POST_REPLY_TODO_FEMALE: POST_REPLY_TODO_FEMALE,
    POST_REPLY_TODO_FEMALE_MISS: POST_REPLY_TODO_FEMALE_MISS,
    POST_REPLY_TODO_MALE: POST_REPLY_TODO_MALE,
    POST_SPAWN_GAP_H: POST_SPAWN_GAP_H,
    POST_TEMPLATES: POST_TEMPLATES,
    ASK_POST_COPY: ASK_POST_COPY,
    PC_ASK_COPY: PC_ASK_COPY,
    ASK_COMMENT_COPY: ASK_COMMENT_COPY,
    ASK_ATTACH_EXTRA: ASK_ATTACH_EXTRA,
    PC_SEEK_TEMPLATES: PC_SEEK_TEMPLATES,
    addAutoPostComment: addAutoPostComment,
    admirerRoster: admirerRoster,
    appIconDataUri: appIconDataUri,
    applyCardShopUI: applyCardShopUI,
    applyPostAttachments: applyPostAttachments,
    attachBoardPageEvents: attachBoardPageEvents,
    attachBrotherPageEvents: attachBrotherPageEvents,
    boardCandidates: boardCandidates,
    boardChampLabel: boardChampLabel,
    boardCheckChanged: boardCheckChanged,
    boardComment: boardComment,
    boardCommentStars: boardCommentStars,
    boardControversy: boardControversy,
    boardCycle: boardCycle,
    boardDoubtLine: boardDoubtLine,
    boardEnsure: boardEnsure,
    boardEntry: boardEntry,
    boardHash: boardHash,
    boardIsFull: boardIsFull,
    boardLine: boardLine,
    boardName: boardName,
    boardNominatorLine: boardNominatorLine,
    boardPairFor: boardPairFor,
    boardPairLine: boardPairLine,
    boardRankOf: boardRankOf,
    boardScore: boardScore,
    boardSisters: boardSisters,
    boardSistersNominate: boardSistersNominate,
    boardSnapshot: boardSnapshot,
    boardTick: boardTick,
    boardTier: boardTier,
    boardTraits: boardTraits,
    broEnsure: broEnsure,
    broIsFull: broIsFull,
    brotherCandidates: brotherCandidates,
    brotherCheckChanged: brotherCheckChanged,
    brotherComment: brotherComment,
    brotherCycle: brotherCycle,
    brotherDoubtLine: brotherDoubtLine,
    brotherEntry: brotherEntry,
    brotherKeys: brotherKeys,
    brotherLine: brotherLine,
    brotherNominate: brotherNominate,
    brotherNominationHits: brotherNominationHits,
    brotherNominatorLine: brotherNominatorLine,
    brotherRoster: brotherRoster,
    brotherSignature: brotherSignature,
    brotherSnapshot: brotherSnapshot,
    brotherTick: brotherTick,
    brotherTier: brotherTier,
    brotherTraits: brotherTraits,
    buildFemaleAskComments: buildFemaleAskComments,
    buildFemaleMissComments: buildFemaleMissComments,
    buildMaleAskComments: buildMaleAskComments,
    buildMaleMissComments: buildMaleMissComments,
    buildMissItems: buildMissItems,
    buildNpcAwardsNode: buildNpcAwardsNode,
    buildNpcPostComments: buildNpcPostComments,
    canBrotherNominate: canBrotherNominate,
    canNominate: canNominate,
    ccCardUsable: ccCardUsable,
    ccDeptShops: ccDeptShops,
    ccRemainingHours: ccRemainingHours,
    ccReplacePrices: ccReplacePrices,
    ccSetVar: ccSetVar,
    ccShopBannerText: ccShopBannerText,
    ccShopHost: ccShopHost,
    ccShopObserver: ccShopObserver,
    ccc20Avatar: ccc20Avatar,
    ccc20BoardHero: ccc20BoardHero,
    ccc20BoardRow: ccc20BoardRow,
    ccc20Esc: ccc20Esc,
    ccc20HeartTotal: ccc20HeartTotal,
    ccc20Icon: ccc20Icon,
    ccc20Initial: ccc20Initial,
    ccc20Nav: ccc20Nav,
    ccc20PageHead: ccc20PageHead,
    ccc20Svg: ccc20Svg,
    ccc20TagLabels: ccc20TagLabels,
    ccc20Top: ccc20Top,
    mountOverlay: mountOverlay,
    overlayHost: phoneOverlayHost,
    findTextClean: findTextClean,
    formatFindDate: formatFindDate,
    checkBoardSeen: checkBoardSeen,
    claimAupReward: claimAupReward,
    discoverClue: discoverClue,
    fallbackPosters: fallbackPosters,
    findAvatarBlock: findAvatarBlock,
    findAwardChips: findAwardChips,
    findCandidatePool: findCandidatePool,
    findClockText: findClockText,
    findClueFor: findClueFor,
    findClueForNpc: findClueForNpc,
    findCommentDelay: findCommentDelay,
    findCommentTimeText: findCommentTimeText,
    findCrownHTML: findCrownHTML,
    findHasTarget: findHasTarget,
    findLastReplyText: findLastReplyText,
    findMaleCommenters: findMaleCommenters,
    findMissingVars: findMissingVars,
    findNow: findNow,
    findNpcPlace: findNpcPlace,
    findPad: findPad,
    findPad2: findPad2,
    findPickTarget: findPickTarget,
    findPlaceOf: findPlaceOf,
    findPostAuthor: findPostAuthor,
    findPostCommenters: findPostCommenters,
    findPostTimeText: findPostTimeText,
    findPostTypeLabel: findPostTypeLabel,
    findPublish: findPublish,
    findShortClock: findShortClock,
    findTagText: findTagText,
    findTierCost: findTierCost,
    findTimeHint: findTimeHint,
    findWrongPlace: findWrongPlace,
    flushFindComments: flushFindComments,
    gayDoubtLine: gayDoubtLine,
    gayLine: gayLine,
    hasHadSexWithPc: hasHadSexWithPc,
    inject3cCard: inject3cCard,
    nominationTagCats: nominationTagCats,
    nominationShowProfile: nominationShowProfile,
    ensureNpc3cTab: ensureNpc3cTab,
    npc3cSelect: npc3cSelect,
    npc3cApply: npc3cApply,
    injectNpcCardsCore: injectNpcCardsCore,
    installCreditCard: installCreditCard,
    intersectKeys: intersectKeys,
    isCCDeptShop: isCCDeptShop,
    isSeedEntry: isSeedEntry,
    isSpecialNpc: isSpecialNpc,
    lesbianDoubtLine: lesbianDoubtLine,
    lesbianLine: lesbianLine,
    libLine: libLine,
    makePostAttachPlan: makePostAttachPlan,
    maleClueItems: maleClueItems,
    maleCommentItems: maleCommentItems,
    malePostCommentLine: malePostCommentLine,
    markAupClaimed: markAupClaimed,
    maybeCleanFindPosts: maybeCleanFindPosts,
    maybeSpawnNpcPost: maybeSpawnNpcPost,
    missTemplate: missTemplate,
    nominationHits: nominationHits,
    nominatorScore: nominatorScore,
    npcAttractedTo: npcAttractedTo,
    npcAwardsData: npcAwardsData,
    openBrotherNominationPage: openBrotherNominationPage,
    openLedger: openLedger,
    openNominationPage: openNominationPage,
    openPcCommentModal: openPcCommentModal,
    pcCommentStatus: pcCommentStatus,
    pcCommentText: pcCommentText,
    pcHasCharacteristic: pcHasCharacteristic,
    pcKnowsNpc: pcKnowsNpc,
    pickN: pickN,
    pickSisters: pickSisters,
    placeNpcAwards: placeNpcAwards,
    postBrotherIsMale: postBrotherIsMale,
    postClueOf: postClueOf,
    postCommentLine: postCommentLine,
    postCommentVarsFor: postCommentVarsFor,
    postCommentWho: postCommentWho,
    postCommenter: postCommenter,
    postLinePair: postLinePair,
    postLogOk: postLogOk,
    postMarkLog: postMarkLog,
    postMatchTarget: postMatchTarget,
    postPick: postPick,
    postPickMatch: postPickMatch,
    postReplyTodo: postReplyTodo,
    postRoster: postRoster,
    postSisterIsFemale: postSisterIsFemale,
    postTargetInfo: postTargetInfo,
    postTargetNameOf: postTargetNameOf,
    postTick: postTick,
    postTrim: postTrim,
    registerModernUtility: registerModernUtility,
    renderBoardDetail: renderBoardDetail,
    renderBoardPage: renderBoardPage,
    renderBrotherBoardPage: renderBrotherBoardPage,
    renderBrotherDetail: renderBrotherDetail,
    renderBrotherNominationPage: renderBrotherNominationPage,
    renderFindClues: renderFindClues,
    renderFindCompose: renderFindCompose,
    renderFindHome: renderFindHome,
    renderFindPost: renderFindPost,
    renderHeart: renderHeart,
    renderLedger: renderLedger,
    renderLedgerBody: renderLedgerBody,
    renderNominationPage: renderNominationPage,
    renderNpcAwardsOnPage: renderNpcAwardsOnPage,
    repairBrotherPdata: repairBrotherPdata,
    repairSpecialPdata: repairSpecialPdata,
    runSelfCheck: runSelfCheck,
    sameKeySet: sameKeySet,
    scheduleCreditCard: scheduleCreditCard,
    scheduleFindComments: scheduleFindComments,
    showAppDoc: showAppDoc,
    showAppNotice: showAppNotice,
    showCallDialog: showCallDialog,
    showDocPopup: showDocPopup,
    sisterIntimacy: sisterIntimacy,
    sisterKeys: sisterKeys,
    sisterKnows: sisterKnows,
    sisterOverlap: sisterOverlap,
    sisterSignature: sisterSignature,
    sisterTier: sisterTier,
    spawnNpcPost: spawnNpcPost,
    syncBiPdata: syncBiPdata,
    updateNpcDiscover: updateNpcDiscover,
    vanillaTurnoffs: vanillaTurnoffs,
    vanillaTurnons: vanillaTurnons
  };
  S.app.version = '0.87.2';
  S.app.loaded = true;
  S.loaded.app = true;
  core.mount('app');
})();
