// Last one standing: the end of the evening. Everybody stands on a pedestal, the points of all games are its height.
// While a question runs, every pedestal sinks until its owner has answered. The fastest right answer lifts it, a wrong one drops it. Whoever touches the floor is out.
const { uid } = require('./store'), { baseId } = require('./typed');
const T = { max: 120e3, min: 80e3, cap: 138e3, lift: 6000, drop: 6000, limit: 15e3, count: 3500, show: 5200, faster: 0.1, every: 3, again: 10e3 };   // tuned with simulated evenings: the leader wins about every second time, the last one about every 20th; about 4 minutes
const hash = x => require('crypto').createHash('sha256').update('last one standing ' + x).digest('hex').slice(0, 16), KEY = '9672dfccbee69f35';
const LEVELS = [1, 1, 2, 1, 2, 2, 3, 1, 2, 3];   // easy ones first, then mixed
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const alive = f => f.ents.filter(e => !e.out);
const RUNS = ['count', 'ask', 'show'];

const mixin = {
  finaleSlow() { return ['relaxed', 'off'].includes(this.g.settings.timeMode) ? 1.5 : 1; },   // more time for everybody
  finaleRunning() { return this.g.phase === 'finale' && RUNS.includes(this.g.finale?.stage); },
  // Questions: General knowledge, not played yet, not asked tonight, short enough to read quickly
  finaleDeck() {
    const pl = this.lib.playlists.find(p => p.id === 'game-gk'); if (!pl) return [];
    const tonight = new Set((this.g.evening?.queue || []).flatMap(q => q.itemIds).map(baseId)), groups = new Set([...tonight].map(id => this.item(id)?.group).filter(Boolean));
    const fits = id => { const i = this.item(id); if (!i || i.kind !== 'choice' || tonight.has(id) || (i.group && groups.has(i.group))) return false; const L = this.localize(i); return L.prompt.length <= 110 && (L.options || []).filter(Boolean).length === 4 && L.options.every(o => String(o).length <= 40); };
    const fresh = shuffle(this.availableIds(pl)).filter(fits), pool = fresh.length >= 40 ? fresh : [...fresh, ...shuffle(this.availableIds(pl, this.lang, true)).filter(id => this.isPlayed(id) && fits(id))];   // hardly any left: old ones may come back
    const seen = new Set(), by = { 1: [], 2: [], 3: [] }, out = [];
    for (const id of pool) { const i = this.item(id); if (i.group && seen.has(i.group)) continue; if (i.group) seen.add(i.group); by[i.level || 1].push(id); }
    for (let n = 0; n < 80; n++) { const l = LEVELS[n % LEVELS.length], id = by[l].shift() || by[2].shift() || by[1].shift() || by[3].shift(); if (!id) break; out.push(id); }
    return out;
  },
  // Who stands on a pedestal: every team, every player without a team; with "split the teams" every single player, who starts with the time of the team
  finaleEnts(split, test = false) {
    const g = this.g, sc = this.scores(), made = this.g.finale?.test || test, teams = g.settings.teamsEnabled ? g.teams.filter(t => g.players.some(p => p.teamId === t.id)) : [], out = [];
    const ent = (x, members, score, team) => ({ id: x.id, name: x.name, photo: x.photo || null, emoji: x.emoji || '', color: x.color, team: team || '', members, score, ms: 0, at: null, pick: null, by: null, out: null });
    for (const t of teams) { const ps = g.players.filter(p => p.teamId === t.id), s = sc.teams[t.id] || 0; if (split) for (const p of ps) out.push(ent(p, [p.id], s, t.name)); else out.push(ent(t, ps.map(p => p.id), s)); }
    for (const p of g.players) if (!teams.some(t => t.id === p.teamId)) out.push(ent(p, [p.id], sc.players[p.id] || 0));
    if (made) { const v = new Map(); for (const e of out) { const k = e.team || e.id; if (!v.has(k)) v.set(k, 100 - 11 * v.size); e.score = v.get(k); } }   // the test: made-up points
    const top = Math.max(0, ...out.map(e => e.score)), k = v => (top > 0 ? Math.max(0, v) / top : 1);
    for (const e of out) { e.ms = Math.round(Math.max(T.min, T.max * k(e.score))); e.start = e.ms; }
    return out.sort((a, b) => b.ms - a.ms || (a.team < b.team ? -1 : a.team > b.team ? 1 : 0));
  },
  canFinale() { const g = this.g; return g.players.length >= 2 && (this.finaleEnts(false).length >= 2 || this.finaleEnts(true).length >= 2) && this.finaleDeck().length >= 10; },
  // The entrance for the owner of the game: the finale alone, with a password, so that nobody practises it. Nothing of it is kept.
  finaleTest({ pass } = {}) {
    const g = this.g; if (hash(String(pass ?? '').trim()) !== KEY) this.stop('Wrong password.'); if ((g.evening && !g.evening.done) || !['lobby', 'ended', 'revealed', 'finale'].includes(g.phase) || this.finaleRunning()) this.stop('Finish the evening first.');
    if (g.phase !== 'lobby' && !g.finale?.test) this.stop('Press "New game" first.');
    const own = g.finale?.test ? g.finale.bots : []; if (g.players.length < 4) { const had = new Set(g.players.map(p => p.id)); this.addBots(4 - g.players.length); own.push(...g.players.filter(p => !had.has(p.id)).map(p => p.id)); }
    this.openFinale({ test: true, bots: own }); return { ok: true };
  },
  finaleTestEnd() { const g = this.g, f = g.finale; clearInterval(this._fbots); g.players = g.players.filter(p => !f.bots.includes(p.id)); g.finale = null; g.phase = 'lobby'; this.changed(); },
  openFinale(more = {}) {
    const g = this.g, split = this.finaleEnts(false).length < 2;   // only one team: it can only be played one by one
    g.finale = { stage: more.test ? 'intro' : 'offer', split, must: split, ents: this.finaleEnts(split, !!more.test), q: 0, groups: [], again: 0, pausedAt: null, ...more }; g.phase = 'finale'; this.changed();
  },
  // After the last game everybody is asked: ready for the real final? Yes = the pedestals, no = finaleSkip, the points decide.
  finaleYes() { const f = this.g.finale; if (this.g.phase !== 'finale' || f.stage !== 'offer') this.stop('The finale has already started.'); f.stage = 'intro'; f.ents = this.finaleEnts(f.split); this.changed(); },
  finaleSplit({ on } = {}) {
    const f = this.g.finale; if (this.g.phase !== 'finale' || f.stage !== 'intro') this.stop('The finale has already started.'); if (f.must) return;
    f.split = !!on; f.ents = this.finaleEnts(f.split); this.changed();
  },
  finaleStart() {
    const f = this.g.finale; if (this.g.phase !== 'finale' || f.stage !== 'intro') this.stop('The finale has already started.');
    f.ents = this.finaleEnts(f.split); if (f.ents.length < 2) this.stop('At least two are needed for the finale.'); f.deck = this.finaleDeck(); if (!f.deck.length) this.stop('There are no questions left for the finale.');
    f.stage = 'count'; f.count = f.ents.length; this.finaleAsk(T.count);
  },
  finaleSkip() { const g = this.g; if (g.phase !== 'finale') this.stop('There is no finale right now.'); if (g.finale.test) return this.finaleTestEnd(); clearInterval(this._fbots); if (!g.finale.done) g.finale = null; if (g.evening) g.evening.done = true; this.endGame(); },
  finalePause() { const f = this.g.finale; if (!this.finaleRunning() || f.pausedAt) this.stop('Nothing to pause.'); f.pausedAt = Date.now(); this.changed(); },
  finaleResume() {
    const f = this.g.finale; if (!this.finaleRunning() || !f.pausedAt) this.stop('Not paused.'); const d = Date.now() - f.pausedAt;
    for (const k of ['askAt', 'endAt', 'next']) if (f[k]) f[k] += d; for (const e of f.ents) if (e.at) e.at += d; for (const b of this._fjobs || []) b.at += d; f.pausedAt = null; this.changed();
  },
  // The next question. It appears after wait ms, and from then on everybody sinks.
  finaleAsk(wait = 0, now = Date.now()) {
    const g = this.g, f = g.finale; if (!f.deck.length) f.deck = this.finaleDeck(); const id = f.deck.shift(), it = id && this.item(id); if (!it) { if (id) return this.finaleAsk(wait, now); return this.finaleEnd(); }
    const L = this.localize(it), mix = shuffle([0, 1, 2, 3]), slow = this.finaleSlow();
    f.q++; f.id = uid(); f.itemId = id; f.prompt = L.prompt; f.options = mix.map(i => L.options[i]); f.right = mix.indexOf(it.correctIndex); f.explanation = L.explanation || '';
    f.rate = Math.round((1 + T.faster * Math.floor((f.q - 1) / T.every)) / slow * 1000) / 1000; f.askAt = now + wait; f.endAt = f.askAt + T.limit * slow; f.fun = {}; f.stage = wait ? 'count' : 'ask'; f.next = null; f.first = null;
    for (const e of f.ents) Object.assign(e, { at: null, pick: null, by: null, change: 0, from: null });
    if (!g.test && !f.test) this.markPlayed(id); this.finaleBots(); this.changed();
  },
  finaleAnswer(playerId, { optionIndex, roundId } = {}) {
    const f = this.g.finale, now = Date.now(); this.player(playerId); if (!this.finaleRunning() || f.stage === 'show' || (roundId && roundId !== f.id)) this.stop('No round is open.'); if (f.pausedAt) this.stop('The round is paused.');
    if (now < f.askAt) this.stop('Wait for the countdown.'); this.finaleTick(now); if (this.g.finale !== f || f.stage !== 'ask' || now >= f.endAt) this.stop('Time is up.');
    const o = Number(optionIndex); if (!Number.isInteger(o) || o < 0 || o > 3) this.stop('Pick an answer.');
    const e = f.ents.find(x => x.members.includes(playerId));
    if (!e || e.out) { if (!(playerId in f.fun)) f.fun[playerId] = o; this.changed(); return { ok: true }; }   // who is out plays on for fun
    if (e.at) return { ok: true, late: true };   // the first answer counts, also in a team
    e.at = now; e.pick = o; e.by = playerId; if (o === f.right && !f.first) f.first = e.id;
    if (alive(f).every(x => x.at)) this.finaleShow(now); else this.changed();
    return { ok: true };
  },
  finaleTick(now = Date.now()) {
    const f = this.g.finale; if (!this.finaleRunning() || f.pausedAt) return; f.lastTick = now;
    if (f.stage === 'count') { if (now < f.askAt) return; f.stage = 'ask'; this.changed(); }
    if (f.stage === 'show') { if (now >= f.next) { if (f.over) this.finaleEnd(); else this.finaleAsk(0, now); } return; }
    // who touches the floor while thinking?
    const lim = Math.min(now, f.endAt), gone = alive(f).filter(e => !e.at).map(e => ({ e, t: f.askAt + e.ms / f.rate })).filter(x => x.t <= lim).sort((a, b) => a.t - b.t);
    while (gone.length) { const t = gone[0].t, grp = gone.filter(x => x.t - t < 2).map(x => x.e); gone.splice(0, grp.length); this.finaleOut(grp); if (f.over) break; }
    if (f.over || now >= f.endAt || alive(f).every(e => e.at)) return this.finaleShow(lim);
    if (now - (this.lastTickSave || 0) > 2000) { this.lastTickSave = now; this.store.save(); }
  },
  // These touch the floor together. One of them always stays when nobody else is left.
  finaleOut(grp) {
    const f = this.g.finale, left = alive(f).length - grp.length;
    if (left === 0 && grp.length > 1 && f.again < 3) { f.again++; for (const e of grp) { e.ms = T.again; e.at = null; e.saved = true; } f.endAt = Math.min(f.endAt, Date.now()); return; }   // all at the same moment: they get up again
    if (left === 0) { f.over = true; return; }
    for (const e of grp) { e.out = { q: f.q }; e.ms = 0; } f.groups.push(grp.map(e => e.id)); if (left === 1) f.over = true; this.changed();
  },
  finaleShow(now) {
    const g = this.g, f = g.finale; clearInterval(this._fbots); const L = alive(f);
    for (const e of L) { if (e.saved) { e.from = 0; e.change = e.ms; continue; } const at = Math.max(0, e.ms - Math.max(0, Math.min(e.at ?? now, f.endAt) - f.askAt) * f.rate); e.from = at; e.ms = at; }
    f.stage = 'show'; const slow = this.finaleSlow();
    if (!f.over) {
      for (const e of L) { if (e.saved || e.pick === null) continue; if (e.pick !== f.right) { e.change = -T.drop; e.ms -= T.drop; } else if (e.id === f.first) { e.change = T.lift; e.ms = Math.min(T.cap, e.ms + T.lift); } }
      const down = L.filter(e => e.ms <= 0).sort((a, b) => a.ms - b.ms);
      if (down.length && down.length === L.length) {   // all of them: who would have lasted longest stays
        const best = down[down.length - 1].ms, top = down.filter(e => best - e.ms < 1), rest = down.filter(e => !top.includes(e));
        for (const e of rest) this.finaleOut([e]); if (!f.over) this.finaleOut(top);
      } else while (down.length) { const m = down[0].ms, grp = down.filter(e => e.ms - m < 1); down.splice(0, grp.length); this.finaleOut(grp); }
    }
    for (const e of f.ents) { delete e.saved; if (f.over && !e.out) e.ms = Math.max(1500, e.ms); } f.fell = f.ents.filter(e => e.out?.q === f.q).map(e => e.id);
    f.next = Date.now() + T.show * (slow > 1 ? 1.3 : 1); this.changed();
  },
  finaleEnd() { const g = this.g, f = g.finale; clearInterval(this._fbots); f.stage = 'over'; f.done = true; f.deck = []; this.changed(); },
  // Places: the winner, then who lasted longest. The points of the evening stay as they are.
  finaleRows() {
    const g = this.g, f = g.finale; if (!f?.done) return null; const sorted = [alive(f), ...[...f.groups].reverse().map(ids => ids.map(id => f.ents.find(e => e.id === id)))], rows = []; let rank = 1;
    for (const grp of sorted) { for (const e of grp) { const x = g.teams.find(t => t.id === e.id) || g.players.find(p => p.id === e.id) || e; rows.push({ id: e.id, name: x.name, photo: x.photo || null, emoji: x.emoji || '', color: x.color, score: e.score, rank, lasted: e.out ? e.out.q : 0 }); } rank += grp.length; }
    return rows;
  },
  finaleLeaves(playerId) {
    const f = this.g.finale; if (this.g.phase !== 'finale' || f.stage === 'over') return; if (['offer', 'intro'].includes(f.stage)) { f.ents = this.finaleEnts(f.split); return; }
    for (const e of f.ents) { if (!e.members.includes(playerId)) continue; e.members = e.members.filter(x => x !== playerId); if (!e.members.length && !e.out) { if (alive(f).length > 1) { e.out = { q: f.q }; e.ms = 0; f.groups.push([e.id]); } if (alive(f).length === 1) { f.over = true; if (f.stage !== 'show') this.finaleShow(Date.now()); } } }
  },
  // Test players: the same knowledge and speed as in the other games
  finaleBots() {
    clearInterval(this._fbots); const g = this.g, f = g.finale, bots = g.players.filter(p => p.bot); this._fjobs = []; if (!bots.length) return;
    const q = { it: this.item(f.itemId), id: f.itemId, r: { kind: 'choice', prompt: f.prompt, options: f.options } }, d = this.difficulty(q), read = 0.4 + (f.prompt.length + f.options.join('').length * 0.6) / 34;
    for (const p of bots) { const m = this.mind(p), know = this.knows(m, q, d), wrong = [0, 1, 2, 3].filter(i => i !== f.right), o = know || Math.random() < 0.22 ? f.right : wrong[Math.floor(Math.random() * 3)]; this._fjobs.push({ id: p.id, o, at: f.askAt + (read * m.tempo + (know ? 0.5 + d * 2 : 2.4) * (0.6 + Math.random() * 0.9)) * 1000 }); }
    const my = f.id; this._fbots = setInterval(() => { const F = this.g.finale; if (!F || F.id !== my || !['count', 'ask'].includes(F.stage)) return clearInterval(this._fbots); if (F.pausedAt) return; const now = Date.now(); for (const j of this._fjobs) if (!j.done && now >= j.at) { j.done = true; try { this.finaleAnswer(j.id, { optionIndex: j.o }); } catch { /* the question is over */ } } }, 60); this._fbots.unref?.();
  },
  finaleView(role, playerId) {
    const g = this.g, f = g.finale; if (!f || g.phase !== 'finale') return null; const asked = ['ask', 'show'].includes(f.stage), open = f.stage === 'show', me = role === 'player' ? f.ents.find(e => e.members.includes(playerId)) : null;
    return { test: !!f.test, stage: f.stage, id: f.id, q: f.q, split: f.split, teams: g.settings.teamsEnabled && !f.must && g.teams.some(t => g.players.filter(p => p.teamId === t.id).length > 1), cap: T.cap, limit: f.endAt - f.askAt, rate: f.rate, askAt: f.askAt, endAt: f.endAt, pausedAt: f.pausedAt, over: open && !!f.over,
      prompt: asked ? f.prompt : undefined, options: asked ? f.options : undefined, right: open ? f.right : undefined, explanation: open ? f.explanation : undefined, first: open ? f.first : undefined,
      ents: f.ents.map(e => ({ id: e.id, name: e.name, photo: e.photo, emoji: e.emoji, color: e.color, team: e.team || undefined, n: e.members.length, ms: e.ms, at: e.at, out: e.out, from: open ? e.from : undefined, change: open ? e.change : undefined, pick: open ? e.pick : undefined })),
      mine: role === 'player' ? { id: me?.id, pick: me && !me.out ? e2(me) : f.fun?.[playerId], by: me && me.by && me.by !== playerId ? g.players.find(p => p.id === me.by)?.name : undefined } : undefined };
  }
};
const e2 = e => (e.pick === null ? undefined : e.pick);
module.exports = { mixin, T };
