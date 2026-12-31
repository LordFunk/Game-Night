// Extra points on top of the normal ones. Everything is worked out again from the played rounds after every change, so it stays right when the host corrects an answer later.
//   fast     the first right answer: 5 points, the second time in a row 10, then 15, 20 and never more than 25, until somebody else is first (or nobody is right)
//   prof     The Professor: 10 right answers in a row = 50 points, and 10 more for every further one until the first wrong one
//   breaker  whoever ends such a row of somebody else gets what it was worth: the last bonus of the fastest, 10 for a Professor, 10 for a Dominator. Shorter rows of right answers only count for the award
//   gamble   The Secret gambler: every right answer counts double in the game that was chosen, once an evening
//   dom      The Dominator: 3 games won in a row = 10 points, and 10 more for every further one until somebody else wins
const { round2 } = require('./scoring');
const X = { fast: 5, fastMax: 25, prof: 50, profMore: 10, profFrom: 10, dom: 10, domFrom: 3, broken: { fast: 2, right: 3, dom: 3 } };
const GAMBLE_KINDS = ['text', 'choice', 'list', 'order'];   // games with right answers; no voting, no guessing
const WHY = { fast: 'First right answer', prof: 'The Professor', breaker: 'Streak breaker', gamble: 'Secret gambler', dom: 'The Dominator', reins: 'The reins' };
const fastPts = n => Math.min(X.fast * n, X.fastMax), first = (a, b) => a.elapsedMs - b.elapsedMs || a.submittedAt - b.submittedAt;

const mixin = {
  // Every finished round with its answers, oldest first
  playedRounds() {
    const g = this.g, open = r => r === g.round && ['playing', 'paused', 'ready'].includes(g.phase);
    return g.rounds.filter(x => !x.practice).map(x => { const r = g.round?.no === x.no ? g.round : x.snap; return r?.answers && !open(r) ? { no: x.no, gameKey: x.gameKey, kind: r.kind, scoring: r.scoring || {}, firstWins: r.firstWins, answers: r.answers.filter(a => a.status !== 'voided') } : null; }).filter(Boolean);
  },
  extras() {
    const g = this.g; this._xdirty = false; if (g.round?.practice) return; const run = {}, stats = {}; let lead = { id: null, n: 0 };
    const st = id => stats[id] ||= { prof: 0, broke: 0, gamble: 0, dom: 0, run: 0 };
    for (const r of this.playedRounds()) {
      const want = new Map(), add = (id, k, p) => { const m = want.get(id) || want.set(id, {}).get(id); m[k] = p; }, right = r.answers.filter(a => a.status === 'correct');
      if (['text', 'choice'].includes(r.kind) && !r.answers.some(a => a.status === 'review')) {
        const best = r.scoring.deduction > 0 && !r.firstWins ? right.filter(a => a.hostPoints === undefined).sort(first)[0] : null, broke = [];   // what every ended row was worth
        if (r.scoring.deduction > 0 && !r.firstWins) {   // without a clock speed does not count, and the row simply waits
          if (best && best.playerId !== lead.id) { if (lead.n >= X.broken.fast) broke.push(fastPts(lead.n)); lead = { id: best.playerId, n: 1 }; } else if (best) lead.n++; else lead = { id: null, n: 0 };
          if (best) add(best.playerId, 'fast', fastPts(lead.n));
        }
        const ok = new Set(right.map(a => a.playerId)), top = best || [...right].sort(first)[0];
        for (const p of g.players) { const was = run[p.id] || 0; if (ok.has(p.id)) { run[p.id] = was + 1; st(p.id).run = Math.max(st(p.id).run, was + 1); if (was + 1 >= X.profFrom) { const n = was + 1 === X.profFrom ? X.prof : X.profMore; add(p.id, 'prof', n); st(p.id).prof += n; } } else { run[p.id] = 0; if (was >= X.broken.right && top && top.playerId !== p.id) broke.push(was >= X.profFrom ? X.profMore : 0); } }
        if (broke.length && top) { add(top.playerId, 'breaker', broke.reduce((n, x) => n + x, 0)); st(top.playerId).broke += broke.length; }
      }
      if (GAMBLE_KINDS.includes(r.kind)) for (const a of r.answers) if (g.gamble?.[a.playerId] === r.gameKey && r.gameKey) { const base = this.basePoints(a); if (base > 0 && (['list', 'order'].includes(r.kind) || a.status === 'correct')) { add(a.playerId, 'gamble', base); st(a.playerId).gamble += base; } }
      const ids = new Set([...want.keys(), ...r.answers.filter(a => a.extra).map(a => a.playerId)]);
      for (const id of ids) { const a = r.answers.filter(x => x.playerId === id).pop(); if (a) this.setExtras(r, a, want.get(id) || {}); }
    }
    this.dominator(st); g.feats = stats;
  },
  live(filter) { const gone = this._gone && this._goneN === this.g.ledger.length ? this._gone : (this._goneN = this.g.ledger.length, this._gone = new Set(this.g.ledger.filter(e => e.reverses).map(e => e.reverses))); return this.g.ledger.filter(e => filter(e) && !gone.has(e.id) && !e.reverses); },
  basePoints(a) { return round2(this.live(e => e.answerId === a.id && !e.x && !e.placement).reduce((n, e) => n + e.points, 0)); },
  takeBack(e, reason) { this.addLedger({ playerId: e.playerId, teamId: e.playerId ? null : e.teamId, points: -e.points, kind: 'correction', gameKey: e.gameKey, bonus: e.bonus, reason, answerId: e.answerId, reverses: e.id, roundNo: e.roundNo, playerName: e.playerName, x: e.x }); },
  setExtras(r, a, want) {
    const have = this.live(e => e.answerId === a.id && e.x); let moved = false;
    for (const e of have) if (want[e.x] !== e.points) { this.takeBack(e, WHY[e.x] + ' (corrected)'); moved = true; }
    for (const [k, p] of Object.entries(want)) if (p && !have.some(e => e.x === k && e.points === p)) { this.addLedger({ playerId: a.playerId, points: p, kind: 'extra', x: k, reason: WHY[k], answerId: a.id, roundNo: r.no, gameKey: r.gameKey || null, playerName: g_name(this, a.playerId) }); moved = true; }
    const keep = Object.fromEntries(Object.entries(want).filter(([, p]) => p)); a.extra = Object.keys(keep).length ? keep : undefined; a.fast = keep.fast || 0;
    if (moved) a.points = round2(this.live(e => e.answerId === a.id && !e.placement).reduce((n, e) => n + e.points, 0));
  },
  // Winners of the finished games in the order they were played: { key, ids }
  gameWinners() {
    const g = this.g, keys = [...new Set(g.rounds.filter(r => r.gameKey && g.settled?.[r.gameKey]).map(r => r.gameKey))];
    return keys.map(key => { const rows = this.gameRows(key), top = rows.filter(x => x.rank === 1 && x.raw !== null && (rows.lower || x.raw > 0)); return { key, last: Math.max(...g.rounds.filter(r => r.gameKey === key).map(r => r.no)), ids: top.map(x => x.id) }; });
  },
  // What the Secret gambler has doubled for somebody in this game. It belongs to the gambler alone: whoever rides along gets the normal points.
  gambled(key, id, byTeam) { const s = this.sumLedger(e => e.gameKey === key && !e.placement && !e.bonus && e.x === 'gamble'); if (!byTeam) return s.players[id] || 0; return s.teams[id] || 0; },
  dominator(st = id => ({})) {
    const g = this.g, { byTeam, list } = this.gameEntities(), run = {}, want = [], members = id => (byTeam ? g.players.filter(p => p.teamId === id).map(p => p.id) : [id]);
    for (const w of this.gameWinners()) {
      if (!w.ids.length) continue; let broken = 0;
      for (const x of list) { const was = run[x.id] || 0; if (w.ids.includes(x.id)) { run[x.id] = was + 1; if (was + 1 >= X.domFrom) { want.push({ id: x.id, key: w.key, no: w.last, x: 'dom', p: X.dom, n: was + 1 }); members(x.id).forEach(id => { st(id).dom = (st(id).dom || 0) + X.dom; }); } } else { run[x.id] = 0; if (was >= X.broken.dom) broken++; } }
      if (broken) for (const id of w.ids) { want.push({ id, key: w.key, no: w.last, x: 'breaker', p: X.dom * broken }); members(id).forEach(m => { st(m).broke = (st(m).broke || 0) + broken; }); }
    }
    // The reins: whoever was last rides along and gets what the leader won in this game, on top of the own points
    for (const q of g.reins?.list || []) { if (!g.settled?.[q.key] || !list.some(x => x.id === q.id)) continue; const lead = this.gameRows(q.key).find(x => x.id === q.to), p = Math.round((lead?.points || 0) - this.gambled(q.key, q.to, byTeam)), no = Math.max(0, ...g.rounds.filter(r => r.gameKey === q.key).map(r => r.no)); if (p > 0) want.push({ id: q.id, key: q.key, no, x: 'reins', p }); }
    const have = this.live(e => e.xk), same = (e, w) => e.x === w.x && e.xk === w.key && (e.playerId || e.teamId) === w.id && e.points === w.p;
    for (const e of have) if (!want.some(w => same(e, w))) this.takeBack(e, WHY[e.x] + ' (corrected)');
    for (const w of want) if (!have.some(e => same(e, w))) this.addLedger({ playerId: byTeam ? null : w.id, teamId: byTeam ? w.id : null, points: w.p, kind: 'extra', bonus: true, x: w.x, xk: w.key, reason: WHY[w.x], roundNo: w.no });
    g.domRun = run;
  },
  // ---------- the Secret gambler: once an evening, before a game with right answers. Nobody sees it until the first doubled points. ----------
  gambleGame(q = this.g.evening?.queue[this.g.evening.gi]) { const it = q && this.item(q.itemIds[0]); return !!it && GAMBLE_KINDS.includes(it.kind); },
  gambleState(playerId) {
    const g = this.g, ev = g.evening, q = ev && !ev.done && ev.queue[ev.gi], key = g.gamble?.[playerId]; if (!q || g.phase !== 'intro' || ev.show || ev.ii >= 0) return null;
    if (key && key !== q.key && g.rounds.some(r => r.gameKey === key)) return { used: true }; return { ok: this.gambleGame(q), on: key === q.key, last: !ev.queue.slice(ev.gi + 1).some(x => this.gambleGame(x)) };
  },
  setGamble(playerId, { on } = {}) {
    this.player(playerId); const g = this.g, st = this.gambleState(playerId); if (!st) this.stop('Only right before a game starts.'); if (st.used) this.stop('You have already used it tonight.'); if (!st.ok) this.stop('Not in this game.');
    g.gamble ||= {}; if (on) g.gamble[playerId] = g.evening.queue[g.evening.gi].key; else delete g.gamble[playerId]; this.changed(); return { on: !!on };
  }
};
const g_name = (e, id) => e.g.players.find(p => p.id === id)?.name;
module.exports = { mixin, X, GAMBLE_KINDS };
