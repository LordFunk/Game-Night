// Scoring: fully configurable, evaluated on the server from the ORIGINAL submit time.
const DEFAULT_SCORING = {
  maxPoints: 100,     // points for an instant answer
  graceSec: 0,        // seconds before points start to drop
  intervalSec: 0.2,   // every N seconds ...
  deduction: 1,       // ... lose this many points
  minPoints: 10,      // floor for a correct answer
  timeLimitSec: 20,   // answers after this are rejected (0 = no limit)
  wrongPenalty: 0,    // points lost for a wrong answer
  falseStartPenalty: 0, // reaction rounds: points lost for pressing too early
  maxAttempts: 1      // 1 = wrong answer locks the player out of the round
};
const num = (v, d) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? d : Number(v));
const round2 = x => Math.round(x * 100) / 100;

function normalizeScoring(s = {}) {
  const c = { ...DEFAULT_SCORING };
  for (const k of Object.keys(DEFAULT_SCORING)) c[k] = num(s[k], DEFAULT_SCORING[k]);
  c.intervalSec = Math.max(0.05, c.intervalSec);
  c.graceSec = Math.max(0, c.graceSec);
  c.deduction = Math.max(0, c.deduction);
  c.timeLimitSec = Math.max(0, c.timeLimitSec);
  c.maxAttempts = Math.min(10, Math.max(1, Math.round(c.maxAttempts)));
  c.wrongPenalty = Math.max(0, c.wrongPenalty);
  c.falseStartPenalty = Math.max(0, c.falseStartPenalty);
  c.minPoints = Math.min(c.minPoints, c.maxPoints);
  return c;
}

function pointsFor(elapsedMs, cfg) {
  const c = normalizeScoring(cfg);
  const t = Math.max(0, elapsedMs / 1000 - c.graceSec);
  const steps = Math.floor(t / c.intervalSec + 1e-9);
  const p = Math.max(c.minPoints, c.maxPoints - steps * c.deduction); return c.maxPoints >= 50 ? Math.round(p) : round2(p);
}

// Human-readable table for the host UI: [{from, to, points}]
function scoreBands(cfg) {
  const c = normalizeScoring(cfg);
  const limit = c.timeLimitSec || 60;
  const bands = [], step = Math.max(1, Math.round(limit / 10 / c.intervalSec)); if (step > 1 && c.deduction) { const w = step * c.intervalSec, n = Math.ceil(limit / w - 1e-9); return Array.from({ length: n }, (_, i) => ({ from: i * w, to: Math.min(limit, (i + 1) * w), points: pointsFor(i * w * 1000 + 1, c) })); }
  let from = 0;
  for (let i = 0; i < 200 && from < limit; i++) {
    const to = i === 0 ? c.graceSec + c.intervalSec : from + c.intervalSec;
    const pts = pointsFor(from * 1000 + 1, c);
    const next = pointsFor(Math.min(limit, to) * 1000 + 1, c);
    const end = Math.min(limit, to);
    if (pts === c.minPoints && (next === pts)) { bands.push({ from, to: limit, points: pts }); break; }
    bands.push({ from, to: end, points: pts });
    from = to;
  }
  return bands;
}

// Placement points, times ten: winner gets 100 (or N times ten when more than 10 entries); last place always gets at least 1.
// 1-4 entries: 10 | 10,5 | 10,6,3 | 10,7,4,2. Up to 10 entries: steps of 2 at the top, then steps of 1 (10 entries: 10..1; 8: 10,8,6,5,4,3,2,1; 5: 10,8,6,4,2).
const placementTable = n => smallTable(n).map(x => x * 10);
function smallTable(n) {
  n = Math.max(0, Math.floor(n)); if (n === 0) return [];
  if (n >= 10) return Array.from({ length: n }, (_, i) => n - i);
  if (n <= 4) return [[10], [10, 5], [10, 6, 3], [10, 7, 4, 2]][n - 1];   // very few entries: bigger gaps so that winning really counts
  const twos = Math.min(n - 1, 10 - n), out = [10];
  for (let i = 1; i < n; i++) out.push(out[i - 1] - (i <= twos ? 2 : 1));
  return out;
}
// values: [{id, value}] -> Map id -> {rank, points}. Ties share the better place's points; the next entry skips places (1,1,1,4).
function placementPoints(values, lowerIsBetter = false) {
  const table = placementTable(values.length), out = new Map();
  for (const v of values) {
    const better = values.filter(o => (lowerIsBetter ? o.value < v.value : o.value > v.value)).length;
    out.set(v.id, { rank: better + 1, points: table[better] });
  }
  return out;
}

// Is it the place that counts in this game (played for real: darts, stopwatch …), or the points of its rounds?
const placeGame = (g, key) => g.settings.placementMode !== false || !!key && g.rounds.find(r => r.gameKey === key)?.kind === 'manual';
// Which lines of the point list count for the total
const countsFor = g => { const m = new Map(), by = k => { if (!m.has(k)) m.set(k, placeGame(g, k)); return m.get(k); }; return e => (!e.gameKey ? !e.placement : e.bonus || (by(e.gameKey) ? !!e.placement : !e.placement)); };

// Every game is worth about the same (some 900 points at best), however many rounds it has: with few rounds each of them counts several times.
const WORTH = 900, FACTORS = [0.5, 0.75, 1, 1.5, ...Array.from({ length: 17 }, (_, i) => i + 2)];
function factorFor(rounds, unit = 100) {
  const total = Math.max(1, rounds) * unit, ok = FACTORS.filter(f => f >= 1 || total > 1150); let best = 1;
  for (const f of ok) if (Math.abs(total * f - WORTH) <= Math.abs(total * best - WORTH)) best = f; return best;
}
const times = (s, m) => (m === 1 ? s : { ...s, maxPoints: round2(s.maxPoints * m), minPoints: round2(s.minPoints * m), deduction: round2(s.deduction * m * 1000) / 1000, wrongPenalty: round2(s.wrongPenalty * m), falseStartPenalty: round2(s.falseStartPenalty * m) });

module.exports = { factorFor, times, placeGame, countsFor, placementTable, placementPoints, DEFAULT_SCORING, normalizeScoring, pointsFor, scoreBands, round2 };
