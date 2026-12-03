/* CCC-Core v0.1.0 — auto-split from 0.83.7 by tools/_gen_split.js
 * 命名空间 / 状态根 / 通用工具 / 安装引导 / 手机壳 / 兼容门面。不要手改。 */
(function () {
  'use strict';
  if (window.CCC && window.CCC.core) return;
  var S = window.CCC = window.CCC || {};
  S.__loaded = true;
  S.version = '0.85.0';
  S.loaded = S.loaded || {};
  S.loaded.core = true;
  S.debug = {};

//__U0 V__
  function V() {
    return State.variables;
  }

//__U1 CORE__
  var CORE = {
    passage: [],      /* 每次 :passageend 跑一次，按注册顺序 */
    tick: [],         /* 世界每 4 小时一步，按注册顺序 */
    install: [],      /* 必须全部成功才置 __cccInstalled；返回 false = 下次重试 */
    ready: [],        /* 安装成功后跑一次（可选依赖自己内部重试） */
    phoneApps: [],    /* 手机壳里的 app tile */
    npcSections: [],  /* NPC 卡片段落 fn(host, name) */
    normalize: [],    /* 状态归一：ensureState 末尾按注册顺序跑 */
    mounted: {}       /* 已加载的功能包：succ / app */
  };

//__U2 coreAdd__
  function coreAdd(list, id, fn) {
    if (!id || typeof fn !== 'function') return false;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return false;
    list.push({ id: id, fn: fn });
    return true;
  }

//__U3 coreRun__
  function coreRun(list, args) {
    var errs = 0;
    for (var i = 0; i < list.length; i++) {
      try { list[i].fn.apply(null, args || []); }
      catch (e) { errs++; console.error('[CCC] hook ' + list[i].id, e); }
    }
    return errs;
  }

//__U4 coreMoveField__
  function coreMoveField(name, ns, def) {
    ns[name] = Object.prototype.hasOwnProperty.call(S, name) ? S[name] : def;
    Object.defineProperty(S, name, {
      configurable: true,
      enumerable: true,
      get: function () { return ns[name]; },
      set: function (v) { ns[name] = v; }
    });
  }

//__U5 SCHEMA__
  var SCHEMA = 7;

//__U6 freshState__
  function freshState() {
    return {
      schema: SCHEMA,
      version: 1,
      level: 0,
      awakened: false,
      awakeningPending: false,
      awakeningSource: null,
      dreamPending: null,
      dreamHadCum: false,
      bagStage: 1,
      bags: { L: { donors: [] }, R: { donors: [] } },
      ovaries: { L: { donors: [] }, R: { donors: [] } },
      ovaryCap: 10,
      lastOvaryTick: null,
      storage: { pool: [], ml: 0, cap: 20 },
      taste: { unlocked: true, pool: [], ml: 0, cap: 10 },
      nourishBag: { unlocked: false, pool: [], ml: 0, cap: 10, slots: 3 },
      bagUpgrades: { taste: 0, nourish: 0, tag: 0 },
      cauldron: { unlocked: false, own: 0, semen: 0, female: [], semenPool: [], refine: null },
      /* 0.54.0：主角爱液槽（宫腔）/ 体表爱液 / 已学会 / 赋相装载 */
      pcNectar: { cap: 12, cur: 4, lastRecoverHour: 0, rateBonus: 0 },
      nectarBody: [],
      learned: { flavor: [], body: [], fx: [], semen: [] },
      loadout: { flavor: null, body: [], fx: [] },
      /* 0.56.0：炼丹蓝图（长期有效）；0.58.0：丹药背包 */
      blueprints: [],
      pills: [],
      pillSeq: 0,
      partBuffs: [], tasteBuffs: [], lastTagTick: null,
      faceL4Seen: false, nourishBagPending: false, nourishArmed: false,
      essence: 0,
      essenceCap: 10,
      unlocks: { anal: false, swallow: false, body: false },
      skills: {
        firstBagTaste: 1, bagExpand: 0, abyssCapacity: 0,
        taste: 1, certifier: 0,
        senseCapacity: 0, senseFlavor: 0, senseBody: 0, senseSemen: 0, senseSpecial: 0
      },
      npcSemen: {}, npcNectar: {}, deposits: {}, tastedFlavors: {}, npcStats: {},
      specialSeen: {},
      codex: {}, nourish: {}, totalMl: 0, conversionRate: 1,
      log: [], armed: false, wetDreams: 0, firstMeal: false, firstVaginalCum: false,
      pendingUpgrade: null, pendingPerception: null, perceptionDreamSkill: null,
      upgradeStory: null, upgradeDream: null, upgradeKind: null
    };
  }

//__U7 round1__
  function round1(n) { return Math.round((Number(n) || 0) * 10) / 10; }

//__U8 ensureState__
  function ensureState() {
    var v = V();
    var targetVersion = S.cccVersion || null;
    /* schema 不符：旧结构无法安全解释，保留原来的硬重置。 */
    if (!v.ccc || v.ccc.schema !== SCHEMA) {
      v.ccc = freshState();
      if (targetVersion) v.ccc.modVersion = targetVersion;
      return v.ccc;
    }
    var s = v.ccc;

    /* 0.86：版号不同时清空 CCC 状态，但不动本体存档。
     * 只改版号、不改 schema 的更新也会走这里，避免玩家必须开新档。
     * 目标版本由 Succubus / 3C 包在加载末尾写入 S.cccVersion。 */
    if (targetVersion && s.modVersion !== targetVersion) {
      try {
        console.warn('[CCC] mod version changed ' + (s.modVersion || '?') +
          ' -> ' + targetVersion + '；CCC 状态已重置。');
      } catch (e) { }
      v.ccc = freshState();
      v.ccc.modVersion = targetVersion;
      return v.ccc;
    }
    if (targetVersion && s.modVersion == null) s.modVersion = targetVersion;

    if (s.version == null) s.version = 1;
    if (s.level == null) s.level = 0;
    if (s.awakened == null) s.awakened = false;
    if (s.awakeningPending == null) s.awakeningPending = false;
    if (s.dreamPending == null) s.dreamPending = null;
    if (s.dreamHadCum == null) s.dreamHadCum = false;
    if (s.appIntroSeen == null) s.appIntroSeen = false;
    /* 0.80.2：3C app 内「站内公告」每档只看一次。 */
    if (s.appNoticeSeen == null) s.appNoticeSeen = false;
    /* 0.80.4：可接受使用政策里的隐藏电话号码奖励，每档只能领一次。 */
    if (s.aupReward == null) s.aupReward = false;
    /* 0.80.7：3C 黑卡（邮寄到 Mail Center）与首笔消费计时。 */
    if (s.ccCard == null) s.ccCard = false;
    if (s.ccStart === undefined) s.ccStart = null;
    if (s.board === undefined) s.board = null;
    if (!s.find || typeof s.find !== 'object') s.find = { clues: [], posts: [] };
    if (!Array.isArray(s.find.clues)) s.find.clues = [];
    if (!Array.isArray(s.find.posts)) s.find.posts = [];
    /* 0.82.3：老档的玩家帖没有 player 标记；NPC 自动帖有 npc:true，据此迁移。 */
    var pcName = '';
    try { pcName = (setup.pc && setup.pc().name) || ''; } catch (e) { pcName = ''; }
    s.find.posts.forEach(function (p) {
      if (!p) return;
      if (p.player == null && !p.npc) {
        if (!p.author || p.author === pcName || p.author === '你' ||
          p.author === '匿名姐妹' || p.author === '匿名兄弟') p.player = true;
      }
      /* 0.82.4：老帖/老评论补游戏时间，保证每条都有日期时间。 */
      if (p.createdAt == null) p.createdAt = (Number(p.createdDay) || 0) * 24;
      if (!Array.isArray(p.comments)) p.comments = [];
      p.comments.forEach(function (c, i) {
        if (c && c.at == null) c.at = (Number(p.createdAt) || 0) + (i + 1) * 0.5;
      });
    });
    /* 0.81.0：NPC 自动发帖的每 NPC 记录 / 全局节流 / 序号。 */
    if (!s.find.postLog || typeof s.find.postLog !== 'object') s.find.postLog = {};
    if (s.find.lastNpcPost === undefined) s.find.lastNpcPost = null;
    if (s.find.npcSeq == null) s.find.npcSeq = 0;
    if (s.find.cleanCycle == null) s.find.cleanCycle = 0;
    if (!s.boardSeen || typeof s.boardSeen !== 'object') s.boardSeen = {};
    if (s.boardPcAnonymous == null) s.boardPcAnonymous = false;
    if (s.anonAll == null) s.anonAll = !!s.boardPcAnonymous;
    if (!s.phone || typeof s.phone !== 'object') s.phone = { installedInPhoneMod: false, matched: [] };
    if (!Array.isArray(s.phone.matched)) s.phone.matched = [];
    if (s.bagStage == null || s.bagStage < 1 || s.bagStage > 3) s.bagStage = 1;
    if (!s.bags || typeof s.bags !== 'object') s.bags = { L: { donors: [] }, R: { donors: [] } };
    ['L', 'R'].forEach(function (side) {
      if (!s.bags[side] || typeof s.bags[side] !== 'object') s.bags[side] = { donors: [] };
      if (!Array.isArray(s.bags[side].donors)) s.bags[side].donors = [];
    });
    if (!s.ovaries || typeof s.ovaries !== 'object') s.ovaries = { L: { donors: [] }, R: { donors: [] } };
    ['L', 'R'].forEach(function (side) {
      if (!s.ovaries[side] || typeof s.ovaries[side] !== 'object') s.ovaries[side] = { donors: [] };
      if (!Array.isArray(s.ovaries[side].donors)) s.ovaries[side].donors = [];
    });
    if (s.ovaryCap == null) s.ovaryCap = 10;
    if (s.lastOvaryTick === undefined) s.lastOvaryTick = null;
    if (!s.storage || typeof s.storage !== 'object') s.storage = { pool: [], ml: 0, cap: 20 };
    if (s.essence == null) s.essence = 0;
    if (s.essenceCap == null) s.essenceCap = 10;
    if (s.essenceCap < s.essence) s.essenceCap = s.essence;
    if (!s.unlocks || typeof s.unlocks !== 'object') s.unlocks = { anal: false, swallow: false, body: false };
    if (s.unlocks.anal == null) s.unlocks.anal = false;
    if (s.unlocks.swallow == null) s.unlocks.swallow = false;
    if (s.unlocks.body == null) s.unlocks.body = false;
    if (!s.skills || typeof s.skills !== 'object') s.skills = {};
    ['firstBagTaste', 'bagExpand', 'abyssCapacity', 'certifier',
      'senseCapacity', 'senseFlavor', 'senseBody', 'senseSemen', 'senseSpecial',
      'taste'].forEach(function (id) {
      if (s.skills[id] == null) s.skills[id] = 0;
    });
    /* 旧「特殊感知」拆成体质 / 精液两段；旧档不重置。 */
    if (s.skills.senseSpecial) {
      if (!s.skills.senseBody) s.skills.senseBody = 1;
      if (!s.skills.senseSemen) s.skills.senseSemen = 1;
    }
    if (!s.npcSemen || typeof s.npcSemen !== 'object') s.npcSemen = {};
    /* 0.49.0：女性爱液档案。旧档只补空表，不重置、不预生成。 */
    if (!s.npcNectar || typeof s.npcNectar !== 'object') s.npcNectar = {};
    if (!s.deposits || typeof s.deposits !== 'object') s.deposits = {};
    if (!s.taste || typeof s.taste !== 'object') s.taste = { unlocked: true, ml: 0, cap: 10, pool: [] };
    if (!Array.isArray(s.taste.pool)) s.taste.pool = [];
    if (s.taste.unlocked == null) s.taste.unlocked = true;
    if (s.taste.ml == null) s.taste.ml = 0;
    if (!s.nourishBag || typeof s.nourishBag !== 'object') s.nourishBag = { unlocked: false, pool: [], ml: 0, cap: 10, slots: 3 };
    if (!Array.isArray(s.nourishBag.pool)) s.nourishBag.pool = [];
    if (!s.bagUpgrades || typeof s.bagUpgrades !== 'object') s.bagUpgrades = { taste: 0, nourish: 0, tag: 0 };
    /* 0.53.0：肉鼎（宫腔内新器官）解锁开关；旧档默认未解锁。 */
    if (!s.cauldron || typeof s.cauldron !== 'object') s.cauldron = { unlocked: false };
    s.cauldron.unlocked = !!s.cauldron.unlocked;
    /* 0.54.0：肉鼎三路进料 + 炼化任务 */
    s.cauldron.own = Math.max(0, Number(s.cauldron.own) || 0);
    if ((Number(s.essence) || 0) >= 1) s.essenceSeen = true;
    s.essenceSeen = !!s.essenceSeen;
    if (s.cauldron.job && typeof s.cauldron.job !== 'object') s.cauldron.job = null;
    if (s.cauldron.result && typeof s.cauldron.result !== 'object') s.cauldron.result = null;
    s.cauldron.semen = Math.max(0, Number(s.cauldron.semen) || 0);
    if (!Array.isArray(s.cauldron.female)) s.cauldron.female = [];
    s.cauldron.female = s.cauldron.female.filter(function (e) {
      return e && Number(e.ml) > 0;
    }).map(function (e) {
      return {
        donor: e.donor || '未知', ml: Number(e.ml) || 0,
        flavor: e.flavor || null, body: e.body || null, fx: e.fx || null,
        aux: !!e.aux
      };
    });
    if (s.cauldron.refine && typeof s.cauldron.refine !== 'object') s.cauldron.refine = null;
    /* 0.56.0：精液也记来源（谁、带哪些精液效果），炼化男方精液要用 */
    if (!Array.isArray(s.cauldron.semenPool)) s.cauldron.semenPool = [];
    s.cauldron.semenPool = s.cauldron.semenPool.filter(function (e) {
      return e && Number(e.ml) > 0;
    }).map(function (e) {
      return {
        donor: e.donor || '未知', ml: Number(e.ml) || 0,
        flavor: e.flavor || null,
        bodyTags: Array.isArray(e.bodyTags) ? e.bodyTags.slice() : [],
        semenTags: Array.isArray(e.semenTags) ? e.semenTags.slice() : [],
        aux: !!e.aux
      };
    });
    if (s.cauldron.refine && !s.cauldron.refine.mode) s.cauldron.refine.mode = 'nectar';

    /* 主角爱液槽（宫腔） */
    if (!s.pcNectar || typeof s.pcNectar !== 'object') s.pcNectar = { cap: 12, cur: 4, lastRecoverHour: 0, rateBonus: 0, capBonus: 0 };
    s.pcNectar.capBonus = Math.max(0, Number(s.pcNectar.capBonus) || 0);
    s.pcNectar.cap = Math.max(1, pcNectarCap() + s.pcNectar.capBonus);
    s.pcNectar.cur = Math.max(0, Math.min(s.pcNectar.cap, Number(s.pcNectar.cur) || 0));
    s.pcNectar.lastRecoverHour = Number(s.pcNectar.lastRecoverHour) || 0;
    s.pcNectar.rateBonus = Math.max(0, Number(s.pcNectar.rateBonus) || 0);
    if (s.pcNectar.acc == null) s.pcNectar.acc = 0;

    /* 体表爱液（mod 自建，原版没有） */
    if (!Array.isArray(s.nectarBody)) s.nectarBody = [];

    /* 已学会 / 已装载 */
    if (!s.learned || typeof s.learned !== 'object') s.learned = { flavor: [], body: [], fx: [], semen: [] };
    if (!Array.isArray(s.blueprints)) s.blueprints = [];
    if (!Array.isArray(s.pills)) s.pills = [];
    s.pills = s.pills.filter(function (p) { return p && p.id && p.name; });
    s.pillSeq = Math.max(Number(s.pillSeq) || 0, s.pills.length);
    if (s.pillPacked == null) s.pillPacked = null;
    if (s.pillPacked && !s.pills.some(function (p) { return p.id === s.pillPacked; })) s.pillPacked = null;
    if (!s.loadout || typeof s.loadout !== 'object') s.loadout = { flavor: null, body: [], fx: [] };
    if (!Array.isArray(s.loadout.body)) s.loadout.body = [];
    if (!Array.isArray(s.loadout.fx)) s.loadout.fx = [];
    ['taste', 'nourish', 'tag'].forEach(function (k) {
      var v = Number(s.bagUpgrades[k]) || 0;
      s.bagUpgrades[k] = Math.max(0, Math.min(2, Math.floor(v)));
    });
    if (!Array.isArray(s.partBuffs)) s.partBuffs = [];
    if (!Array.isArray(s.tasteBuffs)) s.tasteBuffs = [];
    if (s.lastTagTick === undefined) s.lastTagTick = null;
    if (s.faceL4Seen == null) s.faceL4Seen = false;
    if (s.nourishBagPending == null) s.nourishBagPending = false;
    /* 0.19.0：解锁开关改成「被精液效果 NPC 颜射」后长期挂起；旧档的 pending 直接迁成 armed。 */
    if (s.nourishArmed == null) {
      s.nourishArmed = !!(s.nourishBagPending && s.nourishBag && !s.nourishBag.unlocked);
    }
    /* 0.19.1：已经长成就不需要再挂起，避免任何路径残留一个永远等不到梦的开关。 */
    if (s.nourishBag && s.nourishBag.unlocked) s.nourishArmed = false;
    if (s.tastedFlavors == null || typeof s.tastedFlavors !== 'object') s.tastedFlavors = {};
    if (!s.specialSeen || typeof s.specialSeen !== 'object') s.specialSeen = {};
    if (!s.npcStats || typeof s.npcStats !== 'object') s.npcStats = {};
    if (!s.codex || typeof s.codex !== 'object') s.codex = {};
    if (!s.nourish || typeof s.nourish !== 'object') s.nourish = {};
    if (!s.techniques || typeof s.techniques !== 'object') s.techniques = {};
    ['rhythm', 'pressure', 'aftercare', 'aftertaste', 'scent'].forEach(function (id) {
      var tv = Number(s.techniques[id]);
      if (!isFinite(tv)) tv = 0;
      s.techniques[id] = Math.max(0, Math.min(3, Math.floor(tv)));
    });
    if (!s.aftertaste || typeof s.aftertaste !== 'object') s.aftertaste = {};
    if (!s.scentKnown || typeof s.scentKnown !== 'object') s.scentKnown = {};
    if (s.aftercareRest == null) s.aftercareRest = 0;
    if (s.aftercareShot == null) s.aftercareShot = 0;
    if (s.totalMl == null) s.totalMl = 0;
    if (s.conversionRate == null) s.conversionRate = 1;
    if (!Array.isArray(s.log)) s.log = [];
    if (s.armed == null) s.armed = false;
    if (s.wetDreams == null) s.wetDreams = 0;
    if (s.firstMeal == null) s.firstMeal = false;
    if (s.pendingUpgrade === undefined) s.pendingUpgrade = null;
    if (s.pendingPerception === undefined) s.pendingPerception = null;
    if (s.perceptionDreamSkill === undefined) s.perceptionDreamSkill = null;
    if (s.upgradeStory === undefined) s.upgradeStory = null;
    if (s.upgradeDream === undefined) s.upgradeDream = null;
    if (s.upgradeKind === undefined) s.upgradeKind = null;

    /* 0.83.1：魅魔字段的归一由 succ 注册；Core 只管根状态。 */
    coreRun(CORE.normalize, [s]);
    return s;
  }

//__U9 log__
  function log(msg) {
    try {
      var s = ensureState();
      var v = V();
      var t = (v.gameday || 0) + 'D ' + (v.hour || 0) + ':' + String(v.minute || 0).padStart(2, '0');
      s.log.push({ t: t, msg: String(msg) });
      if (s.log.length > 80) s.log.shift();
      console.log('[CCC] ' + msg);
    } catch (e) {
      console.error('[CCC] log failed', e);
    }
  }

//__U10 BASE_FLAVORS__
  var BASE_FLAVORS = [
    { id: 'milky', name: '乳腥', effects: { satisfaction: 30, relaxation: 20 }, color: '#efe3d2', desc: '温热的乳香打底，尾调泛着一股生蛋白似的腥。', whispers: [
      '你故意放慢那下吞咽，腥味压着喉咙滑下去，到胸口才散。',
      '舌尖抵着上颚刮了一圈，把剩下那点奶腥卷下来咽掉。',
      '腥味在舌根化开，你张着嘴，等他再把新的灌进来。'
    ] },
    { id: 'musk', name: '麝膻', effects: { arousal: 40, humiliation: 20 }, color: '#b08968', desc: '晒热的皮脂味，带一点膻，不算干净。', whispers: [
      '你把鼻子埋进去深吸了一口，膻味顺着鼻腔一直往里钻。',
      '膻味糊在舌头上，你端起水杯想了想，又放下了。',
      '颈侧也沾了这股味，你扯了扯衣领，没敢抬头看人。'
    ] },
    { id: 'chestnut', name: '栗香', effects: { satisfaction: 40 }, color: '#c8a165', desc: '有一点炒栗子的甜香，越到后味越明显。', whispers: [
      '开头是淡的，等它滑到喉咙口，栗子似的甜才慢慢浮上来。',
      '你咂了下嘴，这味道熟得吓人，像从前尝过，只是不肯认。',
      '甜味卡在鼻腔后头，你咽了两次才把它压住。'
    ] },
    { id: 'iron', name: '铁锈', effects: { pain: 15, arousal: 25 }, color: '#8c5a4a', desc: '像舔过一枚硬币，腥里带涩。', whispers: [
      '锈味在舌面上铺开，你皱了下眉，到底没舍得吐。',
      '心跳快了一拍，你把手按在腿上，指节都攥白了。',
      '你把嘴角舔干净，尝到的还是那点铁味。'
    ] },
    { id: 'brine', name: '潮咸', effects: { hygiene: -30, arousal: 20 }, color: '#8fb0bf', desc: '咸得发潮，像没干透的皮肤。', whispers: [
      '咸味在舌尖铺开，你才发觉自己一直在舔嘴角。',
      '潮气顺着喉咙下去，你想起夏天，粘在脊背上的衬衫，还有汗湿的腰。',
      '你咽了口口水，嘴里还是咸的，像一直被人含着。'
    ] },
    { id: 'ferment', name: '酸酵', effects: { composure: -25, arousal: 30 }, color: '#c9cf8a', desc: '微酸，带一点发酵的闷，舌根发紧。', whispers: [
      '酸得不明显，舌根却自己收紧了，紧得有点丢人。',
      '闷酸在嘴里回转，你疑心它在里面待了太久。',
      '酸退了有回甘，你却还想再来一口。'
    ] },
    { id: 'cloy', name: '甜腻', effects: { release: 40, composure: -15 }, color: '#e2a8b4', desc: '甜，但甜得发腻，喉咙会想喝水。', whispers: [
      '太甜了。你想去倒水，又舍不得咽，让那口甜在舌根慢慢化。',
      '甜味糊在上颚，开口说话都像隔了一层，气也发黏。',
      '甜得发齁，你还是伸出舌头，把唇上那点抹进嘴里。'
    ] },
    { id: 'astringent', name: '涩舌', effects: { composure: 20, humiliation: 15 }, color: '#9b8fb0', desc: '舌面发紧、发干，像被什么收住了。', whispers: [
      '舌头上像蒙了层膜，怎么舔都舔不掉，越舔越干。',
      '那股收紧的劲儿从舌根往下走，到小腹才停。',
      '你张嘴想说话，喉咙干得只剩一点气声。'
    ] },
    { id: 'wax', name: '蜜蜡', effects: { food: 15 }, color: '#d9b36c', desc: '甜里带着蜡质，像被体温化开的一层薄蜜。', whispers: [
      '甜味不急着散，像一层薄蜡贴着舌面，含着不动也暖。',
      '你舔了舔嘴角，那点蜜似的甜还在，胃里倒先安静了。',
      '咽下去之后，小腹沉了一点，像有什么轻轻压着。'
    ] },
    { id: 'bitter', name: '药苦', effects: { composure: 10 }, color: '#7f8f6a', desc: '苦得很干净，像咬碎了一片没糖衣的药。', whispers: [
      '苦味先冲上鼻腔，你皱起眉，呼吸却慢慢稳了下来。',
      '那点苦停在舌根，不讨喜，却让你冷得清醒。',
      '咽下去之后，喉咙里留着药味，手指倒不再抖了。'
    ] },
    { id: 'smoke', name: '烟熏', effects: { composure: -10 }, color: '#8c7b74', desc: '像刚从烟里出来，皮脂和灰烬混在一起。', whispers: [
      '烟味贴着上颚，你像被按进昏暗的角落，慢慢地失了准头。',
      '熏味钻进鼻腔，你的自控先松了一线。',
      '你咳了一下，喉咙里全是他的味道。'
    ] },
    { id: 'earth', name: '土腥', effects: { hygiene: -10 }, color: '#8a7254', desc: '潮湿的土腥，像雨后的皮肤和泥。', whispers: [
      '土腥味压在舌根，你下意识想漱口，最后又把它咽了回去。',
      '那味道不干净，像刚从雨地里爬起来，身上还沾着湿。',
      '你舔了舔唇角，尝到的是一点土，一点汗，还有一点他。'
    ] },
    { id: 'sweethoney', name: '汗甜', effects: { arousal: 10 }, color: '#d6a77f', desc: '汗里透出一点甜，像太阳晒过的皮肤。', whispers: [
      '汗味先到，甜是后补的，像他刚跑完步就把你按住。',
      '闻到那点甜，你的脚趾在鞋里蜷了一下。',
      '他低头的时候，颈侧的汗味比精液更早钻进你鼻子。'
    ] },
    { id: 'wine', name: '酒酵', effects: { arousal: 10 }, color: '#a87886', desc: '发酵的酒气，甜里带一点冲。', whispers: [
      '酒气从喉咙里返上来，脸先热了。',
      '酵味在舌根慢慢发开，像喝了一口不该喝的。',
      '咽下去之后，头有点轻，手却更想抓住他。'
    ] }
  ];

//__U11 FLAVORS__
  var FLAVORS = BASE_FLAVORS;

//__U12 SPECIAL_TAGS__
  var SPECIAL_TAGS = [
    { id: 'direct', name: '深宫直送', type: 'body', ring: '#f5d76e', cls: 'body-direct', desc: '射精时直接进入储精袋；被顶得深，疼痛 +30、性奋 +20。', impressions: ['他射得总比看起来更深。他手还没伸过来，袋腔就先一步收紧了，像在等着接。'] },
    { id: 'gift', name: '绝顶贡礼', type: 'body', ring: '#ff7fbf', cls: 'body-gift', desc: '与该 NPC 一起高潮时，额外 5 精华，满足 +200。', impressions: ['你在他身上高潮时，像被拿走了一点什么，又被塞了更多回来。'] },
    { id: 'afterglow', name: '余韵烙印', type: 'body', ring: '#c9a7ff', cls: 'body-afterglow', dash: true, desc: '事后满足 +100、放松 +80，并获得 2 小时余韵（转化 +1）。', impressions: ['做完很久，你还是会去舔一下嘴角，像那里留着他的味道。'] },
    { id: 'drain', name: '浓精', type: 'semen', ring: '#ff5c7a', cls: 'semen-drain', desc: '转化该来源时，精华 +50%。', impressions: ['他的东西比别人的稠。你明知道该省着用，可一想起那口感，喉咙先动了一下。'] },
    { id: 'overflow', name: '溢满反哺', type: 'semen', ring: '#6fe3ff', cls: 'semen-overflow', desc: '存在储精袋内时，每小时饱食 +2。', impressions: ['明明已经撑到极限，你居然还在想，再多一点，再深一点。'] },
    { id: 'soak', name: '淫浸', type: 'semen', ring: '#ff8fd8', cls: 'semen-soak', desc: '存在储精袋内时，每小时情欲 +2。', impressions: ['袋腔里的热意一直不退，你换了好几个坐姿，还是坐不住。'] },
    { id: 'palate', name: '直灌赏味袋', type: 'body', ring: '#ffb86b', cls: 'body-palate', desc: '射得够深时直接灌进赏味袋，绕过体表与储精袋。尝起来比别人的更清楚。', impressions: ['明明隔着一段身体，你却已经知道那是什么味道，闭上嘴也散不掉。'] },
    { id: 'warmbody', name: '体热', type: 'body', ring: '#ff9c7a', cls: 'body-warm', desc: '遭遇开场时，PC 情欲 +10。', impressions: ['他还没碰你，光是他走近，你的手心先热了起来。'] },
    { id: 'tightbody', name: '肌紧', type: 'body', ring: '#e88b9a', cls: 'body-tight', desc: 'PC 被插入时，精力 −10。', impressions: ['他进来的时候，你浑身绷紧，连呼吸都短了一截。'] },
    { id: 'painsense', name: '痛觉敏', type: 'body', ring: '#d16b7f', cls: 'body-pain', desc: '男方对 PC 造成伤害时，自控 −10。', impressions: ['那一下不重，你的自控却先散了。'] },
    { id: 'stainbody', name: '易沾', type: 'body', ring: '#e0b06a', cls: 'body-stain', desc: 'PC 被外射时，清洁 −10。', impressions: ['他射在外面，你却觉得已经沾了一身。'] },
    { id: 'warmflow', name: '暖流', type: 'semen', ring: '#ff9f7a', cls: 'semen-warm', desc: '存在卵巢内时，每小时情欲 +2。', impressions: ['卵巢里的暖流不散，一点点往上烘。'] },
    { id: 'moistbag', name: '润袋', type: 'semen', ring: '#9fd6c0', cls: 'semen-moist', desc: '用于滋补袋时，PC 饱食 +10。', impressions: ['那点精液被袋腔吃进去，胃里跟着热了一下。'] },
    { id: 'nurture', name: '润养', type: 'semen', ring: '#9fd6c0', cls: 'semen-nurture', desc: '存放在滋补袋内时，每小时精力 +1、饱食 +1。', impressions: ['放进去之后，小腹一直热烘烘的，像有只手按在那里，慢慢地喂。'] }
  ];

//__U13 NECTAR_FLAVORS__
  var NECTAR_FLAVORS = [
    { id: 'nmilk', name: '乳香', type: 'flavor', ring: '#f2e6d0', cls: 'nectar-caramel' },
    { id: 'nfish', name: '腥液', type: 'flavor', ring: '#f78fb0', cls: 'nectar-peach' },
    { id: 'nspit', name: '清唾', type: 'flavor', ring: '#bfe6f0', cls: 'nectar-salt' },
    { id: 'nsweat', name: '咸汗', type: 'flavor', ring: '#d8c07a', cls: 'nectar-bamboo' }
  ];

//__U14 NECTAR_BODY__
  var NECTAR_BODY = [
    { id: 'nspring', name: '春潮', type: 'body', ring: '#ff9f7a', cls: 'nectar-spring' },
    { id: 'nsoft', name: '湿软', type: 'body', ring: '#9fd6c0', cls: 'nectar-soft' },
    { id: 'nscent', name: '体香', type: 'body', ring: '#c9a7ff', cls: 'nectar-scent' }
  ];

//__U15 NECTAR_FX__
  var NECTAR_FX = [
    { id: 'nthick', name: '浓蜜', type: 'nectar', ring: '#ffb86b', cls: 'nectar-thick' },
    { id: 'nsweet', name: '回甘', type: 'nectar', ring: '#f7a8b8', cls: 'nectar-sweet' },
    { id: 'nwarm', name: '暖宫', type: 'nectar', ring: '#ff7fbf', cls: 'nectar-warm' }
  ];

//__U16 hash01__
  function hash01(str) {
    var h = 2166136261;
    str = String(str || '');
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 1000000) / 1000000;
  }

//__U17 clamp01__
  function clamp01(x) {
    return Math.max(0, Math.min(1, Number(x) || 0));
  }

//__U18 currentSemenEntry__
  function currentSemenEntry(list, item) {
    if (!item) return null;
    var found = list.filter(function (x) { return x.id === item.id || x.name === item.name; })[0];
    return found || item;
  }

//__U19 refreshSemenProfile__
  function refreshSemenProfile(p) {
    if (!p) return p;
    p.flavor = currentSemenEntry(FLAVORS, p.flavor);
    p.buff = null;
    if (!Array.isArray(p.specials)) p.specials = p.special ? [p.special] : [];
    p.specials = p.specials.map(function (x) { return currentSemenEntry(SPECIAL_TAGS, x); }).filter(Boolean);
    p.special = p.specials[0] || null;
    if (!p.capSource) recalcSemenProfile(p);
    return p;
  }

//__U20 getSpecials__
  function getSpecials(p) {
    if (!p) return [];
    if (Array.isArray(p.specials) && p.specials.length) return p.specials;
    return p.special ? [p.special] : [];
  }

//__U21 gameHours__
  function gameHours() {
    var v = V();
    return (Number(v.gameday) || 0) * 24 + (Number(v.hour) || 0) + (Number(v.minute) || 0) / 60;
  }

//__U22 personBody__
  function personBody(name) {
    var raw = V() && V().people && V().people[name];
    if (raw && raw.height != null && raw.muscle != null && raw.plumpness != null) return raw;
    try {
      if (window.Person) {
        var tmp = new window.Person({ person: name });
        if (tmp && tmp.height != null && tmp.muscle != null && tmp.plumpness != null) return tmp;
      }
    } catch (e) {}
    return raw || {};
  }

//__U23 semenCapOf__
  function semenCapOf(p) {
    var build = buildOf(p);
    var cap = Math.round(5 + 15 * Math.pow(build, 1.2));
    return Math.max(5, Math.min(20, cap));
  }

//__U25 recalcSemenProfile__
  function recalcSemenProfile(p) {
    if (!p || p.capSource) return p;
    var body = personBody(p.name);
    var cap = semenCapOf(body);
    var cur = Number(p.cur);
    if (!isFinite(cur)) cur = cap;
    p.cap = cap;
    p.cur = Math.max(0, Math.min(cap, cur));
    p.base = {
      height: body.height, muscle: body.muscle, plumpness: body.plumpness,
      penis: body['penis size']
    };
    p.capSource = 'body2';
    return p;
  }

//__U26a bareMaleProfile__
  /* 没有魅魔包时的裸档案：只算身体数据，不生成、不写盘任何风味 / 体质 / 精液标签。 */
  function bareMaleProfile(name) {
    var p = personBody(name);
    if (!p) return null;
    var gender = '';
    try { gender = setup.people.get_gender(name); } catch (e) { gender = p.gender || ''; }
    if (!(gender === 'male' || gender === 'man' || gender === 'transgender male' || Number(p['penis size']) > 0)) return null;
    var cap = semenCapOf(p);
    return {
      name: name, cap: cap, cur: cap,
      base: { height: p.height, muscle: p.muscle, plumpness: p.plumpness, penis: p['penis size'] },
      flavor: null, special: null, specials: [], genCount: 0, blank: true, bare: true,
      lastDay: V().gameday || 0, lastShot: 0, shots: 0, capSource: 'bare'
    };
  }

//__U26b bareFemaleProfile__
  function bareFemaleProfile(name) {
    if (!isStrictFemale(name)) return null;
    var body = personBody(name);
    if (!body) return null;
    var cap = nectarCapOf(body);
    return {
      name: name, kind: 'female',
      flavor: null, special: null, specials: [], genCount: 0, blank: true, bare: true,
      cap: cap, cur: cap, capSource: 'bare',
      stat: { tasted: 0, harvests: 0, ml: 0, best: 0 }, flows: 0, lastFlow: 0,
      lastDay: V().gameday || 0
    };
  }

//__U26 npcProfile__
  function npcProfile(name) {
    var s = ensureState();
    if (!name || name === 'PC') return null;
    /* 魅魔不在：只给裸档案（身高 / 体质 / 精液量），不生成也不写盘标签。 */
    if (!CORE.mounted.succ) return bareMaleProfile(name);
    if (s.npcSemen[name]) {
      var known = refreshSemenProfile(s.npcSemen[name]);
      if ((s.techniques.scent || 0) >= 1 && s.skills.senseBody) s.scentKnown[name] = 1;
      return known;
    }
    var p = personBody(name);
    if (!p) return null;
    var gender = '';
    try { gender = setup.people.get_gender(name); } catch (e) { gender = p.gender || ''; }
    if (!(gender === 'male' || gender === 'man' || gender === 'transgender male' || Number(p['penis size']) > 0)) return null;

    var cap = semenCapOf(p);
    /* ===== 生成规则（0.17.0）：数量优先，类型/组合均匀，tag 均匀 =====
     * 0 个 25% / 1 个 45% / 2 个 25% / 3 个 5%。
     * 单：风味 / 体质 / 精液各 1/3。
     * 双：精+体 / 精+风 / 风+体 各 1/3。
     * 三：各 1 个。
     * 类型内部从全部 tag 均匀抽；不生成复合风味。
     */
    var bodyTags = SPECIAL_TAGS.filter(function (x) { return x.type !== 'semen'; });
    var semenTags = SPECIAL_TAGS.filter(function (x) { return x.type === 'semen'; });
    function pickFrom(list, salt) {
      return list[Math.floor(hash01(name + '|' + salt) * list.length)];
    }
    function pickFlavor() {
      return pickFrom(BASE_FLAVORS, 'f');
    }

    var countRoll = hash01((V().seed || '') + '|' + name + '|n');
    var effectCount = countRoll < 0.25 ? 0 : countRoll < 0.70 ? 1 : countRoll < 0.95 ? 2 : 3;

    var flavor = null;
    var specials = [];
    var bodyTag = null;
    var semenTag = null;

    if (effectCount === 1) {
      var r1 = hash01((V().seed || '') + '|' + name + '|t1');
      if (r1 < 1 / 3) flavor = pickFlavor();
      else if (r1 < 2 / 3) bodyTag = pickFrom(bodyTags, 'sb');
      else semenTag = pickFrom(semenTags, 'ss');
    } else if (effectCount === 2) {
      var r2 = hash01((V().seed || '') + '|' + name + '|t2');
      if (r2 < 1 / 3) { bodyTag = pickFrom(bodyTags, 'sb'); semenTag = pickFrom(semenTags, 'ss'); }
      else if (r2 < 2 / 3) { flavor = pickFlavor(); semenTag = pickFrom(semenTags, 'ss'); }
      else { flavor = pickFlavor(); bodyTag = pickFrom(bodyTags, 'sb'); }
    } else if (effectCount === 3) {
      flavor = pickFlavor();
      bodyTag = pickFrom(bodyTags, 'sb');
      semenTag = pickFrom(semenTags, 'ss');
    }
    if (bodyTag) specials.push(bodyTag);
    if (semenTag) specials.push(semenTag);

    s.npcSemen[name] = {
      name: name,
      cap: cap,
      cur: cap,
      base: { height: p.height, muscle: p.muscle, plumpness: p.plumpness, penis: p['penis size'] },
      flavor: flavor,
      special: specials[0] || null,
      specials: specials,
      genCount: effectCount,
      // blank = 一点效果都没有，留给以后的「完美男友」认领
      blank: effectCount === 0,
      lastDay: V().gameday || 0,
      lastShot: 0,
      shots: 0,
      capSource: 'body2'
    };
    if ((s.techniques.scent || 0) >= 1 && s.skills.senseBody) s.scentKnown[name] = 1;
    return s.npcSemen[name];
  }

//__U27 isStrictFemale__
  function isStrictFemale(name) {
    if (!name || name === 'PC') return false;
    return strictGender(name) === 'female';
  }

//__U28 nectarCapOf__
  function nectarCapOf(body) {
    return semenCapOf(body);
  }

//__U28a pcNectarCap__
  /* 主角宫腔上限：和女性 NPC 同一条式子，按身高 / 肌肉 / 丰腴算。
   * 以后做上限成长时加 s.pcNectar.capBonus，不要改这里。 */
  function pcNectarCap() {
    var pc = null;
    try { pc = setup.pc(); } catch (e) { pc = null; }
    if (!pc || pc.height == null || pc.muscle == null || pc.plumpness == null) return 12;
    return nectarCapOf(pc);
  }

//__U30 refreshNectarProfile__
  function refreshNectarProfile(p) {
    if (!p) return p;
    if (p.cap == null) {
      var body = personBody(p.name);
      p.cap = nectarCapOf(body);
      var cur = Number(p.cur);
      if (!isFinite(cur)) cur = p.cap;
      p.cur = Math.max(0, Math.min(p.cap, cur));
      p.capSource = 'nectar-body';
    }
    if (p.lastDay == null) p.lastDay = V().gameday || 0;
    if (!p.stat || typeof p.stat !== 'object') p.stat = { tasted: 0, harvests: 0, ml: 0, best: 0 };
    if (p.stat.ml == null) p.stat.ml = 0;
    if (p.flows == null) p.flows = 0;
    if (p.lastFlow == null) p.lastFlow = 0;
    return p;
  }

//__U31 npcFemaleProfile__
  function npcFemaleProfile(name) {
    var s = ensureState();
    if (!name || name === 'PC') return null;
    /* 魅魔不在：只给裸档案，不生成也不写盘爱液标签。 */
    if (!CORE.mounted.succ) return bareFemaleProfile(name);
    if (s.npcNectar[name]) return refreshNectarProfile(s.npcNectar[name]);
    if (!isStrictFemale(name)) return null;

    function pick(list, salt) {
      return list[Math.floor(hash01(name + '|' + salt) * list.length)];
    }
    var seed = (V().seed || '') + '|' + name;
    var countRoll = hash01(seed + '|nf');
    var count = countRoll < 0.25 ? 0 : countRoll < 0.70 ? 1 : countRoll < 0.95 ? 2 : 3;

    var flavor = null, bodyTag = null, fxTag = null;
    if (count === 1) {
      var r1 = hash01(seed + '|nft1');
      if (r1 < 1 / 3) flavor = pick(NECTAR_FLAVORS, 'nff');
      else if (r1 < 2 / 3) bodyTag = pick(NECTAR_BODY, 'nfb');
      else fxTag = pick(NECTAR_FX, 'nfx');
    } else if (count === 2) {
      var r2 = hash01(seed + '|nft2');
      if (r2 < 1 / 3) { bodyTag = pick(NECTAR_BODY, 'nfb'); fxTag = pick(NECTAR_FX, 'nfx'); }
      else if (r2 < 2 / 3) { flavor = pick(NECTAR_FLAVORS, 'nff'); fxTag = pick(NECTAR_FX, 'nfx'); }
      else { flavor = pick(NECTAR_FLAVORS, 'nff'); bodyTag = pick(NECTAR_BODY, 'nfb'); }
    } else if (count === 3) {
      flavor = pick(NECTAR_FLAVORS, 'nff');
      bodyTag = pick(NECTAR_BODY, 'nfb');
      fxTag = pick(NECTAR_FX, 'nfx');
    }

    var specials = [];
    if (bodyTag) specials.push({ name: bodyTag.name, type: 'body' });
    if (fxTag) specials.push({ name: fxTag.name, type: 'nectar' });

    var body = personBody(name);
    var cap = nectarCapOf(body);

    s.npcNectar[name] = {
      name: name,
      kind: 'female',
      flavor: flavor ? { name: flavor.name, ring: flavor.ring } : null,
      special: specials[0] || null,
      specials: specials,
      genCount: count,
      blank: count === 0,
      /* 0.50.0：爱液槽。公式同精液，但没有采集入口 —— 槽只用于显示与按天恢复。 */
      cap: cap,
      cur: cap,
      capSource: 'nectar-body',
      stat: { tasted: 0, harvests: 0, ml: 0, best: 0 },
      flows: 0,
      lastFlow: 0,
      lastDay: V().gameday || 0
    };
    return refreshNectarProfile(s.npcNectar[name]);
  }

//__U32 makeHeader__
  function makeHeader(text) {
    var d = document.createElement('div');
    d.className = 'ccc-h';
    d.textContent = text;
    return d;
  }

//__U33 makeNote__
  function makeNote(text) {
    var d = document.createElement('div');
    d.className = 'ccc-note';
    d.textContent = text;
    return d;
  }

//__U34 makeSpan__
  function makeSpan(text, cls) {
    var d = document.createElement('span');
    if (cls) d.className = cls;
    d.textContent = text;
    return d;
  }

//__U35 makeButton__
  function makeButton(text, onclick, key) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ccc-btn';
    b.textContent = text;
    /* 0.25.1：稳定 key，供重绘后把按钮钉回原位 */
    try { b.setAttribute('data-ccc-key', key || ('btn:' + text)); } catch (e) { }
    /* 先记锚点再跑回调：回调里可能整块重绘。键盘/程序化点击也覆盖到。 */
    b.addEventListener('click', function (ev) { noteScrollAnchor(b); onclick(ev); });
    // 0.6.1：不抢焦点。点了之后元素被重建，焦点落回 body 会让浏览器把
    // 滚动容器拉回顶部——这是「点下面的按钮就跳回最上层」的真正原因。
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    return b;
  }

//__U36 _lastClickEl__
  var _lastClickEl = null, _lastClickTop = 0;

//__U37 _lastKey__
  var _lastKey = null, _lastKeyTop = 0;

//__U38 keyOf__
  function keyOf(el) {
    try {
      return (el && el.getAttribute && (el.getAttribute('data-ccc-id') || el.getAttribute('data-ccc-key'))) || '';
    } catch (e) { return ''; }
  }

//__U39 noteScrollAnchor__
  function noteScrollAnchor(el) {
    try {
      _lastClickEl = el || null;
      _lastClickTop = el && el.getBoundingClientRect ? el.getBoundingClientRect().top : 0;
      var k = keyOf(el);
      if (k) {
        _lastKey = k;
        _lastKeyTop = _lastClickTop;
      }
    } catch (e) {
      _lastClickEl = null;
      _lastKey = null;
    }
  }

//__U40 onPassageEnd__
  function onPassageEnd() {
    try {
      var s = ensureState();
      if (!s.armed && V().pc && !(typeof tags === 'function' && tags().includes('chargen'))) {
        s.armed = true;
        log('已进入正式游戏，觉醒检测已启用。');
      }
      setTimeout(function () { coreRun(CORE.passage); worldTick(); }, 0);
    } catch (e) {
      console.error('[CCC] onPassageEnd failed', e);
    }
  }

//__U41 buildOf__
  function buildOf(p) {
    p = p || {};
    var h = clamp01((p.height == null ? 500 : p.height) / 1000);
    var m = clamp01((p.muscle == null ? 500 : p.muscle) / 1000);
    var pl = clamp01((p.plumpness == null ? 500 : p.plumpness) / 1000);
    return 0.45 * h + 0.35 * m + 0.20 * pl;
  }

//__U42 injectPhoneIcon__
  function injectPhoneIcon() {
    try {
      if (!CORE.phoneApps.length) return true;
      var box = document.getElementById('ccc-phone-entry');
      if (!box) {
        var host = document.querySelector('#ui-dialog-body .phone-icons') || document.querySelector('.phone-icons');
        if (!host) return false;
        box = document.createElement('div');
        box.id = 'ccc-phone-entry';
        box.className = 'phone-icon-container';
        host.appendChild(box);
      }
      var have = {};
      Array.prototype.forEach.call(box.children || [], function (c) {
        var k = c && c.getAttribute ? c.getAttribute('data-app') : null;
        if (k) have[k] = true;
      });
      CORE.phoneApps.forEach(function (app) {
        if (have[app.id]) return;
        var link = document.createElement('a');
        link.className = 'phone-icon';
        link.href = '#';
        link.title = app.label;
        link.setAttribute('data-app', app.id);
        var inner = document.createElement('div');
        var img = document.createElement('img');
        img.className = 'phone-icon-img';
        img.src = app.icon || '';
        img.alt = app.label;
        inner.appendChild(img);
        var name = document.createElement('div');
        name.className = 'phone-icon-name';
        name.textContent = app.label;
        inner.appendChild(name);
        link.appendChild(inner);
        link.addEventListener('click', function (ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          app.open();
        });
        box.appendChild(link);
      });
      return true;
    } catch (e) {
      console.error('[CCC] injectPhoneIcon', e);
      return false;
    }
  }

//__U43 installPhoneEntry__
  function installPhoneEntry() {
    try {
      if (!window.setup || !setup.phone || typeof setup.phone.open !== 'function') return false;
      if (setup.phone._cccOpenPatched) return true;
      var orig = setup.phone.open;
      setup.phone.open = function (passage, wide) {
        var ret = orig.apply(this, arguments);
        try {
          if (passage === 'PhoneMain' || passage == null) {
            setTimeout(injectPhoneIcon, 0);
            setTimeout(injectPhoneIcon, 50);
            setTimeout(injectPhoneIcon, 150);
          }
        } catch (e) { }
        return ret;
      };
      setup.phone._cccOpenPatched = true;
      return true;
    } catch (e) {
      return false;
    }
  }

//__U44 gameHours__
  function gameHours() {
    return (Number(V().gameday) || 0) * 24 + (Number(V().hour) || 0) + (Number(V().minute) || 0) / 60;
  }

//__U45 worldTick__
  function worldTick() {
    var s = ensureState();
    var now = (Number(V().gameday) || 0) * 24 + (Number(V().hour) || 0) + (Number(V().minute) || 0) / 60;
    if (s.worldTick == null || !isFinite(s.worldTick)) { s.worldTick = now; return; }
    if (now < s.worldTick - 0.01) { s.worldTick = now; return; }
    var steps = 0;
    while (now - s.worldTick >= 4 && steps < 18) {
      s.worldTick += 4;
      steps++;
      /* 0.83.0：Core 只管 4 小时节奏；每一步做什么由注册方决定（目前是 3C）。 */
      coreRun(CORE.tick, [s]);
    }
  }

//__U46 BOARD_CAP__
  var BOARD_CAP = 30;

//__U47 strictGender__
  function strictGender(name) {
    try { return String(setup.people.get_gender(name) || ''); } catch (e) { return ''; }
  }

//__U48 sisterIsFemale__
  function sisterIsFemale(name) {
    return strictGender(name) === 'female';
  }

//__U49 brotherIsMale__
  function brotherIsMale(name) {
    return strictGender(name) === 'male';
  }

//__U50 pcName__
  function pcName() {
    try { return setup.pc().name || V().pcname || '你'; } catch (e) { return '你'; }
  }

//__U51 installCoreUi__
  function installCoreUi() {
    if (window.__cccCoreUi) return true;
    window.__cccCoreUi = true;
    jQuery(document).on(':passageend.ccc', onPassageEnd);
    document.addEventListener('keydown', function (ev) {
      if (!ev || !ev.ctrlKey || !ev.shiftKey) return;
      var k = String(ev.key || '').toLowerCase();
      if (k === 'd') {
        ev.preventDefault();
        if (S.succ && S.succ.debugPanel) S.succ.debugPanel();
      } else if (k === 'm') {
        ev.preventDefault();
        if (S.succ && S.succ.panel) S.succ.panel.open('storage');
      } else if (k === 'h') {
        ev.preventDefault();
        if (S.app && S.app.open) S.app.open('home');
      }
    });
    return true;
  }

//__U52 coreInstallReady__
  function coreInstallReady() {
    return !!(window.Person && window.setup && window.setup.Needs && window.jQuery);
  }

//__U53 install__
  function install() {
    if (window.__cccInstalled) return true;
    if (!coreInstallReady()) return false;
    /* 拆包后 Core 先加载：至少等一个功能包挂载再装，否则会只装 Core 的钩子。 */
    if (!CORE.mounted.succ && !CORE.mounted.app) return false;

    var allDone = true;
    for (var i = 0; i < CORE.install.length; i++) {
      var h = CORE.install[i];
      if (h.done) continue;
      var ok = false;
      try { ok = h.fn() !== false; } catch (e) { console.error('[CCC] install ' + h.id, e); ok = false; }
      if (ok) h.done = true; else allDone = false;
    }
    if (!allDone) return false;

    window.__cccInstalled = true;
    for (var j = 0; j < CORE.ready.length; j++) {
      try { CORE.ready[j].fn(); }
      catch (e) { console.error('[CCC] ready ' + CORE.ready[j].id, e); }
    }
    log('CCC v' + S.version + ' 已注入。');
    return true;
  }

//__U54 escHtml__
  function escHtml(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

//__U55 timer__
  var timer = setInterval(function () {
    if (install()) clearInterval(timer);
  }, 300);

  Object.assign(S.core = S.core || {}, {
    version: S.version,
    schema: SCHEMA,
    state: ensureState,
    fresh: freshState,
    esc: escHtml,
    time: { now: gameHours, round1: round1 },
    hooks: {
      passage: function (id, fn) { return coreAdd(CORE.passage, id, fn); },
      tick4h: function (id, fn) { return coreAdd(CORE.tick, id, fn); },
      install: function (id, fn) { return coreAdd(CORE.install, id, fn); },
      ready: function (id, fn) { return coreAdd(CORE.ready, id, fn); },
      list: function () {
        var idOf = function (h) { return h.id; };
        return {
          passage: CORE.passage.map(idOf),
          tick4h: CORE.tick.map(idOf),
          install: CORE.install.map(idOf),
          ready: CORE.ready.map(idOf)
        };
      }
    },
    phone: {
      register: function (app) {
        if (!app || !app.id || typeof app.open !== 'function') return false;
        for (var i = 0; i < CORE.phoneApps.length; i++) if (CORE.phoneApps[i].id === app.id) return false;
        CORE.phoneApps.push(app);
        return true;
      },
      apps: function () { return CORE.phoneApps.slice(); },
      refresh: injectPhoneIcon
    },
    npcCard: {
      addSection: function (id, fn) { return coreAdd(CORE.npcSections, id, fn); },
      sections: function () { return CORE.npcSections.map(function (h) { return h.id; }); },
      refresh: function () { if (S.app && S.app.refreshAwards) S.app.refreshAwards(); }
    },
    mount: function (name) { if (name) CORE.mounted[name] = true; },
    installNow: function () { return install(); },
    runPassage: function () { return coreRun(CORE.passage); },
    runTick: function () { return coreRun(CORE.tick, [ensureState()]); }
  });

  S.debug.addCum = function (loc, n) {
      var pc = V().pc;
      if (!pc) return;
      if (!pc.cum_covering) pc.cum_covering = {};
      pc.cum_covering[loc || 'vagina'] = new Array(n || 1).fill('测试NPC');
      log('调试：' + (loc || 'vagina') + ' +' + (n || 1) + ' 次。');
    };

  S.debug.grant = function (n) { ensureState().essence += (n || 100); log('调试：精华 +' + (n || 100) + '。'); };

  S.debug.awaken = function () { var s = ensureState(); s.awakened = true; s.level = 1; s.awakeningPending = false; log('调试：觉醒。'); };

  S.debug.reset = function () { delete V().ccc; log('调试：重置。'); };

  S.debug.pillSeq = function () { return Number(ensureState().pillSeq) || 0; };

  S.debug.hours = function () { return gameHours(); };

  S.debug.nectarBody = function () { return ensureState().nectarBody; };

  S.debug.femaleProfile = npcFemaleProfile;

  S.debug.nectarCap = nectarCapOf;

  S.debug.pcNectarCap = pcNectarCap;

  /* 调试：直接改某个女性 NPC 的爱液量（0.50.0 没有采集入口，用它验证空槽/半槽） */

  S.debug.setNectar = function (name, ml) {
      var p = npcFemaleProfile(name);
      if (!p) return null;
      refreshNectarProfile(p);
      p.cur = Math.max(0, Math.min(p.cap, Number(ml) || 0));
      p.lastDay = V().gameday || 0;
      return { cap: p.cap, cur: p.cur };
    };

  S.debug.worldTick = function () { worldTick(); };

  /* Core 契约：拆包后自行补齐（单体里由 S.version 推出） */
  S.core.name = 'CCC-Core';
  S.core.version = '0.1.1';
  S.core.schema = SCHEMA;
  S.core.deps = [];
  S.core.loaded = true;
  S.core.satisfies = function (range) {
    var m = String(range || '').replace(/[^0-9.]/g, '').split('.');
    var cur = String(S.core.version).split('.');
    var M = m.map(Number), C = cur.map(Number);
    if (!M.length || isNaN(M[0])) return true;
    if (M[0] === 0) return C[1] === M[1] && (C[2] || 0) >= (M[2] || 0);
    return C[0] === M[0] && C[1] >= (M[1] || 0);
  };
  S.core.mount = function (name) {
    if (!name) return;
    CORE.mounted[name] = true;
    var full = name === 'succ' ? 'CCC-Succubus' : name === 'app' ? 'CCC-3C' : name;
    if (S.core.deps.indexOf(full) < 0) S.core.deps.push(full);
  };

  /* 运行时字段代理（S.succ / S.app）由各自的包在加载时建立；
     这里不建占位对象，未安装的包保持 undefined。 */
  FLAVORS.forEach(function (f) {
    delete f.desc;
    delete f.whispers;
    if (typeof f.pcComment !== 'string') f.pcComment = '';
  });

  SPECIAL_TAGS.forEach(function (t) {
    delete t.desc;
    delete t.impressions;
    if (typeof t.pcComment !== 'string') t.pcComment = '';
  });

  try {
    document.addEventListener('mousedown', function (ev) {
      var t = ev.target;
      while (t && t !== document.body && t.tagName !== 'BUTTON' && !keyOf(t)) t = t.parentElement;
      if (t && t !== document.body) noteScrollAnchor(t);
    }, true);
  } catch (e) { }

  S.isAwakened = function () { return !!ensureState().awakened; };

  S.nourishUpcoming = function () { return []; };

  S.npcProfile = npcProfile;

  S.npcProfile = npcProfile;

  S.flavors = {
    list: function () { return FLAVORS.slice(); }
  };

  S.state = ensureState;

  S.log = log;

  CORE.install.push({ id: 'core.events', fn: installCoreUi });

  CORE.ready.push({ id: 'core.phone', fn: function () {
    installPhoneEntry();
    setTimeout(installPhoneEntry, 1000);
    setTimeout(installPhoneEntry, 3000);
  } });

/* 2026-12-03：NPC 窗口（<<tabgroup>>）的共用「手记」标签页。
 * 魅魔包和 3C 包都把自己的手记卡登记到这里；按钮只有一个：
 *   装了 3C → 文本「3C」；只装魅魔 → 文本「魅魔」。
 * 点它：隐藏原版 .tabgroup-content、显示登记过的卡片；点原版 tab：卡片收回。 */
  var NPCTAB_CARDS = [];
  var npctabObserver = null;

  function npcTabHost() {
    try { return document.querySelector('.npc-display-container'); } catch (e) { return null; }
  }

  function npcTabFind(root, sel) {
    try { return root && root.querySelector ? root.querySelector(sel) : null; } catch (e) { return null; }
  }

  function npcTabLabel() {
    return CORE.mounted.app ? '3C' : (CORE.mounted.succ ? '魅魔' : '3C');
  }

  function npcTabApply(host) {    host = host || npcTabHost();
    if (!host) return;
    var btn = npcTabFind(host, '.ccc-npc-tab');
    if (!btn) return;
    var on = false;
    try { on = btn.classList.contains('active'); } catch (e) { }
    var content = npcTabFind(host, '.tabgroup-content');
    if (content) content.style.display = on ? 'none' : '';
    for (var i = 0; i < NPCTAB_CARDS.length; i++) {
      var card = npcTabFind(host, NPCTAB_CARDS[i]);
      if (card) card.style.display = on ? '' : 'none';
    }
  }

  function npcTabSelect(host, on) {
    host = host || npcTabHost();
    if (!host) return;
    var bar = npcTabFind(host, '.tabgroup-bar');
    var btn = npcTabFind(host, '.ccc-npc-tab');
    if (!bar || !btn) return;
    var all = [];
    try { all = bar.querySelectorAll ? bar.querySelectorAll('.tabgroup-button') : []; } catch (e) { all = []; }
    for (var i = 0; i < all.length; i++) {
      if (all[i] === btn) continue;
      try { all[i].classList.remove('active'); all[i].setAttribute('aria-selected', 'false'); } catch (e) { }
    }
    try {
      btn.classList.toggle('active', !!on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    } catch (e) { }
    npcTabApply(host);
  }

  function npcTabAnyCard(host) {
    for (var i = 0; i < NPCTAB_CARDS.length; i++) {
      if (npcTabFind(host, NPCTAB_CARDS[i])) return true;
    }
    return false;
  }

  function npcTabEnsure(host) {
    host = host || npcTabHost();
    if (!host) return null;
    var bar = npcTabFind(host, '.tabgroup-bar');
    if (!bar) return null;
    /* 还没有任何手记卡（比如魅魔没觉醒、3C 卡没建）就不要凭空多一个空 tab */
    if (!npcTabAnyCard(host)) return npcTabFind(host, '.ccc-npc-tab');
    var btn = npcTabFind(host, '.ccc-npc-tab');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tabgroup-button ccc-npc-tab';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', 'false');
      var label = document.createElement('span');
      label.className = 'tabgroup-button-label';
      label.textContent = npcTabLabel();
      btn.appendChild(label);
      /* 自己的按钮：拦住冒泡，别让 <<tabgroup>> 的委托监听拿到（它按 data-tab-index 取 tab，会越界） */
      btn.addEventListener('click', function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        npcTabSelect(host, true);
      });
      /* 点原版 tab：等它渲染完再同步卡片显隐 */
      bar.addEventListener('click', function () {
        setTimeout(function () { npcTabApply(host); }, 0);
      });
      bar.appendChild(btn);
    } else {
      var lab = npcTabFind(btn, '.tabgroup-button-label') || (btn.children && btn.children[0]);
      if (lab) lab.textContent = npcTabLabel();
    }
    npcTabApply(host);
    return btn;
  }

  function npcTabWatch() {
    if (npctabObserver || !window.MutationObserver) return;
    var pending = false;
    npctabObserver = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () {
        pending = false;
        var host = npcTabHost();
        if (!host || !npcTabFind(host, '.tabgroup-bar')) return;
        if (!npcTabFind(host, '.ccc-npc-tab')) npcTabEnsure(host);
        else npcTabApply(host);
      }, 120);
    });
    npctabObserver.observe(document.body, { childList: true, subtree: true });
  }

  CORE.npcTab = {
    ensure: npcTabEnsure,
    apply: npcTabApply,
    select: npcTabSelect,
    watch: npcTabWatch,
    label: npcTabLabel,
    addCard: function (sel) {
      if (NPCTAB_CARDS.indexOf(sel) < 0) NPCTAB_CARDS.push(sel);
    }
  };

  CORE.ready.push({ id: 'core.npcTab', fn: function () { npcTabWatch(); } });

  CORE.passage.push({ id: 'core.npcTab', fn: function () {
    var host = npcTabHost();
    if (host) npcTabEnsure(host);
  } });

//__U91 TURNON_CN（共享：好恶标签中文名；没有魅魔包时 3C 也要用）__
  var TURNON_CN = {
    'big dick': '大屌', 'small dick': '小屌', 'big tits': '大奶', 'small tits': '小奶',
    'plumpness': '丰腴', 'muscles': '健壮',
    'big butt': '肥臀', 'tight butt': '紧臀', 'tall': '高个子', 'short': '矮个子',
    'college-age people': '大学年纪', 'older people': '年长', 'submissive vibe': '顺从氛围',
    'dominant vibe': '支配氛围', 'kindness': '善良', 'delinquency': '不良习气',
    'natural musk': '天然体味'
  };

//__U92 turnonLabel__
  function turnonLabel(key) { return TURNON_CN[key] || key; }

/* 2026-12-03：好恶（turn-on / turn-off）共用层。
 * 原来这套只在 3C 包里（BOARD_KEYS / vanillaTurnons / boardTraits / nominatorScore），
 * 新 app 也会用到，所以提到 Core；3C 只是其中一個使用者。 */
//__U93 TASTE_KEYS_MALE__
  var TASTE_KEYS_MALE = ['big dick', 'small dick', 'plumpness', 'muscles', 'big butt', 'tight butt', 'tall', 'short',
    'college-age people', 'older people', 'submissive vibe', 'dominant vibe', 'kindness', 'delinquency', 'natural musk'];

//__U94 TASTE_KEYS_FEMALE__
  var TASTE_KEYS_FEMALE = ['big tits', 'small tits', 'plumpness', 'muscles', 'big butt', 'tight butt', 'tall', 'short',
    'college-age people', 'older people', 'submissive vibe', 'dominant vibe', 'kindness', 'delinquency', 'natural musk'];

//__U95 tasteTurnons__
  function tasteTurnons(name) {
    try {
      if (setup.people && typeof setup.people.turnons === 'function') return (setup.people.turnons(name) || []).slice();
    } catch (e) { }
    return [];
  }

//__U96 tasteTurnoffs__
  function tasteTurnoffs(name) {
    try {
      if (setup.people && typeof setup.people.turnoffs === 'function') return (setup.people.turnoffs(name) || []).slice();
    } catch (e) { }
    return [];
  }

//__U97 tasteIntersect__
  function tasteIntersect(list, keys) {
    var out = [];
    (list || []).forEach(function (k) { if (keys.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k); });
    return out;
  }

//__U98 tasteSameSet__
  function tasteSameSet(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) < 0) return false;
    return true;
  }

//__U99 tasteTraits__
  function tasteTraits(name, keys, hashFn) {
    keys = keys || TASTE_KEYS_MALE;
    var out = [];
    var per = null;
    try { per = setup.people.expand(name); } catch (e) { per = null; }
    if (per && typeof per.has_turnon_characteristic === 'function') {
      keys.forEach(function (k) {
        try { if (per.has_turnon_characteristic(k)) out.push(k); } catch (e) { }
      });
      return out;
    }
    var h = hashFn || function (s) { return Math.floor(hash01(s) * 1000000000); };
    for (var i = 0; i < 3; i++) {
      var k = keys[h(name + '|t' + i) % keys.length];
      if (out.indexOf(k) < 0) out.push(k);
    }
    return out;
  }

//__U100 tasteScore__
  function tasteScore(likes, dislikes, hasChar, keys) {
    var likesN = 0, dislikesN = 0, likeKeys = [];
    (keys || []).forEach(function (k) {
      try {
        if (!hasChar(k)) return;
        if ((likes || []).indexOf(k) >= 0) { likesN++; likeKeys.push(k); }
        if ((dislikes || []).indexOf(k) >= 0) dislikesN++;
      } catch (e) { }
    });
    return { score: likesN * 100 - dislikesN * 50, likes: likesN, dislikes: dislikesN, likeKeys: likeKeys };
  }

  CORE.taste = {
    KEYS: TASTE_KEYS_MALE,
    FEMALE_KEYS: TASTE_KEYS_FEMALE,
    label: turnonLabel,
    turnons: tasteTurnons,
    turnoffs: tasteTurnoffs,
    intersect: tasteIntersect,
    sameSet: tasteSameSet,
    traits: tasteTraits,
    score: tasteScore
  };

/* 2026-12-03：NPC 分配层（品味 / 围观 + 人设 + 好恶）。
 * 3C 现在只是使用者；以后的新 app 直接调 CORE.npc，不用依赖 3C。
 * 这里只做「算」，不写盘：写 pdata 好恶走 NPC.npc.syncPdata()，标签档案的生成由
 * npcProfile / npcFemaleProfile 按「有没有魅魔包」决定（见下方 mounted.succ 门控）。 */
//__U94a npcHash__
  function npcHash(str) {
    var h = 2166136261;
    str = String(str || '');
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

//__U94b NPC_PERSONAS__
  var NPC_PERSONAS_FEMALE = ['闷骚', '张扬', '花痴', '毒舌', '交际花'];
  var NPC_PERSONAS_MALE = ['闷骚', '直球', '舔狗', '毒舌', '海王'];

//__U94c npcTierOf__
  function npcTierOf(name, kind) {
    var h = npcHash(name + (kind === 'brother' ? '|brother' : '|sister')) % 100;
    if (h >= 75) return null;
    return h < 25 ? 'taste' : 'watch';
  }

//__U94d npcKeysOf__
  function npcKeysOf(name, kind, n, salt, exclude) {
    var keys = kind === 'brother' ? TASTE_KEYS_FEMALE : TASTE_KEYS_MALE;
    var prefix = name + (kind === 'brother' ? '|b' : '|') + salt;
    var out = [], guard = 0;
    while (out.length < n && guard < 80) {
      var k = keys[npcHash(prefix + guard) % keys.length];
      if (out.indexOf(k) < 0 && (exclude || []).indexOf(k) < 0) out.push(k);
      guard++;
    }
    return out;
  }

//__U94e npcPersonaOf__
  function npcPersonaOf(name, kind) {
    var list = kind === 'brother' ? NPC_PERSONAS_MALE : NPC_PERSONAS_FEMALE;
    return list[npcHash(name + (kind === 'brother' ? '|bpersona' : '|persona')) % list.length];
  }

//__U94f npcAssign__
  function npcAssign(name, kind) {
    var tier = npcTierOf(name, kind);
    if (!tier) return null;
    var taste = tier === 'taste';
    var likes = npcKeysOf(name, kind, taste ? 3 : 2, 'like', []);
    var dislikes = npcKeysOf(name, kind, taste ? 2 : 1, 'dislike', likes);
    return {
      name: name, kind: kind, tier: tier, taste: taste,
      persona: npcPersonaOf(name, kind),
      likes: likes, dislikes: dislikes
    };
  }

//__U94g npcSyncPdata__
  function npcSyncPdata(name, likes, dislikes) {
    try {
      if (setup.people && typeof setup.people.set_turnons === 'function') {
        setup.people.set_turnons(name, likes || [], dislikes || []);
        return true;
      }
    } catch (e) { }
    return false;
  }

//__U94h NPC_FAKE_NAMES__
  var NPC_FAKE_SISTERS = ['阿岚', '小满', '琪琪', 'Nina', '阿紫', '洛洛', 'TT', '小鹿'];
  var NPC_FAKE_BROTHERS = ['阿凯', '小马', '老周', '阿哲', '大宇', '小北', '阿川', '老陈'];

//__U94i npcIsSpecial__
  function npcIsSpecial(name) {
    try {
      if (setup.people && typeof setup.people.is_special === 'function' && setup.people.is_special(name)) return true;
      if (setup.people && typeof setup.people.is_late_special === 'function' && setup.people.is_late_special(name)) return true;
      var p = setup.people.get_person(name);
      if (p && (p.special || p.lateSpecial)) return true;
    } catch (e) { }
    return false;
  }

//__U94j npcAttractedTo__
  function npcAttractedTo(name, target) {
    var g = strictGender(name);
    if (g !== 'male' && g !== 'female') return false;
    try {
      var a = setup.people.attraction(name);
      if (a && Array.isArray(a.genders)) return a.genders.indexOf(target) >= 0;
    } catch (e) { }
    var label = '';
    try {
      var pdata = setup.people.get_person(name);
      label = String((pdata && pdata.attraction) || '');
    } catch (e) { }
    if (label === 'bi') return true;
    if (target === 'male') return g === 'female' ? label === 'straight' : label === 'gay';
    return g === 'female' ? label === 'lesbian' : label === 'straight';
  }

//__U94k npcRoster__
  /* 名册：kind = 'sister'（姐妹榜 / 向往男性的人）| 'brother'（兄弟榜 / 向往女性的人）。
   * 只返回「分配层」的数据；3C 的周计数、标签、写盘标记由调用方自己补。 */
  function npcRoster(kind) {
    var target = kind === 'brother' ? 'female' : 'male';
    var names = [];
    try { names = Object.keys(V().people || {}); } catch (e) { names = []; }
    var out = [];
    names.forEach(function (name) {
      if (!name || name === 'PC') return;
      var g = strictGender(name);
      if (g !== 'male' && g !== 'female') return;
      if (!npcAttractedTo(name, target)) return;
      if (npcIsSpecial(name)) return;
      var a = npcAssign(name, kind);
      if (!a) return;
      out.push({
        name: name, gender: g, target: target, kind: kind,
        tier: a.tier, taste: a.taste, persona: a.persona,
        style: (npcHash(name) % 2) ? 'chaos' : 'rational',
        likes: a.likes, dislikes: a.dislikes,
        pdataWritten: false
      });
    });
    if (!out.length) {
      var fake = kind === 'brother' ? NPC_FAKE_BROTHERS : NPC_FAKE_SISTERS;
      var fg = kind === 'brother' ? 'male' : 'female';
      return fake.map(function (n, i) {
        if (i >= 6) return null;                 /* 8 取 6：2 品味 / 4 围观 / 2 路人 */
        var taste = i < 2;
        var likes = npcKeysOf(n, kind, taste ? 3 : 2, 'like', []);
        var dislikes = npcKeysOf(n, kind, taste ? 2 : 1, 'dislike', likes);
        return {
          name: n, gender: fg, target: target, kind: kind,
          tier: taste ? 'taste' : 'watch', taste: taste,
          persona: npcPersonaOf(n, kind),
          style: (npcHash(n) % 2) ? 'chaos' : 'rational',
          likes: likes, dislikes: dislikes,
          pdataWritten: true
        };
      }).filter(Boolean);
    }
    return out;
  }

//__U94l npcTasteRoster / npcWatchRoster__
  function npcTasteRoster(kind) { return npcRoster(kind).filter(function (e) { return e.taste; }); }
  function npcWatchRoster(kind) { return npcRoster(kind).filter(function (e) { return !e.taste; }); }

  CORE.npc = {
    hash: npcHash,
    PERSONAS_FEMALE: NPC_PERSONAS_FEMALE,
    PERSONAS_MALE: NPC_PERSONAS_MALE,
    FAKE_SISTERS: NPC_FAKE_SISTERS,
    FAKE_BROTHERS: NPC_FAKE_BROTHERS,
    tierOf: npcTierOf,
    keysOf: npcKeysOf,
    personaOf: npcPersonaOf,
    assign: npcAssign,
    syncPdata: npcSyncPdata,
    isSpecial: npcIsSpecial,
    attractedTo: npcAttractedTo,
    roster: npcRoster,
    tasteRoster: npcTasteRoster,
    watchRoster: npcWatchRoster
  };

  S.core._ = {
    BASE_FLAVORS: BASE_FLAVORS,
    BOARD_CAP: BOARD_CAP,
    CORE: CORE,
    FLAVORS: FLAVORS,
    NECTAR_BODY: NECTAR_BODY,
    NECTAR_FLAVORS: NECTAR_FLAVORS,
    NECTAR_FX: NECTAR_FX,
    SCHEMA: SCHEMA,
    SPECIAL_TAGS: SPECIAL_TAGS,
    TURNON_CN: TURNON_CN,
    V: V,
    _lastClickEl: _lastClickEl,
    _lastKey: _lastKey,
    brotherIsMale: brotherIsMale,
    buildOf: buildOf,
    clamp01: clamp01,
    coreAdd: coreAdd,
    coreInstallReady: coreInstallReady,
    coreMoveField: coreMoveField,
    coreRun: coreRun,
    currentSemenEntry: currentSemenEntry,
    ensureState: ensureState,
    escHtml: escHtml,
    freshState: freshState,
    gameHours: gameHours,
    getSpecials: getSpecials,
    hash01: hash01,
    injectPhoneIcon: injectPhoneIcon,
    install: install,
    installCoreUi: installCoreUi,
    installPhoneEntry: installPhoneEntry,
    isStrictFemale: isStrictFemale,
    keyOf: keyOf,
    log: log,
    makeButton: makeButton,
    makeHeader: makeHeader,
    makeNote: makeNote,
    makeSpan: makeSpan,
    nectarCapOf: nectarCapOf,
    pcNectarCap: pcNectarCap,
    noteScrollAnchor: noteScrollAnchor,
    npcFemaleProfile: npcFemaleProfile,
    npcProfile: npcProfile,
    onPassageEnd: onPassageEnd,
    pcName: pcName,
    personBody: personBody,
    recalcSemenProfile: recalcSemenProfile,
    refreshNectarProfile: refreshNectarProfile,
    refreshSemenProfile: refreshSemenProfile,
    round1: round1,
    semenCapOf: semenCapOf,
    sisterIsFemale: sisterIsFemale,
    strictGender: strictGender,
    timer: timer,
    turnonLabel: turnonLabel,
    worldTick: worldTick
  };


  setTimeout(function () {
    if (!window.__cccInstalled) console.warn('[CCC] 仍未完成注入；请确认 ModLoader 已加载本 mod。');
  }, 15000);
})();
