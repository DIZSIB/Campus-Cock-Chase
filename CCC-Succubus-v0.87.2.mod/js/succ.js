/* CCC-Succubus v0.85.0 — auto-split from 0.83.7 by tools/_gen_split.js
 * 魅魔系统。依赖 CCC-Core。不要手改。 */
(function () {
  'use strict';
  var S = window.CCC;
  if (!S || !S.core) {
    console.error('[CCC-Succubus] 缺少 CCC-Core：请先安装并启用 CCC-Core，并保证它排在前面。本包已跳过。');
    return;
  }
  if (!S.core.satisfies('^0.1.0')) {
    console.error('[CCC-Succubus] CCC-Core 版本不满足 ^0.1.0（当前 ' + S.core.version + '）。本包已跳过。');
    return;
  }
  if (S.succ && S.succ.loaded) return;
  var core = S.core;

  var _lastClickEl = core._._lastClickEl;
  var _lastKey = core._._lastKey;
  var BASE_FLAVORS = core._.BASE_FLAVORS;
  var buildOf = core._.buildOf;
  var CORE = core._.CORE;
  var coreMoveField = core._.coreMoveField;
  var coreRun = core._.coreRun;
  var currentSemenEntry = core._.currentSemenEntry;
  var ensureState = core._.ensureState;
  var escHtml = core._.escHtml;
  var FLAVORS = core._.FLAVORS;
  var freshState = core._.freshState;
  var gameHours = core._.gameHours;
  var getSpecials = core._.getSpecials;
  var hash01 = core._.hash01;
  var isStrictFemale = core._.isStrictFemale;
  var log = core._.log;
  var makeButton = core._.makeButton;
  var makeHeader = core._.makeHeader;
  var makeNote = core._.makeNote;
  var makeSpan = core._.makeSpan;
  var NECTAR_BODY = core._.NECTAR_BODY;
  var NECTAR_FLAVORS = core._.NECTAR_FLAVORS;
  var NECTAR_FX = core._.NECTAR_FX;
  var noteScrollAnchor = core._.noteScrollAnchor;
  var npcFemaleProfile = core._.npcFemaleProfile;
  var npcProfile = core._.npcProfile;
  var pcName = core._.pcName;
  var personBody = core._.personBody;
  var refreshNectarProfile = core._.refreshNectarProfile;
  var round1 = core._.round1;
  var roundDisplayNumbers = core._.roundDisplayNumbers;
  var SPECIAL_TAGS = core._.SPECIAL_TAGS;
  var turnonLabel = core._.turnonLabel;
  var TURNON_CN = core._.TURNON_CN;
  var V = core._.V;

//__U0 BAG_CAPS__
  var BAG_CAPS = [10, 30, 80];

//__U1 bagCapOf__
  function bagCapOf(s) {
    s = s || ensureState();
    return BAG_CAPS[Math.max(1, Math.min(3, Number(s.bagStage) || 1)) - 1];
  }

//__U2 bagTotal__
  function bagTotal(s, side) {
    s = s || ensureState();
    var bag = s.bags && s.bags[side];
    if (!bag || !Array.isArray(bag.donors)) return 0;
    return bag.donors.reduce(function (sum, e) { return sum + (Number(e.ml) || 0); }, 0);
  }

//__U3 totalBagMl__
  function totalBagMl(s) {
    s = s || ensureState();
    return bagTotal(s, 'L') + bagTotal(s, 'R');
  }

//__U4 bagFree__
  function bagFree(s, side) {
    return Math.max(0, bagCapOf(s) - bagTotal(s, side));
  }

//__U5 ovaryCapOf__
  function ovaryCapOf(s) {
    s = s || ensureState();
    return Math.max(1, Number(s.ovaryCap) || 10);
  }

//__U6 ovaryTotal__
  function ovaryTotal(s, side) {
    s = s || ensureState();
    var ov = s.ovaries && s.ovaries[side];
    if (!ov || !Array.isArray(ov.donors)) return 0;
    return ov.donors.reduce(function (sum, e) { return sum + (Number(e.ml) || 0); }, 0);
  }

//__U7 ovaryFree__
  function ovaryFree(s, side) {
    return Math.max(0, ovaryCapOf(s) - ovaryTotal(s, side));
  }

//__U8 transferBagToBag__
  function transferBagToBag(side, donor, targetSide, amount, groupKey) {
    var s = ensureState();
    if (side === targetSide || (side !== 'L' && side !== 'R') || (targetSide !== 'L' && targetSide !== 'R')) return 0;
    var src = s.bags[side].donors || [];
    var moved = 0;
    var left = amount == null ? Infinity : Math.max(0, Number(amount) || 0);
    for (var i = 0; i < src.length && left > 0.0001; ) {
      var e = src[i];
      if (!entryMatchesGroup(e, donor, groupKey)) { i++; continue; }
      var take = Math.min(Number(e.ml) || 0, bagFree(s, targetSide), left);
      if (take <= 0) break;
      s.bags[targetSide].donors.push(bagEntry(targetSide, take, e.donor, {
        route: e.route, flavor: e.flavor, special: e.special, specials: e.specials, at: e.at
      }));
      e.ml = (Number(e.ml) || 0) - take;
      moved += take;
      left -= take;
      if (e.ml <= 0.0001) src.splice(i, 1);
      else i++;
    }
    syncBags(s);
    if (moved > 0) log('转入' + (targetSide === 'L' ? '左袋' : '右袋') + '：' + moved.toFixed(1) + ' ml。');
    return moved;
  }

//__U9 transferBagToOvary__
  function transferBagToOvary(side, donor, ovarySide, amount, groupKey) {
    var s = ensureState();
    if (side !== 'L' && side !== 'R') return 0;
    if (ovarySide !== 'L' && ovarySide !== 'R') return 0;
    var src = s.bags[side].donors || [];
    var moved = 0;
    var left = amount == null ? Infinity : Math.max(0, Number(amount) || 0);
    for (var i = 0; i < src.length && left > 0.0001; ) {
      var e = src[i];
      if (!entryMatchesGroup(e, donor, groupKey)) { i++; continue; }
      var take = Math.min(Number(e.ml) || 0, ovaryFree(s, ovarySide), left);
      if (take <= 0) break;
      s.ovaries[ovarySide].donors.push({
        donor: e.donor || '未知', route: e.route || side, ml: take, at: e.at || gameHours(),
        flavor: e.flavor, special: e.special, specials: e.specials
      });
      e.ml = (Number(e.ml) || 0) - take;
      moved += take;
      left -= take;
      if (e.ml <= 0.0001) src.splice(i, 1);
      else i++;
    }
    syncBags(s);
    if (moved > 0) log('转入' + (ovarySide === 'L' ? '左卵巢' : '右卵巢') + '：' + moved.toFixed(1) + ' ml。');
    return moved;
  }

//__U10 processOvaries__
  function processOvaries() {
    var s = ensureState();
    var now = gameHours();
    if (s.lastOvaryTick == null) {
      s.lastOvaryTick = now;
      return 0;
    }
    var hours = now - s.lastOvaryTick;
    if (hours <= 0) return 0;
    s.lastOvaryTick = now;
    var converted = 0;
    var effective = 0;
    var room = Math.max(0, s.essenceCap - s.essence);
    ['L', 'R'].forEach(function (side) {
      var budget = hours * 1; // 每个卵巢 1 ml / 小时
      if (budget <= 0 || room <= 0) return;
      var list = s.ovaries[side].donors;
      for (var i = 0; i < list.length && budget > 0.0001 && room > 0.0001; ) {
        var e = list[i];
        var take = Math.min(Number(e.ml) || 0, budget, room);
        if (take <= 0) { i++; continue; }
        e.ml = (Number(e.ml) || 0) - take;
        budget -= take;
        room -= take;
        converted += take;
        effective += take;
        if (e.ml <= 0.0001) list.splice(i, 1);
        else i++;
      }
    });
    if (converted > 0) {
      // 性知识滋养：卵巢转化 +5% / +10%；III 级 10% 暴击 ×2。
      var gain = effective * (1 + nourishOvaryRateBonus());
      var crit = nourishOvaryCrit() && State.random() < 0.10;
      if (crit) gain *= 2;
      gain = Math.min(gain, Math.max(0, s.essenceCap - s.essence));
      gain = Math.round(gain);
      if (gain > 0) {
        s.essence = Math.min(s.essenceCap, Math.round((Number(s.essence) || 0) + gain));
          s.essenceSeen = true;
        log('卵巢转化：' + converted.toFixed(1) + ' ml → 精华 +' + gain +
          (crit ? '（暴击 ×2）' : '') + '。');
      }
      s.lastOvaryGain = gain;
    }
    return converted;
  }

//__U11 bagEntry__
  function bagEntry(side, ml, donor, meta) {
    var e = { side: side, donor: donor || '未知', route: meta && meta.route ? meta.route : null, ml: ml, at: (meta && meta.at != null) ? meta.at : gameHours() };
    if (meta) {
      if (meta.flavor) e.flavor = meta.flavor;
      if (meta.special) e.special = meta.special;
      if (Array.isArray(meta.specials)) e.specials = meta.specials;
    }
    return e;
  }

//__U12 fillBag__
  function fillBag(side, ml, donor, meta) {
    var s = ensureState();
    var take = Math.min(bagFree(s, side), Math.max(0, ml));
    if (take <= 0) return 0;
    s.bags[side].donors.push(bagEntry(side, take, donor, meta));
    return take;
  }

//__U13 fillBagsAuto__
  function fillBagsAuto(ml, donor, meta, startSide) {
    var s = ensureState();
    var order;
    if (startSide === 'L' || startSide === 'R') {
      order = [startSide, startSide === 'L' ? 'R' : 'L'];
    } else {
      order = bagFree(s, 'L') >= bagFree(s, 'R') ? ['L', 'R'] : ['R', 'L'];
    }
    var left = Math.max(0, Number(ml) || 0);
    var stored = 0;
    for (var i = 0; i < order.length && left > 0.0001; i++) {
      var take = fillBag(order[i], left, donor, meta);
      stored += take;
      left -= take;
    }
    syncBags();
    return { stored: stored, remaining: left, order: order };
  }

//__U14 syncBags__
  function syncBags(state) {
    var s = state || ensureState();
    var pool = [];
    ['L', 'R'].forEach(function (side) {
      (s.bags[side].donors || []).forEach(function (e) {
        pool.push(Object.assign({ side: side }, e));
      });
    });
    s.storage.pool = pool;
    s.storage.ml = Math.round(pool.reduce(function (sum, e) {
      return sum + (Number(e.ml) || 0);
    }, 0) * 100) / 100;
    s.storage.cap = bagCapOf(s) * 2;
    return s.storage.ml;
  }

//__U15 resetState__
  function resetState() {
    var v = V();
    v.ccc = freshState();
    syncBags();
    return v.ccc;
  }

//__U16 bothBagsFull__
  function bothBagsFull(s) {
    s = s || ensureState();
    var cap = bagCapOf(s);
    return bagTotal(s, 'L') >= cap - 0.0001 && bagTotal(s, 'R') >= cap - 0.0001;
  }

//__U17 upgradeBagStage__
  function upgradeBagStage(force) {
    var s = ensureState();
    if (s.bagStage >= 3) return false;
    if (!force && !bothBagsFull(s)) return false;
    s.bagStage += 1;
    syncBags(s);
    log('储精袋升级：左右同时到 ' + bagCapOf(s) + ' ml。');
    return true;
  }

//__U18 nextEssenceCap__
  function nextEssenceCap(cap) {
    var ladder = [10, 20, 40, 60, 80, 100];
    for (var i = 0; i < ladder.length; i++) {
      if (ladder[i] > cap) return ladder[i];
    }
    return null;
  }

//__U19 capStageRequirement__
  function capStageRequirement(cap) {
    if (cap <= 10) return 1;
    if (cap <= 40) return 2;
    if (cap <= 80) return 3;
    return 3;
  }

//__U20 upgradeEssenceCap__
  function upgradeEssenceCap(force) {
    var s = ensureState();
    var next = nextEssenceCap(s.essenceCap);
    if (!next) return false;
    if (!force) {
      if (s.bagStage < capStageRequirement(s.essenceCap)) return false;
      if (s.essence < s.essenceCap) return false;
      if (!bothBagsFull(s)) return false;
    }
    s.essenceCap = next;
    s.essence = 0;
    log('精华上限提升：' + next + '。');
    return true;
  }

//__U21 upgradeTasteBagCap__
  function upgradeTasteBagCap() {
    var s = ensureState();
    if (s.bagUpgrades.taste >= 2) return false;
    var cost = s.bagUpgrades.taste === 0 ? 5 : 10;
    if (s.essence < cost) return false;
    s.essence -= cost;
    s.bagUpgrades.taste++;
    s.taste.cap = tasteCapOf(s);
    log('赏味袋扩容：容量 ' + s.taste.cap + ' ml。');
    return true;
  }

//__U22 upgradeNourishBagCap__
  function upgradeNourishBagCap() {
    var s = ensureState();
    if (!s.nourishBag.unlocked) return false;
    if (s.bagUpgrades.nourish >= 2) return false;
    var cost = s.bagUpgrades.nourish === 0 ? 5 : 10;
    if (s.essence < cost) return false;
    s.essence -= cost;
    s.bagUpgrades.nourish++;
    syncNourishBag(s);
    log('滋补袋扩容：容量 ' + s.nourishBag.cap + ' ml / ' + s.nourishBag.slots + ' 槽。');
    return true;
  }

//__U23 dreamSlotBusy__
  function dreamSlotBusy(s) {
    s = s || ensureState();
    return !!(s.pendingUpgrade || s.pendingPerception ||
      (s.awakeningPending && !s.awakened) ||
      (s.nourishArmed && !s.nourishBag.unlocked) ||
      s.dreamPending);
  }

//__U24 requestBagUpgrade__
  function requestBagUpgrade(skill) {    var s = ensureState();
    if (dreamSlotBusy(s)) return false;
    if (s.bagStage >= 3) return false;
    if (s.bagStage === 2 && nourishLevel('Physical') < 3) return false;
    if (!bothBagsFull(s)) return false;
    s.pendingUpgrade = { type: 'bag', phase: 'consume', stage: s.bagStage, skill: skill || (s.bagStage === 1 ? 'bagExpand' : 'abyssCapacity') };
    log('已预约袋腔升级：第一次长睡饮尽双袋，之后需重新装满，再长睡进入升级梦。');
    return true;
  }

//__U25 requestCapUpgrade__
  function requestCapUpgrade() {
    var s = ensureState();
    if (dreamSlotBusy(s)) return false;
    var next = nextEssenceCap(s.essenceCap);
    if (!next) return false;
    if (s.bagStage < capStageRequirement(s.essenceCap)) return false;
    if (s.essence < s.essenceCap || !bothBagsFull(s)) return false;
    s.pendingUpgrade = { type: 'cap', cap: s.essenceCap, next: next, req: capStageRequirement(s.essenceCap) };
    log('已预约精华上限升级：下次长睡（≥' + nourishDreamMinutes() + ' 分钟）结算。');
    return true;
  }

//__U26 CAULDRON_COST__
  var CAULDRON_COST = 60;

//__U27 CRAFT_ESSENCE_COST__
  var CRAFT_ESSENCE_COST = 10;

//__U28 PILL_CAP__
  var PILL_CAP = 100;

//__U29 cauldronReady__
  function cauldronReady(s) {
    s = s || ensureState();
    return s.bagStage >= 3 && !!s.nourishBag.unlocked && (s.bagUpgrades.nourish || 0) >= 2;
  }

//__U30 requestCauldronUnlock__
  function requestCauldronUnlock() {
    var s = ensureState();
    if (s.cauldron.unlocked) return false;
    if (dreamSlotBusy(s)) return false;
    if (!cauldronReady(s)) return false;
    if (s.essence < CAULDRON_COST) return false;
    if (!bothBagsFull(s)) return false;
    s.essence -= CAULDRON_COST;
    s.pendingUpgrade = { type: 'cauldron', cost: CAULDRON_COST };
    log('已花费 ' + CAULDRON_COST + ' 精华预约肉鼎：双袋装满后，长睡 ≥' +
      nourishDreamMinutes() + ' 分钟进入升级梦。');
    return true;
  }

//__U31 CAULDRON_CAP__
  var CAULDRON_CAP = 20;

//__U32 ALCHEMY_HOURS_TAG__
  var ALCHEMY_HOURS_TAG = 8;

//__U32a alchemyHours__
  function alchemyHours() {
    return Math.max(1, Math.round(ALCHEMY_HOURS_TAG * nourishCookingTimeMul()));
  }

//__U33 FAKE_HOURS_MIN__
  var FAKE_HOURS_MIN = 1, FAKE_HOURS_MAX = 8;

//__U34 COLLECT_AROUSAL__
  var COLLECT_AROUSAL = 8, COLLECT_ENERGY = 5;

//__U35 REFINE_EACH__
  var REFINE_EACH = 5;

//__U36 REFINE_HOURS_PER_TAG__
  var REFINE_HOURS_PER_TAG = 4;

//__U37 NECTAR_RECOVER_HOURS__
  var NECTAR_RECOVER_HOURS = 2;

//__U38 NECTAR_RECOVER_MIN__
  var NECTAR_RECOVER_MIN = 1;

//__U39 NECTAR_RECOVER_MAX__
  var NECTAR_RECOVER_MAX = 3;

//__U40 NECTAR_DRY_HOURS__
  var NECTAR_DRY_HOURS = 1;

//__U41 TAG_CATS__
  var TAG_CATS = ['flavor', 'body', 'fx'];

//__U42 LEARN_CATS__
  var LEARN_CATS = ['flavor', 'body', 'fx', 'semen'];   /* 0.56.0：多了精液效果 */

//__U43 tagCatLabel__
  function tagCatLabel(cat) {
    return cat === 'flavor' ? '风味' : cat === 'body' ? '体质' :
      cat === 'semen' ? '精液效果' : '爱液效果';
  }

//__U44 cauldronFemaleMl__
  function cauldronFemaleMl(s) {
    return (s.cauldron.female || []).reduce(function (a, e) { return a + (Number(e.ml) || 0); }, 0);
  }

//__U45 cauldronSemenMl__
  function cauldronSemenMl(s) {
    s = s || ensureState();
    return round1(((s.cauldron && s.cauldron.semenPool) || []).reduce(function (a, e) {
      return a + (Number(e.ml) || 0);
    }, 0));
  }

//__U46 cauldronTotalMl__
  function cauldronTotalMl(s) {
    return (Number(s.cauldron.own) || 0) + cauldronSemenMl(s) + cauldronFemaleMl(s);
  }

//__U47 pcNectarRecoverStep__
  /* 基础回复和 NPC 同一条式子：每 2 小时 1.0–3.0 ml，保留 1 位小数。
   * 以后做「回复速率 +1ml」时，只加 s.pcNectar.rateBonus，不要改这里。 */
  function pcNectarRateBonus() {
    var n = ensureState().pcNectar || {};
    return Math.max(0, Number(n.rateBonus) || 0);
  }

  function pcNectarRecoverStep() {
    var base = NECTAR_RECOVER_MIN +
      State.random() * (NECTAR_RECOVER_MAX - NECTAR_RECOVER_MIN);
    base = Math.round(base * 10) / 10;
    return Math.round((base + pcNectarRateBonus()) * 10) / 10;
  }

//__U48 pcNectarRecover__
  function pcNectarRecover(s, hours) {
    s = s || ensureState();
    var n = s.pcNectar;
    var before = n.cur;
    n.acc = (Number(n.acc) || 0) + (Number(hours) || 0);
    while (n.acc >= NECTAR_RECOVER_HOURS) {
      n.acc -= NECTAR_RECOVER_HOURS;
      n.cur = Math.min(n.cap, round1(n.cur + pcNectarRecoverStep()));
    }
    n.lastRecoverHour = gameHours();
    return round1(n.cur - before);
  }

//__U49 dryNectarBody__
  function dryNectarBody(s, now) {
    s = s || ensureState();
    if (now == null) now = gameHours();
    var before = s.nectarBody.length;
    s.nectarBody = s.nectarBody.filter(function (e) {
      return now - (Number(e.at) || now) < NECTAR_DRY_HOURS;
    });
    return before - s.nectarBody.length;
  }

//__U50 nectarBodyAdd__
  function pushNectarBody(name, p, ml) {
    var s = ensureState();
    var body = null, fx = null;
    (p.specials || []).forEach(function (x) {
      if (x.type === 'body') body = x.name;
      else if (x.type === 'nectar') fx = x.name;
    });
    s.nectarBody.push({
      donor: name, ml: ml,
      flavor: p.flavor ? p.flavor.name : null,
      body: body, fx: fx,
      at: gameHours()
    });
    log(name + ' 的爱液 ' + ml + ' ml 落在你身上（' + NECTAR_DRY_HOURS + ' 小时内可吸收）。');
    return ml;
  }

//__U50a nectarBodyAdd__
  function nectarBodyAdd(name) {
    var p = npcFemaleProfile(name);
    if (!p) return 0;
    var ml = nextNpcShot(p);
    if (!(ml > 0)) return 0;
    return pushNectarBody(name, p, ml);
  }

//__U50b drainNectarBody__
  /* 0.86.1：女性榨干用。剩余爱液全部落到 PC 体表（可吸收），不再走双袋。 */
  function drainNectarBody(name, ml) {
    var p = npcFemaleProfile(name);
    if (!p) return 0;
    var left = Math.max(0, Number(p.cur) || 0);
    var moved = round1(Math.min(left, ml == null ? left : Math.max(0, Number(ml) || 0)));
    p.cur = round1(Math.max(0, left - moved));
    if (!(moved > 0.05)) return 0;
    return pushNectarBody(name, p, moved);
  }

//__U51 absorbNectarBody__
  function absorbNectarBody(index) {
    var s = ensureState();
    var e = s.nectarBody[index];
    if (!e) return 0;
    var room = CAULDRON_CAP - cauldronTotalMl(s);
    if (room <= 0.001) return 0;
    var ml = round1(Math.min(Number(e.ml) || 0, room));
    s.cauldron.female.push({
      donor: e.donor, ml: ml, flavor: e.flavor, body: e.body, fx: e.fx
    });
    if (ml >= round1(Number(e.ml) || 0)) s.nectarBody.splice(index, 1);
    else e.ml = round1((Number(e.ml) || 0) - ml);
    log('吸收 ' + e.donor + ' 的爱液 ' + ml + ' ml 进肉鼎。');
    return ml;
  }

//__U52 wombToCauldron__
  function wombToCauldron(ml) {
    var s = ensureState();
    var room = CAULDRON_CAP - cauldronTotalMl(s);
    var give = round1(Math.min(ml == null ? REFINE_EACH : (Number(ml) || 0), s.pcNectar.cur, Math.max(0, room)));
    if (give <= 0) return 0;
    s.pcNectar.cur = round1(s.pcNectar.cur - give);
    s.cauldron.own = round1((Number(s.cauldron.own) || 0) + give);
    log('宫腔转入肉鼎：主角爱液 ' + give + ' ml。');
    return give;
  }

//__U53 clearCauldron__
  function clearCauldron() {
    var s = ensureState();
    var lost = round1(cauldronTotalMl(s));
    s.cauldron.own = 0;
    s.cauldron.semen = 0;
    s.cauldron.female = [];
    s.cauldron.semenPool = [];
    return lost;
  }

//__U54 bagToCauldron__
  function bagToCauldron(side, ml, donor, groupKey) {
    var s = ensureState();
    syncBags(s);
    var bag = s.bags[side];
    if (!bag) return 0;
    var room = CAULDRON_CAP - cauldronTotalMl(s);
    var want = round1(Math.min(ml == null ? REFINE_EACH : (Number(ml) || 0), Math.max(0, room)));
    var moved = 0;
    if (!Array.isArray(s.cauldron.semenPool)) s.cauldron.semenPool = [];
    for (var i = 0; i < bag.donors.length && want - moved > 0.001; ) {
      var e = bag.donors[i];
      if (!entryMatchesGroup(e, donor, groupKey)) { i++; continue; }
      var take = Math.min(want - moved, Number(e.ml) || 0);
      if (take <= 0) { i++; continue; }
      var names = entrySpecialNames(e);
      var bodyTags = names.filter(function (n) { var td = tagDef(n); return td && td.type === 'body'; });
      var semenTags = names.filter(function (n) { var td = tagDef(n); return td && td.type === 'semen'; });
      var key = bodyTags.slice().sort().join('|') + '#' + semenTags.slice().sort().join('|') +
        '#' + (e.flavor || '');
      var pool = null;
      s.cauldron.semenPool.some(function (x) {
        var k2 = (x.bodyTags || []).slice().sort().join('|') + '#' +
          (x.semenTags || []).slice().sort().join('|') + '#' + (x.flavor || '');
        if (x.donor === (e.donor || '未知') && k2 === key) { pool = x; return true; }
        return false;
      });
      if (!pool) {
        pool = {
          donor: e.donor || '未知', ml: 0, flavor: e.flavor || null,
          bodyTags: bodyTags, semenTags: semenTags
        };
        s.cauldron.semenPool.push(pool);
      }
      pool.ml = round1(pool.ml + take);
      moved = round1(moved + take);
      e.ml = round1((Number(e.ml) || 0) - take);
      if (e.ml <= 0.001) bag.donors.splice(i, 1);
      else i++;
    }
    if (moved > 0) {
      s.cauldron.semen = round1((Number(s.cauldron.semen) || 0) + moved);
      syncBags(s);
      log('储精袋转入肉鼎：精液 ' + moved + ' ml。');
    }
    return moved;
  }

//__U55 REFINE_MODES__
  var REFINE_MODES = {
    nectar: { id: 'nectar', label: '炼化 · 她的爱液', need: '她的爱液', cats: TAG_CATS },
    semen: { id: 'semen', label: '炼化 · 男方精液', need: '男方精液', cats: ['flavor', 'body', 'semen'] }
  };

//__U56 REFINE_MODE_IDS__
  var REFINE_MODE_IDS = ['nectar', 'semen'];

//__U57 isTagLearned__
  function isTagLearned(s, cat, name) {
    var l = (s && s.learned && s.learned[cat]) || [];
    return l.some(function (x) { return x && x.name === name; });
  }

//__U58 cauldronDonorTotals__
  function cauldronDonorTotals(s, mode) {
    var map = {}, order = [];
    var list = mode === 'semen' ? (s.cauldron.semenPool || []) : (s.cauldron.female || []);
    list.forEach(function (e) {
      var d = e.donor || '未知';
      if (map[d] == null) { map[d] = 0; order.push(d); }
      map[d] = round1(map[d] + (Number(e.ml) || 0));
    });
    return order.map(function (d) { return { donor: d, ml: map[d] }; });
  }

//__U59 cauldronDonorMl__
  function cauldronDonorMl(s, mode, donor) {
    var total = 0;
    var list = mode === 'semen' ? (s.cauldron.semenPool || []) : (s.cauldron.female || []);
    list.forEach(function (e) {
      if (isAuxEntry(e)) return;
      if ((e.donor || '未知') === donor) total = round1(total + (Number(e.ml) || 0));
    });
    return total;
  }

//__U60 isAuxEntry__
  function isAuxEntry(e) {
    return !!(e && e.aux);
  }

//__U61 entryTagKey__
  function entryTagKey(e, mode) {
    if (mode === 'semen') {
      return JSON.stringify([
        e.flavor || '',
        (e.bodyTags || []).slice().sort(),
        (e.semenTags || []).slice().sort()
      ]);
    }
    return [e.flavor || '', e.body || '', e.fx || ''].join('|');
  }

//__U62 cauldronGroups__
  function cauldronGroups(s, mode) {
    var list = mode === 'semen' ? (s.cauldron.semenPool || []) : (s.cauldron.female || []);
    var map = {}, order = [];
    list.forEach(function (e) {
      if (isAuxEntry(e)) return;
      var donor = e.donor || '未知';
      var key = donor + '#' + entryTagKey(e, mode);
      if (!map[key]) {
        map[key] = { key: key, donor: donor, ml: 0, entries: [] };
        order.push(key);
      }
      map[key].ml = round1(map[key].ml + (Number(e.ml) || 0));
      map[key].entries.push(e);
    });
    return order.map(function (k) { return map[k]; });
  }

//__U63 cauldronPurity__
  function cauldronPurity(s, mode, sourceMl, ownMl) {
    var groups = cauldronGroups(s, mode);
    var other = cauldronGroups(s, mode === 'semen' ? 'nectar' : 'semen');
    var own = round1(Number(s.cauldron.own) || 0);
    return {
      ok: groups.length === 1 && groups[0].ml === sourceMl &&
        own === ownMl && other.length === 0,
      groups: groups,
      other: other,
      own: own,
      group: groups.length === 1 ? groups[0] : null
    };
  }

//__U64 cauldronRefineDonor__
  function cauldronRefineDonor(s, mode) {
    var p = cauldronPurity(s, mode, REFINE_EACH, REFINE_EACH);
    return p.ok ? p.group.donor : null;
  }

//__U65 cauldronTagsFor__
  function cauldronTagsFor(s, mode, donor) {
    s = s || ensureState();
    var out = [], seen = {};
    var only = donor || null;
    var cats = (REFINE_MODES[mode] || REFINE_MODES.nectar).cats;
    if (mode === 'semen') {
      /* 0.60.0：他的 风味 / 体质 / 精液效果 全都算（男用丹三类都有） */
      (s.cauldron.semenPool || []).forEach(function (e) {
        if (isAuxEntry(e)) return;
        if (only && (e.donor || '未知') !== only) return;
        var push = function (cat, n) {
          if (!n) return;
          var key = cat + '|' + n;
          if (seen[key]) return;
          seen[key] = true;
          out.push({ cat: cat, name: n, from: e.donor || '未知' });
        };
        push('flavor', e.flavor);
        (e.bodyTags || []).forEach(function (n) { push('body', n); });
        (e.semenTags || []).forEach(function (n) { push('semen', n); });
      });
      return out;
    }
    (s.cauldron.female || []).forEach(function (e) {
      if (isAuxEntry(e)) return;
      if (only && (e.donor || '未知') !== only) return;
      cats.forEach(function (cat) {
        var name = e[cat];
        if (!name) return;
        var key = cat + '|' + name;
        if (seen[key]) return;
        seen[key] = true;
        out.push({ cat: cat, name: name, from: e.donor || '未知' });
      });
    });
    return out;
  }

//__U66 cauldronUnlearned__
  function cauldronUnlearned(s, mode) {
    return cauldronTagsFor(s, mode).filter(function (t) {
      return !isTagLearned(s, t.cat, t.name);
    });
  }

//__U67 cauldronPairMl__
  function cauldronPairMl(s, mode) {
    var p = cauldronPurity(s, mode, REFINE_EACH, REFINE_EACH);
    return p.ok ? REFINE_EACH : 0;
  }

//__U68 refineHoursFor__
  function refineHoursFor(tagCount) {
    var n = Math.max(0, Number(tagCount) || 0);
    if (!n) return 0;
    return Math.max(1, Math.round(n * REFINE_HOURS_PER_TAG * nourishCookingTimeMul()));
  }

//__U69 refineStatusOf__
  function refineStatusOf(s, mode, donor) {
    var st = {
      mode: mode, ready: false, pair: 0, unlearned: [], hours: 0,
      missing: [], tags: [], donor: null
    };
    var p = cauldronPurity(s, mode, REFINE_EACH, REFINE_EACH);
    st.donor = p.ok ? p.group.donor : (donor || (p.group ? p.group.donor : null));
    st.tags = p.ok && st.donor ? cauldronTagsFor(s, mode, st.donor) : [];
    st.unlearned = st.tags.filter(function (t) { return !isTagLearned(s, t.cat, t.name); });
    st.pair = p.ok ? REFINE_EACH : 0;
    st.hours = refineHoursFor(st.unlearned.length);
    if (!s.cauldron || !s.cauldron.unlocked) st.missing.push('肉鼎未解锁');
    else if (s.cauldron.refine) st.missing.push('正在炼化');
    else {
      if (!p.ok) {
        if (!p.groups.length) st.missing.push('目标液必须正好 ' + REFINE_EACH + ' ml（当前 0）');
        else if (p.groups.length > 1) st.missing.push('同一条线只能有一组 tag 记录');
        else if (p.groups[0].ml !== REFINE_EACH) {
          st.missing.push('目标液必须正好 ' + REFINE_EACH + ' ml（当前 ' + round1(p.groups[0].ml) + '）');
        }
        if (p.own !== REFINE_EACH) {
          st.missing.push('主角爱液必须正好 ' + REFINE_EACH + ' ml（当前 ' + round1(p.own) + '）');
        }
        if (p.other.length) st.missing.push('另一条线还有普通液体');
      } else if (!st.unlearned.length) {
        st.missing.push('没有未学的 tag');
      }
    }
    st.ready = !st.missing.length;
    return st;
  }

//__U70 cauldronRefineStatus__
  function cauldronRefineStatus(s, mode, donor) {
    s = s || ensureState();
    if (mode) return refineStatusOf(s, mode, donor);
    var first = null;
    for (var i = 0; i < REFINE_MODE_IDS.length; i++) {
      var st = refineStatusOf(s, REFINE_MODE_IDS[i]);
      if (!first) first = st;
      if (st.ready) return st;
    }
    return first;
  }

//__U71 cauldronRefineReady__
  function cauldronRefineReady(s, mode) {
    return cauldronRefineStatus(s, mode).ready === true;
  }

//__U72 cauldronRefineMissing__
  function cauldronRefineMissing(s, mode) {
    return cauldronRefineStatus(s, mode).missing || [];
  }

//__U73 takeFromPool__
  function takeFromPool(list, ml) {
    var left = ml;
    while (left > 0.001 && list && list.length) {
      var e = list[0];
      var take = Math.min(left, Number(e.ml) || 0);
      e.ml = round1((Number(e.ml) || 0) - take);
      left = round1(left - take);
      if (e.ml <= 0.001) list.shift();
    }
    return round1(ml - left);
  }

//__U74 FAKE_LINES__
  var FAKE_LINES = [
    '你在鼎边等着，等到里面只剩凉意。小腹里的动静自己满上来，你扶着桌沿，慢慢坐下。',
    '鼎早空了，你还是守到窗外的灯全亮起来。回过神，皮肤烫得能焐热手背。',
    '鼎里还是没有东西。你退回一步，在门边靠了一会儿，没让自己出声。',
    '你把手按在鼎上，掌心贴久了反而温了。汗从后颈滑进衣领，你没去擦。'
  ];

//__U75 REFINE_TAKE_LINES__
  var REFINE_TAKE_LINES = [
    '你把成果取出来，指头好一会儿才听使唤。小腹里那一下，过了很久才平下去。',
    '东西到手了，你在鼎沿上撑了一下，才往门口走。',
    '收取的时候鼎口合了一下。你站在原处，等那阵过去，才把腰直起来。'
  ];

//__U76 ALCHEMY_TAKE_LINES__
  var ALCHEMY_TAKE_LINES = [
    '丹药滚出来，还烫着。你捡起来，在两只手心里来回倒。',
    '一颗、两颗……每回伸手进去，鼎口都先紧一下。',
    '收好了。代价是掌心两道红印，别的没什么。'
  ];

//__U77 pickLine__
  function pickLine(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

//__U78 fakeHours__
  function fakeHours() { return FAKE_HOURS_MIN + Math.floor(Math.random() * (FAKE_HOURS_MAX - FAKE_HOURS_MIN + 1)); }

//__U79 wipeCauldronContents__
  function wipeCauldronContents(s) {
    s.cauldron.own = 0;
    s.cauldron.semen = 0;
    s.cauldron.female = [];
    s.cauldron.semenPool = [];
  }

//__U80 cauldronBusy__
  function cauldronBusy(s) {
    return !!(s.cauldron.job || s.cauldron.result || s.cauldron.refine);
  }

//__U81 takeFromGroup__
  function takeFromGroup(group, ml) {
    var left = ml;
    (group && group.entries || []).forEach(function (e) {
      if (left <= 0.001) return;
      var take = Math.min(left, Number(e.ml) || 0);
      e.ml = round1((Number(e.ml) || 0) - take);
      left = round1(left - take);
    });
    return round1(ml - left);
  }

//__U82 prunePool__
  function prunePool(list) {
    for (var i = list.length - 1; i >= 0; i--) {
      if ((Number(list[i].ml) || 0) <= 0.001) list.splice(i, 1);
    }
  }

//__U83 applyCauldronCost__
  function applyCauldronCost(s, cost) {
    if (!cost) return true;
    var own = Number(s.cauldron.own) || 0;
    if (cost.kind === 'refine') {
      var p = cauldronPurity(s, cost.mode, REFINE_EACH, REFINE_EACH);
      if (!p.ok) return false;
      takeFromGroup(p.group, REFINE_EACH);
      if (cost.mode === 'nectar' && cost.donor) {
        s.npcRefined = s.npcRefined || {};
        s.npcRefined[cost.donor] = (s.npcRefined[cost.donor] || 0) + 1;
      }
      prunePool(cost.mode === 'semen' ? (s.cauldron.semenPool || []) : (s.cauldron.female || []));
      if (cost.mode === 'semen') {
        s.cauldron.semen = round1(Math.max(0, (Number(s.cauldron.semen) || 0) - REFINE_EACH));
      }
      s.cauldron.own = round1(Math.max(0, own - REFINE_EACH));
      return true;
    }
    if (cost.kind === 'alchemy') {
      var mode = cost.use === 'male' ? 'semen' : 'nectar';
      var a = cauldronPurity(s, mode, PILL_SOURCE_ML, PILL_OWN_ML);
      if (!a.ok) return false;
      takeFromGroup(a.group, PILL_SOURCE_ML);
      prunePool(mode === 'semen' ? (s.cauldron.semenPool || []) : (s.cauldron.female || []));
      if (mode === 'semen') {
        s.cauldron.semen = round1(Math.max(0, (Number(s.cauldron.semen) || 0) - PILL_SOURCE_ML));
      }
      s.cauldron.own = round1(Math.max(0, own - PILL_OWN_ML));
      return true;
    }
    return true;
  }

//__U84 tryRefine__
  function tryRefine(mode, donor) {
    var s = ensureState();
    if (!s.cauldron || !s.cauldron.unlocked) return false;
    if (cauldronBusy(s)) return false;
    if ((Number(s.essence) || 0) < CRAFT_ESSENCE_COST) {
      log('精华不足：炼化需要 ' + CRAFT_ESSENCE_COST + ' 精华。');
      return false;
    }
    s.essence -= CRAFT_ESSENCE_COST;
    var st = refineStatusOf(s, mode, donor);
    var now = gameHours();
    if (st.ready && st.unlearned && st.unlearned.length) {
      var hours = refineHoursFor(st.unlearned.length);
      var pair = st.pair;
      s.cauldron.job = {
        kind: 'refine', fake: false, mode: st.mode,
        startedHour: now, endHour: now + hours, tags: st.unlearned.slice(),
        cost: { kind: 'refine', mode: st.mode, pair: pair, donor: st.donor }
      };
      s.cauldron.refine = {
        mode: st.mode, startedHour: now, endHour: now + hours,
        hours: hours, tags: st.unlearned.slice(), pair: pair, donor: st.donor
      };
      log('炼化开始：' + st.donor + ' 的 ' + st.unlearned.length + ' 个 tag，' + pair + ' + ' + pair + ' ml，需 ' + hours + ' 小时。');
    } else {
      var h = fakeHours();
      s.cauldron.job = { kind: 'refine', fake: true, mode: st.mode, startedHour: now, endHour: now + h };
      s.cauldron.refine = { mode: st.mode, startedHour: now, endHour: now + h, hours: h, tags: [], pair: 0, fake: true };
      log('你把鼎封上，开始等。鼎里空空的，等也是白等。');
    }
    return true;
  }

//__U85 tryAlchemy__
  function tryAlchemy() {
    var s = ensureState();
    if (!s.cauldron || !s.cauldron.unlocked) return false;
    if (cauldronBusy(s)) return false;
    if ((Number(s.essence) || 0) < CRAFT_ESSENCE_COST) {
      log('精华不足：炼丹需要 ' + CRAFT_ESSENCE_COST + ' 精华。');
      return false;
    }
    s.essence -= CRAFT_ESSENCE_COST;
    var bps = (s.blueprints || []).filter(function (b) { return alchemyStatus(s, b).craftable; });
    var now = gameHours();
    var hours = alchemyHours();
    if (bps.length) {
      var bp = bps[0];
      var src = pillSourceFor(s, bp);
      var use = bp.use || pillUse(bp.cat);
      s.cauldron.job = {
        kind: 'alchemy', fake: false, startedHour: now, endHour: now + hours,
        bp: { cat: bp.cat, name: bp.name, use: use, donor: src ? src.donor : '未知' },
        cost: {
          kind: 'alchemy', own: PILL_OWN_ML, source: PILL_SOURCE_ML,
          donor: src ? src.donor : null, use: use
        }
      };
      s.cauldron.refine = {
        mode: 'alchemy', startedHour: now, endHour: now + hours,
        hours: hours, tags: [], pair: 0
      };
      log('炼丹开始：' + tagCatLabel(bp.cat) + '「' + bp.name + '」，需 ' + hours + ' 小时。');
    } else {
      var h = fakeHours();
      s.cauldron.job = { kind: 'alchemy', fake: true, startedHour: now, endHour: now + h };
      s.cauldron.refine = { mode: 'alchemy', startedHour: now, endHour: now + h, hours: h, tags: [], pair: 0, fake: true };
      log('你把鼎封上，开始等。也不知道在等什么。');
    }
    return true;
  }

//__U86 cauldronJobLeft__
  function cauldronJobLeft(s) {
    var j = s.cauldron && s.cauldron.job;
    if (!j) return 0;
    return Math.max(0, Math.round(j.endHour - gameHours()));
  }

//__U87 cauldronTick__
  function cauldronTick(s) {
    var j = s.cauldron && s.cauldron.job;
    if (!j || gameHours() < j.endHour) return;
    s.cauldron.job = null;
    s.cauldron.refine = null;
    if (j.fake) {
      addNeed(NEED.arousal, 100);
      log(pickLine(FAKE_LINES));
      wipeCauldronContents(s);
      return;
    }
    s.cauldron.result = {
      kind: j.kind, tags: j.tags || null, bp: j.bp || null, at: gameHours(),
      cost: j.cost || null
    };
    log('炼制结束，可以收取成果了。');
  }

//__U88 collectCauldronResult__
  function collectCauldronResult() {
    var s = ensureState();
    var r = s.cauldron && s.cauldron.result;
    if (!r) return false;
    /* 0.68.0：收取时才扣料；料不够就留着成果，补上再收。 */
    if (r.cost && !applyCauldronCost(s, r.cost)) {
      log('肉鼎里的料不够了，先补上再收取。');
      return false;
    }
    if (r.kind === 'refine') {
      (r.tags || []).forEach(function (t) { learnTag(s, t.cat, t.name, (t.from ? t.from + '（肉鼎）' : '肉鼎')); });
      s.cauldronLastLearned = { label: '炼化', text: (r.tags || []).map(function (t) { return t.name; }).join('、') };
      log(pickLine(REFINE_TAKE_LINES));
    } else if (r.bp) {
      var use = r.bp.use || pillUse(r.bp.cat);
      var n = 1 + Math.floor(Math.random() * 4) + nourishPillBonus();
      var made = 0;
      for (var i = 0; i < n; i++) {
        if (addPill(s, r.bp.cat, r.bp.name, r.bp.donor || '肉鼎', 'alchemy', use)) made++;
      }
      s.cauldronLastLearned = { label: '炼丹', text: r.bp.name + ' ×' + made };
      log(pickLine(ALCHEMY_TAKE_LINES) + '　（' + made + ' 颗）');
    }
    s.cauldron.result = null;
    addNeed(NEED.arousal, COLLECT_AROUSAL);
    subNeed(NEED.rest, COLLECT_ENERGY);
    return true;
  }

//__U89 learnTag__
  function learnTag(s, cat, name, from) {
    if (!name) return false;
    if (!s.learned) s.learned = { flavor: [], body: [], fx: [], semen: [] };
    var list = s.learned[cat];
    if (!list) return false;
    if (list.some(function (x) { return x.name === name; })) return false;
    list.push({ name: name, from: from || '未知' });
    unlockBlueprint(s, cat, name, from);
    /* 女性 tag 一学会就收进女性图鉴（解锁 = 在肉鼎炼化过带该 tag 的爱液）。
     * flavor / body 与男性共用分类名，所以要先确认这个名字确实属于女性图鉴。 */
    var ncat = NECTAR_LEARNED_CAT[cat];
    if (ncat && nectarCodexHas(ncat, name)) noteCodex(ncat, name);
    return true;
  }

//__U90 unlockBlueprint__
  function unlockBlueprint(s, cat, name, from, use) {
    use = use || pillUse(cat);
    if (!Array.isArray(s.blueprints)) s.blueprints = [];
    if (s.blueprints.some(function (b) {
      return b.cat === cat && b.name === name && (b.use || pillUse(b.cat)) === use;
    })) return false;
    s.blueprints.push({
      cat: cat, name: name, from: from || '未知',
      at: gameHours(), kind: 'tag', use: use, recipe: defaultRecipeFor(cat, use), made: 0
    });
    return true;
  }

//__U91 blueprintList__
  function blueprintList(s, cat) {
    var list = (s && Array.isArray(s.blueprints)) ? s.blueprints : [];
    if (!cat) return list.slice();
    return list.filter(function (b) { return b.cat === cat; });
  }

//__U92 ALCHEMY_MATS__
  var ALCHEMY_MATS = [
    { id: 'pcNectar', label: '主角爱液' },
    { id: 'nectar', label: '她的爱液' },
    { id: 'semen', label: '男方精液' }
  ];

//__U93 ALCHEMY_MAT_LABEL__
  var ALCHEMY_MAT_LABEL = { pcNectar: '主角爱液', nectar: '她的爱液', semen: '男方精液' };

//__U94 defaultRecipeFor__
  function defaultRecipeFor(cat, use) {
    use = use || pillUse(cat);
    return use === 'male'
      ? { pcNectar: PILL_OWN_ML, nectar: 0, semen: PILL_SOURCE_ML }
      : { pcNectar: PILL_OWN_ML, nectar: PILL_SOURCE_ML, semen: 0 };
  }

//__U95 recipeOf__
  function recipeOf(bp) {
    if (!bp) return null;
    if (!bp.recipe || typeof bp.recipe !== 'object') bp.recipe = defaultRecipeFor(bp.cat);
    ALCHEMY_MATS.forEach(function (m) {
      if (bp.recipe[m.id] == null) bp.recipe[m.id] = 0;
      bp.recipe[m.id] = Math.max(0, Math.min(20, Number(bp.recipe[m.id]) || 0));
    });
    return bp.recipe;
  }

//__U96 recipeTotal__
  function recipeTotal(rec) {
    if (!rec) return 0;
    return round1((Number(rec.pcNectar) || 0) + (Number(rec.nectar) || 0) + (Number(rec.semen) || 0));
  }

//__U97 PILL_SOURCE_ML__
  var PILL_SOURCE_ML = 10;

//__U98 PILL_OWN_ML__
  var PILL_OWN_ML = 1;

//__U99 entryHasTag__
  function entryHasTag(e, cat, name, use) {
    if (!e || !name) return false;
    if (use === 'male') {
      if (cat === 'flavor') return e.flavor === name;
      if (cat === 'body') return (e.bodyTags || []).indexOf(name) >= 0;
      if (cat === 'semen') return (e.semenTags || []).indexOf(name) >= 0;
      return false;
    }
    return e[cat] === name;
  }

//__U100 entryTagsOf__
  function entryTagsOf(e, use) {
    var out = [];
    if (!e) return out;
    if (use === 'male') {
      if (e.flavor) out.push({ cat: 'flavor', name: e.flavor });
      (e.bodyTags || []).forEach(function (n) { out.push({ cat: 'body', name: n }); });
      (e.semenTags || []).forEach(function (n) { out.push({ cat: 'semen', name: n }); });
      return out;
    }
    if (e.flavor) out.push({ cat: 'flavor', name: e.flavor });
    if (e.body) out.push({ cat: 'body', name: e.body });
    if (e.fx) out.push({ cat: 'fx', name: e.fx });
    return out;
  }

//__U101 pillPoolOf__
  function pillPoolOf(s, use) {
    return use === 'male' ? (s.cauldron.semenPool || []) : (s.cauldron.female || []);
  }

//__U102 pillSourceFor__
  function pillSourceFor(s, bp) {
    var use = bp.use || pillUse(bp.cat);
    var mode = use === 'male' ? 'semen' : 'nectar';
    var p = cauldronPurity(s, mode, PILL_SOURCE_ML, PILL_OWN_ML);
    if (!p.ok) return null;
    if (!entryHasTag(p.group.entries[0], bp.cat, bp.name, use)) return null;
    return { donor: p.group.donor, ml: PILL_SOURCE_ML };
  }

//__U103 takeFromDonor__
  function takeFromDonor(list, donor, ml) {
    var left = ml;
    for (var i = 0; i < list.length && left > 0.001; i++) {
      var e = list[i];
      if ((e.donor || '未知') !== donor) continue;
      var take = Math.min(left, Number(e.ml) || 0);
      e.ml = round1((Number(e.ml) || 0) - take);
      left = round1(left - take);
    }
    return round1(ml - left);
  }

//__U104 alchemyStatus__
  function alchemyStatus(s, bp) {
    var rec = recipeOf(bp);
    var need = recipeTotal(rec);
    var lack = [];
    if (!bp) return { craftable: false, reasons: ['没有蓝图'], rec: rec, total: 0, lack: [] };
    if (need <= 0) return { craftable: false, reasons: ['配方为空'], rec: rec, total: 0, lack: [] };
    if (need > CAULDRON_CAP) return { craftable: false, reasons: ['配方超过满鼎'], rec: rec, total: need, lack: [] };
    var use = bp.use || pillUse(bp.cat);
    var mode = use === 'male' ? 'semen' : 'nectar';
    var p = cauldronPurity(s, mode, PILL_SOURCE_ML, PILL_OWN_ML);
    if (!p.ok) {
      return {
        craftable: false,
        reasons: ['配方必须正好 ' + PILL_SOURCE_ML + ' ml 同一个人的液体 + ' +
          PILL_OWN_ML + ' ml 主角爱液，且另一条线不能有普通液体'],
        rec: rec, total: need, lack: []
      };
    }
    if (!entryHasTag(p.group.entries[0], bp.cat, bp.name, use)) {
      return {
        craftable: false,
        reasons: ['这一组液体没有「' + bp.name + '」'],
        rec: rec, total: need, lack: []
      };
    }
    var src = { donor: p.group.donor, ml: PILL_SOURCE_ML };
    return { craftable: true, reasons: [], rec: rec, total: need, lack: [], src: src };
  }

//__U105 craftPill__
  function craftPill(bp) {
    var s = ensureState();
    var st = alchemyStatus(s, bp);
    if (!st.craftable) return null;
    var rec = st.rec;
    var use = bp.use || pillUse(bp.cat);
    var src = st.src || pillSourceFor(s, bp);
    if (!src) return null;
    /* 0.76.0：炼制也消耗 10 精华（与肉鼎的尝试炼丹一致） */
    if ((Number(s.essence) || 0) < CRAFT_ESSENCE_COST) {
      log('精华不足：炼丹需要 ' + CRAFT_ESSENCE_COST + ' 精华。');
      return null;
    }
    s.essence -= CRAFT_ESSENCE_COST;

    s.cauldron.own = round1(Math.max(0, (Number(s.cauldron.own) || 0) - PILL_OWN_ML));
    if (use === 'male') {
      takeFromDonor(s.cauldron.semenPool || [], src.donor, PILL_SOURCE_ML);
      s.cauldron.semen = round1(Math.max(0, (Number(s.cauldron.semen) || 0) - PILL_SOURCE_ML));
    } else {
      takeFromDonor(s.cauldron.female || [], src.donor, PILL_SOURCE_ML);
    }

    /* 这个人的所有 tag（同一套类别）进随机池 */
    var pool = [];
    pillPoolOf(s, use).forEach(function (e) {
      if ((e.donor || '未知') !== src.donor) return;
      entryTagsOf(e, use).forEach(function (t) {
        if (!pool.some(function (x) { return x.cat === t.cat && x.name === t.name; })) pool.push(t);
      });
    });
    if (!pool.length) pool.push({ cat: bp.cat, name: bp.name });

    var n = 1 + Math.floor(Math.random() * 4);       /* 1–4 颗 */
    var made = [];
    for (var i = 0; i < n; i++) {
      var t = pool[Math.floor(Math.random() * pool.length)];
      var got = addPill(s, t.cat, t.name, src.donor, 'alchemy', use);
      if (got) made.push(got);
    }
    bp.made = (Number(bp.made) || 0) + made.length;
    log('炼丹成功：' + src.donor + ' 的 ' + PILL_SOURCE_ML + ' ml → ' + made.length + ' 颗丹药（' +
      made.map(function (x) { return tagCatLabel(x.cat) + '「' + x.name + '」'; }).join('、') + '）。');
    return made;
  }

//__U106 recipeText__
  function recipeText(rec) {
    return ALCHEMY_MATS.filter(function (m) { return Number(rec[m.id]) > 0; })
      .map(function (m) { return ALCHEMY_MAT_LABEL[m.id] + ' ' + rec[m.id] + ' ml'; })
      .join(' + ');
  }

//__U107 pillUse__
  function pillUse(cat) {
    return cat === 'semen' ? 'male' : 'female';
  }

//__U108 useLabel__
  function useLabel(use) {
    return use === 'male' ? '男用' : '女用';
  }

//__U109 addPill__
  function addPill(s, cat, name, from, src, use) {
    if (!Array.isArray(s.pills)) s.pills = [];
    if (s.pills.length >= PILL_CAP) {
      log('丹药已满（' + PILL_CAP + ' 颗）：先服用或送出去。');
      return null;
    }
    var id = 'p' + ((Number(s.pillSeq) || 0) + 1);
    s.pillSeq = (Number(s.pillSeq) || 0) + 1;
    var pill = {
      id: id, kind: 'tag', cat: cat, name: name, use: use || pillUse(cat),
      from: from || '未知', src: src || 'refine', at: gameHours()
    };
    s.pills.push(pill);
    return pill;
  }

//__U110 pillList__
  function pillList(s) {
    return (s && Array.isArray(s.pills)) ? s.pills : [];
  }

//__U111 pillGroups__
  function pillGroups(s) {
    var map = {}, out = [];
    pillList(s).forEach(function (p) {
      var key = (p.use || pillUse(p.cat)) + '|' + p.cat + '|' + p.name;
      if (!map[key]) {
        map[key] = {
          cat: p.cat, name: p.name, use: p.use || pillUse(p.cat),
          n: 0, ids: [], from: p.from, src: p.src
        };
        out.push(map[key]);
      }
      map[key].n++;
      map[key].ids.push(p.id);
    });
    return out;
  }

//__U112 eatPill__
  function eatPill(id) {
    var s = ensureState();
    var i = -1;
    pillList(s).some(function (p, k) { if (p.id === id) { i = k; return true; } return false; });
    if (i < 0) return false;
    var pill = s.pills[i];
    if ((pill.use || pillUse(pill.cat)) === 'male') {
      log('男用丹：主角吃不了，只能给男性 NPC。');
      return false;
    }
    var learned = learnTag(s, pill.cat, pill.name, pill.src === 'alchemy' ? '自炼丹药' : '炼化丹药');
    s.pills.splice(i, 1);
    if (s.pillPacked === pill.id) s.pillPacked = null;
    log(learned
      ? ('服下丹药：' + tagCatLabel(pill.cat) + '「' + pill.name + '」→ 赋相里已解锁。')
      : ('服下丹药：' + tagCatLabel(pill.cat) + '「' + pill.name + '」已经会了，只当补身体。'));
    return true;
  }

//__U113 pillGiveTargets__
  function pillGiveTargets(s, use) {
    use = use || 'female';
    var out = [];
    var pool = use === 'male' ? (s.npcSemen || {}) : (s.npcNectar || {});
    Object.keys(pool).forEach(function (n) {
      var p = pool[n];
      if (!p || p.blank) return;
      out.push(n);
    });
    return out;
  }

//__U114 canGivePill__
  function canGivePill(s, pill, npcName) {
    if (!pill) return '没有丹药';
    var use = pill.use || pillUse(pill.cat);
    var pool = use === 'male' ? (s.npcSemen || {}) : (s.npcNectar || {});
    if (!pool[npcName]) {
      return use === 'male' ? '男用丹只能给男性 NPC' : '女用丹只能给女性 NPC';
    }
    return '';
  }

//__U115 tagsOfNpc__
  function tagsOfNpc(p) {
    var out = [];
    if (p && p.flavor && p.flavor.name) out.push('flavor|' + p.flavor.name);
    getSpecials(p).forEach(function (t) { out.push((t.type || 'body') + '|' + t.name); });
    return out;
  }

//__U116 tagDefByUse__
  function tagDefByUse(cat, name, use) {
    var hit = function (list) {
      return (list || []).filter(function (x) { return x.name === name; })[0] || null;
    };
    if (use === 'female') {
      if (cat === 'flavor') return hit(NECTAR_FLAVORS) || flavorDef(name);
      if (cat === 'body') return hit(NECTAR_BODY) || tagDef(name);
      return hit(NECTAR_FX);
    }
    return tagDef(name) || (cat === 'flavor' ? flavorDef(name) : null);
  }

//__U117 npcHasTag__
  function npcHasTag(p, cat, name, use) {
    if (!p) return false;
    if (cat === 'flavor') return !!(p.flavor && p.flavor.name === name);
    return getSpecials(p).some(function (t) {
      if (t.name !== name) return false;
      if (use === 'female' && cat === 'fx') return t.type === 'nectar';
      return (t.type || 'body') === cat;
    });
  }

//__U118 givePill__
  function givePill(id, npcName) {
    var s = ensureState();
    var i = -1;
    pillList(s).some(function (p, k) { if (p.id === id) { i = k; return true; } return false; });
    if (i < 0) return false;
    var pill = s.pills[i];
    var why = canGivePill(s, pill, npcName);
    if (why) { log('赠予失败：' + why + '。'); return false; }
    var use = pill.use || pillUse(pill.cat);
    var p = (use === 'male' ? s.npcSemen : s.npcNectar)[npcName];
    if (npcHasTag(p, pill.cat, pill.name, use)) {
      log(npcName + ' 已经有「' + pill.name + '」了。');
      return false;
    }
    var def = tagDefByUse(pill.cat, pill.name, use);
    if (!def) { log('赠予失败：没有这个 tag。'); return false; }
    if (pill.cat === 'flavor') {
      p.flavor = use === 'female'
        ? { name: def.name, ring: def.ring || def.color }
        : def;
    } else {
      if (!Array.isArray(p.specials)) p.specials = [];
      /* 女性档案里爱液效果记成 type 'nectar'，和她的生成规则一致 */
      var t2 = (use === 'female' && pill.cat === 'fx') ? 'nectar' : (def.type || pill.cat);
      p.specials.push({ name: def.name, type: t2, from: '丹药' });
      p.special = p.specials[0];
    }
    s.pills.splice(i, 1);
    if (s.pillPacked === pill.id) s.pillPacked = null;
    log(npcName + ' 收下了「' + pill.name + '」' + useLabel(use) + '丹：' +
      tagCatLabel(pill.cat) + '已附到他/她身上。');
    return true;
  }

//__U119 advanceNectarTime__
  function advanceNectarTime(s, hours) {
    s = s || ensureState();
    var h = Number(hours) || 0;
    if (h > 0) {
      dryNectarBody(s, gameHours());
      pcNectarRecover(s, h);
    }
    if (s.cauldron.job) cauldronTick(s);
  }

//__U120 equipTag__
  function equipTag(cat, name) {
    var s = ensureState();
    if (!s.learned[cat] || !s.learned[cat].some(function (x) { return x.name === name; })) return false;
    if (cat === 'flavor') {
      s.loadout.flavor = (s.loadout.flavor === name) ? null : name;
      if (s.loadout.flavor) applyLoadoutInstant(s.loadout.flavor, s);
      return true;
    }
    var arr = s.loadout[cat];
    var i = arr.indexOf(name);
    if (i >= 0) arr.splice(i, 1);
    else { arr.push(name); applyLoadoutInstant(name, s); }
    markSuccubusLoadout(s);
    return true;
  }

//__U121 loadoutActive__
  function loadoutActive(cat, name) {
    var s = ensureState();
    return cat === 'flavor' ? s.loadout.flavor === name : s.loadout[cat].indexOf(name) >= 0;
  }

//__U122 PERCEPTION_SKILLS__
  var PERCEPTION_SKILLS = {    senseFlavor: { name: '风味感知', cost: 5, prereq: 'senseCapacity', cap: 10, bag: 1 },
    senseBody: { name: '体质感知', cost: 12, prereq: 'senseFlavor', cap: 20, bag: 2 },
    senseSemen: { name: '精液感知', cost: 24, prereq: 'senseBody', cap: 40, bag: 3 },
    certifier: { name: '认证官', cost: 30, prereq: 'senseSemen', cap: 40, bag: 3 }
  };

//__U123 unlockCapacitySense__
  function unlockCapacitySense() {
    var s = ensureState();
    if (s.skills.senseCapacity) return false;
    s.skills.senseCapacity = 1;
    log('容量感知已解锁：魅魔手记与容量信息开放。');
    return true;
  }

//__U124 requestPerception__
  function requestPerception(id) {
    var s = ensureState();
    var cfg = PERCEPTION_SKILLS[id];
    if (!cfg) return false;
    if (s.skills[id]) return false;
    if (dreamSlotBusy(s)) return false;
    if (s.skills[cfg.prereq] !== 1) return false;
    if (s.essenceCap < cfg.cap || s.bagStage < cfg.bag) return false;
    if (s.essence < cfg.cost) return false;
    s.essence -= cfg.cost;
    s.pendingPerception = { skill: id, cost: cfg.cost };
    log('已花费 ' + cfg.cost + ' 精华预约「' + cfg.name + '」梦：长睡 ≥' +
      nourishDreamMinutes() + ' 分钟后触发。');
    return true;
  }

//__U125 applyPerceptionDream__
  function applyPerceptionDream() {
    var s = ensureState();
    var id = s.perceptionDreamSkill;
    s.perceptionDreamSkill = null;
    s.pendingPerception = null;
    if (!id || !PERCEPTION_SKILLS[id]) return false;
    s.skills[id] = 1;
    log('感知升级：「' + PERCEPTION_SKILLS[id].name + '」已解锁。');
    return true;
  }

//__U126 dreamBodyPerception__
  function dreamBodyPerception(name) {
    name = name || '感知';
    return '' +
      '<p>梦里先是一口白瓷碗，水是温的，碗沿贴在下唇。</p>' +
      '<p>等舌尖泛起一点苦味，像嚼过一小截草根。</p>' +
      '<p>' + name + '被写在碗底，一笔一笔，你醒来后还记得那几笔的走向。</p>' +
      '<p class="ccc-ok">感知升级：' + name + '已解锁。</p>';
  }

//__U127 settlePendingUpgrade__
  function settlePendingUpgrade(s) {
    var p = s.pendingUpgrade;
    if (!p) return false;

    if (p.type === 'bag') {
      if (s.bagStage !== p.stage) {
        s.pendingUpgrade = null;
        log('袋腔预约已失效（袋档已变化）。');
        return false;
      }
      if (!bothBagsFull(s)) {
        log('长睡结算：双袋未满，袋腔升级预约保留。');
        return false;
      }
      if (p.phase !== 'ascend') {
        /* 第一阶段：饮尽双袋；不升级。 */
        consumeMl(totalBagMl(s));
        p.phase = 'ascend';
        syncBags(s);
        log('袋腔升级：双袋已饮尽。重新装满两袋后，再长睡进入升级梦。');
        return false;
      }
      /* 第二阶段：再次装满，进入真正的升级梦；升级时也清空双袋。 */
      consumeMl(totalBagMl(s));
      s.pendingUpgrade = null;
      s.upgradeDream = { kind: 'bag', stage: s.bagStage, skill: p.skill };
      s.upgradeKind = 'bag';
      applyUpgradeDream();
      s.dreamPending = 'upgrade';
      return true;
    }

    if (p.type === 'cap') {
      if (s.essenceCap !== p.cap) {
        s.pendingUpgrade = null;
        log('精华上限预约已失效（cap 已变化）。');
        return false;
      }
      if (s.bagStage < p.req || s.essence < s.essenceCap || !bothBagsFull(s)) {
        log('长睡结算：袋档 / 精华 / 双袋条件不足，cap 升级预约保留。');
        return false;
      }
      s.pendingUpgrade = null;
      s.upgradeDream = { kind: 'cap', cap: s.essenceCap, next: p.next };
      s.upgradeKind = 'cap';
      applyUpgradeDream();
      s.dreamPending = 'upgrade';
      return true;
    }

    /* 0.53.0：肉鼎预约——双袋满 + 长睡，直接长成。 */
    if (p.type === 'activeSkill') {
      if (!s.nourishBag.unlocked) {
        s.pendingUpgrade = null;
        log('「锁养」预约已失效：滋补袋前置不再满足。');
        return false;
      }
      s.pendingUpgrade = null;
      s.upgradeDream = { kind: 'activeSkill', id: p.id || 'nourishLock' };
      s.upgradeKind = 'activeSkill';
      applyUpgradeDream();
      s.dreamPending = 'upgrade';
      return true;
    }

    /* 0.53.0：肉鼎预约——双袋满 + 长睡，直接长成。 */
    if (p.type === 'cauldron') {
      if (!cauldronReady(s)) {
        s.pendingUpgrade = null;
        log('肉鼎预约已失效（前置技能不再满足）。');
        return false;
      }
      if (!bothBagsFull(s)) {
        log('长睡结算：双袋未满，肉鼎长成预约保留。');
        return false;
      }
      s.pendingUpgrade = null;
      s.upgradeDream = { kind: 'cauldron' };
      s.upgradeKind = 'cauldron';
      applyUpgradeDream();
      s.dreamPending = 'upgrade';
      return true;
    }
    return false;
  }

//__U128 transferTasteSide__
  function transferTasteSide(side, donor, amount, groupKey) {
    var s = ensureState();
    var bag = s.bags[side];
    if (!bag) return 0;
    var room = Math.max(0, s.taste.cap - s.taste.ml);
    var remaining = Math.min(amount == null ? Infinity : Math.max(0, Number(amount) || 0), room);
    var moved = 0;
    for (var i = 0; i < bag.donors.length && remaining > 0.0001; ) {
      var e = bag.donors[i];
      if (!entryMatchesGroup(e, donor, groupKey)) { i++; continue; }
      var take = Math.min(Number(e.ml) || 0, remaining);
      if (take <= 0) { i++; continue; }
      s.taste.pool.push({
        donor: e.donor, route: e.route, ml: take, at: e.at || gameHours(),
        flavor: e.flavor, special: e.special, specials: e.specials
      });
      e.ml = (Number(e.ml) || 0) - take;
      remaining -= take;
      moved += take;
      if (e.ml <= 0.0001) bag.donors.splice(i, 1);
      else i++;
    }
    syncBags(s);
    syncTaste();
    if (moved > 0) log('转入赏味袋：' + moved.toFixed(1) + ' ml。');
    return moved;
  }

//__U129 tasteCapOf__
  function tasteCapOf(s) {
    s = s || ensureState();
    return 10 + Math.max(0, Math.min(2, Number(s.bagUpgrades && s.bagUpgrades.taste) || 0)) * 5;
  }

//__U130 tasteCap__
  function tasteCap() {
    return tasteCapOf(ensureState());
  }

//__U131 nourishBagCapOf__
  function nourishBagCapOf(s) {
    s = s || ensureState();
    return 10 + Math.max(0, Math.min(2, Number(s.bagUpgrades && s.bagUpgrades.nourish) || 0)) * 5;
  }

//__U132 nourishBagSlotsOf__
  function nourishBagSlotsOf(s) {
    s = s || ensureState();
    return 3 + Math.max(0, Math.min(2, Number(s.bagUpgrades && s.bagUpgrades.nourish) || 0));
  }

//__U133 nourishBagTotal__
  function nourishBagTotal(s) {
    s = s || ensureState();
    return (s.nourishBag && Array.isArray(s.nourishBag.pool) ? s.nourishBag.pool : []).reduce(function (sum, e) {
      return sum + (Number(e.ml) || 0);
    }, 0);
  }

//__U134 syncNourishBag__
  function syncNourishBag(s) {    s = s || ensureState();
    if (!s.nourishBag) s.nourishBag = { unlocked: false, pool: [], ml: 0, cap: 10, slots: 3 };
    if (!Array.isArray(s.nourishBag.pool)) s.nourishBag.pool = [];
    s.nourishBag.cap = nourishBagCapOf(s);
    s.nourishBag.slots = nourishBagSlotsOf(s);
    s.nourishBag.ml = Math.round(s.nourishBag.pool.reduce(function (sum, e) {
      return sum + (Number(e.ml) || 0);
    }, 0) * 10) / 10;
    return s.nourishBag.ml;
  }

//__U135 normalizeSuccState__
  function normalizeSuccState(s) {
    LEARN_CATS.forEach(function (k) {
      if (!Array.isArray(s.learned[k])) s.learned[k] = [];
    });
    s.blueprints = s.blueprints.filter(function (b) {
      return b && b.name && LEARN_CATS.indexOf(b.cat) >= 0;
    });
    NOURISH_SKILLS.forEach(function (id) {
      var nv = Number(s.nourish[id]);
      if (!isFinite(nv)) nv = 0;
      s.nourish[id] = Math.max(0, Math.min(NOURISH_MAX, Math.floor(nv)));
    });
    if (!s.activeSkills || typeof s.activeSkills !== 'object') s.activeSkills = {};
    var al = s.activeSkills.nourishLock;
    if (!al || typeof al !== 'object') al = s.activeSkills.nourishLock = { unlocked: false, on: false };
    al.unlocked = !!al.unlocked;
    al.on = al.unlocked && !!al.on;
    /* 容量/外皮只有一个 stage；左右同步。 */
    s.taste.cap = tasteCapOf(s);
    syncNourishBag(s);
    syncBags(s);
    ensureStomachBag(s);
    migrateNectarFlavorNames(s);
  }

//__U136 COMPOSITE_FLAVORS__
  var COMPOSITE_FLAVORS = [];

//__U137 COMPOSITE_RATE__
  var COMPOSITE_RATE = 0.15;

//__U138 NEED__
  var NEED = {
    rest: 'Rest',
    relaxation: 'Relaxation',
    attention: 'Attention',
    food: 'Food',
    bladder: 'Bladder',
    hygiene: 'Hygiene',
    composure: 'Composure',
    release: 'Release',
    arousal: 'Arousal',
    satisfaction: 'Satisfaction',
    pain: 'Pain',
    humiliation: 'Humiliation',
    drunkenness: 'Drunkenness'
  };

//__U139 NEED_LABEL__
  var NEED_LABEL = {
    Rest: '精力', Relaxation: '放松', Attention: '被关注', Food: '饱食',
    Bladder: '膀胱', Hygiene: '清洁', Composure: '自控', Release: '情欲',
    Arousal: '性奋', Satisfaction: '满足', Pain: '疼痛', Humiliation: '羞耻',
    Drunkenness: '醉酒'
  };

//__U140 addNeed__
  function addNeed(key, amt) {
    try {
      if (!setup || !setup.Needs || typeof setup.Needs.increase_need !== 'function') return;
      setup.Needs.increase_need(key, amt);
    } catch (e) { console.error('[CCC] addNeed', e); }
  }

//__U141 subNeed__
  function subNeed(key, amt) {
    try {
      if (!setup || !setup.Needs || typeof setup.Needs.decrease_need !== 'function') return;
      setup.Needs.decrease_need(key, amt);
    } catch (e) { console.error('[CCC] subNeed', e); }
  }

//__U142 applyEffects__
  function applyEffects(effects) {
    /* v0.9.0：旧风味/体质/精液效果全部关闭，数据保留。 */
    return;
  }

//__U143 effectsText__
  function effectsText(effects) {
    if (!effects) return '';
    return Object.keys(effects).map(function (k) {
      var key = NEED[k] || k;
      var v = Number(effects[k]) || 0;
      return (NEED_LABEL[key] || key) + (v > 0 ? ' +' : ' ') + v;
    }).join(' · ');
  }

//__U144 NECTAR_TAG_TEXT__
  var NECTAR_TAG_TEXT = {
    '乳香': '开场：他兴奋 +200',
    '腥液': '他插入时：他兴奋 +100',
    '清唾': '他射精时：他满足 +250',
    '咸汗': '开场：他醉酒 +150',
    '春潮': '他插入时：你兴奋 +150',
    '湿软': '他插入时：你疼痛 −100',
    '体香': '他插入时：你羞辱 +120',
    '浓蜜': '你高潮时：他兴奋 +300',
    '回甘': '高潮后：你满足 +200',
    '暖宫': '高潮后：你疼痛 −150'
  };

//__U145 LOADOUT_EFFECTS__
  var LOADOUT_EFFECTS = {
    /* 风味：遭遇战里对男方施加（他的 fleeting_stats：兴奋 / 满足 / 疼痛 / 羞辱 / 醉酒） */
    '乳香': { mode: 'start', npcArousal: 200, text: '开场：他兴奋 +200（甜腻先把他撩起来）' },
    '腥液': { mode: 'insert', npcArousal: 100, text: '他每次插入：他兴奋 +100（腥味冲脑）' },
    '清唾': { mode: 'npcCum', npcSat: 250, text: '他每次射精：他满足 +250（余味让他餍足）' },
    '咸汗': { mode: 'start', npcDrunk: 150, text: '开场：他醉酒 +150（汗味里混着酒气）' },
    /* 体质：他做出某个行为时，反过来作用在你身上（PC needs 同五项） */
    '春潮': { mode: 'insert', stat: 'Arousal', amount: 150, text: '他插入时：你兴奋 +150' },
    '湿软': { mode: 'insert', stat: 'Pain', amount: -100, text: '他插入时：你疼痛 −100（更润滑）' },
    '体香': { mode: 'insert', stat: 'Humiliation', amount: 120, text: '他插入时：你羞辱 +120（气味冲得你发慌）' },
    /* 爱液效果：你高潮时结算 */
    '浓蜜': { mode: 'orgasm', npcArousal: 300, text: '你高潮时：他兴奋 +300（你夹得他也快了）' },
    '回甘': { mode: 'orgasm', stat: 'Satisfaction', amount: 200, text: '高潮后：你满足 +200' },
    '暖宫': { mode: 'orgasm', stat: 'Pain', amount: -150, text: '高潮后：你疼痛 −150（暖意把酸痛化开）' }
  };

//__U146 loadoutNames__
  function loadoutNames() {
    var s = ensureState();
    var out = [];
    if (s.loadout && s.loadout.flavor) out.push(s.loadout.flavor);
    ((s.loadout && s.loadout.body) || []).forEach(function (n) { out.push(n); });
    ((s.loadout && s.loadout.fx) || []).forEach(function (n) { out.push(n); });
    return out;
  }

//__U147 encounterPartner__
  function encounterPartner() {
    var enc = V() && V().encounter;
    if (!enc || typeof enc.partners !== 'function') return null;
    var list = enc.partners() || [];
    return list[0] || null;
  }

//__U148 npcStatCall__
  function npcStatCall(fn, value) {
    var p = encounterPartner();
    if (!p || typeof p[fn] !== 'function') return;
    p[fn](value);
  }

//__U148a donorStatCall__
  function donorStatCall(donor, fn, value) {
    try {
      if (donor && typeof donor[fn] === 'function') { donor[fn](value); return; }
    } catch (e) { }
    try {
      var name = donor && (donor.person || donor.name) || (typeof donor === 'string' ? donor : '');
      var v = V() || {};
      for (var i = 1; i <= 8; i++) {
        var p = v['partner' + i];
        if (p && (p.person || p.name) === name && typeof p[fn] === 'function') { p[fn](value); return; }
      }
      npcStatCall(fn, value);
    } catch (e2) { }
  }

//__U149 fireLoadout__
  function fireLoadout(mode) {
    loadoutNames().forEach(function (name) {
      var fx = LOADOUT_EFFECTS[name];
      if (!fx || fx.mode !== mode) return;
      if (fx.npcArousal) npcStatCall('add_arousal', fx.npcArousal);
      if (fx.npcSat) npcStatCall('add_satisfaction', fx.npcSat);
      if (fx.npcPain) npcStatCall('add_pain', fx.npcPain);
      if (fx.npcHum) npcStatCall('add_humiliation', fx.npcHum);
      if (fx.npcDrunk) npcStatCall('add_drunkenness', fx.npcDrunk);
      if (fx.stat && fx.amount) applyTagStat(fx.stat, fx.amount);
    });
  }

//__U150 loadoutScentBonus__
  function loadoutScentBonus() {
    return loadoutNames().some(function (name) {
      var fx = LOADOUT_EFFECTS[name];
      return !!(fx && fx.mode === 'scent');
    }) ? 1 : 0;
  }

//__U151 loadoutCollectRate__
  function loadoutCollectRate() {
    var rate = 0;
    loadoutNames().forEach(function (name) {
      var fx = LOADOUT_EFFECTS[name];
      if (fx && fx.mode === 'collect') rate += Number(fx.rate) || 0;
    });
    return rate;
  }

//__U152 applyLoadoutInstant__
  function applyLoadoutInstant(name, s) {
    var fx = LOADOUT_EFFECTS[name];
    if (!fx || fx.mode !== 'instant') return;
    s.loadoutOnce = s.loadoutOnce || {};
    if (s.loadoutOnce[name]) return;
    s.loadoutOnce[name] = 1;
    if (fx.stat && fx.amount) applyTagStat(fx.stat, fx.amount);
  }

//__U153 NECTAR_RENAME_V1__
  var NECTAR_RENAME_V1 = { '蜜桃': '乳香', '海盐': '腥液', '青竹': '清唾', '焦糖': '咸汗' };

//__U154 migrateNectarFlavorNames__
  function migrateNectarFlavorNames(s) {
    if (s.nectarRenamedV1) return;
    s.nectarRenamedV1 = true;
    function map(n) { return NECTAR_RENAME_V1[n] || n; }
    var pools = [];
    try {
      pools.push(s.bags.L.donors, s.bags.R.donors, s.taste.pool,
        s.ovaries.L.donors, s.ovaries.R.donors, s.nourishBag.pool,
        s.nectarBody, (s.cauldron && s.cauldron.female) || []);
    } catch (e) { }
    pools.forEach(function (arr) {
      if (!Array.isArray(arr)) return;
      arr.forEach(function (e) { if (e && typeof e.flavor === 'string') e.flavor = map(e.flavor); });
    });
    if (s.learned && Array.isArray(s.learned.flavor)) {
      s.learned.flavor.forEach(function (x) { if (x && typeof x.name === 'string') x.name = map(x.name); });
    }
    if (s.loadout && typeof s.loadout.flavor === 'string') s.loadout.flavor = map(s.loadout.flavor);
    if (s.loadoutOnce && typeof s.loadoutOnce === 'object') {
      var once = {};
      Object.keys(s.loadoutOnce).forEach(function (k) { once[map(k)] = s.loadoutOnce[k]; });
      s.loadoutOnce = once;
    }
    if (s.tastedFlavors && typeof s.tastedFlavors === 'object') {
      var tasted = {};
      Object.keys(s.tastedFlavors).forEach(function (k) { tasted[map(k)] = s.tastedFlavors[k]; });
      s.tastedFlavors = tasted;
    }
    if (s.lastTaste && typeof s.lastTaste.flavor === 'string') s.lastTaste.flavor = map(s.lastTaste.flavor);
  }

//__U155 nectarAllTags__
  function nectarAllTags() {
    return NECTAR_FLAVORS.concat(NECTAR_BODY, NECTAR_FX);
  }

//__U156 nectarDef__
  function nectarDef(name) {
    var all = nectarAllTags();
    for (var i = 0; i < all.length; i++) if (all[i].name === name) return all[i];
    return null;
  }

//__U157 nectarTagText__
  function nectarTagText(name) {
    return NECTAR_TAG_TEXT[name] || '';
  }

//__U158 nectarRingColor__
  function nectarRingColor(name) {
    var d = nectarDef(name);
    return (d && d.ring) || '#c9a7ff';
  }

//__U159 isNectarTag__
  function isNectarTag(name) {
    return !!nectarDef(name);
  }

//__U160 TAG_EFFECTS__
  var TAG_EFFECTS = {
    /* 风味：他射精后 */
    '乳腥': { trigger: 'npcCum', fx: [{ stat: 'Satisfaction', amount: 150 }], text: '他射精后：你满足 +150' },
    '麝膻': { trigger: 'npcCum', fx: [{ stat: 'Arousal', amount: 180 }], text: '他射精后：你兴奋 +180' },
    '栗香': { trigger: 'npcCum', fx: [{ stat: 'Drunkenness', amount: 120 }], text: '他射精后：你醉酒 +120' },
    '铁锈': { trigger: 'npcCum', fx: [{ stat: 'Pain', amount: 100 }], text: '他射精后：你疼痛 +100' },
    '潮咸': { trigger: 'npcCum', fx: [{ stat: 'Humiliation', amount: 120 }], text: '他射精后：你羞辱 +120' },
    '酸酵': { trigger: 'npcCum', fx: [{ stat: 'Arousal', amount: 150 }], text: '他射精后：你兴奋 +150' },
    '甜腻': { trigger: 'npcCum', fx: [{ stat: 'Satisfaction', amount: 150 }], text: '他射精后：你满足 +150' },
    '涩舌': { trigger: 'npcCum', fx: [{ stat: 'Humiliation', amount: 100 }], text: '他射精后：你羞辱 +100' },
    '蜜蜡': { trigger: 'npcCum', fx: [{ stat: 'Satisfaction', amount: 120 }], text: '他射精后：你满足 +120' },
    '药苦': { trigger: 'npcCum', fx: [{ stat: 'Pain', amount: -120 }], text: '他射精后：你疼痛 −120' },
    '烟熏': { trigger: 'npcCum', fx: [{ stat: 'Drunkenness', amount: 150 }], text: '他射精后：你醉酒 +150' },
    '土腥': { trigger: 'npcCum', fx: [{ stat: 'Humiliation', amount: 150 }], text: '他射精后：你羞辱 +150' },
    '汗甜': { trigger: 'npcCum', fx: [{ stat: 'Arousal', amount: 120 }], text: '他射精后：你兴奋 +120' },
    '酒酵': { trigger: 'npcCum', fx: [{ stat: 'Drunkenness', amount: 180 }], text: '他射精后：你醉酒 +180' },
    /* 体质：他的行为 */
    '体热': { trigger: 'start', fx: [{ stat: 'Arousal', amount: 150 }], text: '遭遇开场：你兴奋 +150' },
    '肌紧': { trigger: 'insert', fx: [{ stat: 'Pain', amount: 120 }], text: '他插入时：你疼痛 +120' },
    '痛觉敏': { trigger: 'pain', fx: [{ stat: 'Pain', amount: 100 }, { stat: 'Humiliation', amount: 80 }], text: '他弄疼你时：你疼痛 +100、羞辱 +80' },
    '易沾': { trigger: 'external', fx: [{ stat: 'Humiliation', amount: 150 }], text: '他外射时：你羞辱 +150' },
    '深宫直送': { trigger: 'npcCum', fx: [{ stat: 'Pain', amount: 120 }, { stat: 'Arousal', amount: 80 }], text: '他内射时：你疼痛 +120、兴奋 +80' },
    '直灌赏味袋': { trigger: 'npcCum', fx: [{ stat: 'Humiliation', amount: 150 }, { stat: 'Satisfaction', amount: 100 }], text: '他内射直灌时：你羞辱 +150、满足 +100' },
    '绝顶贡礼': { trigger: 'orgasm', essence: 5, fx: [{ stat: 'Satisfaction', amount: 200 }], text: '一起高潮时：你满足 +200、精华 +5' },
    '余韵烙印': { trigger: 'npcCum', afterglowHours: 2, fx: [{ stat: 'Arousal', amount: 100 }, { stat: 'Pain', amount: -100 }], text: '他射精后：你兴奋 +100、疼痛 −100，余韵 2 小时' },
    /* 精液效果：他射精后 */
    '浓精': { trigger: 'npcCum', fx: [{ stat: 'Satisfaction', amount: 180 }], text: '他射精后：你满足 +180' },
    '溢满反哺': { trigger: 'npcCum', fx: [{ stat: 'Satisfaction', amount: 120 }, { stat: 'Arousal', amount: 80 }], text: '他射精后：你满足 +120、兴奋 +80' },
    '淫浸': { trigger: 'npcCum', fx: [{ stat: 'Arousal', amount: 150 }], text: '他射精后：你兴奋 +150' },
    '暖流': { trigger: 'npcCum', fx: [{ stat: 'Arousal', amount: 100 }, { stat: 'Satisfaction', amount: 100 }], text: '他射精后：你兴奋 +100、满足 +100' },
    '润袋': { trigger: 'npcCum', fx: [{ stat: 'Pain', amount: -120 }], text: '他射精后：你疼痛 −120' },
    '润养': { trigger: 'npcCum', fx: [{ stat: 'Satisfaction', amount: 150 }, { stat: 'Pain', amount: -80 }], text: '他射精后：你满足 +150、疼痛 −80' }
  };

//__U161 applyMaleTag__
  function applyMaleTag(name) {
    var e = TAG_EFFECTS[name];
    if (!e) return;
    (e.fx || []).forEach(function (x) { applyTagStat(x.stat, x.amount); });
    if (e.essence) {
      var st = ensureState();
      st.essence = Math.min(st.essenceCap, Math.round((Number(st.essence) || 0) + (Number(e.essence) || 0)));
    }
    if (e.afterglowHours) ensureState().afterglowUntil = gameHours() + e.afterglowHours;
    try { log('「' + name + '」：' + e.text + '。'); } catch (err) { }
  }

//__U162 fireMaleCum__
  function fireMaleCum(profile, opts) {
    opts = opts || {};
    if (!profile) return;
    var fl = profile.flavor;
    var flName = fl && (fl.name || (typeof fl === 'string' ? fl : ''));
    if (flName) applyMaleTag(flName);
    getSpecials(profile).forEach(function (tag) {
      var e = TAG_EFFECTS[tag.name];
      if (!e || e.trigger !== 'npcCum') return;
      if (tag.name === '深宫直送' && !opts.direct) return;
      if (tag.name === '直灌赏味袋' && !opts.palate) return;
      applyMaleTag(tag.name);
    });
  }

//__U163 tagEffectOf__
  function tagEffectOf(name) {
    return TAG_EFFECTS[name] || null;
  }

//__U164 applyTagStat__
  function applyTagStat(stat, amount) {
    if (!stat || !amount) return;
    if (amount > 0) addNeed(stat, amount);
    else subNeed(stat, -amount);
  }

//__U165 tagEffectText__
  function tagEffectText(name) {
    var fx = tagEffectOf(name);
    return fx ? fx.text : '';
  }

//__U166 entrySpecialNames__
  function entrySpecialNames(e) {
    if (!e) return [];
    var arr = [];
    if (Array.isArray(e.specials)) arr = e.specials;
    else if (e.special) arr = [e.special];
    return arr.map(function (x) {
      return typeof x === 'string' ? x : (x && x.name ? x.name : '');
    }).filter(Boolean);
  }

//__U167 hasSpecial__
  function hasSpecial(p, name) {
    return getSpecials(p).some(function (x) { return x.name === name; });
  }

//__U168 npcStat__
  function npcStat(name) {
    var s = ensureState();
    if (!name) return null;
    if (!s.npcStats[name]) {
      s.npcStats[name] = {
        ml: 0, shots: 0, best: 0, tasted: 0,
        certified: false, certifiedDay: null,
        flavor: null, body: null, semen: null
      };
    }
    return s.npcStats[name];
  }

//__U169 snapshotTags__
  function snapshotTags(stat, profile) {
    if (!stat || !profile) return;
    if (!stat.flavor && profile.flavor) stat.flavor = profile.flavor.name;
    getSpecials(profile).forEach(function (st) {
      if (st.type === 'semen') { if (!stat.semen) stat.semen = st.name; }
      else if (!stat.body) stat.body = st.name;
    });
  }

//__U170 noteNpcShot__
  function noteNpcShot(name, shot, profile) {
    var st = npcStat(name);
    if (!st) return;
    st.shots = (st.shots || 0) + 1;
    st.best = Math.max(st.best || 0, Math.round((Number(shot) || 0) * 10) / 10);
    snapshotTags(st, profile);
  }

//__U171 noteNpcMl__
  function noteNpcMl(name, ml) {
    var st = npcStat(name);
    if (!st) return;
    st.ml = Math.round(((st.ml || 0) + (Number(ml) || 0)) * 10) / 10;
  }

//__U172 noteNpcTasted__
  function noteNpcTasted(name) {
    var st = npcStat(name);
    if (!st) return;
    st.tasted = (st.tasted || 0) + 1;
  }

//__U173 is3CCandidate__
  function is3CCandidate(profile) {
    if (!profile) return false;
    var hasFlavor = !!(profile.flavor && profile.flavor.name);
    var hasBody = false;
    var hasSemen = false;
    getSpecials(profile).forEach(function (st) {
      if (st.type === 'semen') hasSemen = true;
      else hasBody = true;
    });
    return hasFlavor && hasBody && hasSemen;
  }

//__U174 isCertified__
  function isCertified(name) {
    var s = ensureState();
    return !!(s.npcStats && s.npcStats[name] && s.npcStats[name].certified);
  }

//__U175 certifyNpc__
  function certifyNpc(name) {
    var s = ensureState();
    if (!s.skills.certifier) {
      log('需要先学会「认证官」。');
      return false;
    }
    var p = npcProfile(name);
    if (!p) return false;
    if (!is3CCandidate(p)) {
      log(name + ' 不满足 3C：风味 / 体质 / 精液效果缺一不可。');
      return false;
    }
    var st = npcStat(name);
    if (!st.tasted) {
      log('还没亲口尝过 ' + name + '，不能盖章。');
      return false;
    }
    if (st.certified) {
      log(name + ' 已经盖过 3C 章了。');
      return false;
    }
    st.certified = true;
    st.certifiedDay = V().gameday || 0;
    log('3C 认证：' + name + ' —— Cuisine · Constitution · Cum，三样齐全，盖章。');
    return true;
  }

//__U176 hasRefinedNectar__
  function hasRefinedNectar(name) {
    var s = ensureState();
    return !!(s.npcRefined && s.npcRefined[name]);
  }

//__U177 certifyNpcFemale__
  function certifyNpcFemale(name) {
    var s = ensureState();
    if (!s.skills.certifier) {
      log('需要先学会「认证官」。');
      return false;
    }
    var p = npcFemaleProfile(name);
    if (!p) return false;
    if (!is3NCandidate(p)) {
      log(name + ' 不满足 3C：风味 / 体质 / 爱液效果缺一不可。');
      return false;
    }
    if (!hasRefinedNectar(name)) {
      log('还没在肉鼎里炼化过 ' + name + ' 的爱液，不能盖章。');
      return false;
    }
    var st = npcStat(name);
    if (st.certified) {
      log(name + ' 已经盖过 3C 章了。');
      return false;
    }
    st.certified = true;
    st.certifiedDay = V().gameday || 0;
    log('3C 认证：' + name + ' —— Cuisine · Constitution · ' + CERT_C_WORD + '，盖章。');
    return true;
  }

//__U178 revokeCertification__
  function revokeCertification(name) {
    var s = ensureState();
    var st = s.npcStats && s.npcStats[name];
    if (!st || !st.certified) {
      log(name + ' 还没盖过章。');
      return false;
    }
    st.certified = false;
    st.certifiedDay = null;
    log('撤销 3C 认证：' + name + ' 的章被收回。');
    return true;
  }

//__U179 collectStoredTagCandidates__
  function collectStoredTagCandidates(s) {
    s = s || ensureState();
    var out = [];

    /* 视觉用：每个容器只认 ml 最大的那个人，收集他所有有粒子视觉的 tag。 */
    function pickOneDonor(entries, where) {
      var map = {};
      (entries || []).forEach(function (e) {
        var names = [];
        if (e.flavor && TAG_FX[e.flavor]) names.push(e.flavor);
        entrySpecialNames(e).forEach(function (n) { if (TAG_FX[n]) names.push(n); });
        if (!names.length) return;
        var key = e.donor || '?';
        if (!map[key]) map[key] = { donor: key, ml: 0, at: Number(e.at) || 0, tags: [] };
        map[key].ml += Number(e.ml) || 0;
        map[key].at = Math.min(map[key].at, Number(e.at) || 0);
        names.forEach(function (n) { if (map[key].tags.indexOf(n) < 0) map[key].tags.push(n); });
      });
      var arr = Object.keys(map).map(function (k) { return map[k]; });
      arr.sort(function (a, b) {
        if (Math.abs(b.ml - a.ml) > 0.0001) return b.ml - a.ml;
        return (a.at || 0) - (b.at || 0);
      });
      var top = arr[0];
      if (!top) return;
      top.tags.forEach(function (n) { out.push({ name: n, ml: top.ml, at: top.at, donor: top.donor, where: where }); });
    }

    pickOneDonor(s.bags.L.donors, 'bagL');
    pickOneDonor(s.bags.R.donors, 'bagR');
    pickOneDonor(s.taste.pool, 'taste');
    pickOneDonor(s.ovaries.L.donors, 'ovL');
    pickOneDonor(s.ovaries.R.donors, 'ovR');
    pickOneDonor((s.nourishBag && s.nourishBag.pool) || [], 'nbag');

    return out;
  }

//__U180 processTagBuffs__
  function processTagBuffs() {
    /* 0.75.31：存放型 / 每小时 tag 数值全部关闭，只保留视觉。 */
    try {
      var s = ensureState();
      var now = gameHours();
      if (s.lastTagTick == null) s.lastTagTick = now;
      else if (now > s.lastTagTick) s.lastTagTick = now;
      s.tasteBuffs = [];
      return 0;
    } catch (e) { return 0; }
  }

//__U181 applyTasteTag__
  function applyTasteTag(flavorName, donor) {
    /* 0.75.31：风味改为「他射精后」结算，品尝不再给数值。 */
    return;
  }

//__U182 overflowEssence__
  function overflowEssence(wasted, profiles) {
    if (!wasted || wasted <= 0) return 0;
    var s = ensureState();
    var factor = nourishOverflowRate();
    if (factor <= 0) return 0;
    var gain = Math.round(wasted * effectiveConversionRate() * factor);
    gain = Math.min(gain, Math.max(0, s.essenceCap - s.essence));
    if (gain > 0) {
      s.essence += gain;
      log('厨艺回炉：溢出 ' + wasted.toFixed(1) + ' ml，转化 ' + gain + ' 精华。');
    }
    return gain;
  }

//__U183 applySoak__
  function applySoak() {
    return processTagBuffs();
  }

//__U184 removeOneCum__
  function removeOneCum(loc, donorName) {
    var pc = V().pc;
    if (!pc || !pc.cum_covering || !pc.cum_covering[loc]) return;
    var raw = pc.cum_covering[loc];
    if (Array.isArray(raw)) {
      var idx = raw.lastIndexOf(donorName);
      if (idx >= 0) raw.splice(idx, 1);
      if (raw.length === 0) delete pc.cum_covering[loc];
    } else {
      delete pc.cum_covering[loc];
    }
  }

//__U185 npcCardProfile__
  function npcCardProfile(name) {
    if (isStrictFemale(name)) return npcFemaleProfile(name);
    return npcProfile(name);
  }

//__U186 RECOVER_TICK_HOURS__
  var RECOVER_TICK_HOURS = 2;

//__U187 RECOVER_TICK_MAX__
  var RECOVER_TICK_MAX = 36;

//__U188 recoverNpc__
  function recoverNpc(profile) {
    if (!profile) return;
    var now = gameHours();
    if (profile.lastRecoverHour == null) {
      profile.lastRecoverHour = now;
      if (profile.lastDay == null) profile.lastDay = V().gameday || 0;
      return;
    }
    var ticks = Math.floor((now - profile.lastRecoverHour) / RECOVER_TICK_HOURS);
    if (!(ticks > 0)) return;
    if (ticks > RECOVER_TICK_MAX) {
      profile.lastRecoverHour = now - RECOVER_TICK_MAX * RECOVER_TICK_HOURS;
      ticks = RECOVER_TICK_MAX;
    }
    for (var i = 0; i < ticks; i++) {
      profile.lastRecoverHour += RECOVER_TICK_HOURS;
      if (Number(profile.cur) < Number(profile.cap)) {
        var add = 1 + State.random() * 2;                 // 1.0 – 3.0
        add = Math.round(add * 10) / 10;
        profile.cur = Math.min(profile.cap, Math.round((Number(profile.cur) + add) * 10) / 10);
      }
    }
    profile.lastDay = V().gameday || 0;
  }

//__U189 nextNpcShot__
  function nextNpcShot(profile, bonusMl) {
    recoverNpc(profile);
    if (!profile || profile.cur <= 0.05) return 0;
    var ratio = profile.cur / profile.cap;
    var frac = ratio > 0.8 ? 0.40 : ratio > 0.55 ? 0.25 : ratio > 0.35 ? 0.15 : ratio > 0.20 ? 0.10 : ratio > 0.08 ? 0.06 : 0.04;
    var shot = profile.cap * frac * (0.85 + State.random() * 0.30);
    // 魅力滋养：射精量 +5% / +10% / +15%。
    shot *= nourishNpcShotMul();
    // 滋养：按落点 / 最后一个 act 给这一发加 ml。
    shot += Math.max(0, Number(bonusMl) || 0);
    shot = Math.min(profile.cur, shot);
    shot = Math.round(shot * 10) / 10;
    profile.cur = Math.max(0, Math.round((profile.cur - shot) * 10) / 10);
    profile.lastShot = shot;
    profile.shots++;
    noteNpcShot(profile.name, shot, profile);
    return shot;
  }

//__U190 storePalateDirect__
  function storePalateDirect(loc, donor, ml, profile) {
    var s = ensureState();
    if (!s.skills.taste) return 0;
    var room = Math.max(0, s.taste.cap - s.taste.ml);
    var into = Math.round(Math.min(room, ml) * 100) / 100;
    if (into > 0) {
      s.taste.pool.push({
        donor: donor || '未知',
        route: loc || 'vagina',
        ml: into,
        flavor: profile && profile.flavor ? profile.flavor.name : null,
        special: profile && profile.special ? profile.special.name : null,
        specials: profile ? getSpecials(profile).map(function (x) { return x.name; }) : []
      });
      syncTaste();
      noteNpcMl(donor || '未知', into);
      if (profile) profile.harvested = true;
    }
    var wasted = round1(ml - into);
    if (wasted > 0.05) log('赏味袋装不下，浪费 ' + wasted + ' ml。');
    removeOneCum(loc, donor);
    return into;
  }

//__U191 addDeposit__
  function addDeposit(loc, donor, ml, profile) {
    var s = ensureState();
    if (!s.deposits[loc]) s.deposits[loc] = [];
    s.deposits[loc].push({
      donor: donor || '未知',
      ml: ml,
      flavor: profile && profile.flavor ? profile.flavor.name : null,
      special: profile && profile.special ? profile.special.name : null,
      specials: profile ? getSpecials(profile).map(function (x) { return x.name; }) : []
    });
    noteNpcMl(donor || '未知', ml);
  }

//__U192 depositMl__
  function depositMl(loc) {
    var s = ensureState();
    var arr = s.deposits[loc] || [];
    return arr.reduce(function (sum, e) { return sum + (Number(e.ml) || 0); }, 0);
  }

//__U193 clearDeposits__
  function clearDeposits(loc) {
    var s = ensureState();
    s.deposits[loc] = [];
  }

//__U194 effectiveConversionRate__
  function effectiveConversionRate() {
    var s = ensureState();
    var rate = s.conversionRate;
    if (s.afterglowUntil && gameHours() < s.afterglowUntil) rate += 1;
    return rate;
  }

//__U195 NOURISH_GROUPS__
  var NOURISH_GROUPS = [
    { id: 'parts', label: '部位', skills: ['Hand', 'Oral', 'Vaginal', 'Anal', 'Foot', 'Breasts', 'Thigh', 'Butt', 'Face'] },
    { id: 'body', label: '身体', skills: ['Physical', 'Charisma', 'Dancing'] },
    { id: 'mind', label: '学识', skills: ['Intellectual', 'Studying', 'Willpower'] },
    { id: 'craft', label: '技艺', skills: ['Sexual Knowledge', 'Cooking'] }
  ];

//__U196 NOURISH_SKILLS__
  var NOURISH_SKILLS = [];

//__U197 TECH_COSTS__
  var TECH_COSTS = [5, 10, 20];

//__U198 TECH_BRANCHES__
  var TECH_BRANCHES = [
    {
      id: 'rhythm', name: '节奏',
      effects: [
        '本场阴茎接触过 ≥3 种部位：男射时满足 +30（每场一次）',
        '本场 ≥4 种部位：第一次男射 +1 ml',
        '本场 ≥5 种部位：男射后你回 1 体力（每场一次）'
      ]
    },
    {
      id: 'pressure', name: '压制',
      effects: [
        '男方体力 ≤50%：男射时满足 +50',
        '男方体力 ≤30%：下一次高潮消耗 −1（最低 2）',
        '男方力竭：你回 1 体力，且本场男射后他多扣 1 体力（每场一次）'
      ]
    },
    {
      id: 'aftercare', name: '余韵',
      effects: [
        '遭遇结束且你高潮过：满足 +50',
        '你本场高潮 ≥2 次：下一场遭遇开始 +1 体力',
        '你高潮过：下一场第一次男射 +1 ml'
      ]
    },
    {
      id: 'aftertaste', name: '回味',
      effects: [
        '品鉴后记录该捐赠者 12 小时回味；品鉴满足 +10',
        '回味期间遇到同一人：第一次男射 +1 ml',
        '风味匹配：男射时满足 +100'
      ]
    },
    {
      id: 'scent', name: '体香',
      effects: [
        '体质感知后记录该捐赠者体香（图鉴）',
        '遇到已知体香：第一次男射时他性欲 +10',
        '已知体香：第一次男射 +1 ml'
      ]
    }
  ];

//__U199 techLevel__
  function techLevel(id) {
    return ensureState().techniques[id] || 0;
  }

//__U200 techGate__
  function techGate(id, tier) {
    var s = ensureState();
    if (id === 'rhythm') {
      if (tier === 1) return s.skills.senseFlavor ? '' : '需风味感知';
      if (tier === 2) return (s.skills.senseBody && s.bagStage >= 2) ? '' : '需体质感知 + 袋档 2';
      return (s.skills.senseSemen && s.bagStage >= 3) ? '' : '需精液感知 + 袋档 3';
    }
    if (id === 'pressure') {
      if (tier === 1) return nourishLevel('Physical') >= 2 ? '' : '需身体素质 2';
      if (tier === 2) return nourishLevel('Physical') >= 3 ? '' : '需身体素质 3';
      return (s.essenceCap >= 60 && s.bagStage >= 3) ? '' : '需 cap 60 + 袋档 3';
    }
    if (id === 'aftercare') {
      if (tier === 1) return s.skills.senseCapacity ? '' : '需容量感知';
      if (tier === 2) return s.skills.senseBody ? '' : '需体质感知';
      return s.skills.senseSemen ? '' : '需精液感知';
    }
    if (id === 'aftertaste') {
      if (tier === 1) return s.skills.senseFlavor ? '' : '需风味感知';
      if (tier === 2) return s.skills.senseBody ? '' : '需体质感知';
      return s.skills.senseSemen ? '' : '需精液感知';
    }
    if (id === 'scent') {
      if (tier === 1) return s.skills.senseBody ? '' : '需体质感知';
      if (tier === 2) return s.skills.senseSemen ? '' : '需精液感知';
      return s.essenceCap >= 60 ? '' : '需 cap 60';
    }
    return '未知分支';
  }

//__U201 techReady__
  function techReady(id) {
    var lv = techLevel(id);
    if (lv >= 3) return false;
    if (techGate(id, lv + 1)) return false;
    return ensureState().essence >= TECH_COSTS[lv];
  }

//__U202 unlockTechnique__
  function unlockTechnique(id) {
    var s = ensureState();
    var lv = techLevel(id);
    if (lv >= 3) return false;
    if (techGate(id, lv + 1)) return false;
    var cost = TECH_COSTS[lv];
    if (s.essence < cost) return false;
    s.essence -= cost;
    s.techniques[id] = lv + 1;
    log('技巧解锁：' + (TECH_BRANCHES.filter(function (b) { return b.id === id; })[0] || {}).name +
      ' ' + ['I', 'II', 'III'][lv] + '。');
    return true;
  }

//__U203 NOURISH_MAX__
  var NOURISH_MAX = 5;

//__U204 NOURISH_COSTS__
  var NOURISH_COSTS = [8, 16, 24, 36, 48];

//__U205 NOURISH_SPECIALTY__
  var NOURISH_SPECIALTY = ['专精 I', '专精 II'];

//__U206 SKILL_LABELS__
  var SKILL_LABELS = {
    Vaginal: '阴部技能',
    Anal: '肛门技能',
    Oral: '口部技能',
    Hand: '手部技能',
    Foot: '足部技能',
    Breasts: '胸部技能',
    Thigh: '腿部技能',
    Butt: '臀部技能',
    Face: '面部技能',
    Penetrative: '阴茎技能',
    Physical: '身体素质',
    Charisma: '魅力',
    Dancing: '舞蹈',
    Intellectual: '智力',
    Studying: '学习',
    Willpower: '意志力',
    'Sexual Knowledge': '性知识',
    Cooking: '厨艺'
  };

//__U207 skillLabel__
  function skillLabel(skill) {
    return SKILL_LABELS[skill] || skill;
  }

//__U208 NOURISH_FLAVOR__
  var NOURISH_FLAVOR = {
    Hand: '隔着校服袖口摸过一次，形状就留在指节上，下次闭着眼也收得拢。',
    Oral: '我知道把它停在舌面哪里他会先认输，那点味道到睡前刷牙都还在。',
    Vaginal: '他进来以后，里面自己知道该收哪里、放哪里，床单再没被我抓出新的破口。',
    Anal: '刚开始那种疼，我把它和旧睡衣一起叠进了柜子；现在连他慢下来的那一下，我都数得清。',
    Foot: '鞋半脱的时候，脚背和足弓自己会量人，用哪一寸踩下去我不用低头。',
    Breasts: '胸口会先找好角度，等他下巴的胡茬擦过去，那一小片皮肤比我先记住他。',
    Thigh: '大腿并拢的力道收放得住，蹭在他身上的时候，裙摆的褶子一道不乱。',
    Butt: '臀缝贴上去的时机，我卡得比手机闹钟还准，故意留着的那一点距离，比贴实了更让他急。',
    Face: '把脸抬起来等它落，黏在睫毛上的那些，得用两张纸巾才擦得净。',
    Physical: '晚自习的铃声响过之后，我能一路走到校门口再上台阶，中间不用扶墙。',
    Charisma: '放学以后从操场边走过去，落在我背上的视线我数得出，比上学期多了不止一倍。',
    Dancing: '镜子里的腰能停在半拍，音乐到下一拍之前，全场只剩我还踩在点上。',
    Intellectual: '每个人的味道我都钉成一张小字条，下次他还没开口，我就知道他会怎么求。',
    Studying: '一页书翻过去，重点自己往眼里跳；笔记本的折角，换得比我同桌还勤。',
    Willpower: '那股劲儿上来的时候，我把它压进被窝最凉的一角，凉透以后就归我管了。',
    'Sexual Knowledge': '一个动作就够让他失守；什么时候收手，我比床头柜上的计时器还稳。',
    Cooking: '差的那一点点我尝得出来，所以出锅之前，我会用指尖捻一小撮盐补上。'
  };

//__U209 NOURISH_TIERS__
  var NOURISH_TIERS = {
    Hand: ['手交时射精量 +1 ml', '手交时射精量 +2 ml', '手交时射精量 +3 ml'],
    Oral: ['口交时射精量 +1 ml', '品鉴后满足 +500、兴奋 +100', '一次品鉴算两次'],
    Vaginal: ['插入 / 外阴蹭屌时射精量 +1 ml', '阴道高潮满足 +200', '每场首次高潮后回 1 体力'],
    Anal: ['肛交 / 蹭肛时射精量 +1 ml', '肛门疼痛 −50%', '肛门射精时他多扣 1 体力'],
    Foot: ['足交射精量 +1 ml', '足交时你少扣 1 体力', '足交时他多扣 1 体力'],
    Breasts: ['乳交射精量 +1 ml', '乳交高潮满足 +200、兴奋 +100', '乳交时他多扣 1 体力'],
    Thigh: ['腿交射精量 +1 ml', '腿交时你少扣 1 体力', '腿交时他多扣 1 体力'],
    Butt: ['臀交射精量 +1 ml', '臀部疼痛 −50%', '臀交时他多扣 1 体力'],
    Face: ['被颜射后满足 +200、兴奋 +100', '颜射后本场首次高潮消耗 −1', '颜射你时他兴奋 +500；他本场首次颜射你再满足 +500'],
    Physical: ['体力上限 +1', '体力上限 +2', '体力上限 +3'],
    Charisma: ['对方对你做行动时他兴奋 +50', '对方对你做行动时他兴奋 +100', '对方射精量 +20%'],
    Dancing: ['你对他做任何行为时他兴奋 +100', '他多扣 1 体力', '你对他做任何行为时他兴奋 +150'],
    Intellectual: ['每次写作业兴奋 +100', '每次写作业兴奋 +200', '写作业只花 1 分钟，并直接完成'],
    Studying: ['每天每个技能第一次获得经验时兴奋 +50', '每天每个技能第一次获得经验时兴奋 +100', '技能经验 +100%'],
    Willpower: ['高潮消耗 −1', '收到的疼痛 −20%', '每场遭遇第一次体力见底不结束，回复 6 体力'],
    'Sexual Knowledge': ['卵巢转化 +25%', '滋养生效时间 +25%', '卵巢转化 +50%，滋养生效时间 +50%'],
    Cooking: ['炼丹 / 炼化时间 −25%', '炼丹收获 +2 颗', '炼丹 / 炼化时间 −50%']
  };

//__U210 PART_SKILLS__
  var PART_SKILLS = ['Hand', 'Oral', 'Vaginal', 'Anal', 'Foot', 'Breasts', 'Thigh', 'Butt', 'Face'];

//__U211 PART_L45_TEXT__
  var PART_L45_TEXT = {
    Hand: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200'],
    Oral: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200'],
    Vaginal: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200'],
    Anal: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200'],
    Foot: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200'],
    Breasts: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200'],
    Thigh: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200'],
    Butt: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200'],
    Face: ['4 级：使用该部位行动时，对方兴奋 +200', '5 级：在 4 级基础上，对方再满足 +200']
  };

//__U212 nourishActiveEffects__
  function nourishActiveEffects(skill, lv) {
    lv = Math.max(0, Math.min(5, Number(lv) || 0));
    if (!lv) return [];
    var out = [];
    function addTier(i) {
      var t = (NOURISH_TIERS[skill] || [])[i];
      if (t) out.push((i + 1) + ' 级：' + t);
    }
    /* 同类数值取最高级的项目：只列当前这一级。 */
    if (skill === 'Hand' || skill === 'Physical' || skill === 'Charisma' ||
        skill === 'Intellectual' || skill === 'Studying') {
      addTier(Math.min(lv, 3) - 1);
    } else if (skill === 'Dancing') {
      if (lv === 1) addTier(0);
      else if (lv === 2) addTier(1);
      else { addTier(1); addTier(2); }
    } else if (skill === 'Sexual Knowledge') {
      if (lv === 1) addTier(0);
      else if (lv === 2) { addTier(0); addTier(1); }
      else addTier(2);
    } else if (skill === 'Cooking') {
      if (lv === 1) addTier(0);
      else if (lv === 2) { addTier(0); addTier(1); }
      else { addTier(1); addTier(2); }
    } else {
      /* 部位技能和意志力：1 到 3 级按已有点亮逐条保留。 */
      for (var i = 0; i < Math.min(lv, 3); i++) addTier(i);
    }
    if (isPartSkill(skill) && lv >= 4) {
      var extra = PART_L45_TEXT[skill] || [];
      if (lv >= 5 && extra[1]) out.push(extra[1]);
      else if (extra[0]) out.push(extra[0]);
    }
    return out;
  }

//__U213 nourishNextEffect__
  function nourishNextEffect(skill, lv) {
    lv = Math.max(0, Math.min(5, Number(lv) || 0));
    if (lv >= 5) return '';
    if (lv < 3) {
      var t = (NOURISH_TIERS[skill] || [])[lv];
      return t ? ((lv + 1) + ' 级：' + t) : '';
    }
    if (isPartSkill(skill)) {
      return (PART_L45_TEXT[skill] || [])[lv - 3] || '';
    }
    return (lv + 1) + ' 级：' + (NOURISH_SPECIALTY[lv - 3] || '专精称号') +
      '（只是称号，不再加效果）';
  }

//__U212 isPartSkill__
  function isPartSkill(skill) { return PART_SKILLS.indexOf(skill) >= 0; }

//__U213 partBuffActive__
  function partBuffActive(part) {
    if (nourishSuppressed()) return null;
    var s = ensureState();
    var now = gameHours();
    s.partBuffs = (s.partBuffs || []).filter(function (b) { return b.until > now; });
    return s.partBuffs.filter(function (b) { return b.part === part; })[0] || null;
  }

//__U214 applyPartBuff__
  function applyPartBuff(part, trigger, enc, target) {
    if (nourishSuppressed()) return;
    var b = partBuffActive(part);
    if (!b) return;
    enc = enc || (V() && V().encounter);
    if (enc) {
      if (!enc._cccPartFx) enc._cccPartFx = {};
      var key = part;
      if (enc._cccPartFx[key]) return;
      enc._cccPartFx[key] = true;
    }
    var lv = b.level >= 5 ? 5 : 4;
    var victim = target && !target.is_pc ? target : encounterPartner();
    if (victim && typeof victim.add_arousal === 'function') {
      victim.add_arousal(200);
      if (lv >= 5 && typeof victim.add_satisfaction === 'function') victim.add_satisfaction(200);
    } else {
      npcStatCall('add_arousal', 200);
      if (lv >= 5) npcStatCall('add_satisfaction', 200);
    }
    log('滋养「' + skillLabel(part) + '」：' + b.name + ' 生效。对方兴奋 +200' +
      (lv >= 5 ? '、满足 +200' : '') + '。');
  }

//__U215 nourishPart__
  function nourishPart(part, donor, groupKey) {
    var s = ensureState();
    if (nourishSuppressed()) {
      log('「锁养」开启中：所有滋补效果暂时失效。');
      return false;
    }
    var lv = nourishLevel(part);
    if (!isPartSkill(part) || lv < 4) return false;
    if (!s.nourishBag || !s.nourishBag.unlocked) {
      log('需要先长出滋补袋。');
      return false;
    }
    if (nourishBagTotal(s) <= 0.0001) {
      log('滋补袋为空：先把储精袋精液转入。');
      return false;
    }
    var e = s.nourishBag.pool.filter(function (x) {
      return (Number(x.ml) || 0) > 0 && entryMatchesGroup(x, donor, groupKey);
    })[0];
    if (!e) {
      log('滋补袋里没有该来源的精液。');
      return false;
    }
    var slots = nourishBagSlotsOf(s);
    var nowH = gameHours();
    var buff = {
      part: part, level: lv, name: part === 'Face' ? (lv >= 5 ? '绝色' : '艳色') : skillLabel(part) + '滋养',
      until: nowH + (lv >= 5 ? 24 : 12) * nourishPartDurationMul()
    };
    /* 先清过期，再判断同部位旧 buff，最后才判槽位（旧实现会因过期 buff 多塞一条） */
    s.partBuffs = (s.partBuffs || []).filter(function (b) { return b.until > nowH; });
    var existing = s.partBuffs.filter(function (b) { return b.part === part; })[0];
    s.partBuffs = s.partBuffs.filter(function (b) { return b.part !== part; });
    if (!existing && s.partBuffs.length >= slots) {
      s.partBuffs.sort(function (a, b) { return a.until - b.until; });
      s.partBuffs.shift();
    }
    s.partBuffs.push(buff);
    e.ml = (Number(e.ml) || 0) - 1;
    if (e.ml <= 0.0001) s.nourishBag.pool.splice(s.nourishBag.pool.indexOf(e), 1);
    syncNourishBag(s);
    /* 0.75.31：润袋改为「他射精后」结算，滋补时不再给数值。 */
    log('滋补「' + skillLabel(part) + '」：' + buff.name + ' 持续 ' + (lv >= 5 ? 24 : 12) + ' 小时。');
    return true;
  }

//__U216 nourishLevel__
  function nourishLevel(skill) {
    var s = ensureState();
    return s.nourish[skill] || 0;
  }

//__U216a painScaleForParts__
  /* 肛门 / 臀部滋养 2 级：对这两个部位造成的疼痛减半。
   * 动作里带 anus / butt 时，只削减这次动作新增的疼痛，不碰别的来源。 */
  function painScaleForParts(parts) {
    var scale = 1;
    if (!Array.isArray(parts)) return scale;
    if ((parts.indexOf('anus') >= 0 || parts.indexOf('anal') >= 0) && nourishLevel('Anal') >= 2) {
      scale *= 0.5;
    }
    if (parts.indexOf('butt') >= 0 && nourishLevel('Butt') >= 2) {
      scale *= 0.5;
    }
    return scale;
  }

//__U217 nourishStars__
  function nourishStars(skill) {
    var n = nourishLevel(skill);
    if (!n) return '';
    return '<span class="ccc-nourish">' + new Array(n + 1).join('★') + '</span>';
  }

//__U218 nourishCost__
  function nourishCost(skill) {
    var lv = nourishLevel(skill);
    return lv < NOURISH_MAX ? NOURISH_COSTS[lv] : null;
  }

//__U218a ACTIVE_LOCK_COST__
  var ACTIVE_LOCK_COST = 20;

//__U218b activeNourishLock__
  function activeNourishLock(s) {
    s = s || ensureState();
    if (!s.activeSkills || typeof s.activeSkills !== 'object') s.activeSkills = {};
    if (!s.activeSkills.nourishLock || typeof s.activeSkills.nourishLock !== 'object') {
      s.activeSkills.nourishLock = { unlocked: false, on: false };
    }
    return s.activeSkills.nourishLock;
  }

//__U218c nourishSuppressed__
  function nourishSuppressed() {
    var a = activeNourishLock();
    return !!(a.unlocked && a.on);
  }

//__U218d requestActiveSkillUnlock__
  function requestActiveSkillUnlock() {
    var s = ensureState();
    var a = activeNourishLock(s);
    if (a.unlocked) return false;
    if (!s.nourishBag.unlocked) return false;
    if (dreamSlotBusy(s)) return false;
    if (s.essence < ACTIVE_LOCK_COST) return false;
    s.essence -= ACTIVE_LOCK_COST;
    s.pendingUpgrade = { type: 'activeSkill', id: 'nourishLock', cost: ACTIVE_LOCK_COST };
    log('已花费 ' + ACTIVE_LOCK_COST + ' 精华预约「锁养」：下次长睡进入升级梦。');
    return true;
  }

//__U218e toggleNourishLock__
  function toggleNourishLock() {
    var s = ensureState();
    var a = activeNourishLock(s);
    if (!a.unlocked) return false;
    a.on = !a.on;
    log('「锁养」已' + (a.on ? '开启：所有滋补效果暂时失效。' : '关闭：滋补效果恢复。'));
    return a.on;
  }

//__U219 nourishStaminaMaxBonus__
  function nourishStaminaMaxBonus() {
    if (nourishSuppressed()) return 0;
    var lv = nourishLevel('Physical');
    return lv >= 3 ? 3 : lv >= 2 ? 2 : lv >= 1 ? 1 : 0;
  }

//__U220 nourishStamCostReduction__
  function nourishStamCostReduction() {
    if (nourishSuppressed()) return 0;
    return nourishLevel('Willpower') >= 1 ? 1 : 0;
  }

//__U221 nourishNpcShotMul__
  function nourishNpcShotMul() {
    if (nourishSuppressed()) return 1;
    return nourishLevel('Charisma') >= 3 ? 1.20 : 1;
  }

//__U222 nourishOvaryRateBonus__
  function nourishOvaryRateBonus() {
    if (nourishSuppressed()) return 0;
    var lv = nourishLevel('Sexual Knowledge');
    return lv >= 3 ? 0.50 : lv >= 1 ? 0.25 : 0;
  }

//__U223 nourishOvaryCrit__
  function nourishOvaryCrit() {
    return false;
  }

//__U223a nourishPartDurationMul__
  function nourishPartDurationMul() {
    if (nourishSuppressed()) return 1;
    var lv = nourishLevel('Sexual Knowledge');
    return lv >= 3 ? 1.50 : lv >= 2 ? 1.25 : 1;
  }

//__U223b nourishCookingTimeMul__
  function nourishCookingTimeMul() {
    if (nourishSuppressed()) return 1;
    var lv = nourishLevel('Cooking');
    return lv >= 3 ? 0.50 : lv >= 1 ? 0.75 : 1;
  }

//__U223c nourishPillBonus__
  function nourishPillBonus() {
    if (nourishSuppressed()) return 0;
    return nourishLevel('Cooking') >= 2 ? 2 : 0;
  }

//__U223d nourishWillpowerPainScale__
  function nourishWillpowerPainScale() {
    try {
      if (nourishSuppressed()) return 1;
      return nourishLevel('Willpower') >= 2 ? 0.80 : 1;
    } catch (e) {
      return 1;
    }
  }

//__U223e nourishDancingArousal__
  function nourishDancingArousal(target) {
    if (nourishSuppressed()) return;
    var lv = nourishLevel('Dancing');
    if (lv === 1) donorStatCall(target, 'add_arousal', 100);
    else if (lv >= 3) donorStatCall(target, 'add_arousal', 150);
  }

//__U223f nourishCharismaArousal__
  function nourishCharismaArousal(actor) {
    if (nourishSuppressed()) return;
    var lv = nourishLevel('Charisma');
    if (lv === 1) donorStatCall(actor, 'add_arousal', 50);
    else if (lv === 2) donorStatCall(actor, 'add_arousal', 100);
  }

//__U223g studyArousalForSkill__
  function studyArousalForSkill(skill) {
    if (nourishSuppressed()) return false;
    var lv = nourishLevel('Studying');
    if (lv !== 1 && lv !== 2) return false;
    if (!skill) return false;
    var s = ensureState();
    var day = Number(V().gameday) || 0;
    if (Number(s.studyArousalDay) !== day) {
      s.studyArousalDay = day;
      s.studyArousalSkills = {};
    }
    if (!s.studyArousalSkills) s.studyArousalSkills = {};
    if (s.studyArousalSkills[skill]) return false;
    s.studyArousalSkills[skill] = true;
    addNeed(NEED.arousal, lv === 1 ? 50 : 100);
    return true;
  }

//__U223h noteHomeworkDone__
  function noteHomeworkDone(course) {
    if (nourishSuppressed()) return;
    var lv = nourishLevel('Intellectual');
    if (lv === 1) addNeed(NEED.arousal, 100);
    else if (lv === 2) addNeed(NEED.arousal, 200);
    else if (lv >= 3) {
      var hw = V() && V().homework && V().homework[course];
      if (hw) hw.completed = hw.assigned;
    }
  }

//__U224 nourishTasteCapBonus__
  function nourishTasteCapBonus(s) {
    /* 0.17.0：赏味袋容量只由两个扩容节点决定，厨艺 II 改为品鉴数值。 */
    return 0;
  }

//__U225 nourishOverflowRate__
  function nourishOverflowRate() {
    /* 厨艺不再提供溢出转化；改为炼制时间与丹药产量。 */
    return 0;
  }

//__U226 nourishAbsorbDiscount__
  function nourishAbsorbDiscount() {
    /* 学习改为技能经验方向，不再给吸收折扣。 */
    return 0;
  }

//__U227 nourishDreamMinutes__
  function nourishDreamMinutes() {
    return 120;
  }

//__U228 INTERNAL_SHOT_SKILL__
  var INTERNAL_SHOT_SKILL = { vagina: 'Vaginal', anus: 'Anal', mouth: 'Oral' };

//__U229 SHOT_PART_SKILL__
  var SHOT_PART_SKILL = {
    hand: 'Hand', mouth: 'Oral', vagina: 'Vaginal', anus: 'Anal',
    foot: 'Foot', breasts: 'Breasts', thigh: 'Thigh', butt: 'Butt', face: 'Face'
  };

//__U230 NEW_PART_SKILLS__
  var NEW_PART_SKILLS = { Foot: 1, Breasts: 1, Thigh: 1, Butt: 1 };

//__U230a NOURISH_BASE_SKILL__
  /* 原版没有部位技能的四个新部位 + 面部，用对应原版技能 10 级作为前置；
   * 手部 10 级同时解锁手部和足部。 */
  var NOURISH_BASE_SKILL = {
    Foot: 'Hand',
    Breasts: 'Oral',
    Thigh: 'Hand',
    Butt: 'Anal',
    Face: 'Oral'
  };

//__U231 CUSTOM_SHOT_ACTS__
  var CUSTOM_SHOT_ACTS = {};

//__U232 sameShotEntity__
  function sameShotEntity(person, ref) {
    if (!person || ref == null) return false;
    if (typeof ref === 'string') {
      if (ref === 'PC') return !!person.is_pc;
      return ref === person.person || ref === person.name;
    }
    if (typeof ref === 'object') {
      if (ref === person) return true;
      if (person.equals && person.equals(ref)) return true;
      if (ref.person && ref.person === person.person) return true;
      if (ref.name && ref.name === person.name) return true;
    }
    return false;
  }

//__U233 nourishShotPart__
  function nourishShotPart(donor, target, landed) {
    if (!donor || !target) return null;
    if (INTERNAL_SHOT_SKILL[landed]) return landed;
    var enc = V() && V().encounter;
    var acts = enc && enc.acts;
    if (!Array.isArray(acts)) return null;
    var lastPart = null;
    for (var i = 0; i < acts.length; i++) {
      var act = acts[i];
      if (!act) continue;
      if (act.toy || act.toys || act['subject toys'] || act['target toys']) continue;
      var type = act['action type'] && act['action type'][0];
      if (!type || type === 'end') continue;
      var custom = CUSTOM_SHOT_ACTS[act.name];
      if (custom) {
        lastPart = typeof custom === 'string' ? custom : (custom.part || (custom.parts && custom.parts[0]));
        continue;
      }
      var sp = act['subject parts'] && act['subject parts'][0];
      var op = act['object parts'] && act['object parts'][0];
      if (sameShotEntity(donor, act.subject) && sp === 'penis' &&
          sameShotEntity(target, act.object)) {
        lastPart = op;
      } else if (sameShotEntity(donor, act.object) && op === 'penis' &&
          sameShotEntity(target, act.subject)) {
        lastPart = sp;
      }
    }
    return (lastPart && SHOT_PART_SKILL[lastPart]) ? lastPart : null;
  }

//__U234 nourishShotSkill__
  function nourishShotSkill(part) {
    return SHOT_PART_SKILL[part] || null;
  }

//__U235 nourishPcPart__
  function nourishPcPart(person, target) {
    if (!person || !target) return null;
    var enc = V() && V().encounter;
    var acts = enc && enc.acts;
    if (!Array.isArray(acts)) return null;
    var lastPart = null;
    for (var i = 0; i < acts.length; i++) {
      var act = acts[i];
      if (!act) continue;
      if (act.toy || act.toys || act['subject toys'] || act['target toys']) continue;
      var type = act['action type'] && act['action type'][0];
      if (!type || type === 'end') continue;
      var sp = act['subject parts'] && act['subject parts'][0];
      var op = act['object parts'] && act['object parts'][0];
      if (sameShotEntity(person, act.subject) && sameShotEntity(target, act.object)) {
        lastPart = sp;
      } else if (sameShotEntity(person, act.object) && sameShotEntity(target, act.subject)) {
        lastPart = op;
      }
    }
    return lastPart;
  }

//__U236 nourishShotBonus__
  function nourishShotBonus(skill) {
    if (nourishSuppressed()) return 0;
    if (!skill) return 0;
    if (skill === 'Hand') {
      var h = nourishLevel('Hand');
      return h >= 3 ? 3 : h >= 2 ? 2 : h >= 1 ? 1 : 0;
    }
    if (NEW_PART_SKILLS[skill]) {
      return nourishLevel(skill) >= 1 ? 1 : 0;
    }
    if (skill === 'Face') return 0;
    return nourishLevel(skill) >= 1 ? 1 : 0;
  }

//__U237 usedShotParts__
  function usedShotParts(donor, target) {
    var enc = V() && V().encounter;
    var list = enc && (enc.all_acts || enc.acts);
    if (!Array.isArray(list)) return [];
    var seen = {};
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var act = list[i];
      if (!act) continue;
      if (act.toy || act.toys || act['subject toys'] || act['target toys']) continue;
      var type = act['action type'] && act['action type'][0];
      if (!type || type === 'end') continue;
      var sp = act['subject parts'] && act['subject parts'][0];
      var op = act['object parts'] && act['object parts'][0];
      var part = null;
      if (sameShotEntity(donor, act.subject) && sp === 'penis' &&
          sameShotEntity(target, act.object)) part = op;
      else if (sameShotEntity(donor, act.object) && op === 'penis' &&
          sameShotEntity(target, act.subject)) part = sp;
      if (part && SHOT_PART_SKILL[part] && !seen[part]) {
        seen[part] = true;
        out.push(part);
      }
    }
    return out;
  }

//__U238 aftertasteActive__
  function aftertasteActive(s, donor) {
    var e = s.aftertaste && s.aftertaste[donor];
    return !!(e && Number(e.until) > gameHours());
  }

//__U239 syncStorage__
  function syncStorage() {
    return syncBags();
  }

//__U240 addToPool__
  function addToPool(route, ml, donor, meta) {
    var s = ensureState();
    if (!ml || ml <= 0) return;
    var m = {};
    if (meta) {
      if (meta.flavor) m.flavor = meta.flavor;
      if (meta.special) m.special = meta.special;
      if (Array.isArray(meta.specials)) m.specials = meta.specials;
    }
    m.route = route;
    fillBagsAuto(ml, donor, m);
  }

//__U241 consumeMl__
  function consumeMl(amount) {
    var s = ensureState();
    var remaining = Number(amount) || 0;
    ['L', 'R'].forEach(function (side) {
      var list = s.bags[side].donors;
      for (var i = 0; i < list.length && remaining > 0; ) {
        var e = list[i];
        var take = Math.min(Number(e.ml) || 0, remaining);
        e.ml = (Number(e.ml) || 0) - take;
        remaining -= take;
        if (e.ml <= 0.0001) list.splice(i, 1);
        else i++;
      }
    });
    syncBags(s);
    return (Number(amount) || 0) - remaining;
  }

//__U242 syncTaste__
  function syncTaste() {
    var s = ensureState();
    s.taste.ml = Math.round((s.taste.pool || []).reduce(function (sum, e) {
      return sum + (Number(e.ml) || 0);
    }, 0) * 10) / 10;
    return s.taste.ml;
  }

//__U243 transferBagToNourish__
  function transferBagToNourish(side, donor, amount, groupKey) {
    var s = ensureState();
    if (!s.nourishBag || !s.nourishBag.unlocked) {
      log('滋补袋尚未解锁。');
      return 0;
    }
    var bag = s.bags[side];
    if (!bag) return 0;
    syncNourishBag(s);
    var room = Math.max(0, s.nourishBag.cap - s.nourishBag.ml);
    var remaining = Math.min(amount == null ? Infinity : Math.max(0, Number(amount) || 0), room);
    var moved = 0;
    for (var i = 0; i < bag.donors.length && remaining > 0.0001; ) {
      var e = bag.donors[i];
      if (!entryMatchesGroup(e, donor, groupKey)) { i++; continue; }
      var take = Math.min(Number(e.ml) || 0, remaining);
      if (take <= 0) { i++; continue; }
      s.nourishBag.pool.push({
        donor: e.donor, route: e.route, ml: take, at: e.at || gameHours(),
        flavor: e.flavor, special: e.special, specials: e.specials
      });
      e.ml = (Number(e.ml) || 0) - take;
      remaining -= take;
      moved += take;
      if (e.ml <= 0.0001) bag.donors.splice(i, 1);
      else i++;
    }
    syncBags(s);
    syncNourishBag(s);
    if (moved > 0) log('转入滋补袋：' + moved.toFixed(1) + ' ml。');
    return moved;
  }

//__U244 transferToNourish__
  function transferToNourish(donor, amount, side, groupKey) {
    if (side === 'L' || side === 'R') return transferBagToNourish(side, donor, amount, groupKey);
    var moved = 0;
    var left = Math.max(0, Number(amount) || 0);
    ['L', 'R'].forEach(function (sd) {
      if (left <= 0) return;
      var got = transferBagToNourish(sd, donor, left, groupKey);
      moved += got;
      left -= got;
    });
    return moved;
  }

//__U245 storageSidesByFree__
  function storageSidesByFree(s) {
    var arr = ['L', 'R'].map(function (side) {
      return { side: side, free: bagFree(s, side) };
    }).filter(function (x) { return x.free > 0.0001; });
    arr.sort(function (a, b) { return b.free - a.free; });
    return arr;
  }

//__U246 movePoolToStorage__
  function movePoolToStorage(pool, donor, label, groupKey) {
    var s = ensureState();
    var chosen = (pool || []).filter(function (e) {
      return entryMatchesGroup(e, donor, groupKey) && (Number(e.ml) || 0) > 0;
    });
    if (!chosen.length) {
      log(label + '：没有可转出的精液。');
      return 0;
    }
    var total = chosen.reduce(function (sum, e) { return sum + (Number(e.ml) || 0); }, 0);
    var sides = storageSidesByFree(s);
    var moved = 0;
    chosen.forEach(function (e) {
      var left = Number(e.ml) || 0;
      for (var i = 0; i < sides.length && left > 0.0001; i++) {
        var take = Math.min(left, bagFree(s, sides[i].side));
        if (take <= 0) continue;
        s.bags[sides[i].side].donors.push(bagEntry(sides[i].side, take, e.donor, {
          route: e.route, flavor: e.flavor, special: e.special, specials: e.specials, at: e.at
        }));
        left = round1(left - take);
        moved += take;
      }
      e.ml = left;
    });
    // 只删真正空掉的条目；没转完的留在原池，下次还能继续转。
    var keep = (pool || []).filter(function (e) {
      return (Number(e.ml) || 0) > 0.0001;
    });
    if (pool === s.taste.pool) s.taste.pool = keep;
    if (pool === s.nourishBag.pool) s.nourishBag.pool = keep;
    syncBags(s);
    syncTaste();
    syncNourishBag(s);
    if (moved > 0) log(label + '：转出 ' + moved.toFixed(1) + ' ml。');
    var leftMl = round1(total - moved);
    if (leftMl > 0.05) log(label + '：储精袋装不下，还有 ' + leftMl.toFixed(1) + ' ml 没转出。');
    return moved;
  }

//__U247 transferTasteOut__
  function transferTasteOut(donor, groupKey) {
    var s = ensureState();
    return movePoolToStorage(s.taste.pool, donor, '赏味袋随机转出', groupKey);
  }

//__U248 transferNourishOut__
  function transferNourishOut(donor, groupKey) {
    var s = ensureState();
    return movePoolToStorage(s.nourishBag.pool, donor, '滋补袋随机转出', groupKey);
  }

//__U249 transferToTaste__
  function transferToTaste(donor, amount, side, groupKey) {
    var s = ensureState();
    if (!s.taste.unlocked) {
      log('赏味袋尚未解锁。');
      return 0;
    }
    if (side === 'L' || side === 'R') return transferTasteSide(side, donor, amount, groupKey);
    var moved = 0;
    var left = Math.max(0, Number(amount) || 0);
    ['L', 'R'].forEach(function (sd) {
      if (left <= 0) return;
      var got = transferTasteSide(sd, donor, left, groupKey);
      moved += got;
      left -= got;
    });
    return moved;
  }

//__U250 tasteSemen__
  function tasteSemen(donor, groupKey) {
    var s = ensureState();
    if (!s.skills.taste) {
      log('尚未解锁魅魔品鉴。');
      return;
    }
    var idx = -1;
    for (var i = 0; i < s.taste.pool.length; i++) {
      if (entryMatchesGroup(s.taste.pool[i], donor, groupKey) && (Number(s.taste.pool[i].ml) || 0) > 0) { idx = i; break; }
    }
    if (idx < 0) {
      log('赏味袋里没有 ' + donor + ' 的精液。');
      return;
    }
    var e = s.taste.pool[idx];
    markSpecialTaste(e);
    var take = Math.min(1, Number(e.ml) || 0);
    e.ml = (Number(e.ml) || 0) - take;
    if (e.ml <= 0.0001) s.taste.pool.splice(idx, 1);
    syncTaste();

    var flavorName = e.flavor || '说不清';
    s.tastedFlavors[flavorName] = true;
    // 品尝会强制解锁风味（并标记「已品尝」，图鉴里才会显示低语）；
    // 体质 / 精液效果仍然要靠「体质感知」/「精液感知」。
    if (e.flavor) noteCodexFromEntry(e, { forceFlavor: true, tasted: true });
    var flObj = FLAVORS.filter(function (x) { return x.name === flavorName; })[0];
    s.lastTaste = { donor: donor, flavor: flavorName, whisper: '' };
    noteNpcTasted(donor);
    addNeed(NEED.satisfaction, 50);
    fireLoadout('taste');
    addNeed(NEED.arousal, 30);
    // 口部滋养：2 级让品鉴后更满足；3 级把一次品鉴算成两次。
    var oralLv = nourishLevel('Oral');
    if (oralLv >= 2) {
      addNeed(NEED.satisfaction, 500);
      addNeed(NEED.arousal, 100);
    }
    if (oralLv >= 3) {
      noteCodexFromEntry(e, { forceFlavor: true, tasted: true });
      noteNpcTasted(donor);
      log('口部专精：这次品鉴按两次计算。');
    }
    /* 厨艺不再提供品鉴数值；改为炼制时间与丹药产量。 */
    applyPartBuff('Oral', 'taste');
    if (techLevel('aftertaste') >= 1) {
      s.aftertaste[donor] = { until: gameHours() + 12, flavor: flavorName };
      addNeed(NEED.satisfaction, 10);
      log('回味：记住 ' + donor + ' 的味道，12 小时内有效。');
    }
    /* 0.17.0：风味只通过赏味袋品尝/存放生效。 */
    applyTasteTag(flavorName, donor);
    log('品鉴 ' + donor + '：舌尖印象「' + flavorName + '」，满足 +50，性奋 +30。');
  }

//__U251 nourishSkill__
  function nourishSkill(skill) {
    var s = ensureState();
    if (!s.awakened) {
      log('尚未觉醒。');
      return false;
    }
    if (NOURISH_SKILLS.indexOf(skill) < 0) return false;
    var baseSkill = NOURISH_BASE_SKILL[skill] || skill;
    var base = Number(V().pcskills[baseSkill]) || 0;
    if (base < 1000) {
      log(skillLabel(skill) + ' 需要前置 ' + skillLabel(baseSkill) + ' 10 级才能滋养。');
      return false;
    }
    var lv = nourishLevel(skill);
    if (lv >= NOURISH_MAX) {
      log(skillLabel(skill) + ' 已达到滋养 V（专精 II）。');
      return false;
    }
    var cost = NOURISH_COSTS[lv];
    if (s.storage.ml < cost) {
      log('储精袋不足：' + skillLabel(skill) + ' 滋养需要 ' + cost + ' ml。');
      return false;
    }
    consumeMl(cost);
    var next = lv + 1;
    s.nourish[skill] = next;
    if (skill === 'Face' && next === 4 && !s.faceL4Seen) {
      s.faceL4Seen = true;
      log('你发现脸上的精液没有干。皮肤下多了一点温度，散不掉。');
    }

    /* v0.14.0：1–3 级效果重新接入（见 NOURISH_TIERS / 各系统 helper）；
     * 4–5 级为「专精」，只加星星/进度，不结算数值。 */

    log('滋养 ' + skillLabel(skill) + ' → ' + next + ' 星，消耗 ' + cost + ' ml。');
    return true;
  }

//__U252 hasFlavorSense__
  function hasFlavorSense(s) {
    s = s || ensureState();
    return !!s.skills.senseFlavor;
  }

//__U253 hasBodySense__
  function hasBodySense(s) {
    s = s || ensureState();
    return !!(s.skills.senseBody || s.skills.senseSpecial);
  }

//__U254 hasSemenSense__
  function hasSemenSense(s) {
    s = s || ensureState();
    return !!(s.skills.senseSemen || s.skills.senseSpecial);
  }

//__U255 locLabel__
  function locLabel(loc) {
    var map = {
      vagina: '阴道内',
      anus: '肛门内',
      mouth: '口腔',
      face: '脸上',
      breasts: '胸口',
      chest: '胸口',
      stomach: '腹部',
      thigh: '大腿',
      back: '背部',
      crotch: '胯部',
      butt: '臀部',
      foot: '脚',
      penis: '阴茎表面',
      body: '身体'
    };
    return map[loc] || loc;
  }

//__U256 cumCount__
  function cumCount(value) {
    if (Array.isArray(value)) return value.length;
    if (typeof value === 'number') return value;
    return value ? 1 : 0;
  }

//__U257 cumMl__
  function cumMl(value) {
    return 4 * cumCount(value);
  }

//__U258 cumCounts__
  function cumCounts() {
    var out = {};
    var pc = V().pc;
    if (!pc || !pc.cum_covering) return out;
    var src = pc.cum_covering;
    Object.keys(src).forEach(function (k) {
      out[k] = cumCount(src[k]);
    });
    return out;
  }

//__U259 landedLocation__
  function landedLocation(before) {
    if (!before) return null;
    var after = cumCounts();
    var hit = null;
    Object.keys(after).forEach(function (k) {
      var prev = Object.prototype.hasOwnProperty.call(before, k) ? before[k] : 0;
      if (after[k] > prev) hit = k;
    });
    return hit;
  }

//__U260 currentLocations__
  function currentLocations() {
    var pc = V().pc;
    if (!pc || !pc.cum_covering) return [];
    return Object.keys(pc.cum_covering).filter(function (k) {
      return !!pc.cum_covering[k];
    });
  }

//__U261 resolveTarget__
  function resolveTarget(donor, target) {
    if (target == null) {
      try {
        return donor.encounter().pobj(null);
      } catch (e) {
        return null;
      }
    }
    if (typeof target === 'string') {
      if (target === 'PC') return V().pc;
      try {
        return donor.encounter().pobj(target);
      } catch (e) {
        return null;
      }
    }
    return target;
  }

//__U262 storeDirect__
  function storeDirect(loc, donor, shot, profile) {
    var s = ensureState();
    var space = Math.max(0, s.storage.cap - s.storage.ml);
    var stored = Math.min(space, shot);
    var wasted = Math.max(0, shot - stored);
    if (stored > 0) {
      addToPool(loc, stored, donor, {
        flavor: profile && profile.flavor ? profile.flavor.name : null,
        special: profile && profile.special ? profile.special.name : null,
        specials: profile ? getSpecials(profile).map(function (x) { return x.name; }) : []
      });
      s.totalMl += stored;
      if (profile) profile.harvested = true;
      noteNpcMl(donor, stored);
    }
    if (profile) overflowEssence(wasted, [profile]);
    removeOneCum(loc, donor);
    log('深宫直送：' + donor + ' 射入储精袋 ' + stored.toFixed(1) + ' ml' + (wasted > 0 ? '，溢出 ' + wasted.toFixed(1) + ' ml。' : '。'));
  }

//__U262a addCumCovering__
  function addCumCovering(loc, donor) {
    var pc = V() && V().pc;
    if (!pc || !pc.cum_covering) return;
    var cur = pc.cum_covering[loc];
    if (Array.isArray(cur)) cur.push(donor);
    else if (typeof cur === 'number') pc.cum_covering[loc] = cur + 1;
    else pc.cum_covering[loc] = [donor];
  }

//__U262b storeDrain__
  /* 0.86.1 榨干专用：装得下的进储精袋，装不下的留成体内残留（可吸收）。
   * 不走 storeDirect，避免「超过袋上限就蒸发」和 removeOneCum 多删残留。 */
  function storeDrain(loc, donor, ml, profile) {
    var s = ensureState();
    var space = Math.max(0, bagFree(s, 'L') + bagFree(s, 'R'));
    var stored = round1(Math.min(space, ml));
    var rest = round1(Math.max(0, ml - stored));
    if (stored > 0.05) {
      addToPool(loc, stored, donor, {
        flavor: profile && profile.flavor ? profile.flavor.name : null,
        special: profile && profile.special ? profile.special.name : null,
        specials: profile ? getSpecials(profile).map(function (x) { return x.name; }) : []
      });
      s.totalMl += stored;
      noteNpcMl(donor, stored);
    }
    if (rest > 0.05) {
      addDeposit(loc, donor, rest, profile);
      addCumCovering(loc, donor);
    }
    if (profile) profile.harvested = true;
    return { stored: stored, rest: rest };
  }

//__U263 onPcOrgasm__
  function onPcOrgasm(pc, target) {
    var s = ensureState();
    fireLoadout('orgasm');
    var enc = V().encounter;
    if (!enc || typeof enc.partners !== 'function') return;
    var partners = enc.partners() || [];
    var gift = false;
    var after = false;
    partners.forEach(function (partner) {
      var n = partner && (partner.person || partner.name) || partner;
      var p = npcProfile(n);
      if (!p) return;
      if (hasSpecial(p, '绝顶贡礼')) gift = true;
      if (hasSpecial(p, '余韵烙印')) after = true;
    });
    if (gift && !enc._succGift) {
      enc._succGift = true;
      applyMaleTag('绝顶贡礼');
    }
    var vagLv = nourishLevel('Vaginal');
    var buffPart = nourishPcPart(pc, target);
    /* nourishPcPart 返回原版部位 id（vagina / anus / thigh），这里必须先归一成技能名 */
    var buffSkill = buffPart ? (SHOT_PART_SKILL[buffPart] || nourishShotSkill(buffPart)) : null;
    if (buffSkill === 'Vaginal' && vagLv >= 2) {
      addNeed(NEED.satisfaction, 200);
      log('阴部滋养：阴道高潮满足 +200。');
    }
    if (buffSkill && ['Vaginal', 'Anal', 'Thigh'].indexOf(buffSkill) >= 0) {
      applyPartBuff(buffSkill, 'pc', enc, target);
    }
    var faceBuff = partBuffActive('Face');
    if (faceBuff && faceBuff.level >= 5 && !enc._cccFaceSat) {
      enc._cccFaceSat = true;
      addNeed(NEED.satisfaction, 100);
      log('绝色：本场第一次高潮满足 +100。');
    }
    var pcCost = pcStamCost(nourishPcPart(pc, target));
    if (enc._cccFaceCost) {
      pcCost = Math.max(2, pcCost - 1);
      enc._cccFaceCost = false;
    }
    if (enc._cccPressure2) {
      pcCost = Math.max(2, pcCost - 1);
      enc._cccPressure2 = false;
    }
    spendPcStamina(pcCost);
    if (vagLv >= 3 && !enc._cccVaginalRecover) {
      var st = ensureEncStamina(enc);
      if (st && st.active && st.pc > 0) {
        enc._cccVaginalRecover = true;
        st.pc = Math.min(st.pcMax, st.pc + 1);
        st.flash = '回响 · +1';
        log('阴部滋养：首次高潮后回复 1 点体力。');
      }
    }
  }

//__U264 onDoCum__
  function onDoCum(donor, target, cumact, before) {
    try {
      var s = ensureState();
      if (donor && donor.is_pc) {
        onPcOrgasm(donor, target);
        return;
      }
      /* 0.54.0：女性 NPC 高潮 → 体表爱液（原版没有这个状态）。
       * 0.86.1：每个参与者独立体力；爱液见底时照样扣体力 + 干射文本。 */
      var fName = donor && (donor.person || donor.name) || '';
      var dEnc = V() && V().encounter;
      var dSt = dEnc ? ensureEncStamina(dEnc) : null;
      var dEntry = (dSt && fName) ? stamEntryOf(dSt, fName) : null;
      var npcStamSettled = false;

      /* 没有液体档案的参与者（非男非女）：只结算体力 + 通用干射。 */
      if (fName && target && target.is_pc && dEntry && dEntry.kind === 'other') {
        spendNpcStamina(npcStamCost(), null, fName);
        npcStamSettled = true;
        if (!dEntry.drained) {
          pushEncText(dryLine(fName, 'other'));
          log('干射：' + fName + ' 已经没有体力了。');
        }
        return;
      }

      var femaleDonor = !!(fName && isStrictFemale(fName));
      if (fName && target && target.is_pc && femaleDonor) {
        var femShot = 0;
        try { femShot = nectarBodyAdd(fName); } catch (eF) { femShot = 0; }
        if (dEntry && !dEntry.drained) {
          spendNpcStamina(npcStamCost('vagina'), 'vagina', fName);
          npcStamSettled = true;
          if (femShot <= 0 && !dEntry.drained) {
            pushEncText(dryLine(fName, 'female'));
            log('干射：' + fName + ' 已经没有爱液，体力照扣。');
          }
        }
        return;
      }
      var t = resolveTarget(donor, target);
      var donorName = donor && (donor.person || donor.name) || '未知';
      var landed = landedLocation(before);
      var direct = false;

      if (t && t.is_pc && landed) {
        var profile = npcProfile(donorName);
        if (profile) {
          var enc = V().encounter;
          var shotPart = nourishShotPart(donor, t, landed);
          var shotSkill = nourishShotSkill(shotPart);
          var shotBonus = nourishShotBonus(shotSkill);
          var rhythmParts = usedShotParts(donor, t);

          /* 技巧战斗：射精量类被动，各限一次/场或一次 buff。 */
          if (techLevel('rhythm') >= 2 && rhythmParts.length >= 4 && enc && !enc._cccRhythmMl) {
            shotBonus += 1;
            enc._cccRhythmMl = true;
          }
          if (techLevel('aftertaste') >= 2 && aftertasteActive(s, donorName) && enc && !enc._cccAftertasteMl) {
            shotBonus += 1;
            enc._cccAftertasteMl = true;
          }
          if (techLevel('scent') >= 3 && s.scentKnown[donorName] && enc && !enc._cccScentMl) {
            shotBonus += 1;
            enc._cccScentMl = true;
          }
          if (techLevel('aftercare') >= 3 && s.aftercareShot > 0) {
            shotBonus += s.aftercareShot;
            s.aftercareShot = 0;
          }

          var shot = nextNpcShot(profile, shotBonus);
          if (shot > 0 && shotBonus > 0) {
            log('滋养：' + skillLabel(shotSkill) + ' 让这一发射精量 +' + shotBonus + ' ml。');
          }
          var est = ensureEncStamina(enc);
          if (shot > 0) {
            if (nourishLevel('Dancing') >= 2 && !nourishSuppressed() && enc && !enc._cccDanceStam) {
              spendNpcStamina(1, landed, donorName);
              enc._cccDanceStam = true;
            }
            if (techLevel('rhythm') >= 1 && rhythmParts.length >= 3 && enc && !enc._cccRhythmNeed) {
              addNeed(NEED.satisfaction, 30);
              enc._cccRhythmNeed = true;
            }
            if (techLevel('rhythm') >= 3 && rhythmParts.length >= 5 && est && enc && !enc._cccRhythmStam) {
              est.pc = Math.min(est.pcMax, est.pc + 1);
              est.flash = '节奏 · +1';
              enc._cccRhythmStam = true;
            }
            if (techLevel('pressure') >= 1 && dEntry && dEntry.npcMax > 0 && dEntry.npc / dEntry.npcMax <= 0.5 && enc && !enc._cccPressureNeed) {
              addNeed(NEED.satisfaction, 50);
              enc._cccPressureNeed = true;
            }
            if (techLevel('pressure') >= 2 && dEntry && dEntry.npcMax > 0 && dEntry.npc / dEntry.npcMax <= 0.3 && enc) {
              enc._cccPressure2 = true;
            }
            if (techLevel('pressure') >= 3 && dEntry && dEntry.npc <= 0 && enc && !enc._cccPressure3) {
              est.pc = Math.min(est.pcMax, est.pc + 1);
              est.flash = '压制 · +1';
              spendNpcStamina(1, landed, donorName);
              enc._cccPressure3 = true;
            }
            if (techLevel('aftertaste') >= 3 && aftertasteActive(s, donorName)) {
              var taste = s.aftertaste[donorName];
              if (taste && profile.flavor && taste.flavor === (profile.flavor && profile.flavor.name) && enc && !enc._cccAftertasteNeed) {
                addNeed(NEED.satisfaction, 100);
                enc._cccAftertasteNeed = true;
              }
            }
            if (techLevel('scent') >= 2 && s.scentKnown[donorName] && enc && !enc._cccScentArousal) {
              addNeed(NEED.arousal, 10);
              enc._cccScentArousal = true;
            }
            if (shotSkill === 'Breasts' && nourishLevel('Breasts') >= 2) {
              addNeed(NEED.satisfaction, 200);
              addNeed(NEED.arousal, 100);
              log('胸部滋养：乳交高潮满足 +200、兴奋 +100。');
            }
            if (['Hand', 'Oral', 'Anal', 'Foot', 'Breasts', 'Butt'].indexOf(shotSkill) >= 0) {
              applyPartBuff(shotSkill, 'shot', enc, donor);
            }
            if (landed && landed !== 'vagina' && landed !== 'anus') {
              triggerBodyTagPhase(profile, 'external', enc);
            }
            if (landed === 'face') {
              var faceLv = nourishLevel('Face');
              if (faceLv >= 1) {
                addNeed(NEED.satisfaction, 200);
                addNeed(NEED.arousal, 100);
              }
              if (faceLv >= 2) enc._cccFaceCost = true;
              if (faceLv >= 3) {
                donorStatCall(donor, 'add_arousal', 500);
                if (enc) {
                  if (!enc._cccFaceL3Sat) enc._cccFaceL3Sat = {};
                  if (!enc._cccFaceL3Sat[donorName]) {
                    enc._cccFaceL3Sat[donorName] = true;
                    donorStatCall(donor, 'add_satisfaction', 500);
                  }
                }
                log('面部专精：他颜射你时兴奋 +500；本场对他的第一次颜射再满足 +500。');
              }
              /* 0.19.0：被「精液效果」tag 的男的射到脸 → 滋补袋解锁开关打开（与脸上有没有残留无关）。 */
              var st0 = ensureState();
              if (!st0.nourishBag.unlocked && !st0.nourishArmed && !dreamSlotBusy(st0)) {
                var hasSemenTag = getSpecials(profile).some(function (x) { return x && x.type === 'semen'; });
                if (hasSemenTag) {
                  st0.nourishArmed = true;
                  log('脸上那点精液带着「精液效果」的余温。下一次长睡，它会试着长出来。');
                }
              }
            }
            /* 0.75.10：直灌只在内射（阴道 / 肛门）时触发；装不进袋就整发浪费，且不给奖励。 */
            var toPalate = hasSpecial(profile, '直灌赏味袋') &&
              (landed === 'vagina' || landed === 'anus') && !!ensureState().skills.taste;
            direct = !toPalate && !!(hasSpecial(profile, '深宫直送') && (landed === 'vagina' || landed === 'anus'));
            var palateInto = 0;
            if (toPalate) palateInto = storePalateDirect(landed, donorName, shot, profile);
            else if (direct) storeDirect(landed, donorName, shot, profile);
            else addDeposit(landed, donorName, shot, profile);
            // 0.6.0：内射文本（写进遭遇正文，不弹窗）+ 体力对抗
            pushCreampieText(profile, landed);
            fireLoadout('npcCum');
            fireMaleCum(profile, { direct: direct, palate: palateInto > 0 });
          }
          /* 0.86.1：体力按「射精」结算，不按「有没有 ml」结算。
           * 干射（profile.cur 见底）和空射也要扣，否则「再来一炮」永远结束不了。 */
          if (dEntry && !dEntry.drained) {
            spendNpcStamina(npcStamCost(shotPart || landed), landed, donorName);
            npcStamSettled = true;
            if (shot <= 0 && !dEntry.drained) {
              pushEncText(dryLine(donorName, 'male'));
              log('干射：' + donorName + ' 已经没有精液，体力照扣。');
            }
          }
        }
        // profile 为 null（无阴茎 / 非男性档案）时不写 deposit：
        // 没有真实 ml 来源，硬记 4 ml 只会制造永远吸不掉的脏数据。
      }

      /* 0.87.2：对方高潮不一定射在 PC 身上。
       * 被 PC 插入、拳交、穿戴式、射在地上/自己身上时 landed 为空，
       * 仍然要按“这次高潮”扣对方体力；液体和滋养效果仍只在落到 PC 身上时结算。 */
      if (!npcStamSettled && dEntry && !dEntry.drained && fName) {
        var fallbackPart = landed || (dEntry.kind === 'female' ? 'vagina' : null);
        if (nourishLevel('Dancing') >= 2 && !nourishSuppressed() &&
            dEntry.kind === 'male' && dEnc && !dEnc._cccDanceStam) {
          spendNpcStamina(1, fallbackPart, fName);
          dEnc._cccDanceStam = true;
        }
        var fallbackProfile = null;
        try { fallbackProfile = npcProfile(fName); } catch (eP) { fallbackProfile = null; }
        spendNpcStamina(npcStamCost(fallbackPart), fallbackPart, fName);
        npcStamSettled = true;
        if (!dEntry.drained && fallbackProfile && Number(fallbackProfile.cur) <= 0.05) {
          var fallbackKind = dEntry.kind === 'female' ? 'female' : (dEntry.kind === 'other' ? 'other' : 'male');
          pushEncText(dryLine(fName, fallbackKind));
          log('干射：' + fName + ' 已经没有' + (fallbackKind === 'female' ? '爱液' : '精液') + '，体力照扣。');
        }
      }

      /* 0.83.3：每场遭遇最多 +2 精华；满 cap 后长睡触发第一餐。 */
      if (s.awakened) return;
      if (!s.armed) return;
      if (typeof tags === 'function' && tags().includes('chargen')) return;
      if (!t || !t.is_pc) return;
      if (landed !== 'vagina') return;
      if (!t.cum_covering || !t.cum_covering.vagina) return;
      /* 0.84.x：记录「已经历过第一次阴道内射」；春梦只看这个，不再用精华数猜。 */
      s.firstVaginalCum = true;

      var enc = V().encounter;
      if (enc && enc._cccMealGain) return;
      if (enc) enc._cccMealGain = true;

      var cap0 = Math.max(1, Number(s.essenceCap) || 10);
      s.essence = Math.min(cap0, Math.round((Number(s.essence) || 0) + 2));
      s.essenceSeen = true;
      if (s.essence >= cap0) {
        s.awakeningPending = true;
        s.awakeningSource = 'essence';
        log('精华已满（' + s.essence + ' / ' + cap0 + '）：下一次长睡触发第一餐。');
      } else {
        log('第一餐进度：精华 ' + s.essence + ' / ' + cap0 + '（每场阴道内射 +2）。');
      }
    } catch (e) {
      console.error('[CCC] onDoCum failed', e);
    }
  }

//__U265 onSleep__
  function onSleep(minutes) {
    try {
      var s = ensureState();
      /* 0.54.0：体表爱液变干 / 主角爱液恢复 / 炼化到点 */
      try { advanceNectarTime(s, (Number(minutes) || 0) / 60); } catch (e0) { }
      var pm = nourishDreamMinutes();
      if (s.pendingPerception) {
        if ((minutes || 0) >= pm) {
          s.perceptionDreamSkill = s.pendingPerception.skill;
          s.dreamPending = 'perception';
          log('长睡 ' + minutes + ' 分钟，进入感知梦。');
        } else {
          log('睡眠 ' + (minutes || 0) + ' 分钟，不足 ' + pm + '；感知梦预约保留。');
        }
        return;
      }
      if (s.pendingUpgrade) {
        if (minutes >= pm) {
          settlePendingUpgrade(s);
        } else {
          log('睡眠 ' + (minutes || 0) + ' 分钟，不足 ' + pm + '；升级预约保留。');
        }
      }
      /* 0.19.0 优先级：感知梦（上面已 return）> 升级梦 > 觉醒梦 > 滋补袋。
       * 已经有梦占了这一觉就顺延，不再互相覆盖。 */
      if (s.dreamPending) return;

      /* 0.84.x：未觉醒时的梦只看精华 + 是否已经历第一次阴道内射。
       *   - 精华满 cap → 第一餐（不再要求长睡时体内有残留）
       *   - 已内射过、精华未满 → 春梦
       *   - 还没内射过 → 不触发（继续走滋补袋逻辑）
       * 两种都需要长睡（> 2 小时）。 */
      if (!s.awakened) {
        var capE = Math.max(1, Number(s.essenceCap) || 10);
        var ess = Number(s.essence) || 0;
        var canMeal = ess >= capE;
        var canWet = !!s.firstVaginalCum;
        if (canMeal || canWet) {
          if (!minutes || minutes < pm) {
            log('睡眠 ' + minutes + ' 分钟，不足 2 小时；第一餐 / 春梦未触发。');
            return;
          }
          if (canMeal) {
            s.dreamPending = 'meal';
            s.dreamHadCum = !!(V().pc && V().pc.cum_covering && V().pc.cum_covering.vagina);
            log('长睡 ' + minutes + ' 分钟：精华已满，第一餐开始。');
          } else {
            s.dreamPending = 'wet';
            log('长睡 ' + minutes + ' 分钟：春梦（精华 ' + ess + ' / ' + capE + '）。');
          }
          return;
        }
      }

      if (s.nourishArmed && !s.nourishBag.unlocked) {
        if (minutes >= pm) {
          s.dreamPending = 'nourish';
          log('长睡 ' + minutes + ' 分钟，脸上那点痕迹开始往身体里长。');
          return;
        }
        log('睡眠 ' + (minutes || 0) + ' 分钟，不足 ' + pm + '；滋补袋还没长出来。');
        return;
      }
    } catch (e) {
      console.error('[CCC] onSleep failed', e);
    }
  }

//__U266 dreamBodyMeal__
  function dreamBodyMeal(info) {
    var n = (info && Number(info.n)) || 0;
    var residue = n > 0
      ? '<p>身体比意识先醒。子宫旁，两侧袋腔慢慢张开，是折了太久的东西终于能呼吸。' +
        '十点精华在体内烧起来，热得发白；精液还留在里面，沉甸甸的，成了醒来的燃料。</p>' +
        '<p>下腹接着起了一道热。精液被烧成一线暖流，沿脊背散开。' +
        '醒来时，小腹是空的，像刚被腾空过。</p>'
      : '<p>身体比意识先醒。子宫旁，两侧袋腔慢慢张开，是折了太久的东西终于能呼吸。' +
        '十点精华在体内烧起来，热得发白；体内没有留下什么，那点热自己烧到了尽头。</p>' +
        '<p>下腹接着起了一道热，沿脊背散开。' +
        '醒来时，小腹是空的，像刚被腾空过。</p>';
    return '<p>梦里是一片水，温的，刚好漫过肩。</p>' + residue +
      '<p class="ccc-ok">觉醒完成：等级 1。双袋与赏味袋开放，「初袋·赏味」已点亮。</p>';
  }

//__U267 dreamBodyWet__
  function dreamBodyWet() {
    return '' +
      '<p>你梦见自己在没有尽头的夜里被反复追赶、抚摸、进入。</p>' +
      '<p>醒来时，床单湿了一小块，贴在腿边发凉。体内什么也没有留下——' +
      '两侧袋腔空着，贴在子宫两侧，在等真正的第一口。</p>' +
      '<p class="ccc-warn">还差一点。精华攒满 10 点后，长睡一次才能完成第一餐。</p>';
  }

//__U268 applyFirstMeal__
  function applyFirstMeal() {
    var s = ensureState();
    var pc = V().pc;
    var n = 0, ml = 0, donor = '未知';

    if (pc && pc.cum_covering && pc.cum_covering.vagina) {
      var raw = pc.cum_covering.vagina;
      n = cumCount(raw);
      ml = (s.deposits.vagina && s.deposits.vagina.length) ? depositMl('vagina') : cumMl(raw);
      if (Array.isArray(raw)) {
        donor = raw.filter(function (x, i, a) { return a.indexOf(x) === i; }).join('、') || donor;
      }
    }

    var burned = Math.max(0, Number(s.essence) || 0);
    s.essence = 0;
    s.awakened = true;
    s.level = 1;
    s.awakeningPending = false;
    s.awakeningSource = null;
    s.firstMeal = true;
    s.skills.firstBagTaste = 1;

    log('第一餐：' + burned + ' 点精华烧作觉醒；' +
      (n > 0 ? (n + ' 次 / ' + ml + ' ml 精液留在体内。') : '体内没有残留，不影响觉醒。'));
    return { n: n, ml: ml, burned: burned, stored: 0, converted: 0, gain: 0, overflow: 0 };
  }

//__U269 applyWetDream__
  function applyWetDream() {
    var s = ensureState();
    s.wetDreams++;
    /* 0.83.3：春梦只加欲望，不再影响觉醒进度（觉醒由精华决定）。 */

    try {
      setup.Needs.increase_need('Arousal', 800);
    } catch (e) {
      try { V().pc.add_arousal(800); } catch (e2) { console.error('[CCC] arousal failed', e2); }
    }
    try { V().pchorny = 1; } catch (e) { }

    log('春梦：觉醒未完成，欲望高涨。');
  }

//__U270 addDreamButton__
  function addDreamButton(body, label) {
    var wrap = document.createElement('div');
    wrap.className = 'ccc-dream-actions';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ccc-btn ccc-btn-primary';
    btn.textContent = label || '醒来';
    btn.setAttribute('data-ccc-key', 'dream:wake');
    btn.addEventListener('click', function () { Dialog.close(); });
    wrap.appendChild(btn);
    body.appendChild(wrap);
  }

//__U271 applyUpgradeDream__
  function applyUpgradeDream() {
    var s = ensureState();
    var d = s.upgradeDream;
    if (!d) return;
    if (d.kind === 'bag') {
      if (s.bagStage !== d.stage) {
        s.upgradeDream = null;
        return;
      }
      s.bagStage += 1;
      s.skills[d.skill] = 1;
      s.upgradeStory = '升级梦里，两侧袋腔被重新撑开。醒来时，双袋单侧容量到了 ' +
        bagCapOf(s) + ' ml；袋内精液已经被升级消耗一空。';
      syncBags(s);
      log('升级梦完成：双袋单侧 ' + bagCapOf(s) + ' ml。');
    } else if (d.kind === 'cap') {
      if (s.essenceCap !== d.cap) {
        s.upgradeDream = null;
        return;
      }
      s.essence = 0;
      s.essenceCap = d.next;
      s.upgradeStory = '升级梦里，精华在体内收束成一颗更亮的核。醒来时，精华上限到了 ' +
        s.essenceCap + '，旧的那点精华已经被烧尽。';
      syncBags(s);
      log('升级梦完成：精华上限 ' + s.essenceCap + '。');
    } else if (d.kind === 'cauldron') {
      s.cauldron.unlocked = true;
      s.skills.cauldron = 1;
      s.upgradeStory = '升级梦里，宫腔底部慢慢沉出一个新的小器皿。醒来时，小腹深处多了一点' +
        '沉甸甸的重量——它叫肉鼎。';
      log('升级梦完成：肉鼎已长成（宫腔新器官）。');
    } else if (d.kind === 'activeSkill') {
      var a = activeNourishLock(s);
      a.unlocked = true;
      a.on = false;
      s.upgradeStory = '升级梦里，那点被反复喂饱的知觉被一层薄薄的壳包住。醒来时，你能主动把它关上——' +
        '所有滋补暂时失效，但等级还在。';
      log('升级梦完成：主动技能「锁养」已解锁（默认关闭）。');
    }
    s.upgradeDream = null;
  }

//__U272 dreamBodyUpgrade__
  function dreamBodyUpgrade() {
    var s = ensureState();
    if (s.upgradeKind === 'activeSkill') {
      return '' +
        '<p>你梦见那些被喂熟的知觉一层层亮起来，又被一层很薄的壳慢慢包住。</p>' +
        '<p>壳不重，也不疼。你试着推了推，它没有碎，只是安静地合上。</p>' +
        '<p class="ccc-ok">升级完成：主动技能「锁养」已解锁，默认关闭。</p>';
    }
    if (s.upgradeKind === 'cauldron') {
      return '' +
        '<p>你梦见宫腔最深处有个点先热起来。不是满，' +
        '是有什么在皮下慢慢往下沉，最后停成一个浅浅的凹。</p>' +
        '<p>你伸手按了按小腹。那个凹的边缘一圈一圈，是只很小的鼎。</p>' +
        '<p class="ccc-ok">升级完成：肉鼎已长成。它会在宫腔里，等着接住下一次的东西。</p>';
    }
    if (s.upgradeKind === 'cap') {
      return '' +
        '<p>你梦见体内的精华一点点收拢，收成一颗核，越缩越亮。</p>' +
        '<p>醒来时，精华上限到了 <b>' + s.essenceCap + '</b>，旧的那点精华已经被烧尽。</p>' +
        '<p class="ccc-ok">升级完成：精华上限提升。</p>';
    }
    return '' +
      '<p>你梦见两侧袋腔被温热的水流重新撑开。先是一阵酸胀，随后是更深、更空的余地。' +
      '之前饮尽的那一袋重新铺开，连边缘都变宽了。</p>' +
      '<p>你醒来时，双袋已经被升级烧空，但单侧容量已经到了 <b>' +
      bagCapOf(s) + ' ml</b>。</p>' +
      '<p class="ccc-ok">升级完成：袋腔容量提升，双袋清空。</p>';
  }

//__U273 applyNourishBagUnlock__
  function applyNourishBagUnlock() {
    var s = ensureState();
    s.nourishBag.unlocked = true;
    s.nourishBag.cap = 10;
    s.nourishBag.slots = 3;
    s.nourishBagPending = false;
    s.nourishArmed = false;
    syncNourishBag(s);
    log('滋补袋长成：初始 10 ml / 3 槽。');
  }

//__U274 dreamBodyNourish__
  function dreamBodyNourish() {
    return '' +
      '<p>你梦见脸上的那点精液没有干，反而沿着皮肤往下渗。它没有进嘴，也没有进袋，' +
      '而是在子宫上方停住，成了一颗温热的种子。</p>' +
      '<p>醒来时，小腹上方多了一个空着的小袋。它不属于储精，也不属于赏味——' +
      '它只等精液装到满，再把温度送回身上的某个部位。</p>' +
      '<p class="ccc-ok">新器官：滋补袋。初始 10 ml / 3 槽。' +
      '在器官页把储精袋里的精液转进去，再点部位 L4+ 的「滋养」。</p>';
  }

//__U275 showDream__
  function showDream() {
    try {
      var s = ensureState();
      if (!s.dreamPending) return;
      var type = s.dreamPending;

      var title = type === 'meal' ? '魅魔觉醒 · 第一餐' :
        type === 'upgrade' ? '魅魔觉醒 · 升级梦' :
        type === 'perception' ? '魅魔觉醒 · 感知梦' :
        type === 'nourish' ? '滋补袋 · 长成' : '魅魔觉醒 · 春梦';
      var body = Dialog.setup(title, 'ccc-dream');
      if (!body || !body.appendChild) body = document.getElementById('ui-dialog-body');
      if (!body) return;   /* 先确认宿主，再清 pending，避免梦丢失 */
      s.dreamPending = null;
      body.innerHTML = '';

      if (type === 'meal') {
        var meal = applyFirstMeal();
        body.innerHTML = dreamBodyMeal(meal);
      } else if (type === 'upgrade') {
        body.innerHTML = dreamBodyUpgrade();
      } else if (type === 'perception') {
        var pname = s.perceptionDreamSkill && PERCEPTION_SKILLS[s.perceptionDreamSkill]
          ? PERCEPTION_SKILLS[s.perceptionDreamSkill].name : '感知';
        applyPerceptionDream();
        body.innerHTML = dreamBodyPerception(pname);
      } else if (type === 'nourish') {
        applyNourishBagUnlock();
        body.innerHTML = dreamBodyNourish();
      } else {
        applyWetDream();
        body.innerHTML = dreamBodyWet();
      }
      addDreamButton(body, '继续');
      Dialog.open();
    } catch (e) {
      console.error('[CCC] showDream failed', e);
    }
  }

//__U276 entryKey__
  function entryKey(kind, name) { return kind + ':' + name; }

//__U277 collectCarriers__
  function collectCarriers() {
    var names = maleNpcNames();
    var map = {};
    names.forEach(function (n) {
      var p = npcProfile(n);
      if (!p) return;
      if (p.flavor) (map[entryKey('flavor', p.flavor.name)] || (map[entryKey('flavor', p.flavor.name)] = [])).push(p);
      getSpecials(p).forEach(function (t) {
        var k = entryKey(t.type, t.name);
        (map[k] || (map[k] = [])).push(p);
      });
    });
    return { names: names, map: map };
  }

//__U278 allEntryKeys__
  function allEntryKeys() {
    var keys = [];
    BASE_FLAVORS.concat(COMPOSITE_FLAVORS).forEach(function (f) { keys.push(entryKey('flavor', f.name)); });
    SPECIAL_TAGS.forEach(function (t) { keys.push(entryKey(t.type, t.name)); });
    return keys;
  }

//__U279 auditCoverage__
  function auditCoverage(minPerEntry) {
    minPerEntry = Math.max(1, Number(minPerEntry) || 1);
    var fixed = [];
    var guard = 0;
    var lastTotal = 0;
    while (guard++ < 6) {
      var snap = collectCarriers();
      var map = snap.map;
      var profiles = snap.names.map(npcProfile).filter(Boolean);
      lastTotal = profiles.length;
      var blanks = profiles.filter(function (p) { return p.blank; });
      var triples = profiles.filter(function (p) { return p.genCount === 3; });
      var changed = 0;

      allEntryKeys().forEach(function (key) {
        var have = (map[key] || []).length;
        if (have >= minPerEntry) return;
        var kind = key.split(':')[0];
        var name = key.slice(kind.length + 1);
        var def = kind === 'flavor'
          ? FLAVORS.filter(function (f) { return f.name === name; })[0]
          : SPECIAL_TAGS.filter(function (t) { return t.name === name; })[0];
        if (!def) return;

        // 1) 留白池：直接加一条，变成单效果
        while (have < minPerEntry && blanks.length) {
          var b = blanks.shift();
          if (kind === 'flavor') {
            b.flavor = currentSemenEntry(FLAVORS, def);
          } else {
            b.specials = getSpecials(b).concat([def]);
            b.special = b.specials[0] || null;
          }
          b.blank = false;
          b.genCount = (b.genCount || 0) + 1;
          b.coverageFixed = true;
          have++;
          changed++;
          fixed.push(name + '←留白');
        }

        // 2) 三者池：同类型换一条，效果数不变
        while (have < minPerEntry && triples.length) {
          var t = triples.shift();
          if (!t || t.genCount !== 3) continue;
          if (kind === 'flavor') {
            if (!t.flavor) continue;
            t.flavor = currentSemenEntry(FLAVORS, def);
          } else {
            // 保留其它类型，把同类型的那条换掉
            var kept = getSpecials(t).filter(function (x) { return x.type !== def.type; });
            t.specials = kept.concat([def]);
            t.special = t.specials[0] || null;
          }
          t.coverageFixed = true;
          have++;
          changed++;
          fixed.push(name + '←三者');
        }
      });

      /* 0.76.0：换掉同类型 tag 可能让别的键掉载体，重新收集再补一轮，直到稳定。 */
      if (!changed) break;
    }

    var finalMap = collectCarriers().map;
    var failed = allEntryKeys().filter(function (key) {
      return (finalMap[key] || []).length < minPerEntry;
    });
    if (fixed.length) log('覆盖审计：补位 ' + fixed.length + ' 条（' + fixed.join('、') + '）。');
    if (failed.length) log('覆盖审计：仍缺 ' + failed.join('、') + '（没有可用的补位池）。');
    if (!fixed.length && !failed.length) log('覆盖审计：所有条目都有人携带，无需补位。');
    return { fixed: fixed, failed: failed, total: lastTotal };
  }

//__U280 maleNpcNames__
  function maleNpcNames() {
    var people = V().people || {};
    return Object.keys(people).filter(function (n) {
      if (!n || n === 'PC' || !people[n] || people[n].dead) return false;
      try {
        var g = setup.people.get_gender(n);
        if (g === 'male' || g === 'man' || g === 'transgender male') return true;
      } catch (e) { }
      return Number(people[n]['penis size']) > 0;
    });
  }

//__U281 injectTestSample__
  function injectTestSample() {
    var s = ensureState();
    addToPool('vagina', 4, '测试样本', {
      flavor: FLAVORS[0].name,
      special: SPECIAL_TAGS[0].name,
      specials: [SPECIAL_TAGS[0].name]
    });
    s.totalMl += 4;
    log('测试：向储精袋注入 4 ml 特殊样本。');
  }

//__U282 sampleSemen__
  function sampleSemen() {
    var names = maleNpcNames();
    var counts = { normal: 0, flavor: 0, oneSpecial: 0, bothSpecial: 0 };
    names.forEach(function (n) {
      var p = npcProfile(n);
      if (!p) return;
      var specials = getSpecials(p);
      if (specials.length >= 2) counts.bothSpecial++;
      else if (specials.length === 1) counts.oneSpecial++;
      else if (p.flavor) counts.flavor++;
      else counts.normal++;
    });
    log('抽样 ' + names.length + ' 男性：普通 ' + counts.normal + ' / 仅风味 ' + counts.flavor +
      ' / 风味+单特殊 ' + counts.oneSpecial + ' / 风味+双特殊 ' + counts.bothSpecial + '。');
    console.log('[CCC] semen sample', counts);
  }

//__U283 inspectSemenTarget__
  function inspectSemenTarget() {
    var name = V().npctodisplay || V().eventnpc;
    if (name && typeof name === 'object') name = name.person;
    if (!name) {
      log('当前没有可查看的 NPC。');
      return;
    }
    var p = npcProfile(name);
    if (!p) {
      log(name + '：没有男性精液档案。');
      return;
    }
    var specials = getSpecials(p).map(function (x) { return x.name; }).join('、') || '无';
    log(name + '：精液 ' + p.cur.toFixed(1) + '/' + p.cap + ' ml，恢复 1–3 ml / 2 小时，风味 ' +
      (p.flavor ? p.flavor.name : '无') + '，特殊 ' + specials + (p.debugForced ? '（调试覆盖）' : '') + '。');
  }

//__U284 unlockSenses__
  function unlockSenses() {
    var s = ensureState();
    ['senseCapacity', 'senseFlavor', 'senseBody', 'senseSemen', 'senseSpecial'].forEach(function (id) { s.skills[id] = 1; });
    s.skills.taste = 1;
    log('测试：已解锁容量/风味/体质/精液感知 + 魅魔品鉴。');
  }

//__U285 forceAllFlavorBuff__
  function forceAllFlavorBuff() {
    var names = maleNpcNames();
    var count = 0;
    var bodyTags = SPECIAL_TAGS.filter(function (x) { return x.type !== 'semen'; });
    var semenTags = SPECIAL_TAGS.filter(function (x) { return x.type === 'semen'; });
    names.forEach(function (n) {
      var p = npcProfile(n);
      if (!p) return;
      p.flavor = p.flavor || FLAVORS[Math.floor(hash01(n + '|ff') * FLAVORS.length)];
      p.specials = [bodyTags[0], semenTags[0]];
      p.special = p.specials[0];
      p.cur = p.cap;
      p.debugForced = true;
      count++;
    });
    log('测试：已为 ' + count + ' 个男性强制写入风味 + 体质特殊 + 精液特殊。');
  }

//__U286 testSnapshot__
  function testSnapshot() {
    var v = V();
    return {
      s: JSON.parse(JSON.stringify(ensureState())),
      needs: JSON.parse(JSON.stringify(v.pcneeds || {})),
      encounter: v.encounter,
      cum: v.pc && v.pc.cum_covering ? JSON.parse(JSON.stringify(v.pc.cum_covering)) : {}
    };
  }

//__U287 testRestore__
  function testRestore(snap) {
    var v = V();
    v.ccc = snap.s;
    v.pcneeds = snap.needs;
    v.encounter = snap.encounter;
    if (v.pc) v.pc.cum_covering = snap.cum;
  }

//__U288 testRun__
  function testRun(name, fn) {
    var snap = testSnapshot();
    var result;
    try {
      result = fn();
    } catch (e) {
      result = { ok: false, detail: (e && e.message ? e.message : String(e)) + ' @ ' + ((e && e.stack) ? String(e.stack).split('\n').slice(1,4).join(' | ') : '') };
    } finally {
      testRestore(snap);
    }
    log((result.ok ? '[PASS] ' : '[FAIL] ') + name + '：' + result.detail);
    return result.ok;
  }

//__U289 testMale__
  function testMale() {
    var names = maleNpcNames();
    if (names.length) return names[0];
    try {
      if (setup.add_random_npc) {
        var created = setup.add_random_npc(1, ['male'], ['student']);
        if (created) return created;
      }
    } catch (e) { }
    throw new Error('没有男性 NPC');
  }

//__U290 testDirect__
  function testDirect() {
    var name = testMale();
    var p = npcProfile(name);
    if (!p) throw new Error('档案生成失败');
    p.specials = [SPECIAL_TAGS.filter(function (x) { return x.id === 'direct'; })[0]];
    p.special = p.specials[0];
    p.cur = p.cap;
    var s = ensureState();
    s.storage.cap = 20;
    s.storage.pool = [];
    syncStorage();
    s.essence = 0;
    V().pc.cum_covering = { vagina: [name] };
    storeDirect('vagina', name, 5, p);
    var ok = Math.abs(s.storage.ml - 5) < 0.01 && !V().pc.cum_covering.vagina;
    return { ok: ok, detail: '储精袋 ' + s.storage.ml.toFixed(1) + ' ml，残留' + (V().pc.cum_covering.vagina ? '仍在' : '已清除') };
  }

//__U291 testOverflow__
  function testOverflow() {
    var name = testMale();
    var p = npcProfile(name);
    if (!p) throw new Error('档案生成失败');
    p.specials = [SPECIAL_TAGS.filter(function (x) { return x.id === 'overflow'; })[0]];
    p.special = p.specials[0];
    var s = ensureState();
    s.essence = 0;
    s.essenceCap = 500;
    var expected = Math.round(4 * effectiveConversionRate() * nourishOverflowRate());
    var gain = overflowEssence(4, [p]);
    return { ok: gain === expected, detail: '预期 +' + expected + ' 精华，实际 +' + gain };
  }

//__U292 testGift__
  function testGift() {
    var name = testMale();
    var p = npcProfile(name);
    if (!p) throw new Error('档案生成失败');
    p.specials = [SPECIAL_TAGS.filter(function (x) { return x.id === 'gift'; })[0]];
    p.special = p.specials[0];
    var s = ensureState();
    s.essence = 0;
    s.essenceCap = 500;
    V().encounter = { partners: function () { return [{ person: name, name: name }]; } };
    onPcOrgasm(V().pc, null);
    var first = s.essence;
    onPcOrgasm(V().pc, null);
    var second = s.essence - first;
    var giftEssence = (TAG_EFFECTS['绝顶贡礼'] || {}).essence || 0;
    return { ok: first === giftEssence && second === 0, detail: '第一次 +' + first + '，第二次 +' + second };
  }

//__U293 testAfterglow__
  function testAfterglow() {
    var s = ensureState();
    s.afterglowUntil = 0;
    applyMaleTag('余韵烙印');
    return { ok: s.afterglowUntil > gameHours(), detail: '余韵到 ' + s.afterglowUntil + '，当前 ' + gameHours() };
  }

//__U294 runSpecialTests__
  function runSpecialTests() {
    var results = [
      testRun('深宫直送', testDirect),
      testRun('溢满反哺', testOverflow),
      testRun('绝顶贡礼', testGift),
      testRun('余韵烙印', testAfterglow)
    ];
    var pass = results.filter(Boolean).length;
    log('特殊效果自检：' + pass + ' / ' + results.length + ' 通过。');
    return { pass: pass, total: results.length };
  }

//__U295 runOneSpecialTest__
  function runOneSpecialTest(id) {
    var map = {
      direct: testDirect, overflow: testOverflow, gift: testGift, afterglow: testAfterglow
    };
    var names = { direct: '深宫直送', overflow: '溢满反哺', gift: '绝顶贡礼', afterglow: '余韵烙印' };
    if (map[id]) testRun(names[id], map[id]);
  }

//__U296 buildDebugGrid__
  function buildDebugGrid(refresh) {
    var s = ensureState();
    var grid = document.createElement('div');
    grid.className = 'ccc-debug-grid';

    function section(title) {
      var h = document.createElement('div');
      h.className = 'ccc-debug-section';
      h.textContent = title;
      grid.appendChild(h);
    }
    function btn(label, fn) {
      grid.appendChild(makeButton(label, function () {
        fn();
        refresh();
      }));
    }
    function ensurePc() {
      var pc = V().pc;
      if (!pc) return null;
      if (!pc.cum_covering) pc.cum_covering = {};
      return pc;
    }
    function addResidue(loc, ml) {
      var pc = ensurePc();
      if (!pc) return;
      var name = '调试NPC';
      pc.cum_covering[loc] = [name];
      s.deposits[loc] = [{ donor: name, route: loc, ml: ml, flavor: '乳腥', specials: [{ name: '浓精' }] }];
      log('调试：' + loc + ' 残留 +' + ml + ' ml。');
    }
    function debugEntry(donor, ml, flavor, body, semen) {
      var e = { donor: donor, route: 'debug', ml: ml, flavor: flavor };
      var sp = [];
      if (body) sp.push({ name: body });
      if (semen) sp.push({ name: semen });
      if (sp.length) e.specials = sp;
      return e;
    }
    function fillSide(side, ml, donor, flavor, body, semen) {
      var free = bagFree(s, side);
      var take = Math.min(free, ml);
      if (take <= 0) return 0;
      s.bags[side].donors.push(debugEntry(donor, take, flavor, body, semen));
      syncBags(s);
      return take;
    }
    function fillBoth(ml, donorPrefix) {
      fillSide('L', ml, donorPrefix + '左', '乳腥', '深宫直送', '浓精');
      fillSide('R', ml, donorPrefix + '右', '甜腻', '余韵烙印', '淫浸');
      log('调试：双袋各填 ' + ml + ' ml。');
    }
    function clearBags() {
      s.bags.L.donors = [];
      s.bags.R.donors = [];
      syncBags(s);
      log('调试：双袋已清空。');
    }
    function fillVisualStage(stage) {
      s.bagStage = Math.max(1, Math.min(3, stage));
      syncBags(s);
      s.bags.L.donors = [];
      s.bags.R.donors = [];
      var cap = bagCapOf(s);
      var set = [
        ['林越', '乳腥', '深宫直送', '浓精'],
        ['周野', '甜腻', '余韵烙印', '淫浸'],
        ['沈闻', '麝膻', '绝顶贡礼', '溢满反哺'],
        ['季沉', '潮咸', '直灌赏味袋', null],
        ['顾临', '铁锈', '深宫直送', '浓精'],
        ['白榆', '酸酵', '余韵烙印', '淫浸']
      ];
      var parts = [0.22, 0.18, 0.16, 0.14, 0.12, 0.10];
      ['L', 'R'].forEach(function (side) {
        set.forEach(function (row, i) {
          fillSide(side, cap * parts[i], row[0], row[1], row[2], row[3]);
        });
      });
      s.unlocks.anal = true;
      s.unlocks.swallow = true;
      s.unlocks.body = true;
      s.nourish.Physical = 3;
      s.taste.pool = [];
      s.taste.pool.push(debugEntry('林越', 2, '乳腥', '深宫直送', '浓精'));
      s.taste.pool.push(debugEntry('周野', 2, '甜腻', '余韵烙印', '淫浸'));
      syncTaste();
      s.ovaries.L.donors = [debugEntry('沈闻', 5, '麝膻', '绝顶贡礼', '溢满反哺')];
      s.ovaries.R.donors = [debugEntry('顾临', 4, '铁锈', '深宫直送', '浓精')];
      s.lastOvaryTick = gameHours();
      log('调试：视觉套餐已铺满（阶段 ' + s.bagStage + '，六来源 + 双袋 + 赏味 + 卵巢）。');
    }
    function unlockAllSkills() {
      s.level = Math.max(Number(s.level) || 0, 5);
      s.awakened = true;
      s.bagStage = 3;
      s.essenceSeen = true;
      s.essenceCap = 100;
      s.essence = Math.max(Math.round(Number(s.essence) || 0), 100);
      s.bagUpgrades = { taste: 2, nourish: 2, tag: 2 };
      s.taste.unlocked = true;
      s.nourishBag.unlocked = true;
      s.cauldron.unlocked = true;
      ['bagExpand', 'abyssCapacity', 'firstBagTaste', 'taste', 'certifier',
        'senseCapacity', 'senseFlavor', 'senseBody', 'senseSemen', 'senseSpecial'].forEach(function (k) {
        s.skills[k] = 1;
      });
      (typeof NOURISH_SKILLS !== 'undefined' ? NOURISH_SKILLS : []).forEach(function (id) {
        s.nourish[id] = NOURISH_MAX;
      });
      ['rhythm', 'pressure', 'aftercare', 'aftertaste', 'scent'].forEach(function (id) {
        s.techniques[id] = 3;
      });
      s.unlocks = { anal: true, swallow: true, body: true };
      s.pendingUpgrade = null;
      s.pendingPerception = null;
      s.dreamPending = null;
      try { syncBags(s); syncTaste(); } catch (e) { }
      log('调试：已解锁全部技能（袋 3 档 / 精华 100 / 滋养满级 / 技巧满级 / 全部开关）。');
    }
    function giveTestPills() {
      var sets = [
        ['flavor', '乳腥'], ['flavor', '甜腻'], ['body', '体热'], ['body', '肌紧'],
        ['fx', '润养'], ['fx', '暖宫'], ['semen', '浓精'], ['semen', '淫浸']
      ];
      var got = 0;
      for (var i = 0; i < 10; i++) {
        var x = sets[i % sets.length];
        var use = x[0] === 'semen' ? 'male' : 'female';
        if (addPill(s, x[0], x[1], '调试', 'debug', use)) got++;
      }
      log('调试：获得 ' + got + ' 颗丹药（当前 ' + pillList(s).length + ' / ' + PILL_CAP + ' 颗）。');
    }
    function simulateRefine() {
      s.cauldron.unlocked = true;
      s.cauldron.semenPool = [{
        donor: '调试男', ml: 5, flavor: '乳腥',
        bodyTags: ['深宫直送'], semenTags: ['浓精']
      }];
      s.cauldron.semen = 5;
      s.cauldron.own = 5;
      s.cauldron.female = [];
      log('调试：已放入 5 ml 三 tag 精液 + 5 ml 主角爱液（可以真炼化，3 个 tag）。');
    }
    function simulateAlchemy() {
      s.cauldron.unlocked = true;
      s.cauldron.semenPool = [{
        donor: '调试男', ml: 10, flavor: '乳腥',
        bodyTags: ['深宫直送'], semenTags: ['浓精']
      }];
      s.cauldron.semen = 10;
      s.cauldron.own = 1;
      s.cauldron.female = [];
      unlockBlueprint(s, 'semen', '浓精', '调试');
      log('调试：已放入 10 ml 三 tag 精液 + 1 ml 主角爱液，并解锁「浓精」丹方。');
    }

    /* ===== 一 · 常用资源 ===== */
    section('一 · 常用资源');
    btn('解锁全部技能', unlockAllSkills);
    btn('精华 +10', function () { s.essence = Math.min(s.essenceCap, (Number(s.essence) || 0) + 10); s.essenceSeen = true; log('调试：精华 +10。'); });
    btn('精华 +50', function () { s.essence = Math.min(s.essenceCap, Math.round((Number(s.essence) || 0) + 50)); s.essenceSeen = true; log('调试：精华 +50。'); });
    btn('精华填满', function () { s.essence = s.essenceCap; s.essenceSeen = true; log('调试：精华已填满。'); });
    btn('精华清零', function () { s.essence = 0; log('调试：精华清零（页面不会消失）。'); });
    btn('推进 24 小时', function () {
      try { State.variables.gameday = (Number(State.variables.gameday) || 0) + 1; } catch (e) { }
      log('调试：时间 +24h。');
    });
    btn('长睡 120 分钟', function () { onSleep(120); log('调试：已触发 120 分钟长睡结算。'); });
    btn('短睡 60 分钟', function () { onSleep(60); log('调试：已触发 60 分钟短睡。'); });
    btn('双袋填满（当前档）', function () { fillBoth(bagCapOf(s), '调试'); });
    btn('清空双袋', clearBags);
    btn('强制档位 1', function () { s.bagStage = 1; syncBags(s); log('调试：档位 1。'); });
    btn('强制档位 2', function () { s.bagStage = 2; syncBags(s); log('调试：档位 2。'); });
    btn('强制档位 3', function () { s.bagStage = 3; syncBags(s); log('调试：档位 3。'); });
    btn('双卵巢各填满 10', function () {
      ['L', 'R'].forEach(function (side) {
        var free = ovaryFree(s, side);
        if (free > 0) s.ovaries[side].donors.push(debugEntry('卵巢填满' + side, free, side === 'L' ? '乳腥' : '甜腻', '深宫直送', side === 'L' ? '浓精' : '淫浸'));
      });
      log('调试：双卵巢各填满 10 ml。');
    });
    btn('清空卵巢', function () { s.ovaries.L.donors = []; s.ovaries.R.donors = []; log('调试：双卵巢已清空。'); });
    btn('快进卵巢 1 小时', function () {
      s.lastOvaryTick = gameHours() - 1;
      var ml = processOvaries();
      log('调试：卵巢快进 1 小时，转化 ' + ml.toFixed(1) + ' ml → 精华 +' +
        (Math.round(Number(s.lastOvaryGain) || 0)) + '。');
    });

    /* ===== 二 · 成长与梦 ===== */
    section('二 · 成长与梦');
    btn('直接觉醒', function () {
      s.awakened = true;
      s.level = 1;
      s.awakeningPending = false;
      s.dreamPending = null;
      s.skills.firstBagTaste = 1;
      log('调试：直接觉醒。');
    });
    btn('解锁容量感知', function () { unlockCapacitySense(); });
    btn('感知全解锁', function () {
      s.skills.senseCapacity = 1;
      s.skills.senseFlavor = 1;
      s.skills.senseBody = 1;
      s.skills.senseSemen = 1;
      log('调试：四段感知已全部解锁。');
    });
    btn('立即完成感知梦', function () {
      if (!s.pendingPerception) { log('调试：当前没有感知梦预约。'); return; }
      s.perceptionDreamSkill = s.pendingPerception.skill;
      s.dreamPending = 'perception';
      Dialog.close();
      showDream();
    });
    btn('预约袋升级', function () {
      if (!requestBagUpgrade()) log('调试：袋升级预约失败（条件不足或已有预约）。');
    });
    btn('预约 cap 升级', function () {
      if (!requestCapUpgrade()) log('调试：cap 预约失败（条件不足或已有预约）。');
    });
    btn('清空预约 / 梦境槽', function () {
      s.pendingUpgrade = null;
      s.pendingPerception = null;
      s.awakeningPending = false;
      s.nourishArmed = false;
      s.dreamPending = null;
      log('调试：梦境槽已清空。');
    });
    btn('预约感知梦', function () {
      s.pendingUpgrade = null; s.pendingPerception = null;
      s.awakeningPending = false; s.nourishArmed = false; s.dreamPending = null;
      s.pendingPerception = { skill: 'senseFlavor', cost: 0 };
      log('调试：已预约感知梦（风味感知）。长睡 ≥' + nourishDreamMinutes() + ' 分钟触发。');
    });
    btn('预约觉醒梦', function () {
      s.pendingUpgrade = null; s.pendingPerception = null;
      s.nourishArmed = false; s.dreamPending = null;
      s.awakened = false;
      s.awakeningPending = true;
      log('调试：已挂起觉醒梦。长睡 ≥' + nourishDreamMinutes() +
        ' 分钟触发（阴道有精液=第一餐，没有=春梦）。');
    });
    btn('预约滋补袋梦', function () {
      s.pendingUpgrade = null; s.pendingPerception = null;
      s.awakeningPending = false; s.dreamPending = null;
      s.nourishBag.unlocked = false;
      s.nourishArmed = true;
      log('调试：已挂起滋补袋梦。长睡 ≥' + nourishDreamMinutes() + ' 分钟触发。');
    });
    btn('预约袋升级梦', function () {
      s.pendingPerception = null; s.awakeningPending = false;
      s.nourishArmed = false; s.dreamPending = null;
      fillBoth(bagCapOf(s), '调试');
      if (!requestBagUpgrade()) log('调试：袋升级预约失败（档位 / 双袋 / 已有预约）。');
      else log('调试：袋升级已预约，长睡 ≥' + nourishDreamMinutes() + ' 分钟进入第一阶段（饮尽双袋）。');
    });
    btn('强制第一餐梦', function () {
      s.awakeningPending = true;
      s.dreamPending = 'meal';
      s.dreamHadCum = true;
      Dialog.close();
      showDream();
    });
    btn('强制春梦', function () {
      s.awakeningPending = true;
      s.dreamPending = 'wet';
      s.dreamHadCum = false;
      Dialog.close();
      showDream();
    });
    btn('身体素质 3', function () { s.nourish.Physical = 3; log('调试：身体素质 3。'); });
    btn('身体素质 0', function () { s.nourish.Physical = 0; log('调试：身体素质 0。'); });
    btn('解锁全部吸收', function () {
      s.unlocks.anal = true;
      s.unlocks.swallow = true;
      s.unlocks.body = true;
      log('调试：四级吸收全部解锁。');
    });
    btn('清空吸收解锁', function () {
      s.unlocks.anal = false;
      s.unlocks.swallow = false;
      s.unlocks.body = false;
      log('调试：吸收解锁已清空。');
    });
    btn('+8 ml 阴道残留', function () { addResidue('vagina', 8); });
    btn('+8 ml 肛门残留', function () { addResidue('anus', 8); });
    btn('+8 ml 口腔残留', function () { addResidue('mouth', 8); });
    btn('+8 ml 体表残留', function () { addResidue('breasts', 8); });

    /* ===== 三 · 肉鼎与丹药 ===== */
    section('三 · 肉鼎与丹药');
    btn('解锁肉鼎', function () { s.cauldron.unlocked = true; log('调试：肉鼎已解锁。'); });
    btn('肉鼎灌满（8 / 6 / 6）', function () {
      s.cauldron.own = 8;
      s.cauldron.semen = 6;
      s.cauldron.semenPool = [{ donor: '调试男', ml: 6, flavor: '乳腥', bodyTags: ['深宫直送'], semenTags: ['浓精'] }];
      s.cauldron.female = [{ donor: '调试女', ml: 6, flavor: '乳香', body: '体热', fx: '润养' }];
      log('调试：肉鼎已灌满 8 / 6 / 6 ml。');
    });
    btn('清空肉鼎', function () { clearCauldron(); log('调试：肉鼎已清空。'); });
    btn('模拟炼化（5 + 5 ml）', simulateRefine);
    btn('模拟炼丹（10 + 1 ml）', simulateAlchemy);
    btn('试炼化（女）', function () { tryRefine('nectar'); });
    btn('试炼化（男）', function () { tryRefine('semen'); });
    btn('试炼丹', function () { tryAlchemy(); });
    btn('立刻到点', function () {
      if (s.cauldron.job) { s.cauldron.job.endHour = gameHours() - 1; log('调试：炼制已到点。'); }
      else log('调试：现在没有炼制任务。');
    });
    btn('收取成果', function () { if (!collectCauldronResult()) log('调试：没有可收取的成果。'); });
    btn('肉鼎状态', function () {
      var j = s.cauldron.job;
      log('调试：肉鼎 ' + round1(cauldronTotalMl(s)) + '/' + CAULDRON_CAP + ' ml；' +
        (j ? (j.kind + (j.fake ? '（假）' : '') + ' 还剩 ' + cauldronJobLeft(s) + 'h') : '空闲') +
        '；' + (s.cauldron.result ? '有成果待收取' : '无成果'));
    });
    btn('获取一些丹药', giveTestPills);
    btn('直接给 3 颗丹', function () {
      var bp = (s.blueprints || [])[0];
      if (!bp) { log('调试：还没有丹方，先去炼化。'); return; }
      for (var i = 0; i < 3; i++) addPill(s, bp.cat, bp.name, '调试', 'alchemy', bp.use || pillUse(bp.cat));
      log('调试：给了 3 颗 ' + bp.name + ' 丹。');
    });
    btn('学会风味（乳腥）', function () { learnTag(s, 'flavor', '乳腥', '调试'); log('调试：学会 风味「乳腥」。'); });
    btn('学会体质（体热）', function () { learnTag(s, 'body', '体热', '调试'); log('调试：学会 体质「体热」。'); });
    btn('学会爱液效果（润养）', function () { learnTag(s, 'fx', '润养', '调试'); log('调试：学会 爱液效果「润养」。'); });
    btn('全部卸下', function () { s.loadout = { flavor: null, body: [], fx: [] }; log('调试：赋相已清空。'); });

    /* ===== 四 · 帖子与榜单 ===== */
    section('四 · 帖子与榜单');
    btn('清空帖子', function () {
      s.find.posts = [];
      s._findPost = null;
      s._findCompose = false;
      log('调试：帖子已清空。');
    });
    btn('打印帖子 / 榜单状态', function () {
      log('调试：帖子 ' + (s.find.posts || []).length + ' 条；姐妹榜 ' +
        ((s.board && s.board.entries) || []).length + ' 人；兄弟榜 ' +
        ((s.bro && s.bro.entries) || []).length + ' 人。');
    });
    btn('全员头牌', function () { s.testAllChamp = true; log('调试：所有 NPC 都挂上「头牌」（仅测试，关掉面板后生效）。'); });
    btn('清除头牌', function () { s.testAllChamp = false; log('调试：已清除测试用的「头牌」。'); });

    /* ===== 五 · NPC 与标签 ===== */
    section('五 · NPC 与标签');
    btn('双袋风味 / 体质 / 精液样本', function () {
      clearBags();
      fillBoth(Math.min(bagCapOf(s), 5), '样本');
      log('调试：已注入双袋视觉样本。');
    });
    btn('随机精液样本', function () {
      clearBags();
      var bodies = SPECIAL_TAGS.filter(function (t) { return t.type === 'body'; });
      var semens = SPECIAL_TAGS.filter(function (t) { return t.type === 'semen'; });
      ['L', 'R'].forEach(function (side, si) {
        for (var i = 0; i < 3; i++) {
          var free = bagFree(s, side);
          if (free <= 0.001) break;
          var ml = Math.min(free, Math.round((1 + Math.random() * 2.4) * 10) / 10);
          var fl = FLAVORS[(si * 3 + i * 2 + 1) % FLAVORS.length];
          var bd = bodies[(si * 2 + i) % bodies.length];
          var sm = semens[(si + i * 2) % semens.length];
          s.bags[side].donors.push(debugEntry('随机' + side + (i + 1), ml,
            fl ? fl.name : '乳腥', bd ? bd.name : null, sm ? sm.name : null));
        }
      });
      syncBags(s);
      log('调试：双袋随机样本已注入。');
    });
    btn('赏味袋样本', function () {
      s.taste.pool.push(debugEntry('赏味样本', 3, '麝膻', '深宫直送', '浓精'));
      syncTaste();
      log('调试：已注入赏味袋样本。');
    });
    btn('滋补袋填满 10 ml', function () {
      s.nourishBag.unlocked = true;
      s.nourishBag.pool = [
        debugEntry('滋补样本A', 3, '蜜蜡', '体热', '暖流'),
        debugEntry('滋补样本B', 3, '药苦', '肌紧', '润袋'),
        debugEntry('滋补样本C', 2, '烟熏', '痛觉敏', '淫浸'),
        debugEntry('滋补样本D', 2, '土腥', '易沾', '溢满反哺')
      ];
      syncNourishBag(s);
      log('调试：滋补袋已填 10 ml。');
    });
    btn('清空滋补袋', function () { s.nourishBag.pool = []; syncNourishBag(s); log('调试：滋补袋已清空。'); });
    btn('全部位 L4', function () {
      PART_SKILLS.forEach(function (k) { s.nourish[k] = Math.max(s.nourish[k] || 0, 4); });
      log('调试：全部部位 L4。');
    });
    btn('全部位 L5', function () {
      PART_SKILLS.forEach(function (k) { s.nourish[k] = 5; });
      log('调试：全部部位 L5。');
    });
    btn('Face 滋养 1 ml', function () { if (!nourishPart('Face')) log('调试：Face 滋养失败（L4 / 滋补袋 / 精液不足）。'); });
    btn('手部滋养 1 ml', function () { if (!nourishPart('Hand')) log('调试：手部滋养失败（L4 / 滋补袋 / 精液不足）。'); });
    btn('清空部位滋养 buff', function () { s.partBuffs = []; s.tasteBuffs = []; log('调试：部位滋养 / 品尝 buff 已清空。'); });
    btn('tag 结算 +1 小时', function () {
      if (s.lastTagTick == null) s.lastTagTick = gameHours();
      s.lastTagTick = gameHours() - 1;
      var n = processTagBuffs();
      log('调试：tag 结算 +1 小时，应用 ' + n + ' 条。');
    });
    btn('打印 tag 状态', function () {
      var cand = collectStoredTagCandidates(s);
      log('调试：持续候选 ' +
        cand.map(function (x) { return x.name + '(' + x.ml.toFixed(1) + ')'; }).join('、') +
        '；部位 buff ' + (s.partBuffs || []).length + '；品尝 buff ' + (s.tasteBuffs || []).length + '。');
    });

    /* ===== 六 · 测试与维护 ===== */
    section('六 · 测试与维护');
    btn('运行特殊效果自检', function () {
      var r = runSpecialTests();
      log('调试：自检 ' + r.pass + ' / ' + r.total + ' 通过。');
    });
    btn('覆盖审计（每人至少 1）', function () {
      var r = auditCoverage(1);
      log('调试：补位 ' + r.fixed.length + ' 条，仍缺 ' + r.failed.length + ' 条。');
    });
    btn('重置 Mod 状态', function () {
      delete V().ccc;
      log('调试：已重置。');
    });

    /* ===== 七 · 视觉预览 ===== */
    section('七 · 视觉预览');
    btn('阶段 1 视觉套餐', function () { fillVisualStage(1); });
    btn('阶段 2 视觉套餐', function () { fillVisualStage(2); });
    btn('阶段 3 视觉套餐', function () { fillVisualStage(3); });
    btn('清空视觉样本', function () {
      clearBags();
      s.taste.pool = [];
      syncTaste();
      s.ovaries.L.donors = [];
      s.ovaries.R.donors = [];
      log('调试：视觉样本已清空。');
    });
    btn('打开器官总览', function () {
      Dialog.close();
      openPanel('storage');
    });

    return grid;
  }

//__U297 openDebugPanel__
  function openDebugPanel() {
    try {
      ensureState();
      var body = Dialog.setup('魅魔调试', 'ccc-panel');
      if (!body || !body.appendChild) body = document.getElementById('ui-dialog-body');
      if (!body) return;
      body.innerHTML = '';

      var root = document.createElement('div');
      root.className = 'ccc-root';
      body.appendChild(root);
      root.appendChild(makeHeader('快速测试'));
      root.appendChild(makeNote('这些按钮只用于测试，正式游玩时不需要点。'));

      var debugBox = document.createElement('div');
      debugBox.className = 'ccc-card ccc-debug';
      debugBox.appendChild(buildDebugGrid(function () {
        var titleEl = document.getElementById('ui-dialog-title');
        var title = titleEl ? String(titleEl.textContent || '') : '';
        if (title && title !== '魅魔调试') return;
        var winY = window.scrollY || 0;
        Dialog.close();
        setTimeout(function () {
          openDebugPanel();
          if (winY && typeof window.scrollTo === 'function') window.scrollTo(0, winY);
        }, 0);
      }));
      root.appendChild(debugBox);

      var logBox = document.createElement('div');
      logBox.className = 'ccc-card';
      logBox.appendChild(makeHeader('日志'));
      var list = document.createElement('div');
      list.className = 'ccc-log';
      var recent = ensureState().log.slice(-10).reverse();
      if (recent.length === 0) list.textContent = '暂无。';
      recent.forEach(function (x) {
        var line = document.createElement('div');
        line.textContent = '[' + x.t + '] ' + x.msg;
        list.appendChild(line);
      });
      logBox.appendChild(list);
      root.appendChild(logBox);

      var closeRow = document.createElement('div');
      closeRow.className = 'ccc-close-row';
      closeRow.appendChild(makeButton('关闭', function () { Dialog.close(); }));
      root.appendChild(closeRow);

      Dialog.open();
    } catch (e) {
      console.error('[CCC] openDebugPanel failed', e);
    }
  }

//__U298 addPanelBar__
  function addPanelBar(parent, label, value, max, cls, text) {
    var row = document.createElement('div');
    row.className = 'ccc-bar-row';
    row.appendChild(makeSpan(label, 'ccc-bar-label'));
    var bar = document.createElement('div');
    bar.className = 'ccc-bar' + (cls ? ' ' + cls : '');
    var fill = document.createElement('i');
    var pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
    fill.style.width = pct + '%';
    bar.appendChild(fill);
    row.appendChild(bar);
    row.appendChild(makeSpan(text == null ? String(value) : text, 'ccc-bar-value'));
    parent.appendChild(row);
  }

//__U299 ABSORB_BODY_LOCS__
  var ABSORB_BODY_LOCS = ['face', 'breasts', 'chest', 'stomach', 'thigh', 'back', 'crotch', 'butt', 'foot', 'body'];

//__U300 isBodyLoc__
  function isBodyLoc(loc) {
    return ABSORB_BODY_LOCS.indexOf(loc) >= 0;
  }

//__U301 isAbsorbableLoc__
  function isAbsorbableLoc(loc) {
    return loc === 'vagina' || loc === 'anus' || loc === 'mouth' || isBodyLoc(loc);
  }

//__U301a absorbLocations__
  /* 所有能接精液的部位；完全不做「阴茎表面」的吸收。 */
  function absorbLocations() {
    return ['vagina', 'anus', 'mouth'].concat(ABSORB_BODY_LOCS);
  }

//__U301d absorbIconFor__
  function absorbIconFor(loc, state) {
    var icons = S.succ && S.succ.absorbIcons;
    return (icons && icons[loc] && icons[loc][state]) || '';
  }

//__U301e stomach__
  var STOMACH_CLEAR_HOURS = 2;

  function ensureStomachBag(s) {
    s = s || ensureState();
    if (!s.stomachBag || typeof s.stomachBag !== 'object') {
      s.stomachBag = { ml: 0, pool: [], lastClearHour: null };
    }
    if (!Array.isArray(s.stomachBag.pool)) s.stomachBag.pool = [];
    s.stomachBag.pool = s.stomachBag.pool.filter(function (e) {
      return e && Number(e.ml) > 0;
    }).map(function (e) {
      return {
        donor: e.donor || '未知',
        ml: round1(e.ml),
        flavor: e.flavor || null,
        special: e.special || null,
        specials: Array.isArray(e.specials) ? e.specials : []
      };
    });
    s.stomachBag.ml = round1(s.stomachBag.pool.reduce(function (sum, e) {
      return sum + (Number(e.ml) || 0);
    }, 0));
    return s.stomachBag;
  }

  function stomachAddParts(parts, donor) {
    var s = ensureState();
    var bag = ensureStomachBag(s);
    var added = 0;
    (parts || []).forEach(function (e) {
      var ml = Number(e && e.ml) || 0;
      if (ml <= 0) return;
      bag.pool.push({
        donor: (e && e.donor) || donor || '未知',
        ml: round1(ml),
        flavor: e && e.flavor || null,
        special: e && e.special || null,
        specials: e && Array.isArray(e.specials) ? e.specials : []
      });
      added += ml;
    });
    if (added > 0) {
      bag.ml = round1(bag.ml + added);
      bag.lastClearHour = gameHours();
    }
    return round1(added);
  }

  /* 原版 swallow_cum() 之前调用：把口腔里这一发先记进胃部。
   * 原版随后会清掉 mouth 并 +1 吞咽次数，所以这里不重复计数。 */
  function captureSwallowed() {
    var pc = V().pc;
    if (!pc) return 0;
    var pack = absorbParts('mouth');
    if (!pack || !(pack.ml > 0)) return 0;
    var added = stomachAddParts(pack.parts, pack.donor);
    if (added > 0) log('吞下：' + round1(added) + ' ml 进入胃部。');
    return added;
  }

  function stomachMl(s) {
    return ensureStomachBag(s).ml;
  }

  function absorbStomach(startSide) {
    var s = ensureState();
    var bag = ensureStomachBag(s);
    if (!(bag.ml > 0)) return 0;
    var stored = 0;
    var left = [];
    bag.pool.forEach(function (e) {
      var res = fillBagsAuto(e.ml, e.donor, {
        flavor: e.flavor, special: e.special, specials: e.specials
      }, startSide);
      stored += res.stored;
      if (res.remaining > 0.0001) {
        left.push({
          donor: e.donor, ml: round1(res.remaining),
          flavor: e.flavor, special: e.special, specials: e.specials
        });
      }
    });
    bag.pool = left;
    bag.ml = round1(left.reduce(function (sum, e) { return sum + e.ml; }, 0));
    if (stored > 0) {
      s.totalMl += stored;
      log('胃部吸收：' + round1(stored) + ' ml 进入储精袋' +
        (bag.ml > 0 ? '，剩余 ' + round1(bag.ml) + ' ml 留在胃里。' : '。'));
    } else {
      log('储精袋已满，胃里的精液暂时吸不进去。');
    }
    return round1(stored);
  }

  function processStomach(s) {
    s = s || ensureState();
    var bag = ensureStomachBag(s);
    if (!(bag.ml > 0)) {
      bag.lastClearHour = gameHours();
      return 0;
    }
    var now = gameHours();
    if (bag.lastClearHour == null || now < bag.lastClearHour) {
      bag.lastClearHour = now;
      return 0;
    }
    if (now - bag.lastClearHour >= STOMACH_CLEAR_HOURS) {
      var lost = bag.ml;
      bag.pool = [];
      bag.ml = 0;
      bag.lastClearHour = now;
      log('胃部：吞下的精液在 ' + STOMACH_CLEAR_HOURS + ' 小时后清空（' + round1(lost) + ' ml）。');
      return lost;
    }
    return 0;
  }

//__U301b hasCumAt__
  function hasCumAt(loc) {
    var pc = V().pc;
    return !!(pc && pc.cum_covering && pc.cum_covering[loc]);
  }

//__U301c absorbLocLabel__
  function absorbLocLabel(loc) {
    return loc === 'chest' ? '前胸' : locLabel(loc);
  }

//__U302 canAbsorb__
  function canAbsorb(s, loc) {
    if (loc === 'vagina') return true;
    if (loc === 'anus') return !!s.unlocks.anal;
    if (loc === 'mouth') return !!s.unlocks.swallow;
    if (isBodyLoc(loc)) return !!s.unlocks.body;
    return false;
  }

//__U303 absorbUnlockCost__
  function absorbUnlockCost(level) {
    var base = level === 2 ? 5 : level === 3 ? 10 : level === 4 ? 20 : 0;
    return Math.max(1, base - nourishAbsorbDiscount());
  }

//__U304 unlockAbsorbLevel__
  function unlockAbsorbLevel(level) {
    var s = ensureState();
    var table = {
      2: { field: 'anal', cap: 10, prev: null },
      3: { field: 'swallow', cap: 20, prev: 'anal' },
      4: { field: 'body', cap: 40, prev: 'swallow' }
    };
    var def = table[level];
    if (!def) return false;
    if (s.unlocks[def.field]) return true;
    if (def.prev && !s.unlocks[def.prev]) return false;
    var cost = absorbUnlockCost(level);
    if (s.essenceCap < def.cap || s.essence < cost) return false;
    s.essence -= cost;
    s.unlocks[def.field] = true;
    syncBags(s);
    log('吸收等级 ' + level + ' 解锁：' + (def.field === 'anal' ? '肛门' : def.field === 'swallow' ? '口腔' : '体表') +
      '（精华 -' + cost + '）。');
    return true;
  }

//__U305 absorbLockLabel__
  function absorbLockLabel(loc) {
    if (loc === 'anus') return '未解锁：等级 2（' + absorbUnlockCost(2) + ' 精华 / cap 10）';
    if (loc === 'mouth') return '未解锁：等级 3（' + absorbUnlockCost(3) + ' 精华 / cap 20）';
    if (isBodyLoc(loc)) return '未解锁：等级 4（' + absorbUnlockCost(4) + ' 精华 / cap 40）';
    return '不可吸收';
  }

//__U306 panelTabList__
  function panelTabList(s) {
    var tabList = [['storage', '器官总览']];
    if (s.awakened) {
      tabList.push(['absorb', '吸收']);
      if (s.essenceSeen || (Number(s.essence) || 0) >= 1) {
        tabList.push(['skills', '技能']);
        tabList.push(['active', '主动']);
      }
      if (s.nourishBag && s.nourishBag.unlocked) tabList.push(['nourish', '滋养']);
      if (s.cauldron && s.cauldron.unlocked) tabList.push(['loadout', '赋相']);
      tabList.push(['codex', '图鉴']);
    }
    tabList.push(['alchemy', '说明']);
    return tabList;
  }

//__U307 buildPanelContent__
  function buildPanelContent(body, s) {
    body.innerHTML = '';


    var root = document.createElement('div');
    root.className = 'ccc-root';
    body.appendChild(root);

    var head = document.createElement('div');
    head.className = 'ccc-head';
    head.innerHTML = s.awakened
      ? '<div class="ccc-title">魅魔 等级 ' + s.level + '</div>' +
        '<div class="ccc-sub">体内器官与双袋</div>'
      : '<div class="ccc-title">尚未觉醒</div>' +
        '<div class="ccc-sub">先看看身体；完成第一餐后功能逐步开放。</div>';
    root.appendChild(head);

    var tabs = document.createElement('div');
    tabs.className = 'ccc-tabs';
    var tabList = panelTabList(s);
    if (S._panelTab === 'taste') S._panelTab = 'storage';
    if (S._panelTab === 'upgrade') S._panelTab = 'skills';
    if (!tabList.some(function (x) { return x[0] === S._panelTab; })) S._panelTab = 'storage';
    tabList.forEach(function (item) {
      var b = makeButton(item[1], function () { S._panelTab = item[0]; refreshPanel(); }, 'tab:' + item[0]);
      b.className = 'ccc-tab' + (S._panelTab === item[0] ? ' ccc-tab-active' : '');
      tabs.appendChild(b);
    });
    root.appendChild(tabs);

    var content = document.createElement('div');
    content.className = 'ccc-content';
    root.appendChild(content);

    if (S._panelTab === 'active') renderActivePage(content, s);
    else if (S._panelTab === 'absorb') renderAbsorbPage(content, s);
    else if (S._panelTab === 'nourish') renderNourishPage(content, s);
    else if (S._panelTab === 'skills') renderSkillsPage(content, s);
    else if (S._panelTab === 'loadout') renderLoadoutPage(content, s);
    else if (S._panelTab === 'codex') renderCodexPanelPage(content, s);
    else if (S._panelTab === 'alchemy') renderGuidePage(content, s);
    else renderStoragePage(content, s);

    var closeRow = document.createElement('div');
    closeRow.className = 'ccc-close-row';
    closeRow.appendChild(makeButton('关闭', function () { Dialog.close(); }));
    root.appendChild(closeRow);

    /* 面板里所有玩家可见的数字统一四舍五入到整数；内部 ml 不变。 */
    roundDisplayNumbers(root);
  }

//__U308 openPanel__
  function openPanel(tab) {
    try {
      if (tab) S._panelTab = tab;
      var s = ensureState();
      processOvaries();
      applySoak();
      var winY = window.scrollY || 0;
      var body = Dialog.setup('魅魔面板 v' + S.version, 'ccc-panel');
      if (!body || !body.appendChild) body = document.getElementById('ui-dialog-body');
      if (!body) return;
      buildPanelContent(body, s);
      Dialog.open();
      /* 打开面板本身不该让底下的页面跳位 */
      if (winY && typeof window.scrollTo === 'function') window.scrollTo(0, winY);
    } catch (e) {
      console.error('[CCC] openPanel failed', e);
    }
  }

//__U309 flavorDef__
  function flavorDef(name) {
    return FLAVORS.filter(function (f) { return f.name === name; })[0] || null;
  }

//__U310 isCompositeFlavor__
  function isCompositeFlavor(name) {
    /* 0.17.0：复合风味机制已删除。 */
    return false;
  }

//__U311 tagDef__
  function tagDef(name) {
    return SPECIAL_TAGS.filter(function (x) { return x.name === name; })[0] || null;
  }

//__U312 flavorColor__
  function flavorColor(name) {
    // SVG fill 只认纯色；复合味用主味的颜色
    var f = flavorDef(name);
    var key = f && Array.isArray(f.parts) && f.parts.length ? f.parts[0] : name;
    var d = flavorDef(key);
    return (d && d.color) || '#8f8290';
  }

//__U313 LIQUID_FLAVOR__
  var LIQUID_FLAVOR = {
    '乳腥': ['#d8b98c', '#fff4d8'],
    '甜腻': ['#e2789d', '#ffd0e1'],
    '麝膻': ['#b86b38', '#f2bd83'],
    '潮咸': ['#478d9e', '#b9eff5'],
    '铁锈': ['#8f3f35', '#e08a72'],
    '酸酵': ['#8e9c3f', '#e3ed9a'],
    '栗香': ['#a66a31', '#edc17b'],
    '涩舌': ['#83769c', '#d7c8e8'],
    '蜜蜡': ['#c99b4a', '#ffe9b0'],
    '药苦': ['#5f7d55', '#c7d8a5'],
    '烟熏': ['#6f625c', '#c9b8ad'],
    '土腥': ['#7a5a3a', '#c9a87a'],
    '汗甜': ['#b8784f', '#ffd6a8'],
    '酒酵': ['#8c3f55', '#e0a0b0']
  };

//__U314 flavorLiquidColors__
  function flavorLiquidColors(name) {
    var f = flavorDef(name);
    var key = f && Array.isArray(f.parts) && f.parts.length ? f.parts[0] : name;
    var pair = LIQUID_FLAVOR[key];
    if (pair) return pair;
    var base = flavorColor(name);
    return [base, '#f3e3ef'];
  }

//__U315 flavorBackground__
  function flavorBackground(name) {
    // HTML 元素可以用渐变色块
    var f = flavorDef(name);
    if (f && Array.isArray(f.parts) && f.parts.length >= 2) {
      return 'linear-gradient(135deg, ' + flavorColor(f.parts[0]) + ' 0 50%, ' +
        flavorColor(f.parts[1]) + ' 50% 100%)';
    }
    return flavorColor(name);
  }

//__U316 bodyRingColor__
  function bodyRingColor(name) {
    var d = tagDef(name);
    return (d && d.ring) || '#f5d76e';
  }

//__U317 semenRingColor__
  function semenRingColor(name) {
    var d = tagDef(name);
    return (d && d.ring) || '#ff8fd8';
  }

//__U318 tagBorderStyle__
  function tagBorderStyle(name) {
    var d = tagDef(name);
    return d && d.dash ? 'dashed' : 'solid';
  }

//__U319 particleLayer__
  function particleLayer(name, count) {
    var layer = document.createElement('span');
    layer.className = 'ccc-particle-layer ' + semenClass(name);
    for (var i = 0; i < (count || 4); i++) {
      var dot = document.createElement('span');
      dot.className = 'ccc-particle ' + semenClass(name);
      dot.style.left = (12 + (i * 19) % 72) + '%';
      dot.style.top = (18 + (i * 27) % 60) + '%';
      dot.style.animationDelay = (i * 0.21) + 's';
      layer.appendChild(dot);
    }
    return layer;
  }

//__U320 specialDesc__
  function specialDesc(name) {
    return tagEffectText(name);
  }

//__U321 tagPcComment__
  function tagPcComment(name) {
    var t = tagDef(name);
    if (t && t.pcComment) return t.pcComment;
    var f = flavorDef(name);
    return (f && f.pcComment) || '';
  }

//__U322 bodyClass__
  function bodyClass(name) {
    var d = tagDef(name);
    return (d && d.cls) || 'body-direct';
  }

//__U323 semenClass__
  function semenClass(name) {
    var d = tagDef(name);
    return (d && d.cls) || '';
  }

//__U324 CODEX_CATS__
  var CODEX_CATS = [
    { id: 'flavor', label: '风味' },
    { id: 'body', label: '体质' },
    { id: 'semen', label: '精液效果' }
  ];

//__U325 NECTAR_CODEX_CATS__
  var NECTAR_CODEX_CATS = [
    { id: 'nectarFlavor', label: '风味', open: true, list: NECTAR_FLAVORS },
    { id: 'nectarBody', label: '体质', open: true, list: NECTAR_BODY },
    { id: 'nectarFx', label: '爱液效果', open: true, list: NECTAR_FX }
  ];

//__U325a NECTAR_CAT_LEARNED__
  /* 女性图鉴分类 → s.learned 分类。图鉴靠「在肉鼎炼化过带这个 tag 的爱液」解锁，
   * 也就是 s.learned 里有这一条；旧档只有 s.learned、没有 s.codex 时按它兜底。 */
  var NECTAR_CAT_LEARNED = {
    nectarFlavor: 'flavor',
    nectarBody: 'body',
    nectarFx: 'fx'
  };
  var NECTAR_LEARNED_CAT = {
    flavor: 'nectarFlavor',
    body: 'nectarBody',
    fx: 'nectarFx'
  };

//__U326 SPECIAL_CODEX_CATS__
  var SPECIAL_CODEX_CATS = [
    { id: 'specialSemen', label: '特殊精液' },
    { id: 'specialNectar', label: '特殊爱液' },
    { id: 'specialBody', label: '特殊体质' }
  ];

//__U327 PILL_KINDS__
  var PILL_KINDS = [
    { id: 'tag', label: 'tag 丹', note: '带一个 tag 的丹药（目前只有这一种）' }
  ];

//__U328 DANFANG_USES__
  var DANFANG_USES = [
    { id: 'female', label: '女用' },
    { id: 'male', label: '男用' }
  ];

//__U329 danfangCatalogue__
  function danfangCatalogue(kindId, use) {
    var out = [];
    if (kindId !== 'tag') return out;
    if (use === 'male') {
      FLAVORS.forEach(function (f) { out.push({ kind: 'tag', use: use, cat: 'flavor', name: f.name }); });
      SPECIAL_TAGS.forEach(function (t) {
        if (t.type === 'body' || t.type === 'semen') {
          out.push({ kind: 'tag', use: use, cat: t.type, name: t.name });
        }
      });
    } else {
      NECTAR_FLAVORS.forEach(function (f) { out.push({ kind: 'tag', use: use, cat: 'flavor', name: f.name }); });
      NECTAR_BODY.forEach(function (t) { out.push({ kind: 'tag', use: use, cat: 'body', name: t.name }); });
      NECTAR_FX.forEach(function (t) { out.push({ kind: 'tag', use: use, cat: 'fx', name: t.name }); });
    }
    return out;
  }

//__U330 findBlueprint__
  function findBlueprint(s, kind, use, cat, name) {
    return (s.blueprints || []).filter(function (b) {
      return (b.kind || 'tag') === kind && (b.use || pillUse(b.cat)) === use &&
        b.cat === cat && b.name === name;
    })[0] || null;
  }

//__U331 LIQUID_CODEX__
  var LIQUID_CODEX = [
    {
      id: 'semenPlain',
      cat: 'specialSemen',
      name: '普通精液',
      who: '无精液效果',
      tone: 'plain',
      look: '白色底 + 3 个黄色色块，不发光',
      from: '没有任何 tag 的男性 NPC，默认持有的就是它；射出来也是它。'
      + '一切精液效果都是在它之上叠加的。',
      state: '储精袋 / 赏味袋 / 卵巢 / 肉鼎里都按这一套画，只有容器高度不同。'
    },
    {
      id: 'mixedSemen',
      cat: 'specialSemen',
      name: '混合精液',
      who: '2+ 精液效果',
      tone: 'mixedSemen',
      look: '彩色星屑：金 / 粉 / 青四角星 + 白色核心',
      from: '女主角品尝带 2 个以上精液效果 tag 的精液后登记。',
      state: '固定视觉，不按组合拆分；储精袋 / 赏味袋 / 卵巢 / 滋补袋 / 肉鼎共用。'
    },
    {
      id: 'npcNectar',
      cat: 'specialNectar',
      name: '女 NPC 爱液',
      who: '女性 NPC',
      tone: 'glass',
      look: '无色玻璃：几乎不上色，只有白边、高光、气泡',
      from: '对方女性高潮时落到你身上（体表爱液），之后可以吸收进肉鼎。',
      state: '本版不分效果：她的风味 / 体质 / 爱液效果照旧记在女性图鉴，液体本身只登记这一条。'
    },
    {
      id: 'pcNectar',
      cat: 'specialNectar',
      name: '神秘爱液',
      who: 'PC · 催化剂',
      tone: 'pc',
      look: '淡紫玻璃 + 内发光，明显和另外两种不同源',
      from: '宫腔自然恢复：每 2 小时 +1~3 ml，上限 12 ml；也能从「宫腔 → 转入肉鼎」。',
      state: '明显感觉到和别人的不一样，但又说不上来哪里不一样。'
    },
    {
      id: 'succubusNectar',
      cat: 'specialNectar',
      name: '魅魔爱液',
      who: 'PC · 赋相 2+ 爱液效果',
      tone: 'succubusNectar',
      look: '紫金混色，像把多种爱液效果压进同一层',
      from: '赋相功能安装 2 个以上爱液效果后登记。',
      state: '什么效果都容得下。到了这一刻，你隐约明白了这副身体被改造成这样的原因。'
    },
    {
      id: 'mixedBody',
      cat: 'specialBody',
      name: '混合体质',
      who: '2+ 体质',
      tone: 'mixedBody',
      look: '彩色光斑：金 / 粉 / 青柔光叠在液体层里',
      from: '女主角品尝带 2 个以上体质 tag 的液体后登记。',
      state: '固定视觉，不按组合拆分；储精袋 / 赏味袋 / 卵巢 / 滋补袋 / 肉鼎共用。'
    },
    {
      id: 'succubusBody',
      cat: 'specialBody',
      name: '魅魔体质',
      who: 'PC · 赋相 2+ 体质',
      tone: 'succubusBody',
      look: '深红金混色，像一层几乎压不坏的体质',
      from: '赋相功能安装 2 个以上体质后登记。',
      state: '几乎玩不坏的躯体，随你怎么折腾。'
    }
  ];

//__U332 specialLiquidUnlocked__
  function specialLiquidUnlocked(item, s) {
    s = s || ensureState();
    var seen = s.specialSeen || {};
    if (item.id === 'npcNectar' || item.id === 'pcNectar') return true;
    if (item.id === 'semenPlain') return !!seen.semenPlain;
    if (item.id === 'mixedSemen') return !!seen.mixedSemen;
    if (item.id === 'mixedBody') return !!seen.mixedBody;
    if (item.id === 'succubusBody') {
      return !!seen.succubusBody || ((s.loadout && s.loadout.body) || []).length >= 2;
    }
    if (item.id === 'succubusNectar') {
      return !!seen.succubusNectar || ((s.loadout && s.loadout.fx) || []).length >= 2;
    }
    return true;
  }

//__U333 markSpecialTaste__
  function markSpecialTaste(e) {
    var s = ensureState();
    if (!s.specialSeen) s.specialSeen = {};
    s.specialSeen.semenPlain = true;
    var body = [], semen = [];
    entrySpecialNames(e).forEach(function (n) {
      var td = tagDef(n);
      if (!td) return;
      if (td.type === 'body' && body.indexOf(n) < 0) body.push(n);
      if (td.type === 'semen' && semen.indexOf(n) < 0) semen.push(n);
    });
    if (body.length >= 2) s.specialSeen.mixedBody = true;
    if (semen.length >= 2) s.specialSeen.mixedSemen = true;
  }

//__U334 markSuccubusLoadout__
  function markSuccubusLoadout(s) {
    s = s || ensureState();
    if (!s.specialSeen) s.specialSeen = {};
    if (((s.loadout && s.loadout.body) || []).length >= 2) s.specialSeen.succubusBody = true;
    if (((s.loadout && s.loadout.fx) || []).length >= 2) s.specialSeen.succubusNectar = true;
  }

//__U335 liquidList__
  function liquidList(catId) {
    if (!catId) return LIQUID_CODEX.slice();
    return LIQUID_CODEX.filter(function (x) { return x.cat === catId; });
  }

//__U336 liquidSwatch__
  function liquidSwatch(el, item, big) {
    if (!el) return;
    var tone = item && item.tone;
    el.className = (big ? 'ccc-codex-fx-big' : 'ccc-codex-fx') + ' ccc-codex-fx-liquid';
    el.innerHTML = '';
    el.style.background = '';
    el.style.boxShadow = '';
    if (tone === 'plain') {
      el.classList.add('nfx-plain');
      el.style.background = 'linear-gradient(180deg, #ffffff 0%, #f6f3e4 100%)';
      el.innerHTML = '<span class="nfx-blocks">' +
        '<i style="left:16%;top:26%;width:34%;height:16%"></i>' +
        '<i style="left:54%;top:50%;width:26%;height:19%"></i>' +
        '<i style="left:28%;top:72%;width:20%;height:12%"></i>' +
        '</span>';
    } else if (tone === 'glass') {
      el.classList.add('nfx-glass');
      el.style.background = 'linear-gradient(180deg, rgba(255,255,255,.55) 0%, ' +
        'rgba(255,255,255,.06) 45%, rgba(127,220,255,.22) 100%)';
      el.style.boxShadow = 'inset 0 0 0 1px rgba(255,255,255,.66)';
      el.innerHTML = '<span class="nfx-spec">' +
        '<i style="left:20%;top:28%;width:18%;height:6%"></i>' +
        '<i style="left:58%;top:62%;width:12%;height:5%"></i>' +
        '</span><span class="nfx-bub">' +
        '<i style="left:52%;top:46%;width:17%;height:17%"></i>' +
        '<i style="left:34%;top:74%;width:11%;height:11%"></i>' +
        '</span>';
    } else if (tone === 'mixedSemen') {
      el.classList.add('nfx-particles');
      el.style.background = 'radial-gradient(circle at 24% 32%, #ffd27a 0 2px, transparent 3px),' +
        'radial-gradient(circle at 62% 26%, #ff9ec4 0 2px, transparent 3px),' +
        'radial-gradient(circle at 38% 66%, #8fe3ff 0 2px, transparent 3px),' +
        'radial-gradient(circle at 76% 74%, #fff4d8 0 2px, transparent 3px),' +
        'linear-gradient(180deg, #2a1826 0%, #120a12 100%)';
      el.style.boxShadow = 'inset 0 0 0 1px rgba(255,158,196,.45)';
      el.innerHTML = '<span class="nfx-dots">' +
        '<i style="left:18%;top:22%;background:#ffd27a"></i>' +
        '<i style="left:52%;top:38%;background:#8fe3ff"></i>' +
        '<i style="left:30%;top:72%;background:#ff9ec4"></i>' +
        '<i style="left:74%;top:62%;background:#fff4d8"></i>' +
        '</span>';
    } else if (tone === 'mixedBody') {
      el.classList.add('nfx-glass');
      el.style.background = 'radial-gradient(circle at 30% 32%, rgba(255,210,122,.8) 0 18%, transparent 38%),' +
        'radial-gradient(circle at 68% 56%, rgba(255,158,196,.75) 0 20%, transparent 42%),' +
        'radial-gradient(circle at 42% 78%, rgba(143,227,255,.65) 0 18%, transparent 40%),' +
        'linear-gradient(180deg, #3a2030 0%, #1a0e18 100%)';
      el.style.boxShadow = 'inset 0 0 0 1px rgba(255,210,122,.45), 0 0 12px rgba(255,158,196,.35)';
    } else if (tone === 'succubusNectar') {
      el.classList.add('nfx-pc');
      el.style.background = 'radial-gradient(circle at 30% 30%, rgba(255,210,122,.8), transparent 46%),' +
        'linear-gradient(180deg, #c9a7ff 0%, #5c2a7a 100%)';
      el.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,.7), 0 0 16px 3px rgba(201,167,255,.55)';
    } else if (tone === 'succubusBody') {
      el.classList.add('nfx-pc');
      el.style.background = 'radial-gradient(circle at 32% 34%, rgba(255,210,122,.75), transparent 44%),' +
        'linear-gradient(180deg, #ff8fa8 0%, #6a1e3a 100%)';
      el.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,.65), 0 0 16px 3px rgba(255,143,168,.45)';
    } else {
      el.classList.add('nfx-pc');
      el.style.background = 'linear-gradient(180deg, #f4ecff 0%, #b48cff 100%)';
      el.style.boxShadow = 'inset 0 1px 0 rgba(255,255,255,.75), 0 0 14px 2px rgba(201,167,255,.55)';
      el.innerHTML = '<span class="nfx-spec">' +
        '<i style="left:16%;top:24%;width:24%;height:7%"></i>' +
        '<i style="left:56%;top:68%;width:14%;height:5%"></i>' +
        '</span>';
    }
  }

//__U337 codexStore__
  function codexStore(s) {
    s = s || ensureState();
    if (!s.codex || typeof s.codex !== 'object') s.codex = {};
    CODEX_CATS.concat(NECTAR_CODEX_CATS).forEach(function (c) {
      if (!s.codex[c.id] || typeof s.codex[c.id] !== 'object') s.codex[c.id] = {};
    });
    return s.codex;
  }

//__U338 codexList__
  function codexList(catId) {
    if (catId === 'flavor') {
      return FLAVORS.map(function (f) { return { name: f.name, def: f, type: 'flavor' }; });
    }
    if (catId === 'liquid' || catId === 'specialSemen' || catId === 'specialNectar' ||
      catId === 'specialBody') {
      var lc = catId === 'liquid' ? '' : catId;
      return liquidList(lc).map(function (x) { return { name: x.name, def: x, type: 'liquid' }; });
    }
    var nc = NECTAR_CODEX_CATS.filter(function (x) { return x.id === catId; })[0];
    if (nc) {
      return nc.list.map(function (x) { return { name: x.name, def: x, type: x.type }; });
    }
    var t = catId === 'body' ? 'body' : 'semen';
    return SPECIAL_TAGS.filter(function (x) { return x.type === t; })
      .map(function (x) { return { name: x.name, def: x, type: t }; });
  }

//__U338a nectarCodexHas__
  function nectarCodexHas(catId, name) {
    return codexList(catId).some(function (x) { return x.name === name; });
  }

//__U339 codexRecord__
  function codexRecord(catId, name) {
    var store = codexStore();
    return (store[catId] && store[catId][name]) || null;
  }

//__U340 noteCodex__
  function noteCodex(catId, name, opts) {
    if (!name) return false;
    opts = opts || {};
    var s = ensureState();
    var store = codexStore(s);
    var bucket = store[catId];
    var rec = bucket[name];
    var isNew = !rec;
    if (isNew) {
      rec = bucket[name] = { n: 1, day: (V().gameday || 0) };
    } else {
      rec.n = (rec.n || 1) + 1;
    }
    if (opts.tasted) rec.tasted = true;
    if (isNew && !opts.silent) log('图鉴解锁：' + name + '。');
    return isNew;
  }

//__U341 noteCodexFromEntry__
  function noteCodexFromEntry(e, opts) {
    if (!e) return;
    opts = opts || {};
    var s = ensureState();
    if (e.flavor && (opts.forceFlavor || hasFlavorSense(s))) {
      noteCodex('flavor', e.flavor, { tasted: !!opts.tasted });
    }
    entrySpecialNames(e).forEach(function (n) {
      var st = SPECIAL_TAGS.filter(function (x) { return x.name === n; })[0];
      if (!st) return;
      if (st.type === 'semen' && !hasSemenSense(s)) return;
      if (st.type !== 'semen' && !hasBodySense(s)) return;
      noteCodex(st.type, st.name);
    });
  }

//__U342 noteCodexFromProfile__
  function noteCodexFromProfile(profile) {
    if (!profile) return;
    var s = ensureState();
    if (hasFlavorSense(s) && profile.flavor) noteCodex('flavor', profile.flavor.name);
    getSpecials(profile).forEach(function (st) {
      if (st.type === 'semen' && !hasSemenSense(s)) return;
      if (st.type !== 'semen' && !hasBodySense(s)) return;
      noteCodex(st.type, st.name);
    });
  }

//__U343 codexProgress__
  function codexProgress(catId) {
    var store = codexStore();
    var list = codexList(catId);
    var known = list.filter(function (x) { return !!store[catId][x.name]; }).length;
    return { known: known, total: list.length };
  }

//__U344 codexTotalProgress__
  function codexTotalProgress() {
    var known = 0, total = 0;
    CODEX_CATS.forEach(function (c) {
      var p = codexProgress(c.id);
      known += p.known;
      total += p.total;
    });
    return { known: known, total: total };
  }

//__U345 codexUnlock__
  function codexUnlock(cats, tasted) {
    var want = (cats && cats.length) ? cats : CODEX_CATS.map(function (c) { return c.id; });
    var added = 0;
    want.forEach(function (catId) {
      codexList(catId).forEach(function (item) {
        if (!codexRecord(catId, item.name)) added++;
        noteCodex(catId, item.name, { tasted: !!tasted && catId === 'flavor', silent: true });
      });
    });
    log('调试：图鉴收录 ' + want.join(' / ') + (tasted ? '（风味标记为已品尝）' : '（风味仅感知）') + '，新增 ' + added + ' 条。');
    return added;
  }

//__U346 codexClear__
  function codexClear() {
    var s = ensureState();
    s.codex = { flavor: {}, body: {}, semen: {} };
    log('调试：图鉴已清空。');
  }

//__U347 DONUT_COLORS__
  var DONUT_COLORS = ['#ff7fbf', '#c77dff', '#7aa2ff', '#ffb86b', '#7fe0c3', '#ff6b6b', '#b0a0ff', '#f5d76e'];

//__U348 donorSummary__
  function donorSummary(s) {
    var map = {};
    (s.storage.pool || []).forEach(function (e) {
      var donor = e.donor || '未知';
      if (!map[donor]) map[donor] = { donor: donor, ml: 0, routes: {}, flavor: '', special: false, bodySpecial: '', semenSpecial: '', pattern: '' };
      map[donor].ml += Number(e.ml) || 0;
      if (e.route) map[donor].routes[e.route] = (map[donor].routes[e.route] || 0) + (Number(e.ml) || 0);
      if (!map[donor].flavor && e.flavor) map[donor].flavor = e.flavor;
      if (e.rarity === 'special' || e.special) map[donor].special = true;
      entrySpecialNames(e).forEach(function (sn) {
        var st = SPECIAL_TAGS.filter(function (x) { return x.name === sn; })[0];
        if (st && st.type === 'semen') map[donor].semenSpecial = st.name;
        else if (st) map[donor].bodySpecial = st.name;
      });
      if (!map[donor].pattern && e.pattern) map[donor].pattern = e.pattern;
    });
    var arr = Object.keys(map).map(function (k) { return map[k]; }).filter(function (e) { return e.ml > 0; });
    arr.sort(function (a, b) { return b.ml - a.ml; });
    if (arr.length > 6) {
      var rest = arr.slice(6);
      var other = { donor: '其他', ml: 0, routes: {}, flavor: '', special: false, bodySpecial: '', semenSpecial: '', pattern: '' };
      rest.forEach(function (e) {
        other.ml += e.ml;
        other.special = other.special || e.special;
        other.bodySpecial = other.bodySpecial || e.bodySpecial;
        other.semenSpecial = other.semenSpecial || e.semenSpecial;
        Object.keys(e.routes).forEach(function (r) { other.routes[r] = (other.routes[r] || 0) + e.routes[r]; });
      });
      arr = arr.slice(0, 6);
      if (other.ml > 0) arr.push(other);
    }
    return arr;
  }

//__U349 routeSummary__
  function routeSummary(routes) {
    var parts = [];
    Object.keys(routes || {}).forEach(function (r) {
      if (routes[r] > 0) parts.push(locLabel(r) + ' ' + (Math.round(routes[r] * 10) / 10) + ' ml');
    });
    return parts.join(' / ') || '未知来源';
  }

//__U350 svgEl__
  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

//__U351 organSeq__
  var organSeq = 0;

//__U352 roundPoly__
  function roundPoly(pts, r) {
    var n = pts.length, d = '';
    for (var i = 0; i < n; i++) {
      var p = pts[(i + n - 1) % n], v = pts[i], q = pts[(i + 1) % n];
      var d1 = [p[0] - v[0], p[1] - v[1]], d2 = [q[0] - v[0], q[1] - v[1]];
      var l1 = Math.hypot(d1[0], d1[1]) || 1, l2 = Math.hypot(d2[0], d2[1]) || 1;
      var rr = Math.min(r, l1 / 2, l2 / 2);
      var a = [v[0] + d1[0] / l1 * rr, v[1] + d1[1] / l1 * rr];
      var b = [v[0] + d2[0] / l2 * rr, v[1] + d2[1] / l2 * rr];
      d += (i === 0 ? 'M' : 'L') + a[0].toFixed(2) + ',' + a[1].toFixed(2) +
        'Q' + v[0] + ',' + v[1] + ' ' + b[0].toFixed(2) + ',' + b[1].toFixed(2);
    }
    return d + 'Z';
  }

//__U353 ORGAN_STAGE__
  var ORGAN_STAGE = {
    1: {
      outer: roundPoly([[180,92],[230,108],[260,132],[254,154],[231,227],[208,278],
        [152,278],[129,227],[106,154],[100,132],[130,108]], 7),
      sacL: 'M119.2,150.3 L142.0,222.7 L168,232 L134,124 Z',
      sacR: 'M240.8,150.3 L218.0,222.7 L192,232 L226,124 Z',
      taste: 'M158,108 L180,100 L202,108 L202,124 L158,124 Z',
      tubeL: 'M128,118 L96,104 L60,108 L36,132 L48,154',
      tubeR: 'M232,118 L264,104 L300,108 L324,132 L312,154',
      flowL: 'M48,154 L36,132 L60,108 L96,104 L128,118',
      flowR: 'M312,154 L324,132 L300,108 L264,104 L232,118',
      ligL: 'M130,160 L64,170', ligR: 'M230,160 L296,170',
      ovL: 'M48,154 L64,170 L48,186 L32,170 Z',
      ovR: 'M312,154 L328,170 L312,186 L296,170 Z',
      oy: 170, sacBottom: 233, sacH: 108, tasteBottom: 124, tasteH: 24
    },
    2: {
      outer: 'M180,72 L242,100 L254,146 L240,200 L218,240 L208,278 L152,278 L142,240 L120,200 L106,146 L118,100 Z',
      sacL: 'M126,111 L158,96 L158,124 L134,124 L167,230 L150,228 L133,196 L119,152 Z',
      sacR: 'M234,111 L202,96 L202,124 L226,124 L193,230 L210,228 L227,196 L241,152 Z',
      taste: 'M158,96 L180,86 L202,96 L202,124 L158,124 Z',
      tubeL: 'M126,110 L76,88 L42,96 L28,128 L44,150',
      tubeR: 'M234,110 L284,88 L318,96 L332,128 L316,150',
      flowL: 'M50,150 L28,128 L42,96 L76,88 L126,110',
      flowR: 'M310,150 L332,128 L318,96 L284,88 L234,110',
      ligL: 'M112,158 L66,168', ligR: 'M248,158 L294,168',
      ovL: 'M50,152 L66,168 L50,184 L34,168 Z',
      ovR: 'M310,152 L326,168 L310,184 L294,168 Z',
      oy: 168, sacBottom: 230, sacH: 134, tasteBottom: 124, tasteH: 38
    },
    3: {
      outer: 'M180,60 L250,91 L265,141 L251,204 L224,250 L212,278 L148,278 L136,250 L109,204 L95,141 L111,91 Z',
      sacL: 'M118,102 L158,84 L158,124 L134,124 L167,230 L153,252 L144,238 L122,200 L108,147 Z',
      sacR: 'M242,102 L202,84 L202,124 L226,124 L193,230 L207,252 L216,238 L238,200 L252,147 Z',
      taste: 'M158,124 L158,84 L180,74 L202,84 L202,124 Z',
      tubeL: 'M118,96 L76,88 L42,96 L28,128 L44,150',
      tubeR: 'M242,96 L284,88 L318,96 L332,128 L316,150',
      flowL: 'M44,150 L28,128 L42,96 L76,88 L118,96',
      flowR: 'M316,150 L332,128 L318,96 L284,88 L242,96',
      ligL: 'M106,158 L60,168', ligR: 'M254,158 L300,168',
      ovL: 'M44,152 L60,168 L44,184 L28,168 Z',
      ovR: 'M316,152 L332,168 L316,184 L300,168 Z',
      oy: 168, sacBottom: 252, sacH: 168, tasteBottom: 124, tasteH: 50
    }
  };

//__U354 NOURISH_BAG__
  var NOURISH_BAG = 'M168.5,139.5 L191.5,139.5 L195.4,146.5 L199,155 L199,169 L195.4,177.5 L191.5,184.5 L168.5,184.5 L164.6,177.5 L161,169 L161,155 L164.6,146.5 Z';

//__U355 NOURISH_TUBE_L__
  var NOURISH_TUBE_L = 'M134,124 L166.55,148';

//__U356 NOURISH_TUBE_R__
  var NOURISH_TUBE_R = 'M226,124 L193.45,148';

//__U357 NOURISH_TUBE_L_CAUL__
  var NOURISH_TUBE_L_CAUL = 'M134,124 L167.24,141.76';

//__U358 NOURISH_TUBE_R_CAUL__
  var NOURISH_TUBE_R_CAUL = 'M226,124 L192.76,141.76';

//__U359 CAUL_TUBE_D__
  var CAUL_TUBE_D = 'M156.9,136.5 L156.9,168.87 A6 6 0 0 0 157.31,171.05 L161.56,181.88 A6 6 0 0 0 162.84,183.86 L178,199.5';

//__U360 CAUL_TUBE_D_R__
  var CAUL_TUBE_D_R = 'M203.1,136.5 L203.1,168.87 A6 6 0 0 0 202.69,171.05 L198.44,181.88 A6 6 0 0 0 197.16,183.86 L182,199.5';

//__U361 GOLD_CAUL_D__
  var GOLD_CAUL_D = 'M134,124 L154.65,144.22 Q158.1,147.61 158.1,161 L158.1,169 Q160.6,175.6 163.6,178.6 L168.5,184.5 L171.9,186.6';

//__U362 GOLD_CAUL_D_R__
  var GOLD_CAUL_D_R = 'M226,124 L205.35,144.22 Q201.9,147.61 201.9,161 L201.9,169 Q199.4,175.6 196.4,178.6 L191.5,184.5 L188.1,186.6';

//__U363 NOURISH_BAG_TOP__
  var NOURISH_BAG_TOP = 139.5, NOURISH_BAG_BOT = 184.5;

//__U364 PC_NECTAR_REGION__
  var PC_NECTAR_REGION = 'M168,232 L192,232 L192,278 L200,326 L180,336 L160,326 L164,278 Z';

//__U365 pcNectarLevelOf__
  function pcNectarLevelOf(s) {
    var n = (s && s.pcNectar) || {};
    var cap = Math.max(1, Number(n.cap) || 1);
    var r = (Number(n.cur) || 0) / cap;
    if (r <= 0) return 0;
    if (r < 0.25) return 1;
    if (r < 0.5) return 2;
    if (r < 0.75) return 3;
    return 4;
  }

//__U366 OV_PART__
  var OV_PART = {
    2: [[34,146],[60,142],[40,188],[64,180]],
    3: [[30,140],[38,158],[58,136],[64,154],[46,128],[54,190],[32,176],[70,168]],
    4: [[24,150],[30,134],[38,162],[50,126],[58,138],[64,156],[44,118],[68,144],[36,172],[54,170],[28,186],[72,186]]
  };

//__U367 ovaryLevelOf__
  function ovaryLevelOf(s) {
    var cap = Math.max(1, Number(s.essenceCap) || 1);
    var r = (Number(s.essence) || 0) / cap;
    if (r <= 0) return 0;
    if (r < 0.3) return 1;
    if (r < 0.6) return 2;
    if (r < 0.8) return 3;
    return 4;
  }

//__U368 bagSummarySide__
  function bagSummarySide(s, side) {
    var map = {};
    (s.bags[side].donors || []).forEach(function (e) {
      var d = e.donor || '未知';
      var o = map[d];
      if (!o) {
        o = map[d] = { donor: d, ml: 0, flavor: e.flavor, bodySpecial: null, semenSpecial: null };
      }
      o.ml += Number(e.ml) || 0;
      if (!o.flavor && e.flavor) o.flavor = e.flavor;
      entrySpecialNames(e).forEach(function (n) {
        var td = tagDef(n);
        if (!td) return;
        if (td.type === 'body' && !o.bodySpecial) o.bodySpecial = n;
        if (td.type === 'semen' && !o.semenSpecial) o.semenSpecial = n;
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

//__U369 entryGroupKey__
  function entryGroupKey(e) {
    var body = [], semen = [];
    entrySpecialNames(e).forEach(function (n) {
      var td = tagDef(n);
      if (!td) return;
      if (td.type === 'body' && body.indexOf(n) < 0) body.push(n);
      if (td.type === 'semen' && semen.indexOf(n) < 0) semen.push(n);
    });
    body.sort();
    semen.sort();
    return (e.donor || '未知') + '#' + body.join('|') + '#' + semen.join('|') +
      '#' + (e.flavor || '');
  }

//__U370 entryMatchesGroup__
  function entryMatchesGroup(e, donor, groupKey) {
    if (groupKey) return entryGroupKey(e) === groupKey;
    if (!donor) return true;
    return (e.donor || '未知') === donor;
  }

//__U371 groupDonors__
  function groupDonors(entries) {
    var map = {}, list = [];
    (entries || []).forEach(function (e) {
      var key = entryGroupKey(e);
      var o = map[key];
      if (!o) {
        o = {
          key: key, donor: e.donor || '未知', ml: 0, flavor: e.flavor, bodySpecial: null, semenSpecial: null,
          bodyTags: [], semenTags: []
        };
        map[key] = o;
        list.push(o);
      }
      o.ml += Number(e.ml) || 0;
      if (!o.flavor && e.flavor) o.flavor = e.flavor;
      entrySpecialNames(e).forEach(function (n) {
        var td = tagDef(n);
        if (!td) return;
        if (td.type === 'body') {
          if (!o.bodySpecial) o.bodySpecial = n;
          if (o.bodyTags.indexOf(n) < 0) o.bodyTags.push(n);
        }
        if (td.type === 'semen') {
          if (!o.semenSpecial) o.semenSpecial = n;
          if (o.semenTags.indexOf(n) < 0) o.semenTags.push(n);
        }
      });
    });
    return list;
  }

//__U372 bagBlocksSide__
  function bagBlocksSide(s, side) {
    return groupDonors(s.bags[side].donors || []);
  }

//__U373 bindClick__
  function bindClick(el, fn) {
    if (!el) return;
    if (el.addEventListener) el.addEventListener('click', fn);
    else el.onclick = fn;
  }

//__U374 addLiquidGradient__
  function addLiquidGradient(defs, id, flavor) {
    var pair = flavorLiquidColors(flavor);
    var grad = svgEl('linearGradient', { id: id, x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.appendChild(svgEl('stop', { offset: '0', 'stop-color': pair[1] }));
    grad.appendChild(svgEl('stop', { offset: '.52', 'stop-color': pair[0] }));
    grad.appendChild(svgEl('stop', { offset: '1', 'stop-color': pair[0] }));
    defs.appendChild(grad);
    return 'url(#' + id + ')';
  }

//__U375 bodyLiquidOverlay__
  function bodyLiquidOverlay(body, y, h, clipId) {
    if (!body) return null;
    var c = bodyRingColor(body);
    var g = svgEl('g', {
      'clip-path': 'url(#' + clipId + ')', class: 'ccc-body-fx',
      'pointer-events': 'none'
    });
    if (body === '深宫直送') {
      for (var k = 0; k < 4; k++) {
        var shaft = svgEl('rect', {
          x: 108 + k * 34, y: y, width: 7, height: h,
          fill: c, opacity: '.24', class: 'ccc-body-shaft'
        });
        shaft.style.animationDelay = (k * 0.32).toFixed(2) + 's';
        g.appendChild(shaft);
      }
    } else if (body === '余韵烙印') {
      g.appendChild(svgEl('ellipse', {
        cx: 180, cy: y + h - 2, rx: 72, ry: Math.max(2, h * 0.18),
        fill: c, opacity: '.24', class: 'ccc-body-ember'
      }));
      for (var j = 0; j < 4; j++) {
        var ember = svgEl('circle', {
          cx: 118 + j * 32, cy: y + h * (0.25 + (j % 2) * 0.18),
          r: 1.8, fill: c, opacity: '.62', class: 'ccc-body-ember'
        });
        ember.style.animationDelay = (j * 0.4).toFixed(2) + 's';
        g.appendChild(ember);
      }
    } else if (body === '绝顶贡礼') {
      for (var s = 0; s < 4; s++) {
        var p = svgEl('path', {
          d: 'M' + (104 + s * 35) + ',' + y +
            ' L' + (112 + s * 35) + ',' + y +
            ' L' + (92 + s * 35) + ',' + (y + h) +
            ' L' + (84 + s * 35) + ',' + (y + h) + ' Z',
          fill: c, opacity: '.20', class: 'ccc-body-shimmer'
        });
        p.style.animationDelay = (s * 0.18).toFixed(2) + 's';
        g.appendChild(p);
      }
    } else if (body === '直灌赏味袋') {
      g.appendChild(svgEl('path', {
        d: 'M106,' + (y + h * 0.7) + ' Q180,' + (y + h * 0.48) + ' 254,' + (y + h * 0.7),
        fill: 'none', stroke: c, 'stroke-width': 8, opacity: '.24',
        class: 'ccc-body-current'
      }));
      g.appendChild(svgEl('path', {
        d: 'M108,' + (y + h * 0.42) + ' Q180,' + (y + h * 0.28) + ' 252,' + (y + h * 0.42),
        fill: 'none', stroke: c, 'stroke-width': 1.4, opacity: '.4'
      }));
    } else if (body === '体热') {
      for (var t = 0; t < 5; t++) {
        var heat = svgEl('ellipse', {
          cx: 124 + t * 28, cy: y + h * (0.28 + (t % 3) * 0.18),
          rx: 18 + (t % 2) * 6, ry: Math.max(2, h * 0.16),
          fill: c, opacity: '.08', class: 'ccc-body-heat'
        });
        heat.style.animationDelay = (t * 0.28).toFixed(2) + 's';
        g.appendChild(heat);
      }
    } else if (body === '肌紧') {
      for (var m = 0; m < 6; m++) {
        var tight = svgEl('rect', {
          x: 112 + m * 23, y: y, width: 3, height: h,
          rx: 1.5, fill: c, opacity: '.16', class: 'ccc-body-tight'
        });
        tight.style.animationDelay = (m * 0.2).toFixed(2) + 's';
        g.appendChild(tight);
      }
    } else if (body === '痛觉敏') {
      for (var p = 0; p < 5; p++) {
        var px = 118 + p * 31;
        var pain = svgEl('path', {
          d: 'M' + px + ',' + (y + h * 0.25) + ' L' + (px + 7) + ',' + (y + h * 0.45) +
            ' L' + (px + 2) + ',' + (y + h * 0.55) + ' L' + (px + 10) + ',' + (y + h * 0.78),
          fill: 'none', stroke: c, 'stroke-width': 1.5, opacity: '.5',
          class: 'ccc-body-pain', 'stroke-linecap': 'round'
        });
        pain.style.animationDelay = (p * 0.3).toFixed(2) + 's';
        g.appendChild(pain);
      }
    } else if (body === '易沾') {
      for (var d = 0; d < 7; d++) {
        var drop = svgEl('circle', {
          cx: 116 + (d * 37) % 128, cy: y + h * (0.25 + (d % 4) * 0.16),
          r: 1.4 + (d % 3) * 0.7, fill: c, opacity: '.34',
          class: 'ccc-body-stain'
        });
        drop.style.animationDelay = (d * 0.37).toFixed(2) + 's';
        g.appendChild(drop);
      }
    } else {
      g.appendChild(svgEl('ellipse', {
        cx: 180, cy: y + h * 0.5, rx: 70, ry: Math.max(2, h * 0.4),
        fill: c, opacity: '.10', class: 'ccc-body-honey'
      }));
    }
    return g;
  }

//__U376 bodyLiquidOverlayFit__
  function bodyLiquidOverlayFit(body, y, h, clipId, x0, x1) {
    var g = bodyLiquidOverlay(body, y, h, clipId);
    if (!g) return null;
    var s = Math.max(0.05, (x1 - x0) / 144);
    var wrap = svgEl('g', {
      transform: 'translate(' + (x0 - 108 * s) + ' 0) scale(' + s + ' 1)'
    });
    wrap.appendChild(g);
    return wrap;
  }

//__U377 mixedBodyTags__
  function mixedBodyTags(b) { return (b && b.bodyTags) || []; }

//__U378 mixedSemenTags__
  function mixedSemenTags(b) { return (b && b.semenTags) || []; }

//__U379 mixedRnd__
  function mixedRnd(seed) {
    var x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

//__U380 mixedPalette__
  function mixedPalette(flavor) {
    var pair = flavorLiquidColors(flavor);
    return [pair[0], pair[1], '#ffd27a', '#ff9ec4', '#8fe3ff'];
  }

//__U381 mixedClipRect__
  function mixedClipRect(defs, uid, x0, x1, y, h) {
    var id = uid + '-mixclip';
    var clip = svgEl('clipPath', { id: id });
    clip.appendChild(svgEl('rect', {
      x: Math.min(x0, x1), y: y, width: Math.abs(x1 - x0), height: Math.max(0.1, h)
    }));
    defs.appendChild(clip);
    return 'url(#' + id + ')';
  }

//__U382 mixedBodyOverlay__
  function mixedBodyOverlay(defs, b, x0, x1, y, h, clipId, uid) {
    var pal = mixedPalette(b.flavor);
    var g = svgEl('g', {
      'clip-path': 'url(#' + clipId + ')', class: 'ccc-mixed-body', 'pointer-events': 'none'
    });
    var inner = svgEl('g', { 'clip-path': mixedClipRect(defs, uid, x0, x1, y, h) });
    g.appendChild(inner);
    var grads = [0, 1, 2].map(function (i) {
      var gid = uid + '-mbg' + i;
      var rg = svgEl('radialGradient', { id: gid, cx: '50%', cy: '42%', r: '62%' });
      var c = pal[2 + i];
      rg.appendChild(svgEl('stop', { offset: '0', 'stop-color': c, 'stop-opacity': '.72' }));
      rg.appendChild(svgEl('stop', { offset: '.55', 'stop-color': c, 'stop-opacity': '.20' }));
      rg.appendChild(svgEl('stop', { offset: '1', 'stop-color': pal[0], 'stop-opacity': '0' }));
      defs.appendChild(rg);
      return 'url(#' + gid + ')';
    });
    var w = Math.abs(x1 - x0);
    var cols = 2, rows = 2;
    for (var i = 0; i < 4; i++) {
      var col = i % cols, row = Math.floor(i / cols);
      var cx = Math.min(x0, x1) + w * ((col + 0.5) / cols);
      var cy = y + h * ((row + 0.5) / rows);
      var rx = Math.min(w * 0.23, h * 0.34);
      var ry = rx * 0.62;
      var node = svgEl('g', { class: 'ccc-mixed-blob' });
      node.style.animationDelay = (i * 0.35).toFixed(2) + 's';
      node.appendChild(svgEl('ellipse', {
        cx: cx, cy: cy, rx: rx, ry: ry, fill: grads[i % grads.length]
      }));
      node.appendChild(svgEl('ellipse', {
        cx: cx, cy: cy, rx: rx, ry: ry, fill: 'none',
        stroke: pal[2 + (i % 3)], 'stroke-width': '.7', opacity: '.45'
      }));
      inner.appendChild(node);
    }
    return g;
  }

//__U383 mixedSemenOverlay__
  function mixedSemenOverlay(defs, b, x0, x1, y, h, clipId, uid, count, size) {
    var pal = mixedPalette(b.flavor);
    var g = svgEl('g', {
      'clip-path': 'url(#' + clipId + ')', class: 'ccc-mixed-semen', 'pointer-events': 'none'
    });
    var inner = svgEl('g', { 'clip-path': mixedClipRect(defs, uid, x0, x1, y, h) });
    g.appendChild(inner);
    var w = Math.max(1, Math.abs(x1 - x0));
    var cols = Math.max(1, Math.round(Math.sqrt(count * w / Math.max(1, h))));
    var rows = Math.max(1, Math.ceil(count / cols));
    var n = 0;
    for (var r = 0; r < rows && n < count; r++) {
      for (var c = 0; c < cols && n < count; c++) {
        var x = Math.min(x0, x1) + w * ((c + 0.5) / cols);
        var yy = y + h * ((r + 0.5) / rows);
        var s = size * (0.8 + mixedRnd(uid.length + n * 5.9) * 0.45);
        var col = pal[2 + (n % 3)];
        var node = svgEl('g', { class: 'ccc-mixed-star' });
        node.style.animationDelay = (n * 0.17).toFixed(2) + 's';
        node.appendChild(svgEl('circle', {
          cx: x, cy: yy, r: s * 1.2, fill: col, opacity: '.12'
        }));
        node.appendChild(svgEl('path', {
          d: 'M' + x + ',' + (yy - s) + ' L' + (x + s * 0.34) + ',' + yy +
            ' L' + x + ',' + (yy + s) + ' L' + (x - s * 0.34) + ',' + yy + ' Z',
          fill: col, opacity: '.98'
        }));
        node.appendChild(svgEl('circle', {
          cx: x, cy: yy, r: s * 0.16, fill: '#fff8ff', opacity: '.85'
        }));
        inner.appendChild(node);
        n++;
      }
    }
    return g;
  }

//__U384 cauldronBlocks__
  function cauldronBlocks(s) {
    var out = [];
    var own = Number(s.cauldron.own) || 0;
    if (own > 0.001) out.push({ donor: '主角', ml: own, flavor: null, kind: 'own', bodyTags: [], semenTags: [] });
    (s.cauldron.female || []).forEach(function (e) {
      if ((Number(e.ml) || 0) > 0.001) {
        out.push({
          donor: e.donor || '未知', ml: e.ml, flavor: e.flavor, body: e.body, fx: e.fx, kind: 'nectar',
          bodyTags: e.body ? [e.body] : [], semenTags: []
        });
      }
    });
    (s.cauldron.semenPool || []).forEach(function (e) {
      if ((Number(e.ml) || 0) > 0.001) {
        out.push({
          donor: e.donor || '未知', ml: e.ml, flavor: e.flavor,
          semen: (e.semenTags || [])[0] || null,
          body: (e.bodyTags || [])[0] || null, kind: 'semen',
          bodyTags: (e.bodyTags || []).slice(),
          semenTags: (e.semenTags || []).slice()
        });
      }
    });
    return out;
  }

//__U385 addNectarGradient__
  function addNectarGradient(defs, id, kind, y1, y2) {
    var g = svgEl('linearGradient', {
      id: id, gradientUnits: 'userSpaceOnUse',
      x1: '0', y1: String(y1), x2: '0', y2: String(y2)
    });
    if (kind === 'own') {
      g.appendChild(svgEl('stop', { offset: '0', 'stop-color': '#f4ecff' }));
      g.appendChild(svgEl('stop', { offset: '1', 'stop-color': '#b48cff' }));
    } else {
      g.appendChild(svgEl('stop', { offset: '0', 'stop-color': '#ffffff', 'stop-opacity': '.55' }));
      g.appendChild(svgEl('stop', { offset: '.45', 'stop-color': '#ffffff', 'stop-opacity': '.06' }));
      g.appendChild(svgEl('stop', { offset: '1', 'stop-color': '#7fdcff', 'stop-opacity': '.22' }));
    }
    defs.appendChild(g);
    return 'url(#' + id + ')';
  }

//__U386 drawCauldronLiquid__
  function drawCauldronLiquid(svg, defs, s, uid) {
    var blocks = cauldronBlocks(s);
    if (!blocks.length) return null;
    var TRI = 'M168.5,186.25 L191.5,186.25 L180,206.17 Z';
    var TOP = 186.25, H = 19.92;
    var clipId = uid + '-caul-clip';
    var clip = svgEl('clipPath', { id: clipId });
    clip.appendChild(svgEl('path', { d: TRI }));
    defs.appendChild(clip);

    var slot = H / CAULDRON_CAP;          /* 每 1 ml 的高度 */
    var used = 0;
    var g = svgEl('g', {
      'clip-path': 'url(#' + clipId + ')', 'data-role': 'cauldron-liquid',
      'pointer-events': 'none'
    });
    var total = 0;
    blocks.forEach(function (bk) { total += Number(bk.ml) || 0; });

    blocks.forEach(function (bk, bi) {
      var ml = Math.min(Number(bk.ml) || 0, CAULDRON_CAP - used);
      if (ml <= 0) return;
      var h = ml * slot;
      /* 从鼎尖往上铺 */
      var y = 206.17 - (used + ml) * slot;
      /* 精液走 flavor 渐变；她的爱液 = 透明玻璃；主角爱液 = 淡紫透明玻璃 */
      var fill = bk.kind === 'semen'
        ? addLiquidGradient(defs, uid + '-caul-fl-' + bi, bk.flavor)
        : addNectarGradient(defs, uid + '-caul-nx-' + bi, bk.kind, y, y + h);
      g.appendChild(svgEl('rect', {
        x: 160, y: y, width: 40, height: h,
        fill: fill,
        stroke: bk.kind === 'semen' ? 'none'
          : (bk.kind === 'own' ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.66)'),
        'stroke-width': bk.kind === 'semen' ? 0 : 0.3,
        'data-role': 'cauldron-liquid-fill', 'data-donor': bk.donor
      }));
      /* 高光：图鉴里那两条细亮条 */
      if (bk.kind !== 'semen' && h > 1.4) {
        g.appendChild(svgEl('rect', {
          x: 165, y: y + h * 0.22, width: 9, height: 0.42,
          fill: 'rgba(255,255,255,.8)'
        }));
        g.appendChild(svgEl('rect', {
          x: 178, y: y + h * 0.62, width: 5.5, height: 0.34,
          fill: 'rgba(255,255,255,.6)'
        }));
      }
      if (bk.kind === 'own') {
        /* 淡紫光：内侧再叠一条更亮的窄带 */
        g.appendChild(svgEl('rect', {
          x: 168, y: y, width: 24, height: h,
          fill: 'rgba(201,167,255,.34)', 'data-role': 'cauldron-liquid-glow'
        }));
      }
      var fx = mixedBodyTags(bk).length >= 2
        ? mixedBodyOverlay(defs, bk, 168, 192, y, h, clipId, uid + '-cauB' + bi)
        : bodyLiquidOverlayFit(bk.body, y, h, clipId, 168, 192);
      if (fx) g.appendChild(fx);
      if (mixedSemenTags(bk).length >= 2) {
        g.appendChild(mixedSemenOverlay(defs, bk, 168, 192, y, h, clipId,
          uid + '-cauS' + bi, 6, 1.0));
      } else if (bk.semen && h > 1.2) {
        var count = bk.semen === '浓精' ? 10 : 8;
        for (var j = 0; j < count; j++) {
          var cx = 168 + (j * 7 + bi * 3) % 24;
          var cy = y + 1.5 + (j * 5 + bi * 2) % Math.max(1, h - 3);
          g.appendChild(svgEl('circle', {
            cx: cx, cy: cy, r: 0.45, fill: '#2a1c10', opacity: '.55'
          }));
        }
      }
      used = Math.round((used + ml) * 10) / 10;
    });
    return g;
  }

//__U387 drawBagLiquid__
  function drawBagLiquid(svg, defs, g, side, geom, uid, onSelect) {
    var cap = bagCapOf(g);
    var slotH = geom.sacH / cap;       // 每 1 ml 一份
    var clipId = uid + '-clip-' + side;
    var clip = svgEl('clipPath', { id: clipId });
    clip.appendChild(svgEl('path', { d: side === 'L' ? geom.sacL : geom.sacR }));
    defs.appendChild(clip);

    var blocks = bagBlocksSide(g, side);
    var used = 0;
    blocks.forEach(function (b, bi) {
      var ml = Math.min(Number(b.ml) || 0, cap - used);
      if (ml <= 0) return;
      var h = ml * slotH;
      var y = geom.sacBottom - (used + ml) * slotH;
      var body = b.bodySpecial;
      var gradId = uid + '-fl-' + side + '-' + bi;
      var block = svgEl('rect', {
        x: 0, y: y, width: 490, height: h,
        fill: addLiquidGradient(defs, gradId, b.flavor), 'fill-opacity': 1,
        'shape-rendering': 'crispEdges',
        'clip-path': 'url(#' + clipId + ')',
        'pointer-events': 'none',
        'data-role': 'sac-liquid', 'data-sac': side,
        'data-band': String(bi), 'data-donor': b.donor
      });
      svg.appendChild(block);
      var bodyFx = mixedBodyTags(b).length >= 2
        ? mixedBodyOverlay(defs, b, 108, 252, y, h, clipId, uid + '-bagB' + side + bi)
        : bodyLiquidOverlayFit(body, y, h, clipId, 108, 252);
      if (bodyFx) svg.appendChild(bodyFx);
      if (mixedSemenTags(b).length >= 2) {
        svg.appendChild(mixedSemenOverlay(defs, b, 108, 252, y, h, clipId,
          uid + '-bagS' + side + bi, 20, 3.4));
      } else if (b.semenSpecial && h > 1.2) {
        var pg = svgEl('g', { 'clip-path': 'url(#' + clipId + ')', class: 'ccc-organ-particles' });
        var scls = semenClass(b.semenSpecial);
        var count = b.semenSpecial === '浓精' ? 18 : (b.semenSpecial === '淫浸' ? 14 : (b.semenSpecial === '暖流' ? 16 : 12));
        for (var j = 0; j < count; j++) {
          var cx = 108 + (j * 29 + bi * 7) % 112;
          var cy = y + 5 + (j * 13 + bi * 5) % Math.max(1, h - 10);
          if (b.semenSpecial === '淫浸' || b.semenSpecial === '润袋') {
            var bubble = svgEl('g', { class: 'ccc-particle ' + scls });
            bubble.appendChild(svgEl('circle', {
              cx: 0, cy: 0, r: Math.max(2.2, Math.min(4.0, h / 5.5)),
              fill: 'none', stroke: semenRingColor(b.semenSpecial), 'stroke-width': 1.1,
              'pointer-events': 'none'
            }));
            bubble.appendChild(svgEl('circle', {
              cx: -1, cy: -1, r: 0.6, fill: semenRingColor(b.semenSpecial),
              'pointer-events': 'none'
            }));
            bubble.setAttribute('transform', 'translate(' + cx + ',' + cy + ')');
            bubble.style.animationDelay = (j * 0.2) + 's';
            pg.appendChild(bubble);
          } else {
            var dot = svgEl('circle', {
              cx: cx, cy: cy, r: Math.max(1.5, Math.min(2.8, h / 5.5)),
              class: 'ccc-particle ' + scls,
              'pointer-events': 'none'
            });
            dot.style.animationDelay = (j * 0.18) + 's';
            pg.appendChild(dot);
          }
        }
        svg.appendChild(pg);
      }
      used += ml;
    });

    svg.appendChild(svgEl('path', {
      d: side === 'L' ? geom.sacL : geom.sacR, fill: 'none',
      stroke: '#b8557f', 'stroke-width': 2.2, 'pointer-events': 'none',
      'data-role': 'sac-outline', 'data-sac': side, 'stroke-linejoin': 'round'
    }));
    return blocks;
  }

//__U388 drawOvaryLiquid__
  function drawOvaryLiquid(svg, defs, g, side, geom, uid) {
    var cap = ovaryCapOf(g);
    var path = side === 'L' ? geom.ovL : geom.ovR;
    var bottom = geom.oy + 16;
    var height = 32;
    var slotH = height / cap;
    var clipId = uid + '-ovclip-' + side;
    var clip = svgEl('clipPath', { id: clipId });
    clip.appendChild(svgEl('path', { d: path }));
    defs.appendChild(clip);
    var blocks = groupDonors(g.ovaries[side].donors || []);
    var used = 0;
    blocks.forEach(function (b) {
      var ml = Math.min(Number(b.ml) || 0, cap - used);
      if (ml <= 0) return;
      var h = ml * slotH;
      var y = bottom - (used + ml) * slotH;
      var gradId = uid + '-ovfl-' + side + '-' + used.toFixed(2).replace('.', '_');
      var block = svgEl('rect', {
        x: 0, y: y, width: 490, height: h,
        fill: addLiquidGradient(defs, gradId, b.flavor), 'fill-opacity': 1,
        'shape-rendering': 'crispEdges',
        'clip-path': 'url(#' + clipId + ')',
        'pointer-events': 'none',
        'data-role': 'ovary-liquid', 'data-sac': side, 'data-donor': b.donor
      });
      svg.appendChild(block);
      var ovX0 = side === 'L' ? 28 : 300;
      var ovX1 = side === 'L' ? 60 : 332;
      var bodyFx = mixedBodyTags(b).length >= 2
        ? mixedBodyOverlay(defs, b, ovX0, ovX1, y, h, clipId, uid + '-ovB' + side + used.toFixed(1))
        : bodyLiquidOverlayFit(b.bodySpecial, y, h, clipId, ovX0, ovX1);
      if (bodyFx) svg.appendChild(bodyFx);
      if (mixedSemenTags(b).length >= 2) {
        svg.appendChild(mixedSemenOverlay(defs, b, side === 'L' ? 28 : 300,
          side === 'L' ? 60 : 332, y, h, clipId, uid + '-ovS' + side + used.toFixed(1), 8, 1.6));
      } else if (b.semenSpecial && h > 1.2) {
        var pg = svgEl('g', { 'clip-path': 'url(#' + clipId + ')', class: 'ccc-organ-particles' });
        for (var j = 0; j < 3; j++) {
          var cx = (side === 'L' ? 40 : 320) + (j * 5);
          var cy = y + h * ((j + 1) / 4);
          var dot = svgEl('circle', {
            cx: cx, cy: cy, r: Math.max(0.7, Math.min(1.3, h / 3)),
            class: 'ccc-particle ' + semenClass(b.semenSpecial),
            'pointer-events': 'none'
          });
          dot.style.animationDelay = (j * 0.2) + 's';
          pg.appendChild(dot);
        }
        svg.appendChild(pg);
      }
      used += ml;
    });
  }

//__U389 drawTasteLiquid__
  function drawTasteLiquid(svg, defs, g, geom, uid, onSelect) {
    var cap = Math.max(1, Number(g.taste.cap) || 1);
    var slotH = geom.tasteH / cap;
    var clipId = uid + '-clip-T';
    var clip = svgEl('clipPath', { id: clipId });
    clip.appendChild(svgEl('path', { d: geom.taste }));
    defs.appendChild(clip);
    var blocks = groupDonors(g.taste.pool || []);
    var used = 0;
    blocks.forEach(function (b, bi) {
      var ml = Math.min(Number(b.ml) || 0, cap - used);
      if (ml <= 0) return;
      var h = ml * slotH;
      var y = geom.tasteBottom - (used + ml) * slotH;
      var body = b.bodySpecial;
      var gradId = uid + '-tfl-' + bi;
      var block = svgEl('rect', {
        x: 0, y: y, width: 490, height: h,
        fill: addLiquidGradient(defs, gradId, b.flavor), 'fill-opacity': 1,
        'shape-rendering': 'crispEdges',
        'clip-path': 'url(#' + clipId + ')',
        'pointer-events': 'none',
        'data-role': 'taste-liquid', 'data-sac': 'T',
        'data-band': String(bi), 'data-donor': b.donor
      });
      svg.appendChild(block);
      var bodyFx = mixedBodyTags(b).length >= 2
        ? mixedBodyOverlay(defs, b, 158, 202, y, h, clipId, uid + '-tasteB' + bi)
        : bodyLiquidOverlayFit(body, y, h, clipId, 158, 202);
      if (bodyFx) svg.appendChild(bodyFx);
      if (mixedSemenTags(b).length >= 2) {
        svg.appendChild(mixedSemenOverlay(defs, b, 158, 202, y, h, clipId,
          uid + '-tasteS' + bi, 8, 1.4));
      } else if (b.semenSpecial && h > 0.5) {
        var pg = svgEl('g', { 'clip-path': 'url(#' + clipId + ')', class: 'ccc-organ-particles' });
        for (var j = 0; j < 3; j++) {
          var cx = 164 + (j * 13) % 32;
          var cy = y + h * ((j + 1) / 4);
          pg.appendChild(svgEl('circle', {
            cx: cx, cy: cy, r: 0.7,
            class: 'ccc-particle ' + semenClass(b.semenSpecial),
            'pointer-events': 'none'
          }));
        }
        svg.appendChild(pg);
      }
      used += ml;
    });
    svg.appendChild(svgEl('path', {
      d: geom.taste, fill: 'none', stroke: '#c9a04b',
      'stroke-width': 2, 'pointer-events': 'none', 'data-role': 'taste-outline'
    }));
  }

//__U390 drawNourishBag__
  function drawNourishBag(svg, defs, s, uid, onSelect) {
    var unlocked = !!(s.nourishBag && s.nourishBag.unlocked);
    var pick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (onSelect) onSelect('N', null, ev && ev.currentTarget);
    };

    if (!unlocked) {
      var ghost = svgEl('path', {
        d: NOURISH_BAG, fill: 'none', stroke: '#5b6c7a', 'stroke-width': 1,
        'stroke-dasharray': '3 3', opacity: '.45',
        'data-role': 'nourish-bag', 'data-state': 'locked'
      });
      ghost.style.cursor = 'pointer';
      bindClick(ghost, pick);
      svg.appendChild(ghost);
      return;
    }

    /* 0.53.0：肉鼎长成后，滋补袋管子会向内收 8.3°，与肉鼎管子对称；
     * 未长成时保持原来的 36.4° 直插，绝不提前融合。 */
    var tubes = (s.cauldron && s.cauldron.unlocked)
      ? { L: NOURISH_TUBE_L_CAUL, R: NOURISH_TUBE_R_CAUL }
      : { L: NOURISH_TUBE_L, R: NOURISH_TUBE_R };
    [tubes.L, tubes.R].forEach(function (d) {
      svg.appendChild(svgEl('path', {
        d: d, fill: 'none', stroke: '#86b7cf', 'stroke-width': 5.2,
        'stroke-linejoin': 'miter', 'stroke-linecap': 'butt',
        'data-role': 'nourish-tube'
      }));
      svg.appendChild(svgEl('path', {
        d: d, fill: 'none', stroke: '#0d1b24', 'stroke-width': 1.7,
        'stroke-linejoin': 'miter', 'stroke-linecap': 'butt'
      }));
    });

    var now = gameHours();
    var anyBuff = (s.partBuffs || []).some(function (b) { return b.until > now; });
    /* 0.64.0：老的「光线粒子」停用，只保留水滴粒子 */

    var bag = svgEl('path', {
      d: NOURISH_BAG, fill: '#152430', stroke: '#86b7cf', 'stroke-width': 1.9,
      'stroke-linejoin': 'miter', 'data-role': 'nourish-bag', 'data-state': 'open'
    });
    bag.style.cursor = 'pointer';
    bindClick(bag, pick);
    svg.appendChild(bag);

    var bagClipId = uid + '-nbag';
    var bagClip = svgEl('clipPath', { id: bagClipId });
    bagClip.appendChild(svgEl('path', { d: NOURISH_BAG }));
    defs.appendChild(bagClip);

    var cap = Math.max(1, nourishBagCapOf(s));
    var px = (NOURISH_BAG_BOT - NOURISH_BAG_TOP) / cap;
    var blocks = groupDonors(s.nourishBag.pool || []);
    var used = 0;
    blocks.forEach(function (b, bi) {
      var ml = Math.min(Number(b.ml) || 0, cap - used);
      if (ml <= 0) return;
      var h = ml * px;
      var y = NOURISH_BAG_BOT - (used + ml) * px;
      var gradId = uid + '-nbfl-' + bi;
      svg.appendChild(svgEl('rect', {
        x: 0, y: y, width: 490, height: h,
        fill: addLiquidGradient(defs, gradId, b.flavor), 'fill-opacity': 1,
        'shape-rendering': 'crispEdges', 'clip-path': 'url(#' + bagClipId + ')',
        'pointer-events': 'none',
        'data-role': 'nourish-liquid', 'data-donor': b.donor, 'data-band': String(bi)
      }));
      var bodyFx = mixedBodyTags(b).length >= 2
        ? mixedBodyOverlay(defs, b, 161, 199, y, h, bagClipId, uid + '-nbB' + bi)
        : bodyLiquidOverlayFit(b.bodySpecial, y, h, bagClipId, 161, 199);
      if (bodyFx) svg.appendChild(bodyFx);
      if (mixedSemenTags(b).length >= 2) {
        svg.appendChild(mixedSemenOverlay(defs, b, 161, 199, y, h, bagClipId,
          uid + '-nbS' + bi, 6, 1.2));
      } else if (b.semenSpecial && h > 1.2) {
        var pg = svgEl('g', { 'clip-path': 'url(#' + bagClipId + ')', class: 'ccc-organ-particles' });
        var scls = semenClass(b.semenSpecial);
        var count = b.semenSpecial === '浓精' ? 8 : 5;
        for (var j = 0; j < count; j++) {
          var dot = svgEl('circle', {
            cx: 164 + (j * 7) % 32,
            cy: y + 2 + (j * 5 + bi * 3) % Math.max(1, h - 4),
            r: Math.max(0.7, Math.min(1.4, h / 6)),
            class: 'ccc-particle ' + scls, 'pointer-events': 'none'
          });
          dot.style.animationDelay = (j * 0.18).toFixed(2) + 's';
          pg.appendChild(dot);
        }
        svg.appendChild(pg);
      }
      used += ml;
    });

    /* 囊壁压在最上面，液体不会盖住描边 */
    svg.appendChild(svgEl('path', {
      d: NOURISH_BAG, fill: 'none', stroke: '#86b7cf', 'stroke-width': 1.9,
      'stroke-linejoin': 'miter', 'pointer-events': 'none'
    }));
  }

//__U391 fimbriaGeom__
  function fimbriaGeom(ovPath, armLen, gap) {
    var raw = String(ovPath || '').match(/-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?/g) || [];
    var P = raw.map(function (p) { var a = p.split(','); return [Number(a[0]), Number(a[1])]; });
    if (P.length < 4) return null;
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
    function add(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
    function mul(a, k) { return [a[0] * k, a[1] * k]; }
    function nrm(v) { var l = Math.sqrt(v[0] * v[0] + v[1] * v[1]) || 1; return [v[0] / l, v[1] / l]; }
    function crs(a, b) { return a[0] * b[1] - a[1] * b[0]; }
    var T = P[0], R = P[1], L = P[3];
    var cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4;
    var cy = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
    var u = nrm(sub(R, T));
    var v = nrm(sub(L, T));
    function outward(dir, from) {
      var n = [-dir[1], dir[0]];
      if (n[0] * (cx - from[0]) + n[1] * (cy - from[1]) > 0) n = [-n[0], -n[1]];
      return n;
    }
    var nR = outward(u, T);
    var nL = outward(v, T);
    var P1 = add(T, mul(nR, gap));
    var P2 = add(T, mul(nL, gap));
    var den = crs(u, v);
    var apex;
    if (Math.abs(den) < 1e-6) {
      apex = add(T, mul(nrm(add(nR, nL)), gap));
    } else {
      apex = add(P1, mul(u, crs(sub(P2, P1), v) / den));
    }
    return { apex: apex, e1: add(apex, mul(u, armLen)), e2: add(apex, mul(v, armLen)) };
  }

//__U392 pathEndTo__
  function pathEndTo(d, apex) {
    return String(d || '').replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(\s*)$/, function (m, x, y, tail) {
      return apex[0].toFixed(2) + ',' + apex[1].toFixed(2) + tail;
    });
  }

//__U393 TAG_FX__
  var TAG_FX = {
    '淫浸': { c: '#ff8fd8', kind: 'bubbles' },
    '溢满反哺': { c: '#6fe3ff', kind: 'surge' },
    '麝膻': { c: '#d98c4f', kind: 'smoke' },
    '潮咸': { c: '#7fd4e6', kind: 'drops' },
    '涩舌': { c: '#b9a8d6', kind: 'ripples' },
    '烟熏': { c: '#8a7a72', kind: 'fog' },
    '土腥': { c: '#c99a6a', kind: 'silt' },
    '暖流': { c: '#ff9f7a', kind: 'ring' },
    '润养': { c: '#9fd6c0', kind: 'ring' }
  };

//__U394 fxBBox__
  function fxBBox(d) {
    var nums = String(d || '').match(/-?\d+(?:\.\d+)?/g) || [];
    var xs = [], ys = [];
    for (var i = 0; i + 1 < nums.length; i += 2) { xs.push(Number(nums[i])); ys.push(Number(nums[i + 1])); }
    if (!xs.length) return { x0: 0, y0: 0, x1: 1, y1: 1 };
    return {
      x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys),
      x1: Math.max.apply(null, xs), y1: Math.max.apply(null, ys)
    };
  }

//__U395 fxScalePath__
  function fxScalePath(d, k) {
    var bb = fxBBox(d);
    var cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    var nums = String(d).match(/-?\d+(?:\.\d+)?/g) || [];
    var out = [];
    for (var i = 0; i + 1 < nums.length; i += 2) {
      out.push((cx + (Number(nums[i]) - cx) * k).toFixed(2) + ',' + (cy + (Number(nums[i + 1]) - cy) * k).toFixed(2));
    }
    return 'M' + out.join(' L') + ' Z';
  }

//__U396 fxSeq__
  var fxSeq = 0;

//__U397 drawTagFx__
  function drawTagFx(host, defs, pathD, kind, color, slot, slotCount) {
    var full = fxBBox(pathD);
    var bb = full;
    if (slotCount > 1) {
      var vertical = (full.y1 - full.y0) > (full.x1 - full.x0);
      if (vertical) {
        var hh = (full.y1 - full.y0) / slotCount;
        bb = { x0: full.x0, x1: full.x1, y0: full.y0 + hh * slot, y1: full.y0 + hh * (slot + 1) };
      } else {
        var ww = (full.x1 - full.x0) / slotCount;
        bb = { x0: full.x0 + ww * slot, x1: full.x0 + ww * (slot + 1), y0: full.y0, y1: full.y1 };
      }
    }
    var w = Math.max(1, bb.x1 - bb.x0), h = Math.max(1, bb.y1 - bb.y0);
    var cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    var clipId = 'ctfx' + (++fxSeq);
    var cp = svgEl('clipPath', { id: clipId });
    cp.appendChild(svgEl('path', { d: pathD }));
    defs.appendChild(cp);

    var g = host;
    var rings = svgEl('g');
    g.appendChild(rings);
    var inner = svgEl('g', { 'clip-path': 'url(#' + clipId + ')' });
    g.appendChild(inner);

    function circle(x, y, r, cls) { inner.appendChild(svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r, fill: color, class: cls })); }
    function arc(y, cls) {
      inner.appendChild(svgEl('path', {
        d: 'M' + (bb.x0 + w * 0.15).toFixed(1) + ',' + y.toFixed(1) + ' q' + (w * 0.35).toFixed(1) + ',' + (h * 0.05).toFixed(1) + ' ' + (w * 0.7).toFixed(1) + ',0',
        fill: 'none', stroke: color, 'stroke-width': 1.2, class: cls
      }));
    }

    if (kind === 'bubbles') {
      for (var i = 0; i < 7; i++) {
        var el = svgEl('circle', {
          cx: (bb.x0 + w * (0.15 + 0.11 * i)).toFixed(1), cy: (bb.y1 - h * (0.06 + 0.05 * (i % 3))).toFixed(1),
          r: 2.2 + (i % 3) * 0.6, fill: color, class: 'ccc-tfx-bub'
        });
        el.setAttribute('style', 'animation-delay:' + (i * 0.38).toFixed(2) + 's');
        inner.appendChild(el);
      }
    } else if (kind === 'surge') {
      for (var j = 0; j < 4; j++) {
        var pth = svgEl('path', {
          d: 'M' + (bb.x0 + w * 0.12).toFixed(1) + ',' + (bb.y1 - h * (0.08 + 0.06 * j)).toFixed(1) +
            ' q' + (w * 0.38).toFixed(1) + ',' + (h * 0.05).toFixed(1) + ' ' + (w * 0.76).toFixed(1) + ',0',
          fill: 'none', stroke: color, 'stroke-width': 2, class: 'ccc-tfx-surge'
        });
        pth.setAttribute('style', 'animation-delay:' + (j * 0.7).toFixed(2) + 's');
        inner.appendChild(pth);
      }
    } else if (kind === 'smoke') {
      for (var k = 0; k < 3; k++) {
        var sp = svgEl('path', {
          d: 'M' + (cx - w * 0.18 + k * w * 0.16).toFixed(1) + ',' + (bb.y1 - h * 0.12 - k * 4).toFixed(1) +
            ' q3,-5 0,-10 q-3,-5 0,-9',
          fill: 'none', stroke: color, 'stroke-width': 1.6, 'stroke-linecap': 'round', class: 'ccc-tfx-smoke'
        });
        sp.setAttribute('style', 'animation-delay:' + (k * 0.7).toFixed(2) + 's');
        inner.appendChild(sp);
      }
    } else if (kind === 'drops') {
      for (var d2 = 0; d2 < 4; d2++) {
        var dc = svgEl('circle', {
          cx: d2 % 2 ? (bb.x1 - w * 0.09).toFixed(1) : (bb.x0 + w * 0.09).toFixed(1),
          cy: (bb.y0 + h * (0.25 + 0.12 * (d2 >> 1))).toFixed(1),
          r: 1.3, fill: color, class: 'ccc-tfx-drop'
        });
        dc.setAttribute('style', 'animation-delay:' + (d2 * 0.55).toFixed(2) + 's');
        inner.appendChild(dc);
      }
    } else if (kind === 'ripples') {
      for (var r2 = 0; r2 < 3; r2++) {
        var rp = svgEl('path', {
          d: 'M' + (bb.x0 + w * 0.1).toFixed(1) + ',' + (bb.y1 - h * (0.12 + 0.06 * r2)).toFixed(1) +
            ' q' + (w * 0.4).toFixed(1) + ',' + (h * 0.04).toFixed(1) + ' ' + (w * 0.8).toFixed(1) + ',0',
          fill: 'none', stroke: color, 'stroke-width': 0.9, class: 'ccc-tfx-ripple'
        });
        rp.setAttribute('style', 'animation-delay:' + (r2 * 1.0).toFixed(2) + 's');
        inner.appendChild(rp);
      }
    } else if (kind === 'fog') {
      for (var f2 = 0; f2 < 3; f2++) {
        var fe = svgEl('ellipse', {
          cx: (bb.x0 + w * (0.3 + 0.2 * f2)).toFixed(1), cy: (bb.y0 + h * (0.55 + 0.1 * (f2 % 2))).toFixed(1),
          rx: (w * 0.22).toFixed(1), ry: (h * 0.1).toFixed(1), fill: color, class: 'ccc-tfx-fog'
        });
        fe.setAttribute('style', 'animation-delay:' + (f2 * 0.9).toFixed(2) + 's');
        inner.appendChild(fe);
      }
    } else if (kind === 'silt') {
      for (var s2 = 0; s2 < 5; s2++) {
        var sr = svgEl('rect', {
          x: (bb.x0 + w * (0.2 + 0.13 * s2)).toFixed(1), y: (bb.y0 + h * (0.25 + 0.08 * (s2 % 3))).toFixed(1),
          width: 1.7, height: 1.7, fill: color, class: 'ccc-tfx-silt'
        });
        sr.setAttribute('style', 'animation-delay:' + (s2 * 0.45).toFixed(2) + 's');
        inner.appendChild(sr);
      }
    } else if (kind === 'ring') {
      rings.appendChild(svgEl('path', {
        d: fxScalePath(pathD, slot > 0 ? 1.2 : 1),
        stroke: color, class: 'ccc-tfx-ring'
      }));
      for (var m2 = 0; m2 < 5; m2++) {
        var mc = svgEl('circle', {
          cx: (cx + (m2 - 2) * w * 0.14).toFixed(1), cy: (cy + h * 0.1).toFixed(1),
          r: 1.1 + (m2 % 2) * 0.4, fill: color, class: 'ccc-tfx-mote'
        });
        mc.setAttribute('style', 'animation-delay:' + (m2 * 0.45).toFixed(2) + 's');
        inner.appendChild(mc);
      }
    }
  }

//__U398 activeTagLocations__
  function activeTagLocations(s) {
    var out = { bagL: [], bagR: [], taste: [], ovL: [], ovR: [], nbag: [] };
    collectStoredTagCandidates(s).forEach(function (c) {
      if (c.where && out[c.where]) out[c.where].push(c.name);
    });
    return out;
  }

//__U399 buildOrganV2__
  function buildOrganV2(s, onSelect) {
    var stage = Math.max(1, Math.min(3, Number(s.bagStage) || 1));
    var geom = ORGAN_STAGE[stage];
    var wrap = document.createElement('div');
    wrap.className = 'ccc-organ-wrap';
    /* 0.83.4：未觉醒只做展示，不画袋子、不响应点击。 */
    if (!s.awakened) wrap.classList.add('ccc-organ-locked');
    var svg = svgEl('svg', {
      viewBox: '0 20 360 360', class: 'ccc-organ ccc-organ-v2',
      role: 'img', 'aria-label': '双储精袋 / 赏味袋 / 卵巢 / 滋补袋 / 肉鼎 / 宫腔'
    });
    var uid = 'ccc-v2-' + (++organSeq) + '-' + Math.random().toString(36).slice(2, 7);
    var defs = svgEl('defs');
    svg.appendChild(defs);
    var glowId = uid + '-ovglow';
    var thinId = uid + '-thinGlow';
    var glow = svgEl('filter', { id: glowId, x: '-90%', y: '-90%', width: '280%', height: '280%' });
    glow.appendChild(svgEl('feGaussianBlur', { stdDeviation: '7' }));
    defs.appendChild(glow);
    var thin = svgEl('filter', { id: thinId, x: '-40%', y: '-40%', width: '180%', height: '180%' });
    thin.appendChild(svgEl('feGaussianBlur', { stdDeviation: '2.2' }));
    defs.appendChild(thin);

    var level = ovaryLevelOf(s);

    /* 供光：外皮 → 卵巢（光线） */
    var supplyColor = ['#c9a7ff', '#e9d5ff', '#d8b4fe', '#c084fc', '#a855f7'][level] || '#c9a7ff';
    var supplyOp = [0.30, 0.42, 0.55, 0.70, 0.88][level] || 0.3;
    var supply = svgEl('g', { fill: 'none', 'stroke-linecap': 'round', class: 'ccc-supply' });
    [geom.ligL, geom.ligR].forEach(function (d) {
      supply.appendChild(svgEl('path', {
        d: d, stroke: supplyColor, 'stroke-width': 2.2, opacity: supplyOp
      }));
    });
    svg.appendChild(supply);
    /* 外皮 → 卵巢：移动柔光，不是菱形。 */
    if (level) {
      var supplyCfg = [
        { o: .38, pr: 4.5, dur: 4.0, count: 1 },
        { o: .52, pr: 5.0, dur: 3.4, count: 1 },
        { o: .66, pr: 5.5, dur: 2.8, count: 2 },
        { o: .80, pr: 6.0, dur: 2.2, count: 2 },
        { o: .95, pr: 7.0, dur: 1.8, count: 2 }
      ][level];
      [geom.ligL, geom.ligR].forEach(function (p) {
        for (var i = 0; i < supplyCfg.count; i++) {
          var light = svgEl('g', { filter: 'url(#' + thinId + ')' });
          light.appendChild(svgEl('animateMotion', {
            dur: supplyCfg.dur.toFixed(2) + 's', repeatCount: 'indefinite',
            begin: (i * supplyCfg.dur / supplyCfg.count).toFixed(2) + 's', path: p
          }));
          light.appendChild(svgEl('ellipse', {
            rx: supplyCfg.pr, ry: 2.2, fill: supplyColor, opacity: supplyCfg.o
          }));
          svg.appendChild(light);
        }
      });
    }

    /* 输卵管 */
    var FG = fimbriaGeom(geom.ovL, 14, 5);
    var apexR = FG ? [360 - FG.apex[0], FG.apex[1]] : null;
    var tubeLd = FG ? pathEndTo(geom.tubeL, FG.apex) : geom.tubeL;
    var tubeRd = FG ? pathEndTo(geom.tubeR, apexR) : geom.tubeR;
    var tubes = svgEl('g', { fill: 'none', 'stroke-linejoin': 'miter' });
    [tubeLd, tubeRd].forEach(function (d) {
      tubes.appendChild(svgEl('path', { d: d, stroke: '#c05a7a', 'stroke-width': 8 }));
    });
    [tubeLd, tubeRd].forEach(function (d) {
      tubes.appendChild(svgEl('path', { d: d, stroke: '#1e0c15', 'stroke-width': 2.6 }));
    });
    svg.appendChild(tubes);
    /* 伞：两边与卵巢上边平行、留 5px 空隙；右侧镜像左侧 */
    if (FG) {
      var fimb = svgEl('g', { stroke: '#c05a7a', 'stroke-width': 1.3 });
      [[FG.apex, FG.e1], [FG.apex, FG.e2]].forEach(function (seg) {
        fimb.appendChild(svgEl('path', {
          d: 'M' + seg[0][0].toFixed(2) + ',' + seg[0][1].toFixed(2) +
            ' L' + seg[1][0].toFixed(2) + ',' + seg[1][1].toFixed(2)
        }));
      });
      [[FG.apex, FG.e1], [FG.apex, FG.e2]].forEach(function (seg) {
        fimb.appendChild(svgEl('path', {
          d: 'M' + (360 - seg[0][0]).toFixed(2) + ',' + seg[0][1].toFixed(2) +
            ' L' + (360 - seg[1][0]).toFixed(2) + ',' + seg[1][1].toFixed(2)
        }));
      });
      svg.appendChild(fimb);
    }

    /* 外皮 */
    svg.appendChild(svgEl('path', {
      d: geom.outer, fill: '#471a2e', stroke: '#e27a9f',
      'stroke-width': 2.2, 'stroke-linejoin': 'round'
    }));

    /* 袋底 + 独立液面（0.83.4：未觉醒不画） */
    if (s.awakened) {
    ['L', 'R'].forEach(function (side) {
      var base = svgEl('path', {
        d: side === 'L' ? geom.sacL : geom.sacR, fill: '#45203a', stroke: '#b8557f',
        'stroke-width': 1.8, 'stroke-linejoin': 'round', 'data-role': 'sac-base', 'data-sac': side
      });
      if (onSelect) {
        base.style.cursor = 'pointer';
        bindClick(base, function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          onSelect(side, null, ev && ev.currentTarget);
        });
      }
      svg.appendChild(base);
    });
    drawBagLiquid(svg, defs, s, 'L', geom, uid, onSelect);
    drawBagLiquid(svg, defs, s, 'R', geom, uid, onSelect);

    /* 赏味袋 */
    var tasteBase = svgEl('path', {
      d: geom.taste, fill: '#3b2a18', stroke: '#c9a04b',
      'stroke-width': 1.8, 'stroke-linejoin': 'round', 'data-role': 'taste-base'
    });
    if (onSelect) {
      tasteBase.style.cursor = 'pointer';
      bindClick(tasteBase, function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        onSelect('T', null, ev && ev.currentTarget);
      });
    }
    svg.appendChild(tasteBase);
    drawTasteLiquid(svg, defs, s, geom, uid, onSelect);
    }

    /* 宫腔填充（先铺底，滋补袋画在腔内、轮廓压在上面）
     * 0.76.0：宫腔本体可点 → 打开下方丹药侧栏（'W'）。 */
    var wombFill = svgEl('path', {
      d: 'M134,124 L226,124 L192,232 L168,232 Z', fill: '#2a1020', stroke: 'none',
      'data-role': 'womb-fill'
    });
    if (onSelect) {
      wombFill.style.cursor = 'pointer';
      bindClick(wombFill, function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        onSelect('W', null, ev && ev.currentTarget);
      });
    }
    svg.appendChild(wombFill);

    /* 0.76.0：宫腔 · 存丹药雾（C 方案）：只在「可点击区域」显示
     * = 宫腔梯形 - 滋补袋 12 边 - 肉鼎三角 - 两套管子 - 缺口。
     * 5 档按丹药数取：1–20 / 21–40 / 41–60 / 61–80 / 81–100。 */
    (function drawPillMist() {
      var count = pillList(s).length;
      if (count <= 0) return;
      var tier = Math.min(5, Math.ceil(count / 20));
      var t = tier / 5;
      var gradId = uid + '-pmsg';
      var grad = svgEl('radialGradient', { id: gradId, cx: '50%', cy: '50%', r: '55%' });
      grad.appendChild(svgEl('stop', { offset: '0', 'stop-color': '#ffb0d4', 'stop-opacity': '.9' }));
      grad.appendChild(svgEl('stop', { offset: '.55', 'stop-color': '#c8558c', 'stop-opacity': '.4' }));
      grad.appendChild(svgEl('stop', { offset: '1', 'stop-color': '#7a2f57', 'stop-opacity': '0' }));
      defs.appendChild(grad);

      var maskId = uid + '-pmsk';
      var mask = svgEl('mask', {
        id: maskId, maskUnits: 'userSpaceOnUse', maskContentUnits: 'userSpaceOnUse',
        x: '120', y: '110', width: '120', height: '140'
      });
      mask.appendChild(svgEl('path', { d: 'M134,124 L226,124 L192,232 L168,232 Z', fill: '#fff' }));
      mask.appendChild(svgEl('path', { d: NOURISH_BAG, fill: '#000', stroke: '#000', 'stroke-width': 2 }));
      mask.appendChild(svgEl('path', { d: 'M168.5,186.25 L191.5,186.25 L180,206.17 Z', fill: '#000', stroke: '#000', 'stroke-width': 2 }));
      [NOURISH_TUBE_L_CAUL, NOURISH_TUBE_R_CAUL, NOURISH_TUBE_L, NOURISH_TUBE_R,
        CAUL_TUBE_D, CAUL_TUBE_D_R].forEach(function (dd) {
        mask.appendChild(svgEl('path', { d: dd, fill: 'none', stroke: '#000', 'stroke-width': 6.5 }));
      });
      [[156.05, 136.4], [202.25, 136.4]].forEach(function (r) {
        mask.appendChild(svgEl('rect', { x: r[0], y: r[1], width: 1.7, height: 8.8, fill: '#000' }));
      });
      defs.appendChild(mask);

      var g = svgEl('g', { mask: 'url(#' + maskId + ')', 'pointer-events': 'none' });
      var base = 0.30 + 0.62 * t;
      var rect = svgEl('rect', {
        x: 120, y: 110, width: 120, height: 140,
        fill: 'url(#' + gradId + ')', opacity: base.toFixed(2)
      });
      rect.appendChild(svgEl('animate', {
        attributeName: 'opacity',
        values: base.toFixed(2) + ';' + (base + 0.12).toFixed(2) + ';' + base.toFixed(2),
        dur: '3.2s', repeatCount: 'indefinite'
      }));
      g.appendChild(rect);

      var edgeOp = 0.20 + 0.55 * t;
      var edge = svgEl('path', {
        d: 'M134,124 L226,124 L192,232 L168,232 Z', fill: 'none',
        stroke: '#ffb0d4', 'stroke-width': (1.2 + 2.2 * t).toFixed(2), opacity: edgeOp.toFixed(2)
      });
      edge.appendChild(svgEl('animate', {
        attributeName: 'opacity',
        values: edgeOp.toFixed(2) + ';' + (edgeOp + 0.15).toFixed(2) + ';' + edgeOp.toFixed(2),
        dur: '2.6s', repeatCount: 'indefinite'
      }));
      g.appendChild(edge);

      var n = Math.round(20 + 80 * t);
      for (var i = 0; i < n; i++) {
        var x = 136 + (i * 53) % 88;
        var y = 128 + (i * 37) % 100;
        var op = 0.45 + 0.50 * t;
        var dur = (2.4 + (i % 4) * 0.8).toFixed(1);
        var dx = ((i % 5) - 2) * 1.6;
        var dy = -3 - (i % 3) * 2;
        var dot = svgEl('circle', {
          cx: x, cy: y, r: (0.8 + (i % 3) * 0.55).toFixed(1),
          fill: '#ffe9f2', opacity: op.toFixed(2)
        });
        dot.appendChild(svgEl('animate', {
          attributeName: 'opacity', values: op.toFixed(2) + ';0.12;' + op.toFixed(2),
          dur: dur + 's', repeatCount: 'indefinite'
        }));
        dot.appendChild(svgEl('animateTransform', {
          attributeName: 'transform', type: 'translate',
          values: '0 0;' + dx + ' ' + dy + ';0 0',
          dur: (Number(dur) + 1.3).toFixed(1) + 's', repeatCount: 'indefinite'
        }));
        g.appendChild(dot);
      }
      svg.appendChild(g);
    })();

    /* 滋补袋：宫腔内新器官；未解锁时只留虚线轮廓 */
    var wombClipId = uid + '-womb';
    var wombClip = svgEl('clipPath', { id: wombClipId });
    wombClip.appendChild(svgEl('path', { d: 'M134,124 L226,124 L192,232 L168,232 Z' }));
    defs.appendChild(wombClip);
    /* 肉鼎接管：画在滋补袋之前，所以在滋补袋管（青管）下层 */
    if (s.cauldron && s.cauldron.unlocked) {
      var cTubeG = svgEl('g', { 'clip-path': 'url(#' + wombClipId + ')',
        'data-role': 'cauldron-tubes' });
      [CAUL_TUBE_D, CAUL_TUBE_D_R].forEach(function (dd) {
        cTubeG.appendChild(svgEl('path', { d: dd, fill: 'none', stroke: '#86c9a4',
          'stroke-width': 5.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'butt' }));
        cTubeG.appendChild(svgEl('path', { d: dd, fill: 'none', stroke: '#0f231b',
          'stroke-width': 1.7, 'stroke-linejoin': 'round', 'stroke-linecap': 'butt' }));
      });
      svg.appendChild(cTubeG);
    }
    var nourishGroup = svgEl('g', { 'clip-path': 'url(#' + wombClipId + ')' });
    svg.appendChild(nourishGroup);
    drawNourishBag(nourishGroup, defs, s, uid, onSelect);

    /* 宫腔 / 宫颈 / 阴道 */
    svg.appendChild(svgEl('path', {
      d: 'M168,232 L134,124 L226,124 L192,232', fill: 'none',
      stroke: '#b83066', 'stroke-width': 1.6, 'stroke-linejoin': 'round'
    }));

    /* 第二定版（20:13 版）= 第一定版（28.11°/44.41° 两管叠压）
     * + 分岔口的等边三角楔块（A-B 为底、顶点朝左上，下半金、上半青），左右镜像。 */
    if (s.cauldron && s.cauldron.unlocked) {
      var AXw = 36.26 * Math.PI / 180;
      var axw = [Math.cos(AXw), Math.sin(AXw)], pxw = [-axw[1], axw[0]];
      var v2w = [148.79, 134.85];
      var cPathW = function (arr) {
        return 'M' + arr.map(function (q) { return q[0].toFixed(2) + ',' + q[1].toFixed(2); }).join(' L') + ' Z';
      };
      /* 楔块：底边 A-B 在分岔线上偏 0.4，边长 3.50，顶点朝左上 */
      var cutW2 = [v2w[0] + axw[0] * 0.4, v2w[1] + axw[1] * 0.4];
      var p11 = [cutW2[0] + 1.75 * pxw[0], cutW2[1] + 1.75 * pxw[1]];
      var p12 = [cutW2[0] - 1.75 * pxw[0], cutW2[1] - 1.75 * pxw[1]];
    }

    svg.appendChild(svgEl('path', {
      d: 'M168,232 L192,232 L192,278 L168,278 Z', fill: '#361426', stroke: 'none'
    }));
    svg.appendChild(svgEl('path', {
      d: 'M168,232 L168,278 L192,278 L192,232', fill: 'none',
      stroke: '#a83a62', 'stroke-width': 1.4, 'stroke-linejoin': 'round'
    }));
    var cerv = svgEl('g', { stroke: '#8a3a5e', 'stroke-width': 1.2 });
    [242,252,262,272].forEach(function (y) {
      cerv.appendChild(svgEl('path', { d: 'M169,' + y + ' L191,' + y }));
    });
    svg.appendChild(cerv);
    var gate = svgEl('g', { stroke: '#ffb86b', 'stroke-width': 4.2, 'stroke-linecap': 'butt' });
    gate.appendChild(svgEl('path', { d: 'M164,250 L175,232 M196,250 L185,232' }));
    svg.appendChild(gate);
    svg.appendChild(svgEl('path', {
      d: 'M164,278 L196,278 L200,326 L180,336 L160,326 Z',
      fill: '#321422', stroke: '#9c2a52', 'stroke-width': 1.6
    }));
    var vag = svgEl('g', { stroke: '#6c2038', 'stroke-width': 1.1 });
    [292,306,320].forEach(function (y) {
      vag.appendChild(svgEl('path', { d: 'M162,' + y + ' L198,' + y }));
    });
    svg.appendChild(vag);

    /* 0.75.0：宫颈口 → 阴道 = 主角爱液。光脉：细光线，4 档只差数量。 */
    var pvLevel = pcNectarLevelOf(s);
    if (pvLevel) {
      var pvClipId = uid + '-pcv';
      var pvClip = svgEl('clipPath', { id: pvClipId });
      pvClip.appendChild(svgEl('path', { d: PC_NECTAR_REGION }));
      defs.appendChild(pvClip);
      var pvFx = svgEl('g', {
        'clip-path': 'url(#' + pvClipId + ')', 'pointer-events': 'none',
        'data-role': 'pc-nectar-fx', 'data-level': String(pvLevel)
      });
      var pvCount = [0, 2, 4, 6, 9][pvLevel];
      for (var pvi = 0; pvi < pvCount; pvi++) {
        /* 起点随机；宫颈 / 阴道两段内，竖直向上，落点也留在段内 */
        var pvCervix = Math.random() < 0.45;
        var pvX, pvY1, pvY2;
        if (pvCervix) {
          pvX = 170 + Math.random() * 20;
          pvY1 = 236 + Math.random() * 18;
          pvY2 = Math.min(273, pvY1 + 14 + Math.random() * 24);
          if (pvY2 - pvY1 < 12) pvY2 = pvY1 + 12;
        } else {
          pvX = 166 + Math.random() * 28;
          pvY1 = 284 + Math.random() * 18;
          pvY2 = Math.min(321, pvY1 + 16 + Math.random() * 24);
          if (pvY2 - pvY1 < 12) pvY2 = pvY1 + 12;
        }
        var pvLine = svgEl('path', {
          d: 'M' + pvX.toFixed(1) + ',' + pvY1.toFixed(1) +
            ' L' + pvX.toFixed(1) + ',' + pvY2.toFixed(1),
          fill: 'none', stroke: '#f0e6ff', 'stroke-width': '1.2',
          'stroke-linecap': 'round', opacity: '0.85', class: 'ccc-pc-flow'
        });
        pvLine.style.animationDelay = (Math.random() * 1.2).toFixed(2) + 's';
        pvFx.appendChild(pvLine);
      }
      svg.appendChild(pvFx);
    }

    var pvHit = svgEl('path', {
      d: PC_NECTAR_REGION, fill: 'rgba(0,0,0,0)', stroke: 'none',
      'pointer-events': 'all', 'data-role': 'pc-nectar-hit'
    });
    if (onSelect) {
      pvHit.style.cursor = 'pointer';
      bindClick(pvHit, function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        onSelect('V', null, ev && ev.currentTarget);
      });
    }
    svg.appendChild(pvHit);

    /* 卵巢 / 光 / 内菱形 */
    var ox = stage === 3 ? 44 : (stage === 2 ? 50 : 48);
    var oxr = stage === 3 ? 316 : (stage === 2 ? 310 : 312);
    var auraSize = [0,0,2,5,8][level] || 0;
    var auraOp = [0,.20,.36,.52,.72][level] || 0;
    if (level) {
      var auras = svgEl('g', { class: 'ccc-aura', fill: '#a855f7' });
      auras.appendChild(svgEl('path', {
        d: 'M' + ox + ',' + (geom.oy - 26 - auraSize) + ' L' + (ox + 26 + auraSize) + ',' + geom.oy +
          ' L' + ox + ',' + (geom.oy + 26 + auraSize) + ' L' + (ox - 26 - auraSize) + ',' + geom.oy + ' Z',
        filter: 'url(#' + glowId + ')',
        opacity: auraOp
      }));
      auras.appendChild(svgEl('path', {
        d: 'M' + oxr + ',' + (geom.oy - 26 - auraSize) + ' L' + (oxr + 26 + auraSize) + ',' + geom.oy +
          ' L' + oxr + ',' + (geom.oy + 26 + auraSize) + ' L' + (oxr - 26 - auraSize) + ',' + geom.oy + ' Z',
        filter: 'url(#' + glowId + ')',
        opacity: auraOp
      }));
      svg.appendChild(auras);
    }
    drawOvaryLiquid(svg, defs, s, 'L', geom, uid);
    drawOvaryLiquid(svg, defs, s, 'R', geom, uid);
    var ovStroke = [ '#a98aa0','#e9d5ff','#d8b4fe','#c084fc','#a855f7' ][level] || '#a98aa0';
    svg.appendChild(svgEl('path', {
      d: geom.ovL, fill: 'none', stroke: ovStroke,
      'stroke-width': level === 4 ? 2.2 : 1.7
    }));
    svg.appendChild(svgEl('path', {
      d: geom.ovR, fill: 'none', stroke: ovStroke,
      'stroke-width': level === 4 ? 2.2 : 1.7
    }));
    if (level) {
      var isz = [0,4,5,7,9][level], icol = ['','#e9d5ff','#d8b4fe','#c084fc','#a855f7'][level];
      var icore = level >= 3 ? '#ffffff' : '#f5efff';
      var coreClipId = uid + '-coreClip';
      var coreClip = svgEl('clipPath', { id: coreClipId });
      coreClip.appendChild(svgEl('path', { d: geom.ovL }));
      coreClip.appendChild(svgEl('path', { d: geom.ovR }));
      defs.appendChild(coreClip);
      var core = svgEl('g', { class: 'ccc-core', 'clip-path': 'url(#' + coreClipId + ')' });
      [[ox, geom.oy], [oxr, geom.oy]].forEach(function (c) {
        core.appendChild(svgEl('path', {
          d: 'M' + c[0] + ',' + (c[1] - isz) + ' L' + (c[0] + isz) + ',' + c[1] +
            ' L' + c[0] + ',' + (c[1] + isz) + ' L' + (c[0] - isz) + ',' + c[1] + ' Z',
          fill: icol
        }));
        core.appendChild(svgEl('path', {
          d: 'M' + c[0] + ',' + (c[1] - Math.max(2, isz - 3)) + ' L' +
            (c[0] + Math.max(2, isz - 3)) + ',' + c[1] + ' L' + c[0] + ',' +
            (c[1] + Math.max(2, isz - 3)) + ' L' + (c[0] - Math.max(2, isz - 3)) + ',' + c[1] + ' Z',
          fill: icore
        }));
      });
      svg.appendChild(core);

      var parts = OV_PART[level] || [];
      parts.forEach(function (p, i) {
        var x = ox + (p[0] - 48), y = geom.oy + (p[1] - 170);
        var xr = oxr + ((360 - p[0]) - 312);
        var dot = svgEl('g', { class: 'ccc-ov-p' });
        dot.appendChild(svgEl('path', {
          d: 'M' + x + ',' + (y - 3) + ' L' + (x + 3) + ',' + y + ' L' + x + ',' + (y + 3) +
            ' L' + (x - 3) + ',' + y + ' Z',
          fill: level === 2 ? '#d8b4fe' : level === 3 ? '#c084fc' : '#e9d5ff'
        }));
        dot.appendChild(svgEl('path', {
          d: 'M' + xr + ',' + (y - 3) + ' L' + (xr + 3) + ',' + y + ' L' + xr + ',' + (y + 3) +
            ' L' + (xr - 3) + ',' + y + ' Z',
          fill: level === 2 ? '#d8b4fe' : level === 3 ? '#c084fc' : '#e9d5ff'
        }));
        svg.appendChild(dot);
      });
    }

    /* 卵巢内部菱形只做原地脉冲；卵巢 → 宫腔的输送菱形仍保留。 */
    if (level === 4) {
      [geom.flowL, geom.flowR].forEach(function (p) {
        [0, 1.2, 2.4].forEach(function (begin) {
          var g = svgEl('g');
          var anim = svgEl('animateMotion', {
            dur: '3s', repeatCount: 'indefinite', begin: begin + 's', path: p
          });
          g.appendChild(anim);
          g.appendChild(svgEl('path', {
            d: 'M0,-4 L4,0 L0,4 L-4,0 Z', fill: '#f0e6ff',
            stroke: '#c084fc', 'stroke-width': .8
          }));
          svg.appendChild(g);
        });
      });
    }

    /* 持续 tag 生效特效：每容器只认一个人；他的人特效全部生效。
       同一容器最多同时画两种，超过两种每 4 秒轮播（只换显示，数值都在算）。 */
    (function () {
      var locs = activeTagLocations(s);
      var containers = [
        { tags: locs.bagL, path: geom.sacL },
        { tags: locs.bagR, path: geom.sacR },
        { tags: locs.taste, path: geom.taste },
        { tags: locs.ovL, path: geom.ovL },
        { tags: locs.ovR, path: geom.ovR },
        { tags: locs.nbag, path: NOURISH_BAG }
      ];
      var needCarousel = containers.some(function (c) { return c.tags.length > 2; });

      function renderFx(offset) {
        var g = svgEl('g', { 'pointer-events': 'none' });
        svg.appendChild(g);
        containers.forEach(function (c) {
          if (!c.tags.length) return;
          var show = c.tags.length <= 2
            ? c.tags
            : [c.tags[offset % c.tags.length], c.tags[(offset + 1) % c.tags.length]];
          show.forEach(function (name, i) {
            var fx = TAG_FX[name];
            if (fx) drawTagFx(g, defs, c.path, fx.kind, fx.c, i, show.length);
          });
        });
        return g;
      }

      var g0 = renderFx(0);
      if (needCarousel && typeof setInterval === 'function') {
        var off = 0;
        fxTimer = setInterval(function () {
          off += 2;
          try {
            if (g0 && g0.parentNode && g0.parentNode.removeChild) g0.parentNode.removeChild(g0);
            g0 = renderFx(off);
          } catch (e) { clearFxTimer(); }
        }, 4000);
      }
    })();

    /* 卵巢点击层：放在最上面，避免被高 stage 外皮/侧叶挡住。 */
    var ovaryHit = svgEl('g', { class: 'ccc-ovary-hit' });
    [['L', geom.ovL], ['R', geom.ovR]].forEach(function (item) {
      var hp = svgEl('path', {
        d: item[1], fill: 'rgba(0,0,0,0)', stroke: 'none',
        'pointer-events': 'all', 'data-role': 'ovary-hit', 'data-side': item[0]
      });
      if (onSelect) {
        hp.style.cursor = 'pointer';
        bindClick(hp, function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          onSelect('OV' + item[0], null, ev && ev.currentTarget);
        });
      }
      ovaryHit.appendChild(hp);
    });
    svg.appendChild(ovaryHit);

    /* 0.53.0：宫腔外皮最后再画一遍，压住穿墙的管子（和预览一致）。 */
    svg.appendChild(svgEl('path', {
      d: 'M168,232 L134,124 L226,124 L192,232', fill: 'none',
      stroke: '#b83066', 'stroke-width': 1.6, 'stroke-linejoin': 'round',
      'data-role': 'womb-skin'
    }));

    /* 0.64.0：严格按 v10 档案 —— 三角与管腔缺口都画在宫腔外皮之后 */
    if (s.cauldron && s.cauldron.unlocked) {
      var triG = svgEl('g', { 'data-role': 'cauldron-triangle' });
      var TRI_D = 'M168.5,186.25 L191.5,186.25 L180,206.17 Z';
      /* 空鼎的腔色底 */
      triG.appendChild(svgEl('path', { d: TRI_D, fill: '#0f231b', stroke: 'none' }));
      /* 内容物：和储精袋同一套液体渐变，裁成三角 */
      var caulLiq = drawCauldronLiquid(svg, defs, s, uid);
      if (caulLiq) triG.appendChild(caulLiq);
      var triBody = svgEl('path', {
        d: 'M168.5,186.25 L191.5,186.25 L180,206.17 Z',
        fill: 'none', stroke: '#5f9e7e', 'stroke-width': 1.9, 'stroke-linejoin': 'miter',
        'data-role': 'meat-cauldron-body'
      });
      if (onSelect) {
        triBody.style.cursor = 'pointer';
        bindClick(triBody, function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          onSelect('C', null, ev && ev.currentTarget);
        });
      }
      triG.appendChild(triBody);
      /* 0.66.0：三角描边只有 1.9 宽，内部原先点不到；补一层透明热区。 */
      var triHit = svgEl('path', {
        d: TRI_D, fill: 'rgba(0,0,0,0)', stroke: 'none',
        'pointer-events': 'all', 'data-role': 'cauldron-hit'
      });
      if (onSelect) {
        triHit.style.cursor = 'pointer';
        bindClick(triHit, function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          onSelect('C', null, ev && ev.currentTarget);
        });
      }
      triG.appendChild(triHit);
      svg.appendChild(triG);
      /* 0.64.0：在滋补袋管上开缺口 —— 缺口露出的颜色是肉鼎管腔色 #0f231b，
       * 等于「肉鼎管的腔从蓝管里穿出来」。宽 1.7（和管腔同宽），高 5.9（横跨蓝管管身）。
       */
      var notchG = svgEl('g', { 'data-role': 'cauldron-notch' });
      [156.05, 202.25].forEach(function (nx) {
        notchG.appendChild(svgEl('rect', {
          x: nx, y: 136.4, width: 1.7, height: 8.8, fill: '#0f231b'
        }));
      });
      svg.appendChild(notchG);

    }

  /* ===== 0.64.0 触发型特效 =====
   * 滋补袋：滋养 buff 生效期间 → 12 边形轮廓向外扩 3 的脉冲 + 水滴粒子顺青管流向宫腔角
   * 肉鼎：炼制任务进行中 → 三角轮廓向内收的脉冲 + 棱形粒子从接口流到鼎
   * 全部 pointer-events:none，画在最上层。
   */
  var FX_BAG_POLY = 'M168.5,139.5 L191.5,139.5 L195.4,146.5 L199,155 L199,169 ' +
    'L195.4,177.5 L191.5,184.5 L168.5,184.5 L164.6,177.5 L161,169 L161,155 L164.6,146.5 Z';
  var FX_TRI = 'M168.5,186.25 L191.5,186.25 L180,206.17 Z';
  var FX_TRI_IN = 'M170.08,187.18 L189.92,187.18 L180,204.03 Z';
  var FX_DROP = 'M1.5,0 C0.6,0.85 -0.2,1.05 -1.2,0 C-0.2,-1.05 0.6,-0.85 1.5,0 Z';
  var FX_SHARD = 'M1.5,0 L0,0.62 L-1.2,0 L0,-0.62 Z';

  function fxRnd(seed) {
    var x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function fxParticles(pathD, shapeD, fill, count, durMin, durMax, seedBase) {
    var box = svgEl('g', {});
    for (var i = 0; i < count; i++) {
      var r1 = fxRnd(seedBase + i * 3.1), r2 = fxRnd(seedBase + i * 7.7), r3 = fxRnd(seedBase + i * 11.3);
      var dur = durMin + (durMax - durMin) * r1;
      /* 粒子必须塞进 1.7 宽的管腔里：半高 1.05×size ≤ 0.85 */
      var size = 0.40 + 0.22 * r2;
      var jit = (r3 - 0.5) * 0.5;
      var wrap = svgEl('g', {});
      wrap.appendChild(svgEl('animateMotion', {
        dur: dur.toFixed(2) + 's',
        begin: (r2 * 1.4).toFixed(2) + 's',
        repeatCount: 'indefinite',
        rotate: 'auto',
        path: pathD
      }));
      var inner = svgEl('g', { transform: 'translate(0,' + jit.toFixed(2) + ')' });
      inner.appendChild(svgEl('path', {
        d: shapeD, fill: fill, transform: 'scale(' + size.toFixed(2) + ')'
      }));
      wrap.appendChild(inner);
      box.appendChild(wrap);
    }
    return box;
  }

  function organFxGroup(s, wombClip) {
    var g = svgEl('g', { 'data-role': 'organ-fx', 'pointer-events': 'none' });
    var on = [];
    var bagOn = false;
    try {
      bagOn = (s.partBuffs || []).some(function (b) { return b && b.until > gameHours(); });
    } catch (e) { bagOn = false; }
    var cauOn = !!(s.cauldron && s.cauldron.job);

    if (bagOn) {
      on.push('bag');
      [0, 0.8].forEach(function (d) {
        var ring = svgEl('path', {
          d: FX_BAG_POLY, fill: 'none', stroke: '#9fd4e8', 'stroke-width': '0.2', opacity: '0'
        });
        ring.appendChild(svgEl('animate', {
          attributeName: 'stroke-width', values: '0.2;6', dur: '1.6s',
          begin: d + 's', repeatCount: 'indefinite'
        }));
        ring.appendChild(svgEl('animate', {
          attributeName: 'opacity', values: '.8;0', dur: '1.6s',
          begin: d + 's', repeatCount: 'indefinite'
        }));
        g.appendChild(ring);
      });
      /* 水滴裁到宫腔范围内，只在管腔里跑。
       * 肉鼎解锁后管子内收成 NOURISH_TUBE_*_CAUL（M134,124 L167.24,141.76），
       * 粒子必须跟着那条线走（两端各内收 2 单位）。
       */
      var cad = !!(s.cauldron && s.cauldron.unlocked);
      var dL = cad ? 'M165.5,140.8 L135.8,124.9' : 'M164.6,146.5 L136.1,125.6';
      var dR = cad ? 'M194.5,140.8 L224.2,124.9' : 'M195.4,146.5 L223.9,125.6';
      var dropG = svgEl('g', wombClip ? { 'clip-path': 'url(#' + wombClip + ')' } : {});
      dropG.appendChild(fxParticles(dL, FX_DROP, '#e6f4fb', 5, 0.9, 1.6, 1));
      dropG.appendChild(fxParticles(dR, FX_DROP, '#e6f4fb', 5, 0.9, 1.6, 9));
      g.appendChild(dropG);
    }

    if (cauOn) {
      on.push('cauldron');
      [0, 0.8].forEach(function (d) {
        var ring = svgEl('path', {
          d: FX_TRI, fill: 'none', stroke: '#7fe3b0', 'stroke-width': '0.2', opacity: '0'
        });
        ring.appendChild(svgEl('animate', {
          attributeName: 'stroke-width', values: '0.2;6', dur: '1.6s',
          begin: d + 's', repeatCount: 'indefinite'
        }));
        ring.appendChild(svgEl('animate', {
          attributeName: 'opacity', values: '.8;0', dur: '1.6s',
          begin: d + 's', repeatCount: 'indefinite'
        }));
        g.appendChild(ring);
      });
      g.appendChild(fxParticles(CAUL_TUBE_D, FX_SHARD, '#d8fff0', 5, 0.8, 1.4, 4));
      g.appendChild(fxParticles(CAUL_TUBE_D_R, FX_SHARD, '#d8fff0', 5, 0.8, 1.4, 12));
    }

    g.setAttribute('data-fx', on.join(' '));
    return on.length ? g : null;
  }

    var fxG = organFxGroup(s, wombClipId);
    if (fxG) svg.appendChild(fxG);

    wrap.appendChild(svg);
    return { wrap: wrap, svg: svg };
  }

//__U400 ratioQuote__
  function ratioQuote(pct) {
    if (pct >= 99.95) return '整袋只有他一个人，挤得袋口发胀，全是他的味道。';
    if (pct >= 50) return '袋里大半都是他。稍微一动，里面晃的都是他留下的。';
    if (pct >= 20) return '袋里有一部分是他的，混在别人中间，也分得出来。';
    if (pct >= 10) return '他的精液只占了小半角，可你偏偏记得那一点。';
    return '袋里几乎没剩下他的东西，薄薄一层，连味道都淡。';
  }

//__U401 sideTag__
  function sideTag(text, cls) {
    var t = document.createElement('span');
    t.className = 'ccc-side-tag' + (cls ? ' ' + cls : '');
    t.textContent = text;
    return t;
  }

//__U402 renderWombSide__
  function renderWombSide(host, s) {
    var head = document.createElement('div');
    head.className = 'ccc-side-head';
    head.appendChild(makeSpan('宫腔 · 丹药', 'ccc-side-name'));
    head.appendChild(makeSpan(pillList(s).length + ' / ' + PILL_CAP + ' 颗', 'ccc-side-cap'));
    head.appendChild(makeButton('收起', function () {
      S._organSide = null;
      S._organFocus = null;
      refreshPanel();
    }));
    host.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'ccc-pill-grid';
    var groups = pillGroups(s);
    if (!groups.length) {
      grid.appendChild(makeNote('还没有丹药。肉鼎炼化 / 炼丹会产出丹药。'));
      host.appendChild(grid);
      return;
    }
    var live = pillList(s);
    var packedId = (s.pillPacked && live.some(function (p) { return p.id === s.pillPacked; }))
      ? s.pillPacked : null;
    groups.forEach(function (g) {
      var card = document.createElement('div');
      var hasPacked = !!packedId && g.ids.indexOf(packedId) >= 0;
      card.className = 'ccc-pill-card' + (hasPacked ? ' ccc-pill-packed' : '');

      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'ccc-pill-diamond');
      svg.setAttribute('viewBox', '0 0 120 120');
      var poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      poly.setAttribute('points', '60,3 117,60 60,117 3,60');
      svg.appendChild(poly);
      var txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      txt.setAttribute('x', '60');
      txt.setAttribute('y', '60');
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('dominant-baseline', 'middle');
      txt.textContent = g.name;
      svg.appendChild(txt);
      card.appendChild(svg);
      card.appendChild(makeSpan('×' + g.n, 'ccc-pill-count'));

      var acts = document.createElement('div');
      acts.className = 'ccc-pill-actions';
      var packBtn = makeButton(hasPacked ? '已包装' : '包装起来', function () {
        if (hasPacked) {
          s.pillPacked = null;
        } else if (packedId) {
          log('已经包装了一枚，先送出去。');
          return;
        } else {
          s.pillPacked = g.ids[0];
        }
        refreshPanel();
      }, 'pill:pack:' + g.cat + ':' + g.name);
      if (!hasPacked && packedId) {
        packBtn.disabled = true;
        packBtn.classList.add('ccc-btn-disabled');
        packBtn.title = '已经包装了一枚，先送出去';
      }
      acts.appendChild(packBtn);

      var useBtn = makeButton('使用', function () {
        if (g.use === 'male') { log('男用丹：主角吃不了。'); return; }
        if (eatPill(g.ids[0])) refreshPanel();
      }, 'pill:use:' + g.cat + ':' + g.name);
      if (g.use === 'male') {
        useBtn.disabled = true;
        useBtn.classList.add('ccc-btn-disabled');
        useBtn.title = '男用丹：主角吃不了';
      }
      acts.appendChild(useBtn);
      card.appendChild(acts);
      grid.appendChild(card);
    });
    host.appendChild(grid);
  }

//__U403 openSide__
  function openSide(host, side, s, onDonor) {
    if (!host) return;
    clearCauldronLockTimer();
    host.innerHTML = '';
    host.style.display = 'block';
    if (side === 'W') { renderWombSide(host, s); return; }
    var isOv = side === 'OVL' || side === 'OVR';
    var ovSide = isOv ? side.slice(2) : null;
    var isPc = side === 'V';
    var pcCols = ['#b48cff', '#f4ecff'];
    var entries = isPc
      ? ((Number(s.pcNectar.cur) || 0) > 0 ? [{ donor: '主角', ml: s.pcNectar.cur, flavor: null }] : [])
      : (isOv ? ((s.ovaries[ovSide] || {}).donors || []) :
        (side === 'T' ? (s.taste.pool || []) :
          (side === 'N' ? (s.nourishBag.pool || []) : ((s.bags[side] || {}).donors || []))));
    var cap = isPc ? s.pcNectar.cap :
      (isOv ? ovaryCapOf(s) : (side === 'T' ? s.taste.cap : (side === 'N' ? nourishBagCapOf(s) : bagCapOf(s))));
    var name = isPc ? '宫颈 · 阴道' :
      (isOv ? (ovSide === 'L' ? '左卵巢' : '右卵巢') :
        (side === 'T' ? '赏味袋' : (side === 'N' ? '滋补袋' : (side === 'L' ? '左袋 · 储精袋' : '右袋 · 储精袋'))));
    var blocks = groupDonors(entries).slice().sort(function (a, b) { return (b.ml || 0) - (a.ml || 0); });
    var total = blocks.reduce(function (a, b) { return a + (Number(b.ml) || 0); }, 0);

    var head = document.createElement('div');
    head.className = 'ccc-side-head';
    head.appendChild(makeSpan(name, 'ccc-side-name'));
    head.appendChild(makeSpan(total.toFixed(1) + ' / ' + cap + ' ml', 'ccc-side-cap'));
    head.appendChild(makeButton('收起', function () {
      S._organSide = null;
      S._organFocus = null;
      refreshPanel();
    }));
    host.appendChild(head);

    var wrap = document.createElement('div');
    wrap.className = 'ccc-side';
    var tube = document.createElement('div');
    tube.className = 'ccc-side-tube';
    var rows = document.createElement('div');
    rows.className = 'ccc-side-rows';
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ccc-side-links');
    wrap.appendChild(tube);
    wrap.appendChild(rows);
    wrap.appendChild(svg);
    host.appendChild(wrap);

    var H = 340;
    var heights = blocks.map(function (b) { return Math.max(3, ((Number(b.ml) || 0) / Math.max(1, cap)) * H); });
    var totalH = Math.min(H, heights.reduce(function (a, b) { return a + b; }, 0));
    var used = 0;
    blocks.forEach(function (b, i) {
      var h = heights[i];
      var cols = isPc ? pcCols : flavorLiquidColors(b.flavor);
      var seg = document.createElement('div');
      seg.className = 'ccc-side-seg';
      seg.style.top = (H - totalH + used) + 'px';
      seg.style.height = h + 'px';
      seg.style.background = 'linear-gradient(90deg,' + cols[0] + ',' + cols[1] + ')';
      tube.appendChild(seg);
      used += h;
    });

    if (!blocks.length) {
      rows.appendChild(makeNote('这里还空着。'));
    }
    var maxMl = blocks.length ? Math.max(0.1, Number(blocks[0].ml) || 0.1) : 1;
    blocks.forEach(function (b, i) {
      var cols = isPc ? pcCols : flavorLiquidColors(b.flavor);
      var row = document.createElement('div');
      row.className = 'ccc-side-row';
      row.setAttribute('data-ccc-key', 'side:' + side + ':' + (b.donor || ''));
      row.setAttribute('data-ccc-id', 'side:' + side + ':' + (b.donor || '') + ':' + (b.key || ''));
      var fill = document.createElement('div');
      fill.className = 'ccc-side-fill';
      fill.style.width = Math.round(((Number(b.ml) || 0) / maxMl) * 100) + '%';
      fill.style.background = 'linear-gradient(90deg,' + cols[0] + ',' + cols[1] + ')';
      row.appendChild(fill);
      var sw = document.createElement('span');
      sw.className = 'ccc-side-sw';
      sw.style.background = 'linear-gradient(135deg,' + cols[0] + ',' + cols[1] + ')';
      row.appendChild(sw);
      row.appendChild(makeSpan(b.donor || '未知', 'ccc-side-who'));
      row.appendChild(makeSpan((Number(b.ml) || 0).toFixed(1) + ' ml', 'ccc-side-ml'));
      var tags = document.createElement('span');
      tags.className = 'ccc-side-tags';
      if (isPc) tags.appendChild(sideTag('主角爱液'));
      if (b.flavor) tags.appendChild(sideTag(hasFlavorSense(s) ? b.flavor : '???'));
      if (b.bodySpecial) tags.appendChild(sideTag(hasBodySense(s) ? b.bodySpecial : '???', 'body'));
      if (b.semenSpecial) tags.appendChild(sideTag(hasSemenSense(s) ? b.semenSpecial : '???', 'semen'));
      row.appendChild(tags);
      if (onDonor) bindClick(row, function () { noteScrollAnchor(row); onDonor(side, b.donor, row, b.key); });
      rows.appendChild(row);
    });

    function draw() {
      var box = wrap.getBoundingClientRect();
      var rb = rows.getBoundingClientRect();
      svg.setAttribute('width', box.width);
      svg.setAttribute('height', box.height);
      svg.innerHTML = '';
      var segEls = tube.querySelectorAll('.ccc-side-seg');
      var rowEls = rows.querySelectorAll('.ccc-side-row');
      for (var i = 0; i < segEls.length; i++) {
        var row = rowEls[i];
        if (!row) continue;
        var rr = row.getBoundingClientRect();
        if (rr.top < rb.top - 1 || rr.bottom > rb.bottom + 1) continue;
        var ar = segEls[i].getBoundingClientRect();
        var x1 = ar.right - box.left;
        var y1 = ar.top - box.top + ar.height / 2;
        var x2 = rr.left - box.left;
        var y2 = rr.top - box.top + rr.height / 2;
        var mid = (x1 + x2) / 2;
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M' + x1 + ',' + y1 + ' C' + mid + ',' + y1 + ' ' + mid + ',' + y2 + ' ' + x2 + ',' + y2);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', 'rgba(226,122,159,0.6)');
        path.setAttribute('stroke-width', '1');
        svg.appendChild(path);
      }
    }
    rows.addEventListener('scroll', draw);
    try { requestAnimationFrame(draw); } catch (e) { }
    setTimeout(draw, 40);
  }

//__U404 LOADOUT_SLOTS__
  var LOADOUT_SLOTS = { flavor: 1, body: Infinity, fx: Infinity };

//__U405 LOADOUT_CATS__
  var LOADOUT_CATS = ['flavor', 'body', 'fx'];

//__U406 loadoutUsed__
  function loadoutUsed(s, cat) {
    if (cat === 'flavor') return s.loadout.flavor ? 1 : 0;
    return (s.loadout[cat] || []).length;
  }

//__U407 loadoutList__
  function loadoutList(s, cat) {
    if (cat === 'flavor') return s.loadout.flavor ? [s.loadout.flavor] : [];
    return (s.loadout[cat] || []).slice();
  }

//__U408 tagDescOf__
  function tagDescOf(cat, name) {
    var pools = [];
    if (cat === 'flavor') pools = [FLAVORS, NECTAR_FLAVORS];
    else if (cat === 'body') pools = [SPECIAL_TAGS, NECTAR_BODY];
    else if (cat === 'fx') pools = [NECTAR_FX];
    else if (cat === 'semen') pools = [SPECIAL_TAGS];
    for (var i = 0; i < pools.length; i++) {
      var arr = pools[i] || [];
      for (var j = 0; j < arr.length; j++) {
        if (arr[j] && arr[j].name === name) {
          if (cat === 'semen' && arr[j].type && arr[j].type !== 'semen') continue;
          return arr[j].desc || arr[j].text || '';
        }
      }
    }
    return '';
  }

//__U409 renderLoadoutPage__
  function renderLoadoutPage(root, s) {
    if (!s.loadout) s.loadout = { flavor: null, body: [], fx: [] };
    var card = document.createElement('div');
    card.className = 'ccc-card';
    card.appendChild(makeHeader('赋相'));
    card.appendChild(makeNote('每个 tag 是一张卡：点开看说明，再选装上或卸下。' +
      '风味同时只生效 1 个；体质 / 爱液效果可以无限叠。'));

    /* ---- 槽位条 ---- */
    var slotRow = document.createElement('div');
    slotRow.className = 'ccc-row';
    LOADOUT_CATS.forEach(function (cat) {
      var used = loadoutUsed(s, cat), cap = LOADOUT_SLOTS[cat];
      var box = document.createElement('div');
      box.style.cssText = 'padding:3px 10px;border:1px solid ' + (used >= cap ? '#5f9e7e' : '#3a2b44') +
        ';border-radius:999px;margin-right:8px;font-size:12px';
      box.textContent = tagCatLabel(cat) + ' ' + used + (isFinite(cap) ? ' / ' + cap : '');
      slotRow.appendChild(box);
    });
    card.appendChild(slotRow);

    /* ---- 弹层 ---- */
    var pop = document.createElement('div');
    pop.style.display = 'none';
    pop.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:99999;' +
      'display:none;align-items:center;justify-content:center';
    var popBox = document.createElement('div');
    popBox.style.cssText = 'width:min(88vw,420px);background:#1b1420;border:1px solid #4a3352;' +
      'border-radius:12px;padding:14px 16px';
    pop.appendChild(popBox);
    card.appendChild(pop);

    function closePop() { pop.style.display = 'none'; popBox.innerHTML = ''; }

    function openCard(cat, name) {
      var on = loadoutActive(cat, name);
      var learned = ((s.learned && s.learned[cat]) || []).filter(function (x) { return x.name === name; })[0];
      var cap = LOADOUT_SLOTS[cat], used = loadoutUsed(s, cat);
      popBox.innerHTML = '';
      var h = document.createElement('div');
      h.className = 'ccc-h';
      h.textContent = tagCatLabel(cat) + '「' + name + '」';
      popBox.appendChild(h);
      var meta = document.createElement('div');
      meta.className = 'ccc-note';
      meta.textContent = '来自 ' + ((learned && learned.from) || '未知') +
        '　·　槽位 ' + used + (isFinite(cap) ? ' / ' + cap : '') + (on ? '　·　当前已装' : '');
      popBox.appendChild(meta);
      var desc = document.createElement('div');
      desc.className = 'ccc-note';
      desc.style.marginTop = '6px';
      desc.textContent = '效果：' + (tagDescOf(cat, name) || '（这个 tag 还没有写说明）');
      popBox.appendChild(desc);

      var row = document.createElement('div');
      row.className = 'ccc-row';
      row.style.marginTop = '10px';
      if (on) {
        row.appendChild(makeButton('卸下', function () { closePop(); equipTag(cat, name); refreshPanel(); },
          'loadout:off:' + cat + ':' + name));
      } else if (used >= cap) {
        row.appendChild(makeSpan('槽位已满', 'ccc-note'));
      } else {
        row.appendChild(makeButton('安装', function () { closePop(); equipTag(cat, name); refreshPanel(); },
          'loadout:on:' + cat + ':' + name));
      }
      row.appendChild(makeButton('取消', function () { closePop(); }, 'loadout:cancel'));
      popBox.appendChild(row);
      roundDisplayNumbers(popBox);
      pop.style.display = 'flex';
    }

    /* ---- 卡片区：左生效 / 右已解锁 ---- */
    var cols = document.createElement('div');
    cols.style.display = 'flex';
    cols.style.gap = '18px';
    cols.style.alignItems = 'flex-start';

    function grid(parent, items) {
      var g = document.createElement('div');
      g.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
      items.forEach(function (x) {
        var on = loadoutActive(x.cat, x.name);
        var lr = ((s.learned && s.learned[x.cat]) || []).filter(function (q) {
          return q.name === x.name;
        })[0];
        var lbl = (on ? '● ' : '○ ') + x.name + (lr && lr.from ? ' · ' + lr.from : '');
        var b = makeButton(lbl, function () {
          openCard(x.cat, x.name);
        }, 'loadout:card:' + x.cat + ':' + x.name);
        b.style.cssText = 'padding:6px 10px;border-radius:10px;border:1px solid ' +
          (on ? '#5f9e7e' : '#3a2b44') + ';background:' + (on ? '#1f3a2c' : '#241a2b') + ';' +
          'color:' + (on ? '#cfeed9' : '#f3e7ee') + ';font-size:12px;cursor:pointer';
        g.appendChild(b);
      });
      parent.appendChild(g);
    }

    var left = document.createElement('div');
    left.style.flex = '0 0 38%';
    left.appendChild(makeHeader('生效'));
    LOADOUT_CATS.forEach(function (cat) {
      var used = loadoutUsed(s, cat), cap = LOADOUT_SLOTS[cat];
      left.appendChild(makeNote(tagCatLabel(cat) + '　' + used + (isFinite(cap) ? ' / ' + cap : '')));
      var on = loadoutList(s, cat);
      if (!on.length) {
        var e = makeSpan('○ 空槽', 'ccc-note');
        e.style.display = 'block';
        e.style.opacity = '.55';
        left.appendChild(e);
      } else {
        grid(left, on.map(function (n) { return { cat: cat, name: n }; }));
      }
    });

    var right = document.createElement('div');
    right.style.flex = '1 1 auto';
    right.appendChild(makeHeader('已解锁'));
    var any = false;
    LOADOUT_CATS.forEach(function (cat) {
      var learned = (s.learned && s.learned[cat]) || [];
      if (!learned.length) return;
      any = true;
      right.appendChild(makeNote(tagCatLabel(cat) + '（' + learned.length + '）'));
      grid(right, learned.map(function (it) { return { cat: cat, name: it.name }; }));
    });
    if (!any) right.appendChild(makeNote('还没有学会任何 tag。炼化可以学 tag，吃对应的丹药也可以。'));

    cols.appendChild(left);
    cols.appendChild(right);
    card.appendChild(cols);
    root.appendChild(card);
  }

//__U410 GUIDE_TOPICS__
  var GUIDE_GROUPS = [
    { id: 'body', title: '开局与身体', sub: '第一餐、器官、储精袋' },
    { id: 'liquid', title: '液体与吸收', sub: '赏味袋、卵巢、吸收与残留' },
    { id: 'craft', title: '炼化与丹药', sub: '肉鼎、丹药与丹方' },
    { id: 'growth', title: '成长与状态', sub: '技能、滋养、赋相、感知、梦' },
    { id: 'play', title: '遭遇与联动', sub: '体力、上限、3C' }
  ];

  var GUIDE_TOPICS = [
    {
      group: 'body', id: 'start', title: '开局 · 第一餐', sub: '精华怎么涨，什么时候觉醒',
      secs: [
        { h: '还没觉醒时', p: [
          '面板从开局就能打开，开始通常只有「器官总览」和「说明」；如果滋补袋提前长出来，会多一个「滋养」页。',
          '器官图只画子宫和卵巢；储精袋、赏味袋先不出现，整张图也点不了。觉醒后才会多出「吸收」页。',
          '图上方会写「第一餐 精华 x / 10」，卵巢的亮度按精华多少分五档。'
        ] },
        { h: '精华怎么涨', p: [
          '每次阴道内射给你 2 点精华，每场遭遇只记一次；同一场第二发不再加。',
          '精华在觉醒前最多 10 点。',
          '肛门、口腔、体表这些落点都不涨精华。'
        ] },
        { h: '春梦', p: [
          '第一次阴道内射之后、觉醒之前，只要长睡就会做春梦。',
          '春梦只加欲望，不推进觉醒；如果一直没觉醒，下次长睡还会做。'
        ] },
        { h: '第一餐', p: [
          '精华满 10 点后再长睡一次，就会做第一餐的梦。',
          '觉醒时这 10 点精华会全部烧尽，变成 0；体内有没有残留都不影响。',
          '醒来后到 1 级，左右储精袋和赏味袋开放，「初袋 · 赏味」也会点亮。'
        ] }
      ]
    },
    {
      group: 'body', id: 'organs', title: '器官总览', sub: '怎么点、有哪些、先开什么',
      secs: [
        { h: '怎么点', p: [
          '点器官任意位置，会局部放大，并在下面打开侧栏：能看到这一块的来源和能做的操作。',
          '点侧栏里的来源行，会打开这一份液体的详情；右上角「全图」回到全景。',
          '器官里的液体只做视觉，不会挡住点击。'
        ] },
        { h: '有哪些器官', p: [
          '左右储精袋、赏味袋、左右卵巢、滋补袋、肉鼎、宫腔、宫颈和阴道（你的爱液）。',
          '右边的器官和左边是镜像；具体数字看侧栏和页面上方的条。'
        ] },
        { h: '解锁顺序', p: [
          '先觉醒：储精袋和赏味袋开放。',
          '技能和精华上限：在技能页花精华，或者预约后长睡升级。',
          '滋补袋：被带精液效果的男性颜射后，长睡长出来。',
          '肉鼎：储精袋到第 3 阶段、滋补袋扩到 20 毫升 / 5 个，再准备 60 精华和装满的双袋，长睡后长成。'
        ] }
      ]
    },
    {
      group: 'body', id: 'tabs', title: '页面解锁', sub: '每个页面什么时候出现',
      secs: [
        { h: '一开始', p: [
          '刚开局，魅魔面板只有「器官总览」和「说明」两页。',
          '这时候器官图也只画子宫和卵巢，其他器官还没开放。'
        ] },
        { h: '第一餐之后', p: [
          '第一次长睡完成第一餐、真正觉醒后，会多出「吸收」和「图鉴」。',
          '正常情况下还会同时出现「技能」和「主动」；这两页要求你先见过精华，第一餐本来就会经过精华，所以通常是一起出现的。',
          '如果通过不正常的办法直接觉醒、又没有见过精华，这两页会暂时不出现；等拿到一点精华后就会出现。'
        ] },
        { h: '滋补袋长成之后', p: [
          '滋补袋长成后，会多出「滋养」。',
          '滋补袋本身可以在还没觉醒时长出来，但「滋养」页要等觉醒后才会出现；所以先长袋、后觉醒时，觉醒后它会自动补上。'
        ] },
        { h: '肉鼎长成之后', p: [
          '肉鼎长成后，会多出「赋相」。',
          '「赋相」不看你会不会某种效果，只看肉鼎有没有长成；所以它出现得比较晚。'
        ] },
        { h: '每个页面一览', p: [
          '器官总览：一直都有。',
          '说明：一直都有。',
          '吸收：觉醒后出现。',
          '图鉴：觉醒后出现；里面有没有内容，还要看你有没有感知过。',
          '技能：觉醒后，并且见过精华才出现。',
          '主动：和技能同一时间出现。',
          '滋养：觉醒后，并且滋补袋已经长成。',
          '赋相：觉醒后，并且肉鼎已经长成。'
        ] },
        { h: '页面顺序', p: [
          '页面从左到右固定按：器官总览、吸收、技能、主动、滋养、赋相、图鉴、说明。',
          '没满足条件的页面直接不显示，不是灰色按钮。'
        ] },
        { h: '不是永久解锁', p: [
          '每次打开面板都会重新看当前状态；条件不满足时，页面会隐藏。',
          '如果你正停在某个页面，而它暂时不满足条件，面板会回到「器官总览」。'
        ] }
      ]
    },
    {
      group: 'body', id: 'bags', title: '储精袋与容量', sub: '每侧 10 / 30 / 80 毫升，升级要双袋满',
      secs: [
        { h: '容量', p: [
          '储精袋分三个阶段，每侧分别是 10 / 30 / 80 毫升。',
          '左右各自装，升级时两边一起升；总容量就是每侧容量乘二。',
          '「吸收」只负责往袋里装，袋装不下的部分会留在原处。'
        ] },
        { h: '升级流程', p: [
          '先把左右两袋都装满，再去技能页预约袋升级。',
          '第一次长睡会把双袋喝空；之后重新装满，再长睡一次，才会进升级梦，醒来袋子上一个阶段。',
          '从第 2 阶段升第 3 阶段，还要求身体素质滋养到 3 级。'
        ] },
        { h: '液体怎么进来', p: [
          '阴道、肛门、口腔里的精液，以及体表残留，都可以吸收。',
          '体表爱液要在 1 小时内吸收，过时会干。',
          '转移可以按 1 毫升加减，也可以直接填数量；来源行里能看是谁的、风味、体质和精液效果。'
        ] }
      ]
    },
    {
      group: 'liquid', id: 'taste', title: '赏味袋与品尝', sub: '只负责品尝和图鉴，不转精华',
      secs: [
        { h: '容量', p: [
          '赏味袋初始 10 毫升；花 5 精华扩到 15，再花 10 精华扩到 20。',
          '扩容在升级页或赏味袋的详情里操作。'
        ] },
        { h: '品尝', p: [
          '每次品尝 1 毫升，会解锁这一份的风味、记进图鉴，并把它标成「已品尝」。',
          '口部滋养 2 级让品鉴后满足 +500、兴奋 +100；3 级让一次品鉴算两次。',
          '赏味袋不参与精华转化，只负责品尝和图鉴。'
        ] }
      ]
    },
    {
      group: 'liquid', id: 'ovaries', title: '卵巢与精华', sub: '每小时 1 毫升，1 比 1 转精华',
      secs: [
        { h: '转化', p: [
          '左右卵巢各自每小时转化 1 毫升，转成等量精华。',
          '每侧能装 10 毫升。',
          '卵巢只进不出：转进去的精液只用来变精华，不能再转回袋子。'
        ] },
        { h: '精华上限', p: [
          '精华上限按 10 / 20 / 40 / 60 / 80 / 100 往上走。',
          '升级条件：储精袋阶段够、精华满、双袋也满。',
          '升级会烧尽当前精华，变成 0，上限提高；10 点要求储精袋第 1 阶段，20 到 40 要求第 2 阶段，60 以上要求第 3 阶段。'
        ] },
        { h: '精华用在哪', p: [
          '技能树、感知、吸收等级、储精袋和赏味袋扩容、肉鼎和炼丹的预约。',
          '卵巢的亮度按「精华 / 上限」分五档，是没觉醒时最直观的进度。'
        ] }
      ]
    },
    {
      group: 'liquid', id: 'absorb', title: '吸收与残留', sub: '哪些部位能吸、要什么条件、体表爱液',
      secs: [
        { h: '吸收页', p: [
          '觉醒后会多出「吸收」页，把能接液体的部位都列出来。',
          '每个部位有一个「吸收」按钮；有液体、并且这个部位已经解锁，按钮才能点。',
          '体表爱液也在这一页，女方高潮后 1 小时内有效。'
        ] },
        { h: '解锁顺序', p: [
          '2 级开肛门：基础 5 精华，需要精华上限 10。',
          '3 级开口腔：基础 10 精华，需要精华上限 20。',
          '4 级开体表：基础 20 精华，需要精华上限 40。',
          '吸收等级按基础精华花费，学习不再打折。'
        ] },
        { h: '体表爱液', p: [
          '她高潮后会在你身上留下爱液，1 小时内可以吸收。',
          '吸收后进入肉鼎的「她的爱液」那一路。',
          '超过时间会干涸，不能再吸。'
        ] }
      ]
    },
    {
      group: 'craft', id: 'cauldron', title: '肉鼎与炼化', sub: '20 毫升、三路进料、4 小时一个效果',
      secs: [
        { h: '进料', p: [
          '肉鼎最多装 20 毫升，分三路：你的爱液、她的爱液、男方精液。',
          '每一份来源都单独记录：是谁的、风味、体质或精液效果；点来源行可以看详情。'
        ] },
        { h: '炼化', p: [
          '炼化一次要 4 小时，得到一个特殊效果。',
          '按配方投入三种液体的比例；比例不对会失败，或者只能得到低一档的东西。',
          '炼化过程中会显示进度；完成后得到特殊效果，或者炼丹要用的材料。'
        ] },
        { h: '怎么长出来', p: [
          '前置是：储精袋到第 3 阶段，滋补袋扩到 20 毫升 / 5 个。',
          '准备 60 精华，双袋装满，再长睡，就会进肉鼎的升级梦。'
        ] }
      ]
    },
    {
      group: 'craft', id: 'pills', title: '丹药与丹方', sub: '炼化出方、炼丹、自己吃或送人',
      secs: [
        { h: '丹方', p: [
          '炼化成功一次，会记下对应的丹方，长期有效。',
          '图鉴里的「丹方图鉴」按种类和女用 / 男用分开列；没解锁的显示问号。'
        ] },
        { h: '炼丹', p: [
          '按丹方投入材料，就能炼出丹药，丹药会进背包。',
          '丹药分女用和男用；女用只能你自己吃，男用只能送男性人物。',
          '目前的丹药都是给一个特殊效果。'
        ] },
        { h: '使用', p: [
          '女用丹药直接服用，会给自己一个特殊效果。',
          '男用丹药先包装，再在对话菜单里送给对方；对方会得到对应效果。'
        ] }
      ]
    },
    {
      group: 'growth', id: 'skills', title: '技能树与升级', sub: '五系、花精华、长睡结算',
      secs: [
        { h: '五系', p: [
          '技能分五系：扩张、精华、吸收、感官、技巧战斗。',
          '点一个格子，会显示它的前置、花费和当前等级；升级花精华。',
          '第二排还有一列「主动技能」；第一个是「锁养」，解锁后可在主动页开关。'
        ] },
        { h: '预约类', p: [
          '储精袋升级、精华上限、感知，都是「先预约，再长睡结算」。',
          '一次只能做一个梦；已经有别的梦时，新的预约会往后排。'
        ] },
        { h: '注意', p: [
          '有些格子要求储精袋阶段或前置技能，不满足时按钮是灰的。',
          '升级梦需要长睡两小时。'
        ] }
      ]
    },
    {
      group: 'growth', id: 'nourish', title: '滋养', sub: '滋补袋、17 项滋养与部位效果',
      secs: [
        { h: '两套东西', p: [
          '滋养分两块：一块是小腹里的「滋补袋」，装精液，给身上的部位开临时效果；另一块是「滋养等级」，用左右储精袋里的精液升级，永久生效。',
          '两边的精液不通用：升级看储精袋，滋补袋只负责部位效果。',
          '滋补袋长成后，面板才会出现「滋养」页。'
        ] },
        { h: '滋补袋怎么长出来', p: [
          '需要一个带「精液效果」的男性——浓精、溢满反哺、淫浸、暖流、润袋、润养，任意一种都行——并且真的射在你脸上。',
          '体热、易沾这类体质效果不算；干射、没有射到脸上也不算。',
          '射到脸以后，下一次长睡（至少两小时）会做「滋补袋长成」的梦。',
          '梦一次只能排一个：先感知，再升级，然后第一餐 / 春梦，最后才是滋补袋。',
          '如果这一觉被别的梦占了，滋补袋的预约会保留，下次长睡继续；如果当时已经有别的梦在排队，这次颜射不会被记下，要等梦空了再射一次。',
          '擦掉脸上的痕迹也没关系，记下的是这次射精；睡眠不足、或者中途醒来，都不会长袋，预约会保留。',
          '没觉醒也可以先长袋，但滋养等级要觉醒后才能升。'
        ] },
        { h: '袋子的容量和槽', p: [
          '刚长出来是 10 毫升，能同时保留 3 个部位效果。',
          '在「升级」里花 5 精华扩到 15 毫升 / 4 个；再花 10 精华扩到 20 毫升 / 5 个。升级立刻生效，不用睡，也不看觉醒。',
          '容量是能装多少精液；槽是能同时保留几个部位效果，不是能装几个人。',
          '袋里可以装很多人的精液，只受容量限制；装谁的只影响你之后点谁的那一份。'
        ] },
        { h: '怎么装精液', p: [
          '只能从左右储精袋转：器官页、点左袋或右袋里的某个人、转入滋补袋。',
          '不能从赏味袋、卵巢、肉鼎或身上的残留直接转。',
          '装进去会保留来源和风味 / 体质 / 精液效果；袋满时只转一部分，剩下的留在储精袋。',
          '放进去不会自己变多、变少或坏掉；用多少取多少，也可以全部转回储精袋。'
        ] },
        { h: '滋养等级怎么升', p: [
          '一共 17 项：9 个部位、3 个身体、3 个学识、2 个技艺。每项 5 级。',
          '要先觉醒；对应原版技能要到 10 级；没到 10 级，那一行会锁住，不能升。',
          '升级消耗左右储精袋的精液，不是滋补袋：从 0 升到 1 级要 8 毫升，之后 16 / 24 / 36 / 48 毫升升到 5 级；一项从 0 到 5 一共 132 毫升。',
          '1 到 3 级给永久效果；部位 4、5 级还会多一个「用滋补袋开临时效果」的用法；其他项目 4、5 级只是专精称号，不再加新效果。',
          '3 级不是简单把 1、2 级相加：同类数值通常取最高级；不同类的效果仍会保留。'
        ] },
        { h: '原版没有的技能', p: [
          '足部、胸部、腿部、臀部、面部在原版没有对应技能，改看相近技能。',
          '足部和腿部都看手部；手部到 10 级会同时解锁手部、足部和腿部。',
          '胸部和面部看口部；臀部看肛门。',
          '这些原版技能到 10 级后，对应滋养就能从 1 级开始升。'
        ] },
        { h: '其他项目大概做什么', p: [
          '手：1 到 3 级都只让手交射得更多，3 级是 +3 毫升，不再叠加 1 / 2 级。',
          '口：1 级口交射得更多；2 级品鉴后满足 +500、兴奋 +100；3 级一次品鉴算两次。',
          '阴：1 级射得更多；2 级阴道高潮满足 +200；3 级每场首次高潮后回 1 体力。',
          '肛：1 级射得更多；2 级肛门疼痛 −50%；3 级肛门射精时他多扣 1 体力。',
          '足 / 腿：1 级射得更多；2 级你少扣 1 体力；3 级他多扣 1 体力。',
          '胸：1 级射得更多；2 级乳交男射时你满足 +200、兴奋 +100；3 级他多扣 1 体力。',
          '臀：1 级射得更多；2 级臀部疼痛 −50%；3 级他多扣 1 体力。',
          '面部：被颜射后满足 +200、兴奋 +100；2 级让本场第一次高潮少扣体力；3 级颜射你时对方兴奋 +500，对方本场首次颜射你再满足 +500。',
          '身体：身体素质加体力上限；魅力让你被人碰时对方更兴奋，3 级改成只让对方射得更多；舞蹈在你主动碰对方时让对方兴奋，2 级让他多扣体力。',
          '学识：智力让写作业加兴奋，3 级写一次只花 1 分钟并直接完成；学习让技能经验增加时加兴奋，每天每个技能只触发一次，3 级改成技能经验 +100%；意志力降低高潮消耗、减少受到的疼痛，并在每场遭遇第一次体力见底时救你一次。',
          '技艺：性知识加快卵巢转化、延长滋养效果；厨艺缩短炼丹 / 炼化时间，2 级还会多出丹药。',
          '每一级的具体数字，滋养页那一行会逐条写出来。'
        ] },
        { h: '部位效果怎么用', p: [
          '部位技能到 4 级后，去器官页、滋补袋、点某个人、滋补、选部位。',
          '每次用 1 毫升，给那个部位一个临时效果；基础是 4 级 12 小时、5 级 24 小时。',
          '性知识 2 / 3 级会把这个时间再延长 25% / 50%；也就是 4 级 15 / 18 小时，5 级 30 / 36 小时。',
          '袋空，或这个人的那份已经用完了，就用不了。',
          '同一个部位只保留一个效果；再点会替换并重新计时。',
          '同时保留的数量等于袋子槽数；满了会顶掉最早到期的那个。',
          '效果每场遭遇每个部位只发动一次：你在行动里第一次用到该部位时触发；口部品鉴也算一次使用；脸部没有对应行动，仍在开场触发。'
        ] },
        { h: '部位效果一览', p: [
          '所有部位统一：4 级——你用这个部位做行动时，对方兴奋 +200。',
          '5 级——在 4 级基础上，对方再满足 +200。',
          '每场遭遇每个部位只发动一次；基础 4 级 12 小时、5 级 24 小时，性知识 2 / 3 级会延长到 15 / 18 和 30 / 36 小时。'
        ] },
        { h: '不要搞混', p: [
          '升级技能用储精袋；滋补袋只给部位临时效果。',
          '袋里的精液是谁的，不改变效果强弱，只影响你点谁的那一份。',
          '袋槽不是人数；袋里可以装很多人的精液。',
          '没觉醒也可以先长袋，但滋养等级要觉醒后才能升。'
        ] },
        { h: '推荐顺序', p: [
          '先让带精液效果的男性颜射，长睡长袋，从储精袋转精液进袋，把对应的原版技能练到 10 级，升部位到 4 级，最后在器官页用袋开效果。'
        ] }
      ]
    },
    {
      group: 'growth', id: 'loadout', title: '赋相', sub: '装上的才生效',
      secs: [
        { h: '装载', p: [
          '学会的特殊效果会在赋相页列出来；只有装上的才对你生效。',
          '槽位分风味、体质、效果；随时可以换，不消耗东西。'
        ] },
        { h: '别人身上的同名效果', p: [
          '女性人物身上的同名效果只做展示、图鉴和炼化来源，不会替她结算。'
        ] }
      ]
    },
    {
      group: 'growth', id: 'sense', title: '感知与图鉴', sub: '看到什么才记什么',
      secs: [
        { h: '感知', p: [
          '容量感知免费，会解锁魅魔手记和容量信息。',
          '风味感知 5 精华，需要精华上限 10。',
          '体质感知 12 精华，需要精华上限 20。',
          '精液感知 24 精华，需要精华上限 40。',
          '认证官 30 精华，需要精华上限 40。'
        ] },
        { h: '图鉴', p: [
          '图鉴分四块：男性（风味、体质、精液）、女性（风味、体质、爱液）、特殊液体、丹方。',
          '没感知到的东西不会进图鉴；没解锁的显示问号，特殊液体和丹方会一直占位。',
          '女性的三条要在肉鼎里炼化过带对应效果的爱液才会收录。'
        ] },
        { h: '认证官', p: [
          '认证官解锁后，可以给人物做认证；3C 的人物卡上会显示「3C 认证」。',
          '没装魅魔时，3C 那边只会显示「未认证」。'
        ] }
      ]
    },
    {
      group: 'growth', id: 'dream', title: '梦境与长睡', sub: '一次一个梦、先后顺序、睡多久',
      secs: [
        { h: '一次一个梦', p: [
          '升级、感知、觉醒、春梦、滋补袋，同一时间只能做一个。',
          '先后顺序：先感知，再升级，然后第一餐或春梦，最后才是滋补袋。'
        ] },
        { h: '长睡要多久', p: [
          '基础要两小时。',
          '睡不够只会记一条日志，预约会保留，下次长睡继续。'
        ] },
        { h: '有哪些梦', p: [
          '第一餐：精华满 10 后触发，觉醒并烧尽精华，不需要体内有残留。',
          '春梦：第一次阴道内射之后、觉醒之前的长睡触发，只加欲望。',
          '升级梦：储精袋升级、精华上限、肉鼎解锁。',
          '感知梦：风味、体质、精液、认证官。',
          '滋补袋梦：被带精液效果的男性颜射后，长睡长出滋补袋。'
        ] }
      ]
    },
    {
      group: 'play', id: 'encounter', title: '遭遇与体力', sub: '对抗条、谁扣体力、榨干与结束',
      secs: [
        { h: '对抗条', p: [
          '一条对抗条：左边是你，右边是对方；中间的白线是两边剩余体力的分界。',
          '只有一个对方时，右边就是这一个人；群交时右边按人分成几段，每段写名字，头顶写各自的数字。',
          '每段的长短只表示这个人还剩多少体力，不影响别人。'
        ] },
        { h: '谁扣体力', p: [
          '只有高潮或射精扣体力，普通动作和回合不扣。',
          '你每次高潮 -3；对方每次高潮（男方射精、女方到）通常 -4。',
          '精液或爱液已经见底时，对方高潮仍然扣体力，并出现「干射」的描写；不会因为没东西可射就白拿一轮。',
          '滋养和技艺可以让你少扣 1 点，或让对方某些玩法多扣 1 点。'
        ] },
        { h: '榨干与结束', p: [
          '某个人体力归零就是被榨干：他或她剩下的精液、爱液全归你，然后退出对抗条；人还在场景里，只是之后只能干射。',
          '群交时榨干一个不会结束，其他人继续；只有所有人都被榨干，或者你自己力竭，遭遇才结束。',
          '中途加入的人会自动补一段满体力；离开的人会从条上消失。'
        ] },
        { h: '余韵与落点', p: [
          '技艺「余韵」会在结束后按你的高潮次数回满足和体力；下一场开始可能多带 1 点体力。',
          '内射落在哪里，决定进袋子、进肉鼎还是记图鉴；「深宫直送」会直接进储精袋。',
          '射精量受技能、对方身上的特殊效果和遭遇里的技巧影响。'
        ] }
      ]
    },
    {
      group: 'play', id: 'limits', title: '体力与液体上限', sub: '双方体力、精液和爱液能存多少、多久回满',
      secs: [
        { h: '你的体力', p: [
          '每场遭遇开始时，你的体力基本是满的；上限由体格、身体锻炼和滋养决定。',
          '体力只在你高潮时扣，普通动作和回合不扣。',
          '体力见底就会撑不住，遭遇结束；意志力滋养可以让你第一次见底时保留 1 点。'
        ] },
        { h: '对方的体力', p: [
          '对方也有自己的体力，上限由体格决定；每场开始时是满的。',
          '对方每次高潮扣体力；即使已经射不出、喷不出，也照样扣，并会出现「干射」的描写。',
          '对方体力见底就是「榨干」：剩下的精液、爱液全归你，这个人退出对抗条；群交里其他人继续。'
        ] },
        { h: '精液上限与恢复', p: [
          '每个男性有自己的精液上限，通常在 5–20 毫升之间；体格越好，能存的越多。',
          '每 2 小时恢复 1–3 毫升，回到上限就停；所以刚被榨干的人，短时间内再来也射不出多少。',
          '人物卡上会写「精液 当前 / 上限」和恢复速度；没被榨过的时候通常会慢慢回到满。'
        ] },
        { h: '爱液上限与恢复', p: [
          '每个女性也有自己的爱液上限，范围和恢复节奏跟精液一样：5–20 毫升，每 2 小时回 1–3 毫升。',
          '她到的时候会按当时有多少留下爱液；见底时也会出现「干射」的描写。',
          '榨干她时，剩下的爱液会全部落到你身上，1 小时内可以吸收。'
        ] },
        { h: '别和袋子搞混', p: [
          '这里的上限是「对方身体里能存多少」，不是「你能装多少」。',
          '你能装多少看储精袋：每侧 10 / 30 / 80 毫升；袋子满了，多出来的会留在体内，之后还能吸收。'
        ] }
      ]
    },
    {
      group: 'play', id: 'c3', title: '3C 联动', sub: '认证、提名、线索、榜单',
      secs: [
        { h: '手机 3C', p: [
          '3C 有首页、线索、榜单三个页面；帖子、评论、黑卡、条款都在这里。',
          '从手机桌面打开，不占魅魔面板。'
        ] },
        { h: '和魅魔的关系', p: [
          '认证：魅魔的认证官加上人物数据；没装魅魔时显示未认证。',
          '3C 的手记卡排在魅魔手记下面，放认证状态、奖项、提名和线索；没装 3C 时这张卡不存在。',
          '榜单里更稀有的那一档，会优先找图鉴里还没收录过的人物。'
        ] },
        { h: '不同装法', p: [
          '只装基础包和魅魔：没有 3C 入口，魅魔本体照常。',
          '只装基础包和 3C：没有魅魔数据，认证和图鉴会降级。',
          '三个都装：完整玩法。'
        ] }
      ]
    }
  ];

//__U411 renderGuidePage__
  function renderGuidePage(root, s) {
    var topic = null;
    GUIDE_TOPICS.forEach(function (t) { if (t.id === S._guideTab) topic = t; });
    if (!topic) return renderGuideIndex(root, s);
    return renderGuideTopic(root, s, topic);
  }

//__U412 renderGuideIndex__
  function renderGuideIndex(root, s) {
    var head = document.createElement('div');
    head.className = 'ccc-card';
    head.appendChild(makeHeader('说明 · 全部教程'));
    head.appendChild(makeNote('按 ' + GUIDE_GROUPS.length + ' 个大板块整理，共 ' + GUIDE_TOPICS.length +
      ' 个条目。点一个进去看完整说明，每个条目底部都能回到这里。'));
    root.appendChild(head);

    GUIDE_GROUPS.forEach(function (group) {
      var topics = GUIDE_TOPICS.filter(function (t) { return t.group === group.id; });
      if (!topics.length) return;
      var section = document.createElement('div');
      section.className = 'ccc-card';
      section.appendChild(makeHeader(group.title));
      section.appendChild(makeNote(group.sub));
      var grid = document.createElement('div');
      grid.className = 'ccc-guide-grid';
      topics.forEach(function (t) {
        var card = document.createElement('div');
        card.className = 'ccc-guide-topic';
        card.setAttribute('data-ccc-key', 'guide:' + t.id);
        card.appendChild(makeHeader(t.title));
        card.appendChild(makeNote(t.sub));
        card.onclick = function () { S._guideTab = t.id; refreshPanel(); };
        grid.appendChild(card);
      });
      section.appendChild(grid);
      root.appendChild(section);
    });
  }

//__U413 renderGuideTopic__
  function renderGuideTopic(root, s, t) {
    var bar = document.createElement('div');
    bar.className = 'ccc-card';
    bar.appendChild(makeButton('‹ 全部教程', function () { S._guideTab = ''; refreshPanel(); }, 'guide:back'));
    bar.appendChild(makeHeader(t.title));
    bar.appendChild(makeNote(t.sub));
    root.appendChild(bar);

    t.secs.forEach(function (sec) {
      var card = document.createElement('div');
      card.className = 'ccc-card';
      if (sec.h) card.appendChild(makeHeader(sec.h));
      (sec.p || []).forEach(function (line) {
        /* 允许函数：需要读状态的文案（比如吸收成本）在渲染时才算，
         * 不能在模块加载期算 —— 注入时机可能早于游戏初始化 State。 */
        card.appendChild(makeNote(typeof line === 'function' ? line() : line));
      });
      root.appendChild(card);
    });
  }

//__U414 renderAlchemyPage__
  function renderAlchemyPage(root, s, opts) {
    var card = document.createElement('div');
    card.className = 'ccc-card';
    if (!(opts && opts.noHead)) card.appendChild(makeHeader('炼丹'));
    card.appendChild(makeNote('配方只用三种液体调比例：' +
      ALCHEMY_MATS.map(function (m) { return m.label; }).join(' / ') +
      '。丹药出厂就分「女用 / 男用」，按炼化线分：' +
      '她的爱液线 → 女用（风味 / 体质 / 爱液效果），男方精液线 → 男用（风味 / 体质 / 精液效果）。' +
      '主角只能吃女用丹；男用丹只能给男性 NPC。'));

    /* ---- 丹药：女用 / 男用 两栏 ---- */
    var groups = pillGroups(s);
    card.appendChild(makeHeader('丹药（' + pillList(s).length + ' 颗 · ' + groups.length + ' 种）'));
    if (!groups.length) {
      card.appendChild(makeNote('还没有丹药。肉鼎炼化一次，或者下面用丹方再炼一颗。'));
    }
    ['female', 'male'].forEach(function (use) {
      var mine = groups.filter(function (g) { return g.use === use; });
      if (!mine.length) return;
      card.appendChild(makeHeader(useLabel(use) + '丹　' + mine.length + ' 种'));
      mine.forEach(function (g) {
        var head = document.createElement('div');
        head.className = 'ccc-row';
        head.appendChild(makeSpan('◆ ' + tagCatLabel(g.cat) + '「' + g.name + '」×' + g.n +
          '　·　来源 ' + g.from + '　·　' + (g.src === 'alchemy' ? '炼丹' : '炼化'), 'ccc-note'));
        if (use === 'female') {
          head.appendChild(makeButton('服用', function () {
            if (eatPill(g.ids[0])) refreshPanel();
          }, 'pill:eat:' + g.ids[0]));
        }
        card.appendChild(head);

        var candidates = pillGiveTargets(s, use);
        var giveRow = document.createElement('div');
        giveRow.className = 'ccc-row';
        if (!candidates.length) {
          giveRow.appendChild(makeSpan('赠予：还没有' + (use === 'male' ? '男性' : '女性') +
            ' NPC 档案。', 'ccc-note'));
        } else {
          giveRow.appendChild(makeSpan('赠予：', 'ccc-note'));
          candidates.slice(0, 6).forEach(function (n) {
            var pool = use === 'male' ? s.npcSemen : s.npcNectar;
            var has = npcHasTag(pool[n], g.cat, g.name, use);
            if (has) {
              giveRow.appendChild(makeSpan(n + '（已有）', 'ccc-note'));
            } else {
              giveRow.appendChild(makeButton(n, function () {
                if (givePill(g.ids[0], n)) refreshPanel();
              }, 'pill:give:' + g.ids[0] + ':' + n));
            }
          });
        }
        card.appendChild(giveRow);
      });
    });

    /* ---- 丹方 ---- */
    var bps = blueprintList(s);
    card.appendChild(makeHeader('丹方（' + bps.length + ' 条 · 永久）'));
    if (!bps.length) {
      card.appendChild(makeNote('还没有丹方。先去肉鼎炼化：' +
        '「她的爱液 + 主角爱液」炼她的三个 tag，「男方精液 + 主角爱液」炼他的精液效果。'));
    }
    var total = round1(cauldronTotalMl(s));
    card.appendChild(makeNote('肉鼎现有：主角 ' + round1(s.cauldron.own) + ' / 她的 ' +
      round1(cauldronFemaleMl(s)) + ' / 精液 ' + cauldronSemenMl(s) +
      ' ml（合计 ' + total + ' / ' + CAULDRON_CAP + '）'));

    LEARN_CATS.forEach(function (cat) {
      var list = blueprintList(s, cat);
      if (!list.length) return;
      card.appendChild(makeHeader(tagCatLabel(cat) + '　' + list.length + ' 条'));
      list.forEach(function (bp) {
        var st = alchemyStatus(s, bp);
        var rec = recipeOf(bp);
        var line = document.createElement('div');
        line.className = 'ccc-row';
        line.appendChild(makeSpan('◆ ' + bp.name + '　← ' + bp.from +
          '　·　' + useLabel(bp.use || pillUse(bp.cat)) + '　·　已炼 ' + (Number(bp.made) || 0) + ' 颗', 'ccc-note'));
        card.appendChild(line);

        var go = document.createElement('div');
        go.className = 'ccc-row';
        go.appendChild(makeSpan('配方：' + (recipeTotal(rec) ? recipeText(rec) : '空') +
          '　·　共 ' + recipeTotal(rec) + ' ml　·　' +
          (st.craftable ? '可炼' : st.reasons.join(' / ')), 'ccc-note'));
        var craftBtn = makeButton('炼制', function () {
          if (craftPill(bp)) refreshPanel();
        }, 'alchemy:craft:' + bp.cat + ':' + bp.name);
        if ((Number(s.essence) || 0) < CRAFT_ESSENCE_COST) {
          craftBtn.disabled = true;
          craftBtn.classList.add('ccc-btn-disabled');
          craftBtn.title = '精华不足：需要 ' + CRAFT_ESSENCE_COST + ' 精华';
        }
        go.appendChild(craftBtn);
        card.appendChild(go);
      });
    });

    card.appendChild(makeHeader('规则'));
    card.appendChild(makeNote('· 只有「tag 丹」一种，出厂就分女用 / 男用，不能混用。'));
    card.appendChild(makeNote('· 女用丹（她的爱液线产）：主角服用 → 赋相解锁；也能喂女性 NPC。'));
    card.appendChild(makeNote('· 男用丹（男方精液线产）：主角吃不了，只能给男性 NPC。'));
    card.appendChild(makeNote('· 风味 / 体质两条线都会产，所以女用男用各有一套；爱液效果只女用，精液效果只男用。'));
    card.appendChild(makeNote('· 炼化 = 丹药的来路（顺带解锁永久丹方）；炼丹 = 用丹方再产。'));
    root.appendChild(card);
  }

//__U415 cauldronBlockPair__
  function cauldronBlockPair(b) {
    if (b.kind === 'own') return ['#b48cff', '#f4ecff'];
    if (b.kind === 'semen') return flavorLiquidColors(b.flavor);
    if (b.flavor) return [nectarRingColor(b.flavor), '#ffffff'];
    return ['#7fdcff', '#ffffff'];
  }

//__U416 cauldronLockTimer__
  var cauldronLockTimer = null;

//__U417 clearCauldronLockTimer__
  function clearCauldronLockTimer() {
    if (cauldronLockTimer) {
      try { clearInterval(cauldronLockTimer); } catch (e) { }
      cauldronLockTimer = null;
    }
  }

//__U418 cauldronProgress__
  function cauldronProgress(s, job) {
    var total = Math.max(0.01, (Number(job.endHour) || 0) - (Number(job.startedHour) || 0));
    var left = Math.max(0, (Number(job.endHour) || 0) - gameHours());
    return { left: left, total: total, pct: Math.max(0, Math.min(100, (1 - left / total) * 100)) };
  }

//__U419 fmtHours__
  function fmtHours(n) {
    return String(Math.round((Number(n) || 0) * 10) / 10);
  }

//__U420 makeCauldronLock__
  function makeCauldronLock(s, job) {
    var lock = document.createElement('div');
    lock.className = 'ccc-cauldron-lock';
    /* 0.76.0：绝对定位写死在元素上，确保遮罩不参与布局 */
    lock.style.position = 'absolute';
    lock.style.left = '0';
    lock.style.top = '0';
    lock.style.right = '0';
    lock.style.bottom = '0';
    lock.style.zIndex = '6';
    var t = document.createElement('div');
    t.className = 'ccc-lock-title';
    t.textContent = job.kind === 'alchemy' ? '正在炼制' : '正在炼化';
    lock.appendChild(t);

    var sub = document.createElement('div');
    sub.className = 'ccc-lock-sub';
    lock.appendChild(sub);

    var bar = document.createElement('div');
    bar.className = 'ccc-lock-bar';
    var fill = document.createElement('i');
    bar.appendChild(fill);
    lock.appendChild(bar);

    var note = document.createElement('div');
    note.className = 'ccc-lock-note';
    note.textContent = '完成后点「收取成果」才会扣料。';
    lock.appendChild(note);

    function paint() {
      var p = cauldronProgress(s, job);
      sub.textContent = '还剩 ' + fmtHours(p.left) + ' 小时（共 ' + fmtHours(p.total) + ' 小时） · ' +
        Math.round(p.pct) + '%';
      fill.style.width = p.pct.toFixed(1) + '%';
    }
    paint();

    clearCauldronLockTimer();
    cauldronLockTimer = setInterval(function () {
      if (!lock.parentNode) { clearCauldronLockTimer(); return; }
      var jj = s.cauldron.job;
      if (!jj) { clearCauldronLockTimer(); return; }
      if (gameHours() >= jj.endHour) {
        clearCauldronLockTimer();
        cauldronTick(s);
        /* 0.76.0：原地换成「已结束 + 收取成果」，不整页重建（重建会复位滚动） */
        if (lock.parentNode) {
          lock.innerHTML = '';
          var doneTitle = document.createElement('div');
          doneTitle.className = 'ccc-lock-title';
          doneTitle.textContent = '炼制结束';
          lock.appendChild(doneTitle);
          var doneNote = document.createElement('div');
          doneNote.className = 'ccc-lock-note';
          doneNote.textContent = '点「收取成果」才会扣料。';
          lock.appendChild(doneNote);
          lock.appendChild(makeButton('收取成果', function () {
            if (collectCauldronResult()) refreshPanel();
          }, 'cauldron:collect-inline'));
        }
        return;
      }
      /* 0.76.0：不再每秒改文字/进度条（避免每秒重排把滚动位置顶回顶部） */
    }, 1000);
    return lock;
  }

//__U421 openCauldron__
  function openCauldron(host, s, onDetail) {
    if (!host) return;
    s = s || ensureState();
    clearCauldronLockTimer();
    /* 到点了但还没结算（例如一直开着面板）：先结算成「待收取」 */
    if (s.cauldron.job && gameHours() >= s.cauldron.job.endHour) cauldronTick(s);
    var reopen = function () {
      /* 0.76.0：炼化后重建侧栏会把滚动位置顶回顶部，这里与 refreshPanel 同款捕捉/还原 */
      try { capturePanelScroll(); } catch (e) { }
      openCauldron(host, s, onDetail);
      try { restorePanelScroll(); } catch (e) { }
    };
    host.innerHTML = '';
    host.style.display = 'block';
    var total = round1(cauldronTotalMl(s));

    var head = document.createElement('div');
    head.className = 'ccc-side-head';
    head.appendChild(makeSpan('肉鼎', 'ccc-side-name'));
    head.appendChild(makeSpan(total + ' / ' + CAULDRON_CAP + ' ml', 'ccc-side-cap'));
    head.appendChild(makeButton('收起', function () {
      S._organSide = null;
      S._organFocus = null;
      refreshPanel();
    }));
    host.appendChild(head);

    /* 三路总量：即使空鼎也先给一眼 */
    host.appendChild(makeNote('主角爱液 ' + round1(s.cauldron.own) + ' / 她的爱液 ' +
      round1(cauldronFemaleMl(s)) + ' / 男方精液 ' + cauldronSemenMl(s) +
      ' ml · 满 ' + CAULDRON_CAP + ' ml'));

    var res = s.cauldron.result;
    var job = s.cauldron.job;

    /* 竖管 + 来源行 + 连线：和其他容器同一套 */
    var wrap = document.createElement('div');
    wrap.className = 'ccc-side';
    var tube = document.createElement('div');
    tube.className = 'ccc-side-tube';
    var rows = document.createElement('div');
    rows.className = 'ccc-side-rows';
    var links = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    links.setAttribute('class', 'ccc-side-links');
    wrap.appendChild(tube);
    wrap.appendChild(rows);
    wrap.appendChild(links);
    host.appendChild(wrap);

    var H = 340;
    var blocks = cauldronBlocks(s);
    var heights = [];
    var usedMl = 0;
    blocks.forEach(function (b) {
      var ml = Math.min(Number(b.ml) || 0, Math.max(0, CAULDRON_CAP - usedMl));
      usedMl += ml;
      heights.push(ml > 0 ? Math.max(3, (ml / CAULDRON_CAP) * H) : 0);
    });
    var totalH = Math.min(H, heights.reduce(function (a, b) { return a + b; }, 0));
    var used = 0;
    blocks.forEach(function (b, i) {
      var cols = cauldronBlockPair(b);
      var seg = document.createElement('div');
      seg.className = 'ccc-side-seg';
      seg.style.top = (H - totalH + used) + 'px';
      seg.style.height = heights[i] + 'px';
      seg.style.background = 'linear-gradient(90deg,' + cols[0] + ',' + cols[1] + ')';
      tube.appendChild(seg);
      used += heights[i];
    });

    if (!blocks.length) rows.appendChild(makeNote('这里还空着。'));

    var maxMl = 0.1;
    blocks.forEach(function (b) { maxMl = Math.max(maxMl, Number(b.ml) || 0); });
    blocks.forEach(function (b) {
      var cols = cauldronBlockPair(b);
      var row = document.createElement('div');
      row.className = 'ccc-side-row';
      row.setAttribute('data-ccc-key', 'cauldron:' + b.kind + ':' + (b.donor || ''));
      row.setAttribute('data-ccc-id', 'cauldron:' + b.kind + ':' + (b.donor || '') + ':' + (b.key || ''));
      var fill = document.createElement('div');
      fill.className = 'ccc-side-fill';
      fill.style.width = Math.round(((Number(b.ml) || 0) / maxMl) * 100) + '%';
      fill.style.background = 'linear-gradient(90deg,' + cols[0] + ',' + cols[1] + ')';
      row.appendChild(fill);
      var sw = document.createElement('span');
      sw.className = 'ccc-side-sw';
      sw.style.background = 'linear-gradient(135deg,' + cols[0] + ',' + cols[1] + ')';
      row.appendChild(sw);
      row.appendChild(makeSpan(b.donor || '未知', 'ccc-side-who'));
      row.appendChild(makeSpan((Number(b.ml) || 0).toFixed(1) + ' ml', 'ccc-side-ml'));
      var tags = document.createElement('span');
      tags.className = 'ccc-side-tags';
      if (b.kind === 'own') tags.appendChild(sideTag('主角爱液'));
      else if (b.kind === 'semen') tags.appendChild(sideTag('男方精液', 'semen'));
      else tags.appendChild(sideTag('她的爱液', 'body'));
      if (b.flavor) tags.appendChild(sideTag(b.flavor));
      if (b.body) tags.appendChild(sideTag(b.body, 'body'));
      if (b.semen) tags.appendChild(sideTag(b.semen, 'semen'));
      if (b.fx) tags.appendChild(sideTag(b.fx, 'body'));
      row.appendChild(tags);
      row.style.cursor = 'pointer';
      bindClick(row, function () { if (onDetail) onDetail(b); });
      rows.appendChild(row);
    });

    function draw() {
      var box = wrap.getBoundingClientRect();
      var rb = rows.getBoundingClientRect();
      links.setAttribute('width', box.width);
      links.setAttribute('height', box.height);
      links.innerHTML = '';
      var segEls = tube.querySelectorAll('.ccc-side-seg');
      var rowEls = rows.querySelectorAll('.ccc-side-row');
      for (var i = 0; i < segEls.length; i++) {
        var row = rowEls[i];
        if (!row) continue;
        var rr = row.getBoundingClientRect();
        if (rr.top < rb.top - 1 || rr.bottom > rb.bottom + 1) continue;
        var ar = segEls[i].getBoundingClientRect();
        var x1 = ar.right - box.left;
        var y1 = ar.top - box.top + ar.height / 2;
        var x2 = rr.left - box.left;
        var y2 = rr.top - box.top + rr.height / 2;
        var mid = (x1 + x2) / 2;
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M' + x1 + ',' + y1 + ' C' + mid + ',' + y1 + ' ' + mid + ',' + y2 + ' ' + x2 + ',' + y2);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', 'rgba(127,227,176,0.55)');
        path.setAttribute('stroke-width', '1');
        links.appendChild(path);
      }
    }
    rows.addEventListener('scroll', draw);
    try { requestAnimationFrame(draw); } catch (e) { }
    setTimeout(draw, 40);

    if (res) {
      host.appendChild(makeNote('成果待收取：' + (res.kind === 'refine'
        ? ((res.tags || []).map(function (t) { return tagCatLabel(t.cat) + '「' + t.name + '」'; }).join('、'))
        : (res.bp ? tagCatLabel(res.bp.cat) + '「' + res.bp.name + '」丹药 1–4 颗' : '丹药'))));
      var rb = document.createElement('div');
      rb.className = 'ccc-row';
      rb.appendChild(makeButton('收取成果', function () {
        if (collectCauldronResult()) reopen();
      }, 'cauldron:collect'));
      host.appendChild(rb);
    } else if (job) {
      /* 整个「竖管 + 来源行」区域盖一层，进度条 + 剩余时间 */
      wrap.appendChild(makeCauldronLock(s, job));
    } else {
      var stN = refineStatusOf(s, 'nectar');
      var stM = refineStatusOf(s, 'semen');
      var stAny = stN.unlearned.length || stM.unlearned.length ? (stN.unlearned.length ? stN : stM) : null;
      var craftBp = (s.blueprints || []).filter(function (b) { return alchemyStatus(s, b).craftable; })[0] || null;

      host.appendChild(makeNote('满鼎 ' + CAULDRON_CAP + ' ml；炼化 1:1，每有 1 个没学的 tag 多 4 小时。'));
      host.appendChild(makeNote('炼化 / 炼丹每次消耗 ' + CRAFT_ESSENCE_COST + ' 精华；精华不足时按钮不可点。'));
      host.appendChild(makeNote('炼化只认一个人：同一线只能有一组 tag，正好 ' + REFINE_EACH +
        ' + ' + REFINE_EACH + ' ml；另一条线不能有普通液体（aux 除外）。'));
      /* 0.71.0：宫腔转入 / 倒掉暂时撤掉（主角爱液先不接入口）。 */

      var craftOk = (Number(s.essence) || 0) >= CRAFT_ESSENCE_COST;
      var btnRow = document.createElement('div');
      btnRow.className = 'ccc-row';
      /* 0.76.0：开炼后不重建侧栏（重建会把滚动位置顶回顶部），只盖遮罩 + 禁按钮 */
      var bRefine = null;
      var bAlchemy = null;
      var bClear = null;
      function lockView() {
        var jobNow = s.cauldron.job;
        if (!jobNow) return;
        var wrapEl = host.querySelector('.ccc-side');
        if (wrapEl && !wrapEl.querySelector('.ccc-cauldron-lock')) {
          try { capturePanelScroll(); } catch (e) { }
          wrapEl.appendChild(makeCauldronLock(s, jobNow));
          try { restorePanelScroll(); } catch (e) { }
        }
        /* 0.76.0：不要用 disabled（焦点被移走时浏览器可能把滚动容器拉回顶部），
         * 改成样式 + pointer-events；并先主动 blur。 */
        try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { }
        [bRefine, bAlchemy, bClear].forEach(function (b) {
          if (!b) return;
          b.classList.add('ccc-btn-disabled');
          b.setAttribute('aria-disabled', 'true');
          b.style.pointerEvents = 'none';
        });
      }
      bRefine = makeButton('尝试炼化（' + CRAFT_ESSENCE_COST + ' 精华）', function () {
        var pin = pinScrollTop();
        if (tryRefine(cauldronRefineStatus(s).mode)) lockView();
        [0, 16, 50, 120, 240, 480, 900].forEach(function (t) { setTimeout(pin, t); });
      }, 'cauldron:refine');
      if (!craftOk) {
        bRefine.disabled = true;
        bRefine.classList.add('ccc-btn-disabled');
        bRefine.title = '精华不足（需要 ' + CRAFT_ESSENCE_COST + '）';
      }
      btnRow.appendChild(bRefine);
      bAlchemy = makeButton('尝试炼丹（' + CRAFT_ESSENCE_COST + ' 精华）', function () {
        var pin = pinScrollTop();
        if (tryAlchemy()) lockView();
        [0, 16, 50, 120, 240, 480, 900].forEach(function (t) { setTimeout(pin, t); });
      }, 'cauldron:alchemy');
      if (!craftOk) {
        bAlchemy.disabled = true;
        bAlchemy.classList.add('ccc-btn-disabled');
        bAlchemy.title = '精华不足（需要 ' + CRAFT_ESSENCE_COST + '）';
      }
      btnRow.appendChild(bAlchemy);
      bClear = makeButton('清除所有体液', function () {
        var pin = pinScrollTop();
        var lost = clearCauldron();
        log(lost > 0 ? ('肉鼎倒空：丢掉 ' + lost + ' ml。') : '肉鼎已经是空的。');
        reopen();
        [0, 16, 50, 120, 240, 480, 900].forEach(function (t) { setTimeout(pin, t); });
      }, 'cauldron:clear');
      btnRow.appendChild(bClear);
      host.appendChild(btnRow);

      host.appendChild(makeNote('? ' + (stAny
        ? '尝试炼化：预计学会 ' + stAny.unlearned.length + ' 个 tag（' + stAny.hours + ' 小时）'
        : '尝试炼化：预计失败（没有可学的 tag）')));
      host.appendChild(makeNote('? ' + (craftBp
        ? '尝试炼丹：预计产出 ' + tagCatLabel(craftBp.cat) + '「' + craftBp.name + '」丹药 1–4 颗（' +
          ALCHEMY_HOURS_TAG + ' 小时）'
        : '尝试炼丹：预计失败（没有可炼的丹方或料不够）')));
    }

    if (s.cauldronLastLearned) {
      host.appendChild(makeNote('上次' + (s.cauldronLastLearned.label || '炼化') + '：炼出 ' +
        (s.cauldronLastLearned.text || (s.cauldronLastLearned.count + ' 个')) + '。'));
    }
  }

//__U422 fxTimer__
  var fxTimer = null;

//__U423 clearFxTimer__
  function clearFxTimer() { if (fxTimer) { clearInterval(fxTimer); fxTimer = null; } }

//__U424 renderBagsPage__
  function renderBagsPage(root, s) {
    syncBags(s);
    /* 0.83.2：未觉醒也画器官总览（只做视觉）；吸收页觉醒后单独显示。 */
    /* 0.83.3：未觉醒时把第一餐进度放在器官图上方。 */
    if (!s.awakened) {
      var essCard = document.createElement('div');
      essCard.className = 'ccc-card';
      var ess = Number(s.essence) || 0, cap = Math.max(1, Number(s.essenceCap) || 10);
      essCard.appendChild(makeHeader('第一餐'));
      essCard.appendChild(makeNote(ess >= cap
        ? '精华 ' + round1(ess) + ' / ' + cap + '：已满。长睡（超过 2 小时）触发第一餐。'
        : '精华 ' + round1(ess) + ' / ' + cap + '：每次阴道内射 +2（每场最多 +2）。满后长睡触发第一餐。'));
      root.appendChild(essCard);
    }

    var organCard = document.createElement('div');
    organCard.className = 'ccc-card ccc-organ-card';
    var sideHost = document.createElement('div');
    sideHost.className = 'ccc-card ccc-sideview';
    sideHost.style.display = 'none';
    var organSvg = null;
    var FULL_VIEW = '0 20 360 360';
    var FOCUS_VIEW = {
      L: '96 84 154 188',
      R: '182 84 154 188',
      T: '148 60 64 80',
      N: '126 114 108 108',
      OVL: '0 120 100 100',
      OVR: '280 120 120 100',
      C: '140 150 80 80',
      V: '120 210 120 140',
      W: '126 114 108 108'
    };
    function applyOrganFocus() {
      if (!organSvg) return;
      var f = S._organFocus;
      organSvg.setAttribute('viewBox', FOCUS_VIEW[f] || FULL_VIEW);
      organCard.classList.toggle('ccc-organ-focused', !!FOCUS_VIEW[f]);
    }
    function setOrganFocus(side) {
      S._organFocus = (side === 'L' || side === 'R' || side === 'T' || side === 'N' ||
        side === 'OVL' || side === 'OVR' || side === 'C' || side === 'V' || side === 'W') ? side : null;
      applyOrganFocus();
    }
    var organTools = document.createElement('div');
    organTools.className = 'ccc-organ-tools';
    organTools.appendChild(makeButton('全图', function () {
      setOrganFocus(null);
    }));
    organCard.appendChild(organTools);
    var detail = document.createElement('div');
    detail.className = 'ccc-organ-popover';
    detail.style.display = 'none';
    var backdrop = document.createElement('div');
    backdrop.className = 'ccc-pop-backdrop';
    backdrop.style.display = 'none';
    var selectedEl = null;
    function closeDetail() {
      detail.style.display = 'none';
      backdrop.style.display = 'none';
      if (selectedEl && selectedEl.classList) selectedEl.classList.remove('ccc-liquid-selected');
      selectedEl = null;
    }
    bindClick(backdrop, closeDetail);
    function startDetail() {
      detail.innerHTML = '';
      backdrop.style.display = 'block';
      var close = document.createElement('button');
      close.className = 'ccc-pop-close';
      close.type = 'button';
      close.textContent = '×';
      close.setAttribute('aria-label', '关闭');
      bindClick(close, closeDetail);
      detail.appendChild(close);
    }
    function showNourishPicker(side, donor, groupKey) {
      startDetail();
      var title = document.createElement('div');
      title.className = 'ccc-donor-title';
      title.textContent = '选择滋补部位';
      detail.appendChild(title);
      detail.appendChild(makeNote('来源：' + donor));
      var any = false;
      PART_SKILLS.forEach(function (part) {
        var lv = nourishLevel(part);
        if (lv < 4) return;
        any = true;
        var row = document.createElement('div');
        row.className = 'ccc-row';
        row.appendChild(makeSpan(skillLabel(part) + ' · L' + lv, 'ccc-row-name'));
        row.appendChild(makeButton('滋补', function () {
          nourishPart(part, donor, groupKey);
          refreshPanel();
        }));
        detail.appendChild(row);
      });
      if (!any) detail.appendChild(makeNote('没有 L4+ 部位。'));
      detail.style.display = 'block';
    }

    function showDetail(side, donor, el, key) {
      setOrganFocus(side);
      if (selectedEl && selectedEl.classList) selectedEl.classList.remove('ccc-liquid-selected');
      selectedEl = el || null;
      if (selectedEl && selectedEl.classList) selectedEl.classList.add('ccc-liquid-selected');
      backdrop.style.display = 'block';
      var isOv = side === 'OVL' || side === 'OVR';
      var ovSide = isOv ? side.slice(2) : null;
      var isPc = side === 'V';
      if (isPc && !donor) donor = '主角';
      var entries = isPc
        ? ((Number(s.pcNectar.cur) || 0) > 0 ? [{ donor: '主角', ml: s.pcNectar.cur, flavor: null }] : [])
        : (isOv ? (s.ovaries[ovSide].donors || []) :
          (side === 'T' ? (s.taste.pool || []) :
            (side === 'N' ? (s.nourishBag.pool || []) : (s.bags[side].donors || []))));
      if (isOv && !donor) {
        startDetail();
        var oTitle = document.createElement('div');
        oTitle.className = 'ccc-donor-title';
        oTitle.textContent = ovSide === 'L' ? '左卵巢' : '右卵巢';
        detail.appendChild(oTitle);
        detail.appendChild(makeNote('总量 ' + ovaryTotal(s, ovSide).toFixed(1) + ' / ' + ovaryCapOf(s) + ' ml。'));
        detail.appendChild(makeNote('每侧 1 ml/小时，1:1 转化为精华。'));
        var oBlocks = groupDonors(entries);
        if (!oBlocks.length) detail.appendChild(makeNote('卵巢空着。'));
        else {
          oBlocks.forEach(function (b) {
            var orow = document.createElement('div');
            orow.className = 'ccc-row ccc-bag-pick';
            orow.appendChild(makeSpan(b.donor, 'ccc-row-name'));
            if ((b.bodyTags || []).length || (b.semenTags || []).length) {
              orow.appendChild(makeSpan((b.bodyTags || []).concat(b.semenTags || []).join(' / '), 'ccc-legend-flavor'));
            }
            orow.style.cursor = 'pointer';
            bindClick(orow, function () { showDetail(side, b.donor, null, b.key); });
            detail.appendChild(orow);
          });
        }
        detail.style.display = 'block';
        return;
      }
      if (!isOv && !isPc && side !== 'T' && side !== 'N' && !donor) {
        startDetail();
        var bTitle = document.createElement('div');
        bTitle.className = 'ccc-donor-title';
        bTitle.textContent = side === 'L' ? '左袋' : '右袋';
        detail.appendChild(bTitle);
        detail.appendChild(makeNote('点击袋内精液色块，查看是谁、多少 ml、风味、体质、精液效果。'));
        var bagBlocks = groupDonors(entries);
        if (!bagBlocks.length) {
          detail.appendChild(makeNote('空袋。'));
        } else {
          bagBlocks.forEach(function (b) {
            var brow = document.createElement('div');
            brow.className = 'ccc-row ccc-bag-pick';
            brow.appendChild(makeSpan(b.donor, 'ccc-row-name'));
            if ((b.bodyTags || []).length || (b.semenTags || []).length) {
              brow.appendChild(makeSpan((b.bodyTags || []).concat(b.semenTags || []).join(' / '), 'ccc-legend-flavor'));
            }
            brow.style.cursor = 'pointer';
            bindClick(brow, function () { showDetail(side, b.donor, null, b.key); });
            detail.appendChild(brow);
          });
        }
        detail.style.display = 'block';
        return;
      }
      if (side === 'N' && !donor) {
        startDetail();
        var nTitle = document.createElement('div');
        nTitle.className = 'ccc-donor-title';
        nTitle.textContent = '滋补袋';
        detail.appendChild(nTitle);
        if (!s.nourishBag.unlocked) {
          detail.appendChild(makeNote('尚未长成。被带「精液效果」tag 的 NPC 颜射后，长睡解锁。'));
          detail.style.display = 'block';
          return;
        }
        detail.appendChild(makeNote('容量 ' + nourishBagTotal(s).toFixed(1) + ' / ' + nourishBagCapOf(s) + ' ml；每次部位滋养消耗 1 ml。'));
        var nBlocks = groupDonors(entries);
        if (!nBlocks.length) detail.appendChild(makeNote('滋补袋空着。先把储精袋里的精液转进来。'));
        else {
          nBlocks.forEach(function (b) {
            var nr = document.createElement('div');
            nr.className = 'ccc-row ccc-bag-pick';
            nr.appendChild(makeSpan(b.donor, 'ccc-row-name'));
            if ((b.bodyTags || []).length || (b.semenTags || []).length) {
              nr.appendChild(makeSpan((b.bodyTags || []).concat(b.semenTags || []).join(' / '), 'ccc-legend-flavor'));
            }
            if (b.flavor) nr.appendChild(makeSpan(b.flavor, 'ccc-legend-flavor'));
            nr.style.cursor = 'pointer';
            bindClick(nr, function () { showDetail('N', b.donor, null, b.key); });
            detail.appendChild(nr);
          });
        }
        detail.style.display = 'block';
        return;
      }
      if (side === 'T' && !donor) {
        startDetail();
        var tTitle = document.createElement('div');
        tTitle.className = 'ccc-donor-title';
        tTitle.textContent = '赏味袋';
        detail.appendChild(tTitle);
        var blocks = groupDonors(entries);
        if (!blocks.length) {
          detail.appendChild(makeNote('赏味袋空着。'));
        } else {
          blocks.forEach(function (b) {
            var tr = document.createElement('div');
            tr.className = 'ccc-row ccc-bag-pick';
            tr.appendChild(makeSpan(b.donor, 'ccc-row-name'));
            if ((b.bodyTags || []).length || (b.semenTags || []).length) {
              tr.appendChild(makeSpan((b.bodyTags || []).concat(b.semenTags || []).join(' / '), 'ccc-legend-flavor'));
            }
            if (b.flavor) tr.appendChild(makeSpan(b.flavor, 'ccc-legend-flavor'));
            tr.style.cursor = 'pointer';
            bindClick(tr, function () { showDetail('T', b.donor, null, b.key); });
            detail.appendChild(tr);
          });
        }
        detail.style.display = 'block';
        return;
      }
      var block = groupDonors(entries).filter(function (x) {
        return key ? x.key === key : x.donor === donor;
      })[0];
      if (!block) return;
      startDetail();
      var title = document.createElement('div');
      title.className = 'ccc-donor-title';
      var titleLabel = isPc ? '宫颈 · 阴道' :
        (isOv ? (ovSide === 'L' ? '左卵巢' : '右卵巢') :
          (side === 'T' ? '赏味袋' : (side === 'N' ? '滋补袋' : (side === 'L' ? '左袋' : '右袋'))));
      title.textContent = donor + ' · ' + titleLabel;
      detail.appendChild(title);
      detail.appendChild(makeNote('总计 ' + block.ml.toFixed(1) + ' ml'));
      var sideSum = (entries || []).reduce(function (a, e) { return a + (Number(e.ml) || 0); }, 0);
      if (sideSum > 0) {
        var pct = block.ml / sideSum * 100;
        detail.appendChild(makeNote('占比 ' + (pct >= 99.95 ? '100%' : pct.toFixed(1) + '%') +
          '（共 ' + sideSum.toFixed(1) + ' ml）'));
      }
      if (isPc) {
        var lo = s.loadout || {};
        if (lo.flavor) detail.appendChild(makeNote('风味：' + lo.flavor));
        if (lo.body && lo.body.length) detail.appendChild(makeNote('体质：' + lo.body.join(' / ')));
        if (lo.fx && lo.fx.length) detail.appendChild(makeNote('爱液效果：' + lo.fx.join(' / ')));
      }
      if (block.flavor) detail.appendChild(makeNote('风味：' + (hasFlavorSense(s) ? block.flavor : '???')));
      if (block.bodySpecial) {
        var bd = specialDesc(block.bodySpecial);
        detail.appendChild(makeNote('体质：' + (hasBodySense(s) ? block.bodySpecial + (bd ? '——' + bd : '') : '???')));
      }
      if (block.semenSpecial) {
        var sd = specialDesc(block.semenSpecial);
        detail.appendChild(makeNote('精液效果：' + (hasSemenSense(s) ? block.semenSpecial + (sd ? '——' + sd : '') : '???')));
      }

      var row = document.createElement('div');
      row.className = 'ccc-row';
      if (isOv) {
        /* 只读，不显示操作 */
      } else if (isPc) {
        row.appendChild(makeTransferControl('转入肉鼎', 'transfer:pc:cauldron', function (n) {
          if (!wombToCauldron(n)) log('宫腔不够，或肉鼎已满。');
          refreshPanel();
        }));
      } else if (side === 'T') {
        row.appendChild(makeButton('品尝', function () {
          tasteSemen(donor, block.key);
          refreshPanel();
        }));
        row.appendChild(makeButton('全部转出', function () {
          transferTasteOut(donor, block.key);
          refreshPanel();
        }));
      } else if (side === 'N') {
        row.appendChild(makeButton('滋补', function () {
          showNourishPicker(side, donor, block.key);
        }));
        row.appendChild(makeButton('全部转出', function () {
          transferNourishOut(donor, block.key);
          refreshPanel();
        }));
      } else {
        var other = side === 'L' ? 'R' : 'L';
        row.className = 'ccc-tf-grid';
        row.appendChild(makeTransferControl('转入' + (other === 'L' ? '左储精袋' : '右储精袋'),
          'transfer:' + side + ':bag:' + other, function (n) {
            transferBagToBag(side, donor, other, n, block.key);
            refreshPanel();
          }));
        if (s.taste.unlocked) {
          row.appendChild(makeTransferControl('转入赏味袋', 'transfer:' + side + ':taste', function (n) {
            transferTasteSide(side, donor, n, block.key);
            refreshPanel();
          }));
        }
        row.appendChild(makeTransferControl('转入左卵巢', 'transfer:' + side + ':ovL', function (n) {
          transferBagToOvary(side, donor, 'L', n, block.key);
          refreshPanel();
        }));
        row.appendChild(makeTransferControl('转入右卵巢', 'transfer:' + side + ':ovR', function (n) {
          transferBagToOvary(side, donor, 'R', n, block.key);
          refreshPanel();
        }));
        if (s.nourishBag.unlocked) {
          row.appendChild(makeTransferControl('转入滋补袋', 'transfer:' + side + ':nourish', function (n) {
            transferToNourish(donor, n, side, block.key);
            refreshPanel();
          }));
        }
        if (s.cauldron && s.cauldron.unlocked) {
          row.appendChild(makeTransferControl('转入肉鼎', 'transfer:' + side + ':cauldron', function (n) {
            var moved = bagToCauldron(side, n, donor, block.key);
            if (!moved) log('肉鼎已满，或这支袋里没有他的精液。');
            refreshPanel();
          }));
        }
      }
      detail.appendChild(row);
      detail.style.display = 'block';
    }

    /* 0.67.0：肉鼎来源行的小窗（和她/男方炼化线接上） */
    function showCauldronDetail(b) {
      if (!b) return;
      setOrganFocus('C');
      S._organSide = 'C';
      startDetail();
      var kindLabel = b.kind === 'own' ? '主角爱液' : (b.kind === 'nectar' ? '她的爱液' : '男方精液');
      var title = document.createElement('div');
      title.className = 'ccc-donor-title';
      title.textContent = b.kind === 'own' ? '肉鼎 · 主角爱液' : (b.donor + ' · ' + kindLabel);
      detail.appendChild(title);
      detail.appendChild(makeNote('肉鼎 ' + round1(cauldronTotalMl(s)) + ' / ' + CAULDRON_CAP +
        ' ml；这一份 ' + round1(b.ml) + ' ml。'));
      if (b.flavor) detail.appendChild(makeNote('风味：' + b.flavor));
      if (b.body) detail.appendChild(makeNote('体质：' + b.body));
      if (b.fx) detail.appendChild(makeNote('爱液效果：' + b.fx));
      if (b.semen) detail.appendChild(makeNote('精液效果：' + b.semen));

      if (b.kind === 'own') {
        var row = document.createElement('div');
        row.className = 'ccc-row';
        row.appendChild(makeSpan('主角爱液是炼化的另一半，不能单独炼化。', 'ccc-locked'));
        detail.appendChild(row);
      }
      detail.style.display = 'block';
    }
    try {
      var built = buildOrganV2(s, s.awakened ? function (side) {
      setOrganFocus(side);
      S._organSide = side;
      if (side === 'C') { openCauldron(sideHost, s, showCauldronDetail); return; }
      if (side === 'W') { openSide(sideHost, 'W', s); return; }
      openSide(sideHost, side, s, showDetail);
    } : null);
      organSvg = built.svg;
      organCard.appendChild(built.wrap);
      applyOrganFocus();
    } catch (e) {
      console.error('[CCC] buildOrganV2 failed', e);
      organCard.appendChild(makeNote('器官图渲染失败：' + e.message));
    }
    organCard.appendChild(backdrop);
    organCard.appendChild(detail);
    root.appendChild(organCard);
    root.appendChild(sideHost);
    if (S._organSide === 'C') openCauldron(sideHost, s, showCauldronDetail);
    else if (S._organSide) openSide(sideHost, S._organSide, s, showDetail);

  }

//__U427a renderAbsorbPage__
  function renderAbsorbPage(root, s) {
    if (!s.awakened) { renderStoragePage(root, s); return; }
    processStomach(s);
    var locBox = document.createElement('div');
    locBox.className = 'ccc-card';
    locBox.appendChild(makeHeader('可吸收液体'));

    /* 所有部位常驻；只有真的有精液、且该部位已解锁时，吸收按钮才可用。 */
    locBox.appendChild(makeNote('所有能接精液的部位都列在这里；有精液才能吸收。'));
    var absorbList = document.createElement('div');
    absorbList.className = 'ccc-absorb-list';

    /* 胃部和其他部位一样，直接占一行。 */
    (function () {
      var bag = ensureStomachBag(s);
      var has = bag.ml > 0;
      var row = document.createElement('div');
      row.className = 'ccc-absorb-row';
      var thumb = document.createElement('div');
      thumb.className = 'ccc-absorb-thumb';
      var icons = S.succ && S.succ.stomachIcons;
      var iconState = !has ? 'none' : (bag.ml >= 10 ? 'high' : 'low');
      var src = icons && icons[iconState];
      if (src) {
        var img = document.createElement('img');
        img.width = 50;
        img.height = 50;
        img.alt = '胃部';
        img.src = src;
        thumb.appendChild(img);
      } else {
        thumb.textContent = '胃部';
      }
      var main = document.createElement('div');
      main.className = 'ccc-absorb-main';
      var state = document.createElement('div');
      state.className = 'ccc-absorb-state ' + (has ? 'has' : 'none');
      state.textContent = has ? ('有精液 · ' + round1(bag.ml) + ' ml') : '无精液';
      main.appendChild(state);
      if (has) main.appendChild(makeNote('2 小时内不吸收会清空。'));
      var actions = document.createElement('div');
      actions.className = 'ccc-absorb-actions';
      var btn = makeButton('吸收', function () {
        if (!(ensureStomachBag(ensureState()).ml > 0)) return;
        absorbStomach();
        refreshPanel();
      }, 'absorbStomach');
      if (!has || s.storage.ml >= s.storage.cap) {
        btn.disabled = true;
        btn.classList.add('ccc-absorb-disabled');
      }
      actions.appendChild(btn);
      main.appendChild(actions);
      row.appendChild(thumb);
      row.appendChild(main);
      absorbList.appendChild(row);
    })();

    absorbLocations().forEach(function (loc) {
      var has = hasCumAt(loc);
      var unlocked = canAbsorb(s, loc);
      var ml = has ? absorbParts(loc).ml : 0;

      var row = document.createElement('div');
      row.className = 'ccc-absorb-row';

      var thumb = document.createElement('div');
      thumb.className = 'ccc-absorb-thumb';
      var iconState = !has ? 'none' : (ml >= 10 ? 'high' : 'low');
      var iconSrc = absorbIconFor(loc, iconState);
      if (iconSrc) {
        var img = document.createElement('img');
        img.width = 50;
        img.height = 50;
        img.alt = absorbLocLabel(loc);
        img.src = iconSrc;
        thumb.appendChild(img);
      } else {
        thumb.textContent = absorbLocLabel(loc);
      }

      var main = document.createElement('div');
      main.className = 'ccc-absorb-main';

      var state = document.createElement('div');
      state.className = 'ccc-absorb-state ' + (has ? 'has' : 'none');
      state.textContent = has ? ('有精液 · ' + round1(ml) + ' ml') : '无精液';
      if (has && !unlocked) state.textContent += ' · ' + absorbLockLabel(loc);
      main.appendChild(state);

      var actions = document.createElement('div');
      actions.className = 'ccc-absorb-actions';
      var btn = makeButton('吸收', function () {
        if (!hasCumAt(loc) || !canAbsorb(ensureState(), loc)) return;
        absorbLocation(loc);
        refreshPanel();
      });
      if (!has || !unlocked) {
        btn.disabled = true;
        btn.classList.add('ccc-absorb-disabled');
      }
      actions.appendChild(btn);
      main.appendChild(actions);

      row.appendChild(thumb);
      row.appendChild(main);
      absorbList.appendChild(row);
    });
    locBox.appendChild(absorbList);

    /* 0.66.0：体表爱液从「宫腔」卡搬来；这里和精液残留一起当「液体」处理。 */
    dryNectarBody(s);
    var bodyNectar = s.nectarBody || [];
    if (!bodyNectar.length) {
      locBox.appendChild(makeNote('体表爱液：无'));
    } else {
      locBox.appendChild(makeNote('体表爱液：' + bodyNectar.length + ' 份'));
      bodyNectar.forEach(function (e, i) {
        var line = document.createElement('div');
        line.className = 'ccc-row';
        var tags = [e.flavor, e.body, e.fx].filter(Boolean).join(' / ');
        line.appendChild(makeSpan(e.donor + ' · ' + round1(e.ml) + ' ml' + (tags ? ' · ' + tags : ''), 'ccc-note'));
        line.appendChild(makeButton('吸收', function () {
          if (!absorbNectarBody(i)) log('肉鼎满了。');
          refreshPanel();
        }, 'absorbBody:' + i));
        locBox.appendChild(line);
      });
    }
    root.appendChild(locBox);
  }

//__U425 renderActivePage__
  function renderActivePage(root, s) {
    var card = document.createElement('div');
    card.className = 'ccc-card';
    card.appendChild(makeHeader('主动技能 · 精华'));
    var bars = document.createElement('div');
    bars.className = 'ccc-bars ccc-bars-large';
    addPanelBar(bars, '精华', s.essence, s.essenceCap, 'ccc-bar-essence', s.essence + ' / ' + s.essenceCap);
    card.appendChild(bars);
    var arousal = V().pcneeds && V().pcneeds.Arousal != null ? Math.round(V().pcneeds.Arousal) : 0;
    card.appendChild(makeNote('当前性欲：' + arousal + '。'));
    if (s.pendingUpgrade && s.pendingUpgrade.type === 'bag') {
      card.appendChild(makeNote(s.pendingUpgrade.phase === 'ascend'
        ? '袋腔升级：双袋饮尽后等待重新装满，再长睡进入升级梦。'
        : '袋腔升级：已预约，第一次长睡会饮尽双袋。'));
    } else if (s.pendingUpgrade && s.pendingUpgrade.type === 'cap') {
      card.appendChild(makeNote('精华上限升级：已预约，等长睡。'));
    } else if (s.pendingUpgrade && s.pendingUpgrade.type === 'cauldron') {
      card.appendChild(makeNote('肉鼎解锁：已预约，等双袋装满后长睡。'));
    } else if (s.pendingUpgrade && s.pendingUpgrade.type === 'activeSkill') {
      card.appendChild(makeNote('「锁养」解锁：已预约，等长睡进入升级梦。'));
    }
    if (s.pendingPerception) {
      var pcfg = PERCEPTION_SKILLS[s.pendingPerception.skill];
      card.appendChild(makeNote('感知预约：' + (pcfg ? pcfg.name : s.pendingPerception.skill) +
        '，等长睡 ≥' + nourishDreamMinutes() + ' 分钟。'));
    }

    var lock = activeNourishLock(s);
    if (lock.unlocked) {
      card.appendChild(makeHeader('锁养'));
      card.appendChild(makeNote(lock.on
        ? '已开启：所有滋补效果暂时失效。滋补等级不会清空，关闭后恢复。'
        : '已关闭：滋补效果正常生效。'));
      card.appendChild(makeButton(lock.on ? '关闭「锁养」' : '开启「锁养」', function () {
        toggleNourishLock();
        refreshPanel();
      }, 'active:lock'));
      if (lock.on) {
        card.appendChild(makeNote('已经挂在身上的部位效果不会消失，但不会再触发；滋补袋也不能再开新效果。'));
      }
    } else {
      card.appendChild(makeNote('当前没有可用的主动技能。以后消耗精华的主动技能会放在这里。'));
    }
    card.appendChild(makeNote('器官总览只做视觉；精确精华数值在本页和侧栏显示。'));
    root.appendChild(card);
  }

//__U426 renderNourishPage__
  function renderNourishPage(root, s) {
    if (!s.awakened) {
      var locked = document.createElement('div');
      locked.className = 'ccc-card';
      locked.appendChild(makeHeader('滋养'));
      locked.appendChild(makeNote('完成第一餐后开放。'));
      root.appendChild(locked);
      return;
    }

    /* 顶部总进度：17 条 × 5 级 = 85 格 */
    var totalLit = 0;
    var totalMax = 0;
    NOURISH_GROUPS.forEach(function (g) {
      totalMax += g.skills.length * NOURISH_MAX;
      g.skills.forEach(function (k) { totalLit += nourishLevel(k); });
    });

    var head = document.createElement('div');
    head.className = 'ccc-card';
    var headRow = document.createElement('div');
    headRow.className = 'ccc-grp-head';
    headRow.appendChild(makeHeader('滋养'));
    headRow.appendChild(makeSpan(totalMax + ' 格 · 已点亮 ' + totalLit, 'ccc-grp-count'));
    head.appendChild(headRow);
    head.appendChild(makeNote('原版技能等级 10 之后，用储精袋里的 ml 滋养。粉色菱形 = 滋养等级，满三级变成金色。'));
    head.appendChild(makeNote('部位 L4/L5 解锁限时滋养 buff；在器官页的滋补袋里选来源使用 1 ml 激活。非部位 L4/L5 暂为专精占位。'));
    if (s.nourishBag.unlocked) {
      head.appendChild(makeNote('当前部位滋养 ' + (s.partBuffs || []).filter(function (b) { return b.until > gameHours(); }).length +
        ' / ' + nourishBagSlotsOf(s) + ' 槽；滋补袋 ' + nourishBagTotal(s).toFixed(1) + ' / ' + nourishBagCapOf(s) + ' ml。'));
    } else {
      head.appendChild(makeNote('滋补袋尚未长成：被带「精液效果」tag 的 NPC 颜射后，长睡解锁。'));
    }

    var totalBar = document.createElement('div');
    totalBar.className = 'ccc-total-bar';
    var fill = document.createElement('i');
    fill.style.width = (totalMax > 0 ? (totalLit / totalMax) * 100 : 0) + '%';
    totalBar.appendChild(fill);
    head.appendChild(totalBar);
    head.appendChild(makeSpan(totalLit + ' / ' + totalMax, 'ccc-total-text'));
    if (nourishSuppressed()) {
      head.appendChild(makeNote('「锁养」开启中：所有滋补效果暂时失效，等级不会清空。'));
    }
    root.appendChild(head);

    var activeBuffs = (s.partBuffs || []).filter(function (b) { return b.until > gameHours(); });
    if (activeBuffs.length) {
      var bc = document.createElement('div');
      bc.className = 'ccc-card';
      bc.appendChild(makeHeader('当前部位滋养'));
      activeBuffs.forEach(function (b) {
        /* 剩余时长已移到侧栏（储精袋 / 赏味袋容量上面），这里只列技能与效果。 */
        bc.appendChild(makeNote(skillLabel(b.part) + ' · ' + b.name));
      });
      root.appendChild(bc);
    }

    NOURISH_GROUPS.forEach(function (group) {
      var lit = 0;
      var cap = group.skills.length * NOURISH_MAX;
      group.skills.forEach(function (k) { lit += nourishLevel(k); });

      var card = document.createElement('div');
      card.className = 'ccc-card ccc-grp ccc-grp-' + group.id;
      var gr = document.createElement('div');
      gr.className = 'ccc-grp-head';
      gr.appendChild(makeHeader(group.label));
      gr.appendChild(makeSpan(lit + ' / ' + cap, 'ccc-grp-count'));
      card.appendChild(gr);

      group.skills.forEach(function (skill) {
        var baseSkill = NOURISH_BASE_SKILL[skill] || skill;
        var raw = Number((V().pcskills || {})[baseSkill]) || 0;
        var base = Math.floor(raw / 100);
        var lv = nourishLevel(skill);
        var maxed = lv >= NOURISH_MAX;
        var nextCost = NOURISH_COSTS[lv];

        var row = document.createElement('div');
        row.className = 'ccc-nourish-row' + (maxed ? ' maxed' : '');

        var stars = document.createElement('div');
        stars.className = 'ccc-stars';
        for (var i = 0; i < NOURISH_MAX; i++) {
          stars.appendChild(makeSpan('', 'ccc-star' + (i < lv ? ' on' : '')));
        }
        row.appendChild(stars);

        var body = document.createElement('div');
        body.className = 'ccc-nourish-body';

        var titleLine = document.createElement('div');
        titleLine.className = 'ccc-nourish-title-line';
        titleLine.appendChild(makeSpan(skillLabel(skill), 'ccc-nourish-name'));
        titleLine.appendChild(makeSpan(
          baseSkill === skill ? ('原版 ' + base + ' 级') : ('前置 ' + skillLabel(baseSkill) + ' ' + base + ' 级'),
          'ccc-nourish-base'));
        body.appendChild(titleLine);

        if (NOURISH_FLAVOR[skill]) {
          body.appendChild(makeSpan(NOURISH_FLAVOR[skill], 'ccc-nourish-flavor'));
        }

        var effectBox = document.createElement('div');
        effectBox.className = 'ccc-nourish-effects';
        effectBox.appendChild(makeSpan('当前效果', 'ccc-nourish-subhead'));
        var activeLines = nourishActiveEffects(skill, lv);
        if (!activeLines.length) {
          effectBox.appendChild(makeNote('尚未开启。'));
        } else {
          activeLines.forEach(function (line) { effectBox.appendChild(makeNote('· ' + line)); });
        }
        body.appendChild(effectBox);

        if (!maxed) {
          var nextBox = document.createElement('div');
          nextBox.className = 'ccc-nourish-next';
          nextBox.appendChild(makeSpan('下一级预览', 'ccc-nourish-subhead'));
          nextBox.appendChild(makeNote('· ' + nourishNextEffect(skill, lv)));
          body.appendChild(nextBox);
        }
        row.appendChild(body);

        var act = document.createElement('div');
        act.className = 'ccc-nourish-act';
        if (maxed) {
          act.appendChild(makeSpan('MAX', 'ccc-badge'));
        } else if (base < 10) {
          act.appendChild(makeSpan('需要' + skillLabel(baseSkill) + ' 10 级', 'ccc-locked-note'));
        } else {
          act.appendChild(makeSpan('下一级 ' + nextCost + ' ml', 'ccc-nourish-cost'));
          act.appendChild(makeButton('滋养', (function (sk) {
            return function () { nourishSkill(sk); refreshPanel(); };
          })(skill)));
        }
        row.appendChild(act);

        card.appendChild(row);
      });


      root.appendChild(card);
    });
  }

//__U427 renderStoragePage__
  function renderStoragePage(root, s) {
    /* 0.70.0：宫腔 · 肉鼎卡已移除，只渲染器官总览本体。 */
    renderBagsPage(root, s);
  }

//__U428 tagFxSquare__
  function tagFxSquare(name, cat) {
    var S = 110, s = '';
    if (cat === 'flavor') {
      var fx = TAG_FX[name];
      if (fx) s = codexFlavorShapes(fx.kind, fx.c, S);
    } else if (cat === 'body') {
      s = codexBodyShapes(name, bodyRingColor(name), S);
    } else {
      s = codexSemenShapes(name, semenRingColor(name), S);
    }
    return s ? '<svg viewBox="0 0 110 110" preserveAspectRatio="xMidYMid meet">' + s + '</svg>' : '';
  }

//__U429 codexBodyShapes__
  function codexBodyShapes(name, c, S) {
    var s = '', i;
    if (name === '深宫直送') {
      for (i = 0; i < 4; i++) s += '<rect x="' + (S * (0.12 + 0.18 * i)) + '" y="0" width="' + (S * 0.035) + '" height="' + S + '" fill="' + c + '" class="ccc-codex-pulse" style="animation-delay:' + (i * 0.3).toFixed(2) + 's"/>';
    } else if (name === '余韵烙印') {
      s += '<ellipse cx="' + (S / 2) + '" cy="' + (S * 0.82) + '" rx="' + (S * 0.3) + '" ry="' + (S * 0.07) + '" fill="' + c + '" opacity=".28" class="ccc-codex-pulse"/>';
      for (i = 0; i < 4; i++) s += '<circle cx="' + (S * (0.25 + 0.17 * i)) + '" cy="' + (S * (0.35 + (i % 2) * 0.18)) + '" r="1.8" fill="' + c + '" class="ccc-codex-pulse" style="animation-delay:' + (i * 0.4).toFixed(2) + 's"/>';
    } else if (name === '绝顶贡礼') {
      for (i = 0; i < 4; i++) s += '<path d="M' + (S * (0.1 + 0.18 * i)) + ',' + S + ' L' + (S * (0.18 + 0.18 * i)) + ',' + S + ' L' + (S * (0.06 + 0.18 * i)) + ',0 L' + (S * (-0.02 + 0.18 * i)) + ',0 Z" fill="' + c + '" class="ccc-codex-pulse" style="animation-delay:' + (i * 0.18).toFixed(2) + 's"/>';
    } else if (name === '直灌赏味袋') {
      s += '<path d="M' + (S * 0.08) + ',' + (S * 0.72) + ' Q' + (S * 0.5) + ',' + (S * 0.48) + ' ' + (S * 0.92) + ',' + (S * 0.72) + '" fill="none" stroke="' + c + '" stroke-width="7" opacity=".22" class="ccc-codex-pulse"/>';
      s += '<path d="M' + (S * 0.1) + ',' + (S * 0.42) + ' Q' + (S * 0.5) + ',' + (S * 0.28) + ' ' + (S * 0.9) + ',' + (S * 0.42) + '" fill="none" stroke="' + c + '" stroke-width="1.4" opacity=".45"/>';
    } else if (name === '体热') {
      for (i = 0; i < 5; i++) s += '<ellipse cx="' + (S * (0.12 + 0.17 * i)) + '" cy="' + (S * (0.32 + (i % 3) * 0.16)) + '" rx="' + (S * 0.09) + '" ry="' + (S * 0.13) + '" fill="' + c + '" class="ccc-codex-heat" style="animation-delay:' + (i * 0.28).toFixed(2) + 's"/>';
    } else if (name === '肌紧') {
      for (i = 0; i < 6; i++) s += '<rect x="' + (S * (0.12 + 0.14 * i)) + '" y="' + (S * 0.08) + '" width="' + (S * 0.016) + '" height="' + (S * 0.84) + '" rx="1" fill="' + c + '" class="ccc-codex-tight" style="animation-delay:' + (i * 0.2).toFixed(2) + 's"/>';
    } else if (name === '痛觉敏') {
      for (i = 0; i < 5; i++) s += '<path d="M' + (S * (0.12 + 0.16 * i)) + ',' + (S * 0.22) + ' L' + (S * (0.18 + 0.16 * i)) + ',' + (S * 0.45) + ' L' + (S * (0.13 + 0.16 * i)) + ',' + (S * 0.55) + ' L' + (S * (0.2 + 0.16 * i)) + ',' + (S * 0.8) + '" fill="none" stroke="' + c + '" stroke-width="1.6" class="ccc-codex-pulse" style="animation-delay:' + (i * 0.3).toFixed(2) + 's"/>';
    } else if (name === '易沾') {
      for (i = 0; i < 7; i++) s += '<circle cx="' + (S * (0.12 + (i * 0.13) % 0.76)) + '" cy="' + (S * (0.25 + (i % 4) * 0.16)) + '" r="' + (1.4 + (i % 3) * 0.7) + '" fill="' + c + '" class="ccc-tfx-drop" style="animation-delay:' + (i * 0.37).toFixed(2) + 's"/>';
    } else {
      s += '<ellipse cx="' + (S / 2) + '" cy="' + (S / 2) + '" rx="' + (S * 0.35) + '" ry="' + (S * 0.3) + '" fill="' + c + '" opacity=".12"/>';
    }
    return s;
  }

//__U430 codexSemenShapes__
  function codexSemenShapes(name, c, S) {
    var s = '', i;
    if (name === '淫浸' || name === '润袋') {
      for (i = 0; i < 7; i++) {
        var cx = S * (0.12 + 0.13 * i), cy = S * (0.55 + 0.18 * (i % 3));
        s += '<g class="ccc-tfx-bub" style="animation-delay:' + (i * 0.38).toFixed(2) + 's">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + (S * 0.045) + '" fill="none" stroke="' + c + '" stroke-width="1.3"/>' +
          '<circle cx="' + (cx - 1) + '" cy="' + (cy - 1) + '" r="0.8" fill="' + c + '"/></g>';
      }
    } else if (name === '溢满反哺') {
      for (i = 0; i < 6; i++) s += '<circle cx="' + (S * (0.12 + 0.13 * i)) + '" cy="' + (S * (0.25 + 0.15 * (i % 3))) + '" r="' + (S * 0.025) + '" fill="' + c + '" class="ccc-codex-dot" style="animation-delay:' + (i * 0.18).toFixed(2) + 's"/>';
      for (i = 0; i < 3; i++) s += '<path d="M' + (S * 0.1) + ',' + (S * (0.72 + 0.06 * i)) + ' q' + (S * 0.4) + ',' + (S * 0.06) + ' ' + (S * 0.8) + ',0" fill="none" stroke="' + c + '" stroke-width="2" class="ccc-tfx-surge" style="animation-delay:' + (i * 0.7).toFixed(2) + 's"/>';
    } else if (name === '暖流' || name === '润养') {
      for (i = 0; i < 2; i++) s += '<circle cx="' + (S / 2) + '" cy="' + (S / 2) + '" r="' + (S * (0.18 + 0.12 * i)) + '" fill="none" stroke="' + c + '" stroke-width="2.4" class="ccc-tfx-ring" style="animation-delay:' + (i * 0.8).toFixed(2) + 's"/>';
    } else {
      for (i = 0; i < 8; i++) s += '<circle cx="' + (S * (0.1 + 0.11 * i)) + '" cy="' + (S * (0.25 + 0.15 * (i % 3))) + '" r="' + (S * 0.025) + '" fill="' + c + '" class="ccc-codex-dot" style="animation-delay:' + (i * 0.18).toFixed(2) + 's"/>';
    }
    return s;
  }

//__U431 shadeHex__
  function shadeHex(hex, ratio) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return hex || '#2a2038';
    var n = parseInt(m[1], 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var k = Math.max(0, Math.min(1, Number(ratio) || 0));
    var dark = [16, 10, 30];
    return '#' + [r, g, b].map(function (v, i) {
      return Math.round(v * (1 - k) + dark[i] * k);
    }).map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }

//__U432 nectarFxPaint__
  function nectarFxPaint(el, name, catId, big) {
    if (!el) return;
    var c = nectarRingColor(name);
    el.className = (big ? 'ccc-codex-fx-big' : 'ccc-codex-fx') + ' ccc-codex-fx-female';
    el.innerHTML = '';
    el.style.background = '';
    if (catId === 'nectarFlavor') {
      el.classList.add('nfx-flavor');
      el.style.background = 'linear-gradient(150deg, ' + c + ' 0%, ' + shadeHex(c, 0.55) + ' 100%)';
    } else if (catId === 'nectarBody') {
      el.classList.add('nfx-stripes');
      /* 周期 12px：小方块（约 30px）看得到 2–3 道，大方块（约 77px）看得到 6 道；
       * background-size 与周期一致，位移 12px 正好无缝循环。 */
      el.style.background = 'repeating-linear-gradient(135deg, ' + c + ' 0 5px, rgba(0,0,0,0) 5px 12px)';
      el.style.backgroundSize = '12px 12px';
    } else {
      el.classList.add('nfx-particles');
      var dots = '';
      for (var i = 0; i < 8; i++) {
        dots += '<i style="left:' + (6 + (i * 37) % 82) + '%;top:' + (8 + (i * 29) % 78) + '%;' +
          'background:' + c + ';animation-delay:' + (i * 0.31).toFixed(2) + 's"></i>';
      }
      el.innerHTML = '<span class="nfx-dots">' + dots + '</span>';
    }
  }

//__U433 codexFlavorShapes__
  function codexFlavorShapes(kind, c, S) {
    var s = '', i;
    if (kind === 'smoke') {
      for (i = 0; i < 3; i++) s += '<path d="M' + (S * (0.32 + 0.12 * i)) + ',' + (S * 0.9) + ' q6,-16 0,-32 q-6,-16 0,-26" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linecap="round" class="ccc-tfx-smoke" style="animation-delay:' + (i * 0.6).toFixed(2) + 's"/>';
    } else if (kind === 'drops') {
      for (i = 0; i < 4; i++) s += '<circle cx="' + (S * (0.2 + 0.16 * i)) + '" cy="' + (S * (0.3 + 0.1 * (i % 2))) + '" r="2" fill="' + c + '" class="ccc-tfx-drop" style="animation-delay:' + (i * 0.5).toFixed(2) + 's"/>';
    } else if (kind === 'ripples') {
      for (i = 0; i < 3; i++) s += '<path d="M' + (S * 0.1) + ',' + (S * (0.7 + 0.08 * i)) + ' q' + (S * 0.4) + ',' + (S * 0.05) + ' ' + (S * 0.8) + ',0" fill="none" stroke="' + c + '" stroke-width="1" class="ccc-tfx-ripple" style="animation-delay:' + (i * 1.0).toFixed(2) + 's"/>';
    } else if (kind === 'fog') {
      for (i = 0; i < 3; i++) s += '<ellipse cx="' + (S * (0.3 + 0.2 * i)) + '" cy="' + (S * (0.55 + 0.1 * (i % 2))) + '" rx="' + (S * 0.2) + '" ry="' + (S * 0.1) + '" fill="' + c + '" class="ccc-tfx-fog" style="animation-delay:' + (i * 0.9).toFixed(2) + 's"/>';
    } else if (kind === 'silt') {
      for (i = 0; i < 6; i++) s += '<circle cx="' + (S * (0.15 + 0.13 * i)) + '" cy="' + (S * (0.3 + 0.12 * (i % 3))) + '" r="1.2" fill="' + c + '" class="ccc-tfx-silt" style="animation-delay:' + (i * 0.4).toFixed(2) + 's"/>';
    } else if (kind === 'ring') {
      for (i = 0; i < 2; i++) s += '<circle cx="' + (S / 2) + '" cy="' + (S / 2) + '" r="' + (S * (0.2 + 0.12 * i)) + '" fill="none" stroke="' + c + '" stroke-width="2" class="ccc-tfx-ring" style="animation-delay:' + (i * 0.8).toFixed(2) + 's"/>';
    }
    return s;
  }

//__U434 renderCodexPage__
  function renderCodexPage(root, s) {
    var ph = document.createElement('div');
    ph.className = 'page-head';
    ph.innerHTML = '<div class="eyebrow">Codex</div><div class="h1">图鉴</div><div class="sub">男性的风味与精液，女性的爱液与体质</div>';
    root.appendChild(ph);
    renderCodexBody(root, s);
  }

//__U435 renderCodexPanelPage__
  function renderCodexPanelPage(root, s) {
    var head = document.createElement('div');
    head.className = 'ccc-card';
    head.appendChild(makeHeader('图鉴'));
    head.appendChild(makeNote('男性的风味与精液，女性的爱液与体质。' +
      '男性：风味靠「风味感知」闻到或直接品尝，体质 / 精液效果要对应的感知；' +
      '女性：风味 / 体质 / 爱液效果要在肉鼎炼化过带该 tag 的爱液才会收录。'));
    root.appendChild(head);
    renderCodexBody(root, s);
  }

//__U436 renderCodexBody__
  function renderCodexBody(root, s) {
    var store = codexStore(s);

    var head = document.createElement('div');
    head.className = 'ccc-card';
    var tp = codexTotalProgress();
    head.appendChild(makeNote('男性：已收录 ' + tp.known + ' / ' + tp.total + ' 条。'));
    head.appendChild(makeNote('风味靠「风味感知」闻到，或直接品尝；体质与精液效果分别需要「体质感知」「精液感知」。'));
    var bar = document.createElement('div');
    bar.className = 'ccc-codex-bar';
    var fill = document.createElement('i');
    fill.style.width = (tp.total > 0 ? (tp.known / tp.total) * 100 : 0) + '%';
    bar.appendChild(fill);
    head.appendChild(bar);
    root.appendChild(head);

    /* 0.49.0：图鉴分成男性 / 女性两大块。
     * 男性沿用「感知 / 品尝」解锁；女性按「肉鼎炼化过带该 tag 的爱液」解锁（本版起）。 */
    root.appendChild(codexGroupHeader('男性 NPC 图鉴总览', '风味 · 体质 · 精液效果'));
    CODEX_CATS.forEach(function (cat) {
      root.appendChild(buildCodexSection(cat, s, store));
    });

    root.appendChild(codexGroupHeader('女性 NPC 图鉴总览', '风味 · 体质 · 爱液效果'));
    NECTAR_CODEX_CATS.forEach(function (cat) {
      root.appendChild(buildNectarCodexSection(cat, s, store));
    });

    /* 0.57.0：第三块「特殊」——特殊精液 / 特殊爱液。永远可见、不参与 tag 收录进度。 */
    root.appendChild(codexGroupHeader('特殊图鉴总览',
      '特殊精液 · 特殊爱液（只记外观与来源，不分效果）'));
    SPECIAL_CODEX_CATS.forEach(function (cat) {
      root.appendChild(buildLiquidCodexSection(cat, s));
    });

    /* 0.62.0：第四块「丹方」——种类 → 女用 / 男用 → 全部条目（未解锁也占位） */
    root.appendChild(codexGroupHeader('丹方图鉴总览',
      'tag 丹 · 女用 / 男用（按种类分层，未解锁的显示 ？？？；以后还会有别的种类）'));
    PILL_KINDS.forEach(function (kind) {
      DANFANG_USES.forEach(function (u) {
        root.appendChild(buildDanfangSection(kind, u, s));
      });
    });
  }

//__U437 buildDanfangSection__
  function buildDanfangSection(kind, useCat, s) {
    var all = danfangCatalogue(kind.id, useCat.id);
    /* 兜底：有丹方但不在目录里的（理论上不该有），也要显示，绝不隐藏 */
    (s.blueprints || []).forEach(function (b) {
      if ((b.kind || 'tag') !== kind.id) return;
      if ((b.use || pillUse(b.cat)) !== useCat.id) return;
      if (all.some(function (x) { return x.cat === b.cat && x.name === b.name; })) return;
      all.push({ kind: kind.id, use: useCat.id, cat: b.cat, name: b.name, extra: true });
    });
    var known = all.filter(function (x) { return !!findBlueprint(s, kind.id, useCat.id, x.cat, x.name); });
    var card = document.createElement('div');
    card.className = 'ccc-card ccc-codex-card-danfang';
    card.appendChild(makeHeader(kind.label + ' · ' + useCat.label + '　' +
      known.length + ' / ' + all.length));
    card.appendChild(makeNote('丹方永久有效；点开看效果说明和需要的材料。没解锁的显示 ？？？。'));

    var detail = document.createElement('div');
    detail.className = 'ccc-donor-detail';
    detail.style.display = 'none';
    var cards = [];

    function select(item, bp, el) {
      capturePanelScroll();
      cards.forEach(function (x) { x.classList.toggle('selected', x === el); });
      detail.innerHTML = '';
      var title = document.createElement('div');
      title.className = 'ccc-donor-title';
      title.textContent = bp ? (item.name + '　·　' + kind.label + ' · ' + useCat.label +
        '　·　' + tagCatLabel(item.cat)) : '？？？';
      detail.appendChild(title);

      if (!bp) {
        detail.appendChild(makeNote('还没解锁。去肉鼎炼化：' +
          (useCat.id === 'male' ? '「男方精液 + 主角爱液」炼他的风味 / 体质 / 精液效果。'
            : '「她的爱液 + 主角爱液」炼她的风味 / 体质 / 爱液效果。')));
      } else {
        var eff = tagEffectText(item.name);
        detail.appendChild(makeNote('效果：' + (eff || '表现层，暂无效果说明。')));
        var rec = recipeOf(bp);
        detail.appendChild(makeNote('材料：' + (recipeTotal(rec) ? recipeText(rec) : '（空配方）') +
          '　·　共 ' + recipeTotal(rec) + ' ml'));
        var have = pillList(s).filter(function (p) {
          return p.cat === item.cat && p.name === item.name &&
            (p.use || pillUse(p.cat)) === useCat.id;
        }).length;
        detail.appendChild(makeNote('现有丹药：' + have + ' 颗　·　已炼 ' +
          (Number(bp.made) || 0) + ' 颗　·　来源 ' + bp.from));
      }
      detail.style.display = 'block';
      restorePanelScroll();
    }

    var grid = document.createElement('div');
    grid.className = 'ccc-codex-grid';
    all.forEach(function (item) {
      var bp = findBlueprint(s, kind.id, useCat.id, item.cat, item.name);
      var el = document.createElement('div');
      el.className = 'ccc-codex-card ccc-codex-card-danfangitem' + (bp ? '' : ' codex-unknown');
      el.tabIndex = 0;
      el.title = bp ? item.name : '？？？';
      el.setAttribute('data-ccc-key', 'danfang:' + kind.id + ':' + useCat.id + ':' + item.cat + ':' + item.name);
      el.setAttribute('data-known', bp ? '1' : '0');

      var sw = document.createElement('span');
      sw.className = 'ccc-codex-fx ccc-codex-fx-danfang ' +
        (useCat.id === 'male' ? 'is-male' : 'is-female') + (bp ? '' : ' is-locked');
      sw.textContent = bp
        ? (item.cat === 'semen' ? '精' : item.cat === 'flavor' ? '味' : item.cat === 'body' ? '体' : '液')
        : '？';
      el.appendChild(sw);

      var info = document.createElement('div');
      info.className = 'ccc-codex-info';
      info.appendChild(makeSpan(bp ? item.name : '？？？', 'ccc-codex-name'));
      info.appendChild(makeSpan(tagCatLabel(item.cat) + (bp ? ' · ' +
        pillList(s).filter(function (p) {
          return p.cat === item.cat && p.name === item.name &&
            (p.use || pillUse(p.cat)) === useCat.id;
        }).length : ''), 'ccc-codex-sub'));
      el.appendChild(info);

      el.addEventListener('click', function () { noteScrollAnchor(el); select(item, bp, el); });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(item, bp, el); }
      });

      cards.push(el);
      grid.appendChild(el);
    });

    card.appendChild(grid);
    card.appendChild(detail);
    return card;
  }

//__U438 buildLiquidCodexSection__
  function buildLiquidCodexSection(cat, s) {
    var list = liquidList(cat.id);
    var card = document.createElement('div');
    card.className = 'ccc-card ccc-codex-card-liquid';
    card.appendChild(makeHeader(cat.label + '　' + list.length + ' 条'));
    card.appendChild(makeNote(cat.id === 'specialSemen'
      ? '普通精液要品尝过才会登记；普通精液 / 混合精液不计入上面的 tag 收录进度。'
      : (cat.id === 'specialBody'
        ? '混合体质 / 魅魔体质是额外登记条目，不计入上面的 tag 收录进度。'
        : '女 NPC 爱液与神秘爱液初始可见；魅魔爱液要赋相 2+ 爱液效果才会登记。')));

    var detail = document.createElement('div');
    detail.className = 'ccc-donor-detail';
    detail.style.display = 'none';
    var cards = [];

    function select(item, el) {
      capturePanelScroll();
      cards.forEach(function (x) { x.classList.toggle('selected', x === el); });
      detail.innerHTML = '';
      var title = document.createElement('div');
      title.className = 'ccc-donor-title';
      title.textContent = item.name + '　·　' + item.who;
      detail.appendChild(title);

      var big = document.createElement('div');
      liquidSwatch(big, item, true);
      detail.appendChild(big);

      detail.appendChild(makeNote('外观：' + item.look));
      detail.appendChild(makeNote('来源：' + item.from));
      detail.appendChild(makeNote('现状：' + item.state));
      detail.style.display = 'block';
      restorePanelScroll();
    }

    var grid = document.createElement('div');
    grid.className = 'ccc-codex-grid';
    list.forEach(function (item) {
      var unlocked = specialLiquidUnlocked(item, s);
      var el = document.createElement('div');
      el.className = 'ccc-codex-card ccc-codex-card-liquiditem' + (unlocked ? '' : ' ccc-codex-locked');
      el.tabIndex = 0;
      el.title = unlocked ? item.name : '？？？';
      el.setAttribute('data-ccc-key', 'liquid:' + item.id);

      var sw = document.createElement('span');
      if (unlocked) liquidSwatch(sw, item, false);
      else {
        sw.className = 'ccc-codex-fx ccc-codex-fx-liquid ccc-codex-fx-locked';
        sw.textContent = '？';
      }
      el.appendChild(sw);

      var info = document.createElement('div');
      info.className = 'ccc-codex-info';
      info.appendChild(makeSpan(unlocked ? item.name : '？？？', 'ccc-codex-name'));
      info.appendChild(makeSpan(unlocked ? item.who : '未解锁', 'ccc-codex-sub'));
      el.appendChild(info);

      el.addEventListener('click', function () {
        noteScrollAnchor(el);
        if (!unlocked) { log('特殊图鉴：尚未解锁。'); return; }
        select(item, el);
      });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          if (!unlocked) return;
          select(item, el);
        }
      });

      cards.push(el);
      grid.appendChild(el);
    });

    card.appendChild(grid);
    card.appendChild(detail);
    return card;
  }

//__U439 codexGroupHeader__
  function codexGroupHeader(title, sub) {
    var d = document.createElement('div');
    d.className = 'ccc-codex-group';
    var t = document.createElement('div');
    t.className = 'ccc-codex-group-title';
    t.textContent = title;
    var u = document.createElement('div');
    u.className = 'ccc-codex-group-sub';
    u.textContent = sub;
    d.appendChild(t);
    d.appendChild(u);
    return d;
  }

//__U440 buildNectarCodexSection__
  function buildNectarCodexSection(cat, s, store) {
    var list = codexList(cat.id);
    var lcat = NECTAR_CAT_LEARNED[cat.id];
    var bucket = store[cat.id] || (store[cat.id] = {});

    function learnedOf(name) {
      if (!lcat) return null;
      var arr = (s.learned && s.learned[lcat]) || [];
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && arr[i].name === name) return arr[i];
      }
      return null;
    }

    /* 解锁 = 在肉鼎炼化过带这个 tag 的爱液。新档走 s.codex（有收录天数），
     * 旧档只有 s.learned，就按 s.learned 兜底，避免老玩家被反锁。 */
    function recOf(name) {
      var rec = bucket[name];
      var lr = learnedOf(name);
      if (rec) {
        if (!rec.from && lr) rec.from = lr.from;
        return rec;
      }
      return lr ? { n: 1, day: null, from: lr.from } : null;
    }

    var knownCount = list.filter(function (x) { return !!recOf(x.name); }).length;

    var card = document.createElement('div');
    card.className = 'ccc-card ccc-codex-card-female';
    card.appendChild(makeHeader(cat.label + '　' + knownCount + ' / ' + list.length));
    card.appendChild(makeNote('炼化过带该 tag 的爱液才收录 · 赋相装配后生效。'));

    var detail = document.createElement('div');
    detail.className = 'ccc-donor-detail';
    detail.style.display = 'none';
    var cards = [];

    function select(item, el, rec) {
      capturePanelScroll();
      cards.forEach(function (x) { x.classList.toggle('selected', x === el); });
      detail.innerHTML = '';
      var title = document.createElement('div');
      title.className = 'ccc-donor-title';
      title.textContent = rec ? item.name : '？？？';
      detail.appendChild(title);

      if (!rec) {
        detail.appendChild(makeNote('还没在肉鼎里炼化过带这个 tag 的爱液。'));
      } else {
        var big = document.createElement('div');
        nectarFxPaint(big, item.name, cat.id, true);
        detail.appendChild(big);

        var eff = nectarTagText(item.name);
        if (eff) detail.appendChild(makeNote('效果：' + eff));
        detail.appendChild(makeNote('来源：' + (rec.from || '肉鼎') +
          (rec.day != null ? ' · 首次收录第 ' + rec.day + ' 天' : '')));
        detail.appendChild(makeNote(cat.label + ' · 赋相装配后生效'));
      }
      detail.style.display = 'block';
      restorePanelScroll();
    }

    var grid = document.createElement('div');
    grid.className = 'ccc-codex-grid';
    list.forEach(function (item) {
      var rec = recOf(item.name);
      var known = !!rec;

      var el = document.createElement('div');
      el.className = 'ccc-codex-card ccc-codex-card-nectar' + (known ? '' : ' unknown');
      el.tabIndex = 0;
      el.title = known ? item.name : '未解锁';
      el.setAttribute('data-ccc-key', 'codex:' + cat.id + ':' + item.def.id);

      var sw = document.createElement('span');
      if (known) {
        nectarFxPaint(sw, item.name, cat.id, false);
      } else {
        sw.className = 'ccc-codex-fx codex-unknown';
      }
      el.appendChild(sw);

      var info = document.createElement('div');
      info.className = 'ccc-codex-info';
      info.appendChild(makeSpan(known ? item.name : '？？？', 'ccc-codex-name'));
      info.appendChild(makeSpan(known ? cat.label : '未解锁', 'ccc-codex-sub'));
      el.appendChild(info);

      el.addEventListener('click', function () { noteScrollAnchor(el); select(item, el, rec); });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(item, el, rec); }
      });

      cards.push(el);
      grid.appendChild(el);
    });

    card.appendChild(grid);
    card.appendChild(detail);
    return card;
  }

//__U441 buildCodexSection__
  function buildCodexSection(cat, s, store) {
    var list = codexList(cat.id);
    var prog = codexProgress(cat.id);

    var card = document.createElement('div');
    card.className = 'ccc-card';
    card.appendChild(makeHeader(cat.label + '　' + prog.known + ' / ' + prog.total));

    var detail = document.createElement('div');
    detail.className = 'ccc-donor-detail';
    detail.style.display = 'none';
    var cards = [];

    function select(item, el, known, rec) {
      capturePanelScroll();
      cards.forEach(function (x) { x.classList.toggle('selected', x === el); });
      detail.innerHTML = '';
      var title = document.createElement('div');
      title.className = 'ccc-donor-title';
      title.textContent = known ? item.name : '？？？';
      detail.appendChild(title);

      if (known) {
        var big = document.createElement('div');
        big.className = 'ccc-codex-fx-big';
        if (cat.id === 'flavor') big.style.background = flavorBackground(item.name);
        big.innerHTML = tagFxSquare(item.name, cat.id);
        detail.appendChild(big);
      }

      if (!known) {
        detail.appendChild(makeNote(unlockHint(cat.id)));
      } else {
        var eff = tagEffectText(item.name);
        if (eff) detail.appendChild(makeNote('效果：' + eff));
        if (cat.id === 'flavor') {
          if (rec && rec.tasted) {
            detail.appendChild(makeNote('已品尝 · 首次收录第 ' + (rec.day == null ? '?' : rec.day) + ' 天'));
          } else {
            detail.appendChild(makeNote('仅感知到味道，还没有真正尝过。'));
            detail.appendChild(makeNote('首次收录第 ' + (rec && rec.day != null ? rec.day : '?') + ' 天'));
          }
        } else {
          detail.appendChild(makeNote('首次收录第 ' + (rec && rec.day != null ? rec.day : '?') + ' 天 · 接触 ' + ((rec && rec.n) || 1) + ' 次'));
        }
      }
      detail.style.display = 'block';
      restorePanelScroll();
    }

    var grid = document.createElement('div');
    grid.className = 'ccc-codex-grid';
    list.forEach(function (item) {
      var rec = (store[cat.id] || {})[item.name] || null;
      var known = !!rec;

      var el = document.createElement('div');
      el.className = 'ccc-codex-card' + (known ? '' : ' unknown');
      el.tabIndex = 0;
      el.title = known ? item.name : '未收录';
      el.setAttribute('data-ccc-key', 'codex:' + cat.id + ':' + item.def.id);

      var sw = document.createElement('span');
      sw.className = 'ccc-codex-fx';
      if (!known) {
        sw.classList.add('codex-unknown');
      } else {
        if (cat.id === 'flavor') sw.style.background = flavorBackground(item.name);
        sw.innerHTML = tagFxSquare(item.name, cat.id);
      }
      el.appendChild(sw);

      var info = document.createElement('div');
      info.className = 'ccc-codex-info';
      info.appendChild(makeSpan(known ? item.name : '？？？', 'ccc-codex-name'));
      info.appendChild(makeSpan(codexSubText(cat.id, rec), 'ccc-codex-sub'));
      el.appendChild(info);

      el.addEventListener('click', function () { noteScrollAnchor(el); select(item, el, known, rec); });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(item, el, known, rec); }
      });

      cards.push(el);
      grid.appendChild(el);
    });

    card.appendChild(grid);
    card.appendChild(detail);
    return card;
  }

//__U442 codexSubText__
  function codexSubText(catId, rec) {
    if (!rec) return '未收录';
    var parts = [];
    if (catId === 'flavor') parts.push(rec.tasted ? '已品尝' : '仅感知');
    else parts.push(catId === 'body' ? '体质' : '精液效果');
    if ((rec.n || 1) > 1) parts.push('接触 ' + rec.n + ' 次');
    return parts.join(' · ');
  }

//__U443 codexEffectText__
  function codexEffectText(catId, item) {
    if (!item || !item.def) return '';
    var eff = tagEffectText(item.name);
    if (!eff) return '';
    return catId === 'flavor' ? ('品尝：' + eff) : eff;
  }

//__U444 unlockHint__
  function unlockHint(catId) {
    if (catId === 'flavor') return '学会「风味感知」后遇到带风味的 NPC，或直接品尝，即可收录。';
    return '学会「体质感知」「精液感知」后，接触带该 tag 的精液即可收录。';
  }

//__U445 SKILL_COLORS__
  var SKILL_COLORS = { cap: '#6fc7d8', ess: '#e0b35a', abs: '#e27a9f', sense: '#b49cff', tech: '#ff9f6e' };

//__U446 skillFindDef__
  function skillFindDef(defs, id) {
    for (var i = 0; i < defs.length; i++) if (defs[i].id === id) return defs[i];
    return null;
  }

//__U447 SKILL_FLAVOR__
  var SKILL_FLAVOR = {
    'store': [
      '第一次被灌到装不下的时候，我才知道自己原来能装这么多。扶着桌沿站了很久，膝盖半天使不上劲。',
      '后来才发现，那天只是开始。现在他灌满我，我也只觉得里面沉了一点——好像我天生就该这么深。'
    ],
    'taste': [
      '嘴里能多含一会儿了。他射进来的时候，我舍不得咽，想多尝一会儿那个味道。',
      '攒了几个人的再一起咽，现在我也做得出来了。味道赖在舌根，喝几口水也压不下去。'
    ],
    'nourish': [
      '袋腔被撑开一点以后，身上能同时暖着的地方变多了。有时候坐着，会突然觉得小腹深处压着一小团热。',
      '几个地方一起被滋养的时候，我整个人像泡在温水里。脚下轻飘飘的，可我还想要更多。'
    ],
    'tag': [
      '身上能同时留下的味道多了一种。走神的时候，那些气味会一起涌回来，我得按住膝盖才坐得住。',
      '几种味道叠在一起时，我分不出是哪一种先要了我的命。人还坐着，身体已经先认输。'
    ],
    'ess': [
      '身体能装下的东西，比我想的要深。第一次攒到满的时候，小腹沉得我直不起腰。',
      '攒得越多，皮肤就越绷，像随时会从毛孔里溢出来。',
      '溢满的感觉会顺着脊椎往上爬。我开始喜欢逼近边缘的那种慌。',
      '再多我也装得下。身体像被撑大了，怎么填都不够。',
      '现在我动一下，都听得见自己里面在响。连呼吸都是甜的。'
    ],
    'abs': [
      '后面也开始吃了。第一次被射在里面，火辣辣地烧，我却莫名觉得踏实。',
      '嘴里的东西不再只是咽下去，会被直接吸走。喉咙里空落落的，反而更想要下一口。',
      '连皮肤都在吃。射在身上的东西慢慢渗进去，洗也洗不掉，我只好坐着不动，等它自己渗完。'
    ],
    'sense': [
      '闭上眼我也知道每个袋里还剩多少。那份重量压在小腹上，像一只手按着。',
      '甜的、咸的、腥的，还没入口，我就已经在舌尖上把它们一种一种分开。',
      '他还没开口，我就已经知道今晚会疼在哪里。',
      '这一发会让我变成什么样，他还没射，我就已经知道了。'
    ],
    'tech-rhythm': [
      '换过几个地方之后，他射出来的那一刻，我会跟着一起颤。',
      '碰过的地方比平时多，第一次射进来的时候，我能清楚地感觉到有多深。',
      '身上几乎每个地方都留下他的痕迹。他射完我还撑得住，甚至还能再来一次。'
    ],
    'tech-pressure': [
      '他被我磨到只剩半口气的时候，射出来的样子特别好看，眼睛都找不到焦点。',
      '他越没力气，我越清楚下一次该从哪里使劲。',
      '他彻底没力气了，我却还有精神。看着他被我榨干的样子，我很满足。'
    ],
    'tech-aftercare': [
      '做完以后那股满足还挂在身上，我靠着墙，半天没缓过来。',
      '这一场去了不止一次，下一场开始时，我身上还留着他的温度。',
      '高潮过的身体记得那种热度。下一次他刚碰到我的腰，我就自己迎上去了。'
    ],
    'tech-aftertaste': [
      '品过之后，味道会停在喉咙口，像没咽干净。',
      '再遇到同一个人，我光是闻到，就想起那晚。',
      '味道对上的那一刻，我几乎当场就去了。'
    ],
    'tech-scent': [
      '我记住了他身上的味道，比脸还清楚。',
      '那股味道一靠近，我的半边身子就先松下来，他还没碰我。',
      '闻到就知道是他。身体会先一步起反应，拦都拦不住。'
    ]
  };

//__U448 skillDefs__
  function skillDefs(s) {
    var defs = [];
    var TECH_SHORT = {
      rhythm: ['满足+30', '+1 ml', '回 1 体力'],
      pressure: ['满足+50', '消耗−1', '回 1 体力'],
      aftercare: ['满足+50', '下场+1体力', '+1 ml'],
      aftertaste: ['满足+10', '+1 ml', '满足+100'],
      scent: ['记入图鉴', '他性欲+10', '+1 ml']
    };
    var LADDER = [10, 20, 40, 60, 80, 100];

    defs.push({
      id: 'store', sys: 'cap', name: '储精袋容量',
      pre: '初袋·赏味', req: '双袋装满；Lv2 需身体素质 3', trig: '长睡 ≥' + nourishDreamMinutes() + '（两阶段）', cost: '无（消耗双袋）',
      cur: Math.max(0, Math.min(2, (s.bagStage || 1) - 1)),
      levels: [
        {
          text: '袋腔 10 → 30 ml', short: '10→30',
          can: function () { return s.bagStage === 1 && bothBagsFull(s) && !s.pendingUpgrade; },
          act: function () { return requestBagUpgrade('bagExpand'); }
        },
        {
          text: '袋腔 30 → 80 ml', short: '30→80',
          can: function () { return s.bagStage === 2 && bothBagsFull(s) && nourishLevel('Physical') >= 3 && !s.pendingUpgrade; },
          act: function () { return requestBagUpgrade('abyssCapacity'); }
        }
      ]
    });

    defs.push({
      id: 'taste', sys: 'cap', name: '赏味袋容量',
      pre: '初袋·赏味', req: '—', trig: '点击升级', cost: '5 / 10 精华',
      cur: s.bagUpgrades.taste || 0,
      levels: [
        {
          text: '赏味袋 10 → 15 ml', short: '10→15',
          can: function () { return s.bagUpgrades.taste === 0 && s.essence >= 5; },
          act: function () { return upgradeTasteBagCap(); }
        },
        {
          text: '赏味袋 15 → 20 ml', short: '15→20',
          can: function () { return s.bagUpgrades.taste === 1 && s.essence >= 10; },
          act: function () { return upgradeTasteBagCap(); }
        }
      ]
    });

    defs.push({
      id: 'nourish', sys: 'cap', name: '滋补袋容量',
      pre: '滋补袋已长成', req: '—', trig: '点击升级', cost: '5 / 10 精华',
      cur: s.bagUpgrades.nourish || 0,
      levels: [
        {
          text: '滋补袋 10 → 15 ml；槽 3 → 4', short: '10→15；槽3→4',
          can: function () { return s.nourishBag.unlocked && s.bagUpgrades.nourish === 0 && s.essence >= 5; },
          act: function () { return upgradeNourishBagCap(); }
        },
        {
          text: '滋补袋 15 → 20 ml；槽 4 → 5', short: '15→20；槽4→5',
          can: function () { return s.nourishBag.unlocked && s.bagUpgrades.nourish === 1 && s.essence >= 10; },
          act: function () { return upgradeNourishBagCap(); }
        }
      ]
    });

    var capIdx = LADDER.indexOf(s.essenceCap);
    if (capIdx < 0) capIdx = 0;
    defs.push({
      id: 'ess', sys: 'ess', name: '精华上限',
      pre: '袋档 ' + capStageRequirement(s.essenceCap), req: '精华满 + 双袋满', trig: '长睡 ≥' + nourishDreamMinutes(), cost: '无（升级后精华清零）',
      cur: capIdx,
      levels: LADDER.slice(1).map(function (next, i) {
        return {
          text: '精华上限 ' + LADDER[i] + ' → ' + next, short: LADDER[i] + '→' + next,
          can: function () {
            return s.essenceCap === LADDER[i] && nextEssenceCap(s.essenceCap) === next &&
              s.bagStage >= capStageRequirement(s.essenceCap) && s.essence >= s.essenceCap &&
              bothBagsFull(s) && !s.pendingUpgrade && !s.pendingPerception;
          },
          act: function () { return requestCapUpgrade(); }
        };
      })
    });

    defs.push({
      id: 'abs', sys: 'abs', name: '吸收等级',
      pre: '—', req: 'Lv2 cap 10；Lv3 cap 20；Lv4 cap 40', trig: '点击解锁',
      cost: absorbUnlockCost(2) + ' / ' + absorbUnlockCost(3) + ' / ' + absorbUnlockCost(4) +
        ' 精华',
      cur: (s.unlocks.anal ? 1 : 0) + (s.unlocks.swallow ? 1 : 0) + (s.unlocks.body ? 1 : 0),
      levels: [
        {
          text: '吸收 2 · 肛门残留', short: '肛门',
          can: function () { return !s.unlocks.anal && s.essenceCap >= 10 && s.essence >= 5; },
          act: function () { return unlockAbsorbLevel(2); }
        },
        {
          text: '吸收 3 · 口腔残留', short: '口腔',
          can: function () { return s.unlocks.anal && !s.unlocks.swallow && s.essenceCap >= 20 && s.essence >= 10; },
          act: function () { return unlockAbsorbLevel(3); }
        },
        {
          text: '吸收 4 · 体表残留', short: '体表',
          can: function () { return s.unlocks.swallow && !s.unlocks.body && s.essenceCap >= 40 && s.essence >= 20; },
          act: function () { return unlockAbsorbLevel(4); }
        }
      ]
    });

    var senseCur = s.skills.certifier ? 5 : s.skills.senseSemen ? 4 : s.skills.senseBody ? 3 : s.skills.senseFlavor ? 2 : s.skills.senseCapacity ? 1 : 0;
    defs.push({
      id: 'sense', sys: 'sense', name: '感官',
      pre: '—', req: 'Lv2 cap 10；Lv3 袋档 2 + cap 20；Lv4 袋档 3 + cap 40；Lv5 精液感知',
      trig: '长睡 ≥' + nourishDreamMinutes(), cost: '免费 / 5 / 12 / 24 / 30 精华',
      cur: senseCur,
      levels: [
        {
          text: '容量感知：魅魔手记 + 容量信息', short: '容量/手记',
          can: function () { return !s.skills.senseCapacity; },
          act: function () { return unlockCapacitySense(); }
        },
        {
          text: '风味感知：解锁风味标签', short: '风味标签',
          can: function () { return s.skills.senseCapacity && !s.skills.senseFlavor && s.essenceCap >= 10 && s.essence >= 5 && !s.pendingUpgrade && !s.pendingPerception; },
          act: function () { return requestPerception('senseFlavor'); }
        },
        {
          text: '体质感知：解锁体质标签', short: '体质标签',
          can: function () { return s.skills.senseFlavor && !s.skills.senseBody && s.essenceCap >= 20 && s.bagStage >= 2 && s.essence >= 12 && !s.pendingUpgrade && !s.pendingPerception; },
          act: function () { return requestPerception('senseBody'); }
        },
        {
          text: '精液感知：解锁精液效果标签', short: '精液标签',
          can: function () { return s.skills.senseBody && !s.skills.senseSemen && s.essenceCap >= 40 && s.bagStage >= 3 && s.essence >= 24 && !s.pendingUpgrade && !s.pendingPerception; },
          act: function () { return requestPerception('senseSemen'); }
        },
        {
          text: '认证官：可给 3C 候选盖章', short: '认证官',
          can: function () { return s.skills.senseSemen && !s.skills.certifier && s.essenceCap >= 40 && s.bagStage >= 3 && s.essence >= 30 && !s.pendingUpgrade && !s.pendingPerception; },
          act: function () { return requestPerception('certifier'); }
        }
      ]
    });

    TECH_BRANCHES.forEach(function (b) {
      defs.push({
        id: 'tech-' + b.id, sys: 'tech', name: b.name,
        pre: '—', req: '见各等级', trig: '被动 · 遭遇中生效', cost: '5 / 10 / 20 精华',
        cur: techLevel(b.id),
        levels: b.effects.map(function (txt, i) {
          return {
            text: txt, short: TECH_SHORT[b.id][i],
            can: function () { return techLevel(b.id) === i && !techGate(b.id, i + 1) && s.essence >= TECH_COSTS[i]; },
            act: function () { return unlockTechnique(b.id); }
          };
        })
      });
    });

    /* 0.53.0：肉鼎系——子宫外观技能全满后才出现 */
    defs.push({
      id: 'active-lock', sys: 'active', name: '锁养',
      pre: '滋补袋已长成',
      req: '20 精华；升级梦',
      trig: '长睡 ≥' + nourishDreamMinutes(),
      cost: ACTIVE_LOCK_COST + ' 精华',
      cur: activeNourishLock(s).unlocked ? 1 : 0,
      levels: [
        {
          text: '解锁「锁养」：主动开启后，所有滋补效果失效；关闭后恢复，等级不会清空。', short: '锁养',
          can: function () {
            var a = activeNourishLock(s);
            return s.nourishBag.unlocked && !a.unlocked && s.essence >= ACTIVE_LOCK_COST &&
              !dreamSlotBusy(s) && !s.pendingUpgrade && !s.pendingPerception;
          },
          act: function () { return requestActiveSkillUnlock(); }
        }
      ]
    });

    /* 0.53.0：肉鼎系——子宫外观技能全满后才出现 */
    defs.push({
      id: 'cauldron', sys: 'cauldron', name: '肉鼎',
      pre: '储精袋 3 档 + 滋补袋两档（子宫外观全满）',
      req: '双袋装满；精华 ' + CAULDRON_COST, trig: '长睡 ≥' + nourishDreamMinutes(),
      cost: CAULDRON_COST + ' 精华',
      cur: s.cauldron.unlocked ? 1 : 0,
      levels: [
        {
          text: '肉鼎：宫腔底部新器官（炼化容器）', short: '解锁',
          can: function () {
            return !s.cauldron.unlocked && cauldronReady(s) && s.essence >= CAULDRON_COST &&
              bothBagsFull(s) && !s.pendingUpgrade && !s.pendingPerception;
          },
          act: function () { return requestCauldronUnlock(); }
        }
      ]
    });

    return defs;
  }

//__U449 skillNodeEl__
  function skillNodeEl(def, s, onOpen) {
    var cur = Math.max(0, Math.min(def.cur, def.levels.length));
    var next = def.levels[cur];
    var can = !!(next && next.can());
    var el = document.createElement('div');
    el.className = 'ccc-sknode ccc-skc-' + def.sys + (next ? (can ? ' ccc-sk-can' : ' ccc-sk-lock') : ' ccc-sk-max');
    el.setAttribute('data-role', 'skill');
    el.setAttribute('data-skill', def.id);
    el.setAttribute('data-ccc-key', 'skill:' + def.id);

    var nm = document.createElement('span');
    nm.className = 'ccc-sknm';
    nm.textContent = def.name;
    el.appendChild(nm);

    var pips = document.createElement('span');
    pips.className = 'ccc-skpips';
    def.levels.forEach(function (_, i) {
      var pip = document.createElement('i');
      pip.className = 'ccc-skpip' + (i < def.cur ? ' on' : (i === def.cur ? ' next' : ''));
      pips.appendChild(pip);
    });
    el.appendChild(pips);

    var sub = document.createElement('span');
    sub.className = 'ccc-sksub';
    sub.textContent = next ? next.short : '已满级';
    el.appendChild(sub);

    el.addEventListener('click', function () { noteScrollAnchor(el); onOpen(def.id); });
    return el;
  }

//__U450 skillCell__
  function skillCell(header, sub, defs, s, onOpen) {
    var c = document.createElement('div');
    c.className = 'ccc-skcell ccc-skc-' + defs[0].sys;
    var h = document.createElement('div');
    h.className = 'ccc-skh';
    var b = document.createElement('b');
    b.className = 'ccc-skh-b';
    b.textContent = header;
    h.appendChild(b);
    if (sub) {
      var sp = document.createElement('span');
      sp.className = 'ccc-skh-s';
      sp.textContent = sub;
      h.appendChild(sp);
    }
    c.appendChild(h);
    defs.forEach(function (d) { c.appendChild(skillNodeEl(d, s, onOpen)); });
    return c;
  }

//__U451 skillExpandCell__
  function skillExpandCell(defs, s, onOpen) {
    var c = document.createElement('div');
    c.className = 'ccc-skcell ccc-skc-cap';

    var g = document.createElement('div');
    g.className = 'ccc-skgroup';
    var head = document.createElement('div');
    head.className = 'ccc-skgh';
    head.appendChild(makeSpan('扩张 · 袋腔', 'ccc-skgh-b'));
    head.appendChild(makeSpan('共享容量', 'ccc-skgh-s'));
    g.appendChild(head);

    var cols = document.createElement('div');
    cols.className = 'ccc-skecols';
    [['储精袋', '10 → 80', 'store'], ['赏味袋', '10 → 20', 'taste'], ['滋补袋', '10 → 20', 'nourish']].forEach(function (x) {
      var col = document.createElement('div');
      col.className = 'ccc-skeol';
      var h = document.createElement('div');
      h.className = 'ccc-skh';
      h.appendChild(makeSpan(x[0], 'ccc-skh-b'));
      h.appendChild(makeSpan(x[1], 'ccc-skh-s'));
      col.appendChild(h);
      var def = skillFindDef(defs, x[2]);
      if (def) col.appendChild(skillNodeEl(def, s, onOpen));
      cols.appendChild(col);
    });
    g.appendChild(cols);

    c.appendChild(g);
    return c;
  }

//__U452 skillTree__
  function skillTree(card, defs, s, onOpen) {
    var map = document.createElement('div');
    map.className = 'ccc-skillmap';

    var rootN = document.createElement('div');
    rootN.className = 'ccc-skroot';
    rootN.appendChild(makeSpan('初袋·赏味', 'ccc-skroot-b'));
    rootN.appendChild(makeSpan('双袋 + 赏味袋 · 开局已解锁', 'ccc-skroot-s'));
    map.appendChild(rootN);

    var r1 = document.createElement('div');
    r1.className = 'ccc-skrow ccc-skrow-a';
    r1.appendChild(skillExpandCell(defs, s, onOpen));
    r1.appendChild(skillCell('精华 · 上限', '精确数值在主动页', [skillFindDef(defs, 'ess')], s, onOpen));
    r1.appendChild(skillCell('吸收 · 四级', '可重复升级', [skillFindDef(defs, 'abs')], s, onOpen));
    map.appendChild(r1);

    var cut = document.createElement('div');
    cut.className = 'ccc-skcut';
    map.appendChild(cut);

    var r2 = document.createElement('div');
    r2.className = 'ccc-skrow ccc-skrow-b';
    r2.appendChild(skillCell('感知 · 感官', '可重复升级', [skillFindDef(defs, 'sense')], s, onOpen));
    r2.appendChild(skillCell('技巧战斗', '5 个可升级技能', defs.filter(function (d) { return d.sys === 'tech'; }), s, onOpen));
    r2.appendChild(skillCell('肉鼎 · 宫腔', '子宫外观全满后开放', [skillFindDef(defs, 'cauldron')], s, onOpen));
    r2.appendChild(skillCell('主动技能', '解锁后可在主动页开关', [skillFindDef(defs, 'active-lock')], s, onOpen));
    map.appendChild(r2);

    card.appendChild(map);
  }

//__U453 skillDetail__
  function skillDetail(card, def, s, onClose) {

    var h = document.createElement('div');
    h.className = 'ccc-sk-detail-h';
    h.appendChild(makeSpan(def.name, 'ccc-sk-name'));
    h.appendChild(makeSpan('Lv ' + Math.min(def.cur, def.levels.length) + ' / ' + def.levels.length, 'ccc-sk-lv'));
    card.appendChild(h);

    [['前置', def.pre], ['要求', def.req], ['触发条件', def.trig], ['升级成本', def.cost]].forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'ccc-skrow2';
      row.appendChild(makeSpan(r[0], 'ccc-sk-k'));
      row.appendChild(makeSpan(r[1], 'ccc-sk-v'));
      card.appendChild(row);
    });

    var flavors = SKILL_FLAVOR[def.id] || [];
    var fi = Math.min(def.cur, def.levels.length - 1);
    if (flavors[fi]) {
      var fl = document.createElement('div');
      fl.className = 'ccc-skflavor';
      fl.textContent = 'Lv' + (fi + 1) + ' · ' + flavors[fi];
      card.appendChild(fl);
    }

    card.appendChild(makeHeader('升级后效果'));
    var list = document.createElement('div');
    list.className = 'ccc-sklvlist';
    def.levels.forEach(function (lv, i) {
      var row = document.createElement('div');
      row.className = 'ccc-sklv' + (i < def.cur ? ' ccc-sklv-done' : (i === def.cur ? ' ccc-sklv-cur' : ''));
      row.appendChild(makeSpan(i < def.cur ? '✓' : (i === def.cur ? '→' : '·'), 'ccc-sklv-mark'));
      row.appendChild(makeSpan('Lv' + (i + 1), 'ccc-sklv-no'));
      row.appendChild(makeSpan(lv.text, 'ccc-sklv-t'));
      list.appendChild(row);
    });
    card.appendChild(list);

    var next = def.levels[def.cur];
    var can = !!(next && next.can());
    var btn = makeButton(next ? (can ? '升级' : '条件未满足') : '已满级', function () {
      if (!next || !can) return;
      var r = next.act();
      if (r === false) log('升级失败：条件不足或已有预约。');
      if (onClose) onClose();
      refreshPanel();
    });
    btn.disabled = !can;
    card.appendChild(btn);
  }

//__U454 closeSkillPopover__
  function closeSkillPopover() {
    var p = S._skillPop;
    if (!p) return;
    try {
      if (p.backdrop && p.backdrop.parentNode) p.backdrop.parentNode.removeChild(p.backdrop);
      if (p.pop && p.pop.parentNode) p.pop.parentNode.removeChild(p.pop);
    } catch (e) { }
    S._skillPop = null;
  }

//__U455 openSkillPopover__
  function openSkillPopover(host, id, s) {
    var def = skillFindDef(skillDefs(s), id);
    if (!def || !host) return;
    closeSkillPopover();
    if (host.style) host.style.position = 'relative';

    var backdrop = document.createElement('div');
    backdrop.className = 'ccc-pop-backdrop';
    var pop = document.createElement('div');
    pop.className = 'ccc-organ-popover ccc-sk-popover';

    function close() { closeSkillPopover(); }
    bindClick(backdrop, close);

    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'ccc-pop-close';
    x.textContent = '×';
    x.setAttribute('aria-label', '关闭');
    bindClick(x, close);
    pop.appendChild(x);

    skillDetail(pop, def, s, close);
    host.appendChild(backdrop);
    host.appendChild(pop);
    S._skillPop = { backdrop: backdrop, pop: pop, host: host };
  }

//__U456 renderNewSkillsPage__
  function renderNewSkillsPage(root, s) {
    syncBags(s);
    var card = document.createElement('div');
    card.className = 'ccc-card';
    card.appendChild(makeHeader('技能树'));
    card.appendChild(makeNote('根节点：初袋·赏味。当前袋档 ' + s.bagStage + ' / 3。'));

    if (s.pendingUpgrade) {
      var p = s.pendingUpgrade;
      if (p.type === 'bag') {
        card.appendChild(makeNote(p.phase === 'ascend'
          ? '容量预约：双袋已饮尽，重新装满后长睡进入升级梦。'
          : '容量预约：第一次长睡会饮尽双袋，之后重新装满。'));
      } else if (p.type === 'cap') {
        card.appendChild(makeNote('精华上限预约：下次长睡 ≥' + nourishDreamMinutes() + ' 分钟结算，条件不足会保留。'));
      } else if (p.type === 'cauldron') {
        card.appendChild(makeNote('肉鼎解锁预约：双袋装满后长睡 ≥' + nourishDreamMinutes() + ' 分钟长成，条件不足会保留。'));
      } else if (p.type === 'activeSkill') {
        card.appendChild(makeNote('「锁养」解锁预约：已花费 20 精华，长睡 ≥' + nourishDreamMinutes() + ' 分钟进入升级梦。'));
      }
    }
    if (s.upgradeStory) card.appendChild(makeNote('上次升级：' + s.upgradeStory));
    if (s.pendingPerception) {
      var pp = PERCEPTION_SKILLS[s.pendingPerception.skill];
      card.appendChild(makeNote('感知梦已预约：' + (pp ? pp.name : s.pendingPerception.skill) +
        '（已花费 ' + s.pendingPerception.cost + ' 精华）。长睡 ≥' +
        nourishDreamMinutes() + ' 分钟后进入梦境。'));
    }

    var defs = skillDefs(s);
    S._skillDefs = defs;
    var detail = S._skillDetail ? skillFindDef(defs, S._skillDetail) : null;

    if (detail) {
      card.appendChild(makeButton('← 返回技能树', function () {
        S._skillDetail = null;
        refreshPanel();
      }));
      skillDetail(card, detail, s, function () { S._skillDetail = null; });
    } else {
      skillTree(card, defs, s, function (id) {
        openSkillPopover(card, id, s);
      });
      card.appendChild(makeNote('点方块：前置 / 要求 / 触发条件 / 升级成本 / 历史效果。'));
    }
    root.appendChild(card);
  }

//__U457 renderSkillsPage__
  function renderSkillsPage(root, s) {
    return renderNewSkillsPage(root, s);
  }

//__U458 makeTransferControl__
  function makeTransferControl(label, key, onGo) {
    var box = document.createElement('span');
    box.className = 'ccc-tf';
    box.setAttribute('data-ccc-key', key);

    var go = makeButton(label, function () {
      onGo(setVal(current()));
    }, key + ':go');
    box.appendChild(go);

    var spin = document.createElement('span');
    spin.className = 'ccc-tf-spin';

    var up = document.createElement('button');
    up.type = 'button';
    up.className = 'ccc-tf-arrow';
    up.textContent = '▲';
    up.setAttribute('data-ccc-key', key + ':up');
    up.setAttribute('aria-label', '加 1 ml');

    var mid = document.createElement('span');
    mid.className = 'ccc-tf-num-box';
    mid.appendChild(makeSpan('（', 'ccc-tf-paren'));
    var num = document.createElement('input');
    num.type = 'text';
    num.className = 'ccc-tf-num';
    num.setAttribute('inputmode', 'numeric');
    num.setAttribute('maxlength', '2');
    num.setAttribute('aria-label', '转入量');
    num.setAttribute('value', '5');
    num.value = '5';
    /* 内联宽度：防止游戏/浏览器默认的 input 宽度把小窗里的标签挤成竖排 */
    try {
      num.style.width = '2.2em';
      num.style.minWidth = '0';
      num.style.maxWidth = '2.6em';
      num.style.boxSizing = 'border-box';
    } catch (e) { }
    mid.appendChild(num);
    mid.appendChild(makeSpan('）', 'ccc-tf-paren'));

    var down = document.createElement('button');
    down.type = 'button';
    down.className = 'ccc-tf-arrow';
    down.textContent = '▼';
    down.setAttribute('data-ccc-key', key + ':down');
    down.setAttribute('aria-label', '减 1 ml');

    function current() {
      var raw = (num.value != null && num.value !== '') ? num.value : num.getAttribute('value');
      var v = parseInt(String(raw || ''), 10);
      return isFinite(v) && v > 0 ? Math.min(99, v) : 5;
    }
    function setVal(v) {
      var n = Math.max(1, Math.min(99, Math.round(Number(v) || 5)));
      num.value = String(n);
      try { num.setAttribute('value', String(n)); } catch (e) { }
      return n;
    }

    up.addEventListener('click', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      setVal(current() + 1);
    });
    down.addEventListener('click', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      setVal(current() - 1);
    });
    num.addEventListener('input', function () {
      var raw = String(num.value || '').replace(/[^\d]/g, '').slice(0, 2);
      if (raw !== num.value) num.value = raw;
    });
    num.addEventListener('blur', function () { setVal(current()); });
    mid.addEventListener('click', function () {
      try { num.focus(); if (num.select) num.select(); } catch (e) { }
    });

    spin.appendChild(up);
    spin.appendChild(mid);
    spin.appendChild(down);
    box.appendChild(spin);
    return box;
  }

//__U459 scrollRoots__
  function scrollRoots() {
    var roots = [];
    try {
      var a = document.querySelector('.ccc-root');
      if (a) roots.push(a);
      var b = document.querySelector('.ccc-ledger-root');
      if (b) roots.push(b);
    } catch (e) { }
    return roots;
  }

//__U460 panelScrollers__
  function panelScrollers() {
    var list = [];
    try {
      scrollRoots().forEach(function (root) {
        var el = root;
        while (el && el !== document.documentElement && el !== document.body) {
          var oy = '';
          try { oy = window.getComputedStyle(el).overflowY; } catch (e) { oy = ''; }
          if ((oy === 'auto' || oy === 'scroll' || el.scrollHeight > el.clientHeight + 2) && list.indexOf(el) < 0) {
            list.push(el);
          }
          el = el.parentElement;
        }
      });
    } catch (e) { }
    return list;
  }

//__U461 anchorDelta__
  function anchorDelta(oldTop, newTop) {
    var d = (Number(newTop) || 0) - (Number(oldTop) || 0);
    return Math.abs(d) <= 0.5 ? 0 : d;
  }

//__U462 scrollerOf__
  function scrollerOf(el) {
    try {
      var n = el;
      while (n && n !== document.body && n !== document.documentElement) {
        var oy = '';
        try { oy = window.getComputedStyle(n).overflowY; } catch (e) { }
        if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 2) return n;
        n = n.parentElement;
      }
    } catch (e) { }
    return null;
  }

//__U463 applyKeyedAnchor__
  function applyKeyedAnchor() {
    if (!_lastKey) return;
    var el = null;
    try {
      var qk = String(_lastKey).replace(/"/g, '\\"');
      el = document.querySelector('[data-ccc-id="' + qk + '"]') ||
        document.querySelector('[data-ccc-key="' + qk + '"]');
    } catch (e) { el = null; }
    if (!el || !el.getBoundingClientRect) return;
    var d = anchorDelta(_lastKeyTop, el.getBoundingClientRect().top);
    if (!d) return;
    var sc = scrollerOf(el);
    if (sc) sc.scrollTop += d;
    else if (typeof window.scrollBy === 'function') window.scrollBy(0, d);
  }

//__U464 applyScrollAnchor__
  function applyScrollAnchor() {
    try {
      var el = _lastClickEl;
      if (el && el.isConnected && el.getBoundingClientRect) {
        var d = anchorDelta(_lastClickTop, el.getBoundingClientRect().top);
        if (d && typeof window.scrollBy === 'function') window.scrollBy(0, d);
      }
      applyKeyedAnchor();
    } catch (e) { }
  }

//__U465 pinScrollTop__
  function pinScrollTop() {
    var els = [];
    ['ui-dialog-body', 'ui-dialog'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) els.push(el);
    });
    var root = document.querySelector('.ccc-root');
    if (root) {
      var p = root;
      while (p && p !== document.body) {
        if (p.scrollHeight > p.clientHeight + 2) els.push(p);
        p = p.parentElement;
      }
    }
    var sideRows = document.querySelector('.ccc-side-rows');
    if (sideRows) els.push(sideRows);
    if (document.scrollingElement) els.push(document.scrollingElement);
    var vals = els.map(function (el) { return el.scrollTop; });
    return function () {
      els.forEach(function (el, i) {
        try {
          if (el && el.scrollHeight > el.clientHeight) el.scrollTop = vals[i];
        } catch (e) { }
      });
    };
  }

//__U466 capturePanelScroll__
  function capturePanelScroll() {
    try {
      var map = [];
      panelScrollers().forEach(function (el) { map.push([el, el.scrollTop]); });
      var de = document.documentElement;
      S._panelScroll = {
        map: map,
        win: window.scrollY || (de && de.scrollTop) || 0
      };
    } catch (e) {
      S._panelScroll = null;
    }
  }

//__U467 restorePanelScroll__
  function restorePanelScroll() {
    function apply() {
      try {
        if (!S._panelScroll) return;
        (S._panelScroll.map || []).forEach(function (pair) {
          var el = pair[0];
          if (!el || el === undefined) return;
          // 只有内容确实够长才设，否则会被 clamp 成 0
          if (el.scrollHeight > el.clientHeight) el.scrollTop = pair[1];
        });
        if (S._panelScroll.win && typeof window.scrollTo === 'function') window.scrollTo(0, S._panelScroll.win);
        try {
          var se = document.scrollingElement;
          if (se && S._panelScroll.win && se.scrollTop !== S._panelScroll.win) se.scrollTop = S._panelScroll.win;
        } catch (e2) { }
        applyScrollAnchor();
      } catch (e) { }
    }
    apply();                                    // 先同步试一次
    try { if (window.requestAnimationFrame) window.requestAnimationFrame(apply); } catch (e) { }
    setTimeout(apply, 0);
    setTimeout(apply, 60);
    setTimeout(apply, 200);
    setTimeout(apply, 500);
    setTimeout(apply, 900);
  }

//__U468 refreshPanel__
  function refreshPanel() {
    capturePanelScroll();
    var body = document.getElementById('ui-dialog-body');
    var dialog = document.getElementById('ui-dialog');
    if (body && dialog && dialog.classList.contains('open') && body.querySelector('.ccc-root')) {
      var s = ensureState();
      applySoak();
      buildPanelContent(body, s);
      restorePanelScroll();
      return;
    }
    try { Dialog.close(); } catch (e) { }
    setTimeout(function () {
      openPanel();
      restorePanelScroll();
    }, 0);
  }

//__U469 grantVanillaSwallow__
  function grantVanillaSwallow() {
    var s = ensureState();
    if (s._grantingSwallow) return;
    try {
      s._grantingSwallow = true;
      if (setup && setup.add_to_sex_stats) {
        setup.add_to_sex_stats('cum swallowed');
        log('原版吞咽次数 +1。');
      }
    } catch (e) {
      console.error('[CCC] grantVanillaSwallow failed', e);
    } finally {
      s._grantingSwallow = false;
    }
  }

//__U470 absorbDrainBonus__
  function absorbDrainBonus(loc) {
    return 0;
  }

//__U471 absorbParts__
  function absorbParts(loc) {
    var s = ensureState();
    var pc = V().pc;
    var raw = pc && pc.cum_covering ? pc.cum_covering[loc] : null;
    if (!raw) return { parts: [], ml: 0, donor: '未知' };
    var donor = '未知';
    if (Array.isArray(raw)) {
      donor = raw.filter(function (x, i, a) { return a.indexOf(x) === i; }).join('、') || donor;
    }
    var deposits = Array.isArray(s.deposits[loc]) ? s.deposits[loc] : [];
    var parts = deposits.map(function (e) {
      return { donor: e.donor || donor, ml: Number(e.ml) || 0, flavor: e.flavor, special: e.special, specials: e.specials };
    }).filter(function (e) { return e.ml > 0; });
    var legacyCount = Math.max(0, cumCount(raw) - deposits.length);
    if (legacyCount > 0) {
      parts.push({ donor: donor, ml: 4 * legacyCount, flavor: null, special: null, specials: [] });
    }
    if (parts.length === 0) {
      // 兜底不要用 absorbMl(raw)：它已经把精细汲取算进去了，下面会再加一次。
      parts = [{ donor: donor, ml: cumMl(raw), flavor: null, special: null, specials: [] }];
    }
    var bonus = absorbDrainBonus(loc);
    if (bonus > 0) {
      var big = parts[0];
      for (var bi = 1; bi < parts.length; bi++) {
        if (parts[bi].ml > big.ml) big = parts[bi];
      }
      /* 记在份额最大的来源上；bonus 单独标记，剩余量计算时不能把它写回原处。 */
      big.bonus = bonus;
      big.ml += bonus;
    }
    var ml = parts.reduce(function (sum, e) { return sum + e.ml; }, 0);
    return { parts: parts, ml: ml, donor: donor };
  }

//__U472 absorbLocation__
  function absorbLocation(loc, startSide) {
    var s = ensureState();
    var pc = V().pc;
    if (!pc || !pc.cum_covering || !pc.cum_covering[loc]) return;
    if (!canAbsorb(s, loc)) {
      log(loc === 'anus' ? '肛门吸收尚未解锁。' : '吞下 / 体外吸收尚未解锁。');
      return;
    }
    var pack = absorbParts(loc);
    var parts = pack.parts;
    var ml = pack.ml;
    var free = bagFree(s, 'L') + bagFree(s, 'R');
    var stored = Math.min(free, ml);
    var leftToStore = stored;
    var leftovers = [];
    var order;
    if (startSide === 'L' || startSide === 'R') {
      order = [startSide, startSide === 'L' ? 'R' : 'L'];
    } else {
      order = bagFree(s, 'L') >= bagFree(s, 'R') ? ['L', 'R'] : ['R', 'L'];
    }

    parts.forEach(function (e) {
      noteCodexFromEntry(e);
      var take = Math.min(e.ml, leftToStore);
      if (take > 0) {
        /* 一条水流：先按选定顺序灌满一侧，再接着灌另一侧。 */
        var pending = take;
        order.forEach(function (side) {
          if (pending <= 0.0001) return;
          var got = fillBag(side, pending, e.donor, {
            route: loc, flavor: e.flavor, special: e.special, specials: e.specials
          });
          pending -= got;
        });
        leftToStore -= take;
        if (e.donor && s.npcSemen[e.donor]) s.npcSemen[e.donor].harvested = true;
      }
      /* 剩余量按「真实 ml」计算：吸收加成只能随被吸走的部分消耗，
       * 不能写回残留，否则半袋/满袋时会越点越多。 */
      var bonus = Number(e.bonus) || 0;
      var rem = Math.round(Math.max(0, (e.ml - bonus) - take) * 10) / 10;
      if (rem > 0) {
        leftovers.push({
          donor: e.donor || pack.donor, route: loc, ml: rem,
          flavor: e.flavor, special: e.special, specials: e.specials
        });
      }
    });

    s.totalMl += stored;
    if (stored > 0 && (loc === 'mouth' || isBodyLoc(loc))) {
      try { grantVanillaSwallow(); } catch (e) { console.error(e); }
    }
    if (leftovers.length > 0) {
      /* 装不下的部分留在原处，不消失。 */
      s.deposits[loc] = leftovers;
      pc.cum_covering[loc] = leftovers.map(function (e) { return e.donor || '未知'; });
    } else {
      delete pc.cum_covering[loc];
      s.deposits[loc] = [];
    }
    syncBags(s);

    if (stored <= 0) {
      log('储精袋已满，' + locLabel(loc) + ' ' + ml.toFixed(1) + ' ml 全部留在原处。');
    } else if (leftovers.length > 0) {
      log('吸收 ' + locLabel(loc) + ' ' + stored.toFixed(1) + ' ml 进入双袋，剩余 ' +
        (ml - stored).toFixed(1) + ' ml 留在原处。');
    } else {
      log('吸收 ' + locLabel(loc) + ' ' + stored.toFixed(1) + ' ml 进入双袋。');
    }
  }

//__U473 BAG_TEXT__
  var BAG_TEXT = {
    storage: [
      { at: 0.001, lines: ['袋腔空着，只剩一点没散的余温。', '里面什么都没有，干净得像没用过。'] },
      { at: 0.25, lines: ['袋底沉了薄薄一层，还认得出是谁。', '不多，但足够让你走神。'] },
      { at: 0.6, lines: ['装了一半。走路时会感觉到它在里面轻轻晃。', '沉甸甸的，坐下去会压到。'] },
      { at: 0.9, lines: ['已经很满了，弯腰都觉得坠。', '满满一袋，动一下就有声音似的。'] },
      { at: 2, lines: ['满到发胀，再进一点就要溢出来。', '胀得袋壁都撑薄了，你开始担心漏。'] }
    ],
    /* 赏味袋 = 长在子宫正上方的小囊。
     * 内部结构是**绒毛**（类胎盘绒毛），不是任何味觉器官的翻版：
     *   平时贴着管壁 → 有东西渗进来就立起来缠住 → 慢慢读。
     * 普通精液（吃进去的、存在储精袋里的）味道都一样；
     * 只有被绒毛读过的，才分得出谁是谁。
     * 措辞里不出现舌头 / 嘴里——它不是那种东西。 */
    taste: [
      { at: 0.001, lines: [
        '赏味袋空着。绒毛贴着管壁，一根也没立起来。',
        '里面什么都没有，那层绒毛安静得像没长过。'
      ] },
      { at: 0.4, lines: [
        '有东西渗进绒毛之间。绒毛一根根立起来，把你没听过的东西读给你。',
        '绒毛开始动了。你分不清那感觉从哪来——反正不是嘴里。',
        '只渗进去一点，绒毛就认出了他是谁。'
      ] },
      { at: 0.8, lines: [
        '绒毛全张开了，密得像一层活着的东西，把存着的那些一个个读过去。',
        '两种、三种，绒毛能同时读。吞下去的东西可没这本事。',
        '你能分辨出谁是谁——用一层谁都没有的绒毛。'
      ] },
      { at: 2, lines: [
        '绒毛撑到极限，密得透不过气，反而读不清谁是谁。',
        '太满了。绒毛还在动，那种感觉浓到发疼。'
      ] }
    ]
  };

//__U474 pickBagLine__
  function pickBagLine(kind, ratio, seed) {
    var list = BAG_TEXT[kind] || [];
    var bucket = list[list.length - 1];
    for (var i = 0; i < list.length; i++) {
      if (ratio <= list[i].at) { bucket = list[i]; break; }
    }
    var lines = bucket.lines || [''];
    return lines[Math.floor(hash01(seed + '|' + kind + '|' + Math.round(ratio * 20)) * lines.length) % lines.length];
  }

//__U475 bagLiveHtml__
  function bagLiveHtml(s) {
    var sr = s.storage.cap > 0 ? s.storage.ml / s.storage.cap : 0;
    var seed = (s.storage.pool && s.storage.pool[0] && s.storage.pool[0].donor) || 'none';
    var html = '<div class="ccc-live">';

    /* 滋补 buff 剩余时长：放在储精袋 / 赏味袋容量描述上面 */
    var nowH = gameHours();
    (s.partBuffs || []).forEach(function (b) {
      if (!b || !(Number(b.until) > nowH)) return;
      var left = Math.ceil(Math.max(0, Number(b.until) - nowH));
      html += '<div class="ccc-side-line ccc-side-buff">滋补（' + escHtml(skillLabel(b.part)) +
        '）生效中剩余 ' + left + ' 小时</div>';
    });

    html += '<div class="ccc-live-row">' +
      '<span class="ccc-live-text ccc-live-storage">' + pickBagLine('storage', sr, seed) + '</span>' +
      '<span class="ccc-live-num">储精袋 ' + s.storage.ml.toFixed(1) + ' / ' + s.storage.cap + ' ml</span>' +
      '</div>';

    if (!s.skills.taste) {
      html += '<div class="ccc-live-row">' +
        '<span class="ccc-live-text ccc-live-locked">赏味袋还没长出来——现在吃什么都一个味。</span>' +
        '<span class="ccc-live-num">赏味袋 未觉醒</span>' +
        '</div>';
    } else {
      var tr = s.taste.cap > 0 ? s.taste.ml / s.taste.cap : 0;
      var kinds = {};
      (s.taste.pool || []).forEach(function (e) { if (e.flavor) kinds[e.flavor] = 1; });
      var tseed = Object.keys(kinds).length + '|' + ((s.taste.pool && s.taste.pool[0] && s.taste.pool[0].donor) || 'none');
      html += '<div class="ccc-live-row">' +
        '<span class="ccc-live-text ccc-live-taste">' + pickBagLine('taste', tr, tseed) + '</span>' +
        '<span class="ccc-live-num">赏味袋 ' + s.taste.ml.toFixed(1) + ' / ' + s.taste.cap + ' ml</span>' +
        '</div>';
    }

    html += '</div>';
    return html;
  }

//__U476 sidebarHost__
  function sidebarHost() {
    var hosts = [];
    try { hosts = Array.prototype.slice.call(document.querySelectorAll('.clothing-status')); } catch (e) { }
    for (var i = 0; i < hosts.length; i++) {
      var h = hosts[i];
      if (h && (h.offsetParent !== null || (h.getClientRects && h.getClientRects().length))) return h;
    }
    if (hosts.length) return hosts[0];
    var u = document.querySelector('.uibar') || document.getElementById('ui-bar-body') ||
      document.getElementById('ui-bar');
    return u || null;
  }

//__U477 updateSidebar__
  function updateSidebar() {
    try {
      var s = ensureState();
      processOvaries();
      processTagBuffs();
      var host = sidebarHost();
      var old = document.getElementById('ccc-sidebar');
      if (!host) return;
      if (!V().pc) {
        if (old) old.remove();
        return;
      }
      var el = old;
      if (!el) {
        el = document.createElement('div');
        el.id = 'ccc-sidebar';
      }
      /* 放在衣物描述的下方（兄弟节点），不要塞进 .clothing-status 里面：
       * 游戏刷新衣物描述时会重建内部节点，塞进去的按钮会被冲掉。 */
      var isClothing = host.classList && host.classList.contains('clothing-status');
      if (isClothing && host.parentNode) {
        if (el.parentNode !== host.parentNode || host.nextSibling !== el) {
          host.parentNode.insertBefore(el, host.nextSibling);
        }
      } else if (el.parentNode !== host) {
        host.appendChild(el);
      }

      if (!s.awakened) {
        var pendingLine = s.awakeningPending ? '觉醒梦待触发：睡一觉' : '觉醒未完成';
        var essCap0 = Math.max(1, Number(s.essenceCap) || 10);
        /* 2026-12-03：未觉醒也开面板——开局就能看器官图、第一餐进度和「说明」教程。 */
        el.innerHTML =
          '<div class="ccc-side-line ccc-side-muted">' + pendingLine + '</div>' +
          '<div class="ccc-side-line ccc-side-muted">第一餐：精华 ' + Math.round(Number(s.essence) || 0) + ' / ' + essCap0 + '</div>' +
          '<div class="ccc-live-sep"><i>◆</i></div>' +
          '<div class="ccc-side-actions">' +
          '<button type="button" class="ccc-side-btn ccc-main-btn">魅魔面板</button>' +
          '<button type="button" class="ccc-side-btn ccc-debug-btn">调试</button>' +
          '</div>';
        var mainBtn0 = el.querySelector('.ccc-main-btn');
        if (mainBtn0) mainBtn0.addEventListener('click', function () { openPanel('storage'); });
        var dbg = el.querySelector('.ccc-debug-btn');
        if (dbg) dbg.addEventListener('click', openDebugPanel);
        return;
      }

      var hint = '';
      if (s.pendingUpgrade && s.pendingUpgrade.type === 'bag') {
        hint = s.pendingUpgrade.phase === 'ascend'
          ? (bothBagsFull(s) ? '升级：双袋已重新装满，可以长睡' : '升级：双袋已饮尽，请重新装满两袋')
          : '升级：第一次长睡会饮尽双袋';
      } else if (s.pendingUpgrade && s.pendingUpgrade.type === 'cap') {
        hint = '升级：精华上限已预约，等长睡';
      } else if (s.pendingUpgrade && s.pendingUpgrade.type === 'cauldron') {
        hint = '升级：肉鼎已预约，等双袋满 + 长睡';
      }
      el.innerHTML =
        (hint ? '<div class="ccc-side-line ccc-side-muted">' + hint + '</div>' : '') +
        '<div class="ccc-side-line ccc-side-essence">精华 <b>' + s.essence + '</b> / ' + s.essenceCap + '</div>' +
        bagLiveHtml(s) +
        '<div class="ccc-live-sep"><i>◆</i></div>' +
        '<div class="ccc-side-actions">' +
        '<button type="button" class="ccc-side-btn ccc-main-btn">魅魔面板</button>' +
        '<button type="button" class="ccc-side-btn ccc-debug-btn">调试</button>' +
        '</div>';
      var mainBtn = el.querySelector('.ccc-main-btn');
      if (mainBtn) mainBtn.addEventListener('click', function () { openPanel('storage'); });
      var debugBtn = el.querySelector('.ccc-debug-btn');
      if (debugBtn) debugBtn.addEventListener('click', openDebugPanel);
    } catch (e) {
      console.error('[CCC] updateSidebar failed', e);
    }
  }

//__U478 pickWhisper__
  function pickWhisper(item, seed) {
    if (!item || !item.whispers || !item.whispers.length) return '';
    return item.whispers[Math.floor(hash01(seed + '|' + item.id) * item.whispers.length)];
  }

//__U479 pickImpression__
  function pickImpression(item, seed) {
    if (!item || !item.impressions || !item.impressions.length) return '';
    return item.impressions[Math.floor(hash01(seed + '|imp|' + item.id) * item.impressions.length)];
  }

//__U480 capWhisper__
  function capWhisper(cap) {
    if (cap >= 18) return '那么大的量，你光是想一想，袋腔就跟着抽紧。';
    if (cap >= 14) return cap + ' ml，足够把你灌得发胀，走两步都能感觉到。';
    if (cap >= 10) return cap + ' ml，不算少，正好能让你尝出味道。';
    return cap + ' ml，不算多，可你居然还有点舍不得。';
  }

//__U483 refreshNpcCardHeader__
  function refreshNpcCardHeader(name, p, s) {
    var medal = document.getElementById('ccc-npc-card-medal');
    var chips = document.getElementById('ccc-npc-card-chips');
    if (!medal || !chips) return;
    medal.hidden = !isCertified(name);
    if (p && p.kind === 'female') {
      refreshNectarProfile(p);
      var ft = !!(p.flavor && s.tastedFlavors[p.flavor.name]);
      var fitems = [
        { t: '爱液 ' + p.cur.toFixed(1) + ' / ' + p.cap, c: '' },
        { t: '舌尖 ' + (p.flavor ? p.flavor.name : '普通'), c: '' },
        { t: (ft ? '✓ 品尝' : '○ 品尝'), c: ft ? 'ok' : '' }
      ];
      if (is3NCandidate(p)) fitems.push({ t: '3C 待品尝', c: 'gold' });
      chips.innerHTML = fitems.map(function (x) {
        return '<span class="ccc-npc-card-chip' + (x.c ? ' ' + x.c : '') + '">' + x.t + '</span>';
      }).join('');
      return;
    }
    var tasted = !!(p.flavor && s.tastedFlavors[p.flavor.name]);
    var items = [
      { t: '精液 ' + p.cur.toFixed(1) + ' / ' + p.cap, c: '' },
      { t: (p.harvested ? '✓ 榨取' : '○ 榨取'), c: p.harvested ? 'ok' : '' },
      { t: (tasted ? '✓ 品尝' : '○ 品尝'), c: tasted ? 'ok' : '' }
    ];
    if (!isCertified(name) && is3CCandidate(p)) {
      var st = !s.skills.certifier ? '待认证' : (!npcStat(name).tasted ? '待品尝' : '可认证');
      items.push({ t: '3C ' + st, c: 'gold' });
    }
    chips.innerHTML = items.map(function (x) {
      return '<span class="ccc-npc-card-chip' + (x.c ? ' ' + x.c : '') + '">' + x.t + '</span>';
    }).join('');
  }

//__U484 CERT_C_WORD__
  var CERT_C_WORD = 'Creaming';

//__U485 is3NCandidate__
  function is3NCandidate(p) {
    if (!p || p.kind !== 'female') return false;
    if (!(p.flavor && p.flavor.name)) return false;
    var hasBody = false, hasNectar = false;
    getSpecials(p).forEach(function (st) {
      if (st.type === 'nectar') hasNectar = true;
      else if (st.type === 'body') hasBody = true;
    });
    return hasBody && hasNectar;
  }

//__U486 buildFemaleCardBody__
  function buildFemaleCardBody(name, p, s) {
    var body = document.createElement('div');
    body.className = 'ccc-npc-card-body ccc-npc-card-body-female';

    refreshNectarProfile(p);
    var bar = document.createElement('div');
    bar.className = 'ccc-npc-card-bar';
    var fill = document.createElement('span');
    fill.style.width = Math.max(0, Math.min(100, (p.cur / Math.max(1, p.cap)) * 100)) + '%';
    bar.appendChild(fill);
    body.appendChild(bar);
    body.appendChild(makeNote('爱液 ' + p.cur.toFixed(1) + ' / ' + p.cap + ' ml · 恢复 1–3 ml / 2 小时'));

    var rows = document.createElement('div');
    rows.className = 'ccc-npc-rows';
    body.appendChild(rows);

    function row(k, v, e, extraCls) {
      var d = document.createElement('div');
      d.className = 'ccc-npc-row' + (extraCls ? ' ' + extraCls : '');
      var kk = document.createElement('span');
      kk.className = 'k';
      kk.textContent = k;
      var vv = document.createElement('span');
      vv.className = 'v';
      if (v && v.nodeType) vv.appendChild(v); else vv.textContent = v == null ? '' : v;
      var ee = document.createElement('span');
      ee.className = 'e';
      if (e && e.nodeType) ee.appendChild(e); else ee.textContent = e || '';
      d.appendChild(kk);
      d.appendChild(vv);
      d.appendChild(ee);
      return d;
    }

    /* 舌尖印象 */
    if (hasFlavorSense(s)) {
      rows.appendChild(row('舌尖印象', p.flavor ? p.flavor.name : '普通',
        p.flavor ? '效果：' + nectarTagText(p.flavor.name) : ''));
    } else {
      rows.appendChild(row('舌尖印象', '???', '学会「风味感知」后解锁。', 'ccc-npc-row-locked'));
    }

    /* 体质 */
    if (hasBodySense(s)) {
      var bs = getSpecials(p).filter(function (x) { return x.type === 'body'; });
      if (bs.length) {
        bs.forEach(function (st) {
          rows.appendChild(row('体质', st.name, '效果：' + nectarTagText(st.name)));
        });
      } else {
        rows.appendChild(row('体质', '—', '没有体质特殊。'));
      }
    } else {
      rows.appendChild(row('体质', '???', '学会「体质感知」后解锁。', 'ccc-npc-row-locked'));
    }

    /* 爱液效果：沿用「精液感知」这一条液体感知技能 */
    if (hasSemenSense(s)) {
      var ns = getSpecials(p).filter(function (x) { return x.type === 'nectar'; });
      if (ns.length) {
        ns.forEach(function (st) {
          rows.appendChild(row('爱液效果', st.name, '效果：' + nectarTagText(st.name)));
        });
      } else {
        rows.appendChild(row('爱液效果', '—', '没有爱液效果。'));
      }
    } else {
      rows.appendChild(row('爱液效果', '???', '学会「精液感知」后解锁。', 'ccc-npc-row-locked'));
    }

    /* 采集 / 品尝：占位行，保持和男性卡一样的信息密度 */
    rows.appendChild(row('采集', '○ 未开放', '获得功能还没开放（0.50.0）。', 'ccc-npc-row-off'));
    rows.appendChild(row('品尝', '○ 未开放', '获得功能还没开放（0.50.0）。', 'ccc-npc-row-off'));

    /* 3C 认证：三件齐全 + 肉鼎炼化过她的爱液，才能盖章 */
    if (is3NCandidate(p) || isCertified(name)) {
      var c3 = document.createElement('div');
      c3.className = 'ccc-npc-row';
      var kk3 = document.createElement('span');
      kk3.className = 'k';
      kk3.textContent = '3C 认证';
      var vv3 = document.createElement('span');
      vv3.className = 'v';
      var ee3 = document.createElement('span');
      ee3.className = 'e';
      var refined = hasRefinedNectar(name);
      var certified = isCertified(name);
      vv3.textContent = certified ? '已盖章' : (refined ? '可认证' : '待炼化');
      if (certified) {
        ee3.textContent = '她三样齐全（Cuisine · Constitution · ' + CERT_C_WORD + '），章已经盖上了。';
      } else if (!s.skills.certifier) {
        ee3.textContent = '她三样齐全。学会「认证官」后可以盖章。';
      } else if (!refined) {
        ee3.textContent = '她三样齐全；先把她爱液放进肉鼎炼化一次，才能盖章。';
      } else {
        ee3.textContent = '三样齐全，她的爱液也在肉鼎里炼化过了。要给她盖上这个章吗？';
        var seal = makeButton('盖 3C 认证章', function () {
          if (certifyNpcFemale(name)) {
            vv3.textContent = '已盖章';
            seal.disabled = true;
            seal.classList.add('ccc-btn-off');
            try { refreshNpcCardHeader(name, p, ensureState()); } catch (e) { }
          }
        }, 'btn:cert:n:' + name);
        ee3.appendChild(seal);
      }
      c3.appendChild(kk3); c3.appendChild(vv3); c3.appendChild(ee3);
      rows.appendChild(c3);
    }

    body.appendChild(makeNote('赋相后对主角生效；女 NPC 身上的同名 tag 只做展示。'));


    return body;
  }

//__U487 buildNpcCardBody__
  function buildNpcCardBody(name, p, s) {
    var body = document.createElement('div');
    body.className = 'ccc-npc-card-body';
    noteCodexFromProfile(p);

    var bar = document.createElement('div');
    bar.className = 'ccc-npc-card-bar';
    var fill = document.createElement('span');
    fill.style.width = Math.max(0, Math.min(100, (p.cur / Math.max(1, p.cap)) * 100)) + '%';
    bar.appendChild(fill);
    body.appendChild(bar);
    body.appendChild(makeNote('精液 ' + p.cur.toFixed(1) + ' / ' + p.cap + ' ml · 恢复 1–3 ml / 2 小时'));

    var rows = document.createElement('div');
    rows.className = 'ccc-npc-rows';
    body.appendChild(rows);

    function row(k, v, e, locked) {
      var d = document.createElement('div');
      d.className = 'ccc-npc-row' + (locked ? ' ccc-npc-row-locked' : '');
      var kk = document.createElement('span');
      kk.className = 'k';
      kk.textContent = k;
      var vv = document.createElement('span');
      vv.className = 'v';
      if (v && v.nodeType) vv.appendChild(v); else vv.textContent = v == null ? '' : v;
      var ee = document.createElement('span');
      ee.className = 'e';
      if (e && e.nodeType) ee.appendChild(e); else ee.textContent = e || '';
      d.appendChild(kk);
      d.appendChild(vv);
      d.appendChild(ee);
      return d;
    }

    var tasted = !!(p.flavor && s.tastedFlavors[p.flavor.name]);

    if (hasFlavorSense(s)) {
      rows.appendChild(row('舌尖印象', p.flavor ? p.flavor.name : '普通',
        p.flavor && tagEffectText(p.flavor.name) ? '效果：' + tagEffectText(p.flavor.name) : ''));
    } else {
      rows.appendChild(row('舌尖印象', '???', '学会「风味感知」后解锁。', true));
    }

    if (hasBodySense(s)) {
      var bs = getSpecials(p).filter(function (x) { return x.type !== 'semen'; });
      if (bs.length) {
        bs.forEach(function (st) {
          rows.appendChild(row('体质', st.name, tagEffectText(st.name) ? '效果：' + tagEffectText(st.name) : ''));
        });
      } else {
        rows.appendChild(row('体质', '—', '没有体质特殊。'));
      }
    } else {
      rows.appendChild(row('体质', '???', '学会「体质感知」后解锁。', true));
    }

    if (hasSemenSense(s)) {
      var ss = getSpecials(p).filter(function (x) { return x.type === 'semen'; });
      if (ss.length) {
        ss.forEach(function (st) {
          rows.appendChild(row('精液效果', st.name, tagEffectText(st.name) ? '效果：' + tagEffectText(st.name) : ''));
        });
      } else {
        rows.appendChild(row('精液效果', '—', '没有精液效果。'));
      }
    } else {
      rows.appendChild(row('精液效果', '???', '学会「精液感知」后解锁。', true));
    }

    rows.appendChild(row('榨取', p.harvested ? '✓ 已榨取' : '○ 未榨取'));
    rows.appendChild(row('品尝', tasted ? '✓ 已品尝' : '○ 未品尝'));

    var c3Row = null;
    function paint3C() {
      if (!c3Row) return;
      c3Row.innerHTML = '';
      var kk = document.createElement('span');
      kk.className = 'k';
      kk.textContent = '3C 认证';
      var vv = document.createElement('span');
      vv.className = 'v';
      var ee = document.createElement('span');
      ee.className = 'e';
      c3Row.appendChild(kk);
      c3Row.appendChild(vv);
      c3Row.appendChild(ee);

      if (isCertified(name)) {
        vv.appendChild(makeSpan('3C 认证', 'ccc-npc-card-medal'));
        vv.appendChild(document.createTextNode(' 已认证'));
        ee.textContent = 'Cuisine · Constitution · Cum，三样齐全。这个章是你亲手按下去的。';
        ee.appendChild(makeButton('撤销认证', function () {
          if (revokeCertification(name)) {
            paint3C();
            refreshNpcCardHeader(name, npcProfile(name), ensureState());
          }
        }));
      } else if (!s.skills.certifier) {
        vv.textContent = '待认证';
        ee.textContent = '他同时具备风味、体质与精液效果。学会「认证官」后可以盖章。';
      } else if (!npcStat(name).tasted) {
        vv.textContent = '待品尝';
        ee.textContent = '资格够了，但你还没亲口尝过——先尝一口再决定要不要盖。';
      } else {
        vv.textContent = '可认证';
        ee.textContent = '三样齐全，你也尝过了。要给他盖上这个章吗？';
        ee.appendChild(makeButton('盖 3C 认证章', function () {
          if (certifyNpc(name)) {
            paint3C();
            refreshNpcCardHeader(name, npcProfile(name), ensureState());
          }
        }));
      }
    }

    if (is3CCandidate(p) || isCertified(name)) {
      c3Row = row('3C 认证', '', '');
      rows.appendChild(c3Row);
      paint3C();
    }


    return body;
  }

//__U488 syncNpcCardTab__
  function syncNpcCardTab() {
    try {
      /* 2026-12-03：NPC 标签页统一由 Core 管（CORE.npcTab）；这里只做兜底。 */
      if (CORE.npcTab) { CORE.npcTab.apply(); return; }
      var card = document.getElementById('ccc-npc-card');
      var card3 = document.getElementById('ccc-3c-card');
      if (!card && !card3) return;
      var host = document.querySelector('.npc-display-container');
      if (!host) return;
      var active = host.querySelector('.tabgroup-button.active');
      var disp = '';
      if (active) disp = parseInt(active.getAttribute('data-tab-index'), 10) === 0 ? '' : 'none';
      if (card) card.style.display = disp;
      if (card3) card3.style.display = disp;
    } catch (e) { }
  }

//__U489 injectNpcCard__
  function injectNpcCard() {
    try {
      var s = ensureState();
      var name = V().npctodisplay || V().eventnpc;
      if (name && typeof name === 'object') name = name.person;
      if (!name || typeof name !== 'string') return;
      var host = document.querySelector('.npc-display-container');
      if (!host) return;

      if (!s.skills.senseCapacity) return;
      var p = npcCardProfile(name);
      if (!p) return;
      var female = p.kind === 'female';
      if (document.getElementById('ccc-npc-card')) {
        if (S.app && S.app.refreshDiscover) S.app.refreshDiscover();
        return;
      }
      /* 0.50.0：女性也有槽了，按天恢复对两边通用。 */
      recoverNpc(p);

      var card = document.createElement('div');
      card.id = 'ccc-npc-card';
      card.className = 'ccc-npc-card' + (female ? ' female' : '') + (getSpecials(p).length ? ' special' : '');
      card.setAttribute('role', 'button');
      card.tabIndex = 0;

      var header = document.createElement('div');
      header.className = 'ccc-npc-card-header';
      var icon = document.createElement('span');
      icon.className = 'ccc-npc-card-icon' + (female ? ' female' : '');
      icon.textContent = '🩸';
      var main = document.createElement('span');
      main.className = 'ccc-npc-card-main';
      var title = document.createElement('span');
      title.className = 'ccc-npc-card-title';
      title.textContent = '魅魔手记';
      main.appendChild(title);
      var arrow = document.createElement('span');
      arrow.className = 'ccc-npc-card-arrow';
      arrow.textContent = '›';
      var medal = document.createElement('span');
      medal.id = 'ccc-npc-card-medal';
      medal.className = 'ccc-npc-card-medal';
      medal.textContent = '3C 认证';
      medal.hidden = true;
      var chips = document.createElement('span');
      chips.id = 'ccc-npc-card-chips';
      chips.className = 'ccc-npc-card-chips';
      header.appendChild(icon);
      header.appendChild(main);
      header.appendChild(medal);
      header.appendChild(chips);
      header.appendChild(arrow);

      var body = document.createElement('div');
      body.className = 'ccc-npc-card-body';
      body.hidden = true;

      function toggle() {
        var opening = body.hidden;
        body.hidden = !opening;
        card.classList.toggle('open', opening);
        arrow.textContent = opening ? '⌄' : '›';
        if (opening) {
          body.innerHTML = '';
          var cur = npcCardProfile(name);
          body.appendChild(cur && cur.kind === 'female'
            ? buildFemaleCardBody(name, cur, ensureState())
            : buildNpcCardBody(name, cur, ensureState()));
          refreshNpcCardHeader(name, cur, ensureState());
        }
      }

      header.addEventListener('click', toggle);
      card.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          toggle();
        }
      });
      card.appendChild(header);
      card.appendChild(body);
      host.appendChild(card);
      /* 0.83.0：魅魔只负责建卡；奖项由 3C 注册的段落补上。 */
      coreRun(CORE.npcSections, [host, name]);
      refreshNpcCardHeader(name, p, s);
      /* 2026-12-03：手记卡挂到 Core 的 NPC 标签页上（Core 负责建 tab / 切换显隐） */
      if (CORE.npcTab) {
        CORE.npcTab.addCard('#ccc-npc-card');
        CORE.npcTab.ensure(host);
      } else {
        syncNpcCardTab();
      }
    } catch (e) {
      console.error('[CCC] injectNpcCard failed', e);
    }
  }

//__U490 npcCardObserver__
  var npcCardObserver = null;

//__U491 watchNpcDialogs__
  function watchNpcDialogs() {
    if (npcCardObserver || !window.MutationObserver) return;
    var pending = false;
    npcCardObserver = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () {
        pending = false;
        injectNpcCard();
      }, 80);
    });
    npcCardObserver.observe(document.body, { childList: true, subtree: true });
  }

//__U492 injectGiftLink__
  function injectGiftLink() {
    var p = State.passage;
    if (p !== 'InPersonDialogue' && p !== 'InPersonDialogueMenu' &&
        p !== 'InPersonDialogueAskName') return;
    var name = V().eventnpc;
    if (!name) return;
    var host = document.querySelector('#passages .passage');
    if (!host) return;
    if (host.querySelector('.ccc-gift-row')) return;
    var box = document.createElement('div');
    box.className = 'ccc-gift-row';
    var a = document.createElement('a');
    a.className = 'link-internal ccc-gift-link';
    a.href = 'javascript:void(0)';
    a.textContent = '🎁 我想给你一个礼物';
    a.addEventListener('click', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      giftPackedPill(name, box);
    });
    box.appendChild(a);

    /* 插到「完成 / Done」链接前面，和 聊天 / 称赞 / 调情 / 侮辱 同级 */
    var done = null;
    var links = host.querySelectorAll('a');
    for (var i = 0; i < links.length; i++) {
      var t = String(links[i].textContent || '');
      if (t.indexOf('完成') >= 0 || /(^|\s)Done(\s|$)/i.test(t)) { done = links[i]; break; }
    }
    if (done && done.parentNode) done.parentNode.insertBefore(box, done);
    else host.appendChild(box);
  }

//__U493 tagGainText__
  function tagGainText(pill, who) {
    var n = '「' + pill.name + '」';
    if (pill.cat === 'flavor') return '你注意到' + who + '身上的气息变了，多了一层' + n + '。';
    if (pill.cat === 'body') return '你注意到' + who + '的身体不太一样了，多了一点' + n + '。';
    if (pill.cat === 'semen') return '你注意到' + who + '的精液里多了一点' + n + '。';
    return '你注意到' + who + '身上多了一点' + n + '。';
  }

//__U494 giftPackedPill__
  function giftPackedPill(npcName, box) {
    var s = ensureState();
    var id = s.pillPacked;
    var pill = id ? pillList(s).filter(function (p) { return p.id === id; })[0] : null;
    var msg;
    if (!pill) {
      msg = '你没有包装好的丹药。';
    } else {
      var i = s.pills.indexOf(pill);
      if (i >= 0) s.pills.splice(i, 1);
      s.pillPacked = null;
      var status = applyPillTagToNpc(s, pill, npcName);
      var female = false;
      try { female = isStrictFemale(npcName); } catch (e) { }
      var who = female ? '她' : '他';
      msg = '你把「' + pill.name + '」丹递了过去。' + who + '愣了一下，还是收下了，小心地拢在掌心。';
      if (status === 'added') msg += tagGainText(pill, who);
      else if (status === 'had') msg += '不过' + who + '身上早就有「' + pill.name + '」了。';
      else msg += '这次' + who + '身上没什么变化。';
    }
    var tip = box.querySelector('.ccc-gift-tip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'ccc-gift-tip';
      box.appendChild(tip);
    }
    tip.textContent = msg;
  }

//__U495 applyPillTagToNpc__
  function applyPillTagToNpc(s, pill, npcName) {
    var use = pill.use || pillUse(pill.cat);
    /* 女用丹 → 女 NPC：目前先不生效（只消耗） */
    if (isStrictFemale(npcName)) return 'no';
    var p = null;
    try { p = npcProfile(npcName); } catch (e) { }
    if (!p) return 'no';
    if (use !== 'male') return 'no';
    if (npcHasTag(p, pill.cat, pill.name, use)) return 'had';
    var def = tagDefByUse(pill.cat, pill.name, use);
    if (!def) return 'no';
    if (pill.cat === 'flavor') {
      p.flavor = def;
    } else {
      if (!Array.isArray(p.specials)) p.specials = [];
      p.specials.push({ name: def.name, type: def.type || pill.cat, from: '丹药' });
      p.special = p.specials[0];
    }
    return 'added';
  }

//__U496 ENC_STAM_PC__
  var ENC_STAM_PC = 3;    // 每次高潮

//__U497 ENC_STAM_NPC__
  var ENC_STAM_NPC = 4;   // 每次射精

//__U498 pcSkillLevel__
  function pcSkillLevel(skill) {
    var pc = V() && V().pcskills;
    return Math.floor((Number(pc && pc[skill]) || 0) / 100);
  }

//__U499 pcStaminaMax__
  function pcStaminaMax() {
    var max = 6 + 6 * buildOf(V().pc || {}) +
      pcSkillLevel('Physical') * 0.5 +
      nourishStaminaMaxBonus();
    return Math.max(6, Math.round(max));
  }

//__U500 npcStaminaMax__
  function npcStaminaMax(profile) {
    if (!profile) return 0;
    var p = personBody(profile.name);
    var b = p ? buildOf(p) : 0.5;
    return Math.max(4, Math.round(4 + 16 * b));
  }

//__U501 pcStamCost__
  function pcStamCost(part) {
    // 意志力滋养 I：高潮消耗 −1，最低 2。
    var cost = ENC_STAM_PC - nourishStamCostReduction();
    // 足部 / 腿部滋养 II：对应 act 里你少扣 1 点体力。
    if (part === 'foot' && nourishLevel('Foot') >= 2) cost--;
    if (part === 'thigh' && nourishLevel('Thigh') >= 2) cost--;
    return Math.max(2, cost);
  }

//__U502 npcStamCost__
  function npcStamCost(part) {
    var cost = ENC_STAM_NPC;
    if (nourishSuppressed()) return cost;
    if (part == null) {
      // 旧调用/测试：保持肛门 III 全局 +1 的旧口径。
      return cost + (nourishLevel('Anal') >= 3 ? 1 : 0);
    }
    if (part === 'anus' && nourishLevel('Anal') >= 3) cost++;
    if (part === 'foot' && nourishLevel('Foot') >= 3) cost++;
    if (part === 'breasts' && nourishLevel('Breasts') >= 3) cost++;
    if (part === 'thigh' && nourishLevel('Thigh') >= 3) cost++;
    if (part === 'butt' && nourishLevel('Butt') >= 3) cost++;
    return cost;
  }

//__U503 primaryPartnerName__
  function primaryPartnerName() {
    try {
      var p1 = V().partner1;
      if (!p1) return '';
      return p1.person || p1.name || '';
    } catch (e) { return ''; }
  }

//__U504 bodyTagNames__
  function bodyTagNames(profile) {
    return getSpecials(profile).filter(function (x) { return x.type !== 'semen'; }).map(function (x) { return x.name; });
  }

//__U505 triggerBodyTagPhase__
  function triggerBodyTagPhase(profile, phase, enc) {
    if (!profile) return;
    enc = enc || (V() && V().encounter);
    bodyTagNames(profile).forEach(function (name) {
      var fx = TAG_EFFECTS[name];
      if (!fx || fx.trigger !== phase) return;
      if (enc) {
        if (!enc._cccBodyFx) enc._cccBodyFx = {};
        var key = phase + '|' + name;
        if (phase === 'start' || phase === 'insert') {
          if (enc._cccBodyFx[key]) return;
          enc._cccBodyFx[key] = true;
        }
      }
      applyMaleTag(name);
    });
  }

//__U506 stamPartnerNames__
  function stamPartnerNames(enc) {
    var names = [];
    var watchers = {};
    function noteWatcher(x) {
      var n = x && (x.person || x.name) || (typeof x === 'string' ? x : '');
      if (n) watchers[String(n)] = true;
    }
    try {
      var wl = enc && enc.witnesses;
      if (Array.isArray(wl)) wl.forEach(noteWatcher);
      else if (wl) noteWatcher(wl);
    } catch (e) { watchers = {}; }
    if (enc && typeof enc.partners === 'function') {
      try {
        (enc.partners() || []).forEach(function (p) {
          var n = p && (p.person || p.name) || '';
          if (n && n !== 'PC' && !watchers[n] && names.indexOf(n) < 0) names.push(n);
        });
      } catch (e) { names = []; }
      return names;
    }
    /* 无头测试桩 / 旧环境没有 partners()：退回 $partner1..N */
    var v = V() || {};
    for (var i = 1; i <= 8; i++) {
      var pp = v['partner' + i];
      var nn = pp && (pp.person || pp.name) || '';
      if (nn && nn !== 'PC' && !watchers[nn] && names.indexOf(nn) < 0) names.push(nn);
    }
    return names;
  }

//__U506a makeStamEntry__
  function makeStamEntry(name) {
    if (!name || name === 'PC') return null;
    var female = isStrictFemale(name);
    var profile = null;
    try { profile = female ? npcFemaleProfile(name) : npcProfile(name); } catch (e) { profile = null; }
    var kind = profile ? (female ? 'female' : 'male') : 'other';
    var max = npcStaminaMax(profile || { name: name });
    return { name: name, kind: kind, npc: max, npcMax: max, drained: false };
  }

//__U506b stamEntryOf__
  function stamEntryOf(st, name) {
    if (!st || !Array.isArray(st.npcs)) return null;
    for (var i = 0; i < st.npcs.length; i++) {
      if (st.npcs[i].name === name) return st.npcs[i];
    }
    return null;
  }

//__U506c syncStamEntries__
  function syncStamEntries(enc, st) {
    var names = stamPartnerNames(enc);
    var list = [];
    names.forEach(function (name) {
      var e = stamEntryOf(st, name);
      if (!e) {
        e = makeStamEntry(name);
        if (e) st.npcs.push(e);
      }
      if (e) list.push(e);
    });
    /* 按当前 partners 顺序重排；中途离场的人从条上移除。 */
    st.npcs = list;
    st.active = st.npcs.length > 0 && enc.consensual !== false;
    return st;
  }

//__U506d defineStamAliases__
  /* 旧 UI / 旧测试还在读 st.npc / st.npcMax / st.name / st.kind / st.drained；
   * 这里把它们映射到第一条 NPC，保持单人遭遇的兼容。 */
  function defineStamAliases(st) {
    function first() { return st.npcs && st.npcs[0] || null; }
    function def(key, get, set) {
      Object.defineProperty(st, key, { configurable: true, enumerable: false, get: get, set: set });
    }
    def('npc', function () { var e = first(); return e ? e.npc : 0; },
      function (v) { var e = first(); if (e) e.npc = Math.max(0, Number(v) || 0); });
    def('npcMax', function () { var e = first(); return e ? e.npcMax : 0; },
      function (v) { var e = first(); if (e) e.npcMax = Math.max(0, Number(v) || 0); });
    def('name', function () { var e = first(); return e ? e.name : ''; }, function () { });
    def('kind', function () { var e = first(); return e ? e.kind : ''; }, function () { });
    def('drained', function () {
      return st.npcs.length > 0 && st.npcs.every(function (e) { return e.drained; });
    }, function (v) { if (v) st.npcs.forEach(function (e) { e.drained = true; }); });
  }

//__U506e ensureEncStamina__
  function ensureEncStamina(enc) {
    enc = enc || (V() && V().encounter);
    if (!enc) return null;
    if (enc.cccStam && enc.cccStam.v === 2) return syncStamEntries(enc, enc.cccStam);
    var s = ensureState();
    var pcMax = pcStaminaMax();
    var st = {
      v: 2,
      pc: pcMax, pcMax: pcMax,
      npcs: [],
      active: false,
      collapsed: false,
      flash: ''
    };
    if (Number(s.aftercareRest) > 0) {
      st.pc = Math.min(st.pcMax, st.pc + Number(s.aftercareRest));
      s.aftercareRest = 0;
    }
    /* 旧 v1 体力对象（只在热重载时可能出现）：迁移成单人条目。 */
    if (enc.cccStam && enc.cccStam.v === 1) {
      var old = enc.cccStam;
      st.pc = old.pc; st.pcMax = old.pcMax || st.pcMax;
      st.collapsed = !!old.collapsed;
      if (old.name) {
        st.npcs.push({
          name: old.name, kind: old.kind || 'male',
          npc: old.npc, npcMax: old.npcMax || old.npc, drained: !!old.drained
        });
      }
    }
    defineStamAliases(st);
    enc.cccStam = st;
    syncStamEntries(enc, st);
    var firstProfile = null;
    for (var i = 0; i < st.npcs.length; i++) {
      var e = st.npcs[i];
      try {
        firstProfile = e.kind === 'female' ? npcFemaleProfile(e.name) : npcProfile(e.name);
      } catch (err) { firstProfile = null; }
      if (firstProfile) break;
    }
    triggerBodyTagPhase(firstProfile, 'start', enc);
    fireLoadout('start');
    applyPartBuff('Face', 'start', enc);
    return st;
  }

//__U507 encRatio__
  function encRatio(st) {
    var a = st.pcMax > 0 ? Math.max(0, st.pc) / st.pcMax : 0;
    var b = 0;
    (st.npcs || []).forEach(function (e) {
      if (e.npcMax > 0) b += Math.max(0, e.npc) / e.npcMax;
    });
    if (a + b <= 0) return 0.5;
    return Math.max(0, Math.min(1, a / (a + b)));
  }

//__U508 pushEncText__
  function pushEncText(html) {
    var enc = V() && V().encounter;
    if (!enc || !html) return;
    enc.intro_text = enc.intro_text ? enc.intro_text + '<br><br>' + html : html;
  }

//__U509 pickSeeded__
  function pickSeeded(list, seed) {
    if (!Array.isArray(list) || !list.length) return '';
    return list[Math.floor(hash01(seed) * list.length) % list.length];
  }

//__U509a dryLine__
  /* 干射文本按人写，群交里能看出是谁在干射。 */
  function dryLine(name, kind) {
    var who = name || '对方';
    if (kind === 'female' || kind === 'other') return '（' + who + '）很明显无法再继续战斗了';
    return '（' + who + '）尝试射精但是很明显失败了';
  }

//__U510 CREAMPIE_TAG__
  var CREAMPIE_TAG = {
    '深宫直送': [
      '他没退出去。那股热被顶到很深的地方，深到你分不清是哪里在跳。',
      '射的时候他往里压了一下，像是要把东西送到一个平时到不了的地方。'
    ],
    '绝顶贡礼': [
      '他射的同一刻你也到了，两道热撞在一起，你连叫都没来得及。',
      '你在他身上发抖的时候，他正往里灌。分不清是谁先开始的。'
    ],
    '余韵烙印': [
      '他退出去很久了，那股热还贴在原处，像被谁按着不许散。',
      '你并了并腿，里面的东西跟着动了一下。那感觉要留很久。'
    ],
    '浓精': [
      '比你想的稠。它挂在里面不肯往下走，你能清楚地觉出它有多重。',
      '太浓了。咽不下去的那种浓，只能含着，含到最后自己化了。'
    ],
    '溢满反哺': [
      '太多了。袋腔胀得厉害，你怀疑自己根本装不下。',
      '他还硬着，新的就已经在往外挤。你只能张开，全接下来。'
    ],
    '淫浸': [
      '热留在里面不肯散。你夹了一下，它反而更烫了。',
      '那股热慢慢渗开，像有人把手按在小腹上，一直不拿开。'
    ]
  };

//__U511 CREAMPIE_FLAVOR__
  var CREAMPIE_FLAVOR = {
    '乳腥': '腥味跟着那股热一起涌上来，你下意识咽了一下。',
    '麝膻': '膻味混着汗味，从下面一直冲到鼻子里。',
    '栗香': '先是淡的，等它在里面化开，那股栗子似的甜才慢慢涌上来。',
    '铁锈': '一点点锈味，像咬破了嘴唇，你却忍不住去舔。',
    '潮咸': '咸的。像夏天，像贴在后背的衬衫。',
    '酸酵': '闷酸在舌根泛开，你皱了皱眉，又没舍得吐。',
    '甜腻': '甜得发腻，腻到喉咙想喝水，可你还是咽了。',
    '涩舌': '舌面被收紧了，干得说不出话。',
    '奶栗': '奶腥先到，栗子的甜追在后面，两种味道在嘴里打架。',
    '汗盐': '膻里裹着咸，像刚从太阳底下回来。',
    '锈涩': '锈味散得快，留下的干涩却含在嘴里不肯走。',
    '酵甜': '酸先顶开，甜又慢慢漫回来，酸被关在里面出不去。'
  };

//__U512 DRAIN_LINES__
  var DRAIN_LINES = [
    '他抖了一下，再也射不出东西。可你还没放过他。',
    '他被榨空了，连腿都在抖。你把最后那点也刮干净，一滴没剩。',
    '他求你别再动了。你只是收紧了一下，把最后那点也吸了出来。'
  ];

//__U512b EMPTY_DRAIN_LINES__
  var EMPTY_DRAIN_LINES = [
    '他彻底空了，连最后一滴都没剩下。',
    '他张着嘴喘，什么也交不出来——你已经把他榨到了底。',
    '他软下去的时候，里面空得像被洗过。'
  ];

//__U512c DRAIN_OVERFLOW_LINES__
  var DRAIN_OVERFLOW_LINES = [
    '袋腔装不下的那部分没有流走，沉在小腹里，等着你之后慢慢收。',
    '双袋先满了，剩下的就留在身体里，热热地贴着。',
    '装不下的都留在了里面，之后还能再吸。'
  ];

//__U512e FEMALE_DRAIN_LINES__
  var FEMALE_DRAIN_LINES = [
    '她抖了一下，完全没有力气了。可你还没放过她。',
    '她的体力见底了，连腿都在抖。你则进行最后的冲锋',
    '她求你别再动了。你只是稍微使劲了一下，她随即没了动静。'
  ];

//__U512f FEMALE_EMPTY_LINES__
  var FEMALE_EMPTY_LINES = EMPTY_DRAIN_LINES.map(function (x) { return x.replace(/他/g, '她'); });

//__U512h OTHER_DRAIN_LINES__
  var OTHER_DRAIN_LINES = [
    '对方腿一软，靠在你身上，连站都站不稳了。',
    '最后一点力气也被你抽走，只能任你摆布。',
    '对方彻底软下去，连抬手的力气都没有了。'
  ];

//__U512i ALL_DRAIN_LINES__
  var ALL_DRAIN_LINES = [
    '场上已经没人还能站直了。你把他们一个个榨到了底。',
    '一个接一个地空了。你收手的时候，四周只剩喘气声。',
    '所有人都被你榨干了，连最后一点也没剩下。'
  ];

//__U513 COLLAPSE_LINES__
  var COLLAPSE_LINES = [
    '你撑不住了。膝盖一松，人往下滑，连话都说不完整。',
    '最后一次高潮把你抽空了。你只能瘫在那里，任他退出去。',
    '你听见自己在喘，声音不像自己的。身体已经不听使唤了。'
  ];

//__U514 pushCreampieText__
  function pushCreampieText(profile, loc) {
    var enc = V() && V().encounter;
    if (!enc || !profile) return;
    var lines = [];
    getSpecials(profile).forEach(function (x) {
      var l = CREAMPIE_TAG[x.name];
      if (l) lines.push(pickSeeded(l, profile.name + '|' + x.name));
    });
    if (profile.flavor && CREAMPIE_FLAVOR[profile.flavor.name]) {
      lines.push(CREAMPIE_FLAVOR[profile.flavor.name]);
    }
    if (lines.length) pushEncText(lines.join('<br><br>'));
  }

//__U515 spendPcStamina__
  function spendPcStamina(n) {
    var enc = V() && V().encounter;
    var st = ensureEncStamina(enc);
    if (!st || !st.active) return;
    st.pc = Math.max(0, st.pc - n);
    st.flash = '你到了 · −' + n;
    if (st.pc <= 0 && !st.collapsed) {
      if (nourishLevel('Willpower') >= 3 && !st._cccWillSave6) {
        st._cccWillSave6 = true;
        st.pc = 6;
        st.flash = '意志力 · 撑住';
        log('意志力滋养：本场第一次体力见底不会结束，回复 6 点体力。');
        return;
      }
      st.collapsed = true;
      onPcCollapse(st);
    }
  }

//__U516 spendNpcStamina__
  function spendNpcStamina(n, loc, who) {
    var enc = V() && V().encounter;
    var st = ensureEncStamina(enc);
    if (!st || !st.active) return;
    var e = who ? stamEntryOf(st, who) : (st.npcs[0] || null);
    if (!e || e.drained) return;
    e.npc = Math.max(0, e.npc - n);
    var verb = e.kind === 'female' ? '她到了' : (e.kind === 'other' ? '到了' : '他射了');
    st.flash = (st.npcs.length > 1 ? e.name + ' ' : '') + verb + ' · −' + n;
    if (e.npc <= 0) {
      e.drained = true;
      onNpcDrained(e, loc, st);
      if (st.npcs.every(function (x) { return x.drained; }) && st.npcs.length > 1) {
        pushEncText(pickSeeded(ALL_DRAIN_LINES, (st.npcs[0] && st.npcs[0].name || '') + '|all'));
      }
    }
  }

//__U517 onNpcDrained__
  function onNpcDrained(e, loc, st) {
    try {
      /* 兼容旧调用 onNpcDrained(st, loc)：取第一条。 */
      if (e && Array.isArray(e.npcs)) {
        st = e;
        e = st.npcs[0];
      }
      if (!e) return;
      st = st || (V() && V().encounter && V().encounter.cccStam);
      var group = !!(st && st.npcs && st.npcs.length > 1);
      var pre = group ? (e.name + '：') : '';
      var female = e.kind === 'female';
      var profile = null;
      if (e.name) {
        try {
          profile = female ? npcFemaleProfile(e.name) : (e.kind === 'male' ? npcProfile(e.name) : null);
        } catch (err) { profile = null; }
      }
      if (female) {
        var fLeft = profile ? Math.max(0, Number(profile.cur) || 0) : 0;
        var fMoved = fLeft > 0.05 ? drainNectarBody(e.name, fLeft) : 0;
        if (profile) profile.cur = 0;
        pushEncText(pre + pickSeeded(fLeft > 0.05 ? FEMALE_DRAIN_LINES : FEMALE_EMPTY_LINES, e.name + '|drain'));
        log('榨干：' + e.name + ' 剩余爱液 ' + fLeft.toFixed(1) + ' ml ' +
          (fMoved > 0.05 ? '全部落到体表（可吸收）。' : '（她已经空了）。'));
        return;
      }
      if (e.kind === 'other' || !profile) {
        pushEncText(pre + pickSeeded(OTHER_DRAIN_LINES, e.name + '|drain'));
        log('榨干：' + e.name + ' 已经没有体力了。');
        return;
      }
      var left = profile ? Math.max(0, Number(profile.cur) || 0) : 0;
      var where = loc || 'vagina';
      if (profile) profile.cur = 0;
      var moved = { stored: 0, rest: 0 };
      if (left > 0.05 && profile) {
        moved = storeDrain(where, profile.name, left, profile);
        if (moved.rest > 0.05) {
          pushEncText(pre + pickSeeded(DRAIN_OVERFLOW_LINES, e.name + '|overflow'));
        }
      }
      pushEncText(pre + pickSeeded(left > 0.05 ? DRAIN_LINES : EMPTY_DRAIN_LINES, e.name + '|drain'));
      log('榨干：' + e.name + ' 剩余 ' + left.toFixed(1) + ' ml 被全部卷走' +
        (left > 0.05
          ? '（入袋 ' + moved.stored.toFixed(1) + ' ml，体内 ' + moved.rest.toFixed(1) + ' ml）。'
          : '（他已经空了）。'));
    } catch (e) {
      console.error('[CCC] onNpcDrained', e);
    }
  }

//__U518 onPcCollapse__
  function onPcCollapse(st) {
    try {
      try { setup.Needs.increase_need('Pain', 150); } catch (e1) { console.error(e1); }
      try { setup.Needs.increase_need('Satisfaction', 200); } catch (e2) { console.error(e2); }
      try {
        var need = V().pcneeds;
        if (need) need.Arousal = 0;
      } catch (e3) { console.error(e3); }
      pushEncText(pickSeeded(COLLAPSE_LINES, st.name + '|collapse'));
      log('力竭：你撑不住了。');
    } catch (e) {
      console.error('[CCC] onPcCollapse', e);
    }
  }

//__U519 buildArena__
  function buildArena(st) {
    var wrap = document.createElement('div');
    wrap.className = 'ccc-arena-wrap';

    var npcs = st.npcs || [];
    var pct = encRatio(st) * 100;
    var danger = st.pc <= 2 || (st.pcMax > 0 && st.pc / st.pcMax < 0.2);

    var head = document.createElement('div');
    head.className = 'ccc-arena-nums';
    var left = document.createElement('span');
    left.className = 'ccc-arena-you' + (danger ? ' warn' : '');
    left.textContent = '你 ' + Math.ceil(st.pc) + '/' + st.pcMax;
    head.appendChild(left);

    var right = document.createElement('span');
    right.className = 'ccc-arena-him';
    npcs.forEach(function (e) {
      var tag = document.createElement('span');
      tag.className = 'ccc-arena-name ' + (e.kind || 'male') + (e.drained ? ' drained' : '');
      tag.textContent = e.name + ' ' + Math.ceil(e.npc) + '/' + e.npcMax + (e.drained ? '（榨干）' : '');
      right.appendChild(tag);
    });
    head.appendChild(right);
    wrap.appendChild(head);

    var bar = document.createElement('div');
    bar.className = 'ccc-arena' + (danger ? ' danger' : '');

    var pcSide = document.createElement('div');
    pcSide.className = 'ccc-arena-pc' + (pct > 50 ? ' winning' : '');
    pcSide.style.width = pct.toFixed(1) + '%';
    bar.appendChild(pcSide);

    var npcSide = document.createElement('div');
    npcSide.className = 'ccc-arena-npc' + (pct < 50 ? ' winning' : '');
    npcSide.style.width = Math.max(0, 100 - pct).toFixed(1) + '%';

    var totalRatio = 0;
    npcs.forEach(function (e) {
      if (!e.drained && e.npcMax > 0) totalRatio += Math.max(0, e.npc) / e.npcMax;
    });
    npcs.forEach(function (e) {
      if (e.drained) return;
      var ratio = e.npcMax > 0 ? Math.max(0, e.npc) / e.npcMax : 0;
      if (ratio <= 0 || totalRatio <= 0) return;
      var seg = document.createElement('div');
      seg.className = 'ccc-arena-seg ' + (e.kind || 'male');
      seg.style.width = (ratio / totalRatio * 100).toFixed(2) + '%';
      seg.textContent = e.name;
      seg.title = e.name + ' ' + Math.ceil(e.npc) + '/' + e.npcMax;
      npcSide.appendChild(seg);
    });
    bar.appendChild(npcSide);

    var seam = document.createElement('i');
    seam.className = 'ccc-arena-seam';
    seam.style.left = pct.toFixed(1) + '%';
    bar.appendChild(seam);

    wrap.appendChild(bar);

    if (st.flash) {
      var flash = document.createElement('div');
      flash.className = 'ccc-arena-flash';
      flash.textContent = st.flash;
      wrap.appendChild(flash);
      st.flash = '';
    }
    return wrap;
  }

//__U520 injectArena__
  function injectArena() {
    try {
      var enc = V() && V().encounter;
      if (!enc) return;
      var st = ensureEncStamina(enc);
      if (!st || !st.active) return;
      var doc = document;
      var host = doc.querySelector ? doc.querySelector('#passages .passage') : null;
      if (!host) return;
      var old = doc.querySelector('.ccc-arena-wrap');
      if (old && old.parentNode) old.parentNode.removeChild(old);
      host.insertBefore(buildArena(st), host.firstChild);
    } catch (e) {
      console.error('[CCC] injectArena', e);
    }
  }

//__U521 pcOrgasmCount__
  function pcOrgasmCount(enc) {
    var arr = enc && enc.orgasms;
    if (!Array.isArray(arr)) return 0;
    var pcName = (V() && V().pcname) || 'PC';
    var n = 0;
    for (var i = 0; i < arr.length; i++) {
      var o = arr[i] || {};
      if (o.subject === 'PC' || o.object === 'PC' || o.subject === pcName || o.object === pcName) n++;
    }
    return n;
  }

//__U522 settleAftercare__
  function settleAftercare(enc) {
    if (!enc || enc._cccAftercareDone) return;
    var lv = techLevel('aftercare');
    if (lv < 1) return;
    var count = pcOrgasmCount(enc);
    if (count < 1) return;
    var s = ensureState();
    addNeed(NEED.satisfaction, 50);
    if (lv >= 2 && count >= 2) s.aftercareRest = 1;
    if (lv >= 3) s.aftercareShot = 1;
    enc._cccAftercareDone = true;
    log('余韵：遭遇收尾，满足 +50' + (lv >= 2 && count >= 2 ? '；下一场开始 +1 体力' : '') +
      (lv >= 3 ? '；下一场第一次男射 +1 ml' : '') + '。');
  }

//__U523 installEncounterPatch__
  function installEncounterPatch() {
    try {
      var Enc = window.Encounter;
      if (!Enc || !Enc.prototype) return;
      if (Enc.prototype.__cccPatched) return;
      var orig = Enc.prototype.time_to_end;
      if (typeof orig !== 'function') return;
      Enc.prototype.time_to_end = function () {
        try {
          var st = ensureEncStamina(this);
          var ended;
          if (!st || !st.active) ended = orig.apply(this, arguments);
          else if (st.pc <= 0) ended = true;                    // PC 力竭 → 结束
          else if (st.npcs.length > 0 && st.npcs.every(function (e) { return e.drained; })) ended = true; // 所有人都被榨干 → 结束
          else if (this.abort) ended = orig.apply(this, arguments);
          else ended = false;                                  // 还有余力 → 继续
          if (ended) settleAftercare(this);
          return ended;
        } catch (e) {
          console.error('[CCC] time_to_end patch', e);
          return orig.apply(this, arguments);
        }
      };
      Enc.prototype.__cccPatched = true;
      log('遭遇体力：已接管 time_to_end。');
    } catch (e) {
      console.error('[CCC] installEncounterPatch', e);
    }
  }

//__U524a installNeedPatch__
  function installNeedPatch() {
    try {
      var N = setup.Needs;
      if (!N || typeof N.increase_need !== 'function' || N.__cccPainPatched) return;
      var orig = N.increase_need;
      N.increase_need = function (key, amt) {
        try {
          if ((key === 'Pain' || key === 'pain') && Number(amt) > 0) {
            amt = Number(amt) * nourishWillpowerPainScale();
          }
        } catch (e) { }
        return orig.call(this, key, amt);
      };
      N.__cccPainPatched = true;
    } catch (e) { console.error('[CCC] installNeedPatch', e); }
  }

//__U524b installHomeworkPatch__
  function installHomeworkPatch() {
    try {
      if (setup.School && typeof setup.School.do_homework === 'function' && !setup.School.__cccHwPatched) {
        var origHw = setup.School.do_homework;
        setup.School.do_homework = function (course, minutes) {
          var ret = origHw.apply(this, arguments);
          try { noteHomeworkDone(course); } catch (e) { }
          return ret;
        };
        setup.School.__cccHwPatched = true;
      }
      if (setup.Time && typeof setup.Time.advance_time === 'function' && !setup.Time.__cccHwFastPatched) {
        var origAdv = setup.Time.advance_time;
        setup.Time.advance_time = function (minutes) {
          var fast = false;
          try {
            fast = !!(window.__cccHwFastUntil && Date.now() <= window.__cccHwFastUntil &&
              nourishLevel('Intellectual') >= 3);
          } catch (e) { }
          window.__cccHwFastUntil = 0;
          return origAdv.call(this, fast ? 1 : minutes);
        };
        setup.Time.__cccHwFastPatched = true;
      }
      if (typeof document !== 'undefined' && document.addEventListener && !window.__cccHwClickPatched) {
        window.__cccHwClickPatched = true;
        document.addEventListener('click', function (ev) {
          try {
            var el = ev.target;
            if (el && el.nodeType === 3) el = el.parentElement;
            if (el && el.closest) el = el.closest('a');
            if (!el || el.tagName !== 'A') return;
            var txt = String(el.textContent || '').replace(/\s+/g, ' ').trim();
            if (/^Do .+ homework$/i.test(txt)) window.__cccHwFastUntil = Date.now() + 1500;
          } catch (e) { }
        }, true);
      }
    } catch (e) { console.error('[CCC] installHomeworkPatch', e); }
  }

//__U524c installSkillPatch__
  function installSkillPatch() {
    try {
      var P = window.Person;
      if (!P || !P.prototype || typeof P.prototype.raise_skill !== 'function') return;
      if (P.prototype.__cccSkillPatched) return;
      var orig = P.prototype.raise_skill;
      P.prototype.raise_skill = function (skill, level_check, multiplier, amount) {
        var isPc = !!this.is_pc;
        var before = 0;
        if (isPc) {
          try { before = Number((V().pcskills || {})[skill]) || 0; } catch (e) { }
        }
        var ret = orig.apply(this, arguments);
        if (!isPc) return ret;
        try {
          var after = Number((V().pcskills || {})[skill]) || 0;
          var delta = after - before;
          if (delta > 0) {
            var lv = nourishLevel('Studying');
            if (lv === 1 || lv === 2) {
              studyArousalForSkill(skill);
            } else if (lv >= 3 && !this.__cccSkillDouble) {
              this.__cccSkillDouble = true;
              try { orig.call(this, skill, level_check, multiplier, delta); }
              finally { this.__cccSkillDouble = false; }
            }
          }
        } catch (e) { }
        return ret;
      };
      P.prototype.__cccSkillPatched = true;
    } catch (e) { console.error('[CCC] installSkillPatch', e); }
  }

//__U524 installActPatch__
  function installActPatch() {
    try {
      var P = window.Person;
      if (!P || !P.prototype || typeof P.prototype.do_act !== 'function') return;
      if (P.prototype.__cccActPatched) return;
      var orig = P.prototype.do_act;
      P.prototype.do_act = function (actname, target) {
        var beforePain = 0;
        try { beforePain = Number(setup.Needs.get_need('Pain')) || 0; } catch (e) { }
        var ret = orig.apply(this, arguments);
        try {
          var actor = this;
          var enc = V().encounter;
          if (!enc || !target) return ret;
          var act = setup.sexacts && setup.sexacts[actname];
          /* 你用某个部位对别人做行动：触发该部位的 4/5 级临时效果。 */
          if (actor.is_pc && !target.is_pc && act) {
            nourishDancingArousal(target);
            var pcParts = act['subject parts'] || [];
            pcParts.forEach(function (part) {
              var sk = SHOT_PART_SKILL[part];
              if (sk) applyPartBuff(sk, 'act', enc, target);
            });
            return ret;
          }
          if (!target.is_pc || actor.is_pc) return ret;
          nourishCharismaArousal(actor);
          var name = actor.person || actor.name || '';
          var profile = name ? npcProfile(name) : null;
          if (!profile) return ret;
          var scale = 1;
          if (act) {
            var sp = act['subject parts'] || [];
            var op = act['object parts'] || [];
            scale = painScaleForParts(sp.concat(op));
            if (sp.indexOf('penis') >= 0 && (op.indexOf('vagina') >= 0 || op.indexOf('anus') >= 0)) {
              triggerBodyTagPhase(profile, 'insert', enc);
              fireLoadout('insert');
            }
          }
          var afterPain = 0;
          try { afterPain = Number(setup.Needs.get_need('Pain')) || 0; } catch (e) { }
          if (afterPain > beforePain) {
            if (scale < 1) subNeed(NEED.pain, (afterPain - beforePain) * (1 - scale));
            triggerBodyTagPhase(profile, 'pain', enc);
          }
        } catch (e) { console.error('[CCC] do_act tag', e); }
        return ret;
      };
      P.prototype.__cccActPatched = true;
    } catch (e) { console.error('[CCC] installActPatch', e); }
  }

//__U525 installSuccPatches__
  function installSuccPatches() {
    if (!window.Person || !window.setup || !window.setup.Needs) return false;
    if (!Person.prototype.do_cum || !setup.Needs.sleep) return false;
    if (Person.prototype.__cccCumPatched) return true;
    Person.prototype.__cccCumPatched = true;

    var origCum = Person.prototype.do_cum;
    Person.prototype.do_cum = function (cumact, target, donotrecord) {
      // 先拍快照，再跑原版；用前后计数差判断这一发是否真的落到 PC 体内。
      // 原版会就地把 cumact 改成 condom / pullout 后的真实位置，所以也要在调用后才读。
      var before = null;
      try { before = cumCounts(); } catch (e) { before = null; }
      var ret = origCum.apply(this, arguments);
      onDoCum(this, target, cumact, before);
      return ret;
    };

    /* 主角选择「吞下」时，先把口腔里这一发记进胃部；原版随后清口腔并计吞咽次数。 */
    try {
      if (typeof Person.prototype.swallow_cum === 'function' && !Person.prototype.__cccSwallowPatched) {
        var origSwallow = Person.prototype.swallow_cum;
        Person.prototype.swallow_cum = function () {
          try {
            if (this && this.is_pc) captureSwallowed();
          } catch (e) { console.error('[CCC] swallow capture', e); }
          return origSwallow.apply(this, arguments);
        };
        Person.prototype.__cccSwallowPatched = true;
      }
    } catch (e) { console.error('[CCC] swallow patch', e); }

    installEncounterPatch();
    installActPatch();
    installNeedPatch();
    installHomeworkPatch();
    installSkillPatch();

    var origSleep = setup.Needs.sleep;
    setup.Needs.sleep = function (minutes, sleeprate, advancetime) {
      onSleep(minutes);
      return origSleep.apply(this, arguments);
    };

    /* v0.13.2：滋养的 ★★「判定 +1」不再挂 skillcheck_rate 钩子。
     * 旧实现会给 pcskills 临时 +100，等于全技能 +1 级；现在整体关闭。 */
    return true;
  }

//__U526 installSuccUi__
  function installSuccUi() {
    if (window.__cccSuccUi) return true;
    window.__cccSuccUi = true;
    // 人物界面切 tab 时同步「卡片只在概览页」
    jQuery(document).on('click.ccc', '.tabgroup-button', function () {
      setTimeout(syncNpcCardTab, 0);
      setTimeout(syncNpcCardTab, 60);
    });
    jQuery(document).on(':passagestart.ccc', function () {
      setTimeout(updateSidebar, 0);
    });
    watchNpcDialogs();
    setTimeout(function () {
      updateSidebar();
    }, 0);
    /* 0.76.0：面板打开时不再每秒重写页面侧栏（DOM churn 可能把滚动位置拽回顶部） */
    setInterval(function () {
      try {
        var dlg = document.getElementById('ui-dialog');
        if (dlg && dlg.classList.contains('open')) return;
      } catch (e) { }
      updateSidebar();
    }, 1000);
    return true;
  }

//__U527 showSemenTab__
  function showSemenTab(name) {
    if (!ensureState().skills.senseCapacity) return false;
    if (name) return !!npcProfile(name);
    return true;
  }

//__U528 npcSemenHTML__
  function npcSemenHTML(name) {
    var s = ensureState();
    if (!s.skills.senseCapacity) return '';
    var p = npcProfile(name);
    if (!p) return '';
    recoverNpc(p);
    var pct = Math.max(0, Math.min(100, (p.cur / Math.max(1, p.cap)) * 100));
    var html = '<div class="ccc-npc-semen">';
    html += '<div class="ccc-npc-semen-head"><span>精液</span><span>' + p.cur.toFixed(1) + ' / ' + p.cap + ' ml</span></div>';
    html += '<div class="ccc-npc-semen-bar"><span style="width:' + pct + '%"></span></div>';
    html += '<div class="ccc-npc-semen-note">恢复：1–3 ml / 2 小时</div>';
    if (hasFlavorSense(s)) {
      html += '<div class="ccc-npc-semen-line">舌尖印象：' + escHtml(p.flavor ? p.flavor.name : '普通') + '</div>';
    }
    if (hasSemenSense(s)) {
      html += '<div class="ccc-npc-semen-line">精液效果：' + escHtml(p.special ? p.special.name : '无') + '</div>';
    }
    html += '</div>';
    return html;
  }

  Object.assign(S.succ = S.succ || {}, {
    isCertified: isCertified,
    codexStore: codexStore,
    npcProfile: npcProfile,
    getSpecials: getSpecials,
    turnonLabel: turnonLabel,
    personBody: personBody,
    panel: { open: openPanel, tabs: panelTabList, refresh: refreshPanel },
    debugPanel: openDebugPanel,
    updateSidebar: updateSidebar,
    injectNpcCard: injectNpcCard
  });

  S.debug.dream = function (type) { var s = ensureState(); s.awakeningPending = true; s.dreamPending = type || 'meal'; s.dreamHadCum = type !== 'wet'; showDream(); },
    /* 测试用：直接走一次 PC 高潮结算（当前遭遇的 partner1 作为对象） */

  S.debug.pcOrgasm = function () { onPcOrgasm(V().pc, (V() && V().partner1) || null); };

  S.debug.certifyNpcFemale = certifyNpcFemale;

  S.debug.hasRefinedNectar = hasRefinedNectar;

  S.debug.dreamSlotBusy = dreamSlotBusy;

  S.debug.requestBagUpgrade = requestBagUpgrade;

  S.debug.requestPerception = requestPerception;

  S.debug.storePalate = function (loc, donor, ml) { return storePalateDirect(loc, donor, ml, null); };

  S.debug.soak = function () { applySoak(); };

  S.debug.unlockNourishBag = applyNourishBagUnlock;

  S.debug.renderCodex = function (root) {
      // 测试用：把图鉴渲染到一个给定节点里（无头环境没有 Dialog）
      renderCodexPage(root || document.createElement('div'), ensureState());
      return root;
    },
    /* 0.82.5：面板版图鉴 / 面板 tab 表（无头环境测试用） */

  S.debug.renderCodexPanel = function (root) {
      renderCodexPanelPage(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.panelTabs = function () { return panelTabList(ensureState()); };

  S.debug.renderPanel = function (root, tab) {
      if (tab) S._panelTab = tab;
      var host = root || document.createElement('div');
      buildPanelContent(host, ensureState());
      return host;
    };

  S.debug.guideTopics = function () { return GUIDE_TOPICS.map(function (t) { return t.id; }); };

  S.debug.renderGuide = function (root, id) {
      if (id !== undefined) S._guideTab = id || '';
      var host = root || document.createElement('div');
      renderGuidePage(host, ensureState());
      return host;
    };

  S.debug.renderNourish = function (root) {
      renderNourishPage(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.groupDonors = groupDonors;

  S.debug.tagDef = tagDef,
    /* 0.52.0：肉鼎面板（无头环境测试用） */

  S.debug.cauldronPanel = function (host) {
      openCauldron(host || document.createElement('div'), ensureState());
      return host;
    },
    /* 0.53.0：肉鼎解锁链 */

  S.debug.cauldronReady = function () { return cauldronReady(); };

  S.debug.requestCauldron = requestCauldronUnlock,
    /* 0.54.0：爱液 / 体表 / 炼化 / 赋相 */

  S.debug.pcNectarRecover = function (h) { return pcNectarRecover(ensureState(), h); };

  S.debug.dryNectarBody = function () { return dryNectarBody(ensureState()); };

  S.debug.nectarBodyAdd = nectarBodyAdd;

  S.debug.absorbNectarBody = absorbNectarBody;

  S.debug.absorbLocations = absorbLocations;

  S.debug.hasCumAt = hasCumAt;

  S.debug.loadoutPanel = function (host) { renderLoadoutPage(host, ensureState()); };

  S.debug.tryRefine = tryRefine;

  S.debug.tryAlchemy = tryAlchemy;

  S.debug.collectCauldronResult = collectCauldronResult;

  S.debug.cauldronBusy = function () { return cauldronBusy(ensureState()); };

  S.debug.cauldronJobLeft = function () { return cauldronJobLeft(ensureState()); };

  S.debug.wombToCauldron = wombToCauldron;

  S.debug.clearCauldron = clearCauldron;

  S.debug.bagToCauldron = bagToCauldron;

  S.debug.cauldronTotal = function () { return cauldronTotalMl(ensureState()); };

  S.debug.cauldronFemale = function () { return cauldronFemaleMl(ensureState()); };

  S.debug.cauldronPendingTags = function (mode) { return cauldronTagsFor(ensureState(), mode || 'nectar'); };

  S.debug.cauldronRefineReady = function (mode) { return cauldronRefineReady(ensureState(), mode); };

  S.debug.cauldronRefineMissing = function (mode) { return cauldronRefineMissing(ensureState(), mode); };

  S.debug.cauldronRefineStatus = function (mode) { return cauldronRefineStatus(ensureState(), mode); };

  S.debug.cauldronUnlearned = function (mode) { return cauldronUnlearned(ensureState(), mode); };

  S.debug.cauldronPair = function (mode) { return cauldronPairMl(ensureState(), mode || 'nectar'); };

  S.debug.advanceNectarTime = function (h) { return advanceNectarTime(ensureState(), h); };

  S.debug.learnTag = function (cat, name, from) { return learnTag(ensureState(), cat, name, from); };

  S.debug.equipTag = equipTag;

  S.debug.loadoutActive = loadoutActive;

  S.debug.fireLoadout = fireLoadout;

  S.debug.applyMaleTag = applyMaleTag;

  S.debug.loadoutNames = loadoutNames;

  S.debug.loadoutScentBonus = loadoutScentBonus;

  S.debug.loadoutCollectRate = loadoutCollectRate;

  S.debug.loadoutEffects = LOADOUT_EFFECTS;

  S.debug.refineHoursFor = refineHoursFor;

  S.debug.cauldronCap = function () { return CAULDRON_CAP; };

  S.debug.refineEach = function () { return REFINE_EACH; },
    /* 0.56.0：炼丹蓝图 */

  S.debug.blueprints = function (cat) { return blueprintList(ensureState(), cat); };

  S.debug.blueprintCount = function (cat) { return blueprintList(ensureState(), cat).length; };

  S.debug.alchemyStatus = function (cat, name) {
      var s = ensureState();
      var bp = blueprintList(s, cat).filter(function (b) { return b.name === name; })[0];
      return alchemyStatus(s, bp);
    };

  S.debug.alchemyMats = function () { return ALCHEMY_MATS.slice(); };

  S.debug.renderAlchemy = function (root) { renderAlchemyPage(root, ensureState()); return root; };

  S.debug.pills = function () { return pillList(ensureState()); };

  S.debug.giftPillTo = function (name, pill) { return applyPillTagToNpc(ensureState(), pill, name); };

  S.debug.pillGroups = function () { return pillGroups(ensureState()); };

  S.debug.addPill = function (cat, name, from, src, use) { return addPill(ensureState(), cat, name, from, src, use); };

  S.debug.eatPill = eatPill;

  S.debug.givePill = givePill;

  S.debug.pillGiveTargets = function () { return pillGiveTargets(ensureState()); };

  S.debug.canGivePill = function (pill, n) { return canGivePill(ensureState(), pill, n); };

  S.debug.craftPill = function (cat, name) {
      var bp = blueprintList(ensureState(), cat).filter(function (b) { return b.name === name; })[0];
      return craftPill(bp);
    };

  S.debug.recipeOf = function (cat, name) {
      var bp = blueprintList(ensureState(), cat).filter(function (b) { return b.name === name; })[0];
      return bp ? recipeOf(bp) : null;
    };

  S.debug.renderLoadout = function (root) { renderLoadoutPage(root, ensureState()); return root; },
    /* 0.49.0：女性档案 / 图鉴 / 测试入口 */

  S.debug.cardProfile = npcCardProfile;

  S.debug.is3N = is3NCandidate;

  S.debug.certCWord = CERT_C_WORD;

  S.debug.nectarCats = NECTAR_CODEX_CATS;

  S.debug.liquidCodex = LIQUID_CODEX;

  S.debug.specialCats = SPECIAL_CODEX_CATS;

  S.debug.liquidList = liquidList;

  S.debug.liquidPaint = liquidSwatch;

  S.debug.nectarTags = nectarAllTags;

  S.debug.nectarText = nectarTagText;

  S.debug.nectarPaint = nectarFxPaint;

  S.debug.recoverNectar = function (name) {
      var p = npcFemaleProfile(name);
      if (!p) return null;
      recoverNpc(p);
      return { cap: p.cap, cur: p.cur };
    },
    /* 通用：按 2 小时一跳结算任一 NPC（男性 / 女性都能测） */

  S.debug.recoverSlot = function (name) {
      var p = npcCardProfile(name);
      if (!p) return null;
      if (p.kind === 'female') refreshNectarProfile(p);
      recoverNpc(p);
      return { kind: p.kind || 'male', cap: p.cap, cur: p.cur, lastRecoverHour: p.lastRecoverHour };
    };

  S.debug.recoverTick = function () { return { hours: RECOVER_TICK_HOURS, max: RECOVER_TICK_MAX }; };

  S.debug.buildFemaleCard = function (name) {
      var p = npcFemaleProfile(name);
      if (!p) return null;
      return buildFemaleCardBody(name, p, ensureState());
    };

  S.debug.renderActive = function (root) {
      renderActivePage(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.labels = TURNON_CN;

  S.debug.renderStorage = function (root) {
      // 测试用：储精袋页（含扇形图 / 图例 / 残留）渲染到给定节点
      renderStoragePage(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.renderAbsorb = function (root) {
      // 测试用：吸收页
      renderAbsorbPage(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.stomachMl = function () { return stomachMl(ensureState()); };

  S.debug.addStomach = function (ml, donor) {
      return stomachAddParts([{ ml: ml, donor: donor || '调试NPC' }]);
    };

  S.debug.captureSwallow = function () { return captureSwallowed(); };

  S.debug.absorbStomach = function () { return absorbStomach(); };

  S.debug.processStomach = function () { return processStomach(ensureState()); };

  S.debug.renderSkills = function (root) {
      renderSkillsPage(root || document.createElement('div'), ensureState());
      return root;
    };

  S.debug.organ = function () {
      return buildOrganV2(ensureState());
    };

  S.debug.sleep = function (minutes) {
      onSleep(minutes || 120);
    };

  S.debug.firstMeal = function () {
      return applyFirstMeal();
    };

  S.debug.codexUnlock = codexUnlock;

  S.debug.codexClear = codexClear;

  S.debug.runSpecialTests = runSpecialTests;

  S.debug.runOneSpecialTest = runOneSpecialTest;

  S.debug.buildDebugGrid = buildDebugGrid

  REFINE_MODES.alchemy = { id: 'alchemy', label: '炼丹', need: '', cats: [] };

  NOURISH_GROUPS.forEach(function (g) { NOURISH_SKILLS = NOURISH_SKILLS.concat(g.skills); });

  S.openPanel = openPanel;

  S.openDebugPanel = openDebugPanel;

  S.scroll = {
    anchorDelta: anchorDelta,
    capture: capturePanelScroll,
    restore: restorePanelScroll,
    apply: applyKeyedAnchor,
    note: noteScrollAnchor,
    scrollers: panelScrollers
  };

  S.nourishLevel = nourishLevel;

  S.nourish = nourishSkill;

  S.nourishList = function () { return NOURISH_SKILLS.slice(); };

  S.techniques = {
    level: techLevel,
    unlock: unlockTechnique,
    ready: techReady,
    gate: techGate,
    list: function () { return TECH_BRANCHES.map(function (b) { return b.id; }); }
  };

  S.hasFlavorSense = hasFlavorSense;

  S.nourishStars = nourishStars;

  S.showSemenTab = showSemenTab;

  S.npcSemenHTML = npcSemenHTML;

  S.injectNpcCard = injectNpcCard;

  S.transferToTaste = transferToTaste;

  S.tasteSemen = tasteSemen;

  S.tasteCap = tasteCap;

  S.updateSidebar = updateSidebar;

  S.absorb = absorbLocation;

  S.absorbUnlock = unlockAbsorbLevel;

  S.absorbCheck = canAbsorb;

  S.requestBagUpgrade = requestBagUpgrade;

  S.requestCapUpgrade = requestCapUpgrade;

  S.bags = {
    caps: BAG_CAPS,
    capOf: function () { return bagCapOf(); },
    total: function (side) { return bagTotal(null, side); },
    totalAll: function () { return totalBagMl(); },
    free: function (side) { return bagFree(null, side); },
    full: function () { return bothBagsFull(); },
    sync: syncBags,
    upgrade: upgradeBagStage,
    transferTaste: transferTasteSide,
    transferBag: transferBagToBag
  };

  S.ovaries = {
    cap: function () { return ovaryCapOf(); },
    total: function (side) { return ovaryTotal(null, side); },
    free: function (side) { return ovaryFree(null, side); },
    transfer: transferBagToOvary,
    process: processOvaries
  };

  S.nourishBag = {
    cap: function () { return nourishBagCapOf(); },
    slots: function () { return nourishBagSlotsOf(); },
    total: function () { return nourishBagTotal(); },
    transfer: transferToNourish,
    tasteOut: transferTasteOut,
    transferOut: transferNourishOut,
    upkeepTaste: upgradeTasteBagCap,
    upgradeTaste: upgradeTasteBagCap,
    upgrade: upgradeNourishBagCap,
    use: nourishPart,
    buffs: function () { return (ensureState().partBuffs || []).slice(); },
    processTags: processTagBuffs,
    candidates: function () { return collectStoredTagCandidates(ensureState()); }
  };

  S.cap = {
    upgrade: upgradeEssenceCap,
    next: nextEssenceCap
  };

  S.perception = {
    costs: PERCEPTION_SKILLS,
    unlockCapacity: unlockCapacitySense,
    request: requestPerception,
    applyDream: applyPerceptionDream
  };

  S.codex = {
    store: function () { return codexStore(); },
    list: codexList,
    record: codexRecord,
    note: noteCodex,
    progress: codexProgress,
    total: codexTotalProgress,
    unlock: codexUnlock,
    clear: codexClear
  };

  S.rank = {
    stat: npcStat,
    is3C: is3CCandidate,
    isCertified: isCertified,
    certify: certifyNpc,
    revoke: revokeCertification
  };

  S.tags = {
    list: function () { return SPECIAL_TAGS.slice(); },
    def: tagDef,
    effect: tagEffectOf
  };

  S.colors = {
    flavor: flavorColor,
    flavorBg: flavorBackground,
    bodyRing: bodyRingColor,
    semenRing: semenRingColor,
    border: tagBorderStyle
  };

  S.revokeCert = revokeCertification;

  S.coverage = {
    audit: auditCoverage,
    carriers: collectCarriers,
    entries: allEntryKeys
  };

  S.stamina = {
    of: ensureEncStamina,
    ratio: encRatio,
    pcCost: pcStamCost,
    npcCost: npcStamCost,
    spendPc: spendPcStamina,
    spendNpc: spendNpcStamina,
    entries: function (st) {
      st = st || ensureEncStamina();
      return (st && st.npcs) || [];
    },
    entry: stamEntryOf,
    render: function (root, st) {
      st = st || ensureEncStamina();
      if (!st || !root) return root;
      root.appendChild(buildArena(st));
      return root;
    },
    max: { pc: pcStaminaMax, npc: npcStaminaMax }
  };

  S.showDream = showDream;

  ['_panelTab', '_guideTab', '_organFocus', '_organSide', '_skillPop', '_skillDefs', '_skillDetail', '_panelScroll']
    .forEach(function (n) { coreMoveField(n, S.succ, null); });

  S.succ._panelTab = S.succ._panelTab || 'storage';

  S.succ._guideTab = S.succ._guideTab || 'overview';

  CORE.install.push({ id: 'succ.patches', fn: installSuccPatches });

  CORE.install.push({ id: 'succ.ui', fn: installSuccUi });

  CORE.passage.push({ id: 'succ.ovaries', fn: processOvaries });

  CORE.passage.push({ id: 'succ.stomach', fn: processStomach });

  CORE.passage.push({ id: 'succ.soak', fn: applySoak });

  CORE.passage.push({ id: 'succ.sidebar', fn: updateSidebar });

  CORE.passage.push({ id: 'succ.npcCard', fn: injectNpcCard });

  CORE.passage.push({ id: 'succ.giftLink', fn: injectGiftLink });

  CORE.passage.push({ id: 'succ.arena', fn: injectArena });

  CORE.passage.push({ id: 'succ.dream', fn: function () {
    var st = ensureState();
    if (st.dreamPending && !V().sleeping && State.passage !== 'Sleep') {
      setTimeout(showDream, 50);
    }
  } });

  CORE.passage.push({ id: 'succ.sidebar100', fn: function () { setTimeout(updateSidebar, 100); } });

  CORE.normalize.push({ id: 'succ.state', fn: normalizeSuccState });

  S.succ._ = {
    ABSORB_BODY_LOCS: ABSORB_BODY_LOCS,
    ALCHEMY_HOURS_TAG: ALCHEMY_HOURS_TAG,
    ALCHEMY_MATS: ALCHEMY_MATS,
    ALCHEMY_MAT_LABEL: ALCHEMY_MAT_LABEL,
    ALCHEMY_TAKE_LINES: ALCHEMY_TAKE_LINES,
    BAG_CAPS: BAG_CAPS,
    BAG_TEXT: BAG_TEXT,
    CAULDRON_CAP: CAULDRON_CAP,
    CAULDRON_COST: CAULDRON_COST,
    CAUL_TUBE_D: CAUL_TUBE_D,
    CAUL_TUBE_D_R: CAUL_TUBE_D_R,
    CERT_C_WORD: CERT_C_WORD,
    CODEX_CATS: CODEX_CATS,
    COLLAPSE_LINES: COLLAPSE_LINES,
    COLLECT_AROUSAL: COLLECT_AROUSAL,
    COMPOSITE_FLAVORS: COMPOSITE_FLAVORS,
    COMPOSITE_RATE: COMPOSITE_RATE,
    CRAFT_ESSENCE_COST: CRAFT_ESSENCE_COST,
    CREAMPIE_FLAVOR: CREAMPIE_FLAVOR,
    CREAMPIE_TAG: CREAMPIE_TAG,
    CUSTOM_SHOT_ACTS: CUSTOM_SHOT_ACTS,
    DANFANG_USES: DANFANG_USES,
    DONUT_COLORS: DONUT_COLORS,
    DRAIN_LINES: DRAIN_LINES,
    FEMALE_DRAIN_LINES: FEMALE_DRAIN_LINES,
    ENC_STAM_NPC: ENC_STAM_NPC,
    ENC_STAM_PC: ENC_STAM_PC,
    FAKE_HOURS_MIN: FAKE_HOURS_MIN,
    FAKE_LINES: FAKE_LINES,
    GOLD_CAUL_D: GOLD_CAUL_D,
    GOLD_CAUL_D_R: GOLD_CAUL_D_R,
    GUIDE_TOPICS: GUIDE_TOPICS,
    INTERNAL_SHOT_SKILL: INTERNAL_SHOT_SKILL,
    LEARN_CATS: LEARN_CATS,
    LIQUID_CODEX: LIQUID_CODEX,
    LIQUID_FLAVOR: LIQUID_FLAVOR,
    LOADOUT_CATS: LOADOUT_CATS,
    LOADOUT_EFFECTS: LOADOUT_EFFECTS,
    LOADOUT_SLOTS: LOADOUT_SLOTS,
    NECTAR_CODEX_CATS: NECTAR_CODEX_CATS,
    NECTAR_DRY_HOURS: NECTAR_DRY_HOURS,
    NECTAR_RECOVER_HOURS: NECTAR_RECOVER_HOURS,
    NECTAR_RECOVER_MAX: NECTAR_RECOVER_MAX,
    NECTAR_RECOVER_MIN: NECTAR_RECOVER_MIN,
    NECTAR_RENAME_V1: NECTAR_RENAME_V1,
    NECTAR_TAG_TEXT: NECTAR_TAG_TEXT,
    NEED: NEED,
    NEED_LABEL: NEED_LABEL,
    NEW_PART_SKILLS: NEW_PART_SKILLS,
    NOURISH_BAG: NOURISH_BAG,
    NOURISH_BAG_TOP: NOURISH_BAG_TOP,
    NOURISH_COSTS: NOURISH_COSTS,
    NOURISH_FLAVOR: NOURISH_FLAVOR,
    NOURISH_GROUPS: NOURISH_GROUPS,
    NOURISH_MAX: NOURISH_MAX,
    NOURISH_SKILLS: NOURISH_SKILLS,
    NOURISH_SPECIALTY: NOURISH_SPECIALTY,
    NOURISH_TIERS: NOURISH_TIERS,
    NOURISH_TUBE_L: NOURISH_TUBE_L,
    NOURISH_TUBE_L_CAUL: NOURISH_TUBE_L_CAUL,
    NOURISH_TUBE_R: NOURISH_TUBE_R,
    NOURISH_TUBE_R_CAUL: NOURISH_TUBE_R_CAUL,
    ORGAN_STAGE: ORGAN_STAGE,
    OV_PART: OV_PART,
    PART_L45_TEXT: PART_L45_TEXT,
    PART_SKILLS: PART_SKILLS,
    PC_NECTAR_REGION: PC_NECTAR_REGION,
    PERCEPTION_SKILLS: PERCEPTION_SKILLS,
    PILL_CAP: PILL_CAP,
    PILL_KINDS: PILL_KINDS,
    PILL_OWN_ML: PILL_OWN_ML,
    PILL_SOURCE_ML: PILL_SOURCE_ML,
    RECOVER_TICK_HOURS: RECOVER_TICK_HOURS,
    RECOVER_TICK_MAX: RECOVER_TICK_MAX,
    REFINE_EACH: REFINE_EACH,
    REFINE_HOURS_PER_TAG: REFINE_HOURS_PER_TAG,
    REFINE_MODES: REFINE_MODES,
    REFINE_MODE_IDS: REFINE_MODE_IDS,
    REFINE_TAKE_LINES: REFINE_TAKE_LINES,
    SHOT_PART_SKILL: SHOT_PART_SKILL,
    SKILL_COLORS: SKILL_COLORS,
    SKILL_FLAVOR: SKILL_FLAVOR,
    SKILL_LABELS: SKILL_LABELS,
    SPECIAL_CODEX_CATS: SPECIAL_CODEX_CATS,
    TAG_CATS: TAG_CATS,
    TAG_EFFECTS: TAG_EFFECTS,
    TAG_FX: TAG_FX,
    TECH_BRANCHES: TECH_BRANCHES,
    TECH_COSTS: TECH_COSTS,
    TURNON_CN: TURNON_CN,
    absorbDrainBonus: absorbDrainBonus,
    absorbLocation: absorbLocation,
    absorbLockLabel: absorbLockLabel,
    absorbNectarBody: absorbNectarBody,
    absorbLocations: absorbLocations,
    ensureStomachBag: ensureStomachBag,
    stomachMl: stomachMl,
    stomachAddParts: stomachAddParts,
    captureSwallowed: captureSwallowed,
    absorbStomach: absorbStomach,
    processStomach: processStomach,
    hasCumAt: hasCumAt,
    absorbLocLabel: absorbLocLabel,
    absorbParts: absorbParts,
    absorbUnlockCost: absorbUnlockCost,
    activeTagLocations: activeTagLocations,
    addDeposit: addDeposit,
    addDreamButton: addDreamButton,
    addLiquidGradient: addLiquidGradient,
    addNectarGradient: addNectarGradient,
    addNeed: addNeed,
    addPanelBar: addPanelBar,
    addPill: addPill,
    addToPool: addToPool,
    advanceNectarTime: advanceNectarTime,
    aftertasteActive: aftertasteActive,
    alchemyStatus: alchemyStatus,
    allEntryKeys: allEntryKeys,
    anchorDelta: anchorDelta,
    applyCauldronCost: applyCauldronCost,
    applyEffects: applyEffects,
    applyFirstMeal: applyFirstMeal,
    applyKeyedAnchor: applyKeyedAnchor,
    applyLoadoutInstant: applyLoadoutInstant,
    applyMaleTag: applyMaleTag,
    applyNourishBagUnlock: applyNourishBagUnlock,
    applyPartBuff: applyPartBuff,
    applyPerceptionDream: applyPerceptionDream,
    applyPillTagToNpc: applyPillTagToNpc,
    applyScrollAnchor: applyScrollAnchor,
    applySoak: applySoak,
    applyTagStat: applyTagStat,
    applyTasteTag: applyTasteTag,
    applyUpgradeDream: applyUpgradeDream,
    applyWetDream: applyWetDream,
    auditCoverage: auditCoverage,
    bagBlocksSide: bagBlocksSide,
    bagCapOf: bagCapOf,
    bagEntry: bagEntry,
    bagFree: bagFree,
    bagLiveHtml: bagLiveHtml,
    bagSummarySide: bagSummarySide,
    bagToCauldron: bagToCauldron,
    bagTotal: bagTotal,
    bindClick: bindClick,
    blueprintList: blueprintList,
    bodyClass: bodyClass,
    bodyLiquidOverlay: bodyLiquidOverlay,
    bodyLiquidOverlayFit: bodyLiquidOverlayFit,
    bodyRingColor: bodyRingColor,
    bodyTagNames: bodyTagNames,
    bothBagsFull: bothBagsFull,
    buildArena: buildArena,
    buildCodexSection: buildCodexSection,
    buildDanfangSection: buildDanfangSection,
    buildDebugGrid: buildDebugGrid,
    buildFemaleCardBody: buildFemaleCardBody,
    buildLiquidCodexSection: buildLiquidCodexSection,
    buildNectarCodexSection: buildNectarCodexSection,
    buildNpcCardBody: buildNpcCardBody,
    buildOrganV2: buildOrganV2,
    buildPanelContent: buildPanelContent,
    canAbsorb: canAbsorb,
    canGivePill: canGivePill,
    capStageRequirement: capStageRequirement,
    capWhisper: capWhisper,
    capturePanelScroll: capturePanelScroll,
    cauldronBlockPair: cauldronBlockPair,
    cauldronBlocks: cauldronBlocks,
    cauldronBusy: cauldronBusy,
    cauldronDonorMl: cauldronDonorMl,
    cauldronDonorTotals: cauldronDonorTotals,
    cauldronFemaleMl: cauldronFemaleMl,
    cauldronGroups: cauldronGroups,
    cauldronJobLeft: cauldronJobLeft,
    cauldronLockTimer: cauldronLockTimer,
    cauldronPairMl: cauldronPairMl,
    cauldronProgress: cauldronProgress,
    cauldronPurity: cauldronPurity,
    cauldronReady: cauldronReady,
    cauldronRefineDonor: cauldronRefineDonor,
    cauldronRefineMissing: cauldronRefineMissing,
    cauldronRefineReady: cauldronRefineReady,
    cauldronRefineStatus: cauldronRefineStatus,
    cauldronSemenMl: cauldronSemenMl,
    cauldronTagsFor: cauldronTagsFor,
    cauldronTick: cauldronTick,
    cauldronTotalMl: cauldronTotalMl,
    cauldronUnlearned: cauldronUnlearned,
    certifyNpc: certifyNpc,
    certifyNpcFemale: certifyNpcFemale,
    clearCauldron: clearCauldron,
    clearCauldronLockTimer: clearCauldronLockTimer,
    clearDeposits: clearDeposits,
    clearFxTimer: clearFxTimer,
    closeSkillPopover: closeSkillPopover,
    codexBodyShapes: codexBodyShapes,
    codexClear: codexClear,
    codexEffectText: codexEffectText,
    codexFlavorShapes: codexFlavorShapes,
    codexGroupHeader: codexGroupHeader,
    codexList: codexList,
    codexProgress: codexProgress,
    codexRecord: codexRecord,
    codexSemenShapes: codexSemenShapes,
    codexStore: codexStore,
    codexSubText: codexSubText,
    codexTotalProgress: codexTotalProgress,
    codexUnlock: codexUnlock,
    collectCarriers: collectCarriers,
    collectCauldronResult: collectCauldronResult,
    collectStoredTagCandidates: collectStoredTagCandidates,
    consumeMl: consumeMl,
    craftPill: craftPill,
    cumCount: cumCount,
    cumCounts: cumCounts,
    cumMl: cumMl,
    currentLocations: currentLocations,
    danfangCatalogue: danfangCatalogue,
    defaultRecipeFor: defaultRecipeFor,
    depositMl: depositMl,
    donorSummary: donorSummary,
    drawBagLiquid: drawBagLiquid,
    drawCauldronLiquid: drawCauldronLiquid,
    drawNourishBag: drawNourishBag,
    drawOvaryLiquid: drawOvaryLiquid,
    drawTagFx: drawTagFx,
    drawTasteLiquid: drawTasteLiquid,
    dreamBodyMeal: dreamBodyMeal,
    dreamBodyNourish: dreamBodyNourish,
    dreamBodyPerception: dreamBodyPerception,
    dreamBodyUpgrade: dreamBodyUpgrade,
    dreamBodyWet: dreamBodyWet,
    dreamSlotBusy: dreamSlotBusy,
    dryNectarBody: dryNectarBody,
    eatPill: eatPill,
    effectiveConversionRate: effectiveConversionRate,
    effectsText: effectsText,
    encRatio: encRatio,
    encounterPartner: encounterPartner,
    ensureEncStamina: ensureEncStamina,
    entryGroupKey: entryGroupKey,
    entryHasTag: entryHasTag,
    entryKey: entryKey,
    entryMatchesGroup: entryMatchesGroup,
    entrySpecialNames: entrySpecialNames,
    entryTagKey: entryTagKey,
    entryTagsOf: entryTagsOf,
    equipTag: equipTag,
    fakeHours: fakeHours,
    fillBag: fillBag,
    fillBagsAuto: fillBagsAuto,
    fimbriaGeom: fimbriaGeom,
    findBlueprint: findBlueprint,
    fireLoadout: fireLoadout,
    fireMaleCum: fireMaleCum,
    flavorBackground: flavorBackground,
    flavorColor: flavorColor,
    flavorDef: flavorDef,
    flavorLiquidColors: flavorLiquidColors,
    fmtHours: fmtHours,
    forceAllFlavorBuff: forceAllFlavorBuff,
    fxBBox: fxBBox,
    fxScalePath: fxScalePath,
    fxSeq: fxSeq,
    fxTimer: fxTimer,
    giftPackedPill: giftPackedPill,
    givePill: givePill,
    grantVanillaSwallow: grantVanillaSwallow,
    groupDonors: groupDonors,
    hasBodySense: hasBodySense,
    hasFlavorSense: hasFlavorSense,
    hasRefinedNectar: hasRefinedNectar,
    hasSemenSense: hasSemenSense,
    hasSpecial: hasSpecial,
    injectArena: injectArena,
    injectGiftLink: injectGiftLink,
    injectNpcCard: injectNpcCard,
    injectTestSample: injectTestSample,
    inspectSemenTarget: inspectSemenTarget,
    installActPatch: installActPatch,
    installEncounterPatch: installEncounterPatch,
    installSuccPatches: installSuccPatches,
    installSuccUi: installSuccUi,
    is3CCandidate: is3CCandidate,
    is3NCandidate: is3NCandidate,
    isAbsorbableLoc: isAbsorbableLoc,
    isAuxEntry: isAuxEntry,
    isBodyLoc: isBodyLoc,
    isCertified: isCertified,
    isCompositeFlavor: isCompositeFlavor,
    isNectarTag: isNectarTag,
    isPartSkill: isPartSkill,
    isTagLearned: isTagLearned,
    landedLocation: landedLocation,
    learnTag: learnTag,
    liquidList: liquidList,
    liquidSwatch: liquidSwatch,
    loadoutActive: loadoutActive,
    loadoutCollectRate: loadoutCollectRate,
    loadoutList: loadoutList,
    loadoutNames: loadoutNames,
    loadoutScentBonus: loadoutScentBonus,
    loadoutUsed: loadoutUsed,
    locLabel: locLabel,
    makeCauldronLock: makeCauldronLock,
    makeTransferControl: makeTransferControl,
    maleNpcNames: maleNpcNames,
    markSpecialTaste: markSpecialTaste,
    markSuccubusLoadout: markSuccubusLoadout,
    migrateNectarFlavorNames: migrateNectarFlavorNames,
    mixedBodyOverlay: mixedBodyOverlay,
    mixedBodyTags: mixedBodyTags,
    mixedClipRect: mixedClipRect,
    mixedPalette: mixedPalette,
    mixedRnd: mixedRnd,
    mixedSemenOverlay: mixedSemenOverlay,
    mixedSemenTags: mixedSemenTags,
    movePoolToStorage: movePoolToStorage,
    nectarAllTags: nectarAllTags,
    nectarBodyAdd: nectarBodyAdd,
    nectarDef: nectarDef,
    nectarFxPaint: nectarFxPaint,
    nectarRingColor: nectarRingColor,
    nectarTagText: nectarTagText,
    nextEssenceCap: nextEssenceCap,
    nextNpcShot: nextNpcShot,
    normalizeSuccState: normalizeSuccState,
    noteCodex: noteCodex,
    noteCodexFromEntry: noteCodexFromEntry,
    noteCodexFromProfile: noteCodexFromProfile,
    noteNpcMl: noteNpcMl,
    noteNpcShot: noteNpcShot,
    noteNpcTasted: noteNpcTasted,
    nourishAbsorbDiscount: nourishAbsorbDiscount,
    nourishBagCapOf: nourishBagCapOf,
    nourishBagSlotsOf: nourishBagSlotsOf,
    nourishBagTotal: nourishBagTotal,
    nourishCost: nourishCost,
    nourishCookingTimeMul: nourishCookingTimeMul,
    nourishDancingArousal: nourishDancingArousal,
    nourishCharismaArousal: nourishCharismaArousal,
    nourishDreamMinutes: nourishDreamMinutes,
    nourishLevel: nourishLevel,
    nourishActiveEffects: nourishActiveEffects,
    nourishNextEffect: nourishNextEffect,
    activeNourishLock: activeNourishLock,
    nourishSuppressed: nourishSuppressed,
    requestActiveSkillUnlock: requestActiveSkillUnlock,
    toggleNourishLock: toggleNourishLock,
    nourishNpcShotMul: nourishNpcShotMul,
    nourishPartDurationMul: nourishPartDurationMul,
    nourishPillBonus: nourishPillBonus,
    nourishWillpowerPainScale: nourishWillpowerPainScale,
    studyArousalForSkill: studyArousalForSkill,
    noteHomeworkDone: noteHomeworkDone,
    alchemyHours: alchemyHours,
    nourishOvaryCrit: nourishOvaryCrit,
    nourishOvaryRateBonus: nourishOvaryRateBonus,
    nourishOverflowRate: nourishOverflowRate,
    nourishPart: nourishPart,
    painScale: painScaleForParts,
    applyPartBuff: applyPartBuff,
    nourishPcPart: nourishPcPart,
    nourishShotBonus: nourishShotBonus,
    nourishShotPart: nourishShotPart,
    nourishShotSkill: nourishShotSkill,
    nourishSkill: nourishSkill,
    nourishStamCostReduction: nourishStamCostReduction,
    nourishStaminaMaxBonus: nourishStaminaMaxBonus,
    nourishStars: nourishStars,
    nourishTasteCapBonus: nourishTasteCapBonus,
    npcCardObserver: npcCardObserver,
    npcCardProfile: npcCardProfile,
    npcHasTag: npcHasTag,
    npcSemenHTML: npcSemenHTML,
    npcStamCost: npcStamCost,
    npcStaminaMax: npcStaminaMax,
    npcStat: npcStat,
    npcStatCall: npcStatCall,
    onDoCum: onDoCum,
    onNpcDrained: onNpcDrained,
    onPcCollapse: onPcCollapse,
    onPcOrgasm: onPcOrgasm,
    onSleep: onSleep,
    openCauldron: openCauldron,
    openDebugPanel: openDebugPanel,
    openPanel: openPanel,
    openSide: openSide,
    openSkillPopover: openSkillPopover,
    organSeq: organSeq,
    ovaryCapOf: ovaryCapOf,
    ovaryFree: ovaryFree,
    ovaryLevelOf: ovaryLevelOf,
    ovaryTotal: ovaryTotal,
    overflowEssence: overflowEssence,
    panelScrollers: panelScrollers,
    panelTabList: panelTabList,
    partBuffActive: partBuffActive,
    particleLayer: particleLayer,
    pathEndTo: pathEndTo,
    pcNectarLevelOf: pcNectarLevelOf,
    pcNectarRecover: pcNectarRecover,
    pcNectarRecoverStep: pcNectarRecoverStep,
    pcNectarRateBonus: pcNectarRateBonus,
    pcOrgasmCount: pcOrgasmCount,
    pcSkillLevel: pcSkillLevel,
    pcStamCost: pcStamCost,
    pcStaminaMax: pcStaminaMax,
    pickBagLine: pickBagLine,
    pickImpression: pickImpression,
    pickLine: pickLine,
    pickSeeded: pickSeeded,
    pickWhisper: pickWhisper,
    pillGiveTargets: pillGiveTargets,
    pillGroups: pillGroups,
    pillList: pillList,
    pillPoolOf: pillPoolOf,
    pillSourceFor: pillSourceFor,
    pillUse: pillUse,
    pinScrollTop: pinScrollTop,
    primaryPartnerName: primaryPartnerName,
    processOvaries: processOvaries,
    processTagBuffs: processTagBuffs,
    prunePool: prunePool,
    pushCreampieText: pushCreampieText,
    pushEncText: pushEncText,
    ratioQuote: ratioQuote,
    recipeOf: recipeOf,
    recipeText: recipeText,
    recipeTotal: recipeTotal,
    recoverNpc: recoverNpc,
    refineHoursFor: refineHoursFor,
    refineStatusOf: refineStatusOf,
    refreshNpcCardHeader: refreshNpcCardHeader,
    refreshPanel: refreshPanel,
    removeOneCum: removeOneCum,
    renderActivePage: renderActivePage,
    renderAlchemyPage: renderAlchemyPage,
    renderBagsPage: renderBagsPage,
    renderCodexBody: renderCodexBody,
    renderCodexPage: renderCodexPage,
    renderCodexPanelPage: renderCodexPanelPage,
    renderGuideIndex: renderGuideIndex,
    renderGuidePage: renderGuidePage,
    renderGuideTopic: renderGuideTopic,
    renderLoadoutPage: renderLoadoutPage,
    renderNewSkillsPage: renderNewSkillsPage,
    renderNourishPage: renderNourishPage,
    renderSkillsPage: renderSkillsPage,
    renderAbsorbPage: renderAbsorbPage,
    renderStoragePage: renderStoragePage,
    renderWombSide: renderWombSide,
    requestBagUpgrade: requestBagUpgrade,
    requestCapUpgrade: requestCapUpgrade,
    requestCauldronUnlock: requestCauldronUnlock,
    requestPerception: requestPerception,
    resetState: resetState,
    resolveTarget: resolveTarget,
    restorePanelScroll: restorePanelScroll,
    revokeCertification: revokeCertification,
    roundPoly: roundPoly,
    routeSummary: routeSummary,
    runOneSpecialTest: runOneSpecialTest,
    runSpecialTests: runSpecialTests,
    sameShotEntity: sameShotEntity,
    sampleSemen: sampleSemen,
    scrollRoots: scrollRoots,
    scrollerOf: scrollerOf,
    semenClass: semenClass,
    semenRingColor: semenRingColor,
    settleAftercare: settleAftercare,
    settlePendingUpgrade: settlePendingUpgrade,
    shadeHex: shadeHex,
    showDream: showDream,
    showSemenTab: showSemenTab,
    sideTag: sideTag,
    sidebarHost: sidebarHost,
    skillCell: skillCell,
    skillDefs: skillDefs,
    skillDetail: skillDetail,
    skillExpandCell: skillExpandCell,
    skillFindDef: skillFindDef,
    skillLabel: skillLabel,
    skillNodeEl: skillNodeEl,
    skillTree: skillTree,
    snapshotTags: snapshotTags,
    specialDesc: specialDesc,
    specialLiquidUnlocked: specialLiquidUnlocked,
    spendNpcStamina: spendNpcStamina,
    spendPcStamina: spendPcStamina,
    storageSidesByFree: storageSidesByFree,
    storeDirect: storeDirect,
    storePalateDirect: storePalateDirect,
    subNeed: subNeed,
    svgEl: svgEl,
    syncBags: syncBags,
    syncNourishBag: syncNourishBag,
    syncNpcCardTab: syncNpcCardTab,
    syncStorage: syncStorage,
    syncTaste: syncTaste,
    tagBorderStyle: tagBorderStyle,
    tagCatLabel: tagCatLabel,
    tagDef: tagDef,
    tagDefByUse: tagDefByUse,
    tagDescOf: tagDescOf,
    tagEffectOf: tagEffectOf,
    tagEffectText: tagEffectText,
    tagFxSquare: tagFxSquare,
    tagGainText: tagGainText,
    tagPcComment: tagPcComment,
    tagsOfNpc: tagsOfNpc,
    takeFromDonor: takeFromDonor,
    takeFromGroup: takeFromGroup,
    takeFromPool: takeFromPool,
    tasteCap: tasteCap,
    tasteCapOf: tasteCapOf,
    tasteSemen: tasteSemen,
    techGate: techGate,
    techLevel: techLevel,
    techReady: techReady,
    testAfterglow: testAfterglow,
    testDirect: testDirect,
    testGift: testGift,
    testMale: testMale,
    testOverflow: testOverflow,
    testRestore: testRestore,
    testRun: testRun,
    testSnapshot: testSnapshot,
    totalBagMl: totalBagMl,
    transferBagToBag: transferBagToBag,
    transferBagToNourish: transferBagToNourish,
    transferBagToOvary: transferBagToOvary,
    transferNourishOut: transferNourishOut,
    transferTasteOut: transferTasteOut,
    transferTasteSide: transferTasteSide,
    transferToNourish: transferToNourish,
    transferToTaste: transferToTaste,
    triggerBodyTagPhase: triggerBodyTagPhase,
    tryAlchemy: tryAlchemy,
    tryRefine: tryRefine,
    turnonLabel: turnonLabel,
    unlockAbsorbLevel: unlockAbsorbLevel,
    unlockBlueprint: unlockBlueprint,
    unlockCapacitySense: unlockCapacitySense,
    unlockHint: unlockHint,
    unlockSenses: unlockSenses,
    unlockTechnique: unlockTechnique,
    updateSidebar: updateSidebar,
    upgradeBagStage: upgradeBagStage,
    upgradeEssenceCap: upgradeEssenceCap,
    upgradeNourishBagCap: upgradeNourishBagCap,
    upgradeTasteBagCap: upgradeTasteBagCap,
    useLabel: useLabel,
    usedShotParts: usedShotParts,
    watchNpcDialogs: watchNpcDialogs,
    wipeCauldronContents: wipeCauldronContents,
    wombToCauldron: wombToCauldron
  };
  S.succ.version = '0.87.2';
  S.version = '0.87.2';
  S.succ.loaded = true;
  S.loaded.succ = true;
  core.mount('succ');
})();
