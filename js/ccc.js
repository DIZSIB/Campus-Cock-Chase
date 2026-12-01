/* CCC v0.1.0 — framework build
 * For Course of Temptation 0.8.5e / ModLoader 2.x
 * Core loop: vaginal creampie -> sleep dream -> storage -> convert -> panel
 */
(function () {
  'use strict';

  if (window.CCC && window.CCC.__loaded) return;
  var S = window.CCC = window.CCC || {};
  S.__loaded = true;
  S.version = '0.76.0';
  try { console.log('[CCC] script evaluated'); } catch (e) { }

  function V() {
    return State.variables;
  }

  /* ===== v0.9.0 新核心：双袋 / 同步升级 / 新 schema ===== */
  var SCHEMA = 7;
  var BAG_CAPS = [10, 30, 80];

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
      pcNectar: { cap: 12, cur: 4, lastRecoverHour: 0 },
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
      log: [], armed: false, wetDreams: 0, firstMeal: false,
      pendingUpgrade: null, pendingPerception: null, perceptionDreamSkill: null,
      upgradeStory: null, upgradeDream: null, upgradeKind: null
    };
  }

  function bagCapOf(s) {
    s = s || ensureState();
    return BAG_CAPS[Math.max(1, Math.min(3, Number(s.bagStage) || 1)) - 1];
  }
  function bagTotal(s, side) {
    s = s || ensureState();
    var bag = s.bags && s.bags[side];
    if (!bag || !Array.isArray(bag.donors)) return 0;
    return bag.donors.reduce(function (sum, e) { return sum + (Number(e.ml) || 0); }, 0);
  }
  function totalBagMl(s) {
    s = s || ensureState();
    return bagTotal(s, 'L') + bagTotal(s, 'R');
  }
  function bagFree(s, side) {
    return Math.max(0, bagCapOf(s) - bagTotal(s, side));
  }
  function ovaryCapOf(s) {
    s = s || ensureState();
    return Math.max(1, Number(s.ovaryCap) || 10);
  }
  function ovaryTotal(s, side) {
    s = s || ensureState();
    var ov = s.ovaries && s.ovaries[side];
    if (!ov || !Array.isArray(ov.donors)) return 0;
    return ov.donors.reduce(function (sum, e) { return sum + (Number(e.ml) || 0); }, 0);
  }
  function ovaryFree(s, side) {
    return Math.max(0, ovaryCapOf(s) - ovaryTotal(s, side));
  }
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
      gain = Math.round(gain * 10) / 10;
      if (gain > 0) {
        s.essence += gain;
          s.essenceSeen = true;
        log('卵巢转化：' + converted.toFixed(1) + ' ml → 精华 +' + gain.toFixed(1) +
          (crit ? '（暴击 ×2）' : '') + '。');
      }
      s.lastOvaryGain = gain;
    }
    return converted;
  }
  function bagEntry(side, ml, donor, meta) {
    var e = { side: side, donor: donor || '未知', route: meta && meta.route ? meta.route : null, ml: ml, at: (meta && meta.at != null) ? meta.at : gameHours() };
    if (meta) {
      if (meta.flavor) e.flavor = meta.flavor;
      if (meta.special) e.special = meta.special;
      if (Array.isArray(meta.specials)) e.specials = meta.specials;
    }
    return e;
  }
  function fillBag(side, ml, donor, meta) {
    var s = ensureState();
    var take = Math.min(bagFree(s, side), Math.max(0, ml));
    if (take <= 0) return 0;
    s.bags[side].donors.push(bagEntry(side, take, donor, meta));
    return take;
  }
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
  function resetState() {
    var v = V();
    v.ccc = freshState();
    syncBags();
    return v.ccc;
  }

  function bothBagsFull(s) {
    s = s || ensureState();
    var cap = bagCapOf(s);
    return bagTotal(s, 'L') >= cap - 0.0001 && bagTotal(s, 'R') >= cap - 0.0001;
  }

  function upgradeBagStage(force) {
    var s = ensureState();
    if (s.bagStage >= 3) return false;
    if (!force && !bothBagsFull(s)) return false;
    s.bagStage += 1;
    syncBags(s);
    log('储精袋升级：左右同时到 ' + bagCapOf(s) + ' ml。');
    return true;
  }

  function nextEssenceCap(cap) {
    var ladder = [10, 20, 40, 60, 80, 100];
    for (var i = 0; i < ladder.length; i++) {
      if (ladder[i] > cap) return ladder[i];
    }
    return null;
  }

  function capStageRequirement(cap) {
    if (cap <= 10) return 1;
    if (cap <= 40) return 2;
    if (cap <= 80) return 3;
    return 3;
  }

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

  /* 0.75.37：梦境单槽——升级 / 感知 / 觉醒 / 滋补袋 / 待弹梦，最多一个。 */
  function dreamSlotBusy(s) {
    s = s || ensureState();
    return !!(s.pendingUpgrade || s.pendingPerception ||
      (s.awakeningPending && !s.awakened) ||
      (s.nourishArmed && !s.nourishBag.unlocked) ||
      s.dreamPending);
  }

  function requestBagUpgrade(skill) {    var s = ensureState();
    if (dreamSlotBusy(s)) return false;
    if (s.bagStage >= 3) return false;
    if (s.bagStage === 2 && nourishLevel('Physical') < 3) return false;
    if (!bothBagsFull(s)) return false;
    s.pendingUpgrade = { type: 'bag', phase: 'consume', stage: s.bagStage, skill: skill || (s.bagStage === 1 ? 'bagExpand' : 'abyssCapacity') };
    log('已预约袋腔升级：第一次长睡饮尽双袋，之后需重新装满，再长睡进入升级梦。');
    return true;
  }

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

  /* ===== 0.53.0：肉鼎（宫腔内新器官）=====
   * 前置：储精袋两档 + 滋补袋两档全升满（子宫里所有会改变外观的技能）。
   * 解锁：花精华预约 → 双袋装满 + 长睡 → 升级梦长成。 */
  var CAULDRON_COST = 60;
  /* 0.76.0：炼化 / 炼丹每次消耗 10 精华 */
  var CRAFT_ESSENCE_COST = 10;
  /* 0.76.0：丹药上限固定 100 颗 */
  var PILL_CAP = 100;

  function cauldronReady(s) {
    s = s || ensureState();
    return s.bagStage >= 3 && !!s.nourishBag.unlocked && (s.bagUpgrades.nourish || 0) >= 2;
  }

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

  /* ===== 0.54.0：主角爱液 / 体表爱液 / 肉鼎炼化 / 赋相（纯逻辑） =====
   * 0.56.0 改动（用户 21:45 定）：
   *  - 满鼎 15 → **20 ml**。
   *  - 炼化拆两条线，都是「一半对一半」：
   *      ① 她的爱液 : 主角爱液 = 1:1  → 学她的 风味 / 体质 / 爱液效果
   *      ② 男方精液 : 主角爱液 = 1:1  → 学他的 精液效果
   *  - 时长 = **4 小时 × 还没学会的 tag 数**；一个都没得学 → 不能炼。
   *  - 学会 = 复制（对方身上的不消失），同时解锁「炼丹蓝图」。
   *  - 宫腔 4 区间只是显示；这里只管 cap / cur / 恢复；体表爱液 1 小时后变干。 */
  var CAULDRON_CAP = 20;
  /* 0.64.0：炼制任务化 —— 随时可点、可能失败、成果要手动收取 */
  var ALCHEMY_HOURS_TAG = 8;
  var FAKE_HOURS_MIN = 1, FAKE_HOURS_MAX = 8;
  var COLLECT_AROUSAL = 8, COLLECT_ENERGY = 5;
  var REFINE_EACH = 5;
  var REFINE_HOURS_PER_TAG = 4;
  var NECTAR_RECOVER_HOURS = 2;
  var NECTAR_RECOVER_MIN = 1;
  var NECTAR_RECOVER_MAX = 3;
  var NECTAR_DRY_HOURS = 1;
  var TAG_CATS = ['flavor', 'body', 'fx'];
  var LEARN_CATS = ['flavor', 'body', 'fx', 'semen'];   /* 0.56.0：多了精液效果 */

  function tagCatLabel(cat) {
    return cat === 'flavor' ? '风味' : cat === 'body' ? '体质' :
      cat === 'semen' ? '精液效果' : '爱液效果';
  }

  function cauldronFemaleMl(s) {
    return (s.cauldron.female || []).reduce(function (a, e) { return a + (Number(e.ml) || 0); }, 0);
  }

  /* 0.75.10：精液总量以 semenPool 为唯一真值。
   * s.cauldron.semen 是历史字段（缓存），不再参与容量判断，避免手工同步漂移。 */
  function cauldronSemenMl(s) {
    s = s || ensureState();
    return round1(((s.cauldron && s.cauldron.semenPool) || []).reduce(function (a, e) {
      return a + (Number(e.ml) || 0);
    }, 0));
  }

  function cauldronTotalMl(s) {
    return (Number(s.cauldron.own) || 0) + cauldronSemenMl(s) + cauldronFemaleMl(s);
  }

  function round1(n) { return Math.round((Number(n) || 0) * 10) / 10; }

  /* 主角爱液恢复：每 2 小时 +1~3 ml。改这里就能接入以后的精液 / 体质效果。 */
  function pcNectarRecoverStep() {
    return NECTAR_RECOVER_MIN +
      Math.floor(State.random() * (NECTAR_RECOVER_MAX - NECTAR_RECOVER_MIN + 1));
  }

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

  function dryNectarBody(s, now) {
    s = s || ensureState();
    if (now == null) now = gameHours();
    var before = s.nectarBody.length;
    s.nectarBody = s.nectarBody.filter(function (e) {
      return now - (Number(e.at) || now) < NECTAR_DRY_HOURS;
    });
    return before - s.nectarBody.length;
  }

  /* 她的高潮 → 体表爱液（原版没有这个状态，mod 自建） */
  function nectarBodyAdd(name) {
    var s = ensureState();
    var p = npcFemaleProfile(name);
    if (!p) return 0;
    var ml = nextNpcShot(p);
    if (!(ml > 0)) return 0;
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

  /* 0.61.0：清空肉鼎（三路全丢，不返还） */
  function clearCauldron() {
    var s = ensureState();
    var lost = round1(cauldronTotalMl(s));
    s.cauldron.own = 0;
    s.cauldron.semen = 0;
    s.cauldron.female = [];
    s.cauldron.semenPool = [];
    return lost;
  }

  /* 储精袋 → 肉鼎。0.56.0：不再只记总量，还要记「谁的精液、带哪些精液效果」，
   * 否则「炼化男方精液」没法算「有几个 tag 没解锁」。总量 s.cauldron.semen 仍然维护。
   * 0.66.0：donor 可选；给了就只搬这个人的（袋内详情小窗的「转入肉鼎」）。 */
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

  /* ===== 0.56.0：炼化两条线 =====
   * 两条线都是 1:1（一半目标液、一半主角爱液），一次最多配半个鼎。
   * 时长只看「还没学会的 tag 数」——学过的 tag 不重复计时。 */
  var REFINE_MODES = {
    nectar: { id: 'nectar', label: '炼化 · 她的爱液', need: '她的爱液', cats: TAG_CATS },
    semen: { id: 'semen', label: '炼化 · 男方精液', need: '男方精液', cats: ['flavor', 'body', 'semen'] }
  };
  REFINE_MODES.alchemy = { id: 'alchemy', label: '炼丹', need: '', cats: [] };
  var REFINE_MODE_IDS = ['nectar', 'semen'];

  function isTagLearned(s, cat, name) {
    var l = (s && s.learned && s.learned[cat]) || [];
    return l.some(function (x) { return x && x.name === name; });
  }

  /* 0.75.2：炼化只认一个人的液体（她的爱液 / 他的精液各自一条线）。
   * 这里按 donor 汇总肉鼎里的 ml，选一个人，不允许把不同人的混在一起。 */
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

  function cauldronDonorMl(s, mode, donor) {
    var total = 0;
    var list = mode === 'semen' ? (s.cauldron.semenPool || []) : (s.cauldron.female || []);
    list.forEach(function (e) {
      if (isAuxEntry(e)) return;
      if ((e.donor || '未知') === donor) total = round1(total + (Number(e.ml) || 0));
    });
    return total;
  }

  /* 0.75.8：按 tag 分组，不按时间 / 条数分。
   * 同一个人、同一组 tag 的多条记录会加在一起；tag 不同就是两组。
   * aux 辅助液体完全跳过硬性检测（当成第四种液体）。 */
  function isAuxEntry(e) {
    return !!(e && e.aux);
  }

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

  function cauldronRefineDonor(s, mode) {
    var p = cauldronPurity(s, mode, REFINE_EACH, REFINE_EACH);
    return p.ok ? p.group.donor : null;
  }

  /* 肉鼎里现有的 tag（按来源去重），mode 决定看哪些类别。
   * donor 传了就只取这个人的记录；不传 = 全部（调试 / 展示用）。
   * aux 辅助液体不提供 tag。 */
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

  function cauldronUnlearned(s, mode) {
    return cauldronTagsFor(s, mode).filter(function (t) {
      return !isTagLearned(s, t.cat, t.name);
    });
  }

  /* 严格配方：5 + 5；多了 / 少了 / 多组 / 另一条线有普通液体都不行 */
  function cauldronPairMl(s, mode) {
    var p = cauldronPurity(s, mode, REFINE_EACH, REFINE_EACH);
    return p.ok ? REFINE_EACH : 0;
  }

  function refineHoursFor(tagCount) {
    return Math.max(0, Math.round((Number(tagCount) || 0) * REFINE_HOURS_PER_TAG));
  }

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

  /* mode 省略 = 哪条能炼算哪条（调试 / 旧调用用） */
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

  function cauldronRefineReady(s, mode) {
    return cauldronRefineStatus(s, mode).ready === true;
  }

  function cauldronRefineMissing(s, mode) {
    return cauldronRefineStatus(s, mode).missing || [];
  }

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

  /* ===== 0.64.0 炼制任务 ===== */

  var FAKE_LINES = [
    '你等着鼎里翻出点什么——结果只翻出一阵凉意。小腹里那点动静越积越满，腿都有些发软。',
    '鼎里的东西早就没了，你还守着它守了几个小时。回过神来，身体已经被自己撩得发烫。',
    '什么都没有。什么都没有，可你已经被这口鼎磨得快要忍不住了。',
    '你把手按在鼎上，等来的只有空。底下那股热却不讲道理地涨上来。'
  ];
  var REFINE_TAKE_LINES = [
    '你把成果取出来，指尖发麻，小腹被那一下挤得发酸。',
    '东西到手了，可身体不太听话——膝盖软了一下才站稳。',
    '收取的时候那口鼎紧了一下，像被谁从里面捏了一把。'
  ];
  var ALCHEMY_TAKE_LINES = [
    '丹药滚出来，滚烫。你捡起来的时候，手心出了一层薄汗。',
    '一颗、两颗……每次伸手进去，都要被里面的东西挤一下。',
    '收好了。代价是腿有点抖，别的没什么。'
  ];

  function pickLine(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fakeHours() { return FAKE_HOURS_MIN + Math.floor(Math.random() * (FAKE_HOURS_MAX - FAKE_HOURS_MIN + 1)); }

  function wipeCauldronContents(s) {
    s.cauldron.own = 0;
    s.cauldron.semen = 0;
    s.cauldron.female = [];
    s.cauldron.semenPool = [];
  }

  function cauldronBusy(s) {
    return !!(s.cauldron.job || s.cauldron.result || s.cauldron.refine);
  }

  /* 0.68.0：开炉只记成本，不动内容物；点「收取成果」时才按这份成本扣。 */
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

  function prunePool(list) {
    for (var i = list.length - 1; i >= 0; i--) {
      if ((Number(list[i].ml) || 0) <= 0.001) list.splice(i, 1);
    }
  }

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
      log('你把鼎封上，开始等。也不知道在等什么。');
    }
    return true;
  }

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
    if (bps.length) {
      var bp = bps[0];
      var src = pillSourceFor(s, bp);
      var use = bp.use || pillUse(bp.cat);
      s.cauldron.job = {
        kind: 'alchemy', fake: false, startedHour: now, endHour: now + ALCHEMY_HOURS_TAG,
        bp: { cat: bp.cat, name: bp.name, use: use, donor: src ? src.donor : '未知' },
        cost: {
          kind: 'alchemy', own: PILL_OWN_ML, source: PILL_SOURCE_ML,
          donor: src ? src.donor : null, use: use
        }
      };
      s.cauldron.refine = {
        mode: 'alchemy', startedHour: now, endHour: now + ALCHEMY_HOURS_TAG,
        hours: ALCHEMY_HOURS_TAG, tags: [], pair: 0
      };
      log('炼丹开始：' + tagCatLabel(bp.cat) + '「' + bp.name + '」，需 ' + ALCHEMY_HOURS_TAG + ' 小时。');
    } else {
      var h = fakeHours();
      s.cauldron.job = { kind: 'alchemy', fake: true, startedHour: now, endHour: now + h };
      s.cauldron.refine = { mode: 'alchemy', startedHour: now, endHour: now + h, hours: h, tags: [], pair: 0, fake: true };
      log('你把鼎封上，开始等。也不知道在等什么。');
    }
    return true;
  }

  function cauldronJobLeft(s) {
    var j = s.cauldron && s.cauldron.job;
    if (!j) return 0;
    return Math.max(0, Math.round(j.endHour - gameHours()));
  }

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
      var n = 1 + Math.floor(Math.random() * 4);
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


  /* 学会 = 复制（对方身上的不消失），同时解锁同名「炼丹蓝图」。 */
  function learnTag(s, cat, name, from) {
    if (!name) return false;
    if (!s.learned) s.learned = { flavor: [], body: [], fx: [], semen: [] };
    var list = s.learned[cat];
    if (!list) return false;
    if (list.some(function (x) { return x.name === name; })) return false;
    list.push({ name: name, from: from || '未知' });
    unlockBlueprint(s, cat, name, from);
    return true;
  }

  /* ---- 0.58.0：炼丹 —— 蓝图是永久的，配方 = 三种液体的比例，产物 = 带该 tag 的丹药 ---- */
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

  function blueprintList(s, cat) {
    var list = (s && Array.isArray(s.blueprints)) ? s.blueprints : [];
    if (!cat) return list.slice();
    return list.filter(function (b) { return b.cat === cat; });
  }

  /* 配方只有三种液体（用户 21:55 定）。默认模板按 tag 类别给一个能开炉的起点，之后玩家自己调。 */
  var ALCHEMY_MATS = [
    { id: 'pcNectar', label: '主角爱液' },
    { id: 'nectar', label: '她的爱液' },
    { id: 'semen', label: '男方精液' }
  ];
  var ALCHEMY_MAT_LABEL = { pcNectar: '主角爱液', nectar: '她的爱液', semen: '男方精液' };

  function defaultRecipeFor(cat, use) {
    use = use || pillUse(cat);
    return use === 'male'
      ? { pcNectar: PILL_OWN_ML, nectar: 0, semen: PILL_SOURCE_ML }
      : { pcNectar: PILL_OWN_ML, nectar: PILL_SOURCE_ML, semen: 0 };
  }

  function recipeOf(bp) {
    if (!bp) return null;
    if (!bp.recipe || typeof bp.recipe !== 'object') bp.recipe = defaultRecipeFor(bp.cat);
    ALCHEMY_MATS.forEach(function (m) {
      if (bp.recipe[m.id] == null) bp.recipe[m.id] = 0;
      bp.recipe[m.id] = Math.max(0, Math.min(20, Number(bp.recipe[m.id]) || 0));
    });
    return bp.recipe;
  }

  function recipeTotal(rec) {
    if (!rec) return 0;
    return round1((Number(rec.pcNectar) || 0) + (Number(rec.nectar) || 0) + (Number(rec.semen) || 0));
  }


  /* ===== 0.64.0：tag 丹新配方 =====
   * 10 ml「同一个人的」带该 tag 的液体 + 1 ml 主角爱液，硬性 1（以后再做比例）。
   * 产出 1–4 颗；这个人的这份液体身上**所有** tag 进随机池，每颗独立随机。
   */
  var PILL_SOURCE_ML = 10;
  var PILL_OWN_ML = 1;

  /* 这条记录身上有没有这个 tag */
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

  /* 这条记录身上所有的 tag（和炼化用同一套类别） */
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

  function pillPoolOf(s, use) {
    return use === 'male' ? (s.cauldron.semenPool || []) : (s.cauldron.female || []);
  }

  /* 0.75.8：炼丹同样严格 —— 同一线只能有一组 tag、正好 10 ml；主角正好 1 ml */
  function pillSourceFor(s, bp) {
    var use = bp.use || pillUse(bp.cat);
    var mode = use === 'male' ? 'semen' : 'nectar';
    var p = cauldronPurity(s, mode, PILL_SOURCE_ML, PILL_OWN_ML);
    if (!p.ok) return null;
    if (!entryHasTag(p.group.entries[0], bp.cat, bp.name, use)) return null;
    return { donor: p.group.donor, ml: PILL_SOURCE_ML };
  }

  /* 从某个人身上扣 ml（只动这个人的记录） */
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

  /* 炼制条件：配方 >0、肉鼎里每样都够 */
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

  /* 开炉（0.64.0）：
   *   扣 1 ml 主角爱液 + 10 ml「同一个人的」带该 tag 的液体
   *   → 随机 1–4 颗；每颗独立随机取这个人的**所有** tag 里的一个
   */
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

  function recipeText(rec) {
    return ALCHEMY_MATS.filter(function (m) { return Number(rec[m.id]) > 0; })
      .map(function (m) { return ALCHEMY_MAT_LABEL[m.id] + ' ' + rec[m.id] + ' ml'; })
      .join(' + ');
  }

  /* ===== 丹药 =====
   * 0.59.0：只有「tag 丹」一种，而且**出厂就分好女用 / 男用**：
   *   女用 = 风味 / 体质 / 爱液效果（来自「炼化 · 她的爱液」那条线）
   *   男用 = 精液效果（来自「炼化 · 男方精液」那条线）
   * 女用丹：主角可以吃（→ 赋相解锁），也可以喂女性 NPC；
   * 男用丹：主角吃不了，只能给男性 NPC。
   * s.pills = [{ id, cat, name, use, from, src, at }] */
  function pillUse(cat) {
    return cat === 'semen' ? 'male' : 'female';
  }
  function useLabel(use) {
    return use === 'male' ? '男用' : '女用';
  }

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

  function pillList(s) {
    return (s && Array.isArray(s.pills)) ? s.pills : [];
  }

  /* 同一 tag 的丹药合并计数，给 UI 用（按 女用 / 男用 分开列） */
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

  /* 主角（女）服用：只有女用丹能吃 → 解锁赋相里的装载资格并消耗 1 颗 */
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

  /* 赠予对象：女用丹 → 女性 NPC；男用丹 → 男性 NPC */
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

  function canGivePill(s, pill, npcName) {
    if (!pill) return '没有丹药';
    var use = pill.use || pillUse(pill.cat);
    var pool = use === 'male' ? (s.npcSemen || {}) : (s.npcNectar || {});
    if (!pool[npcName]) {
      return use === 'male' ? '男用丹只能给男性 NPC' : '女用丹只能给女性 NPC';
    }
    return '';
  }

  function tagsOfNpc(p) {
    var out = [];
    if (p && p.flavor && p.flavor.name) out.push('flavor|' + p.flavor.name);
    getSpecials(p).forEach(function (t) { out.push((t.type || 'body') + '|' + t.name); });
    return out;
  }

  /* 0.60.0：按「用哪边」找 tag 定义 —— 女用体质/爱液效果在 NECTAR_* 池里，男用在 SPECIAL_TAGS */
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

  function npcHasTag(p, cat, name, use) {
    if (!p) return false;
    if (cat === 'flavor') return !!(p.flavor && p.flavor.name === name);
    return getSpecials(p).some(function (t) {
      if (t.name !== name) return false;
      if (use === 'female' && cat === 'fx') return t.type === 'nectar';
      return (t.type || 'body') === cat;
    });
  }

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


  /* 时间推进：体表变干 → 主角爱液恢复 → 炼化到点 */
  function advanceNectarTime(s, hours) {
    s = s || ensureState();
    var h = Number(hours) || 0;
    if (h > 0) {
      dryNectarBody(s, gameHours());
      pcNectarRecover(s, h);
    }
    if (s.cauldron.job) cauldronTick(s);
  }

  /* 赋相：装 / 卸 */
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

  function loadoutActive(cat, name) {
    var s = ensureState();
    return cat === 'flavor' ? s.loadout.flavor === name : s.loadout[cat].indexOf(name) >= 0;
  }

  var PERCEPTION_SKILLS = {    senseFlavor: { name: '风味感知', cost: 5, prereq: 'senseCapacity', cap: 10, bag: 1 },
    senseBody: { name: '体质感知', cost: 12, prereq: 'senseFlavor', cap: 20, bag: 2 },
    senseSemen: { name: '精液感知', cost: 24, prereq: 'senseBody', cap: 40, bag: 3 },
    certifier: { name: '认证官', cost: 30, prereq: 'senseSemen', cap: 40, bag: 3 }
  };

  function unlockCapacitySense() {
    var s = ensureState();
    if (s.skills.senseCapacity) return false;
    s.skills.senseCapacity = 1;
    log('容量感知已解锁：魅魔手记与容量信息开放。');
    return true;
  }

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

  function dreamBodyPerception(name) {
    name = name || '感知';
    return '' +
      '<p>梦里没有具体的画面，只有一层层被剥开的触感。</p>' +
      '<p>你先感觉到温度，再感觉到质地，最后才意识到自己正在「知道」。</p>' +
      '<p>' + name + '像一根细线，从下腹一直牵到舌尖，又绕回后颈。你醒来时，身体还记得那条线。</p>' +
      '<p class="ccc-ok">感知升级：' + name + '已解锁。</p>';
  }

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

  /* 赏味袋 / 滋补袋：基础 10，两个技能树节点各 +5，最高 20。 */
  function tasteCapOf(s) {
    s = s || ensureState();
    return 10 + Math.max(0, Math.min(2, Number(s.bagUpgrades && s.bagUpgrades.taste) || 0)) * 5;
  }

  function tasteCap() {
    return tasteCapOf(ensureState());
  }

  function nourishBagCapOf(s) {
    s = s || ensureState();
    return 10 + Math.max(0, Math.min(2, Number(s.bagUpgrades && s.bagUpgrades.nourish) || 0)) * 5;
  }

  function nourishBagSlotsOf(s) {
    s = s || ensureState();
    return 3 + Math.max(0, Math.min(2, Number(s.bagUpgrades && s.bagUpgrades.nourish) || 0));
  }


  function nourishBagTotal(s) {
    s = s || ensureState();
    return (s.nourishBag && Array.isArray(s.nourishBag.pool) ? s.nourishBag.pool : []).reduce(function (sum, e) {
      return sum + (Number(e.ml) || 0);
    }, 0);
  }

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

  function ensureState() {
    var v = V();
    /* 新版不迁移旧档：schema 不符直接重置。 */
    if (!v.ccc || v.ccc.schema !== SCHEMA) {
      v.ccc = freshState();
      return v.ccc;
    }
    var s = v.ccc;

    if (s.version == null) s.version = 1;
    if (s.level == null) s.level = 0;
    if (s.awakened == null) s.awakened = false;
    if (s.awakeningPending == null) s.awakeningPending = false;
    if (s.dreamPending == null) s.dreamPending = null;
    if (s.dreamHadCum == null) s.dreamHadCum = false;
    if (s.appIntroSeen == null) s.appIntroSeen = false;
    if (s.board === undefined) s.board = null;
    if (!s.find || typeof s.find !== 'object') s.find = { clues: [], posts: [] };
    if (!Array.isArray(s.find.clues)) s.find.clues = [];
    if (!Array.isArray(s.find.posts)) s.find.posts = [];
    if (!s.boardSeen || typeof s.boardSeen !== 'object') s.boardSeen = {};
    if (s.boardPcAnonymous == null) s.boardPcAnonymous = false;
    if (s.anonAll == null) s.anonAll = !!s.boardPcAnonymous;
    if (s.binaryNoticeSeen == null) s.binaryNoticeSeen = false;
    if (s.cccDisabled == null) s.cccDisabled = false;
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
    if (!s.pcNectar || typeof s.pcNectar !== 'object') s.pcNectar = { cap: 12, cur: 4, lastRecoverHour: 0 };
    s.pcNectar.cap = Math.max(1, Number(s.pcNectar.cap) || 12);
    s.pcNectar.cur = Math.max(0, Math.min(s.pcNectar.cap, Number(s.pcNectar.cur) || 0));
    s.pcNectar.lastRecoverHour = Number(s.pcNectar.lastRecoverHour) || 0;
    if (s.pcNectar.acc == null) s.pcNectar.acc = 0;

    /* 体表爱液（mod 自建，原版没有） */
    if (!Array.isArray(s.nectarBody)) s.nectarBody = [];

    /* 已学会 / 已装载 */
    if (!s.learned || typeof s.learned !== 'object') s.learned = { flavor: [], body: [], fx: [], semen: [] };
    LEARN_CATS.forEach(function (k) {
      if (!Array.isArray(s.learned[k])) s.learned[k] = [];
    });
    if (!Array.isArray(s.blueprints)) s.blueprints = [];
    if (!Array.isArray(s.pills)) s.pills = [];
    s.pills = s.pills.filter(function (p) { return p && p.id && p.name; });
    s.pillSeq = Math.max(Number(s.pillSeq) || 0, s.pills.length);
    if (s.pillPacked == null) s.pillPacked = null;
    if (s.pillPacked && !s.pills.some(function (p) { return p.id === s.pillPacked; })) s.pillPacked = null;
    s.blueprints = s.blueprints.filter(function (b) {
      return b && b.name && LEARN_CATS.indexOf(b.cat) >= 0;
    });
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
    NOURISH_SKILLS.forEach(function (id) {
      var nv = Number(s.nourish[id]);
      if (!isFinite(nv)) nv = 0;
      s.nourish[id] = Math.max(0, Math.min(NOURISH_MAX, Math.floor(nv)));
    });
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

    /* 容量/外皮只有一个 stage；左右同步。 */
    s.taste.cap = tasteCapOf(s);
    syncNourishBag(s);
    syncBags(s);
    migrateNectarFlavorNames(s);
    return s;
  }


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


  /* 风味分两层：8 种基础味 + 复合味（两种基础味叠加，稀有）。
   * 只用「身体能闻到的味道」，不用水果 / 饮料 / 花的语汇。
   * 复合味带 parts，图鉴里要显示构成。 */
  var BASE_FLAVORS = [
    { id: 'milky', name: '乳腥', effects: { satisfaction: 30, relaxation: 20 }, color: '#efe3d2', desc: '温热的乳香打底，尾调泛着一股生蛋白似的腥。', whispers: [
      '咽下去的时候你故意放慢，让那股腥顺着喉咙往下滑，滑到胸口才散。',
      '你舔了舔上颚，把剩下那点奶腥刮下来，又咽了一次。',
      '腥味在舌根化开，你忽然想再张一次嘴，等他把新的灌进来。'
    ] },
    { id: 'musk', name: '麝膻', effects: { arousal: 40, humiliation: 20 }, color: '#b08968', desc: '晒热的皮脂味，带一点膻，不算干净。', whispers: [
      '那味道不算干净，你却把鼻子埋进去深吸了一口，腿根先热了。',
      '膻味糊在舌头上，你居然舍不得漱口。',
      '你闻到自己颈侧也沾了这股味，忽然不敢抬头看人。'
    ] },
    { id: 'chestnut', name: '栗香', effects: { satisfaction: 40 }, color: '#c8a165', desc: '有一点炒栗子的甜香，越到后味越明显。', whispers: [
      '先是淡的，等它滑到喉咙口，那股栗子似的甜才慢慢涌上来，涌得人心慌。',
      '你咂了一下嘴，觉得这味道熟得可怕——像你早就尝过，只是一直不承认。',
      '甜味卡在鼻腔后面，你连着咽了两下才压住。'
    ] },
    { id: 'iron', name: '铁锈', effects: { pain: 15, arousal: 25 }, color: '#8c5a4a', desc: '像舔过一枚硬币，腥里带涩。', whispers: [
      '锈味在舌面上铺开，你皱了下眉，却没舍得吐。',
      '那点腥锈让你的心跳快了一拍，手指不自觉地抓紧了自己的腿。',
      '你把自己嘴角舔干净，尝到的还是铁味。'
    ] },
    { id: 'brine', name: '潮咸', effects: { hygiene: -30, arousal: 20 }, color: '#8fb0bf', desc: '咸得发潮，像没干透的皮肤。', whispers: [
      '咸味先在舌尖铺开，你才发觉自己一直在舔嘴角。',
      '那股潮气顺着喉咙下去，你想起夏天，想起贴在后背的衬衫，也想起汗湿的腰。',
      '你咽了口口水，喉咙里还是咸的，像被人一直含着。'
    ] },
    { id: 'ferment', name: '酸酵', effects: { composure: -25, arousal: 30 }, color: '#c9cf8a', desc: '微酸，带一点发酵的闷，舌根发紧。', whispers: [
      '酸得不明显，你的舌根却自己收紧了，收得有点丢人。',
      '那股闷酸在嘴里回转，你怀疑它是不是在里面待了太久。',
      '酸退了之后有回甘，你却还想再来一口酸的。'
    ] },
    { id: 'cloy', name: '甜腻', effects: { release: 40, composure: -15 }, color: '#e2a8b4', desc: '甜，但甜得发腻，喉咙会想喝水。', whispers: [
      '太甜了。你想找水，又舍不得把那口甜咽下去，含着含着就化在舌根。',
      '甜味糊在上颚，你说话都像隔了一层，连喘气都黏。',
      '腻到发齁，你却伸出舌头把唇上那点抹进嘴里。'
    ] },
    { id: 'astringent', name: '涩舌', effects: { composure: 20, humiliation: 15 }, color: '#9b8fb0', desc: '舌面发紧、发干，像被什么收住了。', whispers: [
      '舌头上像蒙了一层膜，怎么舔都舔不掉，越舔越干。',
      '那种被收住的感觉从舌根往下走，走到小腹就停住了。',
      '你张开嘴想说话，喉咙干得只发出一点气声。'
    ] },
    { id: 'wax', name: '蜜蜡', effects: { food: 15 }, color: '#d9b36c', desc: '甜里带着蜡质，像被体温化开的一层薄蜜。', whispers: [
      '甜味不急着散，像一层薄蜡贴在舌面上，越含越暖。',
      '你舔了舔嘴角，那点蜜似的甜还在，胃里先安静下来。',
      '咽下去之后，小腹沉了一点，像被什么轻轻填住。'
    ] },
    { id: 'bitter', name: '药苦', effects: { composure: 10 }, color: '#7f8f6a', desc: '苦得很干净，像咬碎了一片没糖衣的药。', whispers: [
      '苦味先冲上鼻腔，你皱起眉，呼吸却慢慢稳了。',
      '那点苦停在舌根，不讨喜，却让你清醒得发冷。',
      '你咽下去，喉咙里还留着药似的余味，手指却不再抖。'
    ] },
    { id: 'smoke', name: '烟熏', effects: { composure: -10 }, color: '#8c7b74', desc: '像刚从烟里出来，皮脂和灰烬混在一起。', whispers: [
      '烟味贴着上颚，你像被人按在昏暗的角落里，慢慢失去准头。',
      '那股熏味钻进鼻腔，你的自控先松了一线。',
      '你咳了一下，喉咙里却全是他的味道。'
    ] },
    { id: 'earth', name: '土腥', effects: { hygiene: -10 }, color: '#8a7254', desc: '潮湿的土腥，像雨后的皮肤和泥。', whispers: [
      '土腥味压在舌根，你下意识想漱口，却又把它咽了回去。',
      '那味道不干净，像刚从泥里爬起来，身上还沾着湿。',
      '你舔了舔唇角，尝到一点土，一点汗，还有一点他。'
    ] },
    { id: 'sweethoney', name: '汗甜', effects: { arousal: 10 }, color: '#d6a77f', desc: '汗里透出一点甜，像太阳晒过的皮肤。', whispers: [
      '汗味先到，甜是后补的，像他刚运动完就把你按住。',
      '你闻到那点甜，腿根先软了一寸。',
      '他低头的时候，颈侧的汗味比精液更先让你发热。'
    ] },
    { id: 'wine', name: '酒酵', effects: { arousal: 10 }, color: '#a87886', desc: '发酵的酒气，甜里带一点冲。', whispers: [
      '酒气从喉咙里返上来，你的脸先热了。',
      '那点酵味在舌根慢慢发开，像喝了一口不该喝的。',
      '你咽下去，头有点轻，手却更想抓住他。'
    ] }
  ];
  /* 复合风味机制已删除：只保留基础风味。 */
  var COMPOSITE_FLAVORS = [];
  var FLAVORS = BASE_FLAVORS;

  /* 有风味的人里，复合味占多少。
   * 15% 是按「100 人世界、4 条复合味」标定的：复合位 ≈ 50.8% × 15% ≈ 7.6 个，
   * 每条 ≈ 1.9 人；再稀就会出现刷不出来的条目（靠 auditCoverage 兜底）。 */
  var COMPOSITE_RATE = 0.15;
  /* ================= 原版数值（need）=================
   * 键名必须和游戏 setup.Needs.plainlist 完全一致，否则 increase_need 会
   * 直接 return（不报错、不生效）。权威清单（0.8.5e）：
   *   Rest / Relaxation / Attention / Food / Bladder / Hygiene /
   *   Composure / Release / Arousal / Satisfaction / Pain /
   *   Humiliation / Drunkenness
   * 中文对照：精力 / 放松 / 被关注 / 饱食 / 膀胱 / 清洁 /
   *           自控 / 情欲 / 性奋 / 满足 / 疼痛 / 羞耻 / 醉酒
   */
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

  var NEED_LABEL = {
    Rest: '精力', Relaxation: '放松', Attention: '被关注', Food: '饱食',
    Bladder: '膀胱', Hygiene: '清洁', Composure: '自控', Release: '情欲',
    Arousal: '性奋', Satisfaction: '满足', Pain: '疼痛', Humiliation: '羞耻',
    Drunkenness: '醉酒'
  };

  function addNeed(key, amt) {
    try {
      if (!setup || !setup.Needs || typeof setup.Needs.increase_need !== 'function') return;
      setup.Needs.increase_need(key, amt);
    } catch (e) { console.error('[CCC] addNeed', e); }
  }

  function subNeed(key, amt) {
    try {
      if (!setup || !setup.Needs || typeof setup.Needs.decrease_need !== 'function') return;
      setup.Needs.decrease_need(key, amt);
    } catch (e) { console.error('[CCC] subNeed', e); }
  }

  /* 把 { satisfaction: 30 } 这种小写表套到 need 上 */
  function applyEffects(effects) {
    /* v0.9.0：旧风味/体质/精液效果全部关闭，数据保留。 */
    return;
  }

  function effectsText(effects) {
    if (!effects) return '';
    return Object.keys(effects).map(function (k) {
      var key = NEED[k] || k;
      var v = Number(effects[k]) || 0;
      return (NEED_LABEL[key] || key) + (v > 0 ? ' +' : ' ') + v;
    }).join(' · ');
  }

  var SPECIAL_TAGS = [
    { id: 'direct', name: '深宫直送', type: 'body', ring: '#f5d76e', cls: 'body-direct', desc: '射精时直接进入储精袋；被顶得深，疼痛 +30、性奋 +20。', impressions: ['你总觉得他射得比看起来更深。每次他碰你，袋腔都先一步收紧，像在等着接住。'] },
    { id: 'gift', name: '绝顶贡礼', type: 'body', ring: '#ff7fbf', cls: 'body-gift', desc: '与该 NPC 一起高潮时，额外 5 精华，满足 +200。', impressions: ['你在他身上高潮时，总有种被拿走了什么、又被塞满了什么的感觉，腿根到现在还发软。'] },
    { id: 'afterglow', name: '余韵烙印', type: 'body', ring: '#c9a7ff', cls: 'body-afterglow', dash: true, desc: '事后满足 +100、放松 +80，并获得 2 小时余韵（转化 +1）。', impressions: ['做完很久，你还会下意识舔一下嘴角，像那里还留着一点他的味道。'] },
    { id: 'drain', name: '浓精', type: 'semen', ring: '#ff5c7a', cls: 'semen-drain', desc: '转化该来源时，精华 +50%。', impressions: ['他的东西比别人的稠。你明知道该省着用，可一想起那口感，腿还是软了。'] },
    { id: 'overflow', name: '溢满反哺', type: 'semen', ring: '#6fe3ff', cls: 'semen-overflow', desc: '存在储精袋内时，每小时饱食 +2。', impressions: ['被撑得发酸的时候，你居然还在想，再多一点，再深一点。'] },
    { id: 'soak', name: '淫浸', type: 'semen', ring: '#ff8fd8', cls: 'semen-soak', desc: '存在储精袋内时，每小时情欲 +2。', impressions: ['那点热一直留在袋腔里，你夹了夹腿，还是坐不住。'] },
    { id: 'palate', name: '直灌赏味袋', type: 'body', ring: '#ffb86b', cls: 'body-palate', desc: '射得够深时直接灌进赏味袋，绕过体表与储精袋。尝起来比别人的更清楚。', impressions: ['明明隔着一段身体，你却已经知道那是什么味道。闭上嘴也还在。'] },
    { id: 'warmbody', name: '体热', type: 'body', ring: '#ff9c7a', cls: 'body-warm', desc: '遭遇开场时，PC 情欲 +10。', impressions: ['他还没碰你，你光是靠近，就先觉得热。'] },
    { id: 'tightbody', name: '肌紧', type: 'body', ring: '#e88b9a', cls: 'body-tight', desc: 'PC 被插入时，精力 −10。', impressions: ['他进来的时候，你整个人都被撑得绷紧，连呼吸都短了一截。'] },
    { id: 'painsense', name: '痛觉敏', type: 'body', ring: '#d16b7f', cls: 'body-pain', desc: '男方对 PC 造成伤害时，自控 −10。', impressions: ['那一下不算重，你的自控却先散了。'] },
    { id: 'stainbody', name: '易沾', type: 'body', ring: '#e0b06a', cls: 'body-stain', desc: 'PC 被外射时，清洁 −10。', impressions: ['他射在外面，你却觉得那点热已经沾了一身。'] },
    { id: 'warmflow', name: '暖流', type: 'semen', ring: '#ff9f7a', cls: 'semen-warm', desc: '存在卵巢内时，每小时情欲 +2。', impressions: ['卵巢里那点热一直不散，慢慢往上烘。'] },
    { id: 'moistbag', name: '润袋', type: 'semen', ring: '#9fd6c0', cls: 'semen-moist', desc: '用于滋补袋时，PC 饱食 +10。', impressions: ['那点精液被袋腔吃进去，胃里也跟着暖了一下。'] },
    { id: 'nurture', name: '润养', type: 'semen', ring: '#9fd6c0', cls: 'semen-nurture', desc: '存放在滋补袋内时，每小时精力 +1、饱食 +1。', impressions: ['放进去之后，那点暖意一直没散，像有人把手按在小腹上，慢慢地喂。'] }
  ];

  /* 0.26.2：tag 文案只保留两套——
   *   1) 默认效果说明 = TAG_EFFECTS[name].text
   *   2) 主角评论 = tag.pcComment
   * 旧的 desc / whispers / impressions 全部删除，不再维护。 */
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

  /* ===== v0.49.0 女性 NPC：爱液档案（表现层） =====
   * 女性风味 / 体质 / 爱液效果只出现在「魅魔手记」和「女性图鉴」里，
   * 不参与任何结算：
   *   - 不写进 TAG_EFFECTS，所以 applyTagStat / triggerBodyTagPhase 永远读不到；
   *   - 不进 FLAVORS / SPECIAL_TAGS，所以男性 NPC 的生成不会拿到它们；
   *   - 不进 s.npcStats，所以提名候选池也不会被污染。
   * 生成规则与男性完全一致：0/1/2/3 = 25/45/25/5，单效果三选一，
   * 双效果三种组合各 1/3，三效果全给；同 seed 同名字结果固定。
   */
  var NECTAR_FLAVORS = [
    { id: 'nmilk', name: '乳香', type: 'flavor', ring: '#f2e6d0', cls: 'nectar-caramel' },
    { id: 'nfish', name: '腥液', type: 'flavor', ring: '#f78fb0', cls: 'nectar-peach' },
    { id: 'nspit', name: '清唾', type: 'flavor', ring: '#bfe6f0', cls: 'nectar-salt' },
    { id: 'nsweat', name: '咸汗', type: 'flavor', ring: '#d8c07a', cls: 'nectar-bamboo' }
  ];
  var NECTAR_BODY = [
    { id: 'nspring', name: '春潮', type: 'body', ring: '#ff9f7a', cls: 'nectar-spring' },
    { id: 'nsoft', name: '湿软', type: 'body', ring: '#9fd6c0', cls: 'nectar-soft' },
    { id: 'nscent', name: '体香', type: 'body', ring: '#c9a7ff', cls: 'nectar-scent' }
  ];
  var NECTAR_FX = [
    { id: 'nthick', name: '浓蜜', type: 'nectar', ring: '#ffb86b', cls: 'nectar-thick' },
    { id: 'nsweet', name: '回甘', type: 'nectar', ring: '#f7a8b8', cls: 'nectar-sweet' },
    { id: 'nwarm', name: '暖宫', type: 'nectar', ring: '#ff7fbf', cls: 'nectar-warm' }
  ];
  /* 纯显示文本：只给卡面 / 图鉴读，不接任何数值结算。 */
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

  /* ===== 赋相效果（0.75.26）=====
   * 只读 s.loadout：女 NPC 身上的同名 tag 依旧只做视觉/图鉴/炼化来源，不结算。
   * mode:
   *   instant  装上的那一刻一次（每条 tag 每个存档只给一次，防反复装卸刷属性）
   *   start    遭遇开场
   *   insert   被进入
   *   taste    品尝
   *   orgasm   主角高潮
   *   scent    被动：气味判定 +1 级
   *   collect  被动：采集量倍率（等采集入口开放后生效）
   */
  var LOADOUT_EFFECTS = {
    /* 风味：遭遇战里对男方施加（他的 fleeting_stats：兴奋 / 满足 / 疼痛 / 羞辱 / 醉酒） */
    '乳香': { mode: 'start', npcArousal: 200, text: '开场：他兴奋 +200（甜腻先把他撩起来）' },
    '腥液': { mode: 'insert', npcArousal: 100, text: '他每次插入：他兴奋 +100（腥味冲脑）' },
    '清唾': { mode: 'npcCum', npcSat: 250, text: '他每次射精：他满足 +250（余味让他餍足）' },
    '咸汗': { mode: 'start', npcDrunk: 150, text: '开场：他醉酒 +150（汗味里的酒气上头）' },
    /* 体质：他做出某个行为时，反过来作用在你身上（PC needs 同五项） */
    '春潮': { mode: 'insert', stat: 'Arousal', amount: 150, text: '他插入时：你兴奋 +150' },
    '湿软': { mode: 'insert', stat: 'Pain', amount: -100, text: '他插入时：你疼痛 −100（更润滑）' },
    '体香': { mode: 'insert', stat: 'Humiliation', amount: 120, text: '他插入时：你羞辱 +120（气味冲得你发慌）' },
    /* 爱液效果：你高潮时结算 */
    '浓蜜': { mode: 'orgasm', npcArousal: 300, text: '你高潮时：他兴奋 +300（你夹得他也快了）' },
    '回甘': { mode: 'orgasm', stat: 'Satisfaction', amount: 200, text: '高潮后：你满足 +200' },
    '暖宫': { mode: 'orgasm', stat: 'Pain', amount: -150, text: '高潮后：你疼痛 −150（暖意把酸痛化开）' }
  };

  function loadoutNames() {
    var s = ensureState();
    var out = [];
    if (s.loadout && s.loadout.flavor) out.push(s.loadout.flavor);
    ((s.loadout && s.loadout.body) || []).forEach(function (n) { out.push(n); });
    ((s.loadout && s.loadout.fx) || []).forEach(function (n) { out.push(n); });
    return out;
  }

  function encounterPartner() {
    var enc = V() && V().encounter;
    if (!enc || typeof enc.partners !== 'function') return null;
    var list = enc.partners() || [];
    return list[0] || null;
  }

  function npcStatCall(fn, value) {
    var p = encounterPartner();
    if (!p || typeof p[fn] !== 'function') return;
    p[fn](value);
  }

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

  function loadoutScentBonus() {
    return loadoutNames().some(function (name) {
      var fx = LOADOUT_EFFECTS[name];
      return !!(fx && fx.mode === 'scent');
    }) ? 1 : 0;
  }

  function loadoutCollectRate() {
    var rate = 0;
    loadoutNames().forEach(function (name) {
      var fx = LOADOUT_EFFECTS[name];
      if (fx && fx.mode === 'collect') rate += Number(fx.rate) || 0;
    });
    return rate;
  }

  function applyLoadoutInstant(name, s) {
    var fx = LOADOUT_EFFECTS[name];
    if (!fx || fx.mode !== 'instant') return;
    s.loadoutOnce = s.loadoutOnce || {};
    if (s.loadoutOnce[name]) return;
    s.loadoutOnce[name] = 1;
    if (fx.stat && fx.amount) applyTagStat(fx.stat, fx.amount);
  }

  /* 0.75.27：风味从水果/食物改成体液系；旧档里已学会/已装/已品尝的名字做一次映射。 */
  var NECTAR_RENAME_V1 = { '蜜桃': '乳香', '海盐': '腥液', '青竹': '清唾', '焦糖': '咸汗' };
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

  function nectarAllTags() {
    return NECTAR_FLAVORS.concat(NECTAR_BODY, NECTAR_FX);
  }
  function nectarDef(name) {
    var all = nectarAllTags();
    for (var i = 0; i < all.length; i++) if (all[i].name === name) return all[i];
    return null;
  }
  function nectarTagText(name) {
    return NECTAR_TAG_TEXT[name] || '';
  }
  function nectarRingColor(name) {
    var d = nectarDef(name);
    return (d && d.ring) || '#c9a7ff';
  }
  function isNectarTag(name) {
    return !!nectarDef(name);
  }

  /* ===== tag 效果表（0.17.0） =====
   * mode: instant 触发一次；hourly 每游戏小时一次
   * trigger:
   *   taste        品尝型风味
   *   store        存放型风味（赏味袋内持续）
   *   bag          储精袋内持续
   *   ovary        卵巢内持续
   *   convert      卵巢转化
   *   nourish      滋补袋使用
   *   start/insert/pain/external 体质遭遇触发
   */
  /* 0.75.31：男性 tag 只在你身上结算，全部挂五项 need。
   *   风味：他射精后触发
   *   体质：他的行为触发（start/insert/pain/external/npcCum）
   *   精液效果：他射精后触发
   */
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

  function applyMaleTag(name) {
    var e = TAG_EFFECTS[name];
    if (!e) return;
    (e.fx || []).forEach(function (x) { applyTagStat(x.stat, x.amount); });
    if (e.essence) {
      var st = ensureState();
      st.essence = Math.min(st.essenceCap, (Number(st.essence) || 0) + e.essence);
    }
    if (e.afterglowHours) ensureState().afterglowUntil = gameHours() + e.afterglowHours;
    try { log('「' + name + '」：' + e.text + '。'); } catch (err) { }
  }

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

  function tagEffectOf(name) {
    return TAG_EFFECTS[name] || null;
  }

  function applyTagStat(stat, amount) {
    if (!stat || !amount) return;
    if (amount > 0) addNeed(stat, amount);
    else subNeed(stat, -amount);
  }

  function tagEffectText(name) {
    var fx = tagEffectOf(name);
    return fx ? fx.text : '';
  }

  function hash01(str) {
    var h = 2166136261;
    str = String(str || '');
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 1000000) / 1000000;
  }

  function clamp01(x) {
    return Math.max(0, Math.min(1, Number(x) || 0));
  }

  function currentSemenEntry(list, item) {
    if (!item) return null;
    var found = list.filter(function (x) { return x.id === item.id || x.name === item.name; })[0];
    return found || item;
  }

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

  function getSpecials(p) {
    if (!p) return [];
    if (Array.isArray(p.specials) && p.specials.length) return p.specials;
    return p.special ? [p.special] : [];
  }

  function entrySpecialNames(e) {
    if (!e) return [];
    var arr = [];
    if (Array.isArray(e.specials)) arr = e.specials;
    else if (e.special) arr = [e.special];
    return arr.map(function (x) {
      return typeof x === 'string' ? x : (x && x.name ? x.name : '');
    }).filter(Boolean);
  }

  function hasSpecial(p, name) {
    return getSpecials(p).some(function (x) { return x.name === name; });
  }

  /* ================= 按 NPC 统计 / 3C 认证 =================
   * s.npcStats[name] = {
   *   ml, shots, best, tasted,
   *   certified, certifiedDay,
   *   flavor / body / semen   // 首次记录到的 tag 名快照
   * }
   * 3C 认证只读这里，不再回头翻 storage.pool。
   */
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

  function snapshotTags(stat, profile) {
    if (!stat || !profile) return;
    if (!stat.flavor && profile.flavor) stat.flavor = profile.flavor.name;
    getSpecials(profile).forEach(function (st) {
      if (st.type === 'semen') { if (!stat.semen) stat.semen = st.name; }
      else if (!stat.body) stat.body = st.name;
    });
  }

  function noteNpcShot(name, shot, profile) {
    var st = npcStat(name);
    if (!st) return;
    st.shots = (st.shots || 0) + 1;
    st.best = Math.max(st.best || 0, Math.round((Number(shot) || 0) * 10) / 10);
    snapshotTags(st, profile);
  }

  function noteNpcMl(name, ml) {
    var st = npcStat(name);
    if (!st) return;
    st.ml = Math.round(((st.ml || 0) + (Number(ml) || 0)) * 10) / 10;
  }

  function noteNpcTasted(name) {
    var st = npcStat(name);
    if (!st) return;
    st.tasted = (st.tasted || 0) + 1;
  }

  /* 客观 3C：风味 + 体质 + 精液效果 三样齐全。
   * 注意这只是「有资格」，不等于「已认证」——盖章是主角的动作。 */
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

  function isCertified(name) {
    var s = ensureState();
    return !!(s.npcStats && s.npcStats[name] && s.npcStats[name].certified);
  }

  /* 盖章：需要「认证官」，且必须亲口尝过。费用为 0，代价是先付出注意力。 */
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

  function hasRefinedNectar(name) {
    var s = ensureState();
    return !!(s.npcRefined && s.npcRefined[name]);
  }

  /* 女性 3C：不再要求「尝过」，改为「在肉鼎里炼化过她的爱液」。 */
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

  /* 撤销：发现对方其实不配、或者想重盖。章可以收回，但尝过的次数不会退。 */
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


  function gameHours() {
    var v = V();
    return (Number(v.gameday) || 0) * 24 + (Number(v.hour) || 0) + (Number(v.minute) || 0) / 60;
  }

  /* ===== 持续型 tag：每游戏小时结算一次 ===== */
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

  function applyTasteTag(flavorName, donor) {
    /* 0.75.31：风味改为「他射精后」结算，品尝不再给数值。 */
    return;
  }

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

  /* 0.17.0：旧「淫浸」空函数改为 tag 每小时结算。 */
  function applySoak() {
    return processTagBuffs();
  }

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

  /* 身体数据在 V.people 里只是档案，不保证带 height/muscle/plumpness；
   * 没有时构造一个临时 Person 取真实生成值。 */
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

  function semenCapOf(p) {
    var build = buildOf(p);
    var cap = Math.round(5 + 15 * Math.pow(build, 1.2));
    return Math.max(5, Math.min(20, cap));
  }

  function semenRecOf(p) {
    var m = clamp01((p && p.muscle != null ? p.muscle : 500) / 1000);
    return Math.round((0.4 + 1.2 * m) * 10) / 10;
  }

  function recalcSemenProfile(p) {
    if (!p || p.capSource) return p;
    var body = personBody(p.name);
    var cap = semenCapOf(body);
    var rec = semenRecOf(body);
    var cur = Number(p.cur);
    if (!isFinite(cur)) cur = cap;
    p.cap = cap;
    p.rec = rec;
    p.cur = Math.max(0, Math.min(cap, cur));
    p.base = {
      height: body.height, muscle: body.muscle, plumpness: body.plumpness,
      penis: body['penis size']
    };
    p.capSource = 'body2';
    return p;
  }

  function npcProfile(name) {
    var s = ensureState();
    if (!name || name === 'PC') return null;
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
    var recovery = semenRecOf(p);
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
      rec: recovery,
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

  /* ===== v0.49.0：女性爱液档案 =====
   * 和 npcProfile 完全分开，理由是 npcProfile 还兼着「遭遇体力 / 3C /
   * 提名候选池」的入口：如果让它返回女性档案，女性遭遇会被 3C 体力系统接管。
   * 所以这里只加一条独立链路，男性侧一行不改。
   * 0.50.0：加爱液槽（cap / cur / rec），公式与男性完全相同（5–20 ml、0.4–1.6 / 天）；
   * 但「获取」功能搁置，所以这一版没有采集入口，槽只做显示与按天恢复。
   * 生成分布与男性一致：0/1/2/3 = 25/45/25/5，单效果三选一，双效果三种组合各 1/3。
   */
  function isStrictFemale(name) {
    if (!name || name === 'PC') return false;
    return strictGender(name) === 'female';
  }

  /* 爱液上限 / 恢复：与精液同一套公式，独立成壳是为了以后想单独调时不用动男性。 */
  function nectarCapOf(body) {
    return semenCapOf(body);
  }
  function nectarRecOf(body) {
    return semenRecOf(body);
  }

  /* 补齐 / 修正爱液槽字段。0.49.0 的旧档案没有 cap/cur，这里补满槽、不重置 tag。 */
  function refreshNectarProfile(p) {
    if (!p) return p;
    if (p.cap == null || p.rec == null) {
      var body = personBody(p.name);
      p.cap = nectarCapOf(body);
      p.rec = nectarRecOf(body);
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

  function npcFemaleProfile(name) {
    var s = ensureState();
    if (!name || name === 'PC') return null;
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
    var rec = nectarRecOf(body);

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
      rec: rec,
      capSource: 'nectar-body',
      stat: { tasted: 0, harvests: 0, ml: 0, best: 0 },
      flows: 0,
      lastFlow: 0,
      lastDay: V().gameday || 0
    };
    return refreshNectarProfile(s.npcNectar[name]);
  }

  /* 卡片入口：严格 female 走女性档案，其余保持原来的男性链路。 */
  function npcCardProfile(name) {
    if (isStrictFemale(name)) return npcFemaleProfile(name);
    return npcProfile(name);
  }

  /* ===== 0.51.0：按小时恢复（精液 / 爱液共用） =====
   * 每 2 个游戏小时结算一次，每次 +1.0–3.0 ml（随机，必定发生），封顶 cap。
   * 满槽也推进时间戳，避免满槽期间攒 tick、下次一扣就瞬间回满。
   * 一次调用最多补 36 次（72 小时），防止跳时间时循环不可控；
   * 旧档没有 lastRecoverHour：第一次读到设为当前时间，不补发历史。
   */
  var RECOVER_TICK_HOURS = 2;
  var RECOVER_TICK_MAX = 36;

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

  /* 直灌赏味袋：射得深就直接灌进赏味袋；装不下的部分回储精袋，不浪费。
   * 注意：这一发已经被「赏味袋 + 回落 deposit」完整记账，必须把原版
   * cum_covering 里对应的那条一起消掉，否则玩家能再点一次「吸收」，
   * 同一发进两次储精袋（0.8.9 修）。
   */
  /* 0.75.10：直灌是「整发路由」——只进赏味袋，装不下就浪费，不再回落到体内残留。
   * 返回值 = 实际入袋 ml；调用方只有 >0 才给奖励。 */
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

  function depositMl(loc) {
    var s = ensureState();
    var arr = s.deposits[loc] || [];
    return arr.reduce(function (sum, e) { return sum + (Number(e.ml) || 0); }, 0);
  }

  function clearDeposits(loc) {
    var s = ensureState();
    s.deposits[loc] = [];
  }


  function effectiveConversionRate() {
    var s = ensureState();
    var rate = s.conversionRate;
    if (s.afterglowUntil && gameHours() < s.afterglowUntil) rate += 1;
    return rate;
  }



  /* ===== 滋养（0.5.43 起扩到 12 条）=====
   * 技能名必须和游戏 setup.Skills 里的 name 完全一致，
   * 否则 V().pcskills[key] 永远读不到，等级永远算 0。
   *
   * v0.14.0：1–3 级效果已按新方案接入；4–5 级为「专精」，暂无数值效果。
   * NOURISH_TIERS 是当前效果的展示来源。
   */
  var NOURISH_GROUPS = [
    { id: 'parts', label: '部位', skills: ['Hand', 'Oral', 'Vaginal', 'Anal', 'Foot', 'Breasts', 'Thigh', 'Butt', 'Face'] },
    { id: 'body', label: '身体', skills: ['Physical', 'Charisma', 'Dancing'] },
    { id: 'mind', label: '学识', skills: ['Intellectual', 'Studying', 'Willpower'] },
    { id: 'craft', label: '技艺', skills: ['Sexual Knowledge', 'Cooking'] }
  ];
  var NOURISH_SKILLS = [];
  NOURISH_GROUPS.forEach(function (g) { NOURISH_SKILLS = NOURISH_SKILLS.concat(g.skills); });


  /* 技能树页「技巧战斗」：一次性解锁的被动技巧，不是滋养树。 */
  var TECH_COSTS = [5, 10, 20];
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

  function techLevel(id) {
    return ensureState().techniques[id] || 0;
  }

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

  function techReady(id) {
    var lv = techLevel(id);
    if (lv >= 3) return false;
    if (techGate(id, lv + 1)) return false;
    return ensureState().essence >= TECH_COSTS[lv];
  }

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

  var NOURISH_MAX = 5;
  var NOURISH_COSTS = [8, 16, 24, 36, 48];
  var NOURISH_SPECIALTY = ['专精 I', '专精 II'];
  /* 预留：未来可用其他有升级效果的技能作为 4/5 级前置；当前不检查、不显示。 */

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
  function skillLabel(skill) {
    return SKILL_LABELS[skill] || skill;
  }

  /* 滋养页的色情小字：写「滋养之后你会变成什么样」。
   * 数值那行（NOURISH_DESC）保持简短，两行分开，
   * 免得一屏全是「判定 +1 / 满足感 +100」。 */
  var NOURISH_FLAVOR = {
    Hand: '你的手指变得会记事——隔着布料摸过一次的形状，下次不用看也知道该怎么收拢。',
    Oral: '喉咙不再抗拒，反而在等。你知道怎么让它滑得慢一点，慢到他自己先忍不住。',
    Vaginal: '里面学会了自己找人。他一进来，你就知道该收哪里、放哪里，把他留得比他自己想留的久。',
    Anal: '起初的疼变成了别的什么。你开始分得清哪一下是要你疼，哪一下是要你软。',
    Foot: '你学会用脚背、脚趾和足弓去量他。哪一下该轻，哪一下该把他踩住，不用看也知道。',
    Breasts: '你学会用胸口去夹、去磨、去放。软的地方也能让他先乱掉呼吸。',
    Thigh: '大腿内侧成了另一张嘴。夹紧、松开、再夹紧，他知道自己走不掉。',
    Butt: '你学会用臀缝去蹭、去停、去让他以为只差一点。',
    Face: '你学会把脸抬起来，让他看见自己留下的痕迹。那点热会让你更亮。',
    Physical: '你能撑得比从前久——久到对方先求你，久到你自己都记不清第几次。',
    Charisma: '你什么都没做，他们就已经在想。你经过的时候，那些视线会黏在你背后掉不下来。',
    Dancing: '你知道怎么让腰停在一半。停在那里，等所有人都不敢眨眼。',
    Intellectual: '你开始记得每个人的味道对应什么反应。下次闻到，就知道他会怎么求。',
    Studying: '你学什么都快——包括怎么学得更快。别人还在试，你已经会了。',
    Willpower: '他从里面撩你，你却能把那股热压回原处。压着压着，它就变成了别的东西。',
    'Sexual Knowledge': '你都懂了。懂到可以只用一个动作就让人失守，也懂到知道什么时候该停。',
    Cooking: '你尝得出差一点点在哪。所以你会补那一点点。'
  };

  /* 1–3 级效果（累计值）；4–5 级为「专精」，暂无数值效果。 */
  var NOURISH_TIERS = {
    Hand: ['手交时射精量 +1 ml', '手交时射精量 +2 ml', '手交时射精量 +3 ml'],
    Oral: ['口交时射精量 +1 ml', '品鉴 +20 满足 / +10 性欲', '品鉴额外记 1 次图鉴'],
    Vaginal: ['插入 / 外阴蹭屌时射精量 +1 ml', '高潮满足 +100', '每场首次高潮后回 1 体力'],
    Anal: ['肛交 / 蹭肛时射精量 +1 ml', '肛门疼痛 −50', '肛门射精时他多扣 1 体力'],
    Foot: ['足交射精量 +1 ml', '足交时你少扣 1 体力', '足交时他多扣 1 体力'],
    Breasts: ['乳交射精量 +1 ml', '乳交时满足 +100', '乳交时他多扣 1 体力'],
    Thigh: ['腿交射精量 +1 ml', '腿交时你少扣 1 体力', '腿交时他多扣 1 体力'],
    Butt: ['臀交射精量 +1 ml', '臀交时疼痛 −50', '臀交时他多扣 1 体力'],
    Face: ['颜射时满足 +20 / 情欲 +10', '颜射后本场首次高潮消耗 −1', '颜射时他情欲 +10；本场首次高潮满足 +100'],
    Physical: ['体力上限 +1', '体力上限 +2', '体力上限 +3'],
    Charisma: ['射精量 +5%', '射精量 +10%', '射精量 +15%'],
    Dancing: ['本场第一次男射时他性欲 +10', '本场第一次男射时他多扣 1 体力', '本场第一次你高潮时满足 +100'],
      Intellectual: ['图鉴计数 +1', '手记显示累计统计', '所有梦 120 → 100 分钟'],
    Studying: ['吸收解锁 −1 精华', '吸收解锁 −2 精华', '吸收解锁 −3 精华'],
    Willpower: ['高潮消耗 −1', '每场首次力竭保留 1 体力', '力竭惩罚减半'],
    'Sexual Knowledge': ['卵巢转化 +5%', '卵巢转化 +10%', '10% 暴击 ×2'],
    Cooking: ['溢出 10% 转精华', '品鉴满足 +10 / 性欲 +5', '溢出 20% 转精华']
  };

  var PART_SKILLS = ['Hand', 'Oral', 'Vaginal', 'Anal', 'Foot', 'Breasts', 'Thigh', 'Butt', 'Face'];
  var PART_L45_TEXT = {
    Hand: ['L4 手部 act 首次男射：满足 +20', 'L5 满足 +40；他情欲 +10'],
    Oral: ['L4 口交/品鉴：满足 +20', 'L5 满足 +40；品鉴情欲 +10'],
    Vaginal: ['L4 阴道首次高潮：满足 +30', 'L5 满足 +60；他情欲 +10'],
    Anal: ['L4 肛门首次：疼痛 −30', 'L5 疼痛 −60；情欲 +10'],
    Foot: ['L4 足交首次男射：他情欲 +10', 'L5 他情欲 +20；满足 +30'],
    Breasts: ['L4 乳交首次男射：他情欲 +10', 'L5 他情欲 +20；满足 +30'],
    Thigh: ['L4 腿交首次高潮：满足 +20', 'L5 满足 +40；他情欲 +10'],
    Butt: ['L4 臀交首次男射：他情欲 +10', 'L5 他情欲 +20；疼痛 −30'],
    Face: ['L4 艳色：开场情欲 +10', 'L5 绝色：开场情欲 +20；首次高潮满足 +100']
  };

  function isPartSkill(skill) { return PART_SKILLS.indexOf(skill) >= 0; }

  function partBuffActive(part) {
    var s = ensureState();
    var now = gameHours();
    s.partBuffs = (s.partBuffs || []).filter(function (b) { return b.until > now; });
    return s.partBuffs.filter(function (b) { return b.part === part; })[0] || null;
  }

  function applyPartBuff(part, trigger, enc) {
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
    var sat = 0, pain = 0, arousal = 0;
    if (part === 'Hand') { sat = lv >= 5 ? 40 : 20; if (lv >= 5) arousal = 10; }
    else if (part === 'Oral') { sat = lv >= 5 ? 40 : 20; if (lv >= 5) arousal = 10; }
    else if (part === 'Vaginal') { sat = lv >= 5 ? 60 : 30; if (lv >= 5) arousal = 10; }
    else if (part === 'Anal') { pain = lv >= 5 ? 60 : 30; if (lv >= 5) arousal = 10; }
    else if (part === 'Foot') { arousal = lv >= 5 ? 20 : 10; if (lv >= 5) sat = 30; }
    else if (part === 'Breasts') { arousal = lv >= 5 ? 20 : 10; if (lv >= 5) sat = 30; }
    else if (part === 'Thigh') { sat = lv >= 5 ? 40 : 20; if (lv >= 5) arousal = 10; }
    else if (part === 'Butt') { arousal = lv >= 5 ? 20 : 10; if (lv >= 5) pain = 30; }
    else if (part === 'Face') { arousal = lv >= 5 ? 20 : 10; }
    if (sat) addNeed(NEED.satisfaction, sat);
    if (pain) subNeed(NEED.pain, pain);
    if (arousal) addNeed(NEED.arousal, arousal);
    log('滋养「' + skillLabel(part) + '」：' + b.name + ' 生效。');
  }

  function nourishPart(part, donor, groupKey) {
    var s = ensureState();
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
      until: nowH + (lv >= 5 ? 24 : 12)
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


  function nourishLevel(skill) {
    var s = ensureState();
    return s.nourish[skill] || 0;
  }

  function nourishStars(skill) {
    var n = nourishLevel(skill);
    if (!n) return '';
    return '<span class="ccc-nourish">' + new Array(n + 1).join('★') + '</span>';
  }

  function nourishCost(skill) {
    var lv = nourishLevel(skill);
    return lv < NOURISH_MAX ? NOURISH_COSTS[lv] : null;
  }

  /* ---- 1–3 级效果 helper：集中在这里，方便平衡和测试 ---- */
  function nourishStaminaMaxBonus() {
    var lv = nourishLevel('Physical');
    return lv >= 3 ? 3 : lv >= 2 ? 2 : lv >= 1 ? 1 : 0;
  }

  function nourishStamCostReduction() {
    return nourishLevel('Willpower') >= 1 ? 1 : 0;
  }

  function nourishNpcShotMul() {
    var lv = nourishLevel('Charisma');
    return lv >= 3 ? 1.15 : lv >= 2 ? 1.10 : lv >= 1 ? 1.05 : 1;
  }

  function nourishOvaryRateBonus() {
    var lv = nourishLevel('Sexual Knowledge');
    return lv >= 2 ? 0.10 : lv >= 1 ? 0.05 : 0;
  }

  function nourishOvaryCrit() {
    return nourishLevel('Sexual Knowledge') >= 3;
  }

  function nourishTasteCapBonus(s) {
    /* 0.17.0：赏味袋容量只由两个扩容节点决定，厨艺 II 改为品鉴数值。 */
    return 0;
  }

  function nourishOverflowRate() {
    var lv = nourishLevel('Cooking');
    return lv >= 3 ? 0.20 : lv >= 1 ? 0.10 : 0;
  }

  function nourishAbsorbDiscount() {
    var lv = nourishLevel('Studying');
    return lv >= 3 ? 3 : lv >= 2 ? 2 : lv >= 1 ? 1 : 0;
  }

  function nourishDreamMinutes() {
    return nourishLevel('Intellectual') >= 3 ? 100 : 120;
  }

  /* 射精量加成：内部落点优先；外部落点按最后一个 act 的部位。
   * 原版没有 hand/mouth 的 cum_covering 落点，所以手交/口交通常走 act。 */
  var INTERNAL_SHOT_SKILL = { vagina: 'Vaginal', anus: 'Anal', mouth: 'Oral' };
  var SHOT_PART_SKILL = {
    hand: 'Hand', mouth: 'Oral', vagina: 'Vaginal', anus: 'Anal',
    foot: 'Foot', breasts: 'Breasts', thigh: 'Thigh', butt: 'Butt', face: 'Face'
  };
  /* 新部位树的 L3 才是射精量 +1；L1/L2 是主题效果。 */
  var NEW_PART_SKILLS = { Foot: 1, Breasts: 1, Thigh: 1, Butt: 1 };
  /* 原版没有、或原版行为缺 parts 时，在这里补：
   * { '自定义行为名': 'hand' } 或 { '自定义行为名': { part: 'vagina' } }。
   * 只做效果归因；真正新增可选行为要另改 setup.sexacts。 */
  var CUSTOM_SHOT_ACTS = {};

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

  function nourishShotSkill(part) {
    return SHOT_PART_SKILL[part] || null;
  }

  /* PC 自己高潮时，取 PC 在这一对 act 里的部位（用于足/腿的体力消耗）。 */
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

  function nourishShotBonus(skill) {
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

  /* 本场用过的不同部位（用于节奏）。 */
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

  function aftertasteActive(s, donor) {
    var e = s.aftertaste && s.aftertaste[donor];
    return !!(e && Number(e.until) > gameHours());
  }

  function syncStorage() {
    return syncBags();
  }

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

  function syncTaste() {
    var s = ensureState();
    s.taste.ml = Math.round((s.taste.pool || []).reduce(function (sum, e) {
      return sum + (Number(e.ml) || 0);
    }, 0) * 10) / 10;
    return s.taste.ml;
  }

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




  /* 0.75.10：按剩余空间降序排，先装满大的那侧，再换另一侧；两边都满就留在源池。 */
  function storageSidesByFree(s) {
    var arr = ['L', 'R'].map(function (side) {
      return { side: side, free: bagFree(s, side) };
    }).filter(function (x) { return x.free > 0.0001; });
    arr.sort(function (a, b) { return b.free - a.free; });
    return arr;
  }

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

  function transferTasteOut(donor, groupKey) {
    var s = ensureState();
    return movePoolToStorage(s.taste.pool, donor, '赏味袋随机转出', groupKey);
  }

  function transferNourishOut(donor, groupKey) {
    var s = ensureState();
    return movePoolToStorage(s.nourishBag.pool, donor, '滋补袋随机转出', groupKey);
  }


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
    // 口部滋养：L2 品鉴加成；L3 额外记 1 次图鉴。
    var oralLv = nourishLevel('Oral');
    if (oralLv >= 2) {
      addNeed(NEED.satisfaction, 20);
      addNeed(NEED.arousal, 10);
    }
    if (oralLv >= 3 && e.flavor) {
      noteCodex('flavor', flavorName, { tasted: true });
      log('口部专精：额外记录 1 次图鉴。');
    }
    /* 厨艺 II：品鉴满足 +10 / 性欲 +5（不再加赏味袋容量）。 */
    if (nourishLevel('Cooking') >= 2) {
      addNeed(NEED.satisfaction, 10);
      addNeed(NEED.arousal, 5);
    }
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


  function nourishSkill(skill) {
    var s = ensureState();
    if (!s.awakened) {
      log('尚未觉醒。');
      return false;
    }
    if (NOURISH_SKILLS.indexOf(skill) < 0) return false;
    var base = Number(V().pcskills[skill]) || 0;
    if (base < 1000) {
      log(skillLabel(skill) + ' 需要原版等级 10 才能滋养。');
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
      log('你发现脸上的精液没有干。它在皮肤下留下了一点不该有的热。');
    }

    /* v0.14.0：1–3 级效果重新接入（见 NOURISH_TIERS / 各系统 helper）；
     * 4–5 级为「专精」，只加星星/进度，不结算数值。 */

    log('滋养 ' + skillLabel(skill) + ' → ' + next + ' 星，消耗 ' + cost + ' ml。');
    return true;
  }

  /* v0.13.2：智力滋养 III 的「自动看穿风味」已关闭；风味只由风味感知 / 品尝提供。 */
  function hasFlavorSense(s) {
    s = s || ensureState();
    return !!s.skills.senseFlavor;
  }
  function hasBodySense(s) {
    s = s || ensureState();
    return !!(s.skills.senseBody || s.skills.senseSpecial);
  }
  function hasSemenSense(s) {
    s = s || ensureState();
    return !!(s.skills.senseSemen || s.skills.senseSpecial);
  }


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

  function cumCount(value) {
    if (Array.isArray(value)) return value.length;
    if (typeof value === 'number') return value;
    return value ? 1 : 0;
  }

  function cumMl(value) {
    return 4 * cumCount(value);
  }

  /* 原版 do_cum 只在下列条件全部成立时才把精液写进 cum_covering：
   *   has_part("penis") && !this.equals(target) && cumact.location
   *   && (!cumact.condom || condom_broke)
   * 也就是说：戴套（未破）、无阴茎来源、射自己身上，都不会真的落到 PC 体内。
   * 所以 mod 不能只看 cumact.location——必须在调用原版前后对比计数，
   * 只有计数真的 +1 的那一次射精才是「真实内射」。
   */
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

  function currentLocations() {
    var pc = V().pc;
    if (!pc || !pc.cum_covering) return [];
    return Object.keys(pc.cum_covering).filter(function (k) {
      return !!pc.cum_covering[k];
    });
  }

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
    if (vagLv >= 2) {
      addNeed(NEED.satisfaction, 100);
      log('阴部滋养：高潮满足 +100。');
    }
    if (nourishLevel('Dancing') >= 3 && enc && !enc._cccDanceSat) {
      addNeed(NEED.satisfaction, 100);
      enc._cccDanceSat = true;
      log('舞蹈滋养：本场第一次高潮满足 +100。');
    }
    if (enc._cccFaceL3) {
      enc._cccFaceL3 = false;
      addNeed(NEED.satisfaction, 100);
      log('艳色初显：本场第一次高潮满足 +100。');
    }
    var buffPart = nourishPcPart(pc, target);
    /* nourishPcPart 返回原版部位 id（vagina / anus / thigh），这里必须先归一成技能名 */
    var buffSkill = buffPart ? (SHOT_PART_SKILL[buffPart] || nourishShotSkill(buffPart)) : null;
    if (buffSkill && ['Vaginal', 'Anal', 'Thigh'].indexOf(buffSkill) >= 0) {
      applyPartBuff(buffSkill, 'pc', enc);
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

  function onDoCum(donor, target, cumact, before) {
    try {
      var s = ensureState();
      if (donor && donor.is_pc) {
        onPcOrgasm(donor, target);
        return;
      }
      /* 0.54.0：女性 NPC 高潮 → 体表爱液（原版没有这个状态） */
      var fName = donor && (donor.person || donor.name) || '';
      if (fName && target && target.is_pc && isStrictFemale(fName)) {
        try { nectarBodyAdd(fName); } catch (eF) { }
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
          if (shot > 0) {
            var est = ensureEncStamina(enc);
            if (nourishLevel('Dancing') >= 1 && enc && !enc._cccDanceArousal) {
              addNeed(NEED.arousal, 10);
              enc._cccDanceArousal = true;
            }
            if (nourishLevel('Dancing') >= 2 && enc && !enc._cccDanceStam) {
              spendNpcStamina(1, landed);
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
            if (techLevel('pressure') >= 1 && est && est.npcMax > 0 && est.npc / est.npcMax <= 0.5 && enc && !enc._cccPressureNeed) {
              addNeed(NEED.satisfaction, 50);
              enc._cccPressureNeed = true;
            }
            if (techLevel('pressure') >= 2 && est && est.npcMax > 0 && est.npc / est.npcMax <= 0.3 && enc) {
              enc._cccPressure2 = true;
            }
            if (techLevel('pressure') >= 3 && est && est.npc <= 0 && enc && !enc._cccPressure3) {
              est.pc = Math.min(est.pcMax, est.pc + 1);
              est.flash = '压制 · +1';
              spendNpcStamina(1, landed);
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
              addNeed(NEED.satisfaction, 100);
              log('胸部滋养：乳交时满足 +100。');
            }
            if (shotSkill === 'Butt' && nourishLevel('Butt') >= 2) {
              subNeed(NEED.pain, 50);
              log('臀部滋养：臀交时疼痛 −50。');
            }
            if (['Hand', 'Oral', 'Anal', 'Foot', 'Breasts', 'Butt'].indexOf(shotSkill) >= 0) {
              applyPartBuff(shotSkill, 'shot', enc);
            }
            if (landed === 'anus' && nourishLevel('Anal') >= 2) {
              subNeed(NEED.pain, 50);
              log('肛门滋养：疼痛 −50。');
            }
            if (landed && landed !== 'vagina' && landed !== 'anus') {
              triggerBodyTagPhase(profile, 'external', enc);
            }
            if (landed === 'face') {
              var faceLv = nourishLevel('Face');
              if (faceLv >= 1) {
                addNeed(NEED.satisfaction, 20);
                addNeed(NEED.arousal, 10);
              }
              if (faceLv >= 2) enc._cccFaceCost = true;
              if (faceLv >= 3 && enc && !enc._cccFaceL3) {
                enc._cccFaceL3 = true;
                addNeed(NEED.arousal, 10);
              }
              /* 0.19.0：被「精液效果」tag 的男的射到脸 → 滋补袋解锁开关打开（与脸上有没有残留无关）。 */
              var st0 = ensureState();
              if (!st0.nourishBag.unlocked && !st0.nourishArmed && !dreamSlotBusy(st0)) {
                var hasSemenTag = getSpecials(profile).some(function (x) { return x && x.type === 'semen'; });
                if (hasSemenTag) {
                  st0.nourishArmed = true;
                  log('脸上那点精液带着「精液效果」的余温，身体记住了。下一次长睡，它会试着长出来。');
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
            spendNpcStamina(npcStamCost(shotPart || landed), landed);
            fireLoadout('npcCum');
            fireMaleCum(profile, { direct: direct, palate: palateInto > 0 });
          }
        }
        // profile 为 null（无阴茎 / 非男性档案）时不写 deposit：
        // 没有真实 ml 来源，硬记 4 ml 只会制造永远吸不掉的脏数据。
      }

      if (s.awakened || s.awakeningPending) return;
      if (!s.armed) return;
      if (typeof tags === 'function' && tags().includes('chargen')) return;
      if (!t || !t.is_pc) return;
      if (landed !== 'vagina') return;
      if (!t.cum_covering || !t.cum_covering.vagina) return;

      if (dreamSlotBusy(s)) {
        log('第一次实际阴道内射，但已有梦境预约；觉醒梦让路，下次内射再触发。');
        return;
      }
      s.awakeningPending = true;
      s.awakeningSource = 'vaginal';
      log('第一次实际阴道内射；觉醒待触发。');
    } catch (e) {
      console.error('[CCC] onDoCum failed', e);
    }
  }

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

      if (s.awakeningPending && !s.awakened) {
        if (!minutes) return;
        if (minutes < pm) {
          log('睡眠 ' + minutes + ' 分钟，太短（需 ' + pm + '），觉醒梦未触发。');
          return;
        }
        var hasCum = !!(V().pc && V().pc.cum_covering && V().pc.cum_covering.vagina);
        s.dreamPending = hasCum ? 'meal' : 'wet';
        s.dreamHadCum = hasCum;
        log('长睡 ' + minutes + ' 分钟，开始判定：' + (hasCum ? '阴道内有残留' : '无阴道残留') + '。');
        return;
      }

      if (s.nourishArmed && !s.nourishBag.unlocked) {
        if (minutes >= pm) {
          s.dreamPending = 'nourish';
          log('长睡 ' + minutes + ' 分钟，脸上那点热开始往身体里长。');
          return;
        }
        log('睡眠 ' + (minutes || 0) + ' 分钟，不足 ' + pm + '；滋补袋还没长出来。');
        return;
      }
    } catch (e) {
      console.error('[CCC] onSleep failed', e);
    }
  }

  function dreamBodyMeal() {
    return '' +
      '<p>你梦见自己沉进一片温热的水里。</p>' +
      '<p>身体比意识更早醒来。子宫旁边，两侧袋腔缓缓张开，像某种一直被折叠的东西终于被允许呼吸。' +
      '它们没有留下这一发，只是把最后一点热意收进深处，当作醒来的燃料。</p>' +
      '<p>紧接着，一阵热意从下腹涌上来。那点精液被烧成一线暖流，沿着脊背散开。' +
      '你醒来时，小腹还残留着被填满又清空的错觉。</p>' +
      '<p class="ccc-ok">觉醒完成：等级 1。双袋与赏味袋开放，「初袋·赏味」已点亮。</p>';
  }

  function dreamBodyWet() {
    return '' +
      '<p>你梦见自己在没有尽头的夜里被反复追逐、抚摸、填满。</p>' +
      '<p>醒来时，身体还在发烫，床单被弄湿了一小片。可体内什么也没有留下——' +
      '两侧袋腔空空地贴着子宫，像是在等真正的第一口。</p>' +
      '<p class="ccc-warn">觉醒未完成。下一次带着阴道内的精液入睡，才能完成第一餐。</p>';
  }

  function applyFirstMeal() {
    var s = ensureState();
    var pc = V().pc;
    if (!pc || !pc.cum_covering || !pc.cum_covering.vagina) return null;

    var n = cumCount(pc.cum_covering.vagina);
    var raw = pc.cum_covering.vagina;
    var ml = (s.deposits.vagina && s.deposits.vagina.length) ? depositMl('vagina') : cumMl(raw);
    var donor = '未知';
    if (Array.isArray(raw)) {
      donor = raw.filter(function (x, i, a) { return a.indexOf(x) === i; }).join('、') || donor;
    }

    /* 第一餐只作觉醒耗材：不产精华、不入袋、不改变 cap。 */
    delete pc.cum_covering.vagina;
    s.deposits.vagina = [];

    s.awakened = true;
    s.level = 1;
    s.awakeningPending = false;
    s.awakeningSource = null;
    s.firstMeal = true;
    s.skills.firstBagTaste = 1;

    log('第一餐：' + n + ' 次 / ' + ml + ' ml 全部烧作觉醒；不产精华、不入袋。');
    return { n: n, ml: ml, stored: 0, converted: 0, gain: 0, overflow: 0, burned: ml };
  }

  function applyWetDream() {
    var s = ensureState();
    s.wetDreams++;
    s.awakeningPending = true;
    s.level = 0;

    try {
      setup.Needs.increase_need('Arousal', 800);
    } catch (e) {
      try { V().pc.add_arousal(800); } catch (e2) { console.error('[CCC] arousal failed', e2); }
    }
    try { V().pchorny = 1; } catch (e) { }

    log('春梦：觉醒未完成，欲望高涨。');
  }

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
    }
    s.upgradeDream = null;
  }

  function dreamBodyUpgrade() {
    var s = ensureState();
    if (s.upgradeKind === 'cauldron') {
      return '' +
        '<p>你梦见宫腔最深处有一小块地方开始发烫。不是被填满的那种烫，' +
        '更像有什么东西在皮下慢慢沉下去、凝成一个浅浅的凹。</p>' +
        '<p>你伸手按了按小腹，能感觉到那个凹的边缘，一圈一圈，像一只很小的鼎。</p>' +
        '<p class="ccc-ok">升级完成：肉鼎已长成。它会在宫腔里，等着接住下一次的东西。</p>';
    }
    if (s.upgradeKind === 'cap') {
      return '' +
        '<p>你梦见体内的精华被一点点收束，像一颗被重新打磨的核，越缩越亮。</p>' +
        '<p>醒来时，精华上限到了 <b>' + s.essenceCap + '</b>，旧的那点精华已经被烧尽。</p>' +
        '<p class="ccc-ok">升级完成：精华上限提升。</p>';
    }
    return '' +
      '<p>你梦见两侧袋腔被温热的水流重新撑开。先是一阵酸胀，随后是更深、更空的余地。' +
      '之前饮尽的那一袋像被重新铺开，连边缘都变得更宽。</p>' +
      '<p>你醒来时，双袋已经被升级烧空，但单侧容量已经到了 <b>' +
      bagCapOf(s) + ' ml</b>。</p>' +
      '<p class="ccc-ok">升级完成：袋腔容量提升，双袋清空。</p>';
  }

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

  function dreamBodyNourish() {
    return '' +
      '<p>你梦见脸上的那点精液没有干，反而沿着皮肤往下渗。它没有进嘴，也没有进袋，' +
      '而是在子宫上方停住，像一颗被体温焐热的种子。</p>' +
      '<p>醒来时，小腹上方多了一个空着的小袋。它不属于储精，也不属于赏味——' +
      '它只等着被精液填满，再把那点热送回身上的某个部位。</p>' +
      '<p class="ccc-ok">新器官：滋补袋。初始 10 ml / 3 槽。' +
      '在器官页把储精袋里的精液转进去，再点部位 L4+ 的「滋养」。</p>';
  }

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
        if (!meal) log('第一餐：阴道里已经没有残留，觉醒保留，下次再试。');
        body.innerHTML = meal ? dreamBodyMeal() : dreamBodyWet();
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

  function entryKey(kind, name) { return kind + ':' + name; }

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

  function allEntryKeys() {
    var keys = [];
    BASE_FLAVORS.concat(COMPOSITE_FLAVORS).forEach(function (f) { keys.push(entryKey('flavor', f.name)); });
    SPECIAL_TAGS.forEach(function (t) { keys.push(entryKey(t.type, t.name)); });
    return keys;
  }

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

  function unlockSenses() {
    var s = ensureState();
    ['senseCapacity', 'senseFlavor', 'senseBody', 'senseSemen', 'senseSpecial'].forEach(function (id) { s.skills[id] = 1; });
    s.skills.taste = 1;
    log('测试：已解锁容量/风味/体质/精液感知 + 魅魔品鉴。');
  }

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

  function testSnapshot() {
    var v = V();
    return {
      s: JSON.parse(JSON.stringify(ensureState())),
      needs: JSON.parse(JSON.stringify(v.pcneeds || {})),
      encounter: v.encounter,
      cum: v.pc && v.pc.cum_covering ? JSON.parse(JSON.stringify(v.pc.cum_covering)) : {}
    };
  }

  function testRestore(snap) {
    var v = V();
    v.ccc = snap.s;
    v.pcneeds = snap.needs;
    v.encounter = snap.encounter;
    if (v.pc) v.pc.cum_covering = snap.cum;
  }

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

  function testAfterglow() {
    var s = ensureState();
    s.afterglowUntil = 0;
    applyMaleTag('余韵烙印');
    return { ok: s.afterglowUntil > gameHours(), detail: '余韵到 ' + s.afterglowUntil + '，当前 ' + gameHours() };
  }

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

  function runOneSpecialTest(id) {
    var map = {
      direct: testDirect, overflow: testOverflow, gift: testGift, afterglow: testAfterglow
    };
    var names = { direct: '深宫直送', overflow: '溢满反哺', gift: '绝顶贡礼', afterglow: '余韵烙印' };
    if (map[id]) testRun(names[id], map[id]);
  }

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
      s.essence = Math.max(Number(s.essence) || 0, 100);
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
    btn('精华 +50', function () { s.essence = round1((Number(s.essence) || 0) + 50); s.essenceSeen = true; log('调试：精华 +50。'); });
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
        (Number(s.lastOvaryGain) || 0).toFixed(1) + '。');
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
    btn('重置为种子帖', function () {
      s.find.posts = [];
      findEnsurePosts(s);
      s._findPost = null;
      s._findCompose = false;
      log('调试：帖子已重置为开局种子。');
    });
    btn('清空帖子', function () {
      s.find.posts = [];
      s._findPost = null;
      s._findCompose = false;
      log('调试：帖子已清空。');
    });
    btn('生成求屌帖（含男女评）', function () {
      var names = maleNpcNames();
      if (!names.length) { log('调试：没有可用男 NPC。'); return; }
      var target = names[0];
      var items = buildAskItems(s, target, null);
      var p = {
        id: 'dbg' + Date.now(), type: '求屌', author: '调试',
        title: '调试：求屌帖（' + target + '）', body: '调试用帖子', comments: []
      };
      items.forEach(function (x) { if (x.c) p.comments.push(x.c); });
      s.find.posts.unshift(p);
      s._findPost = p.id;
      log('调试：已生成求屌帖，评论 ' + p.comments.length + ' 条。');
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

  S._panelTab = 'storage';
  S._guideTab = 'overview';
  S._organFocus = null;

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

  var ABSORB_BODY_LOCS = ['face', 'breasts', 'chest', 'stomach', 'thigh', 'back', 'crotch', 'butt', 'foot', 'penis', 'body'];
  function isBodyLoc(loc) {
    return ABSORB_BODY_LOCS.indexOf(loc) >= 0;
  }

  function isAbsorbableLoc(loc) {
    return loc === 'vagina' || loc === 'anus' || loc === 'mouth' || isBodyLoc(loc);
  }

  function canAbsorb(s, loc) {
    if (loc === 'vagina') return true;
    if (loc === 'anus') return !!s.unlocks.anal;
    if (loc === 'mouth') return !!s.unlocks.swallow;
    if (isBodyLoc(loc)) return !!s.unlocks.body;
    return false;
  }

  /* 四级吸收：2/3/4 级用精华解锁；花费 5/10/20，cap 门槛 10/20/40。 */
  function absorbUnlockCost(level) {
    var base = level === 2 ? 5 : level === 3 ? 10 : level === 4 ? 20 : 0;
    return Math.max(1, base - nourishAbsorbDiscount());
  }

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

  function absorbLockLabel(loc) {
    if (loc === 'anus') return '未解锁：等级 2（' + absorbUnlockCost(2) + ' 精华 / cap 10）';
    if (loc === 'mouth') return '未解锁：等级 3（' + absorbUnlockCost(3) + ' 精华 / cap 20）';
    if (isBodyLoc(loc)) return '未解锁：等级 4（' + absorbUnlockCost(4) + ' 精华 / cap 40）';
    return '不可吸收';
  }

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
        '<div class="ccc-sub">完成第一餐后开放面板功能。</div>';
    root.appendChild(head);

    var tabs = document.createElement('div');
    tabs.className = 'ccc-tabs';
    /* 0.64.0：图鉴移到手机 app。各页按进度解锁：
     *   器官总览 —— 一直有
     *   技能 / 主动 —— 拿到第一个精华后一起开
     *   滋养 —— 长出滋补袋后开
     *   赋相 / 炼丹 —— 解锁肉鼎后开
     */
    var tabList = [['storage', '器官总览']];
    if (s.essenceSeen || (Number(s.essence) || 0) >= 1) {
      tabList.push(['skills', '技能']);
      tabList.push(['active', '主动']);
    }
    if (s.nourishBag && s.nourishBag.unlocked) tabList.push(['nourish', '滋养']);
    if (s.cauldron && s.cauldron.unlocked) {
      tabList.push(['loadout', '赋相']);
      tabList.push(['alchemy', '说明']);
    }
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
    else if (S._panelTab === 'nourish') renderNourishPage(content, s);
    else if (S._panelTab === 'skills') renderSkillsPage(content, s);
    else if (S._panelTab === 'loadout') renderLoadoutPage(content, s);
    else if (S._panelTab === 'alchemy') renderGuidePage(content, s);
    else renderStoragePage(content, s);

    var closeRow = document.createElement('div');
    closeRow.className = 'ccc-close-row';
    closeRow.appendChild(makeButton('关闭', function () { Dialog.close(); }));
    root.appendChild(closeRow);

  }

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

  function flavorDef(name) {
    return FLAVORS.filter(function (f) { return f.name === name; })[0] || null;
  }
  function isCompositeFlavor(name) {
    /* 0.17.0：复合风味机制已删除。 */
    return false;
  }
  function tagDef(name) {
    return SPECIAL_TAGS.filter(function (x) { return x.name === name; })[0] || null;
  }
  function flavorColor(name) {
    // SVG fill 只认纯色；复合味用主味的颜色
    var f = flavorDef(name);
    var key = f && Array.isArray(f.parts) && f.parts.length ? f.parts[0] : name;
    var d = flavorDef(key);
    return (d && d.color) || '#8f8290';
  }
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
  function flavorLiquidColors(name) {
    var f = flavorDef(name);
    var key = f && Array.isArray(f.parts) && f.parts.length ? f.parts[0] : name;
    var pair = LIQUID_FLAVOR[key];
    if (pair) return pair;
    var base = flavorColor(name);
    return [base, '#f3e3ef'];
  }
  function flavorBackground(name) {
    // HTML 元素可以用渐变色块
    var f = flavorDef(name);
    if (f && Array.isArray(f.parts) && f.parts.length >= 2) {
      return 'linear-gradient(135deg, ' + flavorColor(f.parts[0]) + ' 0 50%, ' +
        flavorColor(f.parts[1]) + ' 50% 100%)';
    }
    return flavorColor(name);
  }
  function bodyRingColor(name) {
    var d = tagDef(name);
    return (d && d.ring) || '#f5d76e';
  }
  function semenRingColor(name) {
    var d = tagDef(name);
    return (d && d.ring) || '#ff8fd8';
  }
  function tagBorderStyle(name) {
    var d = tagDef(name);
    return d && d.dash ? 'dashed' : 'solid';
  }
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

  function specialDesc(name) {
    return tagEffectText(name);
  }

  function tagPcComment(name) {
    var t = tagDef(name);
    if (t && t.pcComment) return t.pcComment;
    var f = flavorDef(name);
    return (f && f.pcComment) || '';
  }

  function bodyClass(name) {
    var d = tagDef(name);
    return (d && d.cls) || 'body-direct';
  }

  function semenClass(name) {
    var d = tagDef(name);
    return (d && d.cls) || '';
  }

  /* ================= 图鉴 / codex =================
   * 三个分类共用一套记录结构：
   *   s.codex.flavor[name] = { n: 遭遇次数, day: 首次发现日, tasted: 是否品尝过 }
   *   s.codex.body[name]   = { n, day }
   *   s.codex.semen[name]  = { n, day }
   *
   * 解锁规则（重要，别随手改）：
   *   风味  —— 「风味感知」闻到，或直接品尝（品尝会置 tasted）；
   *   体质 / 精液效果 —— 必须分别学会「体质感知」「精液感知」，否则不进图鉴。
   * 也就是说图鉴是**玩家真的感知到的东西**，不是 mod 内部数据表。
   */
  var CODEX_CATS = [
    { id: 'flavor', label: '风味' },
    { id: 'body', label: '体质' },
    { id: 'semen', label: '精液效果' }
  ];

  /* 0.49.0：女性图鉴。三条都和男性分开放：
   *   open: true  = 没有获得途径，所以直接可见、不参与「已收录」进度；
   *   list        = 独立 tag 池，不会漏进男性生成。 */
  var NECTAR_CODEX_CATS = [
    { id: 'nectarFlavor', label: '风味', open: true, list: NECTAR_FLAVORS },
    { id: 'nectarBody', label: '体质', open: true, list: NECTAR_BODY },
    { id: 'nectarFx', label: '爱液效果', open: true, list: NECTAR_FX }
  ];

  /* 0.57.0：特殊图鉴。
   * 图鉴本来是三块：男方（风味 / 体质 / 精液效果）、女方（风味 / 体质 / 爱液效果），
   * 现在多一块「特殊」，内部再分两类：特殊精液 / 特殊爱液。
   * 和 tag 图鉴完全分开——记的是「你见过哪种液体」，不是 tag：
   *   - 不进 s.codex，不占男性 / 女性的 tag 收录进度，永远可见；
   *   - 一条 = 一种材质（外观 + 来源 + 现状），点开看大样。 */
  var SPECIAL_CODEX_CATS = [
    { id: 'specialSemen', label: '特殊精液' },
    { id: 'specialNectar', label: '特殊爱液' },
    { id: 'specialBody', label: '特殊体质' }
  ];

  /* 0.62.0：丹方图鉴。
   * 结构是「种类 → 女用 / 男用 → 全部条目」三层：
   *   种类：现在只有 tag 丹，以后会有别的（代码里已经按 kind 分开）；
   *   女用 / 男用：只是视觉分栏；
   *   全部条目：像别的图鉴一样**提前排好**，没解锁的显示 ？？？，不能隐藏。 */
  var PILL_KINDS = [
    { id: 'tag', label: 'tag 丹', note: '带一个 tag 的丹药（目前只有这一种）' }
  ];

  var DANFANG_USES = [
    { id: 'female', label: '女用' },
    { id: 'male', label: '男用' }
  ];

  /* 某种丹药 × 某一侧 的完整目录（含未解锁） */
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

  function findBlueprint(s, kind, use, cat, name) {
    return (s.blueprints || []).filter(function (b) {
      return (b.kind || 'tag') === kind && (b.use || pillUse(b.cat)) === use &&
        b.cat === cat && b.name === name;
    })[0] || null;
  }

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
      state: '包容一切，直到此刻，你才明白自己究竟为了什么而活着。'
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
      state: '几乎不会被玩烂的躯体，你可以尽情享受了。'
    }
  ];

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

  function markSuccubusLoadout(s) {
    s = s || ensureState();
    if (!s.specialSeen) s.specialSeen = {};
    if (((s.loadout && s.loadout.body) || []).length >= 2) s.specialSeen.succubusBody = true;
    if (((s.loadout && s.loadout.fx) || []).length >= 2) s.specialSeen.succubusNectar = true;
  }

  function liquidList(catId) {
    if (!catId) return LIQUID_CODEX.slice();
    return LIQUID_CODEX.filter(function (x) { return x.cat === catId; });
  }

  /* 液体图鉴的小样画法（和器官图里的材质一一对应）。
   * 走 CSS + inline style，不建 svg，省得在 headless 里多一套命名空间。 */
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

  function codexStore(s) {
    s = s || ensureState();
    if (!s.codex || typeof s.codex !== 'object') s.codex = {};
    CODEX_CATS.concat(NECTAR_CODEX_CATS).forEach(function (c) {
      if (!s.codex[c.id] || typeof s.codex[c.id] !== 'object') s.codex[c.id] = {};
    });
    return s.codex;
  }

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

  function codexRecord(catId, name) {
    var store = codexStore();
    return (store[catId] && store[catId][name]) || null;
  }

  /* 记一次「接触到」。返回 true 表示这次是新解锁。 */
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
    // 智力滋养 I：每次收录额外 +1 计数。
    if (s.nourish && s.nourish.Intellectual >= 1) rec.n = (rec.n || 1) + 1;
    if (opts.tasted) rec.tasted = true;
    if (isNew && !opts.silent) log('图鉴解锁：' + name + '。');
    return isNew;
  }

  /* 从储精袋 / deposit / 赏味袋条目里记事。
   * 注意：entry 里的 specials 是**名字**数组，不是 tag 对象。 */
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

  function codexProgress(catId) {
    var store = codexStore();
    var list = codexList(catId);
    var known = list.filter(function (x) { return !!store[catId][x.name]; }).length;
    return { known: known, total: list.length };
  }

  function codexTotalProgress() {
    var known = 0, total = 0;
    CODEX_CATS.forEach(function (c) {
      var p = codexProgress(c.id);
      known += p.known;
      total += p.total;
    });
    return { known: known, total: total };
  }

  /* 调试 / 测试用：强行收录。cats 省略表示三个分类全收。 */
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

  function codexClear() {
    var s = ensureState();
    s.codex = { flavor: {}, body: {}, semen: {} };
    log('调试：图鉴已清空。');
  }

  /* legacy: 旧扇形图配色；扇形图已移除，仅作配色参考。 */
  var DONUT_COLORS = ['#ff7fbf', '#c77dff', '#7aa2ff', '#ffb86b', '#7fe0c3', '#ff6b6b', '#b0a0ff', '#f5d76e'];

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

  function routeSummary(routes) {
    var parts = [];
    Object.keys(routes || {}).forEach(function (r) {
      if (routes[r] > 0) parts.push(locLabel(r) + ' ' + (Math.round(routes[r] * 10) / 10) + ' ml');
    });
    return parts.join(' / ') || '未知来源';
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  /* ================= 体内器官图（0.8.11 · P1） =================
   * v15 定稿几何；viewBox 裁到内容 ±8（原画布 490×440 留白太多且偏左）。
   * P1 只做三件事：静态器官 / 储精袋液面（前 2 来源 + 其他）/ 体质描边。
   * 精华辉光、赏味袋液面、白糊、点击留到 P2/P3。
   * 路径坐标保持 v15 原坐标；改几何时只改 ORGAN。
   */
  var organSeq = 0;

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

  /* 滋补袋：12 边、中心 (180,162)；两根管子沿宫腔上角平分线（36.4°）接入 */
  var NOURISH_BAG = 'M168.5,139.5 L191.5,139.5 L195.4,146.5 L199,155 L199,169 L195.4,177.5 L191.5,184.5 L168.5,184.5 L164.6,177.5 L161,169 L161,155 L164.6,146.5 Z';
  var NOURISH_TUBE_L = 'M134,124 L166.55,148';
  var NOURISH_TUBE_R = 'M226,124 L193.45,148';
  /* 0.53.0：肉鼎长成后，两根管子各向内收 8.3°，与肉鼎管对称（28.11°）。 */
  /* 0.53.0：肉鼎长成后，两根管子各向内收 8.3°（回到 19:13 那版） */
  var NOURISH_TUBE_L_CAUL = 'M134,124 L167.24,141.76';
  var NOURISH_TUBE_R_CAUL = 'M226,124 L192.76,141.76';
  /* 0.63.0 肉鼎接管（左管，右管镜像）：从滋补袋管缺口到三角左斜边 */
  var CAUL_TUBE_D = 'M156.9,136.5 L156.9,168.87 A6 6 0 0 0 157.31,171.05 L161.56,181.88 A6 6 0 0 0 162.84,183.86 L178,199.5';
  var CAUL_TUBE_D_R = 'M203.1,136.5 L203.1,168.87 A6 6 0 0 0 202.69,171.05 L198.44,181.88 A6 6 0 0 0 197.16,183.86 L182,199.5';
  var GOLD_CAUL_D = 'M134,124 L154.65,144.22 Q158.1,147.61 158.1,161 L158.1,169 Q160.6,175.6 163.6,178.6 L168.5,184.5 L171.9,186.6';
  var GOLD_CAUL_D_R = 'M226,124 L205.35,144.22 Q201.9,147.61 201.9,161 L201.9,169 Q199.4,175.6 196.4,178.6 L191.5,184.5 L188.1,186.6';
  var NOURISH_BAG_TOP = 139.5, NOURISH_BAG_BOT = 184.5;

  /* 0.72.0：宫颈口 → 阴道 = 主角爱液存放地（点击 + 0.75 光脉） */
  var PC_NECTAR_REGION = 'M168,232 L192,232 L192,278 L200,326 L180,336 L160,326 L164,278 Z';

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

  var OV_PART = {
    2: [[34,146],[60,142],[40,188],[64,180]],
    3: [[30,140],[38,158],[58,136],[64,154],[46,128],[54,190],[32,176],[70,168]],
    4: [[24,150],[30,134],[38,162],[50,126],[58,138],[64,156],[44,118],[68,144],[36,172],[54,170],[28,186],[72,186]]
  };

  function ovaryLevelOf(s) {
    var cap = Math.max(1, Number(s.essenceCap) || 1);
    var r = (Number(s.essence) || 0) / cap;
    if (r <= 0) return 0;
    if (r < 0.3) return 1;
    if (r < 0.6) return 2;
    if (r < 0.8) return 3;
    return 4;
  }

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

  /* 0.75.10：转出 / 品尝必须按「组」匹配，不能只按 donor 名。
   * 同一个人身上 tag 组合不同的两份是两组，只操作被点开的那一组。 */
  function entryMatchesGroup(e, donor, groupKey) {
    if (groupKey) return entryGroupKey(e) === groupKey;
    if (!donor) return true;
    return (e.donor || '未知') === donor;
  }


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

  function bagBlocksSide(s, side) {
    return groupDonors(s.bags[side].donors || []);
  }

  function bindClick(el, fn) {
    if (!el) return;
    if (el.addEventListener) el.addEventListener('click', fn);
    else el.onclick = fn;
  }

  function addLiquidGradient(defs, id, flavor) {
    var pair = flavorLiquidColors(flavor);
    var grad = svgEl('linearGradient', { id: id, x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.appendChild(svgEl('stop', { offset: '0', 'stop-color': pair[1] }));
    grad.appendChild(svgEl('stop', { offset: '.52', 'stop-color': pair[0] }));
    grad.appendChild(svgEl('stop', { offset: '1', 'stop-color': pair[0] }));
    defs.appendChild(grad);
    return 'url(#' + id + ')';
  }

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

  /* 0.75.9：混合类别固定视觉 —— body ≥2 用彩色光斑，semen ≥2 用彩色星屑。
   * 两者都按容器形状 ∩ 液体块裁剪，按网格均匀撒点。 */
  function mixedBodyTags(b) { return (b && b.bodyTags) || []; }
  function mixedSemenTags(b) { return (b && b.semenTags) || []; }

  function mixedRnd(seed) {
    var x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  function mixedPalette(flavor) {
    var pair = flavorLiquidColors(flavor);
    return [pair[0], pair[1], '#ffd27a', '#ff9ec4', '#8fe3ff'];
  }

  function mixedClipRect(defs, uid, x0, x1, y, h) {
    var id = uid + '-mixclip';
    var clip = svgEl('clipPath', { id: id });
    clip.appendChild(svgEl('rect', {
      x: Math.min(x0, x1), y: y, width: Math.abs(x1 - x0), height: Math.max(0.1, h)
    }));
    defs.appendChild(clip);
    return 'url(#' + id + ')';
  }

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

  /* 0.64.0：爱液渐变色 —— 和图鉴 liquidSwatch 的 tone='glass' / 'pc' 完全一致 */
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

  /* ===== 滋补袋（0.18.0 落地） =====
   * 位置：宫腔正中，中心 (180,162)，12 边、宽 38 / 高 45。
   * 管子：从宫腔上壁两个内角沿角平分线（36.4°）直插进囊体。
   * 液体：沿用储精袋规则——每个 donor 一块、从囊底按 ml 往上堆、clip 在囊形内；
   *       每 ml 像素高 = 45 / 当前容量（10/15/20），容量升级后同一块会变矮。
   * 未解锁：只画虚线轮廓。
   * 有部位 buff：管内出现 1px 射线（从囊侧射向宫角），用 animateMotion 循环。
   */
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


  /* 伞：与卵巢上边平行、留 gap 空隙；返回顶点和两条边的端点 */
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

  /* 把路径最后一个坐标点替换成 apex */
  function pathEndTo(d, apex) {
    return String(d || '').replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(\s*)$/, function (m, x, y, tail) {
      return apex[0].toFixed(2) + ',' + apex[1].toFixed(2) + tail;
    });
  }

  /* ===== 持续 tag 生效特效（0.22.0） ===== */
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

  var fxSeq = 0;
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

  function activeTagLocations(s) {
    var out = { bagL: [], bagR: [], taste: [], ovL: [], ovR: [], nbag: [] };
    collectStoredTagCandidates(s).forEach(function (c) {
      if (c.where && out[c.where]) out[c.where].push(c.name);
    });
    return out;
  }

  function buildOrganV2(s, onSelect) {
    var stage = Math.max(1, Math.min(3, Number(s.bagStage) || 1));
    var geom = ORGAN_STAGE[stage];
    var wrap = document.createElement('div');
    wrap.className = 'ccc-organ-wrap';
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

    /* 袋底 + 独立液面 */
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

  /* ===== 器官侧视图（0.21.0） ===== */
  function ratioQuote(pct) {
    if (pct >= 99.95) return '整袋只有他一个人。满到袋口发酸，全是他的味道。';
    if (pct >= 50) return '袋里大半都是他。稍微一动，里面晃的都是他留下的。';
    if (pct >= 20) return '袋里有一部分是他的，混在别人中间，也分得出来。';
    if (pct >= 10) return '他的精液只占了小半角，可你偏偏记得那一点。';
    return '袋里几乎没剩下他的东西，薄薄一层，连味道都淡。';
  }

  function sideTag(text, cls) {
    var t = document.createElement('span');
    t.className = 'ccc-side-tag' + (cls ? ' ' + cls : '');
    t.textContent = text;
    return t;
  }

  /* 0.76.0：宫腔侧栏 —— 丹药卡片（名字 + 数量 + 包装 / 使用） */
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

  /* 0.70.0：宫腔 · 肉鼎卡整页移除；宫腔转入 / 倒掉搬到肉鼎面板。
   * 旧的 renderNectarCard / appendRefineRows 一并删除。 */

  /* ===== 0.54.0：赋相页 ===== */
  /* ===== 0.64.0：赋相页 =====
   * 每个 tag 一张卡片；点卡片弹说明 + 「装上 / 卸下」。
   */
  var LOADOUT_SLOTS = { flavor: 1, body: Infinity, fx: Infinity };
  var LOADOUT_CATS = ['flavor', 'body', 'fx'];

  function loadoutUsed(s, cat) {
    if (cat === 'flavor') return s.loadout.flavor ? 1 : 0;
    return (s.loadout[cat] || []).length;
  }
  function loadoutList(s, cat) {
    if (cat === 'flavor') return s.loadout.flavor ? [s.loadout.flavor] : [];
    return (s.loadout[cat] || []).slice();
  }

  /* tag 的效果说明（找不到就空串） */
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
    if (!any) right.appendChild(makeNote('还没有学会任何 tag。炼化学 tag，或者吃对应的丹药。'));

    cols.appendChild(left);
    cols.appendChild(right);
    card.appendChild(cols);
    root.appendChild(card);
  }

  /* ===== 0.58.0：炼丹页 =====
   * 0.59.0：丹药出厂就分「女用 / 男用」两栏 ——
   *   女用 = 风味 / 体质 / 爱液效果（主角能吃，也能喂女性 NPC）
   *   男用 = 精液效果（主角吃不了，只能给男性 NPC）
   * 配方只有三种液体，比例自己调。 */

  /* ===== 0.69.0：说明页（原「炼丹」tab） =====
   * 0.76.0：删掉「丹药 · 丹方」整节；丹药改用宫腔小窗，效果看图鉴。 */
  var GUIDE_TABS = [
    { id: 'overview', label: '总览' },
    { id: 'organs', label: '器官' },
    { id: 'essence', label: '精华 · 吸收' },
    { id: 'skills', label: '技能 · 主动' },
    { id: 'nourish', label: '滋养 · 感知' },
    { id: 'cauldron', label: '肉鼎' },
    { id: 'loadout', label: '赋相' }
  ];

  function renderGuidePage(root, s) {
    var head = document.createElement('div');
    head.className = 'ccc-card';
    head.appendChild(makeHeader('说明'));
    head.appendChild(makeNote('魅魔面板的玩法与机制。点下面的按钮切换章节。'));
    root.appendChild(head);

    if (!GUIDE_TABS.some(function (t) { return t.id === S._guideTab; })) S._guideTab = 'overview';
    var tabs = document.createElement('div');
    tabs.className = 'ccc-tabs ccc-guide-tabs';
    GUIDE_TABS.forEach(function (t) {
      var b = makeButton(t.label, function () {
        S._guideTab = t.id;
        refreshPanel();
      }, 'guide:' + t.id);
      b.className = 'ccc-tab' + (S._guideTab === t.id ? ' ccc-tab-active' : '');
      tabs.appendChild(b);
    });
    root.appendChild(tabs);

    var card = document.createElement('div');
    card.className = 'ccc-card';
    renderGuideSection(card, S._guideTab, s);
    root.appendChild(card);
  }

  function renderGuideSection(card, id, s) {
    if (id === 'overview') {
      card.appendChild(makeHeader('这是什么'));
      card.appendChild(makeNote('你扮演一个「能囤、能炼、能装」的身体：' +
        '把别人的精液 / 爱液收进不同器官，用肉鼎炼成 tag，再装到身上。'));
      card.appendChild(makeHeader('资源怎么流'));
      card.appendChild(makeNote('· 男 NPC 射精 → 储精袋（左 / 右）。'));
      card.appendChild(makeNote('· 女 NPC 高潮 → 体表爱液（1 小时内吸收进肉鼎）。'));
      card.appendChild(makeNote('· 主角爱液 → 宫颈—阴道（每 ' + NECTAR_RECOVER_HOURS + ' 小时 +' +
        NECTAR_RECOVER_MIN + '~' + NECTAR_RECOVER_MAX + ' ml）。'));
      card.appendChild(makeNote('· 卵巢把精液慢慢转成精华（每侧 1 ml/小时，1:1）。'));
      card.appendChild(makeNote('· 肉鼎把三路液体炼成 tag / 丹药。'));
      card.appendChild(makeHeader('四个动作'));
      card.appendChild(makeNote('囤：储精袋 / 赏味袋 / 卵巢 / 滋补袋。'));
      card.appendChild(makeNote('炼：肉鼎炼化（学 tag）与炼丹（出丹药）。'));
      card.appendChild(makeNote('装：赋相页把学会的 tag 装上，才生效。'));
      card.appendChild(makeNote('用：吸收残留 / 品尝 / 服用或赠予丹药。'));
      card.appendChild(makeHeader('面板页'));
      card.appendChild(makeNote('器官总览 / 技能 / 主动 / 滋养 / 赋相 / 说明（本页）。' +
        '本页只讲规则，具体操作在各页和器官图的小窗里。'));
    } else if (id === 'organs') {
      card.appendChild(makeHeader('器官图怎么点'));
      card.appendChild(makeNote('点器官任意位置 → 局部放大 + 下方展开「竖管 + 来源行 + 连线」。' +
        '点来源行 → 弹小窗看这一份的详情和可用操作。器官里的液体只做视觉，不拦点击。'));
      card.appendChild(makeHeader('储精袋（左 / 右）'));
      card.appendChild(makeNote('容量 ' + BAG_CAPS.join(' / ') + ' ml（袋阶段 1 / 2 / 3，左右同步）。'));
      card.appendChild(makeNote('小窗：转入左 / 右储精袋、转入赏味袋、转入左 / 右卵巢、转入滋补袋、转入肉鼎。'));
      card.appendChild(makeNote('转入按钮后面带（5）：▲ / ▼ 调 1 ml，点数字可直接输入。'));
      card.appendChild(makeHeader('赏味袋'));
      card.appendChild(makeNote('容量 10 → 20 ml（技能树两个扩容节点）。只品尝，不直接转精华。'));
      card.appendChild(makeNote('小窗：品尝（1 ml）/ 全部转出。'));
      card.appendChild(makeHeader('卵巢（左 / 右）'));
      card.appendChild(makeNote('每侧 ' + ovaryCapOf(s) + ' ml；每侧 1 ml/小时，1:1 转精华。'));
      card.appendChild(makeNote('只查看，不提供转出。'));
      card.appendChild(makeHeader('滋补袋'));
      card.appendChild(makeNote('容量 10 → 20 ml，槽位 3 → 5；任何精液都能放进滋补袋，也都能用来做部位滋养。'));
      card.appendChild(makeNote('小窗：滋补（L4+ 部位，1 ml/次）/ 全部转出。'));
      card.appendChild(makeHeader('宫腔（U）'));
      card.appendChild(makeNote('深处，只把精华的亮度映在卵巢上，不单独互动。'));
      card.appendChild(makeHeader('宫颈—阴道（主角爱液）'));
      card.appendChild(makeNote('主角爱液的存放地：宫颈口到阴道之间。上限 ' + s.pcNectar.cap +
        ' ml；每 ' + NECTAR_RECOVER_HOURS + ' 小时 +' + NECTAR_RECOVER_MIN + '~' +
        NECTAR_RECOVER_MAX + ' ml。'));
      card.appendChild(makeNote('这一段按存量分 4 档光脉（2 / 4 / 6 / 9 条细光线）；点它打开侧栏（只有主角爱液一行），' +
        '点来源行可以「转入肉鼎」。'));
      card.appendChild(makeNote('体表爱液在「可吸收液体」里处理。'));
      card.appendChild(makeHeader('肉鼎'));
      card.appendChild(makeNote('容量 ' + CAULDRON_CAP + ' ml；三路进料（主角 / 她的 / 男方）。' +
        '点来源行看这一份的详情；炼化用下面的「尝试炼化」。'));
    } else if (id === 'essence') {
      card.appendChild(makeHeader('精华'));
      card.appendChild(makeNote('上限阶梯 10 / 20 / 40 / 60 / 80 / 100。' +
        '升级要精华满 + 双袋满 + 达到对应袋阶段。'));
      card.appendChild(makeNote('来源：卵巢转化（每侧 1 ml/小时，1:1）、部分 tag 与事件。'));
      card.appendChild(makeHeader('可吸收液体'));
      card.appendChild(makeNote('原版残留（阴道 / 肛门 / 口腔 / 体表）和体表爱液都在这一张卡里。'));
      card.appendChild(makeNote('只有一个「吸收」按钮：自动挑空位大的袋，装不下的部分留在原处。'));
      card.appendChild(makeNote('体表爱液在她高潮后 ' + NECTAR_DRY_HOURS + ' 小时内有效，' +
        '「吸收」进肉鼎的她的爱液一路。'));
      card.appendChild(makeHeader('吸收等级'));
      card.appendChild(makeNote('L2 肛门：' + absorbUnlockCost(2) + ' 精华，cap 10。'));
      card.appendChild(makeNote('L3 口腔：' + absorbUnlockCost(3) + ' 精华，cap 20。'));
      card.appendChild(makeNote('L4 体表：' + absorbUnlockCost(4) + ' 精华，cap 40。'));
    } else if (id === 'skills') {
      card.appendChild(makeHeader('技能页'));
      card.appendChild(makeNote('五系技能树：扩张 / 精华 / 吸收 / 感官 / 技巧战斗。' +
        '点方块看前置、成本、当前等级；升级花精华。'));
      card.appendChild(makeNote('精华上限阶梯 10 / 20 / 40 / 60 / 80 / 100；' +
        '升级要精华满 + 双袋满 + 达到对应袋阶段。'));
      card.appendChild(makeNote('吸收等级（肛门 / 口腔 / 体表）也在这里解锁：' +
        absorbUnlockCost(2) + ' / ' + absorbUnlockCost(3) + ' / ' + absorbUnlockCost(4) +
        ' 精华，cap 门槛 10 / 20 / 40。'));
      card.appendChild(makeNote('感知（风味 / 体质 / 精液）的预约入口也在这里。'));
      card.appendChild(makeHeader('主动页'));
      card.appendChild(makeNote('精华条 + 当前性欲；消耗精华的主动技能暂时没有，先占位。'));
      card.appendChild(makeNote('袋升级 / 精华上限 / 感知预约这些「等长睡」的状态，也在这里看。'));
      card.appendChild(makeNote('图鉴在手机 app 里，不在面板。'));
    } else if (id === 'nourish') {
      card.appendChild(makeHeader('滋养'));
      card.appendChild(makeNote('17 项 × 5 级：部位 9 / 身体 3 / 学识 3 / 技艺 2。'));
      card.appendChild(makeNote('每级消耗双袋精液 ' + NOURISH_COSTS.join(' / ') + ' ml。'));
      card.appendChild(makeNote('1–3 级给数值效果；4–5 级只做「专精」与进度。'));
      card.appendChild(makeNote('部位 L4+ 可以「部位滋养」：1 ml 一次，限时 buff。' +
        '入口在器官图 → 滋补袋 → 来源小窗 → 滋补。'));
      card.appendChild(makeHeader('感知'));
      card.appendChild(makeNote('容量感知免费，解锁魅魔手记与容量信息。'));
      card.appendChild(makeNote('风味 ' + PERCEPTION_SKILLS.senseFlavor.cost + ' / 体质 ' +
        PERCEPTION_SKILLS.senseBody.cost + ' / 精液 ' + PERCEPTION_SKILLS.senseSemen.cost +
        ' / 认证官 ' + PERCEPTION_SKILLS.certifier.cost + ' 精华。'));
      card.appendChild(makeNote('点击扣精华并预约感知梦；长睡 ≥' + nourishDreamMinutes() + ' 分钟触发。'));
      card.appendChild(makeNote('同一时间只能有一个梦境（袋 / cap / 感知 / 觉醒 / 滋补袋）。'));
      card.appendChild(makeNote('梦优先级：感知 > 升级 > 觉醒 > 滋补袋。'));
    } else if (id === 'cauldron') {
      card.appendChild(makeHeader('三路进料'));
      card.appendChild(makeNote('容量 ' + CAULDRON_CAP + ' ml：主角爱液（宫颈—阴道转入）/ 她的爱液（体表吸收）/ ' +
        '男方精液（储精袋小窗「转入肉鼎」）。'));
      card.appendChild(makeHeader('炼化'));
      card.appendChild(makeNote('一条线 1:1：同一线只能有一组 tag，目标液正好 ' + REFINE_EACH +
        ' ml + 主角正好 ' + REFINE_EACH + ' ml；另一条线不能有普通液体。'));
      card.appendChild(makeNote('时长 = ' + REFINE_HOURS_PER_TAG + ' 小时 × 这条线还没学的 tag 数。'));
      card.appendChild(makeNote('目标：她的 / 他的风味、体质、爱液效果 / 精液效果。'));
      card.appendChild(makeHeader('炼丹'));
      card.appendChild(makeNote('同一线一组 tag：正好 ' + PILL_SOURCE_ML + ' ml + 主角正好 ' +
        PILL_OWN_ML + ' ml → ' + ALCHEMY_HOURS_TAG + ' 小时 → 1–4 颗丹药；另一条线不能有普通液体。'));
      card.appendChild(makeNote('aux 辅助液体不算普通液体，允许存在，只做修正。'));
      card.appendChild(makeHeader('开炉 / 收取'));
      card.appendChild(makeNote('点「尝试炼化 / 尝试炼丹」只记成本，不扣内容物。'));
      card.appendChild(makeNote('完成 → 成果待收取；点「收取成果」才扣料并发奖励。' +
        '料不够会提示先补上，成果保留。'));
      card.appendChild(makeNote('炼制中：竖管和来源行被遮罩盖住，显示进度条和剩余时间；来源行点不到。'));
      card.appendChild(makeNote('条件不够也能点，会走「假炼制」：1–8 小时，到点失败并清空（失败消耗）。'));
    } else if (id === 'loadout') {
      card.appendChild(makeHeader('赋相'));
      card.appendChild(makeNote('槽位：风味 1；体质 / 爱液效果无上限，可无限叠。'));
      card.appendChild(makeNote('学会的 tag 只是一张卡，只有装进槽位才生效；风味只能装 1 个。'));
      card.appendChild(makeNote('风味 = 液体颜色与品尝效果；体质 = 液体叠层；' +
        '精液 / 爱液效果 = 粒子与持续效果。'));
      card.appendChild(makeNote('tag 来源：品尝、感知、肉鼎炼化；丹药可以自用或送给 NPC。'));
    }
  }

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

  /* 0.67.0：肉鼎改成和其他容器同一套「竖管 + 来源行 + 连线 + 小窗」。
   * 三路（主角爱液 / 她的爱液 / 男方精液）各是一份来源；点行弹详情小窗。 */
  function cauldronBlockPair(b) {
    if (b.kind === 'own') return ['#b48cff', '#f4ecff'];
    if (b.kind === 'semen') return flavorLiquidColors(b.flavor);
    if (b.flavor) return [nectarRingColor(b.flavor), '#ffffff'];
    return ['#7fdcff', '#ffffff'];
  }

  var cauldronLockTimer = null;
  function clearCauldronLockTimer() {
    if (cauldronLockTimer) {
      try { clearInterval(cauldronLockTimer); } catch (e) { }
      cauldronLockTimer = null;
    }
  }

  function cauldronProgress(s, job) {
    var total = Math.max(0.01, (Number(job.endHour) || 0) - (Number(job.startedHour) || 0));
    var left = Math.max(0, (Number(job.endHour) || 0) - gameHours());
    return { left: left, total: total, pct: Math.max(0, Math.min(100, (1 - left / total) * 100)) };
  }

  function fmtHours(n) {
    return String(Math.round((Number(n) || 0) * 10) / 10);
  }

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

  var fxTimer = null;
  function clearFxTimer() { if (fxTimer) { clearInterval(fxTimer); fxTimer = null; } }

  function renderBagsPage(root, s) {
    syncBags(s);
    if (!s.awakened) {
      var locked = document.createElement('div');
      locked.className = 'ccc-card';
      locked.appendChild(makeHeader('储精袋'));
      locked.appendChild(makeNote('完成第一餐后开放。'));
      root.appendChild(locked);
      return;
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
      var built = buildOrganV2(s, function (side) {
      setOrganFocus(side);
      S._organSide = side;
      if (side === 'C') { openCauldron(sideHost, s, showCauldronDetail); return; }
      if (side === 'W') { openSide(sideHost, 'W', s); return; }
      openSide(sideHost, side, s, showDetail);
    });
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

    var locBox = document.createElement('div');
    locBox.className = 'ccc-card';
    locBox.appendChild(makeHeader('可吸收液体'));

    /* 原版残留（阴道 / 肛门 / 口腔 / 体表） */
    var locs = currentLocations().filter(isAbsorbableLoc);
    if (!locs.length) {
      locBox.appendChild(makeNote('当前没有可吸收的精液残留。'));
    } else {
      locs.forEach(function (loc) {
        var row = document.createElement('div');
        row.className = 'ccc-row';
        row.appendChild(makeSpan(locLabel(loc), 'ccc-row-name'));
        if (canAbsorb(s, loc)) {
          row.appendChild(makeButton('吸收', function () { absorbLocation(loc); refreshPanel(); }));
        } else {
          row.appendChild(makeSpan(absorbLockLabel(loc), 'ccc-locked'));
        }
        locBox.appendChild(row);
      });
    }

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
    }
    if (s.pendingPerception) {
      var pcfg = PERCEPTION_SKILLS[s.pendingPerception.skill];
      card.appendChild(makeNote('感知预约：' + (pcfg ? pcfg.name : s.pendingPerception.skill) +
        '，等长睡 ≥' + nourishDreamMinutes() + ' 分钟。'));
    }
    card.appendChild(makeNote('当前没有可用的主动技能。以后消耗精华的主动技能会放在这里。'));
    card.appendChild(makeNote('器官总览只做视觉；精确精华数值在本页和侧栏显示。'));
    root.appendChild(card);
  }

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
    head.appendChild(makeNote('部位 L4/L5 解锁限时滋养 buff；用滋补袋 1 ml 激活。非部位 L4/L5 暂为专精占位。'));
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
    root.appendChild(head);

    var activeBuffs = (s.partBuffs || []).filter(function (b) { return b.until > gameHours(); });
    if (activeBuffs.length) {
      var bc = document.createElement('div');
      bc.className = 'ccc-card';
      bc.appendChild(makeHeader('当前部位滋养'));
      activeBuffs.forEach(function (b) {
        var left = Math.max(0, b.until - gameHours());
        bc.appendChild(makeNote(skillLabel(b.part) + ' · ' + b.name + ' · 剩余 ' + Math.ceil(left) + ' 小时'));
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
        var raw = Number((V().pcskills || {})[skill]) || 0;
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
        titleLine.appendChild(makeSpan('原版 ' + base + ' 级', 'ccc-nourish-base'));
        body.appendChild(titleLine);

        if (NOURISH_FLAVOR[skill]) {
          body.appendChild(makeSpan(NOURISH_FLAVOR[skill], 'ccc-nourish-flavor'));
        }

        var chips = document.createElement('div');
        chips.className = 'ccc-chips';
        var extraTiers = isPartSkill(skill) ? (PART_L45_TEXT[skill] || NOURISH_SPECIALTY) : NOURISH_SPECIALTY;
        ((NOURISH_TIERS[skill] || []).concat(extraTiers)).forEach(function (text, idx) {
          chips.appendChild(makeSpan(new Array(idx + 2).join('★') + ' ' + text,
            'ccc-chip' + (idx === lv - 1 ? ' cur' : '')));
        });
        body.appendChild(chips);
        row.appendChild(body);

        var act = document.createElement('div');
        act.className = 'ccc-nourish-act';
        if (maxed) {
          act.appendChild(makeSpan('专精', 'ccc-badge'));
        } else if (base < 10) {
          act.appendChild(makeSpan('需要原版 10 级', 'ccc-locked-note'));
        } else {
          act.appendChild(makeSpan('下一级 ' + nextCost + ' ml', 'ccc-nourish-cost'));
          act.appendChild(makeButton('滋养', (function (sk) {
            return function () { nourishSkill(sk); refreshPanel(); };
          })(skill)));
        }
        if (isPartSkill(skill) && lv >= 4) {
          act.appendChild(makeButton('使用滋补袋', (function (sk) {
            return function () { nourishPart(sk); refreshPanel(); };
          })(skill)));
        }
        row.appendChild(act);

        card.appendChild(row);
      });


      root.appendChild(card);
    });
  }



  /* ================= 图鉴页面 ================= */


  function renderStoragePage(root, s) {
    /* 0.70.0：宫腔 · 肉鼎卡已移除，只渲染器官总览本体。 */
    renderBagsPage(root, s);
  }
  /* ===== 图鉴卡：器官同款效果重排进 110x110 =====
   * 0.26.0：风味 = 底色 + TAG_FX；体质 = bodyLiquidOverlay 形状；
   * 精液 = 器官里的粒子/气泡。数量不减，只换正方形布局。 */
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

  /* 0.49.0：女性图鉴的视觉。三类各用一种语言，颜色仍由 tag 决定：
   *   风味     = 色块（渐变填充）
   *   体质     = 移动条纹（斜向 repeating-gradient + background-position 动画）
   *   爱液效果 = 粒子（8 个点各自漂浮）
   * 只在图鉴里用；魅魔手记卡上不画图。 */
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

  function renderCodexPage(root, s) {
    var store = codexStore(s);
    var ph = document.createElement('div');
    ph.className = 'page-head';
    ph.innerHTML = '<div class="eyebrow">Codex</div><div class="h1">图鉴</div><div class="sub">男性的风味与精液，女性的爱液与体质</div>';
    root.appendChild(ph);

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

    /* 0.49.0：图鉴分成男性 / 女性两大块。男性沿用原来的解锁机制，
     * 女性这一版没有任何获得途径，所以整块直接可见、不参与进度。 */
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

  function buildNectarCodexSection(cat, s, store) {
    var list = codexList(cat.id);

    var card = document.createElement('div');
    card.className = 'ccc-card ccc-codex-card-female';
    card.appendChild(makeHeader(cat.label + '　' + list.length + ' 条'));
    card.appendChild(makeNote('这些条目在「赋相」装配后才会对主角生效；NPC 身上只做展示。'));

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
      title.textContent = item.name;
      detail.appendChild(title);

      var big = document.createElement('div');
      nectarFxPaint(big, item.name, cat.id, true);
      detail.appendChild(big);

      var eff = nectarTagText(item.name);
      if (eff) detail.appendChild(makeNote('效果：' + eff));
      detail.appendChild(makeNote(cat.label + ' · 赋相装配后生效'));
      detail.style.display = 'block';
      restorePanelScroll();
    }

    var grid = document.createElement('div');
    grid.className = 'ccc-codex-grid';
    list.forEach(function (item) {
      var el = document.createElement('div');
      el.className = 'ccc-codex-card ccc-codex-card-nectar';
      el.tabIndex = 0;
      el.title = item.name;
      el.setAttribute('data-ccc-key', 'codex:' + cat.id + ':' + item.def.id);

      var sw = document.createElement('span');
      nectarFxPaint(sw, item.name, cat.id, false);
      el.appendChild(sw);

      var info = document.createElement('div');
      info.className = 'ccc-codex-info';
      info.appendChild(makeSpan(item.name, 'ccc-codex-name'));
      info.appendChild(makeSpan(cat.label, 'ccc-codex-sub'));
      el.appendChild(info);

      el.addEventListener('click', function () { noteScrollAnchor(el); select(item, el); });
      el.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(item, el); }
      });

      cards.push(el);
      grid.appendChild(el);
    });

    card.appendChild(grid);
    card.appendChild(detail);
    return card;
  }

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

  function codexSubText(catId, rec) {
    if (!rec) return '未收录';
    var parts = [];
    if (catId === 'flavor') parts.push(rec.tasted ? '已品尝' : '仅感知');
    else parts.push(catId === 'body' ? '体质' : '精液效果');
    if ((rec.n || 1) > 1) parts.push('接触 ' + rec.n + ' 次');
    return parts.join(' · ');
  }

  /* 图鉴条目下方那一行「效果」：统一取 TAG_EFFECTS 的默认效果说明 */
  function codexEffectText(catId, item) {
    if (!item || !item.def) return '';
    var eff = tagEffectText(item.name);
    if (!eff) return '';
    return catId === 'flavor' ? ('品尝：' + eff) : eff;
  }

  function unlockHint(catId) {
    if (catId === 'flavor') return '学会「风味感知」后遇到带风味的 NPC，或直接品尝，即可收录。';
    return '学会「体质感知」「精液感知」后，接触带该 tag 的精液即可收录。';
  }


﻿  /* ===== 技能树（0.20.0）：3+3 布局 + 可重复升级按钮 ===== */
  var SKILL_COLORS = { cap: '#6fc7d8', ess: '#e0b35a', abs: '#e27a9f', sense: '#b49cff', tech: '#ff9f6e' };

  function skillFindDef(defs, id) {
    for (var i = 0; i < defs.length; i++) if (defs[i].id === id) return defs[i];
    return null;
  }

  /* 每个技能每一级的印象文本（0.20.4，女主自述，不写数值） */
  var SKILL_FLAVOR = {
    'store': [
      '第一次被灌到装不下的时候，我才知道自己原来能装这么多。扶着桌沿站了很久，腿还是软的。',
      '后来才发现，那天只是开始。现在他灌满我，我也只觉得里面沉了一点——好像我天生就该这么深。'
    ],
    'taste': [
      '嘴里能多含一会儿了。他射进来的时候，我舍不得咽，想多尝一会儿那个味道。',
      '现在我敢把几个人的都攒着，最后一起咽下去。舌头被泡得发麻，那股味道会在嘴里留很久。'
    ],
    'nourish': [
      '袋腔被撑开一点以后，身上能同时暖着的地方变多了。有时候坐着，会突然觉得小腹里面在发烫。',
      '几个地方一起被滋养的时候，我整个人像泡在温水里。走一步都发软，可我还想要更多。'
    ],
    'tag': [
      '身上能同时留下的味道多了一种。走神的时候，那些气味会一起涌回来，我得夹紧腿才坐得住。',
      '好几种味道一起缠着我的时候，我分不清是哪一个先让我腿软。只是坐着，下面就湿了。'
    ],
    'ess': [
      '身体能装下的东西，比我想的要深。第一次攒到满的时候，小腹沉得我直不起腰。',
      '攒得越多，皮肤就越烫，像随时会从毛孔里溢出来。',
      '溢满的感觉会顺着脊椎往上爬。我开始喜欢被填到边缘的那种慌。',
      '再多我也装得下。身体像被撑大了，怎么填都不够。',
      '现在我动一下，都听得见自己里面在响。连呼吸都是甜的。'
    ],
    'abs': [
      '后面也开始吃了。第一次被射在里面，火辣辣地烧，我却莫名觉得踏实。',
      '嘴里的东西不再只是咽下去，会被直接吸走。喉咙里空落落的，反而更想被填。',
      '连皮肤都在吃。射在身上的那点热慢慢渗进去，洗也洗不掉，我只能夹紧腿。'
    ],
    'sense': [
      '闭上眼我也知道每个袋里还剩多少。那份重量压在小腹上，像一只手按着。',
      '还没入口，我就先尝到了味道。甜的、咸的、腥的，在舌尖上一种一种分开。',
      '光是靠近，我就知道他今晚会怎么碰我、会让我多疼。',
      '他还没射，我就已经知道这一发会让我变成什么样。'
    ],
    'tech-rhythm': [
      '换过几个地方之后，他射出来的那一刻，我会跟着一起颤。',
      '碰过的地方比平时多，第一次射进来的时候，我能清楚地感觉到有多深。',
      '身上几乎每个地方都留下他的痕迹。他射完我还撑得住，甚至还能再来一次。'
    ],
    'tech-pressure': [
      '他被我磨到只剩半口气的时候，射出来的样子特别好看，眼神都是散的。',
      '他越没力气，我越清楚下一次该从哪里使劲。',
      '他彻底没力气了，我却还有精神。看着他被我榨干的样子，我很满足。'
    ],
    'tech-aftercare': [
      '做完以后那股满足还挂在身上，我靠着墙，半天没缓过来。',
      '这一场去了不止一次，下一场开始时，我身上还留着他的温度。',
      '高潮过的身体记得那种热。下一次他刚碰到我，我就已经软了。'
    ],
    'tech-aftertaste': [
      '品过之后，那股味道会在舌根停很久，像没咽干净。',
      '再遇到同一个人，我光是闻到，就想起那晚。',
      '味道对上的那一刻，我几乎当场就去了。'
    ],
    'tech-scent': [
      '我记住了他身上的味道，比脸还清楚。',
      '那股味道一靠近，我就先软了半边，他还没碰我。',
      '闻到就知道是他。下面会先一步湿，拦都拦不住。'
    ]
  };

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
        ' 精华（学习滋养可减免）',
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
    map.appendChild(r2);

    card.appendChild(map);
  }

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

  function closeSkillPopover() {
    var p = S._skillPop;
    if (!p) return;
    try {
      if (p.backdrop && p.backdrop.parentNode) p.backdrop.parentNode.removeChild(p.backdrop);
      if (p.pop && p.pop.parentNode) p.pop.parentNode.removeChild(p.pop);
    } catch (e) { }
    S._skillPop = null;
  }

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
  function renderSkillsPage(root, s) {
    return renderNewSkillsPage(root, s);
  }

  function makeHeader(text) {
    var d = document.createElement('div');
    d.className = 'ccc-h';
    d.textContent = text;
    return d;
  }
  function makeNote(text) {
    var d = document.createElement('div');
    d.className = 'ccc-note';
    d.textContent = text;
    return d;
  }
  function makeSpan(text, cls) {
    var d = document.createElement('span');
    if (cls) d.className = cls;
    d.textContent = text;
    return d;
  }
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

  /* 0.73.0：转入类按钮 = 「转入X」按钮 + ▲（5）▼ 数量控件。
   * 默认 5 ml；点箭头 ±1；点括号里的数字可直接输入；点「转入X」按这个数量转。 */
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

  /* 0.6.1：滚动位置保持。
   * 之前只记 #ui-dialog-body / .ccc-content / #ui-dialog 三个，
   * 但真正在滚的可能是别的祖先（SugarCube 版本不同、或玩家 CSS 不同）。
   * 现在从 .ccc-root 往上找，把所有「能滚的元素」全部记下来再还原。
   */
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

  /* 0.25.1：点击锚点。
   * 0.25.0 只记了按钮元素本身；整块重绘后旧节点脱离文档（isConnected=false），
   * 锚点其实一直是失效的。现在记「稳定 key + 视口 top」，重绘后按 key 找新节点。 */
  var _lastClickEl = null, _lastClickTop = 0;
  var _lastKey = null, _lastKeyTop = 0;

  function keyOf(el) {
    try {
      return (el && el.getAttribute && (el.getAttribute('data-ccc-id') || el.getAttribute('data-ccc-key'))) || '';
    } catch (e) { return ''; }
  }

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

  function anchorDelta(oldTop, newTop) {
    var d = (Number(newTop) || 0) - (Number(oldTop) || 0);
    return Math.abs(d) <= 0.5 ? 0 : d;
  }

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

  /* 把「按下时那个单元」钉回原来的视口位置：页面在滚就滚窗口，内层在滚就改那个容器。 */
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

  /* 0.76.0：专门钉住「面板内部」的滚动（游戏内滚的是 #ui-dialog-body）。
   * 调用一次记住所有可能滚动的容器，返回一个多次重试的还原函数。 */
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


  /* 0.25.0：记录最后点击的按钮，供重绘后锚定 */
  try {
    document.addEventListener('mousedown', function (ev) {
      var t = ev.target;
      while (t && t !== document.body && t.tagName !== 'BUTTON' && !keyOf(t)) t = t.parentElement;
      if (t && t !== document.body) noteScrollAnchor(t);
    }, true);
  } catch (e) { }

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

  /* v0.14.1：Hand/Oral/Vaginal/Anal 不再影响吸收；改为射精量加成。 */
  function absorbDrainBonus(loc) {
    return 0;
  }

  /* 把某个部位「这一批」拆成真实 ml 份额。
   * 面板显示和 absorbLocation 共用这一份算法：
   *   真实 deposit ml + 4 × 没有 deposit 的旧次数 + 吸收加成。
   * 0.8.9 之前面板用 absorbMl(raw) 显示，会写成 4×次数，和真实 ml 对不上。 */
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





  /* ================= 袋腔实时文本（0.8.4） =================
   * 面板上方两行：储精袋 / 赏味袋 各一句，随状态变。
   * 用最厚的那一份 / 味道种类来决定措辞，同状态措辞稳定。
   */
  var BAG_TEXT = {
    storage: [
      { at: 0.001, lines: ['袋腔空着，只剩一点没散的余温。', '里面什么都没有，干净得像没用过。'] },
      { at: 0.25, lines: ['袋底沉了薄薄一层，还认得出是谁。', '不多，但足够让你走神。'] },
      { at: 0.6, lines: ['装了一半。走路时会感觉到它在里面轻轻晃。', '沉甸甸的，坐下去会压到。'] },
      { at: 0.9, lines: ['已经很满了，弯腰都觉得坠。', '满满一袋，动一下就有声音似的。'] },
      { at: 2, lines: ['满到发胀，再进一点就要溢出来。', '撑得发酸，你开始担心漏。'] }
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

  function pickBagLine(kind, ratio, seed) {
    var list = BAG_TEXT[kind] || [];
    var bucket = list[list.length - 1];
    for (var i = 0; i < list.length; i++) {
      if (ratio <= list[i].at) { bucket = list[i]; break; }
    }
    var lines = bucket.lines || [''];
    return lines[Math.floor(hash01(seed + '|' + kind + '|' + Math.round(ratio * 20)) * lines.length) % lines.length];
  }

  function bagLiveHtml(s) {
    var sr = s.storage.cap > 0 ? s.storage.ml / s.storage.cap : 0;
    var seed = (s.storage.pool && s.storage.pool[0] && s.storage.pool[0].donor) || 'none';
    var html = '<div class="ccc-live">';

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
        el.innerHTML =
          '<div class="ccc-side-line ccc-side-muted">' + pendingLine + '</div>' +
          '<div class="ccc-live-sep"><i>◆</i></div>' +
          '<div class="ccc-side-actions">' +
          '<button type="button" class="ccc-side-btn ccc-debug-btn">调试</button>' +
          '</div>';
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

  function pickWhisper(item, seed) {
    if (!item || !item.whispers || !item.whispers.length) return '';
    return item.whispers[Math.floor(hash01(seed + '|' + item.id) * item.whispers.length)];
  }

  function pickImpression(item, seed) {
    if (!item || !item.impressions || !item.impressions.length) return '';
    return item.impressions[Math.floor(hash01(seed + '|imp|' + item.id) * item.impressions.length)];
  }

  function capWhisper(cap) {
    if (cap >= 18) return '那么大的量，你光是想一想，袋腔就有点发酸。';
    if (cap >= 14) return cap + ' ml，足够把你灌得发胀，走两步都能感觉到。';
    if (cap >= 10) return cap + ' ml，不算少，正好能让你尝出味道。';
    return cap + ' ml，不算多，可你居然还有点舍不得。';
  }

  var TURNON_CN = {
    'big dick': '大屌', 'small dick': '小屌', 'big tits': '大奶', 'small tits': '小奶',
    'plumpness': '丰腴', 'muscles': '健壮',
    'big butt': '肥臀', 'tight butt': '紧臀', 'tall': '高个子', 'short': '矮个子',
    'college-age people': '大学年纪', 'older people': '年长', 'submissive vibe': '顺从氛围',
    'dominant vibe': '支配氛围', 'kindness': '善良', 'delinquency': '不良习气',
    'natural musk': '天然体味'
  };
  function turnonLabel(key) { return TURNON_CN[key] || key; }

  function boardIsFull(s) {
    s = s || ensureState();
    return !!(s.board && Array.isArray(s.board.entries) && s.board.entries.length >= BOARD_CAP);
  }

  function canNominate() {
    var s = ensureState();
    var day = V().gameday || 0;
    var week = Math.floor(day / 7);
    var list = s.nominations || [];
    if (list.some(function (n) { return Math.floor((n.day || 0) / 7) === week; })) return false;
    if (boardIsFull(s)) return false;
    return true;
  }

  function canBrotherNominate() {
    var s = ensureState();
    var week = Math.floor((V().gameday || 0) / 7);
    var list = s.broNominations || [];
    if (list.some(function (n) { return Math.floor((n.day || 0) / 7) === week; })) return false;
    if (s.bro && Array.isArray(s.bro.entries) && s.bro.entries.length >= BOARD_CAP) return false;
    return true;
  }

  /* 女性提名：结构复用男性提名，好球区换成 BROTHER_KEYS，入兄弟榜 */
  function openBrotherNominationPage(name) {
    if (!sisterIsFemale(name)) { try { log('兄弟榜只能提名女人。'); } catch (e) { } return; }
    var s0 = ensureState();
    broEnsure(s0);
    if (!canBrotherNominate()) {
      log(broIsFull(s0) ? '兄弟榜已满，等清榜后再提名。' : '本周已经提名过了，下周再来。');
      return;
    }
    var body = Dialog.setup('提名 · ' + name, 'ccc-panel');
    if (!body) return;
    body.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'ccc-root';
    body.appendChild(root);
    renderBrotherNominationPage(root, name, ensureState());
    Dialog.open();
  }

  function broIsFull(s) {
    return !!(s.bro && Array.isArray(s.bro.entries) && s.bro.entries.length >= BOARD_CAP);
  }

  function brotherNominationHits(name) {
    return (brotherTraits(name) || []).map(function (k) { return { key: k, label: turnonLabel(k) }; });
  }

  function renderBrotherNominationPage(root, name, s) {
    var p = npcFemaleProfile(name);
    var per = setup.people.expand(name);
    var sel = [];

    var head = document.createElement('div');
    head.className = 'ccc-card';
    head.appendChild(makeHeader('提名 · ' + name));
    head.appendChild(makeNote('魅魔手记 → 提名。选好球区和加分项，确认后送她上兄弟榜。'));
    head.appendChild(makeNote('提名身份：' + (s.anonAll ? '魅魔首选（匿名）' : '你的名字（署名）') + '。可在 3C 顶栏切换。'));
    head.appendChild(makeButton('‹ 返回手记', function () { Dialog.close(); openPanel(S._panelTab); }, 'btn:bnom:back'));
    root.appendChild(head);

    var card = document.createElement('div');
    card.className = 'ccc-card';
    card.appendChild(makeHeader(name));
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

      opts.appendChild(makeNote('风味 · +10'));
      var row2 = document.createElement('div');
      row2.className = 'ccc-nom-opts';
      var fl = p && p.flavor;
      var flName = fl && (fl.name || (typeof fl === 'string' ? fl : ''));
      if (flName) row2.appendChild(addOpt('flavor', flName, flName, 10, hasType('flavor')));
      else row2.appendChild(makeNote('没有风味。'));
      opts.appendChild(row2);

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

      opts.appendChild(makeNote('3C 认证 · +10'));
      var row5 = document.createElement('div');
      row5.className = 'ccc-nom-opts';
      row5.appendChild(addOpt('cert', 'cert', '3C 认证', 10, hasType('cert') || !isCertified(name)));
      opts.appendChild(row5);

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
      log('已提名 ' + name + ' · ' + total + ' 分（兄弟榜）。');
      Dialog.close();
    }, 'btn:bnom:confirm'));
    actions.appendChild(makeButton('取消', function () { Dialog.close(); }, 'btn:bnom:cancel'));
    bcard.appendChild(actions);

    root.appendChild(bcard);
    paint();
    renderBar();
  }

  function openNominationPage(name) {
    if (!brotherIsMale(name)) { try { log('姐妹榜只能提名男人。'); } catch (e) { } return; }
    var s0 = ensureState();
    boardEnsure(s0);
    if (boardIsFull(s0)) { log('榜单已满（' + BOARD_CAP + ' 人），等清榜后再提名。'); return; }
    if (!canNominate()) { log('本周已经提名过了，下周再来。'); return; }
    var body = Dialog.setup('提名 · ' + name, 'ccc-panel');
    if (!body) return;
    body.innerHTML = '';
    var root = document.createElement('div');
    root.className = 'ccc-root';
    body.appendChild(root);
    renderNominationPage(root, name, ensureState());
    Dialog.open();
  }

  /* 好球区 = 他本身命中的特征（与 PC 的喜好无关）。
   * 以前用 V().pcturnons 交集，PC 偏好不命中时会出现「一个都选不了」。 */
  function nominationHits(name) {
    return (boardTraits(name) || []).map(function (k) {
      return { key: k, label: turnonLabel(k) };
    });
  }

  function renderNominationPage(root, name, s) {
    var p = npcProfile(name);
    var per = setup.people.expand(name);
    var sel = [];

    var head = document.createElement('div');
    head.className = 'ccc-card';
    head.appendChild(makeHeader('提名 · ' + name));
    head.appendChild(makeNote('魅魔手记 → 提名。选好球区和加分项，确认后送他上姐妹榜。'));
    head.appendChild(makeNote('提名身份：' + (s.anonAll ? '魅魔首选（匿名）' : '你的名字（署名）') + '。可在 3C 顶栏切换。'));
    head.appendChild(makeButton('‹ 返回手记', function () { Dialog.close(); openPanel(S._panelTab); }, 'btn:nom:back'));
    root.appendChild(head);

    var card = document.createElement('div');
    card.className = 'ccc-card';
    var top = document.createElement('div');
    top.className = 'ccc-nom-top';
    var av = document.createElement('div');
    av.className = 'ccc-nom-avatar';
    av.textContent = (name || '?').charAt(0).toUpperCase();
    top.appendChild(av);
    var info = document.createElement('div');
    info.className = 'ccc-nom-info';
    info.appendChild(makeSpan(name, 'ccc-nom-name'));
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
      log('已提名 ' + name + ' · ' + total + ' 分。');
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

      ['tag-flavor', 'tag-body', 'tag-semen'].forEach(function (t) {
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

  /* 女性 3C：风味 + 体质 + 爱液效果 三样齐全才算候选。
   * 和男性 is3CCandidate 分开写，避免把 nectar 混进精液的语义里。
   * 第三个 C 的单词是单一常量，将来改名只改这一处。 */
  var CERT_C_WORD = 'Creaming';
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

  /* 0.49.0：女性魅魔手记。结构照抄男性卡：
   *  1) 0.50.0 起有爱液槽（条形图 + 当前/上限/恢复），公式同精液；
   *  2) 采集 / 品尝 / 3C 盖章 / 提名 仍是灰色占位，点击只写日志
   *     ——「获取女性体液」功能搁置，这一版槽不会变化，只按天恢复。
   * 这些 tag 的数值只在「赋相」装配到主角后结算（见 LOADOUT_EFFECTS）；NPC 身上只做展示。 */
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

    var actions = document.createElement('div');
    actions.className = 'ccc-npc-actions';
    var nom = makeButton('提名 · 送她上兄弟榜', function () {
      openBrotherNominationPage(name);
    }, 'btn:nominate:n:' + name);
    if (!canBrotherNominate()) {
      nom.disabled = true;
      nom.classList.add('ccc-btn-off');
    }
    actions.appendChild(nom);
    body.appendChild(actions);

    return body;
  }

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
    if (nourishLevel('Intellectual') >= 2) {
      var stat = npcStat(name);
      if (stat) {
        body.appendChild(makeNote('手记统计：累计 ' + (stat.shots || 0) + ' 次 · ' +
          (Number(stat.ml) || 0).toFixed(1) + ' ml。'));
      }
    }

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

    var actions = document.createElement('div');
    actions.className = 'ccc-npc-actions';
    if (canNominate()) {
      if (brotherIsMale(name)) actions.appendChild(makeButton('提名 · 送他上姐妹榜', function () { openNominationPage(name); }, 'btn:nominate:' + name));
    } else {
      actions.appendChild(makeNote('本周已经提名过人了，下周再来。'));
    }
    body.appendChild(actions);

    return body;
  }
  /* 卡片只出现在「概览」页。
   * 人物界面的 tab 是 tabgroup 宏做的：切换时只重渲染 .tabgroup-content，
   * 卡片挂在外层容器上不会消失，所以自己按 tab 索引显示/隐藏。
   * 用 data-tab-index 而不是文字，避免被翻译影响。 */
  function syncNpcCardTab() {
    try {
      var card = document.getElementById('ccc-npc-card');
      if (!card) return;
      var host = document.querySelector('.npc-display-container');
      if (!host) return;
      var active = host.querySelector('.tabgroup-button.active');
      if (!active) { card.style.display = ''; return; }
      var idx = parseInt(active.getAttribute('data-tab-index'), 10);
      card.style.display = (idx === 0) ? '' : 'none';
    } catch (e) { }
  }

  function injectNpcCard() {
    try {
      var s = ensureState();
      var name = V().npctodisplay || V().eventnpc;
      if (name && typeof name === 'object') name = name.person;
      if (!name || typeof name !== 'string') return;
      var host = document.querySelector('.npc-display-container');
      if (!host) return;
      /* 奖项对所有 NPC 生效，不依赖感官技能 / 魅魔手记卡片 */
      placeNpcAwards(host, name);
      if (!s.skills.senseCapacity) return;
      var p = npcCardProfile(name);
      if (!p) return;
      var female = p.kind === 'female';
      if (document.getElementById('ccc-npc-card')) { updateNpcDiscover(); return; }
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
      var clueForNpc = female ? null : findClueForNpc(name);
      if (clueForNpc) {
        var discover = document.createElement('button');
        discover.type = 'button';
        discover.id = 'ccc-npc-discover';
        discover.className = 'ccc-npc-discover';
        var gh = gameHours();
        if (clueForNpc.status === 'searching') {
          discover.textContent = '发现';
          discover.addEventListener('click', function (ev) {
            ev.stopPropagation();
            discoverClue(clueForNpc, name);
            discover.textContent = '已发现';
            discover.disabled = true;
            try { refreshNpcCardHeader(name, npcProfile(name), ensureState()); } catch (e) { }
          });
        } else if (clueForNpc.status === 'found' && clueForNpc.discoveredUntil && gh < clueForNpc.discoveredUntil) {
          discover.textContent = '已发现';
          discover.disabled = true;
        } else {
          discover = null;
        }
        if (discover) header.appendChild(discover);
      }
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
      placeNpcAwards(host, name);
      refreshNpcCardHeader(name, p, s);
      syncNpcCardTab();
    } catch (e) {
      console.error('[CCC] injectNpcCard failed', e);
    }
  }

  /* ===== NPC 页「奖项」区：3C → 龟冠/花魁 → 段位 ===== */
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

  /* 奖项块：数据由 placeNpcAwards 传入，避免重复计算。 */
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

  /* 独立入口：每个 passage 结束都尝试挂一次，彻底不依赖魅魔手记卡片/技能。 */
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

  var npcCardObserver = null;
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

  /* ================= 游戏内自检（0.7.0） =================
   * 无头测试跑不到「当前存档」，这里补一组就地检查。
   * 每项返回 true = 通过；返回字符串 = 失败原因。
   */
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

  /* 0.76.0：对话菜单（InPersonDialogue / 问名字后 / 菜单本身）里加「我想给你一个礼物」 */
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

  function tagGainText(pill, who) {
    var n = '「' + pill.name + '」';
    if (pill.cat === 'flavor') return '你注意到' + who + '身上的气息变了，多了一层' + n + '。';
    if (pill.cat === 'body') return '你注意到' + who + '的身体不太一样了，多了一点' + n + '。';
    if (pill.cat === 'semen') return '你注意到' + who + '的精液里多了一点' + n + '。';
    return '你注意到' + who + '身上多了一点' + n + '。';
  }

  /* 把已包装的那枚丹药送给 NPC：先消耗，再按 tag 改对方 */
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

  /* 返回 'added'（新增）/ 'had'（本来就有）/ 'no'（没变化） */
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

  function onPassageEnd() {
    try {
      var s = ensureState();
      if (!s.armed && V().pc && !(typeof tags === 'function' && tags().includes('chargen'))) {
        s.armed = true;
        log('已进入正式游戏，觉醒检测已启用。');
      }

      setTimeout(function () {
        processOvaries();
        applySoak();
        updateSidebar();
        injectNpcCard();
        try { injectGiftLink(); } catch (e) { console.error('[CCC] giftLink', e); }
        renderNpcAwardsOnPage();
        injectArena();
        try { checkBoardSeen(); } catch (e) { console.error('[CCC] boardSeen', e); }
        try { updateNpcDiscover(); } catch (e) { console.error('[CCC] npcDiscover', e); }
        try { worldTick(); } catch (e) { console.error('[CCC] worldTick', e); }
        try {
          var st = ensureState();
          if (st.dreamPending && !V().sleeping && State.passage !== 'Sleep') {
            setTimeout(showDream, 50);
          }
        } catch (e) { console.error('[CCC] wake dream failed', e); }
      }, 0);
      setTimeout(updateSidebar, 100);
    } catch (e) {
      console.error('[CCC] onPassageEnd failed', e);
    }
  }

  /* ================= 遭遇体力（0.6.0） =================
   * 一条对抗条：左粉（你）/ 右蓝（他）。
   * 位置 = 双方「剩余比例」之比 → 开局永远对半，比的是谁先撑不住。
   * 只有「高潮 / 射精」扣体力，没有每轮消耗。
   * 任一条归零 → 遭遇结束（见 installEncounterPatch）。
   */
  var ENC_STAM_PC = 3;    // 每次高潮
  var ENC_STAM_NPC = 4;   // 每次射精

  function buildOf(p) {
    p = p || {};
    var h = clamp01((p.height == null ? 500 : p.height) / 1000);
    var m = clamp01((p.muscle == null ? 500 : p.muscle) / 1000);
    var pl = clamp01((p.plumpness == null ? 500 : p.plumpness) / 1000);
    return 0.45 * h + 0.35 * m + 0.20 * pl;
  }

  function pcSkillLevel(skill) {
    var pc = V() && V().pcskills;
    return Math.floor((Number(pc && pc[skill]) || 0) / 100);
  }

  /* 女方体力：身体先天 + 原版身体素质；v0.13.2 起不再吃滋养加成。 */
  function pcStaminaMax() {
    var max = 6 + 6 * buildOf(V().pc || {}) +
      pcSkillLevel('Physical') * 0.5 +
      nourishStaminaMaxBonus();
    return Math.max(6, Math.round(max));
  }

  /* 男方体力：和精液上限同一套 build，只是系数不同 */
  function npcStaminaMax(profile) {
    if (!profile) return 0;
    var p = personBody(profile.name);
    var b = p ? buildOf(p) : 0.5;
    return Math.max(4, Math.round(4 + 16 * b));
  }

  function pcStamCost(part) {
    // 意志力滋养 I：高潮消耗 −1，最低 2。
    var cost = ENC_STAM_PC - nourishStamCostReduction();
    // 足部 / 腿部滋养 II：对应 act 里你少扣 1 点体力。
    if (part === 'foot' && nourishLevel('Foot') >= 2) cost--;
    if (part === 'thigh' && nourishLevel('Thigh') >= 2) cost--;
    return Math.max(2, cost);
  }

  function npcStamCost(part) {
    var cost = ENC_STAM_NPC;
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

  function primaryPartnerName() {
    try {
      var p1 = V().partner1;
      if (!p1) return '';
      return p1.person || p1.name || '';
    } catch (e) { return ''; }
  }

  function bodyTagNames(profile) {
    return getSpecials(profile).filter(function (x) { return x.type !== 'semen'; }).map(function (x) { return x.name; });
  }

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

  function ensureEncStamina(enc) {
    enc = enc || (V() && V().encounter);
    if (!enc) return null;
    if (enc.cccStam && enc.cccStam.v === 1) return enc.cccStam;
    var s = ensureState();
    var name = primaryPartnerName();
    var profile = name ? npcProfile(name) : null;
    var npcMax = npcStaminaMax(profile);
    var pcMax = pcStaminaMax();
    var st = {
      v: 1,
      pc: pcMax, pcMax: pcMax,
      npc: npcMax, npcMax: npcMax,
      name: profile ? profile.name : '',
      active: npcMax > 0 && enc.consensual !== false,
      drained: false,
      collapsed: false,
      flash: ''
    };
    if (Number(s.aftercareRest) > 0) {
      st.pc = Math.min(st.pcMax, st.pc + Number(s.aftercareRest));
      s.aftercareRest = 0;
    }
    enc.cccStam = st;
    triggerBodyTagPhase(profile, 'start', enc);
    fireLoadout('start');
    applyPartBuff('Face', 'start', enc);
    return st;
  }

  /* 边界位置：0 = 全是蓝（他占优），1 = 全是粉（你占优） */
  function encRatio(st) {
    var a = st.pcMax > 0 ? Math.max(0, st.pc) / st.pcMax : 0;
    var b = st.npcMax > 0 ? Math.max(0, st.npc) / st.npcMax : 0;
    if (a + b <= 0) return 0.5;
    return Math.max(0, Math.min(1, a / (a + b)));
  }

  /* 把文本塞进遭遇正文顶部（下一轮渲染），不弹窗 */
  function pushEncText(html) {
    var enc = V() && V().encounter;
    if (!enc || !html) return;
    enc.intro_text = enc.intro_text ? enc.intro_text + '<br><br>' + html : html;
  }

  function pickSeeded(list, seed) {
    if (!Array.isArray(list) || !list.length) return '';
    return list[Math.floor(hash01(seed) * list.length) % list.length];
  }

  /* ---- 内射瞬间的文本：特殊 NPC 才写 ---- */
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
      '太多了。多到袋腔发酸，多到你怀疑自己装不下。',
      '他还硬着，新的就已经在往外挤。你只能张开，全接下来。'
    ],
    '淫浸': [
      '热留在里面不肯散。你夹了一下，它反而更烫了。',
      '那股热慢慢渗开，像有人把手按在小腹上，一直不拿开。'
    ]
  };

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

  var DRAIN_LINES = [
    '他抖了一下，再也射不出东西。可你还没放过他——剩下的，你自己去拿。',
    '他被榨空了，连腿都在抖。你把最后那点也刮干净，一滴没剩。',
    '他求你别再动了。你只是收紧了一下，把最后那点也吸了出来。'
  ];

  var COLLAPSE_LINES = [
    '你撑不住了。腿一软，整个人往下滑，连话都说不完整。',
    '最后一次高潮把你抽空了。你只能瘫在那里，任他退出去。',
    '你听见自己在喘，声音不像自己的。身体已经不听使唤了。'
  ];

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

  /* ---- 体力扣除 ---- */
  function spendPcStamina(n) {
    var enc = V() && V().encounter;
    var st = ensureEncStamina(enc);
    if (!st || !st.active) return;
    st.pc = Math.max(0, st.pc - n);
    st.flash = '你到了 · −' + n;
    if (st.pc <= 0 && !st.collapsed) {
      if (nourishLevel('Willpower') >= 2 && !st._cccWillSurvive) {
        st._cccWillSurvive = true;
        st.pc = 1;
        st.flash = '意志力 · 撑住';
        log('意志力滋养：首次力竭时撑住，保留 1 点体力。');
        return;
      }
      st.collapsed = true;
      onPcCollapse(st);
    }
  }

  function spendNpcStamina(n, loc) {
    var enc = V() && V().encounter;
    var st = ensureEncStamina(enc);
    if (!st || !st.active) return;
    st.npc = Math.max(0, st.npc - n);
    st.flash = '他射了 · −' + n;
    if (st.npc <= 0 && !st.drained) {
      st.drained = true;
      onNpcDrained(st, loc);
    }
  }

  /* 男方力竭：把 profile.cur 剩下的全部卷走 */
  function onNpcDrained(st, loc) {
    try {
      var profile = st.name ? npcProfile(st.name) : null;
      var left = profile ? Math.max(0, Number(profile.cur) || 0) : 0;
      var where = loc || 'vagina';
      if (profile) profile.cur = 0;
      if (left > 0.05 && profile) {
        storeDirect(where, profile.name, left, profile);
      }
      pushEncText(pickSeeded(DRAIN_LINES, st.name + '|drain'));
      log('榨干：' + (st.name || '他') + ' 剩余 ' + left.toFixed(1) + ' ml 被全部卷走。');
    } catch (e) {
      console.error('[CCC] onNpcDrained', e);
    }
  }

  /* 女方力竭：扣原版数值 */
  function onPcCollapse(st) {
    try {
      var mul = nourishLevel('Willpower') >= 3 ? 0.5 : 1;
      try { setup.Needs.increase_need('Pain', Math.round(150 * mul)); } catch (e1) { console.error(e1); }
      try { setup.Needs.increase_need('Satisfaction', Math.round(200 * mul)); } catch (e2) { console.error(e2); }
      try {
        var need = V().pcneeds;
        if (need) need.Arousal = 0;
      } catch (e3) { console.error(e3); }
      pushEncText(pickSeeded(COLLAPSE_LINES, st.name + '|collapse'));
      log('力竭：你撑不住了。' + (mul < 1 ? '（意志力滋养：惩罚减半）' : ''));
    } catch (e) {
      console.error('[CCC] onPcCollapse', e);
    }
  }

  /* ---- 对抗条 UI ---- */
  function buildArena(st) {
    var wrap = document.createElement('div');
    wrap.className = 'ccc-arena-wrap';

    var pct = encRatio(st) * 100;
    var danger = st.pc <= 2 || (st.pcMax > 0 && st.pc / st.pcMax < 0.2);

    var head = document.createElement('div');
    head.className = 'ccc-arena-nums';
    var left = document.createElement('span');
    left.className = 'ccc-arena-you' + (danger ? ' warn' : '');
    left.textContent = '你 ' + Math.ceil(st.pc) + '/' + st.pcMax;
    var right = document.createElement('span');
    right.className = 'ccc-arena-him' + (st.npc <= 0 ? ' warn' : '');
    right.textContent = (st.name || '他') + ' ' + Math.ceil(st.npc) + '/' + st.npcMax;
    head.appendChild(left);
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
    npcSide.style.width = (100 - pct).toFixed(1) + '%';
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

  /* ---- 接管遭遇结束判定 ---- */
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
          else if (st.pc <= 0 || st.npc <= 0) ended = true;   // 任一条归零 → 结束
          else if (this.abort) ended = orig.apply(this, arguments);
          else ended = false;                                  // 都还有余力 → 继续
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
          if (!enc || !target || !target.is_pc || actor.is_pc) return ret;
          var name = actor.person || actor.name || '';
          var profile = name ? npcProfile(name) : null;
          if (!profile) return ret;
          var act = setup.sexacts && setup.sexacts[actname];
          if (act) {
            var sp = act['subject parts'] || [];
            var op = act['object parts'] || [];
            if (sp.indexOf('penis') >= 0 && (op.indexOf('vagina') >= 0 || op.indexOf('anus') >= 0)) {
              triggerBodyTagPhase(profile, 'insert', enc);
              fireLoadout('insert');
            }
          }
          var afterPain = 0;
          try { afterPain = Number(setup.Needs.get_need('Pain')) || 0; } catch (e) { }
          if (afterPain > beforePain) triggerBodyTagPhase(profile, 'pain', enc);
        } catch (e) { console.error('[CCC] do_act tag', e); }
        return ret;
      };
      P.prototype.__cccActPatched = true;
    } catch (e) { console.error('[CCC] installActPatch', e); }
  }

  /* ================= 手机 app（0.28.0） ================= */
  var APP_NAME = '3C';

  function appIconDataUri() {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#c8558c"/><stop offset="1" stop-color="#7a2f57"/></linearGradient></defs>' +
      '<rect width="64" height="64" rx="14" fill="url(#g)"/>' +
      '<text x="32" y="41" font-family="Arial,sans-serif" font-size="24" font-weight="bold" fill="#fff" text-anchor="middle">3C</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function injectPhoneIcon() {
    try {
      if (document.getElementById('ccc-phone-entry')) return true;
      var host = document.querySelector('#ui-dialog-body .phone-icons') || document.querySelector('.phone-icons');
      if (!host) return false;
      var box = document.createElement('div');
      box.id = 'ccc-phone-entry';
      box.className = 'phone-icon-container';
      var link = document.createElement('a');
      link.className = 'phone-icon';
      link.href = '#';
      link.title = '3C';
      var inner = document.createElement('div');
      var img = document.createElement('img');
      img.className = 'phone-icon-img';
      img.src = appIconDataUri();
      img.alt = '3C';
      inner.appendChild(img);
      var name = document.createElement('div');
      name.className = 'phone-icon-name';
      name.textContent = '3C';
      inner.appendChild(name);
      link.appendChild(inner);
      box.appendChild(link);
      link.addEventListener('click', function (ev) {
        if (ev && ev.preventDefault) ev.preventDefault();
        openLedger('home');
      });
      host.appendChild(box);
      return true;
    } catch (e) {
      console.error('[CCC] injectPhoneIcon', e);
      return false;
    }
  }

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

  /* ================= 3C 2.0 shell ================= */
  function ccc20Esc(x) { return escHtml(String(x == null ? '' : x)); }
  function ccc20Initial(name) {
    var n = String(name || '').replace(/[·\s].*$/, '');
    return n ? n.charAt(0).toUpperCase() : '?';
  }
  function ccc20Avatar(name, size) {
    var cls = ['a1', 'a2', 'a3', 'a4', 'a5'][boardHash(String(name || '')) % 5];
    var st = size ? ' style="width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.36) + 'px"' : '';
    return '<span class="avatar ' + cls + '"' + st + '>' + ccc20Esc(ccc20Initial(name)) + '</span>';
  }
  function ccc20Svg(path, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
  }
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
  function ccc20Icon(name, size) { return ccc20Svg(CCC20_ICON[name] || CCC20_ICON.spark, size); }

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

  function ccc20Nav(active, body) {
    var nav = document.createElement('nav');
    nav.className = 'ccc20-nav';
    var items = [['home', '首页', 'home'], ['clues', '线索', 'compass'], ['codex', '图鉴', 'grid'], ['board', '榜单', 'trophy']];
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

  function ccc20PageHead(eyebrow, title, sub, right) {
    return '<div class="page-head"><div class="eyebrow">' + ccc20Esc(eyebrow) + '</div>' +
      '<div class="h1">' + ccc20Esc(title) + '</div>' +
      (sub ? '<div class="sub">' + ccc20Esc(sub) + '</div>' : '') +
      (right || '') + '</div>';
  }

  function ccc20HeartTotal(e) {
    return Object.keys(e.hearts || {}).reduce(function (a, k) { return a + (Number(e.hearts[k]) || 0); }, 0);
  }

  function renderLedger(root, opts) {
    opts = opts || {};
    var s = ensureState();
    if (s.cccDisabled) {
      root.innerHTML = '<div class="ccc20-splash"><div class="logo">3C</div>' +
        '<div class="hint" style="text-align:center;line-height:1.8">你已选择不使用 3C。<br>' +
        '<button class="ccc-consent-reset" type="button">重新考虑</button></div></div>';
      var reset = root.querySelector('.ccc-consent-reset');
      if (reset) reset.onclick = function () {
        s.binaryNoticeSeen = false;
        s.cccDisabled = false;
        renderLedger(root, opts);
        maybeShowBinaryNotice();
      };
      return;
    }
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
  }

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

  function consentKey() { return 'cccConsentVersion'; }

  function hasConsent() {
    try { return localStorage.getItem(consentKey()) === String(S.version); }
    catch (e) {
      try { return !!ensureState().binaryNoticeSeen; } catch (e2) { return false; }
    }
  }

  function markConsent() {
    try { localStorage.setItem(consentKey(), String(S.version)); } catch (e) { }
    try {
      var s = ensureState();
      s.binaryNoticeSeen = true;
      s.cccDisabled = false;
    } catch (e) { }
  }

  function cccExitGame() {
    try {
      var s = ensureState();
      s.cccDisabled = true;
      s.binaryNoticeSeen = true;
    } catch (e) { }
    var bye = document.createElement('div');
    bye.className = 'ccc-consent-bye';
    bye.innerHTML = '<div>已退出 3C</div><small>如果没有自动关闭，请手动关闭页面。</small>';
    document.body.appendChild(bye);
    try { window.open('', '_self'); window.close(); } catch (e) { }
    setTimeout(function () { try { window.location.replace('about:blank'); } catch (e) { } }, 250);
  }

  var CONSENT_DISCLAIMER_HTML =
    '<p><b>1. 非官方性质</b><br>本 mod 由第三方制作，与 Course of Temptation 的作者、发行方、ModLoader 无关，不代表官方立场，也未获得官方背书。</p>' +
    '<p><b>2. 自愿安装</b><br>安装、启用或继续使用本 mod，即表示你自愿修改游戏体验。如果你不同意本说明的任何内容，请立即卸载并停止使用。</p>' +
    '<p><b>3. 改动范围</b><br>本 mod 不修改游戏的世界生成、NPC 性别键或 attraction 标签。它只改变 3C 榜单的参与者范围：姐妹榜只收 male，兄弟榜只收 female；跨性别、非二元、custom 角色仍由游戏生成，但不会进入榜单。</p>' +
    '<p><b>4. 成人内容</b><br>本 mod 包含成人性内容，仅供达到法定年龄的玩家使用。请遵守你所在地区的法律与平台规则。</p>' +
    '<p><b>5. 存档与兼容性</b><br>请先备份存档。mod 冲突、游戏更新、浏览器/设备差异可能导致存档损坏、剧情或事件异常、特殊 NPC 被过滤、关系/服装/代词显示异常。作者不保证与任何其他 mod 或未来游戏版本兼容。</p>' +
    '<p><b>6. 责任限制</b><br>在法律允许的最大范围内，作者不对因使用或无法使用本 mod 产生的任何直接、间接、偶然、特殊或后果性损失负责，包括但不限于存档丢失、设备损坏、时间损失、角色设定冲突、社区争议或第三方索赔。</p>' +
    '<p><b>7. 社区与言论</b><br>本 mod 的性别筛选设定可能不被所有人接受。请勿骚扰、攻击、人肉或恶意举报作者及其他玩家；不同意见请通过不安装、卸载或自行修改表达。</p>' +
    '<p><b>8. 知识产权</b><br>游戏、角色、素材及相关知识产权归原作者所有。本 mod 不主张相关权利；如权利人认为内容侵权，请联系删除。</p>' +
    '<p><b>9. 条款变更</b><br>作者可随版本更新调整本说明。继续使用新版本视为接受更新后的条款；如不接受，请停止使用。</p>' +
    '<p><b>10. 接受</b><br>点击「同意并进入」表示你已阅读、理解并同意以上全部内容。</p>';

  var CONSENT_USAGE_HTML =
    '<p><b>3C 只看男 / 女</b><br>姐妹榜只收游戏里的 male，兄弟榜只收 female；跨性别、非二元、custom 角色不会进入榜单。游戏世界仍会生成他们，本 mod 不修改生成。</p>' +
    '<p><b>评论者 / 提名者</b><br>按 attraction 参与，不限性别：姐妹榜=对男性有 attraction；兄弟榜=对女性有 attraction。被提名者严格按性别进榜。</p>' +
    '<p><b>新档建议</b><br>World Generation → Gender Distribution：把 Transgender Male（跨性别男性）、Transgender Female（跨性别女性）、Nonbinary AMAB（非二元，出生时认定为男性）、Nonbinary AFAB（非二元，出生时认定为女性）四个滑块拉到最低（1）；Male（男性）/ Female（女性）拉高。</p>' +
    '<p><b>人数</b><br>如果启用了 NPC Count Multiplier（NPC 数量倍率），可适当调高；注意性能与存档体积。世界生成只影响新游戏。</p>';

  var CONSENT_ASSET_HTML =
    '<p><b>1. 权利保留</b><br>本 mod 的原创代码、文案、人格、UI、图标、图片、音频和文档归作者所有。除非另有书面许可，作者保留全部权利；本声明不授予复制、再分发、修改、商用或再许可。</p>' +
    '<p><b>2. 允许</b><br>个人游玩；通过原仓库链接分享；注明来源的少量引用/评测；通过 GitHub Issue / PR 反馈或贡献。</p>' +
    '<p><b>3. 禁止</b><br>未经许可转载、打包、镜像、整合、商用、付费墙、众筹、AI 训练/生成；删除或篡改署名与本声明；以本 mod 名义发布衍生版或暗示官方认可。</p>' +
    '<p><b>4. 原作与第三方</b><br>Course of Temptation 的游戏、角色、素材和商标归其权利人；本 mod 不主张原作权利，也不代表官方。第三方字体/图标/音频按各自许可使用。</p>' +
    '<p><b>5. GitHub</b><br>公开仓库不等于放弃版权。仓库根目录没有 LICENSE 时，默认保留所有权利；GitHub 的平台功能不构成额外授权。发布时本声明应位于仓库根目录。</p>' +
    '<p><b>6. 侵权处理</b><br>如认为内容侵权，请通过仓库 Issue 提供权利证明、具体文件和联系方式；作者会核实并删除/替换。恶意举报与骚扰不处理。</p>' +
    '<p><b>7. 解释</b><br>本声明不构成法律意见；具体权利以适用法律、原作许可和单独书面协议为准。完整版见 mod 根目录 ASSETS-NOTICE.md。</p>';

  function showConsentDoc(kind) {
    var old = document.querySelector && document.querySelector('.ccc-consent-doc-back');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var back = document.createElement('div');
    back.className = 'ccc-consent-doc-back';
    var box = document.createElement('div');
    box.className = 'ccc-consent-doc';
    var docTitle = kind === 'usage' ? '3C 使用说明' : (kind === 'assets' ? '资产声明' : '宇宙级免责声明');
    var docBody = kind === 'usage' ? CONSENT_USAGE_HTML : (kind === 'assets' ? CONSENT_ASSET_HTML : CONSENT_DISCLAIMER_HTML);
    box.innerHTML = '<div class="ccc-consent-doc-title">' + docTitle + '</div>' +
      '<div class="ccc-consent-doc-body">' + docBody + '</div>';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'ccc-consent-doc-close';
    close.textContent = '我知道了';
    close.addEventListener('click', function () { if (back.parentNode) back.parentNode.removeChild(back); });
    box.appendChild(close);
    back.appendChild(box);
    document.body.appendChild(back);
  }

  function maybeShowBinaryNotice() {
    var s = ensureState();
    if (hasConsent()) return;
    if (s.cccDisabled) return;
    if (document.querySelector && document.querySelector('.ccc-consent-back')) return;

    var back = document.createElement('div');
    back.className = 'ccc-consent-back';
    var box = document.createElement('div');
    box.className = 'ccc-consent-box';
    box.innerHTML =
      '<div class="ccc-consent-brand">' +
      '<div class="ccc-consent-logo">3C</div>' +
      '<div><div class="ccc-consent-title">欢迎使用 3C</div>' +
      '<div class="ccc-consent-sub">请阅读并同意以下条款</div></div></div>' +
      '<div class="ccc-consent-intro">3C 只展示游戏里的 male / female 角色；跨性别、非二元、custom 角色仍由游戏生成，但不会进入榜单。本 mod 不修改游戏世界生成。</div>' +
      '<div class="ccc-consent-row" data-doc="disclaimer">' +
      '<button class="ccc-consent-check" type="button" aria-pressed="false"></button>' +
      '<span class="ccc-consent-text">我同意 <a class="ccc-consent-link" href="javascript:void(0)" data-doc="disclaimer">《免责声明》</a></span>' +
      '</div>' +
      '<div class="ccc-consent-row" data-doc="usage">' +
      '<button class="ccc-consent-check" type="button" aria-pressed="false"></button>' +
      '<span class="ccc-consent-text">我同意 <a class="ccc-consent-link" href="javascript:void(0)" data-doc="usage">《使用说明》</a></span>' +
      '</div>' +
      '<div class="ccc-consent-row" data-doc="assets">' +
      '<button class="ccc-consent-check" type="button" aria-pressed="false"></button>' +
      '<span class="ccc-consent-text">我同意 <a class="ccc-consent-link" href="javascript:void(0)" data-doc="assets">《资产声明》</a></span>' +
      '</div>' +
      '<div class="ccc-consent-note">三个「我同意」都勾选后，才能进入。</div>' +
      '<div class="ccc-consent-actions">' +
      '<button class="ccc-consent-enter" type="button" disabled>同意并进入</button>' +
      '<button class="ccc-consent-exit" type="button">我不同意</button>' +
      '</div>';
    var checks = box.querySelectorAll('.ccc-consent-check');
    var enter = box.querySelector('.ccc-consent-enter');
    var exit = box.querySelector('.ccc-consent-exit');

    function update() {
      var on = 0;
      Array.prototype.forEach.call(checks, function (c) { if (c.classList.contains('on')) on++; });
      if (enter) enter.disabled = on < 3;
    }

    Array.prototype.forEach.call(box.querySelectorAll('.ccc-consent-row'), function (row) {
      var check = row.querySelector('.ccc-consent-check');
      var link = row.querySelector('.ccc-consent-link');
      row.addEventListener('click', function (ev) {
        if (link && (ev.target === link || (link.contains && link.contains(ev.target)))) return;
        if (!check) return;
        check.classList.toggle('on');
        check.setAttribute('aria-pressed', check.classList.contains('on') ? 'true' : 'false');
        update();
      });
      if (link) link.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        showConsentDoc(link.getAttribute('data-doc'));
      });
    });

    if (enter) enter.addEventListener('click', function () {
      markConsent();
      if (back.parentNode) back.parentNode.removeChild(back);
    });
    if (exit) exit.addEventListener('click', function () {
      if (back.parentNode) back.parentNode.removeChild(back);
      cccExitGame();
    });
    back.appendChild(box);
    document.body.appendChild(back);
    update();
  }

  function renderLedgerBody(body, s) {
    body.innerHTML = '';
    if (body.parentNode && typeof body.parentNode.querySelector === 'function') {
      var oldFab = body.parentNode.querySelector('.ccc20-fab');
      if (oldFab && oldFab.parentNode) oldFab.parentNode.removeChild(oldFab);
      var bal = body.parentNode.querySelector('.ccc20-balance');
      if (bal) bal.textContent = '✦ ' + Math.round(Number(s.essence) || 0) + ' · ¥' + Math.round(Number(V().pcmoney) || 0);
    }
    var tab = S._ledgerTab || 'home';
    if (tab === 'codex') { renderCodexPage(body, s); return; }
    if (tab === 'clues') { renderFindClues(body, s); return; }
    if (tab === 'home') { renderFindHome(body, s); return; }
    renderBoardPage(body, s);
  }

  /* ================= 首页 / 线索（0.29.0） ================= */
  var FIND_PLACES = ['图书馆三楼', '食堂', '健身房', '教学楼', '操场', '宿舍区'];

  /* 重金求屌档位价格（档 1..4）。唯一来源：UI 与结算都读这里。 */
  var FIND_TIER_COST = [500, 1000, 2000, 3000];
  function findTierCost(tier) {
    var t = Math.max(1, Math.min(FIND_TIER_COST.length, Number(tier) || 1));
    return FIND_TIER_COST[t - 1];
  }
  var FIND_FILLER = ['路过帮顶。', '还没找到吗？', '这帖子还在啊。', '顶一下。', '有后续吗？'];

  function findPad(n) { n = Number(n) || 0; return (n < 10 ? '0' : '') + n; }

  function findNow() {
    try {
      var m = setup.Time.months[V().month] || ('第 ' + ((V().month || 0) + 1) + ' 月');
      return m + ' ' + (V().day || 1) + ' 日 ' + findPad(V().hour) + ':' + findPad(V().minute);
    } catch (e) {
      return '第 ' + (V().gameday || 0) + ' 天';
    }
  }

  function findPlaceOf(name) {
    var h = 0;
    name = String(name || '');
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return FIND_PLACES[h % FIND_PLACES.length];
  }

  function findTagText(p) {
    var tags = [];
    if (p && p.flavor) tags.push(p.flavor.name);
    if (p) getSpecials(p).forEach(function (st) { tags.push(st.name); });
    return tags.join(' · ');
  }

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

  function findTimeHint() {
    var h = Number(V().hour) || 0;
    if (h < 6) return '凌晨';
    if (h < 12) return '上午';
    if (h < 18) return '下午';
    if (h < 22) return '晚上';
    return '深夜';
  }

  function findWrongName(exclude) {
    var names = [];
    try { names = Object.keys(V().people || {}).filter(function (n) { return n !== exclude && npcProfile(n); }); } catch (e) { names = []; }
    return names.length ? names[Math.floor(Math.random() * names.length)] : '不知道';
  }

  function findWrongPlace(exclude) {
    var list = FIND_PLACES.filter(function (p) { return p !== exclude; });
    return list.length ? list[Math.floor(Math.random() * list.length)] : '别处';
  }

  function findMissingVars(clue) {
    var npc = clue ? clue.npcId : '';
    var name = '他';
    try { name = setup.people.get_display_name(npc) || '他'; } catch (e) { }
    var place2 = clue ? (findNpcPlace(npc) || clue.place) : '那边';
    return {
      label: clue ? clue.label : '', place: clue ? clue.place : '', time: clue ? clue.date : '',
      tag: clue ? clue.tags : '', name: name, place2: place2, time2: findTimeHint()
    };
  }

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

  function findPickTarget(s, tier) {
    var pool = findCandidatePool(s);
    if (!pool.length) return null;
    if (tier === 4) {
      var store = codexStore(s);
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

  function findHasTarget(s, tier) {
    var pool = findCandidatePool(s);
    if (!pool.length) return false;
    if (tier === 4) {
      var store = codexStore(s);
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

  function findEnsurePosts(s) {
    if (!s.find.posts.length) {
      s.find.posts = [
        { id: 's1', type: '寻人', author: '阿岚', title: '找人：健身房的高个子', body: '特征：健壮 · 高个子', comments: [{ who: '小满', text: '晚上七点后他基本都在。' }] },
        { id: 's2', type: '求屌', author: '小满', title: '重金求屌：图书馆三楼的高个子', body: '重金求屌，有线索的姐妹回一下。', comments: [] }
      ];
    }
  }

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
        '<div class="meta">' + escHtml(c.date) + ' · ' + escHtml(c.place) + '</div>' +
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
    findEnsurePosts(s);
    var filter = S._findFilter || 'all';
    var q = String(S._findQuery || '').trim().toLowerCase();
    var posts = (s.find.posts || []).filter(function (p) {
      if (filter === '寻人' && p.type !== '寻人') return false;
      if (filter === '求屌' && p.type !== '求屌' && p.type !== '征集') return false;
      if (q && String(p.title || '').toLowerCase().indexOf(q) < 0 &&
        String(p.body || '').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var clues = (s.find.clues || []).filter(function (c) { return c.status === 'searching'; }).slice(0, 3);
    var stories = clues.map(function (c, i) {
      return { title: c.label || '线索', sub: c.place || c.date || '', live: ['LIVE', 'HOT', 'NEW'][i] || 'NEW', cls: 's' + (i + 1) };
    });
    if (!stories.length) {
      stories = [
        { title: '图书馆三楼', sub: '3 条新线索', live: 'LIVE', cls: 's1' },
        { title: '食堂二楼', sub: '窗边那个男生', live: 'HOT', cls: 's2' },
        { title: '健身房', sub: '今晚 8 点', live: 'NEW', cls: 's3' }
      ];
    }

    function storyHTML(x) {
      return '<div class="story"><div class="' + x.cls + '"></div><div class="glow"></div>' +
        '<span class="live">' + x.live + '</span><div class="txt"><b>' + ccc20Esc(x.title) + '</b><span>' + ccc20Esc(x.sub) + '</span></div></div>';
    }
    function postHTML(p, i) {
      var hot = p.type === '求屌' || p.type === '征集';
      var label = hot ? '重金求屌' : '寻人贴';
      var author = p.anonymous ? '匿名姐妹' : (p.author || '你');
      var avatar = ccc20Avatar(author === '匿名姐妹' ? '匿名姐妹' : (author === '你' ? 'PC' : author));
      return '<div class="post" data-post="' + ccc20Esc(p.id) + '">' +
        '<div class="thumb"><div class="t' + ((i % 6) + 1) + '"></div><span class="emoji">' + (hot ? '📣' : '🔎') + '</span>' +
        '<span class="tt">' + label + '</span></div>' +
        '<div class="pbody"><div class="ptitle">' + ccc20Esc(p.title) + '</div>' +
        '<div class="pmeta">' + avatar + '<span class="who">' + ccc20Esc(author) + '</span>' +
        '<span class="cm">💬 ' + (p.comments || []).length + '</span></div></div></div>';
    }

    var h = '<div class="page-head"><div class="eyebrow">Discover</div><div class="h1">今晚的校园</div>' +
      '<div class="sub">' + posts.length + ' 条动态 · 姐妹们在找你</div></div>' +
      '<div class="search">' + ccc20Icon('search', 16) +
      '<input id="findSearch" type="search" placeholder="搜人、搜线索、搜 tag" value="' + ccc20Esc(S._findQuery || '') + '"></div>' +
      '<div class="filters">' +
      '<button class="chip' + (filter === 'all' ? ' on' : '') + '" data-f="all">全部</button>' +
      '<button class="chip' + (filter === '寻人' ? ' on' : '') + '" data-f="寻人">寻人</button>' +
      '<button class="chip' + (filter === '求屌' ? ' on' : '') + '" data-f="求屌">重金求屌</button>' +
      '<button class="chip" data-f="附近">附近</button></div>' +
      '<div class="stories">' + stories.map(storyHTML).join('') + '</div>' +
      '<div class="sec"><h3>正在发生</h3><span>最新 ›</span></div>' +
      '<div class="grid">' + posts.map(postHTML).join('') + '</div>' +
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
        S._findDraft = { type: '', tier: 0, clueId: null, title: '', body: '' };
        renderFindHome(root, s);
      };
    }
  }

  function renderFindCompose(root, s) {
    var d = S._findDraft || { type: '', tier: 0, clueId: null, title: '', body: '' };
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
      if (d.type === '寻人') {
        var avail = (s.find.clues || []).filter(function (c) { return c.status === 'searching' && !c.usedPost; });
        if (d.clueId) {
          h += '<div class="ccc-find-attach filled" id="findAttach">✓ 已上传（线索保留在管理器，标记已有帖子记录）</div>';
        } else if (avail.length) {
          h += '<div class="ccc-find-attach" id="findAttach">＋ 上传线索（点下面的线索）</div>';
          h += '<div class="ccc-find-picks">' + avail.map(function (c) {
            return '<button class="ccc-find-pick" data-clue="' + c.id + '">' + escHtml(c.label) +
              '<br><span>' + escHtml(c.date) + ' · ' + escHtml(c.place) + '</span></button>';
          }).join('') + '</div>';
        } else {
          h += '<div class="ccc-find-note" style="color:#e08a8a">没有可用的线索：先去「线索」页确认或发现一条线索，再来发寻人贴。</div>';
        }
      } else {
        h += '<div class="ccc-find-note">重金求屌：花金钱，等姐妹回线索。</div>';
        [1, 2, 3, 4].forEach(function (tier) {
          var cost = findTierCost(tier);
          h += '<button class="ccc-find-tier' + (d.tier === tier ? ' on' : '') + '" data-tier="' + tier + '">' +
            '档 ' + tier + '<span>¥' + cost + '</span></button>';
        });
        if (d.tier && !findHasTarget(s, d.tier)) {
          h += '<div class="ccc-find-note" style="color:#e08a8a">当前没有符合条件的人：发出去也不会有线索，且不收费。</div>';
        }
      }
      h += '<div class="ccc-find-actions"><button class="ccc-btn" id="findPublish">发帖</button>' +
        '<button class="ccc-btn" id="findCancel">取消</button></div>';
    }
    h += '</div>';
    root.innerHTML = h;
    Array.prototype.forEach.call(root.querySelectorAll('[data-type]'), function (b) {
      b.onclick = function () {
        d.type = b.getAttribute('data-type');
        d.title = d.type === '寻人' ? '找人：求线索' : '重金求屌：求个推荐';
        d.body = d.type === '寻人'
          ? '特征：…\n有见过的姐妹回一下。'
          : '重金求屌，有线索的姐妹回一下。';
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
    var ti = root.querySelector('#findTitle');
    if (ti) ti.oninput = function () { d.title = ti.value; };
    var bo = root.querySelector('#findBody');
    if (bo) bo.oninput = function () { d.body = bo.value; };
    var pub = root.querySelector('#findPublish');
    if (pub) pub.onclick = function () { findPublish(root, s, d); };
    var cc = root.querySelector('#findCancel');
    if (cc) cc.onclick = function () { S._findCompose = false; renderFindHome(root, s); };
  }

  function findPostAuthor(s) {
    if (s.anonAll) return { author: '匿名姐妹', anonymous: true };
    var nm = '你';
    try { nm = setup.pc().name || V().pcname || '你'; } catch (e) { }
    return { author: nm, anonymous: false };
  }

  /* 0.75.11：发帖后不会立刻有人回。评论先排期，3 天内由 postTick 逐条放出；
   * 带附件的评论固定排在最后（至少晚于一条普通回复）。 */
  function findCommentDelay(kind) {
    var r = Math.random();
    if (kind === 'first') return 4 + r * 20;      // 4–24h
    if (kind === 'second') return 22 + r * 20;    // 22–42h
    if (kind === 'third') return 34 + r * 22;     // 34–56h
    if (kind === 'attach') return 60 + r * 12;    // 60–72h
    return 6 + r * 66;
  }

  function scheduleFindComments(post, items) {
    var now = gameHours();
    post.comments = [];
    post.pending = (items || []).map(function (it) {
      return { at: round1(now + (Number(it.delay) || 0)), c: it.c };
    }).sort(function (a, b) { return a.at - b.at; });
    if (!post.pending.length) post.pending = null;
    return post.pending ? post.pending.length : 0;
  }

  function flushFindComments(p) {
    if (p && p.solved) { p.pending = null; return 0; }
    if (!p || !Array.isArray(p.pending) || !p.pending.length) return 0;
    if (!Array.isArray(p.comments)) p.comments = [];
    var now = gameHours();
    var keep = [], moved = 0;
    p.pending.forEach(function (x) {
      if ((Number(x.at) || 0) <= now) { p.comments.push(x.c); moved++; }
      else keep.push(x);
    });
    p.pending = keep.length ? keep : null;
    return moved;
  }

  /* ===== 0.75.10 帖子评论 2.0 =====
   * 重金求屌：不点名男 NPC，只对着「要求」发花痴 / 嫌弃。
   * 寻人贴：可以带特征 / 时间 / 地点 / 在做什么，真假参半。
   * 5 种人格核心 × 赞赏 / 厌恶，各两条。 */
  var POST_LINES = {
    ask: {
      praise: {
        '闷骚': [
          '……{label}啊。也不是不行，就是别让我先开口。',
          '{label}的话，我可以装得很冷静。',
          '{label}……我记下了，别问我为什么。',
          '要是{label}，我可能会破例。',
          '{label}这种，我一般不看第二眼，今天例外。',
          '……嗯，{label}可以。',
          '{label}的话，你们先，我不抢。',
          '我没说不要{label}。',
          '{label}，有点意思，但别声张。',
          '这种{label}，我会假装没看见，其实记住了。'
        ],
        '张扬': [
          '{label}？行，这个我认，谁认识介绍一下。',
          '就冲{label}，我先排个队。',
          '{label}我要了，别跟我抢。',
          '有{label}的联系方式吗？现在就要。',
          '{label}这种，我直接冲。',
          '我先说好，{label}归我。',
          '{label}？这题我会，让开。',
          '谁有{label}的微信，推我。',
          '{label}不冲还是人吗？',
          '别磨叽，{label}的我先约。'
        ],
        '花痴': [
          '啊啊啊{label}！我直接可以，谁有联系方式！',
          '{label}……救命，我腿先软了。',
          '{label}！我可以！我真的可以！',
          '呜呜{label}，谁懂啊，我心跳好快。',
          '{label}这种，看一眼就上头。',
          '我不管，{label}我要定了。',
          '{label}！我现在就想见！',
          '谁认识{label}，求介绍，跪求。',
          '{label}……光想想就不行了。',
          '啊啊{label}，我今晚睡不着了。'
        ],
        '毒舌': [
          '{label}还行吧，勉强能看，别得意。',
          '行，{label}这条我勉强给过。',
          '{label}？先看看自己什么条件。',
          '{label}也就那样，被吹过了。',
          '我不否认{label}，但我也不夸。',
          '{label}这种，看看就好，别当真。',
          '{label}？行吧，算你运气好。',
          '{label}能看，但别指望我夸。',
          '{label}，一般，下一个。',
          '{label}这条件，也就骗骗没见过的。'
        ],
        '交际花': [
          '{label}我这边听过，口碑不错，蹲一个。',
          '{label}这种很抢手，我帮你们留意。',
          '{label}我认识两个类似的，要不要牵线。',
          '{label}？我这边资源不少，等我消息。',
          '{label}我打听过，评价可以。',
          '{label}这种，我一句话的事。',
          '{label}我这边有名单，回头推你。',
          '{label}？我熟，改天组个局。',
          '{label}这种不愁没人要，先到先得。',
          '{label}我帮你们问问，别急。'
        ]
      },
      dislike: {
        '闷骚': [
          '{label}…算了，我接受不了，别推给我。',
          '{label}的话，我还是算了。',
          '{label}……不了，谢谢。',
          '{label}这种，我敬而远之。',
          '{label}，我不行。',
          '{label}的话，你们去吧。',
          '{label}……我当没看见。',
          '{label}，别算我一个。',
          '{label}这种，我消化不了。',
          '{label}，恕不奉陪。'
        ],
        '张扬': [
          '{label}？这也好意思提，谁爱要谁要。',
          '{label}就别拿出来说了。',
          '{label}？我谢谢您，不用。',
          '{label}这种，白送我都不要。',
          '{label}，下一个。',
          '{label}？谁给你们的勇气。',
          '{label}我劝你们别碰。',
          '{label}？拉倒吧。',
          '{label}这种，我连看都不看。',
          '{label}，别提了。'
        ],
        '花痴': [
          '呜呜{label}我不行，真的不行，别叫我。',
          '{label}我害怕，你们去吧。',
          '{label}……我有点怕，算了吧。',
          '{label}这种，我不敢。',
          '{label}，我躲远点。',
          '呜呜{label}，我接受不了。',
          '{label}？我腿软，不是那种软。',
          '{label}，别让我去。',
          '{label}这种，我真的不行。',
          '{label}……求放过。'
        ],
        '毒舌': [
          '{label}还挑？先照照镜子吧。',
          '{label}这种也配？下一个。',
          '{label}？谁给的脸。',
          '{label}，笑死，这也算条件？',
          '{label}？我建议你们降低预期。',
          '{label}这种，白给都嫌占地方。',
          '{label}？别侮辱人。',
          '{label}，洗洗睡吧。',
          '{label}这种要求，做梦比较快。',
          '{label}？我无话可说。'
        ],
        '交际花': [
          '{label}这种我劝你们别碰，我听过不太行。',
          '{label}？我这边查无此人。',
          '{label}这种，我劝退。',
          '{label}我听过，风评一般。',
          '{label}？我这边没有好话。',
          '{label}这种，别浪费我时间。',
          '{label}，我帮不了。',
          '{label}？我建议换一个。',
          '{label}这种，我这边不接。',
          '{label}，算了吧。'
        ]
      }
    },
    miss: {
      praise: {
        '闷骚': [
          '……{label}，我好像在{place}见过，{time}那会儿。',
          '{label}的话，{time}去{place}碰碰。',
          '{label}……{place}，{time}，我只能说这么多。',
          '{label}？{time}在{place}，我路过看到的。',
          '{label}，{place}那边，{time}前后。',
          '{label}……{time}，{place}，别问我怎么知道的。',
          '{label}我有点印象，{place}，{time}。',
          '{label}，{time}的{place}，你懂的。',
          '{label}……{place}，{time}，信不信由你。',
          '{label}，{time}，{place}，我就说到这。'
        ],
        '张扬': [
          '{label}？我知道！{time}在{place}，冲就完事了。',
          '{place}，{time}，我看到过类似的。',
          '{label}！{place}，{time}，快去！',
          '{label}我见过，{time}在{place}，还{act}。',
          '{label}？{place}，{time}，别问，去就对了。',
          '{time}的{place}，{label}就在那。',
          '{label}！{place}见过，{time}！',
          '{place}，{time}，{label}，信我。',
          '{label}这种，{time}去{place}蹲。',
          '{place}，{time}，{label}，我打包票。'
        ],
        '花痴': [
          '啊啊啊{label}！{time}在{place}！快去！',
          '{label}我见过！在{place}，{act}！',
          '{label}！{place}！{time}！我亲眼看到的！',
          '呜呜{label}，{time}在{place}，快去蹲！',
          '{label}！我知道！{place}，{time}！',
          '{label}在{place}！{time}！我发誓！',
          '啊啊{label}，{time}的{place}，我见过！',
          '{label}！{place}！快！',
          '{label}……{time}在{place}，我心跳好快。',
          '{label}！{place}，{time}，我确定！'
        ],
        '毒舌': [
          '{label}，{place}，{time}。爱信不信。',
          '{time}去{place}守着吧，别说我没提醒。',
          '{label}？{place}，{time}，自己去验证。',
          '{label}，{time}，{place}。就这样。',
          '{label}在{place}，{time}，别问我第二次。',
          '{place}，{time}，{label}，自己找。',
          '{label}？{time}的{place}，爱去不去。',
          '{label}，{place}，{time}，我只说一次。',
          '{place}，{time}，{label}，信不信随你。',
          '{label}？{place}，{time}，别抱太大希望。'
        ],
        '交际花': [
          '{label}我这边有消息，{time}在{place}出现过。',
          '{place}那边，{time}，问问看。',
          '{label}？{time}在{place}，我朋友看到的。',
          '{label}，{place}，{time}，我可以帮你问。',
          '{label}这种，{time}去{place}，几率大。',
          '{place}，{time}，{label}，我这边有记录。',
          '{label}我听说过，{time}，{place}。',
          '{label}，{time}在{place}，需要我牵线吗。',
          '{place}，{time}，{label}，我这边靠谱。',
          '{label}？{time}，{place}，我帮你留意。'
        ]
      },
      dislike: {
        '闷骚': [
          '{label}…别找了，{place}那边没有。',
          '{label}？我劝你算了。',
          '{label}……{place}，我确定不在。',
          '{label}，别白费力气。',
          '{label}，{place}没这个人。',
          '{label}……换个人找吧。',
          '{label}，{time}去{place}也没用。',
          '{label}，我劝你放弃。',
          '{label}不在{place}，别去了。',
          '{label}，找也白找。'
        ],
        '张扬': [
          '{label}还找？{place}那种地方别去了。',
          '别浪费时间，{label}根本不在{place}。',
          '{label}？{place}没有，别找了。',
          '{label}，放弃吧，{place}白跑。',
          '{label}不在那，我确定。',
          '{place}？{label}不可能在。',
          '{label}，别找了，浪费时间。',
          '{label}？{place}没戏。',
          '{label}，{place}那边别去。',
          '{label}，没结果。'
        ],
        '花痴': [
          '呜呜{label}我不熟，{place}我不敢去。',
          '{label}？我不敢看，你们找吧。',
          '{label}……{place}我不敢去。',
          '{label}，我害怕，别找我。',
          '{label}？{place}那种地方我不去。',
          '呜呜{label}，我帮不上。',
          '{label}，{place}我不敢。',
          '{label}……你们去吧，我留下。',
          '{label}，{place}我怕。',
          '{label}？我躲还来不及。'
        ],
        '毒舌': [
          '{label}？{place}？编的吧。',
          '这种{label}也值得找？',
          '{label}，{place}，假的。',
          '{label}？别找了，找不到。',
          '{label}，{place}没有，别做梦。',
          '{label}？{place}？笑死。',
          '{label}，{place}，自己想想可能吗。',
          '{label}？{place}？省省吧。',
          '{label}，{place}，白费劲。',
          '{label}？{place}？不存在的。'
        ],
        '交际花': [
          '{label}我没听说过，{place}那边不太可能。',
          '{label}？我这边没有消息。',
          '{label}，{place}，我这边查不到。',
          '{label}这种，{place}没记录。',
          '{label}？我建议换个方向。',
          '{label}，{place}，我帮不上。',
          '{label}我没印象，{place}更没有。',
          '{label}，{place}，别抱希望。',
          '{label}？{place}，我这边空白。',
          '{label}，{place}，算了吧。'
        ]
      }
    }
  };
  var POST_ATTACH_LINES = {
    '闷骚': '……我好像听说过一个类似的，但不知道在哪。',
    '张扬': '我听说有个类似的，就是不知道在哪，谁去挖一下。',
    '花痴': '啊啊啊我听说有个超像的！但是不知道在哪！',
    '毒舌': '我听过一个差不多的，不知道在哪，你们自己找。',
    '交际花': '我听说有个类似的，具体在哪没打听到。'
  };

  /* ===== 0.76.0 P1：男 NPC 评女帖的台词库 =====
   * self 自荐 / heckle 嘲讽 / claim 认领 / fake 假线索；人格沿用 BROTHER_PERSONAS。 */
  var POST_LINES_MALE = {
    self: {
      '闷骚': [
        '……条件我基本都符合，就是不太会说话。',
        '要是你不嫌我闷，可以见一面。',
        '我大概符合，具体你说了算。',
        '……我练过，个子也够，你看呢。',
        '我不太会自荐，但条件对得上。',
        '这种，我应该可以。',
        '……行吧，我承认我想试试。',
        '条件我看了，基本都符合。',
        '我不主动，但这次可以破例。',
        '你要是不急，我们可以先聊聊。'
      ],
      '直球': [
        '条件对上了，什么时候见？',
        '我直接说了，我想试试。',
        '你说的我全符合，约吗。',
        '别绕了，我就是你要找的那种。',
        '时间地点你定，我准时到。',
        '我不废话，条件够，来。',
        '我练了三年，身高也够，见一面？',
        '你要的我都有，试不试。',
        '我报名，第一个。',
        '符合条件，我人就在这。'
      ],
      '舔狗': [
        '姐姐看看我，我什么都愿意做。',
        '我可能不够好，但我真的想见姐姐。',
        '姐姐的条件我尽量够，求给个机会。',
        '我不配，但我想试试，姐姐。',
        '姐姐让我做什么都行，只要见我一面。',
        '我条件一般，但我会对姐姐好。',
        '姐姐别嫌我，我真的很想。',
        '我跪着报名，姐姐。',
        '姐姐要什么我都给，见一面就好。',
        '我知道我不够，但求姐姐看看我。'
      ],
      '毒舌': [
        '条件倒是符合，就是不知道你配不配。',
        '行吧，我勉强来应个征。',
        '符合是符合，别指望我热情。',
        '我条件够，你那边别太挑。',
        '可以，但我先说好，我不好伺候。',
        '行，见一面，别浪费我时间。',
        '条件对上了，你最好别让我失望。',
        '我勉强符合，别得意。',
        '可以试试，不过别抱太大期望。',
        '我来了，你最好值得。'
      ],
      '海王': [
        '条件不错，我刚好空着，可以聊聊。',
        '我这边选择不少，不过你可以排个队。',
        '符合，先加个联系方式。',
        '我见过更好的，但你可以试试。',
        '条件够，就是不知道能不能留住我。',
        '可以，我时间不多，抓紧。',
        '我这边名单长，你排第几看表现。',
        '符合，不过我建议你先了解我。',
        '行，我有空，你呢。',
        '条件可以，我给你们个机会。'
      ]
    },
    heckle: {
      '闷骚': [
        '……要求挺多，祝你好运。',
        '这种条件，我看看就好。',
        '……祝你找到。',
        '要求不低，慢慢等吧。',
        '我达不到，帮顶。',
        '……这种条件，悬。',
        '祝你好运，我不掺和。',
        '要求高，祝顺利。',
        '我看看就好。',
        '……难。'
      ],
      '直球': [
        '要求这么高，先照照镜子吧。',
        '别开玩笑了，哪有那么多符合的。',
        '这条件，梦里找吧。',
        '要求不低，自己什么水平。',
        '挑这么多，慢慢等。',
        '这条件，够呛。',
        '别挑了，差不多得了。',
        '要求这么细，你当点菜呢。',
        '我看悬。',
        '现实点吧。'
      ],
      '舔狗': [
        '姐姐的要求我达不到，但我可以帮顶。',
        '我配不上，帮姐姐顶一下。',
        '姐姐条件太高了，我够不着。',
        '我达不到，但祝姐姐找到。',
        '姐姐别急，会有的。',
        '我不行，帮姐姐顶。',
        '姐姐要求高，我帮不上。',
        '我达不到，但支持姐姐。',
        '姐姐加油，我顶。',
        '我不配，祝姐姐好运。'
      ],
      '毒舌': [
        '这条件？梦里什么都有。',
        '挑成这样，慢慢等吧。',
        '要求挺高，自己呢。',
        '这条件，建议降低预期。',
        '别挑了，先看看自己。',
        '这么挑，单着吧。',
        '要求这么多，谁给你的勇气。',
        '这条件，够你等一阵。',
        '现实点，别做梦。',
        '挑吧，看你能挑到什么时候。'
      ],
      '海王': [
        '这种要求，我认识的人里一个都没有。',
        '要求不低，不过市场行情就这样。',
        '条件挺细，慢慢碰吧。',
        '我这边没这么全的。',
        '要求高，祝你好运。',
        '这种，得碰运气。',
        '我认识几个，但没这么全。',
        '条件不错，就是难找。',
        '慢慢等吧，会有的。',
        '要求高，时间问题。'
      ]
    },
    claim: {
      '闷骚': [
        '……说的不会是我吧。',
        '那几天我好像确实在那边。',
        '……时间地点都对得上，可能是我。',
        '我那天好像也在。',
        '……这个描述，有点像我。',
        '我可能就是你找的人。',
        '……我不太确定，但很像。',
        '那几天我在那边。',
        '……是我吗。',
        '我好像符合。'
      ],
      '直球': [
        '那不是我吗？时间地点都对得上。',
        '这说的就是我，直接来认。',
        '是我，来找我。',
        '对上了，我就是。',
        '别找了，人在这。',
        '时间地点都对，是我。',
        '这描述就是我，没跑。',
        '我认，就是我。',
        '找我干嘛，我就是。',
        '是我，来。'
      ],
      '舔狗': [
        '姐姐找的是我吗？我那天也在。',
        '如果是我，姐姐一定要来找我。',
        '姐姐说的好像是我，我那天在。',
        '我多希望是我，那天我在。',
        '姐姐，是不是我。',
        '我那天也在那边，可能是我。',
        '姐姐找的人，会不会是我。',
        '是我吗，姐姐。',
        '我那天在，姐姐看看我。',
        '希望是我。'
      ],
      '毒舌': [
        '特征倒是像，但别高兴太早。',
        '这描述我勉强对得上。',
        '可能是我，不过别抱太大希望。',
        '像，但不确定。',
        '我勉强符合，别激动。',
        '可能吧，我那天在。',
        '特征对得上，人未必是。',
        '我算一个，但别急着认。',
        '有点像我，自己判断。',
        '可能是，但别太当真。'
      ],
      '海王': [
        '这人我认识，不过我不确定是不是我。',
        '那天的确在，但我不确定是不是你说的那个。',
        '可能是我，我经常在那边。',
        '像我，不过我记不清了。',
        '我那天在，但人太多。',
        '可能吧，我记性不好。',
        '这描述挺像我，来确认下。',
        '我在，但不确定是你找的。',
        '可能是我，聊聊？',
        '不确定，但可以见一面。'
      ]
    },
    fake: {
      '闷骚': [
        '……我好像见过，但不确定。',
        '听说他最近不在那边。',
        '……好像换地方了。',
        '我印象里不在那。',
        '……不太确定，别抱希望。',
        '听说他不怎么去了。',
        '……可能不在。',
        '我好像听人说过他走了。',
        '……记不清了。',
        '那边应该没有。'
      ],
      '直球': [
        '那人我认识，早就不去那了。',
        '别找了，他换地方了。',
        '不在那，我确定。',
        '他最近没去过。',
        '那地方没这人。',
        '别白跑，人不在。',
        '他搬走了。',
        '那边没有，别去。',
        '人早不在了。',
        '白找。'
      ],
      '舔狗': [
        '我好像看到过，但不敢确定。',
        '姐姐别急，我帮你打听。',
        '我听说他在别处。',
        '姐姐，我好像见过类似的。',
        '我不太确定，怕误导姐姐。',
        '姐姐再等等，我问问。',
        '我听说不在那边。',
        '姐姐，我帮你留意。',
        '好像不是那边。',
        '姐姐别白跑。'
      ],
      '毒舌': [
        '假的吧，那地方根本没这个人。',
        '别浪费时间了，找不到的。',
        '编的吧。',
        '那地方没这人，别去。',
        '不存在。',
        '白费劲。',
        '别找了，没有。',
        '骗你的吧。',
        '那地方没戏。',
        '省省吧。'
      ],
      '海王': [
        '我听说他最近换了个地方，具体不清楚。',
        '那人我有点印象，但不在你说的那儿。',
        '好像在别处，我问问我的人。',
        '他最近不在那边。',
        '我这边消息是他搬了。',
        '不确定，但听说不在。',
        '我帮你问问，别急。',
        '那边应该没有。',
        '听说过，但不在那。',
        '有点印象，不在你说的地。'
      ]
    }
  };

  function malePostCommentLine(kind, persona) {
    var lib = POST_LINES_MALE[kind] || {};
    var set = lib[persona] || lib['闷骚'] || [];
    if (!set.length) return '';
    return set[Math.floor(Math.random() * set.length)];
  }

  /* 0.76.0：男女评论一一对应。
   * 同一意图 / 对应人格 / 同一序号，女性库和男性库各有一条，互为对应。
   * 四个方向复用这两套库：♀→♀、♀→♂ 用女性库；♂→♀、♂→♂ 用男性库。 */
  var POST_INTENT_MAP = {
    self: { kind: 'ask', tone: 'praise' },     /* 自荐 / 应征 */
    heckle: { kind: 'ask', tone: 'dislike' },  /* 嘲讽 / 嫌弃 */
    claim: { kind: 'miss', tone: 'praise' },   /* 认领 / 情报 */
    fake: { kind: 'miss', tone: 'dislike' }    /* 假线索 / 劝退 */
  };
  var POST_PERSONA_MAP = {
    '闷骚': '闷骚',
    '张扬': '直球',
    '花痴': '舔狗',
    '毒舌': '毒舌',
    '交际花': '海王'
  };

  function postLinePair(intent, femalePersona, i) {
    var m = POST_INTENT_MAP[intent];
    if (!m) return null;
    var f = ((POST_LINES[m.kind] || {})[m.tone] || {})[femalePersona] || [];
    var malePersona = POST_PERSONA_MAP[femalePersona] || '闷骚';
    var mm = (POST_LINES_MALE[intent] || {})[malePersona] || [];
    return { female: f[i] || null, male: mm[i] || null, malePersona: malePersona };
  }

  function postCommentLine(kind, tone, persona, vars) {
    var lib = POST_LINES[kind] && POST_LINES[kind][tone];
    var set = (lib && (lib[persona] || lib['闷骚'])) || [];
    if (!set.length) return '';
    var line = set[Math.floor(Math.random() * set.length)];
    return line.replace(/\{(\w+)\}/g, function (m, k) {
      return vars && vars[k] != null ? String(vars[k]) : '';
    });
  }
  function postAttachLine(persona) {
    return POST_ATTACH_LINES[persona] || POST_ATTACH_LINES['闷骚'];
  }
  /* 帖子评论的署名：50% 匿名；男评论匿名时叫「匿名兄弟」。 */
  function postCommentWho(c) {
    if (c && c.anonymous) return c.gender === 'male' ? '匿名兄弟' : '匿名姐妹';
    return (c && c.who) || '匿名姐妹';
  }

  /* 0.76.0 P1：男 NPC 评女帖。
   * wantTraits = 帖子要求的特征 key；excludeName = 帖子点名的目标（他不评自己的帖）。 */
  function findMaleCommenters(s, wantTraits, excludeName) {
    try { broEnsure(s); } catch (e) { }
    var roster = (s.bro && s.bro.brothers) || [];
    var out = [];
    roster.forEach(function (bro) {
      if (!bro || !bro.name) return;
      if (!postBrotherIsMale(bro)) return;   /* 帖子男评只让男性评 */
      if (excludeName && bro.name === excludeName) return;
      var traits = [];
      try { traits = boardTraits(bro.name) || []; } catch (e) { }
      var hit = traits.filter(function (t) { return (wantTraits || []).indexOf(t) >= 0; });
      out.push({ bro: bro, hit: !!hit.length, key: hit[0] || '' });
    });
    return out;
  }

  function pickN(arr, n) {
    var a = (arr || []).slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a.slice(0, Math.max(0, n));
  }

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

  /* 用男 NPC 的命中特征，找出「对他感兴趣（likes）/ 厌恶（dislikes）」的姐妹；一人一条。 */
  /* 0.76.0：帖子评论者性别过滤——女评只让女 NPC、男评只让男 NPC，走对应性别的台词库。
   * （姐妹名册里含 gay 男、兄弟名册里含 lesbian 女，排行榜那边有专门的同性别库；
   *   帖子里不混用，避免男角色说女台词。） */
  function postSisterIsFemale(sis) {
    if (!sis) return false;
    var g = sis.gender;
    if (!g) { try { g = strictGender(sis.name); } catch (e) { } }
    return g === 'female';
  }
  function postBrotherIsMale(bro) {
    if (!bro) return false;
    var g = bro.gender;
    if (!g) { try { g = strictGender(bro.name); } catch (e) { } }
    return g === 'male';
  }

  function findPostCommenters(s, npcName) {
    boardEnsure(s);
    var traits = [];
    try { traits = boardTraits(npcName) || []; } catch (e) { traits = []; }
    var out = [];
    ((s.board && s.board.sisters) || []).forEach(function (sis) {
      if (!postSisterIsFemale(sis)) return;   /* 帖子女评只让女性评，gay 男走排行榜 */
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

  function fallbackPosters(s, n) {
    var pool = ((s.board && s.board.sisters) || []).filter(postSisterIsFemale);
    return pickSisters(pool, n).map(function (sis) {
      return { sis: sis, tone: 'praise', key: '' };
    });
  }

  /* 重金求屌：评论 + 3–6 条附件（只有 1 条真）。 */
  function buildAskItems(s, npcName, clue) {
    var people = findPostCommenters(s, npcName);
    if (!people.length) people = fallbackPosters(s, 2);
    var targetTraits = [];
    try { targetTraits = boardTraits(npcName) || []; } catch (e) { }
    var items = people.map(function (x) {
      var vars = { label: x.key ? turnonLabel(x.key) : '这种' };
      return {
        tone: x.tone,
        c: {
          who: x.sis.name, anonymous: Math.random() < 0.5, persona: x.sis.persona,
          text: postCommentLine('ask', x.tone, x.sis.persona, vars)
        }
      };
    });
    var praise = [];
    items.forEach(function (it, i) { if (it.tone === 'praise') praise.push(i); });
    if (!praise.length) praise = items.map(function (_, i) { return i; });
    var want = Math.min(6, Math.max(3, praise.length), praise.length);
    var pickIdx = praise.slice();
    for (var i = pickIdx.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = pickIdx[i]; pickIdx[i] = pickIdx[j]; pickIdx[j] = t;
    }
    pickIdx = pickIdx.slice(0, want);
    var realAt = pickIdx[Math.floor(Math.random() * pickIdx.length)];
    pickIdx.forEach(function (idx) {
      var c = items[idx].c;
      c.text = c.text + ' ' + postAttachLine(c.persona);
      c.attach = (idx === realAt && clue) ? clue : { fake: true };
    });
    return items.map(function (it) { return { delay: 4 + Math.random() * 68, c: it.c }; })
      .concat(maleCommentItems(s, targetTraits, npcName, items.length));
  }

  /* 寻人贴：同一批姐妹、一人一条，信息真假参半，不挂附件。 */
  function buildMissItems(s, clue) {
    var npc = clue ? clue.npcId : '';
    var people = findPostCommenters(s, npc);
    if (!people.length) people = fallbackPosters(s, 3);
    var real = findMissingVars(clue);
    var acts = ['在图书馆看书', '在食堂吃饭', '在健身房练', '在教学楼上课', '在操场跑步', '在宿舍楼下等人'];
    var times = ['凌晨', '上午', '下午', '晚上', '深夜'];
    var out = people.map(function (x) {
      var fake = Math.random() < 0.5;
      var fakeLabel = turnonLabel(BOARD_KEYS[Math.floor(Math.random() * BOARD_KEYS.length)]);
      var vars = {
        label: fake ? fakeLabel : (real.tag || real.label),
        tag: fake ? fakeLabel : (real.tag || real.label),
        place: fake ? findWrongPlace(real.place) : (real.place || '那边'),
        time: fake ? times[Math.floor(Math.random() * times.length)] : (real.time2 || '最近'),
        act: acts[Math.floor(Math.random() * acts.length)]
      };
      return {
        delay: 4 + Math.random() * 68,
        c: {
          who: x.sis.name, anonymous: Math.random() < 0.5, persona: x.sis.persona,
          text: postCommentLine('miss', x.tone, x.sis.persona, vars)
        }
      };
    });
    /* 0.76.0 P1：男 NPC 也会在寻人帖里认领 / 放假线索 */
    var wants = [];
    if (npc) { try { wants = boardTraits(npc) || []; } catch (e) { } }
    if (!wants.length && real.tag) wants = [real.tag];
    return out.concat(maleClueItems(s, wants, npc, out.length));
  }

  function findPublish(root, s, d) {
    var fa = findPostAuthor(s);
    if (!d.type) { log('先选帖子类型。'); return; }
    boardEnsure(s);
    var sisters = (s.board && s.board.sisters) || [];
    if (d.type === '寻人') {
      if (!d.clueId) { log('先上传一条线索。'); return; }
      var clue = s.find.clues.filter(function (c) { return c.id === d.clueId; })[0];
      var pid = 'm' + Date.now();
      if (clue) clue.usedPost = pid;
      var qitems = buildMissItems(s, clue);
      var qpost = {
        id: pid, type: '寻人', author: fa.author, anonymous: fa.anonymous, title: d.title || '找人：求线索', body: d.body,
        clueId: d.clueId, comments: []
      };
      scheduleFindComments(qpost, qitems);
      s.find.posts.unshift(qpost);
    } else {
      if (!d.tier) { log('先选档位。'); return; }
      var cost = findTierCost(d.tier);
      var target = findPickTarget(s, d.tier);
      /* 0.75.10：先找人再收钱——没人符合时这次不收费。 */
      if (target) {
        if ((V().pcmoney || 0) < cost) { log('钱不够：需要 ¥' + cost); return; }
        V().pcmoney = (Number(V().pcmoney) || 0) - cost;
      }
      if (!target) {
        /* 0.75.10：没有符合的人时帖子照发，但所有评论都是假的——
         * 玩家看到的和正常帖子一样，唯一的区别是永远等不到真线索。 */
        var noneItems = [];
        var nk = pickSisters(sisters.filter(postSisterIsFemale), 3);
        for (var ni = 0; ni < nk.length; ni++) {
          noneItems.push({
            delay: 4 + Math.random() * 68,
            c: { who: nk[ni].name, anonymous: Math.random() < 0.5, persona: nk[ni].persona,
              text: postCommentLine('ask', 'dislike', nk[ni].persona, { label: '这种' }) }
          });
        }
        if (!noneItems.length) noneItems = [{ delay: 4 + Math.random() * 68, c: { who: '阿岚', text: '这条我帮不上。' } }];
        noneItems = noneItems.concat(maleCommentItems(s, [], '', noneItems.length));
        var nonePost = {
          id: 'm' + Date.now(), type: '求屌', author: fa.author, anonymous: fa.anonymous,
          title: d.title || '重金求屌：求个推荐', body: d.body,
          paid: true, accepted: false, solved: false, comments: []
        };
        scheduleFindComments(nonePost, noneItems);
        s.find.posts.unshift(nonePost);
        S._findCompose = false;
        S._findPost = s.find.posts[0].id;
        try { log('帖子发出去了，但没人给得出线索（这次不收费）。'); } catch (e) { }
        renderFindHome(root, s);
        return;
      }
      var fclue = findClueFor(target.name);
      var citems = buildAskItems(s, target.name, fclue);
      var cpost = {
        id: 'm' + Date.now(), type: '求屌', author: fa.author, anonymous: fa.anonymous, title: d.title || '重金求屌：求个推荐',
        body: d.body, paid: true, accepted: false, solved: false, npcId: target.name, comments: []
      };
      scheduleFindComments(cpost, citems);
      s.find.posts.unshift(cpost);
    }
    S._findCompose = false;
    S._findPost = s.find.posts[0].id;
    renderFindHome(root, s);
  }

  function renderFindPost(root, s) {
    var p = (s.find.posts || []).filter(function (x) { return x.id === S._findPost; })[0];
    if (!p) { S._findPost = null; renderFindHome(root, s); return; }
    var clueFound = !!p.clueFound;
    if (!clueFound && p.clueId) {
      clueFound = (s.find.clues || []).some(function (c) { return c.id === p.clueId && c.status === 'found'; });
    }
    root.innerHTML = '';
    var h = '<button class="ccc-btn ccc-find-back" id="findBack">‹ 返回首页</button>' +
      '<div class="ccc-find-post"><div class="tt">' + escHtml(p.title) + '</div>' +
      '<div class="body">' + escHtml(p.body || '') + '</div>' +
      (((p.type === '求屌' && p.accepted) || (p.type === '寻人' && clueFound)) && !p.solved ? '<button class="ccc-btn" id="findSolved">已解决</button>' : '') +
      (p.solved ? '<div class="ccc-find-solved">✓ 已解决 · 评论已关闭</div>' : '') +
      '<div class="ccc-find-comments">';
    (p.comments || []).forEach(function (c, i) {
      var who = postCommentWho(c);
      var maleCls = c.gender === 'male' ? ' ccc-find-comment-male' : '';
      h += '<div class="ccc-find-comment' + maleCls + '">' +
        (c.gender === 'male' ? '<span class="ccc-find-gender m">♂</span>' : '') +
        '<span class="who">' + escHtml(who) + '</span>' +
        (c.truth === true ? '<span class="mark ok">✓ 真</span>' : (c.truth === false ? '<span class="mark no">✗ 假</span>' : '')) +
        '<div class="txt">' + escHtml(c.text) + '</div>';
      if (c.attach) {
        if (c.attach.fake) {
          if (c.fakeTried) h += '<div class="ccc-find-note" style="color:#c9a2b4">你对他不感兴趣。</div>';
          else h += '<button class="ccc-btn" data-fake="' + i + '">查看附件</button>';
        } else {
          h += '<button class="ccc-btn" data-expand="' + i + '">' + (c.expanded ? '收起附件' : '查看附件') + '</button>';
          if (c.expanded) {
            h += '<div class="ccc-find-attachclip"><b>附件：' + escHtml(c.attach.label) + '</b><br>' +
              '<span>' + escHtml(c.attach.date) + ' · ' + escHtml(c.attach.place) + '</span><br>' +
              '<button class="ccc-btn" data-accept="' + i + '">接受附件</button></div>';
          }
        }
      }
      h += '</div>';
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
        if (!c || !c.attach) return;
        var clue = c.attach;
        if (!(s.find.clues || []).some(function (x) { return x.npcId === clue.npcId; })) s.find.clues.push(clue);
        c.attach = null;
        c.expanded = false;
        c.text = '附件已接收。';
        p.accepted = true;
        renderFindPost(root, s);
      };
    });
  }

  function pickSisters(sisters, n) {
    var arr = (sisters || []).slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr.slice(0, n);
  }

  function gameHours() {
    return (Number(V().gameday) || 0) * 24 + (Number(V().hour) || 0) + (Number(V().minute) || 0) / 60;
  }

  function findClueForNpc(name) {
    var s = ensureState();
    var list = (s.find.clues || []).filter(function (c) {
      return c.npcId === name && (c.status === 'searching' || c.status === 'found');
    });
    return list.length ? list[0] : null;
  }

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

  function worldTick() {
    var s = ensureState();
    var now = (Number(V().gameday) || 0) * 24 + (Number(V().hour) || 0) + (Number(V().minute) || 0) / 60;
    if (s.worldTick == null || !isFinite(s.worldTick)) { s.worldTick = now; return; }
    if (now < s.worldTick - 0.01) { s.worldTick = now; return; }
    var steps = 0;
    while (now - s.worldTick >= 4 && steps < 18) {
      s.worldTick += 4;
      steps++;
      try { boardTick(s); } catch (e) { console.error('[CCC] boardTick', e); }
      try { brotherTick(s); } catch (e) { console.error('[CCC] brotherTick', e); }
      try { postTick(s); } catch (e) { console.error('[CCC] postTick', e); }
    }
  }

  function boardTick(s) {
    if (!s.board || !Array.isArray(s.board.entries)) return;
    boardSistersNominate(s);
    s.board.entries.forEach(function (e) {
      if (!Array.isArray(e.comments)) e.comments = [];
      boardComment(s, e);
    });
  }

  function postTick(s) {
    (s.find.posts || []).forEach(function (p) {
      if (p.solved) return;
      if (!Array.isArray(p.comments)) p.comments = [];
      flushFindComments(p);
      if (Array.isArray(p.pending) && p.pending.length) return;
      if (p.accepted) {
        if (p.comments.length < 12) p.comments.push({ who: '匿名姐妹', anonymous: true, text: FIND_FILLER[Math.floor(Math.random() * FIND_FILLER.length)] });
        return;
      }
      if (p.comments.length >= 10) return;
      boardEnsure(s);
      var sisters = (s.board && s.board.sisters) || [];
      if (!sisters.length) return;
      var sis = sisters[Math.floor(Math.random() * sisters.length)];
      if (p.type === '寻人') {
        var clue = (s.find.clues || []).filter(function (c) { return c.id === p.clueId; })[0];
        var mv = findMissingVars(clue);
        if (Math.random() < 0.35) {
          mv.name = findWrongName(clue ? clue.npcId : '');
          mv.place2 = findWrongPlace(clue ? clue.place : '');
        }
        p.comments.push({ who: sis.name, anonymous: Math.random() < 0.5,
          text: personaLine(sis.persona, 'missing', p.id + '|' + p.comments.length, mv, 'like') });
      } else {
        var truth = Math.random() < 0.26;
        p.comments.push({ who: sis.name, anonymous: Math.random() < 0.5, truth: truth,
          text: personaLine(sis.persona, 'solicit', p.id + '|' + p.comments.length, { label: '' }, truth ? 'like' : 'dislike') });
      }
    });
  }

  var BOARD_KEYS = ['big dick', 'small dick', 'plumpness', 'muscles', 'big butt', 'tight butt', 'tall', 'short',
    'college-age people', 'older people', 'submissive vibe', 'dominant vibe', 'kindness', 'delinquency', 'natural musk'];
  var BOARD_SISTERS = ['阿岚', '小满', '琪琪', 'Nina', '阿紫', '洛洛', 'TT', '小鹿'];

  /* 0.75.17：姐妹榜 / 兄弟榜共用同一套容量规则。
   *   BOARD_CAP      榜单总容量 30（玩家可以提到满）
   *   BOARD_NPC_CAP  NPC 提名上限 20，留 10 个位置给玩家
   *   BOARD_CUT_LOW  每月 15 日清掉争议最低的 15 个（不足 15 人不动） */
  var BOARD_CAP = 30;
  var BOARD_NPC_CAP = 20;
  var BOARD_CUT_LOW = 15;
  var BOARD_PERSONAS = ['闷骚', '张扬', '花痴', '毒舌', '交际花'];

  /* v0.42.0 评论库。
   * 理性：15 个 turn-on × 好评/差评 × 5 人格 × 3 句（共 450 句），句子只谈这一个特征。
   * 捣乱：不分特征，好评 12 句 / 差评 8 句 × 5 人格（共 100 句），句内可带 {label}。
   * 求屌 / 寻人帖仍用下面的 FIND_PHRASES + FIND_PATTERNS，不参与本库。 */
  var BOARD_LINES = {
    rational: {
      praise: {
        'big dick': {
          '闷骚': ['……我不是故意看的，可那个尺寸真的很难当作没看见。', '尺寸这件事我本来不想提，但他确实……很够。', '我试着把视线移开，最后还是没忍住多看了一眼。'],
          '张扬': ['这个尺寸我直接认，票投了，谁也别跟我抢。', '别的不说，光这个尺寸就够我吹一整年。', '姐妹们听我一句，这条是真的可以冲。'],
          '花痴': ['救命，光是想一下那个尺寸，我腿就已经软了。', '啊啊啊谁懂啊，这种尺寸真的会让人上头。', '我本来想装淡定的，结果一看到就彻底没了。'],
          '毒舌': ['行吧，尺寸这一项确实没得挑，我勉强承认。', '本来想挑刺的，看到这个尺寸我先闭嘴三秒。', '就冲这个尺寸，我给他一个临时好评。'],
          '交际花': ['我朋友试完回来跟我描述了半天，尺寸这块是真材实料。', '姐妹群里已经传开了，这条的尺寸口碑很稳。', '我本来不信，直到有人把细节讲得明明白白。']
        },
        'small dick': {
          '闷骚': ['小一点其实更舒服，我不用每次都紧张兮兮的。', '尺寸不大，但刚好，我反而放松得下来。', '我不太敢说，可我真的更喜欢这种刚刚好的。'],
          '张扬': ['小的才好用，别笑，我是认真的。', '不撑不疼，这才叫享受，懂的人自然懂。', '这个尺寸我能天天要，大有什么好吹的。'],
          '花痴': ['小小的也很可爱呀，而且一点都不难受。', '呜，刚好，我可以，真的可以。', '谁懂，这种尺寸反而让人很安心。'],
          '毒舌': ['尺寸不大，但意外地合适，我不挑。', '小不是问题，舒服才是硬道理。', '行，这个我不吐槽，确实够用。'],
          '交际花': ['这个尺寸口碑不错，别一听小就摇头。', '我姐妹说，这种才叫会过日子，不折腾人。', '别看小，回头客不少，我也是听说的。']
        },
        'plumpness': {
          '闷骚': ['肉肉的，抱着应该很舒服，我有点想试试。', '……我不太敢说，但我真的喜欢软一点的。', '有点肉感反而让人安心，不像骨头架子。'],
          '张扬': ['我就喜欢这种有肉的，怎么了，不行吗？', '抱起来绝对舒服，我先说了，谁反对。', '瘦有什么好，软软糯糯才香，懂不懂。'],
          '花痴': ['啊啊啊好想埋进去，一定很软很暖。', '这个肉感我真的会贴上去，不骗人。', '救命，抱着睡一定很幸福，我酸了。'],
          '毒舌': ['肉感这块我认，比硬邦邦的骨头架子强。', '丰腴加分，我勉强给个好评，别得意。', '行，这个抱起来应该不硌人，我承认。'],
          '交际花': ['这种身材冬天最抢手，我懂，姐妹们也懂。', '我朋友就爱这款，说抱着特别踏实。', '姐妹群已经开始排队了，我排第三个。']
        },
        'muscles': {
          '闷骚': ['……手臂线条，我偷偷看了好几眼，别告诉他。', '不夸张，但很结实，我靠上去应该很稳。', '嗯，这种身材会让人想靠一下，就一下。'],
          '张扬': ['这手臂我能看一天，练过的就是不一样。', '力气大这点真的很加分，我不装了。', '这个背，我直接夸，谁也别拦我。'],
          '花痴': ['啊啊啊这个背，我可以，我真的可以。', '救命，好想被这双手抱住，谁懂。', '谁懂，肌肉真的会让人上头，我没了。'],
          '毒舌': ['练得还行，不油腻，这点我承认。', '这个线条我挑不出毛病，算你赢。', '总算有个不是白斩鸡的，难得。'],
          '交际花': ['这种身材在圈里很吃香，我见多了。', '我朋友说他体力很好，懂的都懂。', '健身房的常客吧，口碑一直不错。']
        },
        'big butt': {
          '闷骚': ['……屁股这块，我不太好意思看，但真的会走神。', '就是，很翘，很软，我承认我多看了两眼。', '嗯，从后面看会走神，我不是故意的。'],
          '张扬': ['这个屁股我给满分，手感绝对一流。', '姐妹们，这个真的可以，我赌一包辣条。', '别的不说，这个臀形我直接夸。'],
          '花痴': ['啊啊啊好想拍一下，就一下。', '救命，这个弧度我没了，真的没了。', '谁懂，屁股翘真的会加分，加很多。'],
          '毒舌': ['屁股这块确实可以，我承认我多看了两眼。', '这个臀形勉强夸一句，别太得意。', '行，这个我不挑，算过关。'],
          '交际花': ['这个我听过，手感是真好，不是吹的。', '姐妹群里已经讨论过了，评价很高。', '这种身材很抢手，别犹豫，真的。']
        },
        'tight butt': {
          '闷骚': ['……很紧实，穿裤子好看，我注意到了。', '线条干净，我挺喜欢的，就挺喜欢。', '嗯，从后面看很精神，我承认。'],
          '张扬': ['这个臀线我直接夸，穿牛仔裤绝了。', '紧实才好看，我认，别跟我争。', '这个线条我能看很久，真的。'],
          '花痴': ['啊啊啊好翘好紧，我可以。', '救命，这个线条我能看很久，不腻。', '谁懂，紧臀真的很戳我，戳死了。'],
          '毒舌': ['线条不错，没赘肉，这个我挑不出。', '总算有个知道练的，难得。', '行，这个臀形我勉强给个好评。'],
          '交际花': ['这种身材穿什么都好看，我作证。', '我朋友说，回头率很高，不夸张。', '口碑不错，可以冲，我这边听来的。']
        },
        'tall': {
          '闷骚': ['……身高差，我其实很吃，就是不太敢说。', '抬头看他的时候，心跳会快，这很正常吧。', '嗯，被罩住的感觉，很安心，我承认。'],
          '张扬': ['高个子真的太好看了，这个身高差我沦陷。', '站在一起就很配，我不管别人怎么说。', '这个身高我直接加分，加到爆。'],
          '花痴': ['啊啊啊好想被举起来，就那种感觉。', '救命，抬头看他会腿软，真的会。', '谁懂，身高差真的会让人上头，我没了。'],
          '毒舌': ['身高这块没得说，高是真高，别驼背。', '这个身高勉强算加分，我承认。', '行，至少不用我低头跟他说话。'],
          '交际花': ['高个子在圈里一直很抢手，我知道。', '我朋友说，站旁边很有面子，不骗人。', '这个身高，拍照都好看，我亲眼见过。']
        },
        'short': {
          '闷骚': ['……矮一点，抱着刚刚好，我不用踮脚。', '不用仰头，很舒服，我其实挺喜欢的。', '嗯，平视的感觉我很喜欢，就挺喜欢。'],
          '张扬': ['矮个子才可爱好吗，我一把就能抱住。', '别嫌矮，好用就行，我说真的。', '这个身高我直接加分，可爱分。'],
          '花痴': ['啊啊啊好想揉他脑袋，一定很好揉。', '救命，小小的好可爱，我没了。', '谁懂，矮个子真的很好抱，我作证。'],
          '毒舌': ['矮归矮，比例还行，我不挑。', '这个身高我不挑，至少不用踮脚。', '行，这个高度跟我说话刚好。'],
          '交际花': ['矮个子在姐妹群里很受欢迎，真的。', '我朋友说，抱着特别顺手，我信了。', '这个身高口碑意外地好，别不信。']
        },
        'college-age people': {
          '闷骚': ['……同龄人，聊得来，我很珍惜这种感觉。', '干干净净的，我喜欢，就喜欢这种。', '嗯，一起上课的感觉很好，很安心。'],
          '张扬': ['就要大学年纪的，别太老，我说真的。', '同龄才玩得到一块儿，代沟太累。', '这个年纪刚刚好，我直接加分。'],
          '花痴': ['啊啊啊少年感真的绝，我吃这套。', '救命，好干净好可爱，我没了。', '谁懂，同龄男生真的很香，真的香。'],
          '毒舌': ['年纪合适，没代沟，这个我承认。', '这个年纪勉强算清爽，别油腻就行。', '至少不是油腻大叔，难得。'],
          '交际花': ['同龄的在圈里最好约，我见多了。', '我朋友说，聊两句就能熟，不骗人。', '这个年纪口碑不错，我这边听来的。']
        },
        'older people': {
          '闷骚': ['……年长一点，会照顾人，我很吃这套。', '稳重的感觉让我安心，我承认。', '嗯，我不排斥比我大的，真的不排斥。'],
          '张扬': ['年长的才懂怎么疼人，我直接说。', '我就吃成熟这一套，别拦我。', '别找小男孩了，找这样的，听我的。'],
          '花痴': ['啊啊啊好有安全感，我直接沦陷。', '救命，成熟男人真的会，我没了。', '谁懂，被照顾的感觉太好了，我哭。'],
          '毒舌': ['年纪大点至少不幼稚，这个我认。', '这个阅历勉强加分，别得意。', '总算有个会说话的，难得。'],
          '交际花': ['年长的在圈里很稳，我知道。', '我朋友说，特别会照顾人，不骗人。', '这个年纪口碑很好，我这边听来的。']
        },
        'submissive vibe': {
          '闷骚': ['……乖乖的，让人想欺负，我是不是很坏。', '他听话的样子，我有点心动，就有点。', '嗯，我说什么他都应，这种感觉很奇妙。'],
          '张扬': ['听话的男生最可爱了，我直接说。', '我说了算，这种感觉真爽，懂？', '乖一点，姐姐疼你，别怕。'],
          '花痴': ['啊啊啊好乖好想揉，我没了。', '救命，他低头的样子太戳了，戳死我。', '谁懂，乖狗狗真的会让人上头，真的。'],
          '毒舌': ['听话，省心，这个我承认。', '这个顺从感勉强好评，别太得意。', '至少不跟我抬杠，难得。'],
          '交际花': ['乖的在姐妹群里很抢手，我知道。', '我朋友说，特别好带，不骗人。', '这个类型口碑很稳，我这边听来的。']
        },
        'dominant vibe': {
          '闷骚': ['……他看我的时候，我不敢动，真的不敢。', '被按住的感觉，我居然喜欢，我是不是没救。', '嗯，强势一点，我腿会软，就这样。'],
          '张扬': ['强势的我直接投降，别客气。', '就喜欢这种压得住我的，我认。', '别客气，我吃这套，真的吃。'],
          '花痴': ['啊啊啊好想被支配，我没了。', '救命，他一句话我就软了，真的。', '谁懂，压迫感真的会让人上头，上头死了。'],
          '毒舌': ['气场够，不装，这个我承认。', '这个强势我认，别得意。', '总算有个不像服务员的，难得。'],
          '交际花': ['强势的在圈里很吃香，我知道。', '我朋友说，特别有感觉，不骗人。', '这个气场口碑很稳，我这边听来的。']
        },
        'kindness': {
          '闷骚': ['……他对谁都很好，我注意到了，真的。', '温柔这种东西藏不住的，我看得出来。', '嗯，细节里全是体贴，我很吃这套。'],
          '张扬': ['善良的男生真的很少见，我直接加分。', '对服务员都客气的，我加分，加很多。', '这种人才值得，我认真的。'],
          '花痴': ['啊啊啊好温柔，我直接沦陷。', '救命，他笑起来好暖，我没了。', '谁懂，细节控真的会沦陷，真的。'],
          '毒舌': ['人不错，不装，这个我承认。', '这个教养我给好评，别得意。', '总算有个正常的，难得。'],
          '交际花': ['他人缘很好，我作证，真的很好。', '我朋友说，特别靠谱，不骗人。', '这个口碑不用我多说了，你们都懂。']
        },
        'delinquency': {
          '闷骚': ['……坏坏的，我居然有点心动，我是不是完了。', '他笑起来那一下，很不乖，我却记住了。', '嗯，危险的感觉很上头，我承认。'],
          '张扬': ['坏一点才有意思，我直接说。', '我就吃这种不乖的，别拦我。', '太乖的没劲，这个刚好，真的刚好。'],
          '花痴': ['啊啊啊坏男人真的好戳，我没了。', '救命，他那个眼神我没了，真的没了。', '谁懂，叛逆感真的会让人上头，真的。'],
          '毒舌': ['坏得挺有型，不油腻，这个我承认。', '这个痞气我认，别得意。', '至少不是装乖的，难得。'],
          '交际花': ['这种在圈里最抢手，我知道。', '我朋友说，特别会撩，不骗人。', '口碑很火，但小心点，我提醒过了。']
        },
        'natural musk': {
          '闷骚': ['……他身上的味道，我记住了，真的记住了。', '不是香水，是那种很自然的气息，我上头。', '嗯，靠近会心跳，我没办法。'],
          '张扬': ['这个味道真的很上头，我直接说。', '不是香水味，是男人味，懂？', '我闻一次就忘不掉，真的忘不掉。'],
          '花痴': ['啊啊啊好想埋进他怀里闻，就一下。', '救命，体味真的会让人腿软，真的。', '谁懂，那种味道比香水还致命，我没了。'],
          '毒舌': ['味道不冲，挺好闻，这个我承认。', '这个体味勉强夸一句，别得意。', '至少不是汗臭，难得。'],
          '交际花': ['这个味道在姐妹群里被夸过，我作证。', '我朋友说，靠近就沦陷，不骗人。', '口碑很特别，很难形容，你们自己体会。']
        }
      },
      critique: {
        'big dick': {
          '闷骚': ['……太大了，我其实有点怕，真的会进不去吧。', '这个尺寸让我下意识往后躲，不是不喜欢，是怕。', '我承认它很唬人，但我更想要舒服一点的。'],
          '张扬': ['大就了不起啊？我最不吃这种拿尺寸说事的。', '尺寸吓人，我直接 pass，别浪费我时间。', '别拿大当唯一卖点，真的，看腻了。'],
          '花痴': ['呜呜太大我会疼的，看着就害怕，先撤了。', '这个尺寸我 hold 不住，眼泪都要被吓出来了。', '不是心动，是腿软，纯粹吓的。'],
          '毒舌': ['尺寸唬人有什么用，技术不行照样白搭。', '大是大了，可我看不到任何技术含量。', '建议先学会怎么用，再出来谈尺寸。'],
          '交际花': ['这个尺寸我听过反馈，劝退，别问我怎么知道的。', '大归大，不好用，姐妹群里已经有人踩过了。', '我朋友原话：看着行，实战不行，自己掂量。']
        },
        'small dick': {
          '闷骚': ['……太小了，我努力了，但还是有点空。', '我没什么感觉，又不好意思直说。', '嗯，这个尺寸我确实不太行。'],
          '张扬': ['这也太没存在感了吧，我都不好意思说。', '小的我忍不了，下一个，别耽误时间。', '不是，兄弟，就这？你认真的吗？'],
          '花痴': ['呜，真的不够，我一点感觉都没有。', '这个尺寸我会走神的，好难过。', '我很想夸，可是我真的夸不出口。'],
          '毒舌': ['小不是问题，小还没技术才是问题。', '建议换个赛道，别在这条路上硬撑。', '就这尺寸还想上榜？谁给的勇气。'],
          '交际花': ['这个尺寸我就不帮你传了，传了也没人接。', '问了一圈，没人回购，自己体会。', '我朋友说，还是算了吧，别互相耽误。']
        },
        'plumpness': {
          '闷骚': ['……太胖了，我有点抱不动，真的。', '软是软，可压下来会喘不过气。', '嗯，这个我欣赏不来，别怪我。'],
          '张扬': ['胖就是胖，别说是丰腴，我不吃这套。', '这体格，先减减吧，我说话难听。', '我不行，真的不行，下一个。'],
          '花痴': ['呜，太壮了，我怕被压扁，先跑。', '这个肉感有点过头了，我接受不了。', '不是我的菜，我撤了，别拦我。'],
          '毒舌': ['丰腴和胖，中间隔着一个健身房。', '腰围先报一下，再跟我谈身材。', '这也能叫身材？我建议先照照镜子。'],
          '交际花': ['照片和本人，差得有点多，我不好说。', '我打听到的反馈不太好，自己掂量。', '口碑一般，别抱太大期望，真的。']
        },
        'muscles': {
          '闷骚': ['……太壮了，我有点压力，不太敢靠近。', '硬邦邦的，抱着不舒服，我还是喜欢软一点。', '嗯，这个体型让我有点紧张。'],
          '张扬': ['练这么大块干嘛，吓人，我不吃这套。', '肌肉不等于好用好嘛，别搞错了。', '我不吃这一套，下一个，别秀了。'],
          '花痴': ['呜，太壮了我会怕，真的会怕。', '这个体格压过来我跑不掉，想想就慌。', '不是我的类型，我还是喜欢温柔点的。'],
          '毒舌': ['练了半天，只会秀，别的呢？', '肌肉练到脑子里去了吧，建议读点书。', '举铁救不了没品，我说真的。'],
          '交际花': ['这种我一般不推荐，太爱秀了。', '我朋友说，除了身材没别的可聊。', '健身房自拍型，避雷，别怪我没提醒。']
        },
        'big butt': {
          '闷骚': ['……太大了，有点笨重，我有点出戏。', '走路都在晃，我实在没办法不看。', '嗯，这个我不太行，太大了。'],
          '张扬': ['屁股大不等于好看，谢谢，别搞混。', '这个尺寸我欣赏不来，真的。', '别拿这个当卖点，我不吃这套。'],
          '花痴': ['呜，太大了，有点油腻，我撤了。', '这个我真的不可以，太重了。', '看着好重，我替他觉得累。'],
          '毒舌': ['这屁股，坐下来能占两个座，我说的。', '建议先练练，别光长，形呢？', '大是大了，可形呢？我找不到。'],
          '交际花': ['这个我不好帮你传，真的不好传。', '我朋友说，见面有点幻灭，自己体会。', '口碑两极，谨慎，别怪我没说。']
        },
        'tight butt': {
          '闷骚': ['……太紧了，看着有点硬，我不太喜欢。', '没什么肉，抱着会硌，我实话实说。', '嗯，这个我不太喜欢，太干瘪。'],
          '张扬': ['紧过头了，像块板，我不行。', '没肉感，我不行，下一个。', '这个臀形太干瘪了，真的。'],
          '花痴': ['呜，太瘦了，不好抱，我有点失望。', '一点肉都没有，我接受不了。', '看着就硌得慌，我不敢靠。'],
          '毒舌': ['紧是紧，扁平也是真扁平，我不能骗自己。', '瘦成纸片很有成就感吗？我不懂。', '这也能夸？你们要求真低。'],
          '交际花': ['我朋友说，太瘦了没手感，我信了。', '有人跟我讲，抱着硌，我就没再问。', '口碑一般，我就不多说了。']
        },
        'tall': {
          '闷骚': ['……太高了，说话要仰头，我有点累。', '距离感太强，我总觉得够不着。', '嗯，我还是喜欢平视的感觉。'],
          '张扬': ['高有什么用，又不能当饭吃，真的。', '太高了，亲一下都费劲，我试过。', '我不吃身高这套，别拿这个说事。'],
          '花痴': ['呜，太高了，我够不着，好气。', '脖子会酸的，真的，别不信。', '这个身高差有点吓人，我有点慌。'],
          '毒舌': ['高是高了，比例呢？我找不到。', '电线杆子也算优点？你们真行。', '比例这东西，练不出来的，认命吧。'],
          '交际花': ['这个身高我不好搭，真的不好搭。', '我朋友说，太高压迫感强，我信。', '身高这块口碑看人，我不帮你担保。']
        },
        'short': {
          '闷骚': ['……太矮了，我有点出戏，像带弟弟。', '站一起像带弟弟，我实在没办法。', '嗯，这个我不太行，太矮了。'],
          '张扬': ['太矮了，没气势，我提不起兴趣。', '这个身高，算了吧，真的算了。', '我不行，真的不行，别劝了。'],
          '花痴': ['呜，太矮了，没有安全感，我有点失望。', '像小朋友，我下不去手，真的。', '抱起来像抱弟弟，我过不了自己这关。'],
          '毒舌': ['矮不是问题，矮还没自信才是，我说真的。', '身高不够，气场也补不上，认了吧。', '这个身高也想上榜？谁给的勇气。'],
          '交际花': ['这个身高我不好推，真的不好推。', '我朋友说，见面有点落差，自己体会。', '这个身高我推不动，你们自己看。']
        },
        'college-age people': {
          '闷骚': ['……太嫩了，像弟弟，我没什么兴趣。', '聊不到一块儿去，我有点累。', '嗯，我没什么兴趣，真的。'],
          '张扬': ['太幼稚了，我受不了，真的受不了。', '这个年纪还是算了吧，我等不起。', '我要的是男人，不是同学，懂？'],
          '花痴': ['呜，太嫩了，我下不去手，真的。', '像带小孩，好累，我撤了。', '这个年纪我真的不行，别怪我。'],
          '毒舌': ['年纪小不是问题，脑子小才是，我说真的。', '先学会自己洗衣服吧，再来谈别的。', '这个年纪还想学人上榜？回去写作业。'],
          '交际花': ['这个年纪我不好带，真的不好带。', '我朋友说，太闹了，我信。', '年纪小的我这边问过，反应平平。']
        },
        'older people': {
          '闷骚': ['……太老了，有代沟，我聊不下去。', '聊不到一起，我有点累，真的。', '嗯，我还是喜欢同龄的，抱歉。'],
          '张扬': ['太老了，我爸都比他年轻，真的。', '这个年纪我下不去手，别劝了。', '别了吧，真的别了，我求你了。'],
          '花痴': ['呜，太老了，我有点抗拒，真的。', '像长辈，好奇怪，我过不了这关。', '这个年纪我下不去手，别怪我。'],
          '毒舌': ['年纪大不是问题，油腻才是，我说真的。', '叔叔，别装了，我看得出来。', '这个年纪还想装嫩？省省吧。'],
          '交际花': ['这个年纪我不好介绍，真的不好介绍。', '我朋友说，太油了，我信。', '口碑一般，谨慎，我不多嘴。']
        },
        'submissive vibe': {
          '闷骚': ['……太软了，没主见，我有点无聊。', '什么都听我的，我反而有点累。', '嗯，我还是想要个能拿主意的。'],
          '张扬': ['太听话了，没劲，我提不起兴趣。', '我要的是男人，不是跟班，懂？', '软成这样，我真的不行，别怪我。'],
          '花痴': ['呜，太乖了，没有火花，我有点失望。', '我都替他着急，真的。', '这个类型我不太可以，别劝了。'],
          '毒舌': ['顺从是顺从，可像个影子，没意思。', '有点自己的想法会死吗？我问真的。', '这也叫魅力？你们要求真低。'],
          '交际花': ['这个类型我不好推，真的不好推。', '我朋友说，太闷了，我信。', '这个类型传了两句，没人接。']
        },
        'dominant vibe': {
          '闷骚': ['……太强势了，我有点怕，真的怕。', '什么都要管，我会窒息，真的。', '嗯，我不喜欢被命令，抱歉。'],
          '张扬': ['强势过头就是控制狂，我说真的。', '我不吃这一套，谢谢，别对我指手画脚。', '别对我指手画脚，我脾气不好。'],
          '花痴': ['呜，太凶了，我会哭，真的会哭。', '这个压迫感我受不了，我撤了。', '不是心动，是害怕，别搞错了。'],
          '毒舌': ['强势和没礼貌，是两回事，我说真的。', '控制欲别包装成魅力，我看得出来。', '这也叫气场？我只看到没教养。'],
          '交际花': ['有人跟我吐槽，太压人，我信了。', '我朋友说，处着累，我理解。', '口碑两极，谨慎，我不多嘴。']
        },
        'kindness': {
          '闷骚': ['……太老好人了，没棱角，我有点烦。', '谁求他都答应，我看着都累。', '嗯，善良过头就是软弱，我说真的。'],
          '张扬': ['老好人最没意思了，我提不起兴趣。', '善良能当饭吃吗？我问真的。', '我不吃这一套，别拿善良说事。'],
          '花痴': ['呜，太软了，没有心跳，我有点失望。', '好人卡，发一张，别怪我。', '善良是善良，就是没劲，真的。'],
          '毒舌': ['善良是优点，无聊也是真的，我说真的。', '好人卡收好，不谢，真的不谢。', '这也叫魅力？我只看到没脾气。'],
          '交际花': ['好人缘不等于好对象，我认真的。', '我朋友说，处着像同事，我信。', '好人卡我这儿发完了，别怪我。']
        },
        'delinquency': {
          '闷骚': ['……太混了，我有点怕，真的怕。', '不靠谱的感觉让我退一步，就一步。', '嗯，我还是想要安稳的，抱歉。'],
          '张扬': ['混混就算了，别来沾边，我说真的。', '坏可以，蠢不行，懂？', '这个我直接 pass，别浪费时间。'],
          '花痴': ['呜，太坏了，我会受伤的，真的。', '看着就不靠谱，我不敢。', '这个类型我躲远点，别怪我。'],
          '毒舌': ['不良习气不是魅力，是减分项，我说真的。', '先把作业交了，再谈别的。', '这也叫帅？我只看到没救。'],
          '交际花': ['我打听到的都不是好话，真的。', '我朋友说，离远点，我信。', '口碑很差，避雷，我不多嘴。']
        },
        'natural musk': {
          '闷骚': ['……味道有点重，我退半步，真的退了。', '不是香水的问题，是没洗干净，我说真的。', '嗯，这个我接受不了，抱歉。'],
          '张扬': ['味太大了，先去洗澡，我说真的。', '这不是男人味，是汗味，别搞混。', '这味儿我真的受不了，撤了。'],
          '花痴': ['呜，味道好冲，我有点晕，真的晕。', '靠近会想打喷嚏，我不敢靠。', '这个味道我真的不行，别怪我。'],
          '毒舌': ['体味和体臭，差一个字差很多，我说真的。', '洗衣液了解一下，真的不贵。', '这也叫天然？我只闻到没洗澡。'],
          '交际花': ['味道这事我不敢帮你担保，真的。', '我朋友说，有点上头（贬义），我信。', '口碑不行，避雷，我不多嘴。']
        }
      }
    },
    chaos: {
      praise: {
        '闷骚': ['……我投了，别问为什么，问就是心情好。', '嗯，就……挺好的，我其实没细看。', '我其实没看懂，但先赞一个，礼多人不怪。', '……这也能上榜啊，行吧，我点了。',
          '随便吧，反正我点了，你们随意。', '看起来还行，真的，我没骗你。', '我本来想划走的，手滑了，就当缘分。', '……嗯，{label}是吧，行，我记住了。',
          '我不管了，先支持一下，别问我理由。', '公道话：我不知道，但我觉得可以。', '……好。投票。别看我。', '今天心情好，投了，明天不一定。'],
        '张扬': ['哈哈哈哈哈我投了，别问，问就是冲。', '冲就完事了姐妹们，别想那么多。', '这个我不管，先赞为敬，真的。', '别问，问就是支持，我说话算话。',
          '我直接一个五星，谁也别拦我。', '笑死，这也太离谱了，但我喜欢。', '投了投了，下一个，别磨叽。', '{label}？行吧，冲，我认。',
          '我不管别人怎么说，我站他，真的。', '姐妹们跟我一起按赞，快点。', '这榜我承包了哈哈哈哈，别抢。', '先赞后看，良好习惯，学我。'],
        '花痴': ['啊啊啊我不管了我先冲，真的冲了。', '救命，我也不知道为什么，就是投了。', '呜呜呜反正我很可以，别管我。', '谁懂啊，我手比脑子快，已经点了。',
          '我没了，先赞一个，回头再说。', '啊啊啊投了投了，别拦我。', '不管了，先爱一下，就一下。', '{label}？啊啊啊我投，我直接投。',
          '我哭，我居然点了赞，真的哭了。', '反正我上头了，别拦我，拦不住。', '冲这个，我闭眼投，真的闭眼。', '救命，我怎么又投了，手不听使唤。'],
        '毒舌': ['行吧，我投了，别问我为什么，问就是无聊。', '这也能上榜，我笑了，真的笑了。', '随便点一个，反正都一样，我不挑。', '我投的是同情票，别误会。',
          '就这？……算了，投了，来都来了。', '{label}？我没什么好说的，赞，下一个。', '我怀疑我被盗号了，真的。', '这票投得我很不情愿，记着。',
          '行，给个面子，就一个。', '我投了，但我保留意见，永远保留。', '这榜越来越离谱了，我懒得说。', '算了，来都来了，点一个。'],
        '交际花': ['我帮你们传一下，先赞，细节回头聊。', '这个我认识，投了，别问细节。', '姐妹们都说好，我跟一个，随大流。', '我这边收到风声，可以投，信我。',
          '群里已经传开了，我补一票，真的。', '这个我不好说，但先赞，礼多人不怪。', '{label}？我这有瓜，先投，回头讲。', '我朋友让我投的，我照做。',
          '这人有点来头，我投了，你们懂。', '口碑还行，我跟票，别掉队。', '我帮他说句好话，就一句。', '先赞，细节回头聊，我真有细节。']
      },
      critique: {
        '闷骚': ['……我踩了，别问，问就是没感觉。', '嗯，不太行，我也说不上来。', '我没什么感觉，就踩一下，别怪我。', '……这也能上？我有点不理解。',
          '我本来不想说的，但我踩了，真的。', '对不起，我手滑点了踩，将错就错。', '……不行，真的不行，别劝。', '嗯。踩。就这样。'],
        '张扬': ['哈哈哈哈哈我踩了，别问，问就是爽。', '这什么玩意儿，踩，别废话。', '不行，下一个，别耽误我时间。', '我直接一个踩，谁也别拦我。',
          '别闹了，踩，真的。', '笑死，这也配上榜？我笑了。', '我踩得毫不犹豫，真的。', '冲这个，我反手一个踩，接着。'],
        '花痴': ['呜呜呜我踩了，对不起，真的对不起。', '啊啊啊不是我的菜，踩，别怪我。', '救命，我下不去手夸，只能踩。', '我哭，我点了踩，真的哭了。',
          '这个我不可以，踩了，别劝。', '呜呜，别怪我，我真的没感觉。', '我本来想投的，结果踩了，手滑。', '啊啊啊踩了踩了，停不下来。'],
        '毒舌': ['就这？踩，下一个，别磨叽。', '我笑了，踩，真的笑了。', '建议下榜，别占位置，谢谢。', '这票踩得我心安理得，真的。',
          '我没什么好说的，踩，就这样。', '{label}？笑死，踩，别怪我。', '这榜的门槛呢？我问真的。', '踩了，别谢我，应该的。'],
        '交际花': ['这个我不好帮，踩了，别怪我。', '我朋友说不行，我踩，信我。', '群里都在劝退，我补一脚，真的。', '我这边收到的反馈不太好，踩。',
          '{label}？我这儿有黑料，踩。', '别传了，踩，真的别传。', '口碑崩了，我踩，不解释。', '我帮你们避个雷，踩，记着。']
      }
    }
  };

  var BOARD_DOUBT = {
    '闷骚': ['……他之前不是{label}吗？我是不是记错了。', '我记得他{label}啊，怎么突然就改了。'],
    '张扬': ['等等，他之前不是{label}吗？谁改的？', '他之前明明{label}，现在算什么？'],
    '花痴': ['咦？他之前不是{label}吗？我记错了吗。', '啊？他不是{label}吗，怎么变了。'],
    '毒舌': ['他不是{label}吗？什么时候的事，我怎么不知道。', '改口了？之前不是{label}吗，解释一下。'],
    '交际花': ['我听到的版本是他{label}啊，现在又变了？', '群里说他{label}，怎么突然不一样了。']
  };

  var BROTHER_LINES = {
    rational: {
      praise: {
        'big tits': {
          '闷骚': ['……不是故意盯着看，可那对奶子实在太显眼了。', '我尽量把视线挪开，最后还是没忍住。', '嗯，这种尺寸，埋进去应该会闷死人。'],
          '直球': ['这奶子一看就是真材实料，我认，直接认。', '别的不说，光是这对奶子就够我记一学期。', '这尺寸我可以，谁也别跟我抢。'],
          '舔狗': ['姐姐这奶子也太犯规了，我求你看看我。', '我什么都可以做，只要姐姐让我埋一下。', '这尺寸我跪着看都行，真的。'],
          '毒舌': ['行吧，奶子确实大，我勉强给个高分。', '本来想挑刺的，看到这对我先闭嘴。', '就冲这个尺寸，我给她一个临时好评。'],
          '海王': ['这对奶子我见过类似的，但她这个手感应该更好。', '尺寸够，形状也在线，可以进我的名单。', '别急着吹，我见过更大的，但这对确实能打。']
        },
        'small tits': {
          '闷骚': ['……小的其实更合手，我不好意思说。', '不大，但很挺，我看着挺舒服。', '嗯，这种尺寸刚好，不用那么夸张。'],
          '直球': ['小的才好，别笑，我说真的。', '一手能握住，这才叫舒服。', '这个尺寸我能玩一晚上，真的。'],
          '舔狗': ['姐姐小小的也很可爱，我什么都喜欢。', '大小我都不挑，姐姐让我碰就行。', '小小的，我一手就能护住，姐姐。'],
          '毒舌': ['尺寸不大，但形状还行，我不挑。', '小不是问题，挺才是硬道理。', '行，这个我不吐槽，够用。'],
          '海王': ['小的我也有过，这个算挺的，可以。', '别嫌小，手感好的话一样上头。', '这个尺寸不抢眼，但耐看，我认。']
        },
        'plumpness': {
          '闷骚': ['……肉肉的，抱着应该很舒服，我有点想试。', '软一点反而让人放松，我承认。', '嗯，这种身材冬天抱着最舒服。'],
          '直球': ['我就喜欢有肉的，抱起来才叫抱。', '软软糯糯的，比骨头架子强多了。', '这个肉感我可以，直接可以。'],
          '舔狗': ['姐姐肉肉的好可爱，我抱着就不想撒手。', '软软的，我整个人都能陷进去，姐姐。', '姐姐别减肥，这样最好抱，真的。'],
          '毒舌': ['肉感这块我认，比干瘦的强。', '丰腴加分，我勉强给个好评。', '行，抱着不硌人，我承认。'],
          '海王': ['这种身材我试过，抱着确实舒服。', '肉感够，手感好，可以进名单。', '别嫌肉，软的有软的好，我懂。']
        },
        'muscles': {
          '闷骚': ['……她手臂线条很干净，我多看了两眼。', '不夸张，但很结实，我喜欢这种。', '嗯，这种身材抱起来应该很有力。'],
          '直球': ['这腰这腿，练过的就是不一样。', '有肌肉的女生才带劲，我认。', '这个线条我直接夸，别拦我。'],
          '舔狗': ['姐姐这身材也太绝了，我配不上。', '姐姐练得这么好，我什么都愿意做。', '这线条我跪着看，姐姐别笑我。'],
          '毒舌': ['练得还行，不夸张，我承认。', '这个线条挑不出毛病，算你赢。', '总算有个不是纸片人的，难得。'],
          '海王': ['这种身材我见过，她这个比例更好。', '有肌肉的女生，床上更有劲，我懂。', '练得不错，可以进我的名单。']
        },
        'big butt': {
          '闷骚': ['……她屁股很翘，我尽量不盯着看。', '从后面看会走神，我不是故意的。', '嗯，这个臀形，我记住了。'],
          '直球': ['这屁股我给满分，手感绝对好。', '这个臀形我直接夸，别跟我抢。', '后入的话，这个屁股绝了，我说真的。'],
          '舔狗': ['姐姐这屁股也太犯规了，我求你看看我。', '姐姐让我拍一下就好，就一下。', '这臀形我跪着看都行，姐姐。'],
          '毒舌': ['屁股这块确实可以，我承认。', '这个臀形勉强夸一句，别得意。', '行，这个我不挑，过关。'],
          '海王': ['这个屁股我见过类似的，她这个更翘。', '手感应该不错，可以进名单。', '别急着吹，我上手才知道，但看着行。']
        },
        'tight butt': {
          '闷骚': ['……她臀线很干净，我看了好几眼。', '紧实，穿裤子好看，我承认。', '嗯，从后面看很精神。'],
          '直球': ['这臀线我直接夸，穿牛仔裤绝了。', '紧实才好看，我认。', '这个线条我能看很久，真的。'],
          '舔狗': ['姐姐这臀线也太好看了，我配不上。', '姐姐穿什么都好看，我什么都愿意。', '这线条我跪着看，姐姐别赶我。'],
          '毒舌': ['线条不错，没赘肉，我挑不出。', '总算有个知道练的。', '行，这个臀形我给个好评。'],
          '海王': ['这种臀线我见过，她这个比例不错。', '紧实有紧实的好，我懂。', '可以进名单，但还得看别的。']
        },
        'tall': {
          '闷骚': ['……她个子很高，我站在旁边有点压力。', '长腿，我忍不住多看两眼。', '嗯，高个子女生，气场不一样。'],
          '直球': ['这腿这身高，我直接认。', '高个子女生才带劲，我吃这套。', '这个身高我给她加分，加很多。'],
          '舔狗': ['姐姐好高，我抬头看你脖子都酸。', '姐姐这身高，我站在旁边像小弟。', '姐姐让我牵一下手就好，我踮脚也行。'],
          '毒舌': ['身高这块没得说，高是真高。', '这个身高勉强加分，别驼背。', '行，至少不用我低头。'],
          '海王': ['高个子我试过，腿长确实不一样。', '这个身高可以，站一起有面子。', '别急着吹，比例好才算数。']
        },
        'short': {
          '闷骚': ['……她个子小小的，抱着刚刚好。', '不用仰头，我很喜欢这种感觉。', '嗯，娇小一点，让人想护着。'],
          '直球': ['矮个子才可爱，我一把就能抱起。', '小小的，抱着舒服，我认。', '这个身高我直接加分，可爱分。'],
          '舔狗': ['姐姐小小的好可爱，我一把就能抱住。', '姐姐别嫌自己矮，我最喜欢这样。', '姐姐让我抱一下就好，我不用踮脚。'],
          '毒舌': ['矮归矮，比例还行，我不挑。', '这个身高我不挑，至少不用踮脚。', '行，这个高度跟我说话刚好。'],
          '海王': ['娇小的我试过，抱着确实顺手。', '这个身高不抢眼，但耐看。', '别嫌矮，好用就行，我懂。']
        },
        'college-age people': {
          '闷骚': ['……同龄的，聊得来，我很珍惜。', '干干净净的，我喜欢这种。', '嗯，一起上课的感觉很好。'],
          '直球': ['就要大学年纪的，别太老。', '同龄才玩得到一块儿，代沟太累。', '这个年纪刚刚好，我直接加分。'],
          '舔狗': ['姐姐跟我差不多大，我是不是有机会。', '同龄的姐姐，我什么都愿意陪你做。', '姐姐别嫌我幼稚，我会长大的。'],
          '毒舌': ['年纪合适，没代沟，我承认。', '这个年纪勉强算清爽。', '至少不是老油条，难得。'],
          '海王': ['同龄的女生最好约，我见多了。', '这个年纪玩得开，可以。', '别急着定，同龄的我还认识几个。']
        },
        'older people': {
          '闷骚': ['……年长一点，会照顾人，我很吃这套。', '稳重的感觉，让我很安心。', '嗯，我不排斥比我大的。'],
          '直球': ['年长的才懂怎么疼人，我直接说。', '我就吃成熟这一套。', '别找小女生了，找这样的。'],
          '舔狗': ['姐姐比我大也没关系，我什么都听你的。', '姐姐成熟的样子，我真的很喜欢。', '姐姐让我照顾你，我学得很快。'],
          '毒舌': ['年纪大点至少不幼稚，我认。', '这个阅历勉强加分。', '总算有个会说话的。'],
          '海王': ['年长的我试过，确实会照顾人。', '这个年纪懂分寸，可以。', '别嫌大，成熟有成熟的好。']
        },
        'submissive vibe': {
          '闷骚': ['……她乖乖的，让人想欺负，我是不是很坏。', '她听话的样子，我有点心动。', '嗯，我说什么她都应，这种感觉很好。'],
          '直球': ['听话的女生最可爱，我直接说。', '我说了算，这种感觉真爽。', '乖一点，哥哥疼你，别怕。'],
          '舔狗': ['姐姐让我做什么我就做什么，我听话。', '姐姐别嫌我黏，我就想跟着你。', '姐姐说什么就是什么，我绝不顶嘴。'],
          '毒舌': ['听话，省心，这个我承认。', '这个顺从感勉强好评。', '至少不跟我抬杠，难得。'],
          '海王': ['乖的我试过，确实省心。', '这个类型好带，可以进名单。', '别急着夸，乖过头也没意思。']
        },
        'dominant vibe': {
          '闷骚': ['……她看我的时候，我不敢动，真的不敢。', '被按住的感觉，我居然喜欢。', '嗯，强势一点，我腿会软。'],
          '直球': ['强势的姐姐我直接投降。', '就喜欢这种压得住我的。', '别客气，我吃这套。'],
          '舔狗': ['姐姐凶我我也喜欢，真的喜欢。', '姐姐让我跪我就跪，别赶我走。', '姐姐管着我，我才安心。'],
          '毒舌': ['气场够，不装，我认。', '这个强势我承认。', '总算有个不像服务员的。'],
          '海王': ['强势的我试过，确实带劲。', '这个气场可以，压得住场。', '别急着服软，我还能撑一会儿。']
        },
        'kindness': {
          '闷骚': ['……她对谁都很好，我注意到了。', '温柔这种东西藏不住的。', '嗯，细节里全是体贴。'],
          '直球': ['善良的女生真的很少见，我加分。', '对服务员都客气的，我加分。', '这种人才值得，我认真的。'],
          '舔狗': ['姐姐这么温柔，我什么都愿意给你。', '姐姐对谁都好，我有点吃醋，可还是喜欢。', '姐姐别对别人也这么好，我会难受。'],
          '毒舌': ['人不错，不装，我承认。', '这个教养我给好评。', '总算有个正常的。'],
          '海王': ['人缘好的我见过，她这个是真温柔。', '善良可以，但别当圣母，这个刚好。', '可以进名单，性格加分。']
        },
        'delinquency': {
          '闷骚': ['……她坏坏的，我居然有点心动。', '她笑起来那一下，很不乖。', '嗯，危险的感觉，很上头。'],
          '直球': ['坏一点才有意思，我直接说。', '我就吃这种不乖的。', '太乖的没劲，这个刚好。'],
          '舔狗': ['姐姐坏坏的，我更喜欢了，真的。', '姐姐别对我太坏，我会当真的。', '姐姐让我做什么都行，坏的也行。'],
          '毒舌': ['坏得挺有型，不油腻，我认。', '这个痞气我承认。', '至少不是装乖的。'],
          '海王': ['这种我试过，确实带劲。', '坏可以，但得聪明，这个还行。', '别急着上头，坏女人最会骗人。']
        },
        'natural musk': {
          '闷骚': ['……她身上的味道，我记住了。', '不是香水，是那种很自然的气息。', '嗯，靠近会心跳。'],
          '直球': ['这个味道真的很上头，我直接说。', '不是香水味，是女人味，懂？', '我闻一次就忘不掉。'],
          '舔狗': ['姐姐身上的味道，我闻一次就上头。', '姐姐别喷香水，这样就很好闻。', '姐姐让我靠近一点，就一点。'],
          '毒舌': ['味道不冲，挺好闻，我承认。', '这个体味勉强夸一句。', '至少不是香精味，难得。'],
          '海王': ['这个味道我闻过类似的，她这个更自然。', '体味可以，别太浓，这个刚好。', '别急着上头，味道好不代表别的行。']
        }
      },
      critique: {
        'big tits': {
          '闷骚': ['……太大了，我其实有点压不住，怕闷。', '这个尺寸看着就累，我有点退。', '嗯，我还是喜欢小一点的，别怪我。'],
          '直球': ['大是大，可垂了，我不吃这套。', '尺寸唬人，形状不行，下一个。', '别拿大当唯一卖点，我看腻了。'],
          '舔狗': ['姐姐的奶子我不敢说不好，可我真的有点怕。', '太大了，我有点接不住，姐姐别打我。', '我跪着说，这个尺寸我 hold 不住。'],
          '毒舌': ['大有什么用，形状塌了就是塌了。', '建议先练练，再谈尺寸，真的。', '这也叫好？你们要求真低。'],
          '海王': ['这个尺寸我试过类似的，手感一般。', '大归大，不够挺，我不回头。', '我朋友说，看着行，上手一般。']
        },
        'small tits': {
          '闷骚': ['……太小了，我没什么手感，有点空。', '我努力找感觉，还是差了点。', '嗯，这个尺寸我确实不太行。'],
          '直球': ['这也太平了吧，我都不好意思说。', '小的我忍不了，下一个。', '不是，就这？你认真的吗？'],
          '舔狗': ['姐姐的我都不敢嫌，可真的有点小。', '我很想夸，可手一放上去就沉默了。', '姐姐别怪我，这个尺寸我真的没感觉。'],
          '毒舌': ['小不是问题，小还没形才是问题。', '建议换个赛道，别硬撑。', '这也想上榜？谁给的勇气。'],
          '海王': ['这个尺寸我试过，确实差点意思。', '小可以，但得有手感，这个没有。', '我朋友说，太平了，我信。']
        },
        'plumpness': {
          '闷骚': ['……太胖了，我抱不动，真的。', '软是软，可压下来我喘不过气。', '嗯，这个我欣赏不来。'],
          '直球': ['胖就是胖，别说是丰腴，我不吃。', '这体格，先减减吧，我说真的。', '我不行，真的不行，下一个。'],
          '舔狗': ['姐姐我不嫌，可我确实有点抱不动。', '姐姐别生气，这个体重我腰受不了。', '我很想抱，可真的抱不起来，姐姐。'],
          '毒舌': ['丰腴和胖，中间隔着一个健身房。', '先报个腰围，再谈身材。', '这也能叫身材？我笑了。'],
          '海王': ['这个体型我试过，压得我喘不过气。', '肉可以，太多就是负担，我实话实说。', '我朋友说，见面有点震撼，我信。']
        },
        'muscles': {
          '闷骚': ['……太壮了，我有点压力，不太敢靠近。', '硬邦邦的，抱着不舒服。', '嗯，我还是喜欢软一点的。'],
          '直球': ['练这么大块干嘛，比我还壮，我不行。', '肌肉不等于好用，别搞错。', '我不吃这套，下一个。'],
          '舔狗': ['姐姐很厉害，可我有点不敢抱。', '姐姐别打我，这个体格我真的怕。', '我跪着说，我配不上这么壮的姐姐。'],
          '毒舌': ['练了半天，只会秀，别的呢？', '肌肉练到脑子里去了吧。', '这也叫身材？我只看到硬。'],
          '海王': ['这个体格我试过，太硬，不舒服。', '有肌肉可以，太多就没手感了。', '我朋友说，像抱了块石头，我信。']
        },
        'big butt': {
          '闷骚': ['……太大了，有点笨重，我出戏。', '走路都在晃，我没办法不看。', '嗯，这个我不太行。'],
          '直球': ['屁股大不等于好看，谢谢。', '这个尺寸我欣赏不来，真的。', '别拿这个当卖点，我不吃。'],
          '舔狗': ['姐姐我不嫌，可这个尺寸我有点怕。', '姐姐别生气，这个屁股我真的接不住。', '我很想夸，可实在太大了，姐姐。'],
          '毒舌': ['这屁股，坐下来能占两个座。', '建议先练练，别光长。', '大是大了，形呢？我找不到。'],
          '海王': ['这个尺寸我试过，太笨重，不灵活。', '大可以，但得有形，这个没有。', '我朋友说，见面有点幻灭，我信。']
        },
        'tight butt': {
          '闷骚': ['……太紧了，看着有点硬，我不喜欢。', '没什么肉，抱着会硌。', '嗯，这个我不太喜欢。'],
          '直球': ['紧过头了，像块板，我不行。', '没肉感，下一个。', '这个臀形太干瘪了，真的。'],
          '舔狗': ['姐姐很瘦，可我真的怕硌。', '姐姐别怪我，这个臀形我抱不住。', '我很想夸，可真的没肉，姐姐。'],
          '毒舌': ['紧是紧，扁平也是真扁平。', '瘦成纸片很有成就感吗？', '这也能夸？你们要求真低。'],
          '海王': ['这个臀形我试过，太瘦，没手感。', '紧可以，但得有肉，这个没有。', '我朋友说，抱着硌，我信。']
        },
        'tall': {
          '闷骚': ['……太高了，我说话要仰头，有点累。', '距离感太强，我够不着。', '嗯，我还是喜欢娇小一点的。'],
          '直球': ['高有什么用，又不能当饭吃。', '太高了，亲一下都费劲。', '我不吃身高这套，下一个。'],
          '舔狗': ['姐姐太高了，我抱都抱不到腰。', '姐姐别笑我，我真的够不着。', '我很想夸，可这个身高我有点慌。'],
          '毒舌': ['高是高了，比例呢？', '电线杆子也算优点？', '比例这东西，练不出来的。'],
          '海王': ['这个身高我试过，太高压迫感强。', '高可以，但得匀称，这个一般。', '我朋友说，像跟模特逛街，我信。']
        },
        'short': {
          '闷骚': ['……太矮了，我有点出戏，像带妹妹。', '站一起像带妹妹，我过不了这关。', '嗯，这个身高我不太行。'],
          '直球': ['太矮了，没气势，我提不起兴趣。', '这个身高，算了吧。', '我不行，真的不行。'],
          '舔狗': ['姐姐我不嫌矮，可我确实有点够不着。', '姐姐别生气，这个身高我抱起来像抱小孩。', '我很想夸，可真的有点小只，姐姐。'],
          '毒舌': ['矮不是问题，矮还没比例才是。', '这个身高也想上榜？', '省省吧，回去长个。'],
          '海王': ['这个身高我试过，太娇小，不尽兴。', '矮可以，但得有曲线，这个没有。', '我朋友说，像带妹妹，我信。']
        },
        'college-age people': {
          '闷骚': ['……太嫩了，像妹妹，我没什么兴趣。', '聊不到一块儿去，我有点累。', '嗯，我没什么兴趣。'],
          '直球': ['太幼稚了，我受不了。', '这个年纪还是算了吧。', '我要的是女人，不是同学。'],
          '舔狗': ['姐姐别嫌我小，我会努力的。', '我知道我幼稚，可我是真心的。', '姐姐给我一次机会，就一次。'],
          '毒舌': ['年纪小不是问题，脑子小才是。', '先学会自己洗衣服吧。', '这个年纪还想学人上榜？'],
          '海王': ['这个年纪我试过，太闹，累。', '嫩可以，但得懂事，这个不懂。', '我朋友说，像带小孩，我信。']
        },
        'older people': {
          '闷骚': ['……太老了，有代沟，我聊不下去。', '聊不到一起，我有点累。', '嗯，我还是喜欢同龄的。'],
          '直球': ['太老了，我妈都比他年轻。', '这个年纪我下不去手。', '别了吧，真的别了。'],
          '舔狗': ['姐姐我不嫌大，可我家里可能不同意。', '姐姐别生气，这个年纪我有点慌。', '我很想陪你，可我确实有点怕。'],
          '毒舌': ['年纪大不是问题，油腻才是。', '阿姨，别装了。', '这个年纪还想装嫩？'],
          '海王': ['这个年纪我试过，太油，不回头。', '大可以，但得保养，这个没有。', '我朋友说，像长辈，我信。']
        },
        'submissive vibe': {
          '闷骚': ['……太软了，没主见，我有点无聊。', '什么都听我的，我反而有点累。', '嗯，我还是想要个有想法的。'],
          '直球': ['太听话了，没劲，我提不起兴趣。', '我要的是女人，不是跟班。', '软成这样，我真的不行。'],
          '舔狗': ['姐姐太乖了，我反而不知道怎么好。', '姐姐别什么都听我的，我会慌。', '我很想保护你，可你太软了，姐姐。'],
          '毒舌': ['顺从是顺从，可像个影子。', '有点自己的想法会死吗？', '这也叫魅力？'],
          '海王': ['这个类型我试过，太闷，没意思。', '乖可以，但得像个人，这个不像。', '我朋友说，处着累，我信。']
        },
        'dominant vibe': {
          '闷骚': ['……太强势了，我有点怕，真的怕。', '什么都要管，我会窒息。', '嗯，我不喜欢被命令。'],
          '直球': ['强势过头就是控制狂。', '我不吃这一套，谢谢。', '别对我指手画脚。'],
          '舔狗': ['姐姐凶起来我有点怕，可我还是喜欢你。', '姐姐别真的生气，我听话就是了。', '我跪着说，这个强势我有点受不了。'],
          '毒舌': ['强势和没礼貌，是两回事。', '控制欲别包装成魅力。', '这也叫气场？我只看到没教养。'],
          '海王': ['这个类型我试过，太压人，累。', '强势可以，但得有分寸，这个没有。', '我朋友说，处着像坐牢，我信。']
        },
        'kindness': {
          '闷骚': ['……太老好人了，没棱角，我有点烦。', '谁求她都答应，我看着都累。', '嗯，善良过头就是软弱。'],
          '直球': ['老好人最没意思了。', '善良能当饭吃吗？', '我不吃这一套。'],
          '舔狗': ['姐姐太善良了，我怕你被人欺负。', '姐姐别对谁都好，我会吃醋。', '我很喜欢你，可你太好说话了，姐姐。'],
          '毒舌': ['善良是优点，无聊也是真的。', '好人卡收好，不谢。', '这也叫魅力？我只看到没脾气。'],
          '海王': ['这个类型我试过，太闷，没劲。', '善良可以，但得有趣，这个没有。', '我朋友说，处着像同事，我信。']
        },
        'delinquency': {
          '闷骚': ['……太混了，我有点怕，真的怕。', '不靠谱的感觉，让我退一步。', '嗯，我还是想要安稳的。'],
          '直球': ['混混就算了，别来沾边。', '坏可以，蠢不行。', '这个我直接 pass。'],
          '舔狗': ['姐姐别真的做坏事，我会担心的。', '姐姐坏一点我喜欢，可别太过。', '我很想陪你疯，可我胆子小，姐姐。'],
          '毒舌': ['不良习气不是魅力，是减分项。', '先把作业交了。', '这也叫帅？我只看到没救。'],
          '海王': ['这个类型我试过，太麻烦，不回头。', '坏可以，但得有底线，这个没有。', '我朋友说，离远点，我信。']
        },
        'natural musk': {
          '闷骚': ['……味道有点重，我退半步。', '不是香水的问题，是没洗干净。', '嗯，这个我接受不了。'],
          '直球': ['味太大了，先去洗澡。', '这不是女人味，是汗味。', '这味儿我真的受不了。'],
          '舔狗': ['姐姐我不嫌，可确实有点冲。', '姐姐别生气，我鼻子有点受不了。', '我很想靠近，可这个味道我有点晕，姐姐。'],
          '毒舌': ['体味和体臭，差一个字差很多。', '洗衣液了解一下。', '这也叫天然？我只闻到没洗澡。'],
          '海王': ['这个味道我试过，太冲，不回头。', '味道可以，但得干净，这个不干净。', '我朋友说，靠近想打喷嚏，我信。']
        }
      }
    },
    chaos: {
      praise: {
        '闷骚': ['……我投了，别问，问就是看着顺眼。', '嗯，就……挺好的，我其实没细看。', '我其实没看懂，但先赞一个，礼多人不怪。', '……这也能上榜啊，行吧，我点了。',
          '随便吧，反正我点了，你们随意。', '看起来还行，真的，我没骗你。', '我本来想划走的，手滑了，就当缘分。', '……嗯，{label}是吧，行，我记住了。',
          '我不管了，先支持一下，别问我理由。', '公道话：我不知道，但我觉得可以。', '……好。投票。别看我。', '今天心情好，投了，明天不一定。'],
        '直球': ['哈哈哈哈哈我投了，别问，问就是冲。', '冲就完事了兄弟们，别想那么多。', '这个我不管，先赞为敬，真的。', '别问，问就是支持，我说话算话。',
          '我直接一个五星，谁也别拦我。', '笑死，这也太离谱了，但我喜欢。', '投了投了，下一个，别磨叽。', '{label}？行吧，冲，我认。',
          '我不管别人怎么说，我站她，真的。', '兄弟们跟我一起按赞，快点。', '这榜我承包了哈哈哈哈，别抢。', '先赞后看，良好习惯，学我。'],
        '舔狗': ['啊啊啊我不管了我先冲，姐姐看看我。', '救命，我也不知道为什么，就是投了。', '呜呜呜反正我很可以，姐姐别笑我。', '谁懂啊，我手比脑子快，已经点了。',
          '我没了，先赞一个，姐姐回头看我。', '啊啊啊投了投了，姐姐别拦我。', '不管了，先爱一下，就一下。', '{label}？啊啊啊我投，我直接投。',
          '我哭，我居然点了赞，姐姐。', '反正我上头了，别拦我，拦不住。', '冲这个，我闭眼投，真的闭眼。', '救命，我怎么又投了，手不听使唤。'],
        '毒舌': ['行吧，我投了，别问，问就是无聊。', '这也能上榜，我笑了，真的笑了。', '随便点一个，反正都一样，我不挑。', '我投的是同情票，别误会。',
          '就这？……算了，投了，来都来了。', '{label}？我没什么好说的，赞，下一个。', '我怀疑我被盗号了，真的。', '这票投得我很不情愿，记着。',
          '行，给个面子，就一个。', '我投了，但我保留意见，永远保留。', '这榜越来越离谱了，我懒得说。', '算了，来都来了，点一个。'],
        '海王': ['我帮你们传一下，先赞，细节回头聊。', '这个我认识，投了，别问细节。', '兄弟们都说好，我跟一个，随大流。', '我这边收到风声，可以投，信我。',
          '群里已经传开了，我补一票，真的。', '这个我不好说，但先赞，礼多人不怪。', '{label}？我这有瓜，先投，回头讲。', '我朋友让我投的，我照做。',
          '这人有点来头，我投了，你们懂。', '口碑还行，我跟票，别掉队。', '我帮她说句好话，就一句。', '先赞，细节回头聊，我真有细节。']
      },
      critique: {
        '闷骚': ['……我踩了，别问，问就是没感觉。', '嗯，不太行，我也说不上来。', '我没什么感觉，就踩一下，别怪我。', '……这也能上？我有点不理解。',
          '我本来不想说的，但我踩了，真的。', '对不起，我手滑点了踩，将错就错。', '……不行，真的不行，别劝。', '嗯。踩。就这样。'],
        '直球': ['哈哈哈哈哈我踩了，别问，问就是爽。', '这什么玩意儿，踩，别废话。', '不行，下一个，别耽误我时间。', '我直接一个踩，谁也别拦我。',
          '别闹了，踩，真的。', '笑死，这也配上榜？我笑了。', '我踩得毫不犹豫，真的。', '冲这个，我反手一个踩，接着。'],
        '舔狗': ['呜呜呜我踩了，对不起，姐姐别怪我。', '啊啊啊不是我的菜，踩，姐姐别生气。', '救命，我下不去手夸，只能踩。', '我哭，我点了踩，姐姐。',
          '这个我不可以，踩了，姐姐别劝。', '呜呜，别怪我，我真的没感觉。', '我本来想投的，结果踩了，手滑。', '啊啊啊踩了踩了，停不下来。'],
        '毒舌': ['就这？踩，下一个，别磨叽。', '我笑了，踩，真的笑了。', '建议下榜，别占位置，谢谢。', '这票踩得我心安理得，真的。',
          '我没什么好说的，踩，就这样。', '{label}？笑死，踩，别怪我。', '这榜的门槛呢？我问真的。', '踩了，别谢我，应该的。'],
        '海王': ['这个我不好帮，踩了，别怪我。', '我朋友说不行，我踩，信我。', '群里都在劝退，我补一脚，真的。', '我这边收到的反馈不太好，踩。',
          '{label}？我这儿有黑料，踩。', '别传了，踩，真的别传。', '口碑崩了，我踩，不解释。', '我帮你们避个雷，踩，记着。']
      }
    }
  };

  var BROTHER_DOUBT = {
    '闷骚': ['……她之前不是{label}吗？我是不是记错了。', '我记得她{label}啊，怎么突然就改了。'],
    '直球': ['等等，她之前不是{label}吗？谁改的？', '她之前明明{label}，现在算什么？'],
    '舔狗': ['咦？她之前不是{label}吗？我记错了吗。', '啊？她不是{label}吗，怎么变了，姐姐。'],
    '毒舌': ['她不是{label}吗？什么时候的事，我怎么不知道。', '改口了？之前不是{label}吗，解释一下。'],
    '海王': ['我听到的版本是她{label}啊，现在又变了？', '群里说她{label}，怎么突然不一样了。']
  };


  var GAY_LINES = {
    rational: {
      praise: {
        'big dick': {
          '闷骚': ['……我不是故意看的，可他那个尺寸真的很显眼。', '我尽量不盯着看，最后还是没忍住。', '嗯，这个尺寸，确实让人有点走神。'],
          '直球': ['这尺寸我认，直接认，别跟我抢。', '光看这个尺寸，就够我记一阵子。', '大就是大，我不装，我喜欢。'],
          '舔狗': ['哥这尺寸也太犯规了，我求你看看我。', '我什么都可以做，只要哥让我碰一下。', '这尺寸我跪着看都行，真的。'],
          '毒舌': ['行吧，尺寸确实够，我勉强给个高分。', '本来想挑刺的，看到这个我先闭嘴。', '就冲这个尺寸，我给你一个临时好评。'],
          '海王': ['这个尺寸我见过类似的，但他这个手感应该不错。', '尺寸够，形状也在线，可以进我的名单。', '别急着吹，我见过更大的，但这个确实能打。']
        },
        'small dick': {
          '闷骚': ['……小的其实更合手，我不好意思说。', '不大，但很挺，我看着挺舒服。', '嗯，这种尺寸刚好，不用那么夸张。'],
          '直球': ['小的才好，别笑，我说真的。', '一手能握住，这才叫舒服。', '这个尺寸我能玩一晚上，真的。'],
          '舔狗': ['哥小小的也很可爱，我什么都喜欢。', '大小我都不挑，哥让我碰就行。', '小小的，我一手就能护住，哥。'],
          '毒舌': ['尺寸不大，但形状还行，我不挑。', '小不是问题，挺才是硬道理。', '行，这个我不吐槽，够用。'],
          '海王': ['小的我也有过，这个算挺的，可以。', '别嫌小，手感好的话一样上头。', '这个尺寸不抢眼，但耐看，我认。']
        },
        'plumpness': {
          '闷骚': ['……肉肉的，抱着应该很舒服。', '软一点反而让人放松，我承认。', '嗯，这种身材冬天抱着最舒服。'],
          '直球': ['我就喜欢有肉的，抱起来才叫抱。', '软软糯糯的，比骨头架子强。', '这个肉感我可以，直接可以。'],
          '舔狗': ['哥肉肉的好可爱，我抱着就不想撒手。', '软软的，我整个人都能陷进去，哥。', '哥别减肥，这样最好抱，真的。'],
          '毒舌': ['肉感这块我认，比干瘦的强。', '丰腴加分，我勉强给个好评。', '行，抱着不硌人，我承认。'],
          '海王': ['这种身材我试过，抱着确实舒服。', '肉感够，手感好，可以进名单。', '别嫌肉，软的有软的好，我懂。']
        },
        'muscles': {
          '闷骚': ['……他手臂线条很干净，我多看了两眼。', '不夸张，但很结实，我喜欢这种。', '嗯，这种身材抱起来应该很有力。'],
          '直球': ['这腰这腿，练过的就是不一样。', '有肌肉的男生才带劲，我认。', '这个线条我直接夸，别拦我。'],
          '舔狗': ['哥这身材也太绝了，我配不上。', '哥练得这么好，我什么都愿意做。', '这线条我跪着看，哥别笑我。'],
          '毒舌': ['练得还行，不夸张，我承认。', '这个线条挑不出毛病，算你赢。', '总算有个不是纸片人的，难得。'],
          '海王': ['这种身材我见过，他这个比例更好。', '有肌肉的男生，床上更有劲，我懂。', '练得不错，可以进我的名单。']
        },
        'big butt': {
          '闷骚': ['……他屁股很翘，我尽量不盯着看。', '从后面看会走神，我不是故意的。', '嗯，这个臀形，我记住了。'],
          '直球': ['这屁股我给满分，手感绝对好。', '这个臀形我直接夸，别跟我抢。', '后入的话，这个屁股绝了，我说真的。'],
          '舔狗': ['哥这屁股也太犯规了，我求你看看我。', '哥让我拍一下就好，就一下。', '这臀形我跪着看都行，哥。'],
          '毒舌': ['屁股这块确实可以，我承认。', '这个臀形勉强夸一句，别得意。', '行，这个我不挑，过关。'],
          '海王': ['这个屁股我见过类似的，他这个更翘。', '手感应该不错，可以进名单。', '别急着吹，我上手才知道，但看着行。']
        },
        'tight butt': {
          '闷骚': ['……他臀线很干净，我看了好几眼。', '紧实，穿裤子好看，我承认。', '嗯，从后面看很精神。'],
          '直球': ['这臀线我直接夸，穿牛仔裤绝了。', '紧实才好看，我认。', '这个线条我能看很久，真的。'],
          '舔狗': ['哥这臀线也太好看了，我配不上。', '哥穿什么都好看，我什么都愿意。', '这线条我跪着看，哥别赶我。'],
          '毒舌': ['线条不错，没赘肉，我挑不出。', '总算有个知道练的。', '行，这个臀形我给个好评。'],
          '海王': ['这种臀线我见过，他这个比例不错。', '紧实有紧实的好，我懂。', '可以进名单，但还得看别的。']
        },
        'tall': {
          '闷骚': ['……他个子很高，我站在旁边有点压力。', '长腿，我忍不住多看两眼。', '嗯，高个子男生，气场不一样。'],
          '直球': ['这腿这身高，我直接认。', '高个子男生才带劲，我吃这套。', '这个身高我给他加分，加很多。'],
          '舔狗': ['哥好高，我抬头看你脖子都酸。', '哥这身高，我站在旁边像小弟。', '哥让我牵一下手就好，我踮脚也行。'],
          '毒舌': ['身高这块没得说，高是真高。', '这个身高勉强加分，别驼背。', '行，至少不用我低头。'],
          '海王': ['高个子我试过，腿长确实不一样。', '这个身高可以，站一起有面子。', '别急着吹，比例好才算数。']
        },
        'short': {
          '闷骚': ['……他个子小小的，抱着刚刚好。', '不用仰头，我很喜欢这种感觉。', '嗯，娇小一点，让人想护着。'],
          '直球': ['矮个子才可爱，我一把就能抱起。', '小小的，抱着舒服，我认。', '这个身高我直接加分，可爱分。'],
          '舔狗': ['哥小小的好可爱，我一把就能抱住。', '哥别嫌自己矮，我最喜欢这样。', '哥让我抱一下就好，我不用踮脚。'],
          '毒舌': ['矮归矮，比例还行，我不挑。', '这个身高我不挑，至少不用踮脚。', '行，这个高度跟我说话刚好。'],
          '海王': ['娇小的我试过，抱着确实顺手。', '这个身高不抢眼，但耐看。', '别嫌矮，好用就行，我懂。']
        },
        'college-age people': {
          '闷骚': ['……同龄的，聊得来，我很珍惜。', '干干净净的，我喜欢这种。', '嗯，一起上课的感觉很好。'],
          '直球': ['就要大学年纪的，别太老。', '同龄才玩得到一块儿，代沟太累。', '这个年纪刚刚好，我直接加分。'],
          '舔狗': ['哥跟我差不多大，我是不是有机会。', '同龄的哥，我什么都愿意陪你做。', '哥别嫌我幼稚，我会长大的。'],
          '毒舌': ['年纪合适，没代沟，我承认。', '这个年纪勉强算清爽。', '至少不是老油条，难得。'],
          '海王': ['同龄的男生最好约，我见多了。', '这个年纪玩得开，可以。', '别急着定，同龄的我还认识几个。']
        },
        'older people': {
          '闷骚': ['……年长一点，会照顾人，我很吃这套。', '稳重的感觉，让我很安心。', '嗯，我不排斥比我大的。'],
          '直球': ['年长的才懂怎么疼人，我直接说。', '我就吃成熟这一套。', '别找小男生了，找这样的。'],
          '舔狗': ['哥比我大也没关系，我什么都听你的。', '哥成熟的样子，我真的很喜欢。', '哥让我照顾你，我学得很快。'],
          '毒舌': ['年纪大点至少不幼稚，我认。', '这个阅历勉强加分。', '总算有个会说话的。'],
          '海王': ['年长的我试过，确实会照顾人。', '这个年纪懂分寸，可以。', '别嫌大，成熟有成熟的好。']
        },
        'submissive vibe': {
          '闷骚': ['……他乖乖的，让人想欺负，我是不是很坏。', '他听话的样子，我有点心动。', '嗯，我说什么他都应，这种感觉很好。'],
          '直球': ['听话的男生最可爱，我直接说。', '我说了算，这种感觉真爽。', '乖一点，哥哥疼你，别怕。'],
          '舔狗': ['哥让我做什么我就做什么，我听话。', '哥别嫌我黏，我就想跟着你。', '哥说什么就是什么，我绝不顶嘴。'],
          '毒舌': ['听话，省心，这个我承认。', '这个顺从感勉强好评。', '至少不跟我抬杠，难得。'],
          '海王': ['乖的我试过，确实省心。', '这个类型好带，可以进名单。', '别急着夸，乖过头也没意思。']
        },
        'dominant vibe': {
          '闷骚': ['……他看我的时候，我不敢动，真的不敢。', '被按住的感觉，我居然喜欢。', '嗯，强势一点，我腿会软。'],
          '直球': ['强势的哥我直接投降。', '就喜欢这种压得住我的。', '别客气，我吃这套。'],
          '舔狗': ['哥凶我我也喜欢，真的喜欢。', '哥让我跪我就跪，别赶我走。', '哥管着我，我才安心。'],
          '毒舌': ['气场够，不装，我认。', '这个强势我承认。', '总算有个不像服务员的。'],
          '海王': ['强势的我试过，确实带劲。', '这个气场可以，压得住场。', '别急着服软，我还能撑一会儿。']
        },
        'kindness': {
          '闷骚': ['……他对谁都很好，我注意到了。', '温柔这种东西藏不住的。', '嗯，细节里全是体贴。'],
          '直球': ['善良的男生真的很少见，我加分。', '对服务员都客气的，我加分。', '这种人才值得，我认真的。'],
          '舔狗': ['哥这么温柔，我什么都愿意给你。', '哥对谁都好，我有点吃醋，可还是喜欢。', '哥别对别人也这么好，我会难受。'],
          '毒舌': ['人不错，不装，我承认。', '这个教养我给好评。', '总算有个正常的。'],
          '海王': ['人缘好的我见过，他这个是真温柔。', '善良可以，但别当圣母，这个刚好。', '可以进名单，性格加分。']
        },
        'delinquency': {
          '闷骚': ['……他坏坏的，我居然有点心动。', '他笑起来那一下，很不乖。', '嗯，危险的感觉，很上头。'],
          '直球': ['坏一点才有意思，我直接说。', '我就吃这种不乖的。', '太乖的没劲，这个刚好。'],
          '舔狗': ['哥坏坏的，我更喜欢了，真的。', '哥别对我太坏，我会当真的。', '哥让我做什么都行，坏的也行。'],
          '毒舌': ['坏得挺有型，不油腻，我认。', '这个痞气我承认。', '至少不是装乖的。'],
          '海王': ['这种我试过，确实带劲。', '坏可以，但得聪明，这个还行。', '别急着上头，坏男人最会骗人。']
        },
        'natural musk': {
          '闷骚': ['……他身上的味道，我记住了。', '不是香水，是那种很自然的气息。', '嗯，靠近会心跳。'],
          '直球': ['这个味道真的很上头，我直接说。', '不是香水味，是男人味，懂？', '我闻一次就忘不掉。'],
          '舔狗': ['哥身上的味道，我闻一次就上头。', '哥别喷香水，这样就很好闻。', '哥让我靠近一点，就一点。'],
          '毒舌': ['味道不冲，挺好闻，我承认。', '这个体味勉强夸一句。', '至少不是香精味，难得。'],
          '海王': ['这个味道我闻过类似的，他这个更自然。', '体味可以，别太浓，这个刚好。', '别急着上头，味道好不代表别的行。']
        }
      },
      critique: {
        'big dick': {
          '闷骚': ['……太大了，我其实有点怕，真的会进不去。', '这个尺寸让我往后躲，不是不喜欢，是怕。', '我承认它唬人，但我更想要舒服的。'],
          '直球': ['大就了不起啊？我最不吃这套。', '尺寸吓人，我直接 pass，别浪费时间。', '别拿大当唯一卖点，我看腻了。'],
          '舔狗': ['哥的尺寸我不敢嫌，可我真的有点怕。', '太大了，我接不住，哥别打我。', '我跪着说，这个尺寸我 hold 不住。'],
          '毒舌': ['大有什么用，形状塌了就是塌了。', '建议先练练，再谈尺寸。', '这也叫好？你们要求真低。'],
          '海王': ['这个尺寸我试过类似的，手感一般。', '大归大，不够挺，我不回头。', '我朋友说，看着行，上手一般。']
        },
        'small dick': {
          '闷骚': ['……太小了，我没什么手感，有点空。', '我努力找感觉，还是差了点。', '嗯，这个尺寸我确实不太行。'],
          '直球': ['这也太平了吧，我都不好意思说。', '小的我忍不了，下一个。', '不是，就这？你认真的吗？'],
          '舔狗': ['哥的我都不敢嫌，可真的有点小。', '我很想夸，可手一放上去就沉默了。', '哥别怪我，这个尺寸我真的没感觉。'],
          '毒舌': ['小不是问题，小还没形才是问题。', '建议换个赛道，别硬撑。', '这也想上榜？谁给的勇气。'],
          '海王': ['这个尺寸我试过，确实差点意思。', '小可以，但得有手感，这个没有。', '我朋友说，太平了，我信。']
        },
        'plumpness': {
          '闷骚': ['……太胖了，我抱不动，真的。', '软是软，可压下来我喘不过气。', '嗯，这个我欣赏不来。'],
          '直球': ['胖就是胖，别说是丰腴，我不吃。', '这体格，先减减吧，我说真的。', '我不行，真的不行，下一个。'],
          '舔狗': ['哥我不嫌，可我确实有点抱不动。', '哥别生气，这个体重我腰受不了。', '我很想抱，可真的抱不起来，哥。'],
          '毒舌': ['丰腴和胖，中间隔着一个健身房。', '先报个腰围，再谈身材。', '这也能叫身材？我笑了。'],
          '海王': ['这个体型我试过，压得我喘不过气。', '肉可以，太多就是负担，我实话实说。', '我朋友说，见面有点震撼，我信。']
        },
        'muscles': {
          '闷骚': ['……太壮了，我有点压力，不太敢靠近。', '硬邦邦的，抱着不舒服。', '嗯，我还是喜欢软一点的。'],
          '直球': ['练这么大块干嘛，比我还壮，我不行。', '肌肉不等于好用，别搞错。', '我不吃这套，下一个。'],
          '舔狗': ['哥很厉害，可我有点不敢抱。', '哥别打我，这个体格我真的怕。', '我跪着说，我配不上这么壮的哥。'],
          '毒舌': ['练了半天，只会秀，别的呢？', '肌肉练到脑子里去了吧。', '这也叫身材？我只看到硬。'],
          '海王': ['这个体格我试过，太硬，不舒服。', '有肌肉可以，太多就没手感了。', '我朋友说，像抱了块石头，我信。']
        },
        'big butt': {
          '闷骚': ['……太大了，有点笨重，我出戏。', '走路都在晃，我没办法不看。', '嗯，这个我不太行。'],
          '直球': ['屁股大不等于好看，谢谢。', '这个尺寸我欣赏不来，真的。', '别拿这个当卖点，我不吃。'],
          '舔狗': ['哥我不嫌，可这个尺寸我有点怕。', '哥别生气，这个屁股我真的接不住。', '我很想夸，可实在太大了，哥。'],
          '毒舌': ['这屁股，坐下来能占两个座。', '建议先练练，别光长。', '大是大了，形呢？我找不到。'],
          '海王': ['这个尺寸我试过，太笨重，不灵活。', '大可以，但得有形，这个没有。', '我朋友说，见面有点幻灭，我信。']
        },
        'tight butt': {
          '闷骚': ['……太紧了，看着有点硬，我不喜欢。', '没什么肉，抱着会硌。', '嗯，这个我不太喜欢。'],
          '直球': ['紧过头了，像块板，我不行。', '没肉感，下一个。', '这个臀形太干瘪了，真的。'],
          '舔狗': ['哥很瘦，可我真的怕硌。', '哥别怪我，这个臀形我抱不住。', '我很想夸，可真的没肉，哥。'],
          '毒舌': ['紧是紧，扁平也是真扁平。', '瘦成纸片很有成就感吗？', '这也能夸？你们要求真低。'],
          '海王': ['这个臀形我试过，太瘦，没手感。', '紧可以，但得有肉，这个没有。', '我朋友说，抱着硌，我信。']
        },
        'tall': {
          '闷骚': ['……太高了，我说话要仰头，有点累。', '距离感太强，我够不着。', '嗯，我还是喜欢娇小一点的。'],
          '直球': ['高有什么用，又不能当饭吃。', '太高了，亲一下都费劲。', '我不吃身高这套，下一个。'],
          '舔狗': ['哥太高了，我抱都抱不到腰。', '哥别笑我，我真的够不着。', '我很想夸，可这个身高我有点慌。'],
          '毒舌': ['高是高了，比例呢？', '电线杆子也算优点？', '比例这东西，练不出来的。'],
          '海王': ['这个身高我试过，太高压迫感强。', '高可以，但得匀称，这个一般。', '我朋友说，像跟模特逛街，我信。']
        },
        'short': {
          '闷骚': ['……太矮了，我有点出戏，像带弟弟。', '站一起像带弟弟，我过不了这关。', '嗯，这个身高我不太行。'],
          '直球': ['太矮了，没气势，我提不起兴趣。', '这个身高，算了吧。', '我不行，真的不行。'],
          '舔狗': ['哥我不嫌矮，可我确实有点够不着。', '哥别生气，这个身高我抱起来像抱小孩。', '我很想夸，可真的有点小只，哥。'],
          '毒舌': ['矮不是问题，矮还没比例才是。', '这个身高也想上榜？', '省省吧，回去长个。'],
          '海王': ['这个身高我试过，太娇小，不尽兴。', '矮可以，但得有曲线，这个没有。', '我朋友说，像带弟弟，我信。']
        },
        'college-age people': {
          '闷骚': ['……太嫩了，像弟弟，我没什么兴趣。', '聊不到一块儿去，我有点累。', '嗯，我没什么兴趣。'],
          '直球': ['太幼稚了，我受不了。', '这个年纪还是算了吧。', '我要的是男人，不是同学。'],
          '舔狗': ['哥别嫌我小，我会努力的。', '我知道我幼稚，可我是真心的。', '哥给我一次机会，就一次。'],
          '毒舌': ['年纪小不是问题，脑子小才是。', '先学会自己洗衣服吧。', '这个年纪还想学人上榜？'],
          '海王': ['这个年纪我试过，太闹，累。', '嫩可以，但得懂事，这个不懂。', '我朋友说，像带小孩，我信。']
        },
        'older people': {
          '闷骚': ['……太老了，有代沟，我聊不下去。', '聊不到一起，我有点累。', '嗯，我还是喜欢同龄的。'],
          '直球': ['太老了，我爸都比你年轻。', '这个年纪我下不去手。', '别了吧，真的别了。'],
          '舔狗': ['哥我不嫌大，可我家里可能不同意。', '哥别生气，这个年纪我有点慌。', '我很想陪你，可我确实有点怕。'],
          '毒舌': ['年纪大不是问题，油腻才是。', '叔叔，别装了。', '这个年纪还想装嫩？'],
          '海王': ['这个年纪我试过，太油，不回头。', '大可以，但得保养，这个没有。', '我朋友说，像长辈，我信。']
        },
        'submissive vibe': {
          '闷骚': ['……太软了，没主见，我有点无聊。', '什么都听我的，我反而有点累。', '嗯，我还是想要个有想法的。'],
          '直球': ['太听话了，没劲，我提不起兴趣。', '我要的是男人，不是跟班。', '软成这样，我真的不行。'],
          '舔狗': ['哥太乖了，我反而不知道怎么好。', '哥别什么都听我的，我会慌。', '我很想保护你，可你太软了，哥。'],
          '毒舌': ['顺从是顺从，可像个影子。', '有点自己的想法会死吗？', '这也叫魅力？'],
          '海王': ['这个类型我试过，太闷，没意思。', '乖可以，但得像个人，这个不像。', '我朋友说，处着累，我信。']
        },
        'dominant vibe': {
          '闷骚': ['……太强势了，我有点怕，真的怕。', '什么都要管，我会窒息。', '嗯，我不喜欢被命令。'],
          '直球': ['强势过头就是控制狂。', '我不吃这一套，谢谢。', '别对我指手画脚。'],
          '舔狗': ['哥凶起来我有点怕，可我还是喜欢你。', '哥别真的生气，我听话就是了。', '我跪着说，这个强势我有点受不了。'],
          '毒舌': ['强势和没礼貌，是两回事。', '控制欲别包装成魅力。', '这也叫气场？我只看到没教养。'],
          '海王': ['这个类型我试过，太压人，累。', '强势可以，但得有分寸，这个没有。', '我朋友说，处着像坐牢，我信。']
        },
        'kindness': {
          '闷骚': ['……太老好人了，没棱角，我有点烦。', '谁求他都答应，我看着都累。', '嗯，善良过头就是软弱。'],
          '直球': ['老好人最没意思了。', '善良能当饭吃吗？', '我不吃这一套。'],
          '舔狗': ['哥太善良了，我怕你被人欺负。', '哥别对谁都好，我会吃醋。', '我很喜欢你，可你太好说话了，哥。'],
          '毒舌': ['善良是优点，无聊也是真的。', '好人卡收好，不谢。', '这也叫魅力？我只看到没脾气。'],
          '海王': ['这个类型我试过，太闷，没劲。', '善良可以，但得有趣，这个没有。', '我朋友说，处着像同事，我信。']
        },
        'delinquency': {
          '闷骚': ['……太混了，我有点怕，真的怕。', '不靠谱的感觉，让我退一步。', '嗯，我还是想要安稳的。'],
          '直球': ['混混就算了，别来沾边。', '坏可以，蠢不行。', '这个我直接 pass。'],
          '舔狗': ['哥别真的做坏事，我会担心的。', '哥坏一点我喜欢，可别太过。', '我很想陪你疯，可我胆子小，哥。'],
          '毒舌': ['不良习气不是魅力，是减分项。', '先把作业交了。', '这也叫帅？我只看到没救。'],
          '海王': ['这个类型我试过，太麻烦，不回头。', '坏可以，但得有底线，这个没有。', '我朋友说，离远点，我信。']
        },
        'natural musk': {
          '闷骚': ['……味道有点重，我退半步。', '不是香水的问题，是没洗干净。', '嗯，这个我接受不了。'],
          '直球': ['味太大了，先去洗澡。', '这不是男人味，是汗味。', '这味儿我真的受不了。'],
          '舔狗': ['哥我不嫌，可确实有点冲。', '哥别生气，我鼻子有点受不了。', '我很想靠近，可这个味道我有点晕，哥。'],
          '毒舌': ['体味和体臭，差一个字差很多。', '洗衣液了解一下。', '这也叫天然？我只闻到没洗澡。'],
          '海王': ['这个味道我试过，太冲，不回头。', '味道可以，但得干净，这个不干净。', '我朋友说，靠近想打喷嚏，我信。']
        }
      }
    },
    chaos: {
      praise: {
        '闷骚': ['……我投了，别问，问就是看着顺眼。', '嗯，就……挺好的，我其实没细看。', '我其实没看懂，但先赞一个，礼多人不怪。', '……这也能上榜啊，行吧，我点了。',
          '随便吧，反正我点了，你们随意。', '看起来还行，真的，我没骗你。', '我本来想划走的，手滑了，就当缘分。', '……嗯，{label}是吧，行，我记住了。',
          '我不管了，先支持一下，别问我理由。', '公道话：我不知道，但我觉得可以。', '……好。投票。别看我。', '今天心情好，投了，明天不一定。'],
        '直球': ['哈哈哈哈哈我投了，别问，问就是冲。', '冲就完事了兄弟们，别想那么多。', '这个我不管，先赞为敬，真的。', '别问，问就是支持，我说话算话。',
          '我直接一个五星，谁也别拦我。', '笑死，这也太离谱了，但我喜欢。', '投了投了，下一个，别磨叽。', '{label}？行吧，冲，我认。',
          '我不管别人怎么说，我站他，真的。', '兄弟们跟我一起按赞，快点。', '这榜我承包了哈哈哈哈，别抢。', '先赞后看，良好习惯，学我。'],
        '舔狗': ['啊啊啊我不管了我先冲，哥看看我。', '救命，我也不知道为什么，就是投了。', '呜呜呜反正我很可以，哥别笑我。', '谁懂啊，我手比脑子快，已经点了。',
          '我没了，先赞一个，哥回头看我。', '啊啊啊投了投了，哥别拦我。', '不管了，先爱一下，就一下。', '{label}？啊啊啊我投，我直接投。',
          '我哭，我居然点了赞，哥。', '反正我上头了，别拦我，拦不住。', '冲这个，我闭眼投，真的闭眼。', '救命，我怎么又投了，手不听使唤。'],
        '毒舌': ['行吧，我投了，别问，问就是无聊。', '这也能上榜，我笑了，真的笑了。', '随便点一个，反正都一样，我不挑。', '我投的是同情票，别误会。',
          '就这？……算了，投了，来都来了。', '{label}？我没什么好说的，赞，下一个。', '我怀疑我被盗号了，真的。', '这票投得我很不情愿，记着。',
          '行，给个面子，就一个。', '我投了，但我保留意见，永远保留。', '这榜越来越离谱了，我懒得说。', '算了，来都来了，点一个。'],
        '海王': ['我帮你们传一下，先赞，细节回头聊。', '这个我认识，投了，别问细节。', '兄弟们都说好，我跟一个，随大流。', '我这边收到风声，可以投，信我。',
          '群里已经传开了，我补一票，真的。', '这个我不好说，但先赞，礼多人不怪。', '{label}？我这有瓜，先投，回头讲。', '我朋友让我投的，我照做。',
          '这人有点来头，我投了，你们懂。', '口碑还行，我跟票，别掉队。', '我帮他说句好话，就一句。', '先赞，细节回头聊，我真有细节。']
      },
      critique: {
        '闷骚': ['……我踩了，别问，问就是没感觉。', '嗯，不太行，我也说不上来。', '我没什么感觉，就踩一下，别怪我。', '……这也能上？我有点不理解。',
          '我本来不想说的，但我踩了，真的。', '对不起，我手滑点了踩，将错就错。', '……不行，真的不行，别劝。', '嗯。踩。就这样。'],
        '直球': ['哈哈哈哈哈我踩了，别问，问就是爽。', '这什么玩意儿，踩，别废话。', '不行，下一个，别耽误我时间。', '我直接一个踩，谁也别拦我。',
          '别闹了，踩，真的。', '笑死，这也配上榜？我笑了。', '我踩得毫不犹豫，真的。', '冲这个，我反手一个踩，接着。'],
        '舔狗': ['呜呜呜我踩了，对不起，哥别怪我。', '啊啊啊不是我的菜，踩，哥别生气。', '救命，我下不去手夸，只能踩。', '我哭，我点了踩，哥。',
          '这个我不可以，踩了，哥别劝。', '呜呜，别怪我，我真的没感觉。', '我本来想投的，结果踩了，手滑。', '啊啊啊踩了踩了，停不下来。'],
        '毒舌': ['就这？踩，下一个，别磨叽。', '我笑了，踩，真的笑了。', '建议下榜，别占位置，谢谢。', '这票踩得我心安理得，真的。',
          '我没什么好说的，踩，就这样。', '{label}？笑死，踩，别怪我。', '这榜的门槛呢？我问真的。', '踩了，别谢我，应该的。'],
        '海王': ['这个我不好帮，踩了，别怪我。', '我朋友说不行，我踩，信我。', '群里都在劝退，我补一脚，真的。', '我这边收到的反馈不太好，踩。',
          '{label}？我这儿有黑料，踩。', '别传了，踩，真的别传。', '口碑崩了，我踩，不解释。', '我帮你们避个雷，踩，记着。']
      }
    }
  };

  var GAY_DOUBT = {
    '闷骚': ['……他之前不是{label}吗？我是不是记错了。', '我记得他{label}啊，怎么突然就改了。'],
    '直球': ['等等，他之前不是{label}吗？谁改的？', '他之前明明{label}，现在算什么？'],
    '舔狗': ['咦？他之前不是{label}吗？我记错了吗。', '啊？他不是{label}吗，怎么变了，哥。'],
    '毒舌': ['他不是{label}吗？什么时候的事，我怎么不知道。', '改口了？之前不是{label}吗，解释一下。'],
    '海王': ['我听到的版本是他{label}啊，现在又变了？', '群里说他{label}，怎么突然不一样了。']
  };

  var LESBIAN_LINES = {
    rational: {
      praise: {
        'big tits': {
          '闷骚': ['……她那里真的很软，我不好意思多看。', '我不是故意盯着，可真的很明显。', '嗯，这种尺寸，埋进去应该很舒服。'],
          '张扬': ['这胸也太犯规了，我直接夸。', '别的不说，这个尺寸我认。', '姐妹们，这条真的可以冲。'],
          '花痴': ['啊啊啊好软好想埋进去，我没了。', '救命，这个尺寸真的会让人上头。', '谁懂，女孩子的胸真的太香了。'],
          '毒舌': ['行吧，胸确实大，我勉强给个高分。', '本来想挑刺的，看到这个我先闭嘴。', '就冲这个尺寸，我给个临时好评。'],
          '交际花': ['这个我听过，手感是真好，不是吹的。', '姐妹群里已经讨论过了，评价很高。', '这种身材很抢手，别犹豫，真的。']
        },
        'small tits': {
          '闷骚': ['……小的其实更合手，我不好意思说。', '不大，但很挺，我看着很舒服。', '嗯，这种尺寸刚好，不用那么夸张。'],
          '张扬': ['小的才好，别笑，我说真的。', '一手能握住，这才叫舒服。', '这个尺寸我能玩一晚上，真的。'],
          '花痴': ['小小的也很可爱，我什么都喜欢。', '大小我都不挑，她让我碰就行。', '小小的，我一手就能护住，姐姐。'],
          '毒舌': ['尺寸不大，但形状还行，我不挑。', '小不是问题，挺才是硬道理。', '行，这个我不吐槽，够用。'],
          '交际花': ['小的我也有过，这个算挺的，可以。', '别嫌小，手感好的话一样上头。', '这个尺寸不抢眼，但耐看，我认。']
        },
        'plumpness': {
          '闷骚': ['……肉肉的，抱着应该很舒服。', '软一点反而让人放松，我承认。', '嗯，这种身材冬天抱着最舒服。'],
          '张扬': ['我就喜欢有肉的，抱起来才叫抱。', '软软糯糯的，比骨头架子强。', '这个肉感我可以，直接可以。'],
          '花痴': ['姐姐肉肉的好可爱，我抱着就不想撒手。', '软软的，我整个人都能陷进去，姐姐。', '姐姐别减肥，这样最好抱，真的。'],
          '毒舌': ['肉感这块我认，比干瘦的强。', '丰腴加分，我勉强给个好评。', '行，抱着不硌人，我承认。'],
          '交际花': ['这种身材我试过，抱着确实舒服。', '肉感够，手感好，可以进名单。', '别嫌肉，软的有软的好，我懂。']
        },
        'muscles': {
          '闷骚': ['……她手臂线条很干净，我多看了两眼。', '不夸张，但很结实，我喜欢这种。', '嗯，这种身材抱起来应该很有力。'],
          '张扬': ['这腰这腿，练过的就是不一样。', '有肌肉的女生才带劲，我认。', '这个线条我直接夸，别拦我。'],
          '花痴': ['姐姐这身材也太绝了，我配不上。', '姐姐练得这么好，我什么都愿意做。', '这线条我跪着看，姐姐别笑我。'],
          '毒舌': ['练得还行，不夸张，我承认。', '这个线条挑不出毛病，算你赢。', '总算有个不是纸片人的，难得。'],
          '交际花': ['这种身材我见过，她这个比例更好。', '有肌肉的女生，床上更有劲，我懂。', '练得不错，可以进我的名单。']
        },
        'big butt': {
          '闷骚': ['……她屁股很翘，我尽量不盯着看。', '从后面看会走神，我不是故意的。', '嗯，这个臀形，我记住了。'],
          '张扬': ['这屁股我给满分，手感绝对好。', '这个臀形我直接夸，别跟我抢。', '别的不说，这个臀形绝了，我说真的。'],
          '花痴': ['姐姐这屁股也太犯规了，我求你看看我。', '姐姐让我拍一下就好，就一下。', '这臀形我跪着看都行，姐姐。'],
          '毒舌': ['屁股这块确实可以，我承认。', '这个臀形勉强夸一句，别得意。', '行，这个我不挑，过关。'],
          '交际花': ['这个屁股我见过类似的，她这个更翘。', '手感应该不错，可以进名单。', '别急着吹，我上手才知道，但看着行。']
        },
        'tight butt': {
          '闷骚': ['……她臀线很干净，我看了好几眼。', '紧实，穿裤子好看，我承认。', '嗯，从后面看很精神。'],
          '张扬': ['这臀线我直接夸，穿牛仔裤绝了。', '紧实才好看，我认。', '这个线条我能看很久，真的。'],
          '花痴': ['姐姐这臀线也太好看了，我配不上。', '姐姐穿什么都好看，我什么都愿意。', '这线条我跪着看，姐姐别赶我。'],
          '毒舌': ['线条不错，没赘肉，我挑不出。', '总算有个知道练的。', '行，这个臀形我给个好评。'],
          '交际花': ['这种臀线我见过，她这个比例不错。', '紧实有紧实的好，我懂。', '可以进名单，但还得看别的。']
        },
        'tall': {
          '闷骚': ['……她个子很高，我站在旁边有点压力。', '长腿，我忍不住多看两眼。', '嗯，高个子女生，气场不一样。'],
          '张扬': ['这腿这身高，我直接认。', '高个子女生才带劲，我吃这套。', '这个身高我给她加分，加很多。'],
          '花痴': ['姐姐好高，我抬头看你脖子都酸。', '姐姐这身高，我站在旁边像妹妹。', '姐姐让我牵一下手就好，我踮脚也行。'],
          '毒舌': ['身高这块没得说，高是真高。', '这个身高勉强加分，别驼背。', '行，至少不用我低头。'],
          '交际花': ['高个子我试过，腿长确实不一样。', '这个身高可以，站一起有面子。', '别急着吹，比例好才算数。']
        },
        'short': {
          '闷骚': ['……她个子小小的，抱着刚刚好。', '不用仰头，我很喜欢这种感觉。', '嗯，娇小一点，让人想护着。'],
          '张扬': ['矮个子才可爱，我一把就能抱起。', '小小的，抱着舒服，我认。', '这个身高我直接加分，可爱分。'],
          '花痴': ['姐姐小小的好可爱，我一把就能抱住。', '姐姐别嫌自己矮，我最喜欢这样。', '姐姐让我抱一下就好，我不用踮脚。'],
          '毒舌': ['矮归矮，比例还行，我不挑。', '这个身高我不挑，至少不用踮脚。', '行，这个高度跟我说话刚好。'],
          '交际花': ['娇小的我试过，抱着确实顺手。', '这个身高不抢眼，但耐看。', '别嫌矮，好用就行，我懂。']
        },
        'college-age people': {
          '闷骚': ['……同龄的，聊得来，我很珍惜。', '干干净净的，我喜欢这种。', '嗯，一起上课的感觉很好。'],
          '张扬': ['就要大学年纪的，别太老。', '同龄才玩得到一块儿，代沟太累。', '这个年纪刚刚好，我直接加分。'],
          '花痴': ['姐姐跟我差不多大，我是不是有机会。', '同龄的姐姐，我什么都愿意陪你做。', '姐姐别嫌我幼稚，我会长大的。'],
          '毒舌': ['年纪合适，没代沟，我承认。', '这个年纪勉强算清爽。', '至少不是老油条，难得。'],
          '交际花': ['同龄的女生最好约，我见多了。', '这个年纪玩得开，可以。', '别急着定，同龄的我还认识几个。']
        },
        'older people': {
          '闷骚': ['……年长一点，会照顾人，我很吃这套。', '稳重的感觉，让我很安心。', '嗯，我不排斥比我大的。'],
          '张扬': ['年长的才懂怎么疼人，我直接说。', '我就吃成熟这一套。', '别找小女生了，找这样的。'],
          '花痴': ['姐姐比我大也没关系，我什么都听你的。', '姐姐成熟的样子，我真的很喜欢。', '姐姐让我照顾你，我学得很快。'],
          '毒舌': ['年纪大点至少不幼稚，我认。', '这个阅历勉强加分。', '总算有个会说话的。'],
          '交际花': ['年长的我试过，确实会照顾人。', '这个年纪懂分寸，可以。', '别嫌大，成熟有成熟的好。']
        },
        'submissive vibe': {
          '闷骚': ['……她乖乖的，让人想欺负，我是不是很坏。', '她听话的样子，我有点心动。', '嗯，我说什么她都应，这种感觉很好。'],
          '张扬': ['听话的女生最可爱，我直接说。', '我说了算，这种感觉真爽。', '乖一点，姐姐疼你，别怕。'],
          '花痴': ['姐姐让我做什么我就做什么，我听话。', '姐姐别嫌我黏，我就想跟着你。', '姐姐说什么就是什么，我绝不顶嘴。'],
          '毒舌': ['听话，省心，这个我承认。', '这个顺从感勉强好评。', '至少不跟我抬杠，难得。'],
          '交际花': ['乖的我试过，确实省心。', '这个类型好带，可以进名单。', '别急着夸，乖过头也没意思。']
        },
        'dominant vibe': {
          '闷骚': ['……她看我的时候，我不敢动，真的不敢。', '被按住的感觉，我居然喜欢。', '嗯，强势一点，我腿会软。'],
          '张扬': ['强势的姐姐我直接投降。', '就喜欢这种压得住我的。', '别客气，我吃这套。'],
          '花痴': ['姐姐凶我我也喜欢，真的喜欢。', '姐姐让我跪我就跪，别赶我走。', '姐姐管着我，我才安心。'],
          '毒舌': ['气场够，不装，我认。', '这个强势我承认。', '总算有个不像服务员的。'],
          '交际花': ['强势的我试过，确实带劲。', '这个气场可以，压得住场。', '别急着服软，我还能撑一会儿。']
        },
        'kindness': {
          '闷骚': ['……她对谁都很好，我注意到了。', '温柔这种东西藏不住的。', '嗯，细节里全是体贴。'],
          '张扬': ['善良的女生真的很少见，我加分。', '对服务员都客气的，我加分。', '这种人才值得，我认真的。'],
          '花痴': ['姐姐这么温柔，我什么都愿意给你。', '姐姐对谁都好，我有点吃醋，可还是喜欢。', '姐姐别对别人也这么好，我会难受。'],
          '毒舌': ['人不错，不装，我承认。', '这个教养我给好评。', '总算有个正常的。'],
          '交际花': ['人缘好的我见过，她这个是真温柔。', '善良可以，但别当圣母，这个刚好。', '可以进名单，性格加分。']
        },
        'delinquency': {
          '闷骚': ['……她坏坏的，我居然有点心动。', '她笑起来那一下，很不乖。', '嗯，危险的感觉，很上头。'],
          '张扬': ['坏一点才有意思，我直接说。', '我就吃这种不乖的。', '太乖的没劲，这个刚好。'],
          '花痴': ['姐姐坏坏的，我更喜欢了，真的。', '姐姐别对我太坏，我会当真的。', '姐姐让我做什么都行，坏的也行。'],
          '毒舌': ['坏得挺有型，不油腻，我认。', '这个痞气我承认。', '至少不是装乖的。'],
          '交际花': ['这种我试过，确实带劲。', '坏可以，但得聪明，这个还行。', '别急着上头，坏女人最会骗人。']
        },
        'natural musk': {
          '闷骚': ['……她身上的味道，我记住了。', '不是香水，是那种很自然的气息。', '嗯，靠近会心跳。'],
          '张扬': ['这个味道真的很上头，我直接说。', '不是香水味，是女人味，懂？', '我闻一次就忘不掉。'],
          '花痴': ['姐姐身上的味道，我闻一次就上头。', '姐姐别喷香水，这样就很好闻。', '姐姐让我靠近一点，就一点。'],
          '毒舌': ['味道不冲，挺好闻，我承认。', '这个体味勉强夸一句。', '至少不是香精味，难得。'],
          '交际花': ['这个味道我闻过类似的，她这个更自然。', '体味可以，别太浓，这个刚好。', '别急着上头，味道好不代表别的行。']
        }
      },
      critique: {
        'big tits': {
          '闷骚': ['……太大了，我其实有点压不住。', '这个尺寸看着就累，我有点退。', '嗯，我还是喜欢小一点的。'],
          '张扬': ['大是大，可垂了，我不吃这套。', '尺寸唬人，形状不行，下一个。', '别拿大当唯一卖点，我看腻了。'],
          '花痴': ['呜，太大了，我有点接不住。', '这个尺寸我 hold 不住，姐姐别打我。', '不是心动，是有点怕。'],
          '毒舌': ['大有什么用，形状塌了就是塌了。', '建议先练练，再谈尺寸。', '这也叫好？你们要求真低。'],
          '交际花': ['这个尺寸我试过类似的，手感一般。', '大归大，不够挺，我不回头。', '我朋友说，看着行，上手一般。']
        },
        'small tits': {
          '闷骚': ['……太小了，我没什么手感，有点空。', '我努力找感觉，还是差了点。', '嗯，这个尺寸我确实不太行。'],
          '张扬': ['这也太平了吧，我都不好意思说。', '小的我忍不了，下一个。', '不是，就这？你认真的吗？'],
          '花痴': ['姐姐的我都不敢嫌，可真的有点小。', '我很想夸，可手一放上去就沉默了。', '姐姐别怪我，这个尺寸我真的没感觉。'],
          '毒舌': ['小不是问题，小还没形才是问题。', '建议换个赛道，别硬撑。', '这也想上榜？谁给的勇气。'],
          '交际花': ['这个尺寸我试过，确实差点意思。', '小可以，但得有手感，这个没有。', '我朋友说，太平了，我信。']
        },
        'plumpness': {
          '闷骚': ['……太胖了，我抱不动，真的。', '软是软，可压下来我喘不过气。', '嗯，这个我欣赏不来。'],
          '张扬': ['胖就是胖，别说是丰腴，我不吃。', '这体格，先减减吧，我说真的。', '我不行，真的不行，下一个。'],
          '花痴': ['姐姐我不嫌，可我确实有点抱不动。', '姐姐别生气，这个体重我腰受不了。', '我很想抱，可真的抱不起来，姐姐。'],
          '毒舌': ['丰腴和胖，中间隔着一个健身房。', '先报个腰围，再谈身材。', '这也能叫身材？我笑了。'],
          '交际花': ['这个体型我试过，压得我喘不过气。', '肉可以，太多就是负担，我实话实说。', '我朋友说，见面有点震撼，我信。']
        },
        'muscles': {
          '闷骚': ['……太壮了，我有点压力，不太敢靠近。', '硬邦邦的，抱着不舒服。', '嗯，我还是喜欢软一点的。'],
          '张扬': ['练这么大块干嘛，比我还壮，我不行。', '肌肉不等于好用，别搞错。', '我不吃这套，下一个。'],
          '花痴': ['姐姐很厉害，可我有点不敢抱。', '姐姐别打我，这个体格我真的怕。', '我跪着说，我配不上这么壮的姐姐。'],
          '毒舌': ['练了半天，只会秀，别的呢？', '肌肉练到脑子里去了吧。', '这也叫身材？我只看到硬。'],
          '交际花': ['这个体格我试过，太硬，不舒服。', '有肌肉可以，太多就没手感了。', '我朋友说，像抱了块石头，我信。']
        },
        'big butt': {
          '闷骚': ['……太大了，有点笨重，我出戏。', '走路都在晃，我没办法不看。', '嗯，这个我不太行。'],
          '张扬': ['屁股大不等于好看，谢谢。', '这个尺寸我欣赏不来，真的。', '别拿这个当卖点，我不吃。'],
          '花痴': ['姐姐我不嫌，可这个尺寸我有点怕。', '姐姐别生气，这个屁股我真的接不住。', '我很想夸，可实在太大了，姐姐。'],
          '毒舌': ['这屁股，坐下来能占两个座。', '建议先练练，别光长。', '大是大了，形呢？我找不到。'],
          '交际花': ['这个尺寸我试过，太笨重，不灵活。', '大可以，但得有形，这个没有。', '我朋友说，见面有点幻灭，我信。']
        },
        'tight butt': {
          '闷骚': ['……太紧了，看着有点硬，我不喜欢。', '没什么肉，抱着会硌。', '嗯，这个我不太喜欢。'],
          '张扬': ['紧过头了，像块板，我不行。', '没肉感，下一个。', '这个臀形太干瘪了，真的。'],
          '花痴': ['姐姐很瘦，可我真的怕硌。', '姐姐别怪我，这个臀形我抱不住。', '我很想夸，可真的没肉，姐姐。'],
          '毒舌': ['紧是紧，扁平也是真扁平。', '瘦成纸片很有成就感吗？', '这也能夸？你们要求真低。'],
          '交际花': ['这个臀形我试过，太瘦，没手感。', '紧可以，但得有肉，这个没有。', '我朋友说，抱着硌，我信。']
        },
        'tall': {
          '闷骚': ['……太高了，我说话要仰头，有点累。', '距离感太强，我够不着。', '嗯，我还是喜欢娇小一点的。'],
          '张扬': ['高有什么用，又不能当饭吃。', '太高了，亲一下都费劲。', '我不吃身高这套，下一个。'],
          '花痴': ['姐姐太高了，我抱都抱不到腰。', '姐姐别笑我，我真的够不着。', '我很想夸，可这个身高我有点慌。'],
          '毒舌': ['高是高了，比例呢？', '电线杆子也算优点？', '比例这东西，练不出来的。'],
          '交际花': ['这个身高我试过，太高压迫感强。', '高可以，但得匀称，这个一般。', '我朋友说，像跟模特逛街，我信。']
        },
        'short': {
          '闷骚': ['……太矮了，我有点出戏，像带妹妹。', '站一起像带妹妹，我过不了这关。', '嗯，这个身高我不太行。'],
          '张扬': ['太矮了，没气势，我提不起兴趣。', '这个身高，算了吧。', '我不行，真的不行。'],
          '花痴': ['姐姐我不嫌矮，可我确实有点够不着。', '姐姐别生气，这个身高我抱起来像抱小孩。', '我很想夸，可真的有点小只，姐姐。'],
          '毒舌': ['矮不是问题，矮还没比例才是。', '这个身高也想上榜？', '省省吧，回去长个。'],
          '交际花': ['这个身高我试过，太娇小，不尽兴。', '矮可以，但得有曲线，这个没有。', '我朋友说，像带妹妹，我信。']
        },
        'college-age people': {
          '闷骚': ['……太嫩了，像妹妹，我没什么兴趣。', '聊不到一块儿去，我有点累。', '嗯，我没什么兴趣。'],
          '张扬': ['太幼稚了，我受不了。', '这个年纪还是算了吧。', '我要的是女人，不是同学。'],
          '花痴': ['姐姐别嫌我小，我会努力的。', '我知道我幼稚，可我是真心的。', '姐姐给我一次机会，就一次。'],
          '毒舌': ['年纪小不是问题，脑子小才是。', '先学会自己洗衣服吧。', '这个年纪还想学人上榜？'],
          '交际花': ['这个年纪我试过，太闹，累。', '嫩可以，但得懂事，这个不懂。', '我朋友说，像带小孩，我信。']
        },
        'older people': {
          '闷骚': ['……太老了，有代沟，我聊不下去。', '聊不到一起，我有点累。', '嗯，我还是喜欢同龄的。'],
          '张扬': ['太老了，我妈都比你年轻。', '这个年纪我下不去手。', '别了吧，真的别了。'],
          '花痴': ['姐姐我不嫌大，可我家里可能不同意。', '姐姐别生气，这个年纪我有点慌。', '我很想陪你，可我确实有点怕。'],
          '毒舌': ['年纪大不是问题，油腻才是。', '阿姨，别装了。', '这个年纪还想装嫩？'],
          '交际花': ['这个年纪我试过，太油，不回头。', '大可以，但得保养，这个没有。', '我朋友说，像长辈，我信。']
        },
        'submissive vibe': {
          '闷骚': ['……太软了，没主见，我有点无聊。', '什么都听我的，我反而有点累。', '嗯，我还是想要个有想法的。'],
          '张扬': ['太听话了，没劲，我提不起兴趣。', '我要的是女人，不是跟班。', '软成这样，我真的不行。'],
          '花痴': ['姐姐太乖了，我反而不知道怎么好。', '姐姐别什么都听我的，我会慌。', '我很想保护你，可你太软了，姐姐。'],
          '毒舌': ['顺从是顺从，可像个影子。', '有点自己的想法会死吗？', '这也叫魅力？'],
          '交际花': ['这个类型我试过，太闷，没意思。', '乖可以，但得像个人，这个不像。', '我朋友说，处着累，我信。']
        },
        'dominant vibe': {
          '闷骚': ['……太强势了，我有点怕，真的怕。', '什么都要管，我会窒息。', '嗯，我不喜欢被命令。'],
          '张扬': ['强势过头就是控制狂。', '我不吃这一套，谢谢。', '别对我指手画脚。'],
          '花痴': ['姐姐凶起来我有点怕，可我还是喜欢你。', '姐姐别真的生气，我听话就是了。', '我跪着说，这个强势我有点受不了。'],
          '毒舌': ['强势和没礼貌，是两回事。', '控制欲别包装成魅力。', '这也叫气场？我只看到没教养。'],
          '交际花': ['这个类型我试过，太压人，累。', '强势可以，但得有分寸，这个没有。', '我朋友说，处着像坐牢，我信。']
        },
        'kindness': {
          '闷骚': ['……太老好人了，没棱角，我有点烦。', '谁求她都答应，我看着都累。', '嗯，善良过头就是软弱。'],
          '张扬': ['老好人最没意思了。', '善良能当饭吃吗？', '我不吃这一套。'],
          '花痴': ['姐姐太善良了，我怕你被人欺负。', '姐姐别对谁都好，我会吃醋。', '我很喜欢你，可你太好说话了，姐姐。'],
          '毒舌': ['善良是优点，无聊也是真的。', '好人卡收好，不谢。', '这也叫魅力？我只看到没脾气。'],
          '交际花': ['这个类型我试过，太闷，没劲。', '善良可以，但得有趣，这个没有。', '我朋友说，处着像同事，我信。']
        },
        'delinquency': {
          '闷骚': ['……太混了，我有点怕，真的怕。', '不靠谱的感觉，让我退一步。', '嗯，我还是想要安稳的。'],
          '张扬': ['混混就算了，别来沾边。', '坏可以，蠢不行。', '这个我直接 pass。'],
          '花痴': ['姐姐别真的做坏事，我会担心的。', '姐姐坏一点我喜欢，可别太过。', '我很想陪你疯，可我胆子小，姐姐。'],
          '毒舌': ['不良习气不是魅力，是减分项。', '先把作业交了。', '这也叫帅？我只看到没救。'],
          '交际花': ['这个类型我试过，太麻烦，不回头。', '坏可以，但得有底线，这个没有。', '我朋友说，离远点，我信。']
        },
        'natural musk': {
          '闷骚': ['……味道有点重，我退半步。', '不是香水的问题，是没洗干净。', '嗯，这个我接受不了。'],
          '张扬': ['味太大了，先去洗澡。', '这不是女人味，是汗味。', '这味儿我真的受不了。'],
          '花痴': ['姐姐我不嫌，可确实有点冲。', '姐姐别生气，我鼻子有点受不了。', '我很想靠近，可这个味道我有点晕，姐姐。'],
          '毒舌': ['体味和体臭，差一个字差很多。', '洗衣液了解一下。', '这也叫天然？我只闻到没洗澡。'],
          '交际花': ['这个味道我试过，太冲，不回头。', '味道可以，但得干净，这个不干净。', '我朋友说，靠近想打喷嚏，我信。']
        }
      }
    },
    chaos: {
      praise: {
        '闷骚': ['……我投了，别问，问就是看着顺眼。', '嗯，就……挺好的，我其实没细看。', '我其实没看懂，但先赞一个，礼多人不怪。', '……这也能上榜啊，行吧，我点了。',
          '随便吧，反正我点了，你们随意。', '看起来还行，真的，我没骗你。', '我本来想划走的，手滑了，就当缘分。', '……嗯，{label}是吧，行，我记住了。',
          '我不管了，先支持一下，别问我理由。', '公道话：我不知道，但我觉得可以。', '……好。投票。别看我。', '今天心情好，投了，明天不一定。'],
        '张扬': ['哈哈哈哈哈我投了，别问，问就是冲。', '冲就完事了姐妹们，别想那么多。', '这个我不管，先赞为敬，真的。', '别问，问就是支持，我说话算话。',
          '我直接一个五星，谁也别拦我。', '笑死，这也太离谱了，但我喜欢。', '投了投了，下一个，别磨叽。', '{label}？行吧，冲，我认。',
          '我不管别人怎么说，我站她，真的。', '姐妹们跟我一起按赞，快点。', '这榜我承包了哈哈哈哈，别抢。', '先赞后看，良好习惯，学我。'],
        '花痴': ['啊啊啊我不管了我先冲，真的冲了。', '救命，我也不知道为什么，就是投了。', '呜呜呜反正我很可以，别管我。', '谁懂啊，我手比脑子快，已经点了。',
          '我没了，先赞一个，回头再说。', '啊啊啊投了投了，别拦我。', '不管了，先爱一下，就一下。', '{label}？啊啊啊我投，我直接投。',
          '我哭，我居然点了赞，真的哭了。', '反正我上头了，别拦我，拦不住。', '冲这个，我闭眼投，真的闭眼。', '救命，我怎么又投了，手不听使唤。'],
        '毒舌': ['行吧，我投了，别问，问就是无聊。', '这也能上榜，我笑了，真的笑了。', '随便点一个，反正都一样，我不挑。', '我投的是同情票，别误会。',
          '就这？……算了，投了，来都来了。', '{label}？我没什么好说的，赞，下一个。', '我怀疑我被盗号了，真的。', '这票投得我很不情愿，记着。',
          '行，给个面子，就一个。', '我投了，但我保留意见，永远保留。', '这榜越来越离谱了，我懒得说。', '算了，来都来了，点一个。'],
        '交际花': ['我帮你们传一下，先赞，细节回头聊。', '这个我认识，投了，别问细节。', '姐妹们都说好，我跟一个，随大流。', '我这边收到风声，可以投，信我。',
          '群里已经传开了，我补一票，真的。', '这个我不好说，但先赞，礼多人不怪。', '{label}？我这有瓜，先投，回头讲。', '我朋友让我投的，我照做。',
          '这人有点来头，我投了，你们懂。', '口碑还行，我跟票，别掉队。', '我帮她说句好话，就一句。', '先赞，细节回头聊，我真有细节。']
      },
      critique: {
        '闷骚': ['……我踩了，别问，问就是没感觉。', '嗯，不太行，我也说不上来。', '我没什么感觉，就踩一下，别怪我。', '……这也能上？我有点不理解。',
          '我本来不想说的，但我踩了，真的。', '对不起，我手滑点了踩，将错就错。', '……不行，真的不行，别劝。', '嗯。踩。就这样。'],
        '张扬': ['哈哈哈哈哈我踩了，别问，问就是爽。', '这什么玩意儿，踩，别废话。', '不行，下一个，别耽误我时间。', '我直接一个踩，谁也别拦我。',
          '别闹了，踩，真的。', '笑死，这也配上榜？我笑了。', '我踩得毫不犹豫，真的。', '冲这个，我反手一个踩，接着。'],
        '花痴': ['呜呜呜我踩了，对不起，真的对不起。', '啊啊啊不是我的菜，踩，别怪我。', '救命，我下不去手夸，只能踩。', '我哭，我点了踩，真的哭了。',
          '这个我不可以，踩了，别劝。', '呜呜，别怪我，我真的没感觉。', '我本来想投的，结果踩了，手滑。', '啊啊啊踩了踩了，停不下来。'],
        '毒舌': ['就这？踩，下一个，别磨叽。', '我笑了，踩，真的笑了。', '建议下榜，别占位置，谢谢。', '这票踩得我心安理得，真的。',
          '我没什么好说的，踩，就这样。', '{label}？笑死，踩，别怪我。', '这榜的门槛呢？我问真的。', '踩了，别谢我，应该的。'],
        '交际花': ['这个我不好帮，踩了，别怪我。', '我朋友说不行，我踩，信我。', '群里都在劝退，我补一脚，真的。', '我这边收到的反馈不太好，踩。',
          '{label}？我这儿有黑料，踩。', '别传了，踩，真的别传。', '口碑崩了，我踩，不解释。', '我帮你们避个雷，踩，记着。']
      }
    }
  };

  var LESBIAN_DOUBT = {
    '闷骚': ['……她之前不是{label}吗？我是不是记错了。', '我记得她{label}啊，怎么突然就改了。'],
    '张扬': ['等等，她之前不是{label}吗？谁改的？', '她之前明明{label}，现在算什么？'],
    '花痴': ['咦？她之前不是{label}吗？我记错了吗。', '啊？她不是{label}吗，怎么变了，姐姐。'],
    '毒舌': ['她不是{label}吗？什么时候的事，我怎么不知道。', '改口了？之前不是{label}吗，解释一下。'],
    '交际花': ['我听到的版本是她{label}啊，现在又变了？', '群里说她{label}，怎么突然不一样了。']
  };
  /* 求屌 / 寻人帖用：语气词 + 句式，与姐妹榜评论库分开。 */
  var FIND_PHRASES = {
    '闷骚': { like: ['……还行。', '嗯，可以。', '我、我投一票。', '还不错。'], dislike: ['……不行。', '我说不上来。', '算了吧。', '嗯……不。'] },
    '张扬': { like: ['这个我认！', '冲了！', '就吃这一套！', '可以可以！'], dislike: ['这什么玩意儿。', '不行，下一个。', '笑死。', '别闹。'] },
    '花痴': { like: ['啊啊啊我可以！', '好喜欢……', '救命，太可以了。', '我没了。'], dislike: ['呜，不是我的菜。', '没感觉……', '算了。', '不戳我。'] },
    '毒舌': { like: ['勉强能看。', '这次算你赢。', '行吧，有点东西。', '哟，还行。'], dislike: ['就这？', '别拿出来丢人。', '我笑了。', '省省吧。'] },
    '交际花': { like: ['我认识一个类似的，不错。', '这条我帮你传。', '可以，姐妹们冲。', '我给他排个面。'], dislike: ['这个就算了。', '不太行，换一个。', '我不好说。', '别浪费我时间。'] }
  };
  var FIND_PATTERNS = {
    solicit: [
      '{o}',
      '{label}的话，{o}',
      '我这边有{label}的线索，{o}',
      '冲{label}，{o}',
      '{label}？{o}',
      '别的不说，{label}{o}'
    ],
    missing: [
      '他叫{name}，{time2}常在{place2}。',
      '{label}？{o}他叫{name}。',
      '{name}，{time2}在{place2}。',
      '如果是{label}的话，{time2}去{place2}看看。',
      '{label}我见过，{o}他叫{name}，{time2}在{place2}。',
      '{place2}，{time2}，他会在那儿。'
    ]
  };

  function personaLine(persona, set, seed, vars, kind) {
    var patterns = FIND_PATTERNS[set] || FIND_PATTERNS.solicit;
    var phrases = FIND_PHRASES[persona] || FIND_PHRASES['闷骚'];
    var tone = kind === 'dislike' ? 'dislike' : 'like';
    var arr = phrases[tone];
    var pat = patterns[boardHash(seed + '|' + set) % patterns.length];
    var o = arr[boardHash(seed + '|o') % arr.length];
    vars = vars || {};
    return pat.replace('{o}', o)
      .replace('{label}', vars.label || '这一点')
      .replace('{place}', vars.place || '那边')
      .replace('{time}', vars.time || '刚才')
      .replace('{tag}', vars.tag || '这种')
      .replace('{name}', vars.name || '他')
      .replace('{place2}', vars.place2 || '那边')
      .replace('{time2}', vars.time2 || '刚才');
  }

  /* style: 'rational' 走 15 组特征库；'chaos' 走通用捣乱库。 */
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

  function boardDoubtLine(persona, key, seed) {
    var arr = BOARD_DOUBT[persona] || BOARD_DOUBT['毒舌'];
    return arr[boardHash(seed + '|doubt') % arr.length].replace(/\{label\}/g, turnonLabel(key));
  }

  function boardHash(str) {
    var h = 2166136261;
    str = String(str || '');
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* v0.43.0 修复：这里必须查“他身上有什么”，不是“他喜欢什么”。
   * setup.people.has_turnon 返回的是偏好（big tits / 金发…），不是特征；
   * 用错了会让男方 e.traits 为空，评论永远命中不了。 */
  function boardTraits(name) {
    var out = [];
    var per = null;
    try { per = setup.people.expand(name); } catch (e) { per = null; }
    if (per && typeof per.has_turnon_characteristic === 'function') {
      BOARD_KEYS.forEach(function (k) {
        try { if (per.has_turnon_characteristic(k)) out.push(k); } catch (e) { }
      });
      return out;
    }
    for (var i = 0; i < 3; i++) {
      var k = BOARD_KEYS[boardHash(name + '|t' + i) % BOARD_KEYS.length];
      if (out.indexOf(k) < 0) out.push(k);
    }
    return out;
  }

  function strictGender(name) {
    try { return String(setup.people.get_gender(name) || ''); } catch (e) { return ''; }
  }

  function sisterIsFemale(name) {
    return strictGender(name) === 'female';
  }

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

  function sisterKeys(name, n, salt, exclude) {
    var out = [], guard = 0;
    while (out.length < n && guard < 80) {
      var k = BOARD_KEYS[boardHash(name + '|' + salt + guard) % BOARD_KEYS.length];
      if (out.indexOf(k) < 0 && (exclude || []).indexOf(k) < 0) out.push(k);
      guard++;
    }
    return out;
  }

  /* ===== v0.43.0 特殊 NPC：只影响 pdata，不另开池 ===== */
  function isSpecialNpc(name) {
    try {
      if (setup.people && typeof setup.people.is_special === 'function' && setup.people.is_special(name)) return true;
      if (setup.people && typeof setup.people.is_late_special === 'function' && setup.people.is_late_special(name)) return true;
      var p = setup.people.get_person(name);
      if (p && (p.special || p.lateSpecial)) return true;
    } catch (e) { }
    return false;
  }

  function vanillaTurnons(name) {
    try {
      if (setup.people && typeof setup.people.turnons === 'function') return (setup.people.turnons(name) || []).slice();
    } catch (e) { }
    return [];
  }

  function vanillaTurnoffs(name) {
    try {
      if (setup.people && typeof setup.people.turnoffs === 'function') return (setup.people.turnoffs(name) || []).slice();
    } catch (e) { }
    return [];
  }

  function intersectKeys(list, keys) {
    var out = [];
    (list || []).forEach(function (k) { if (keys.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k); });
    return out;
  }

  function sameKeySet(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) < 0) return false;
    return true;
  }

  function sisterTier(name) {
    var h = boardHash(name + '|sister') % 100;
    if (h >= 75) return null;
    return h < 25 ? 'taste' : 'watch';
  }

  /* 0.31.0–0.42.0 写进 pdata 的旧签名，用来精确识别“这是我们自己写的”。 */
  function sisterSignature(name) {
    var tier = sisterTier(name);
    if (!tier) return null;
    var taste = tier === 'taste';
    var likes = sisterKeys(name, taste ? 3 : 2, 'like', []);
    var dislikes = sisterKeys(name, taste ? 2 : 1, 'dislike', likes);
    return { likes: likes, dislikes: dislikes };
  }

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

  function admirerRoster(target) {
    var names = [];
    try { names = Object.keys(V().people || {}); } catch (e) { names = []; }
    var out = [];
    names.forEach(function (name) {
      if (!name || name === 'PC') return;
      var g = strictGender(name);
      if (g !== 'male' && g !== 'female') return;
      if (!npcAttractedTo(name, target)) return;
      var tier = target === 'male' ? sisterTier(name) : brotherTier(name);
      if (!tier) return;
      var taste = tier === 'taste';
      var special = isSpecialNpc(name);
      var keys = target === 'male' ? BOARD_KEYS : BROTHER_KEYS;
      var keyFn = target === 'male' ? sisterKeys : brotherKeys;
      var salt = target === 'male' ? 'sister' : 'brother';
      var likes, dislikes;
      if (special) {
        likes = intersectKeys(vanillaTurnons(name), keys);
        dislikes = intersectKeys(vanillaTurnoffs(name), keys);
      } else {
        likes = keyFn(name, taste ? 3 : 2, 'like', []);
        dislikes = keyFn(name, taste ? 2 : 1, 'dislike', likes);
      }
      var personas = g === 'female' ? BOARD_PERSONAS : BROTHER_PERSONAS;
      var pSalt = g === 'female' ? '|persona' : '|bpersona';
      out.push({
        name: name, gender: g, target: target,
        style: (boardHash(name) % 2) ? 'chaos' : 'rational',
        persona: personas[boardHash(name + pSalt) % personas.length],
        likes: likes, dislikes: dislikes, taste: taste, special: special,
        pdataWritten: false,
        week: -1, count: 0, tags: {}, lastDay: -1, nominatedWeek: -1
      });
    });
    if (!out.length) {
      var fake = target === 'male' ? BOARD_SISTERS : BROTHER_NAMES;
      var fg = target === 'male' ? 'female' : 'male';
      var fPersonas = fg === 'female' ? BOARD_PERSONAS : BROTHER_PERSONAS;
      var fSalt = fg === 'female' ? '|persona' : '|bpersona';
      var fKeys = target === 'male' ? BOARD_KEYS : BROTHER_KEYS;
      var fKeyFn = target === 'male' ? sisterKeys : brotherKeys;
      return fake.map(function (n, i) {
        var likes = fKeyFn(n, 2 + (i % 2), 'like', []);
        var dislikes = fKeyFn(n, 1 + (i % 2), 'dislike', likes);
        return {
          name: n, gender: fg, target: target,
          style: (boardHash(n) % 2) ? 'chaos' : 'rational',
          persona: fPersonas[boardHash(n + fSalt) % fPersonas.length],
          likes: likes, dislikes: dislikes, taste: i < 3, special: false,
          pdataWritten: true,
          week: -1, count: 0, tags: {}, lastDay: -1, nominatedWeek: -1
        };
      });
    }
    return out;
  }

  function boardSisters() {
    return admirerRoster('male');
  }

  function sisterOverlap(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) {
      for (var i = 0; i < a.length; i++) if (b.indexOf(a[i]) >= 0) return true;
    }
    if (typeof a === 'string' && typeof b === 'string' && a && b && a === b) return true;
    return false;
  }

  /* PC 不在 V.people 里，NPC 之间的 NPCSimulation 关系查不到她。
   * 用本体的 has_had_sex（V.sexmemory）判断这个 NPC 有没有和 PC 做过。 */
  function hasHadSexWithPc(npcName) {
    try { return !!setup.people.has_had_sex(npcName); } catch (e) { return false; }
  }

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

  function sisterKnows(sisName, manName) {
    return sisterIntimacy(sisName, manName) > 25;
  }

  /* 0.76.0：PC 是否知道这个男 NPC 的名字（没解锁名字就不算认识）。 */
  function pcKnowsNpc(name) {
    try { return !!setup.people.is_known(name); } catch (e) { return false; }
  }

  function boardEntry(name, base, reasons, day) {
    return { name: name, base: base, reasons: reasons || [], traits: boardTraits(name),
      snapshot: boardSnapshot(name), changedKeys: [],
      comments: [], hearts: {}, pcHearts: {}, addedDay: day, badge: false, doubt: false };
  }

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
        var likes = 0, dislikes = 0, likeKeys = [];
        BOARD_KEYS.forEach(function (k) {
          try {
            if (!per.has_turnon_characteristic(k)) return;
            if (sis.likes.indexOf(k) >= 0) { likes++; likeKeys.push(k); }
            if (sis.dislikes.indexOf(k) >= 0) dislikes++;
          } catch (err) { }
        });
        if (dislikes > 0) return;
        if (likes < 1) return;
        var prob = likes >= 3 ? 1 : (likes === 2 ? 0.75 : 0.25);
        if (Math.random() < prob) pick = { name: name, likes: likes, likeKeys: likeKeys };
      });
      if (!pick) return;
      sis.nominatedWeek = week;
      var e = boardEntry(pick.name, Math.min(300, pick.likes * 100), pick.likeKeys.map(turnonLabel), V().gameday || 0);
      e.nominator = sis.name;
      e.anonymous = Math.random() < 0.5;
      b.entries.push(e);
    });
  }

  function boardScore(e) {
    var pts = 0;
    (e.comments || []).forEach(function (c) { pts += c.pts || 0; });
    return Math.max(-100, (e.base || 0) + pts);
  }

  function boardControversy(e) {
    var like = 0, dislike = 0;
    (e.comments || []).forEach(function (c) { if (c.pts > 0) like++; else if (c.pts < 0) dislike++; });
    return like + dislike + 2 * Math.min(like, dislike);
  }

  /* ===== 榜单段位称呼 =====
   * 姐妹榜（看男）：1–3 正牌男，4–10 备胎男，11–30 舔狗男。
   * 兄弟榜（看女）：1–3 上桌女，4–10 陪跑女，11–30 公交车女。
   * 纯称呼：不参与评分、不做筛选、不映射任何数据字段。 */
  var BOARD_TIER_SPLIT = 3;
  var BOARD_TIER_TOP = 10;
  var BOARD_TIER_LIMIT = 30;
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

  /* 龟冠 / 花魁不是段位，是「上月换月那一刻的榜首」的奖项（e.badge）。
   * 与段位兼容叠加：上月榜首本月排第 5，就同时显示 备胎男 + 龟冠。 */
  function boardChampLabel(isBrother) {
    return isBrother ? '花魁' : '龟冠';
  }

  /* 当前名次（按分数降序）；找不到返回 0 */
  function boardRankOf(entries, name) {
    var list = (entries || []).slice().sort(function (a, c) { return boardScore(c) - boardScore(a); });
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return i + 1;
    return 0;
  }


  function boardCommentStars(pts) {
    if (pts > 0) return '<span class="ccc-comment-stars">' + '★'.repeat(Math.min(5, pts)) + '</span>';
    if (pts < 0) return '<span class="ccc-comment-stars broken">' + '💔'.repeat(Math.min(5, -pts)) + '</span>';
    return '<span class="ccc-comment-stars">—</span>';
  }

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
  }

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

  /* 旧版本的初始种子条目：reasons 只有「姐姐提名」/「兄弟提名」。
   * 0.43.2 起不再生成；旧档迁移时把这两类清掉，只留真实提名。 */
  function isSeedEntry(e) {
    var r = e && e.reasons;
    return Array.isArray(r) && r.length === 1 && (r[0] === '姐姐提名' || r[0] === '兄弟提名');
  }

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
      try { setup.people.set_turnons(bro.name, likes, dislikes); } catch (e) { }
    });
  }

  function boardEnsure(s) {
    var day = V().gameday || 0;
    var week = Math.floor(day / 7);
    if (!s.board || typeof s.board !== 'object' || !Array.isArray(s.board.entries)) {
      s.board = { day: day, week: week, month: Math.floor((day - 1) / 30), entries: [],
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
      try { setup.people.set_turnons(sis.name, sis.likes, sis.dislikes); } catch (e) { }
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
        log('榜单已满（' + BOARD_CAP + ' 人），这次提名没有进榜。');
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
    });
    boardCycle(s);
    b.day = day;
  }

  function boardCycle(s) {
    var b = s.board;
    var day = V().gameday || 0;
    var month = Math.floor((day - 1) / 30);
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
      return;
    }
    if ((((day - 1) % 30) + 1) >= 15 && b.cutMonth !== month) {
      b.cutMonth = month;
      /* 月中：按争议度升序，清掉最低的 15 个（不额外保护榜首）。
       * 不足 15 人时不动，避免把刚过月的小榜直接清空。 */
      if (b.entries.length > BOARD_CUT_LOW) {
        var sorted = b.entries.slice().sort(function (a, c) { return boardControversy(a) - boardControversy(c); });
        b.entries = sorted.slice(BOARD_CUT_LOW);
      }
    }
  }

  /* ===== v0.43.0 兄弟榜：男看女，独立数据，只做 NPC 互玩 ===== */
  var BROTHER_KEYS = ['big tits', 'small tits', 'plumpness', 'muscles', 'big butt', 'tight butt', 'tall', 'short',
    'college-age people', 'older people', 'submissive vibe', 'dominant vibe', 'kindness', 'delinquency', 'natural musk'];
  var BROTHER_PERSONAS = ['闷骚', '直球', '舔狗', '毒舌', '海王'];
  var BROTHER_NAMES = ['阿凯', '小马', '老周', '阿哲', '大宇', '小北', '阿川', '老陈'];
  function brotherIsMale(name) {
    return strictGender(name) === 'male';
  }

  function brotherTier(name) {
    var h = boardHash(name + '|brother') % 100;
    if (h >= 75) return null;
    return h < 25 ? 'taste' : 'watch';
  }

  function brotherKeys(name, n, salt, exclude) {
    var out = [], guard = 0;
    while (out.length < n && guard < 80) {
      var k = BROTHER_KEYS[boardHash(name + '|b' + salt + guard) % BROTHER_KEYS.length];
      if (out.indexOf(k) < 0 && (exclude || []).indexOf(k) < 0) out.push(k);
      guard++;
    }
    return out;
  }

  function brotherSignature(name) {
    var tier = brotherTier(name);
    if (!tier) return null;
    var taste = tier === 'taste';
    var likes = brotherKeys(name, taste ? 3 : 2, 'like', []);
    var dislikes = brotherKeys(name, taste ? 2 : 1, 'dislike', likes);
    return { likes: likes, dislikes: dislikes };
  }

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

  function brotherRoster() {
    return admirerRoster('female');
  }

  /* 0.76.0：PC 的 BROTHER_KEYS 特征。
   * 原版：person.has_turnon_characteristic(k) → setup.turnons[k].condition(person)。
   * 身体项读字段，性格项读 inclination；PC 自己的 V().pc 也实现了这个方法，优先直接用。
   * 拿不到方法时，按原版阈值兜底：胸 500 / 臀 600 / 肌 600 / 丰腴 600 / 高 600 / 矮 400 /
   * 大学年纪 ≤22 / 年长 ≥40；性格：Submissive Vibe、Dominant Vibe、Kind、Bully、Natural Odor。 */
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

  function brotherEntry(name, base, reasons, day) {
    return { name: name, base: base, reasons: reasons || [], traits: brotherTraits(name),
      snapshot: brotherSnapshot(name), changedKeys: [],
      comments: [], hearts: {}, pcHearts: {}, addedDay: day, badge: false, doubt: false };
  }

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
        var likes = 0, dislikes = 0, likeKeys = [];
        BROTHER_KEYS.forEach(function (k) {
          try {
            if (!hasChar(k)) return;
            if (bro.likes.indexOf(k) >= 0) { likes++; likeKeys.push(k); }
            if (bro.dislikes.indexOf(k) >= 0) dislikes++;
          } catch (err) { }
        });
        if (dislikes > 0) return;
        if (likes < 1) return;
        var prob = likes >= 3 ? 1 : (likes === 2 ? 0.75 : 0.25);
        if (Math.random() < prob) pick = { name: name, likes: likes, likeKeys: likeKeys };
      });
      if (!pick) return;
      bro.nominatedWeek = week;
      var e = brotherEntry(pick.name, Math.min(300, pick.likes * 100), pick.likeKeys.map(turnonLabel), day);
      e.nominator = bro.name;
      e.anonymous = Math.random() < 0.5;
      b.entries.push(e);
    });
  }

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

  /* ===== 0.76.0：排行榜 · 男女语义对应（逐句重写，分批进行） =====
   * 结构：BOARD_PAIRS[男键][praise|critique][女人格] = [[女句, 男句], ...]
   * 键映射：big dick ↔ big tits、small dick ↔ small tits，其余同名。
   * 人格映射：闷骚→闷骚、张扬→直球、花痴→舔狗、毒舌→毒舌、交际花→海王。
   * 当前批次：big dick / small dick 两组（性别专属键）。其余 13 个共用键 + 同性别对
   * （GAY ↔ LESBIAN）继续按批次补。 */
  var BOARD_KEY_PAIR = { 'big dick': 'big tits', 'small dick': 'small tits' };
  var BOARD_KEY_PAIR_REV = { 'big tits': 'big dick', 'small tits': 'small dick' };
  var BOARD_PERSONA_PAIR = { '闷骚': '闷骚', '张扬': '直球', '花痴': '舔狗', '毒舌': '毒舌', '交际花': '海王' };
  var BOARD_PERSONA_PAIR_REV = { '闷骚': '闷骚', '直球': '张扬', '舔狗': '花痴', '毒舌': '毒舌', '海王': '交际花' };

  var BOARD_PAIRS = {
    'big dick': {
      praise: {
        '闷骚': [
          ['……我不是故意看的，可那个尺寸真的很难当作没看见。', '……我不是故意看的，可那对胸真的很难当作没看见。'],
          ['尺寸这件事我本来不想提，但他确实……很够。', '尺寸这件事我本来不想提，但她确实……很够。'],
          ['我试着把视线移开，最后还是没忍住多看了一眼。', '我试着把视线移开，最后还是没忍住多看了一眼。']
        ],
        '张扬': [
          ['这个尺寸我直接认，票投了，谁也别跟我抢。', '这个尺寸我直接认，票投了，谁也别跟我抢。'],
          ['别的不说，光这个尺寸就够我吹一整年。', '别的不说，光这个尺寸就够我记一学期。'],
          ['姐妹们听我一句，这条是真的可以冲。', '兄弟们听我一句，这条是真的可以冲。']
        ],
        '花痴': [
          ['救命，光是想一下那个尺寸，我腿就已经软了。', '救命，光是想一下那个尺寸，我腿就已经软了。'],
          ['啊啊啊谁懂啊，这种尺寸真的会让人上头。', '啊啊啊谁懂啊，这种尺寸真的会让人上头。'],
          ['我本来想装淡定的，结果一看到就彻底没了。', '我本来想装淡定的，结果一看到就彻底没了。']
        ],
        '毒舌': [
          ['行吧，尺寸这一项确实没得挑，我勉强承认。', '行吧，尺寸这一项确实没得挑，我勉强承认。'],
          ['本来想挑刺的，看到这个尺寸我先闭嘴三秒。', '本来想挑刺的，看到这个尺寸我先闭嘴。'],
          ['就冲这个尺寸，我给他一个临时好评。', '就冲这个尺寸，我给她一个临时好评。']
        ],
        '交际花': [
          ['我朋友试完回来跟我描述了半天，尺寸这块是真材实料。', '我朋友试完回来跟我描述了半天，尺寸这块是真材实料。'],
          ['姐妹群里已经传开了，这条的尺寸口碑很稳。', '兄弟群里已经传开了，这条的尺寸口碑很稳。'],
          ['我本来不信，直到有人把细节讲得明明白白。', '我本来不信，直到有人把细节讲得明明白白。']
        ]
      },
      critique: {
        '闷骚': [
          ['……太大了，我其实有点怕，别笑我。', '……太大了，我其实有点怕，别笑我。'],
          ['尺寸不是一切，可这个真的会让人紧张。', '尺寸不是一切，可这个真的会让人紧张。'],
          ['我不太敢说，但我更喜欢能放松的。', '我不太敢说，但我更喜欢能放松的。']
        ],
        '张扬': [
          ['大是大，可不是所有人都受得了，别吹了。', '大是大，可不是所有人都受得了，别吹了。'],
          ['尺寸大有什么用，技术不行照样白搭。', '尺寸大有什么用，技术不行照样白搭。'],
          ['别光盯着尺寸，别的呢？', '别光盯着尺寸，别的呢？']
        ],
        '花痴': [
          ['呜，这个尺寸我可能会怕，别叫我。', '呜，这个尺寸我可能会怕，别叫我。'],
          ['太大了我会紧张的，真的。', '太大了我会紧张的，真的。'],
          ['我承认我怂，这个尺寸我不行。', '我承认我怂，这个尺寸我不行。']
        ],
        '毒舌': [
          ['尺寸大就被吹上天？也就那样。', '尺寸大就被吹上天？也就那样。'],
          ['大而无当，我见过更会用的。', '大而无当，我见过更会用的。'],
          ['光有尺寸，别的方面一塌糊涂，有什么用。', '光有尺寸，别的方面一塌糊涂，有什么用。']
        ],
        '交际花': [
          ['尺寸这块口碑两极，我劝你们别只看这个。', '尺寸这块口碑两极，我劝你们别只看这个。'],
          ['我听过几个说受不了的，自己掂量。', '我听过几个说受不了的，自己掂量。'],
          ['大是加分，但不是唯一，我这边听来的。', '大是加分，但不是唯一，我这边听来的。']
        ]
      }
    },
    'small dick': {
      praise: {
        '闷骚': [
          ['小一点其实更舒服，我不用每次都紧张兮兮的。', '小一点其实更舒服，我不用每次都紧张兮兮的。'],
          ['尺寸不大，但刚好，我反而放松得下来。', '尺寸不大，但刚好，我反而放松得下来。'],
          ['我不太敢说，可我真的更喜欢这种刚刚好的。', '我不太敢说，可我真的更喜欢这种刚刚好的。']
        ],
        '张扬': [
          ['小的才好用，别笑，我是认真的。', '小的才好用，别笑，我是认真的。'],
          ['不撑不疼，这才叫享受，懂的人自然懂。', '不撑不疼，这才叫享受，懂的人自然懂。'],
          ['这个尺寸我能天天要，大有什么好吹的。', '这个尺寸我能天天要，大有什么好吹的。']
        ],
        '花痴': [
          ['小小的也很可爱呀，而且一点都不难受。', '小小的也很可爱呀，而且一点都不难受。'],
          ['呜，刚好，我可以，真的可以。', '呜，刚好，我可以，真的可以。'],
          ['谁懂，这种尺寸反而让人很安心。', '谁懂，这种尺寸反而让人很安心。']
        ],
        '毒舌': [
          ['尺寸不大，但意外地合适，我不挑。', '尺寸不大，但意外地合适，我不挑。'],
          ['小不是问题，舒服才是硬道理。', '小不是问题，舒服才是硬道理。'],
          ['行，这个我不吐槽，确实够用。', '行，这个我不吐槽，确实够用。']
        ],
        '交际花': [
          ['这个尺寸口碑不错，别一听小就摇头。', '这个尺寸口碑不错，别一听小就摇头。'],
          ['我姐妹说，这种才叫会过日子，不折腾人。', '我兄弟说，这种才叫会过日子，不折腾人。'],
          ['别看小，回头客不少，我也是听说的。', '别看小，回头客不少，我也是听说的。']
        ]
      },
      critique: {
        '闷骚': [
          ['……太小了，我没什么感觉，别怪我。', '……太小了，我没什么感觉，别怪我。'],
          ['尺寸这块，我确实有点失望。', '尺寸这块，我确实有点失望。'],
          ['我不太想评价，但真的不够。', '我不太想评价，但真的不够。']
        ],
        '张扬': [
          ['小就别吹了，真的没什么好说的。', '小就别吹了，真的没什么好说的。'],
          ['这个尺寸，我连夸都夸不出口。', '这个尺寸，我连夸都夸不出口。'],
          ['别拿“刚好”当借口，就是小。', '别拿“刚好”当借口，就是小。']
        ],
        '花痴': [
          ['呜，这个尺寸我真的没感觉，别打我。', '呜，这个尺寸我真的没感觉，别打我。'],
          ['太小了，我会走神的，对不起。', '太小了，我会走神的，对不起。'],
          ['我努力了，但真的不行。', '我努力了，但真的不行。']
        ],
        '毒舌': [
          ['小就小，别硬说成优点。', '小就小，别硬说成优点。'],
          ['这个尺寸，建议先练技术。', '这个尺寸，建议先练技术。'],
          ['我不是刻薄，是真的不够看。', '我不是刻薄，是真的不够看。']
        ],
        '交际花': [
          ['这个尺寸口碑一般，我实话实说。', '这个尺寸口碑一般，我实话实说。'],
          ['我听过几个抱怨的，自己判断。', '我听过几个抱怨的，自己判断。'],
          ['小不是罪，但别吹成卖点。', '小不是罪，但别吹成卖点。']
        ]
      }
    }
  };

  function boardPairFor(key) {
    return BOARD_PAIRS[key] || BOARD_PAIRS[BOARD_KEY_PAIR_REV[key]] || null;
  }

  function boardPairLine(key, dir, femalePersona, i) {
    var p = boardPairFor(key);
    if (!p) return null;
    var table = p[dir] || p.praise;
    var list = table[femalePersona] || table['闷骚'] || [];
    var pair = list[i];
    return pair ? { female: pair[0], male: pair[1], malePersona: BOARD_PERSONA_PAIR[femalePersona] } : null;
  }

  function gayLine(style, dir, key, persona, seed) {
    return libLine(GAY_LINES, style, dir, key, persona, seed, 'big dick');
  }

  function lesbianLine(style, dir, key, persona, seed) {
    return libLine(LESBIAN_LINES, style, dir, key, persona, seed, 'big tits');
  }

  function gayDoubtLine(persona, key, seed) {
    var arr = GAY_DOUBT[persona] || GAY_DOUBT['毒舌'];
    return arr[boardHash(seed + '|gdoubt') % arr.length].replace(/\{label\}/g, turnonLabel(key));
  }

  function lesbianDoubtLine(persona, key, seed) {
    var arr = LESBIAN_DOUBT[persona] || LESBIAN_DOUBT['毒舌'];
    return arr[boardHash(seed + '|ldoubt') % arr.length].replace(/\{label\}/g, turnonLabel(key));
  }

  function brotherDoubtLine(persona, key, seed) {
    var arr = BROTHER_DOUBT[persona] || BROTHER_DOUBT['毒舌'];
    return arr[boardHash(seed + '|bdoubt') % arr.length].replace(/\{label\}/g, turnonLabel(key));
  }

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
  }

  function broEnsure(s) {
    var day = V().gameday || 0;
    var week = Math.floor(day / 7);
    if (!s.bro || typeof s.bro !== 'object' || !Array.isArray(s.bro.entries)) {
      s.bro = { day: day, week: week, month: Math.floor((day - 1) / 30), entries: [],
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
      try { setup.people.set_turnons(bro.name, bro.likes, bro.dislikes); } catch (e) { }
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
    });
    brotherCycle(s);
    b.day = day;
  }

  function brotherCycle(s) {
    var b = s.bro;
    var day = V().gameday || 0;
    var month = Math.floor((day - 1) / 30);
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
      return;
    }
    if ((((day - 1) % 30) + 1) >= 15 && b.cutMonth !== month) {
      b.cutMonth = month;
      /* 月中：按争议度升序，清掉最低的 15 个（不额外保护榜首）。
       * 不足 15 人时不动，避免把刚过月的小榜直接清空。 */
      if (b.entries.length > BOARD_CUT_LOW) {
        var sorted = b.entries.slice().sort(function (a, c) { return boardControversy(a) - boardControversy(c); });
        b.entries = sorted.slice(BOARD_CUT_LOW);
      }
    }
  }

  function brotherTick(s) {
    if (!s.bro || !Array.isArray(s.bro.entries) || !Array.isArray(s.bro.brothers)) return;
    brotherNominate(s);
    s.bro.entries.forEach(function (e) {
      if (!Array.isArray(e.comments)) e.comments = [];
      brotherComment(s, e);
    });
  }

  function boardName(e) {
    try { return setup.people.get_display_name(e.name); } catch (err) { return e.name; }
  }

  function boardNominatorLine(e) {
    if (e.nominator === 'PC') {
      if (e.anonymous) return '魅魔首选';
      var pcname = '你';
      try { pcname = setup.pc().name || V().pcname || '你'; } catch (err) { }
      return pcname + ' 力推';
    }
    if (e.anonymous) return '某位观众力推';
    var nm = e.nominator || '';
    if (!nm || nm === '姐姐') return '某位观众力推';
    return nm + ' 力推';
  }


  function ccc20TagLabels(e) {
    var labels = (e.reasons || []).map(function (x) { return turnonLabel(x); });
    if (!labels.length) labels = (e.traits || []).slice(0, 3).map(function (x) { return turnonLabel(x); });
    return labels.filter(Boolean).slice(0, 3);
  }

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
    h += '<div class="board-note"><span>本周还剩 <b>' + Math.max(1, 7 - ((V().gameday || 0) % 7)) + ' 天</b> · 周一 0 点换榜</span><b>规则 ›</b></div>';
    root.innerHTML = h;
    attachBoardPageEvents(root, s);
  }

  function attachBoardPageEvents(root, s) {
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
    h += '<div class="board-note"><span>本周还剩 <b>' + Math.max(1, 7 - ((V().gameday || 0) % 7)) + ' 天</b> · 周一 0 点换榜</span><b>规则 ›</b></div>';
    root.innerHTML = h;
    attachBrotherPageEvents(root, s);
  }

  function attachBrotherPageEvents(root, s) {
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

  function brotherNominatorLine(e) {
    if (e.nominator === 'PC') {
      if (e.anonymous) return '魅魔首选';
      var pcname = '你';
      try { pcname = setup.pc().name || V().pcname || '你'; } catch (err) { }
      return pcname + ' 力推';
    }
    if (e.anonymous) return '某位观众力推';
    var nm = e.nominator || '';
    if (!nm || nm === '某个兄弟') return '某位观众力推';
    return nm + ' 力推';
  }

  function renderBrotherDetail(root, s) {
    var name = S._broDetail;
    var e = (s.bro.entries || []).filter(function (x) { return x.name === name; })[0];
    if (!e) { S._broDetail = null; renderBrotherBoardPage(root, s); return; }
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
      '<div class="profile">' + ccc20Avatar(name, 68) +
      '<div class="pt"><b>' + ccc20Esc(name) + '</b><div class="meta">' +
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
        var who = c.anonymous ? '匿名观众' : (c.who || '匿名观众');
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
    if (share) share.onclick = function () { try { log('分享：' + name + ' 的榜单页面（示意）。'); } catch (e) { } };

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

  var PC_POS_LINES = [
    '想到他的{r}，我下面就有点发潮了。',
    '光是他的{r}，就够我回味一整晚。',
    '他的{r}……我承认，我吃这一套。',
    '别的不说，{r}这一项，我投满分。',
    '我本来想挑刺的，可他的{r}让我闭嘴了。',
    '他的{r}，是那种会让我主动约第二次的类型。',
    '我试着冷静，但{r}这个点一直在我脑子里转。',
    '冲他的{r}，我愿意再排一次队。',
    '他的{r}？我腿软了，字面意义上的。',
    '我可以装作不在意，但{r}真的很难装。',
    '姐妹们别笑，{r}这一条我是真的会记很久。',
    '他的{r}让我把原本想好的差评全忘了。'
  ];
  var PC_NEG_LINES = [
    '他的{r}……就这样？我没什么感觉。',
    '别拿{r}当卖点，我看过更好的。',
    '他的{r}让我冷静得像个旁观者。',
    '我本来想给点面子，但{r}实在说服不了我。',
    '看到{r}我就知道，这一票我给不出去。',
    '他的{r}？不如回家睡觉。',
    '我不是针对他，但{r}真的不行。',
    '也许有人吃这一套，{r}不在我的名单里。',
    '他的{r}让我开始怀疑姐妹们的品味。',
    '我可以写得很客气，但{r}不值得。',
    '连我都夸不出口，{r}这钱花得有点冤。',
    '他的{r}，让我把刚才的好评又咽回去了。'
  ];

  function pcName() {
    try { return setup.pc().name || V().pcname || '你'; } catch (e) { return '你'; }
  }

  function pcCommentText(reason, dir) {
    var arr = dir > 0 ? PC_POS_LINES : PC_NEG_LINES;
    return arr[Math.floor(Math.random() * arr.length)].replace('{r}', reason);
  }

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
    document.body.appendChild(back);
  }

  function renderBoardDetail(root, s) {
    var name = S._boardDetail;
    var e = (s.board.entries || []).filter(function (x) { return x.name === name; })[0];
    if (!e) { S._boardDetail = null; renderBoardPage(root, s); return; }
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
      '<div class="profile">' + ccc20Avatar(name, 68) +
      '<div class="pt"><b>' + ccc20Esc(name) + '</b><div class="meta">' +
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
        var who = c.anonymous ? '匿名观众' : (c.who === 'PC' ? (pcName() || '你') : (c.who || '匿名观众'));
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
    if (share) share.onclick = function () { try { log('分享：' + name + ' 的榜单页面（示意）。'); } catch (e) { } };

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

  function install() {
    if (window.__cccInstalled) return true;
    if (!window.Person || !window.setup || !window.setup.Needs || !window.jQuery) return false;
    if (!Person.prototype.do_cum || !setup.Needs.sleep) return false;

    window.__cccInstalled = true;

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

    installEncounterPatch();
    installActPatch();

    var origSleep = setup.Needs.sleep;
    setup.Needs.sleep = function (minutes, sleeprate, advancetime) {
      onSleep(minutes);
      return origSleep.apply(this, arguments);
    };

    /* v0.13.2：滋养的 ★★「判定 +1」不再挂 skillcheck_rate 钩子。
     * 旧实现会给 pcskills 临时 +100，等于全技能 +1 级；现在整体关闭。 */

    jQuery(document).on(':passageend.ccc', onPassageEnd);
    // 人物界面切 tab 时同步「卡片只在概览页」
    jQuery(document).on('click.ccc', '.tabgroup-button', function () {
      setTimeout(syncNpcCardTab, 0);
      setTimeout(syncNpcCardTab, 60);
    });
    jQuery(document).on(':passagestart.ccc', function () {
      setTimeout(updateSidebar, 0);
    });
    document.addEventListener('keydown', function (ev) {
      if (!ev || !ev.ctrlKey || !ev.shiftKey) return;
      var k = String(ev.key || '').toLowerCase();
      if (k === 'd') {
        ev.preventDefault();
        openDebugPanel();
      } else if (k === 'm') {
        ev.preventDefault();
        openPanel('storage');
      } else if (k === 'h') {
        ev.preventDefault();
        openLedger('home');
      }
    });
    watchNpcDialogs();
    installPhoneEntry();
    setTimeout(installPhoneEntry, 1000);
    setTimeout(installPhoneEntry, 3000);
    var muTries = 0;
    var muTimer = setInterval(function () {
      if (registerModernUtility() || ++muTries > 30) clearInterval(muTimer);
    }, 500);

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
    log('CCC v' + S.version + ' 已注入。');
    setTimeout(function () { try { maybeShowBinaryNotice(); } catch (e) { } }, 1500);
    return true;
  }

  function escHtml(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function showSemenTab(name) {
    if (!ensureState().skills.senseCapacity) return false;
    if (name) return !!npcProfile(name);
    return true;
  }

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
  S.isAwakened = function () { return !!ensureState().awakened; };
  S.nourishLevel = nourishLevel;
  S.nourish = nourishSkill;
  S.nourishList = function () { return NOURISH_SKILLS.slice(); };
  S.nourishUpcoming = function () { return []; };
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
  S.npcProfile = npcProfile;
  S.injectNpcCard = injectNpcCard;
  S.transferToTaste = transferToTaste;
  S.tasteSemen = tasteSemen;
  S.npcProfile = npcProfile;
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
  S.flavors = {
    list: function () { return FLAVORS.slice(); }
  };
  S.colors = {
    flavor: flavorColor,
    flavorBg: flavorBackground,
    bodyRing: bodyRingColor,
    semenRing: semenRingColor,
    border: tagBorderStyle
  };
  S.selfCheck = runSelfCheck;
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
    render: function (root, st) {
      st = st || ensureEncStamina();
      if (!st || !root) return root;
      root.appendChild(buildArena(st));
      return root;
    },
    max: { pc: pcStaminaMax, npc: npcStaminaMax }
  };
  S.showDream = showDream;
  S.state = ensureState;
  S.log = log;
  S.debug = {
    addCum: function (loc, n) {
      var pc = V().pc;
      if (!pc) return;
      if (!pc.cum_covering) pc.cum_covering = {};
      pc.cum_covering[loc || 'vagina'] = new Array(n || 1).fill('测试NPC');
      log('调试：' + (loc || 'vagina') + ' +' + (n || 1) + ' 次。');
    },
    grant: function (n) { ensureState().essence += (n || 100); log('调试：精华 +' + (n || 100) + '。'); },
    awaken: function () { var s = ensureState(); s.awakened = true; s.level = 1; s.awakeningPending = false; log('调试：觉醒。'); },
    dream: function (type) { var s = ensureState(); s.awakeningPending = true; s.dreamPending = type || 'meal'; s.dreamHadCum = type !== 'wet'; showDream(); },
    /* 测试用：直接走一次 PC 高潮结算（当前遭遇的 partner1 作为对象） */
    pcOrgasm: function () { onPcOrgasm(V().pc, (V() && V().partner1) || null); },
    canNominate: canNominate,
    boardTier: boardTier,
    boardChampLabel: boardChampLabel,
    nominationHits: nominationHits,
    certifyNpcFemale: certifyNpcFemale,
    hasRefinedNectar: hasRefinedNectar,
    canBrotherNominate: canBrotherNominate,
    dreamSlotBusy: dreamSlotBusy,
    requestBagUpgrade: requestBagUpgrade,
    requestPerception: requestPerception,
    hasHadSexWithPc: hasHadSexWithPc,
    sisterIntimacy: sisterIntimacy,
    brotherCandidates: brotherCandidates,
    brotherNominationHits: brotherNominationHits,
    npcAwardsData: npcAwardsData,
    boardRankOf: boardRankOf,
    storePalate: function (loc, donor, ml) { return storePalateDirect(loc, donor, ml, null); },
    reset: function () { delete V().ccc; log('调试：重置。'); },
    soak: function () { applySoak(); },
    unlockNourishBag: applyNourishBagUnlock,
    renderCodex: function (root) {
      // 测试用：把图鉴渲染到一个给定节点里（无头环境没有 Dialog）
      renderCodexPage(root || document.createElement('div'), ensureState());
      return root;
    },
    renderNourish: function (root) {
      renderNourishPage(root || document.createElement('div'), ensureState());
      return root;
    },
    groupDonors: groupDonors,
    tagDef: tagDef,
    /* 0.52.0：肉鼎面板（无头环境测试用） */
    cauldronPanel: function (host) {
      openCauldron(host || document.createElement('div'), ensureState());
      return host;
    },
    /* 0.53.0：肉鼎解锁链 */
    cauldronReady: function () { return cauldronReady(); },
    requestCauldron: requestCauldronUnlock,
    /* 0.54.0：爱液 / 体表 / 炼化 / 赋相 */
    pcNectarRecover: function (h) { return pcNectarRecover(ensureState(), h); },
    dryNectarBody: function () { return dryNectarBody(ensureState()); },
    nectarBodyAdd: nectarBodyAdd,
    absorbNectarBody: absorbNectarBody,
    loadoutPanel: function (host) { renderLoadoutPage(host, ensureState()); },
    tryRefine: tryRefine,
    tryAlchemy: tryAlchemy,
    collectCauldronResult: collectCauldronResult,
    cauldronBusy: function () { return cauldronBusy(ensureState()); },
    cauldronJobLeft: function () { return cauldronJobLeft(ensureState()); },
    wombToCauldron: wombToCauldron,
    clearCauldron: clearCauldron,
    bagToCauldron: bagToCauldron,
    cauldronTotal: function () { return cauldronTotalMl(ensureState()); },
    cauldronFemale: function () { return cauldronFemaleMl(ensureState()); },
    cauldronPendingTags: function (mode) { return cauldronTagsFor(ensureState(), mode || 'nectar'); },
    cauldronRefineReady: function (mode) { return cauldronRefineReady(ensureState(), mode); },
    cauldronRefineMissing: function (mode) { return cauldronRefineMissing(ensureState(), mode); },
    cauldronRefineStatus: function (mode) { return cauldronRefineStatus(ensureState(), mode); },
    cauldronUnlearned: function (mode) { return cauldronUnlearned(ensureState(), mode); },
    cauldronPair: function (mode) { return cauldronPairMl(ensureState(), mode || 'nectar'); },
    advanceNectarTime: function (h) { return advanceNectarTime(ensureState(), h); },
    learnTag: function (cat, name, from) { return learnTag(ensureState(), cat, name, from); },
    equipTag: equipTag,
    loadoutActive: loadoutActive,
    fireLoadout: fireLoadout,
    applyMaleTag: applyMaleTag,
    loadoutNames: loadoutNames,
    loadoutScentBonus: loadoutScentBonus,
    loadoutCollectRate: loadoutCollectRate,
    loadoutEffects: LOADOUT_EFFECTS,
    refineHoursFor: refineHoursFor,
    cauldronCap: function () { return CAULDRON_CAP; },
    refineEach: function () { return REFINE_EACH; },
    /* 0.56.0：炼丹蓝图 */
    blueprints: function (cat) { return blueprintList(ensureState(), cat); },
    blueprintCount: function (cat) { return blueprintList(ensureState(), cat).length; },
    alchemyStatus: function (cat, name) {
      var s = ensureState();
      var bp = blueprintList(s, cat).filter(function (b) { return b.name === name; })[0];
      return alchemyStatus(s, bp);
    },
    alchemyMats: function () { return ALCHEMY_MATS.slice(); },
    renderAlchemy: function (root) { renderAlchemyPage(root, ensureState()); return root; },
    renderGuide: function (root) { renderGuidePage(root || document.createElement('div'), ensureState()); return root; },
    pills: function () { return pillList(ensureState()); },
    giftPillTo: function (name, pill) { return applyPillTagToNpc(ensureState(), pill, name); },
    pillGroups: function () { return pillGroups(ensureState()); },
    pillSeq: function () { return Number(ensureState().pillSeq) || 0; },
    addPill: function (cat, name, from, src, use) { return addPill(ensureState(), cat, name, from, src, use); },
    eatPill: eatPill,
    givePill: givePill,
    pillGiveTargets: function () { return pillGiveTargets(ensureState()); },
    canGivePill: function (pill, n) { return canGivePill(ensureState(), pill, n); },
    craftPill: function (cat, name) {
      var bp = blueprintList(ensureState(), cat).filter(function (b) { return b.name === name; })[0];
      return craftPill(bp);
    },
    recipeOf: function (cat, name) {
      var bp = blueprintList(ensureState(), cat).filter(function (b) { return b.name === name; })[0];
      return bp ? recipeOf(bp) : null;
    },
    hours: function () { return gameHours(); },
    nectarBody: function () { return ensureState().nectarBody; },
    renderLoadout: function (root) { renderLoadoutPage(root, ensureState()); return root; },
    /* 0.49.0：女性档案 / 图鉴 / 测试入口 */
    femaleProfile: npcFemaleProfile,
    cardProfile: npcCardProfile,
    is3N: is3NCandidate,
    certCWord: CERT_C_WORD,
    nectarCats: NECTAR_CODEX_CATS,
    liquidCodex: LIQUID_CODEX,
    specialCats: SPECIAL_CODEX_CATS,
    liquidList: liquidList,
    liquidPaint: liquidSwatch,
    nectarTags: nectarAllTags,
    nectarText: nectarTagText,
    nectarPaint: nectarFxPaint,
    nectarCap: nectarCapOf,
    nectarRec: nectarRecOf,
    /* 调试：直接改某个女性 NPC 的爱液量（0.50.0 没有采集入口，用它验证空槽/半槽） */
    setNectar: function (name, ml) {
      var p = npcFemaleProfile(name);
      if (!p) return null;
      refreshNectarProfile(p);
      p.cur = Math.max(0, Math.min(p.cap, Number(ml) || 0));
      p.lastDay = V().gameday || 0;
      return { cap: p.cap, cur: p.cur, rec: p.rec };
    },
    recoverNectar: function (name) {
      var p = npcFemaleProfile(name);
      if (!p) return null;
      recoverNpc(p);
      return { cap: p.cap, cur: p.cur, rec: p.rec };
    },
    /* 通用：按 2 小时一跳结算任一 NPC（男性 / 女性都能测） */
    recoverSlot: function (name) {
      var p = npcCardProfile(name);
      if (!p) return null;
      if (p.kind === 'female') refreshNectarProfile(p);
      recoverNpc(p);
      return { kind: p.kind || 'male', cap: p.cap, cur: p.cur, lastRecoverHour: p.lastRecoverHour };
    },
    recoverTick: function () { return { hours: RECOVER_TICK_HOURS, max: RECOVER_TICK_MAX }; },
    buildFemaleCard: function (name) {
      var p = npcFemaleProfile(name);
      if (!p) return null;
      return buildFemaleCardBody(name, p, ensureState());
    },
    renderActive: function (root) {
      renderActivePage(root || document.createElement('div'), ensureState());
      return root;
    },
    boardLines: BOARD_LINES,
    boardDoubt: BOARD_DOUBT,
    brotherDoubt: BROTHER_DOUBT,
    gayDoubt: GAY_DOUBT,
    lesbianDoubt: LESBIAN_DOUBT,
    boardLine: boardLine,
    boardPairLine: boardPairLine,
    pcKnowsNpc: pcKnowsNpc,
    pcHasCharacteristic: pcHasCharacteristic,
    admirerNames: function (target) {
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
    },
    gayLines: GAY_LINES,
    gayLine: gayLine,
    lesbianLines: LESBIAN_LINES,
    lesbianLine: lesbianLine,
    boardComment: boardComment,
    brotherLines: BROTHER_LINES,
    brotherLine: brotherLine,
    brotherComment: brotherComment,
    boardKeys: BOARD_KEYS,
    personas: BOARD_PERSONAS,
    labels: TURNON_CN,
    boardTraits: boardTraits,
    sisterSignature: sisterSignature,
    special: isSpecialNpc,
    brotherKeys: BROTHER_KEYS,
    brotherPersonas: BROTHER_PERSONAS,
    brotherRoster: brotherRoster,
    brotherTraits: brotherTraits,
    brotherTick: brotherTick,
    renderBoard: function (root) {
      var s = ensureState();
      s.boardTab = 'sister';
      S._broDetail = null;
      boardEnsure(s);
      renderBoardPage(root || document.createElement('div'), s);
      return root;
    },
    findPostAuthor: findPostAuthor,
    boardNominatorLine: boardNominatorLine,
    setBoardTab: function (tab) {
      var s = ensureState();
      s.boardTab = tab === 'brother' ? 'brother' : 'sister';
      S._boardDetail = null;
      S._broDetail = null;
      var root = document.createElement('div');
      if (s.boardTab === 'brother') renderBrotherBoardPage(root, s);
      else renderBoardPage(root, s);
      return root;
    },
    renderBoardDetail: function (root) {
      var s = ensureState();
      s.boardTab = 'sister';
      S._broDetail = null;
      boardEnsure(s);
      var e = (s.board.entries || [])[0];
      if (!e) return root;
      S._boardDetail = e.name;
      renderBoardPage(root || document.createElement('div'), s);
      return root;
    },
    renderBrotherBoard: function (root) {
      var s = ensureState();
      s.boardTab = 'brother';
      S._broDetail = null;
      renderBrotherBoardPage(root || document.createElement('div'), s);
      return root;
    },
    renderBrotherBoardDetail: function (root) {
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
    },
    registerApp: registerModernUtility,
    renderLedger: function (root) {
      S._ledgerTab = 'home';
      renderLedger(root || document.createElement('div'), { host: 'modernutility' });
      return root;
    },
    renderFindHome: function (root) {
      S._findCompose = false;
      S._findPost = null;
      renderFindHome(root || document.createElement('div'), ensureState());
      return root;
    },
    renderFindClues: function (root) {
      renderFindClues(root || document.createElement('div'), ensureState());
      return root;
    },
    findTierCost: findTierCost,
    scheduleFindComments: scheduleFindComments,
    flushFindComments: flushFindComments,
    findCommentDelay: findCommentDelay,
    findPostCommenters: findPostCommenters,
    postLines: POST_LINES,
    postLinesMale: POST_LINES_MALE,
    postIntentMap: POST_INTENT_MAP,
    postPersonaMap: POST_PERSONA_MAP,
    postLinePair: postLinePair,
    malePostCommentLine: malePostCommentLine,
    findMaleCommenters: function (traits, exclude) {
      return findMaleCommenters(ensureState(), traits || [], exclude || '');
    },
    buildAskItems: buildAskItems,
    buildMissItems: buildMissItems,
    postCommentLine: postCommentLine,
    postCommentWho: postCommentWho,
    renderFindCompose: function (root) {
      S._findCompose = true;
      S._findPost = null;
      S._findDraft = { type: '寻人', tier: 0, clueId: null, title: '找人：求线索', body: '特征：…' };
      renderFindCompose(root || document.createElement('div'), ensureState());
      return root;
    },
    renderFindPost: function (root) {
      var s = ensureState();
      findEnsurePosts(s);
      S._findCompose = false;
      S._findPost = s.find.posts[0].id;
      renderFindPost(root || document.createElement('div'), s);
      return root;
    },
    worldTick: function () { worldTick(); },
    renderStorage: function (root) {
      // 测试用：储精袋页（含扇形图 / 图例 / 残留）渲染到给定节点
      renderStoragePage(root || document.createElement('div'), ensureState());
      return root;
    },
    renderSkills: function (root) {
      renderSkillsPage(root || document.createElement('div'), ensureState());
      return root;
    },
    organ: function () {
      return buildOrganV2(ensureState());
    },
    sleep: function (minutes) {
      onSleep(minutes || 120);
    },
    firstMeal: function () {
      return applyFirstMeal();
    },
    codexUnlock: codexUnlock,
    codexClear: codexClear,
    runSpecialTests: runSpecialTests,
    runOneSpecialTest: runOneSpecialTest,
    buildDebugGrid: buildDebugGrid
  };

  var timer = setInterval(function () {
    if (install()) clearInterval(timer);
  }, 300);
  setTimeout(function () {
    if (!window.__cccInstalled) console.warn('[CCC] 仍未完成注入；请确认 ModLoader 已加载本 mod。');
  }, 15000);
})();























