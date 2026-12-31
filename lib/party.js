// Three knock-out games that need no questions: musical chairs, red light green light and the crocodile with the bad tooth.
// One round = one whole game. r.party holds everything; the screens only get what they may know (partyView): never when the music stops and never which tooth is the bad one.
const { placementPoints } = require('./scoring');
const CAMP = require('./camp-games').GAMES, GAMES = ['chairs', 'light', 'croc', ...Object.keys(CAMP)];   // CAMP: the newer games without questions have their own file
const T = { grab: 7000, show: 4200, early: 1300, noSeat: 2600,          // musical chairs
  turn: 800, kind: 260, race: 90000,                                    // red light: the butler needs 0.8 s to turn around, and 0.26 s are forgiven (wifi)
  pick: 8000, press: 950, snap: 3800, away: 2000 };                     // crocodile
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// The same number of teeth for everybody: 2 players 8, 3 players 9, 6 players 12, 12 players 12
const teethFor = n => (n >= 8 ? n : Math.ceil(8 / n) * n);
// Many players: two chairs disappear at a time until eight are left, so nobody waits for ever
const chairsFor = n => (n > 9 ? n - 2 : n - 1);
const BUILT_IN = [1, 2, 3, 4, 5, 6].map(i => ({ url: `/sounds/party/rag-${i}.mp3`, durationSec: 106, name: '' }));

module.exports = {
  T, GAMES, teethFor, chairsFor,
  mixin: {
    partyNew(game, item) { const L = item && this.localize(item); return { ...(item?.shape ? { shape: item.shape, name: L.answer } : {}), game, mode: game === 'chairs' ? null : 'phone', alive: [], all: [], outs: [], stage: '', until: null }; },
    // Host: on the phones or for real in the room? Asked before every round of musical chairs.
    partyMode({ mode }) {
      const g = this.g, r = g.round; if (r?.kind !== 'party' || r.party.game !== 'chairs' || g.phase !== 'ready') this.stop('Not now.');
      r.party.mode = mode === 'live' ? 'live' : 'phone'; this.changed();
    },
    partyStart(r) {
      const p = r.party, g = this.g; if (!p.mode) this.stop('Choose first: on the phones or for real?');
      if (g.players.length < 2) this.stop('This game needs at least two players.');
      p.all = mix(g.players.map(x => x.id)); p.alive = [...p.all]; p.outs = []; p.stop = 0;
      if (CAMP[p.game]) return CAMP[p.game].start(this, p, r.startAt);
      if (p.game === 'chairs') this.partyMusic(r.startAt);
      if (p.game === 'light') { p.pos = Object.fromEntries(p.all.map(id => [id, 0])); p.hold = {}; p.since = {}; p.done = []; p.last = r.startAt; p.endAt = r.startAt + T.race; this.partyGreen(r.startAt, true); }
      if (p.game === 'croc') { p.turn = p.alive[0]; this.partyJaw(r.startAt); }
    },
    // After a pause everything goes on where it was
    partyShift(p, ms) { for (const k of ['until', 'from', 'last', 'endAt', 'redAt']) if (p[k]) p[k] += ms; for (const k of ['botAt', 'since']) for (const id in p[k] || {}) if (p[k][id]) p[k][id] += ms; },

    // ----- musical chairs -----
    partySongs() { return this.chairSongs?.length ? this.chairSongs : BUILT_IN; },
    partyMusic(now) {
      const p = this.g.round.party, list = this.partySongs(), used = p.used || [], left = list.filter(s => !used.includes(s.url)), s = pick(left.length ? left : list), len = rnd(10, 30), dur = s.durationSec || 0;
      p.used = left.length ? [...used, s.url] : [s.url];
      const from = dur > 40 ? rnd(0, dur - 33) : 0;   // somewhere in the song, with enough left for the longest wait
      p.song = { url: s.url, at: +from.toFixed(1), loop: dur > 0 && dur < 33 }; p.stage = 'music'; p.from = now; p.until = now + len * 1000; p.seats = null; p.early = {}; p.botAt = null; p.lastOut = []; p.stop++;
    },
    partySit(id, seat) {
      const p = this.g.round.party, now = Date.now(); if (!p.alive.includes(id)) this.stop('You are out. Better luck next round!');
      if (p.stage === 'music') { if (!p.early[id]) { p.early[id] = true; this.changed(); } return { status: 'early' }; }
      if (p.stage !== 'grab') return { status: 'late' };
      if (p.early[id] && now < p.from + T.early) return { status: 'early' };
      if (p.seats.includes(id)) return { status: 'sitting' };
      const n = Number(seat); if (!Number.isInteger(n) || n < 0 || n >= p.seats.length) this.stop('Not now.');
      if (p.seats[n]) return { status: 'taken' };
      p.seats[n] = id; if (p.seats.every(Boolean)) p.until = now; this.changed(); return { status: 'sitting' };
    },
    partyChairs(p, now) {
      if (p.stage === 'music') {
        if (now < p.until) return;
        if (p.mode === 'live') { p.stage = 'stopped'; p.until = null; return this.changed(); }
        p.stage = 'grab'; p.from = now; p.until = now + this.hiloMs(T.grab); p.seats = Array(chairsFor(p.alive.length)).fill(null); this.changed(); return;
      }
      if (p.stage === 'grab') {
        for (const b of this.partyBots(p)) { p.botAt ||= {}; p.botAt[b.id] ||= now + rnd(480, 1500) * b.mind.tempo; if (now >= p.botAt[b.id] && !p.seats.includes(b.id)) { const free = p.seats.map((x, i) => (x ? -1 : i)).filter(i => i >= 0); if (free.length) { p.seats[pick(free)] = b.id; this.changed(); } } }
        if (now < p.until && !p.seats.every(Boolean)) return;
        const out = p.seats.some(Boolean) ? p.alive.filter(id => !p.seats.includes(id)) : [];   // nobody sat down: the same again
        this.partyOut(p, out); p.lastOut = out; p.stage = 'show'; p.until = now + (out.length ? T.show : T.noSeat); this.changed(); return;
      }
      if (p.stage === 'show' && now >= p.until) { if (p.alive.length < 2) return this.closeRound('', true); this.partyMusic(now); this.changed(); }
    },
    // Played for real: the host starts the music again when a chair is gone …
    partyNext() { const g = this.g, p = g.round?.party; if (g.phase !== 'playing' || p?.mode !== 'live' || p.stage !== 'stopped') this.stop('Not now.'); this.partyMusic(Date.now()); this.changed(); },
    // … and at the end enters who came first, second, … last.
    partyRank({ order } = {}) {
      const g = this.g, r = g.round, p = r?.party; if (!['playing', 'paused'].includes(g.phase) || p?.mode !== 'live') this.stop('Not now.');
      const ids = [...new Set(Array.isArray(order) ? order : [])].filter(id => g.players.some(x => x.id === id)); if (ids.length < 2) this.stop('Tap at least two names, the winner first.');
      p.order = ids; this.closeRound('', true);
    },

    // ----- red light, green light -----
    partyGreen(now, first) { const p = this.g.round.party; p.stage = 'green'; p.stop++; p.until = now + (first ? rnd(3200, 5000) : rnd(1500, 5200)); p.botAt = {}; p.lastOut = []; },
    partyHold(id, on) {
      const p = this.g.round.party, now = Date.now(); if (!p.alive.includes(id) || p.done.includes(id)) return { status: p.done.includes(id) ? 'done' : 'out' };
      if (on && !p.hold[id]) { p.since[id] = now; if (p.stage === 'red' && now > p.redAt + T.kind) { this.partyCatch(p, [id]); this.partyLightEnd(p); return { status: 'out' }; } }
      p.hold[id] = !!on; return { status: 'ok' };
    },
    partyCatch(p, ids) { ids = ids.filter(id => p.alive.includes(id)); if (!ids.length) return; for (const id of ids) p.hold[id] = false; p.outs.push(ids); p.alive = p.alive.filter(x => !ids.includes(x)); p.lastOut = [...p.lastOut, ...ids]; this.changed(); },
    // Over as soon as nothing can change any more: everybody has arrived or is out, or only one is still on the way
    partyLightEnd(p, now = Date.now()) { const run = p.alive.filter(id => !p.done.includes(id)); if (p.stage !== 'over' && (run.length === 0 || (run.length === 1 && p.all.length > 1 && (p.outs.length || p.done.length)) || now >= p.endAt)) { p.stage = 'over'; p.until = now + 3200; this.changed(); return true; } return false; },
    partyLight(p, now) {
      if (p.stage === 'over') { if (now >= p.until) this.closeRound('', true); return; }
      const dt = Math.min(400, now - p.last) / 1000; p.last = now;
      for (const x of this.g.players) if (!x.bot && !x.connected) p.hold[x.id] = false;   // a phone without a connection cannot let go
      for (const id of p.alive) if (p.hold[id] && !p.done.includes(id) && p.stage !== 'red') {   // whoever keeps running gets faster
        p.pos[id] = Math.min(100, p.pos[id] + dt * (4.2 + Math.min(3.6, (now - p.since[id]) / 1000 * 1.5)));
        if (p.pos[id] >= 100) { p.done.push(id); p.hold[id] = false; this.changed(); }
      }
      for (const b of this.partyBots(p)) if (!p.done.includes(b.id)) {
        if (p.stage === 'green') { p.botAt[b.id] ||= now + rnd(150, 900) * b.mind.tempo; if (!p.hold[b.id] && now >= p.botAt[b.id]) { p.hold[b.id] = true; p.since[b.id] = now; } }
        else if (p.stage === 'turn' && p.hold[b.id]) { const k = 'x' + b.id; p.botAt[k] ||= now + (Math.random() < 0.07 + 0.1 * b.mind.hasty ? rnd(1150, 1600) : rnd(300, 820)); if (now >= p.botAt[k]) p.hold[b.id] = false; }
      }
      if (p.stage === 'green' && now >= p.until) { p.stage = 'turn'; p.until = now + T.turn; this.changed(); }
      else if (p.stage === 'turn' && now >= p.until) { p.stage = 'red'; p.redAt = now; p.looked = false; p.until = now + rnd(1700, 3200); this.changed(); }
      else if (p.stage === 'red') {
        if (!p.looked && now >= p.redAt + T.kind) { p.looked = true; this.partyCatch(p, p.alive.filter(id => p.hold[id] && !p.done.includes(id))); }
        if (now >= p.until) { this.partyGreen(now); this.changed(); }
      }
      if (this.partyLightEnd(p, now)) return;
      this.onFx?.({ fx: 'run', pos: Object.fromEntries(Object.entries(p.pos).map(([k, v]) => [k, Math.round(v * 10) / 10])), hold: p.all.filter(id => p.hold[id]) });
    },

    // ----- the crocodile -----
    partyJaw(now) { const p = this.g.round.party, n = teethFor(p.alive.length); p.down = Array(n).fill(false); p.bad = Math.floor(Math.random() * n); p.stage = 'pick'; p.lastOut = []; p.jaw = (p.jaw || 0) + 1; p.tooth = null; this.partyTurn(now); },
    partyTurn(now) { const p = this.g.round.party, who = this.g.players.find(x => x.id === p.turn); p.stage = 'pick'; p.total = who && !who.bot && !who.connected ? T.away : this.hiloMs(T.pick); p.until = now + p.total; p.botAt = who?.bot ? { [who.id]: now + rnd(900, 2500) } : {}; },
    partyBite(id, tooth) {
      const p = this.g.round.party; if (p.turn !== id || p.stage !== 'pick') this.stop('It is not your turn.');
      const n = Number(tooth); if (!Number.isInteger(n) || n < 0 || n >= p.down.length || p.down[n]) this.stop('This tooth is already down.');
      p.down[n] = true; p.tooth = n; p.stage = 'press'; p.until = Date.now() + T.press; this.changed(); return { status: 'received' };
    },
    partyCroc(p, now) {
      const free = () => p.down.map((d, i) => (d ? -1 : i)).filter(i => i >= 0);
      if (p.stage === 'pick') {
        if (!p.alive.includes(p.turn)) { p.turn = p.alive[0]; this.partyTurn(now); return this.changed(); }
        if (now >= (p.botAt[p.turn] || p.until)) this.partyBite(p.turn, pick(free()));   // too slow: a tooth is chosen for you
        return;
      }
      if (now < p.until) return;
      const next = () => { const i = p.all.indexOf(p.turn); for (let k = 1; k <= p.all.length; k++) { const id = p.all[(i + k) % p.all.length]; if (p.alive.includes(id)) return id; } };
      if (p.stage === 'press') {
        if (p.tooth === p.bad) { const loser = p.turn; p.stage = 'snap'; p.until = now + T.snap; p.turn = next(); if (p.turn === loser) p.turn = p.all.find(id => p.alive.includes(id) && id !== loser); this.partyOut(p, [loser]); p.lastOut = [loser]; }
        else { p.turn = next(); this.partyTurn(now); }
        return this.changed();
      }
      if (p.alive.length < 2) return this.closeRound('', true);
      this.partyJaw(now); this.changed();
    },

    // ----- all three -----
    partyBots(p) { return this.g.players.filter(x => x.bot && p.alive.includes(x.id)).map(x => (this.mind(x), x)); },
    partyOut(p, ids) { if (ids.length) { p.outs.push(ids); p.alive = p.alive.filter(x => !ids.includes(x)); } },
    partyAnswer(id, a) {
      const g = this.g, r = g.round, p = r.party; this.player(id); if (g.phase !== 'playing') this.stop('No round is open.'); if (Date.now() < r.startAt) this.stop('Wait for the countdown.');
      if (p.mode !== 'phone') this.stop('Not now.');
      if (CAMP[p.game]) { if (!p.all.includes(id)) this.stop('You join in the next round.'); return CAMP[p.game].answer(this, p, id, a); }
      return p.game === 'chairs' ? this.partySit(id, a.seat) : p.game === 'light' ? this.partyHold(id, !!a.hold) : this.partyBite(id, a.tooth);
    },
    partyTick(now = Date.now()) {
      const r = this.g.round, p = r.party; if (now < r.startAt) return;
      const here = new Set(this.g.players.map(x => x.id)), n = p.alive.length; p.alive = p.alive.filter(id => here.has(id)); p.all = p.all.filter(id => here.has(id));
      if (n !== p.alive.length) { if (p.game === 'light') p.done = p.done.filter(id => here.has(id)); this.changed(); }
      if (CAMP[p.game]) { if (p.all.length < 1) return this.closeRound('', true); return CAMP[p.game].tick(this, p, now); }
      if (p.mode !== 'live' && p.game !== 'light' && p.alive.length < 2 && ['music', 'grab', 'pick'].includes(p.stage)) return this.closeRound('', true);
      if (p.game === 'chairs') this.partyChairs(p, now); else if (p.game === 'light') this.partyLight(p, now); else this.partyCroc(p, now);
    },
    // Best first; people in one group share the place.
    partyPlaces(p) {
      if (p.mode === 'live') return (p.order || []).map(id => [id]);
      if (p.game === 'light') { const far = ids => [...ids].sort((a, b) => p.pos[b] - p.pos[a]).reduce((o, id) => { const l = o[o.length - 1]; if (l && p.pos[l[0]] === p.pos[id]) l.push(id); else o.push([id]); return o; }, []); return [...p.done.map(id => [id]), ...far(p.alive.filter(id => !p.done.includes(id))), ...far(p.outs.flat())]; }
      return [...(p.alive.length ? [p.alive] : []), ...[...p.outs].reverse()];
    },
    scoreParty() {
      const g = this.g, r = g.round, p = r.party; if (r.partyScored) return; r.partyScored = true;
      if (CAMP[p.game]) {   // these bring points of their own, 0 to 100
        const L = CAMP[p.game].points(this, p).filter(x => g.players.some(q => q.id === x.id)).map(x => ({ ...x, points: Math.round(x.points * (r.mult || 1)) })), name = r.gameName || p.game;
        for (const x of L) { const rank = 1 + L.filter(y => y.points > x.points).length, a = { id: this.newId(), playerId: x.id, text: x.text, optionIndex: null, submittedAt: Date.now(), elapsedMs: 0, status: 'scored', method: 'party', matched: '', note: '', points: x.points, rank, ledgerId: null }; r.answers.push(a); if (x.points) a.ledgerId = this.addLedger({ playerId: x.id, points: x.points, kind: 'auto', reason: `${name}: ${x.text || x.points}`, answerId: a.id, roundNo: r.no }).id; }
        return;
      }
      const groups = this.partyPlaces(p).map(x => x.filter(id => g.players.some(q => q.id === id))).filter(x => x.length), vals = groups.flatMap((ids, k) => ids.map(id => ({ id, value: k }))), pts = placementPoints(vals, true);
      const what = { chairs: 'Musical chairs', light: 'Red light, green light', croc: 'Bad tooth' }[p.game];
      for (const { id } of vals) {
        const { rank, points } = pts.get(id), a = { id: this.newId(), playerId: id, text: p.game === 'light' ? (p.done.includes(id) ? '🏁' : Math.floor(p.pos[id]) + ' %' + (p.alive.includes(id) ? '' : ' ✗')) : '', optionIndex: null, submittedAt: Date.now(), elapsedMs: 0, status: 'scored', method: 'party', matched: '', note: '', points, rank, ledgerId: null, alive: rank === 1 };
        r.answers.push(a); a.ledgerId = this.addLedger({ playerId: id, points, kind: 'auto', reason: `${what}: place ${rank}`, answerId: a.id, roundNo: r.no }).id;
      }
    },
    partyView(r, role, me) {
      if (CAMP[r.party.game]) { const p = r.party, over = ['closed', 'revealed'].includes(this.g.phase) && !!r.partyScored; return { game: p.game, mode: p.mode, stage: p.stage, all: p.all, alive: p.alive, lastOut: [], ...(this.g.phase === 'ready' ? {} : CAMP[p.game].view(this, p, role, me, over)) }; }
      const p = r.party, tv = role !== 'player', v = { game: p.game, mode: p.mode, stage: p.stage, alive: p.alive, all: p.all, lastOut: p.lastOut || [], stop: p.stop, songs: role === 'host' ? this.chairSongs?.length || 0 : undefined, chairs: p.game === 'chairs' ? chairsFor(Math.max(2, p.alive.length || this.g.players.length)) : undefined };
      if (p.game === 'chairs') Object.assign(v, { from: p.from, song: tv && p.stage === 'music' ? p.song : undefined, seats: p.seats, until: p.stage === 'grab' ? p.until : undefined, early: me ? !!p.early?.[me] : undefined, earlyMs: T.early, total: this.hiloMs(T.grab) });
      if (p.game === 'light') Object.assign(v, { done: p.done, pos: tv || this.g.phase !== 'playing' ? p.pos : undefined, hold: tv ? p.all.filter(id => p.hold?.[id]) : undefined, stage: tv || ['over', ''].includes(p.stage) ? p.stage : 'run' });
      if (p.game === 'croc') Object.assign(v, { down: p.down, turn: p.turn, tooth: p.tooth, jaw: p.jaw, until: p.stage === 'pick' ? p.until : undefined, total: p.total, bad: p.stage === 'snap' ? p.bad : undefined });
      return v;
    }
  }
};
