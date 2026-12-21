// Scoring: fully configurable, evaluated on the server from the ORIGINAL submit time.
const DEFAULT_SCORING = {
  maxPoints: 10,      // points for an instant answer
  graceSec: 0,        // seconds before points start to drop
  intervalSec: 2,     // every N seconds ...
  deduction: 1,       // ... lose this many points
  minPoints: 0,       // floor for a correct answer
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
  return round2(Math.max(c.minPoints, c.maxPoints - steps * c.deduction));
}

// Human-readable table for the host UI: [{from, to, points}]
function scoreBands(cfg) {
  const c = normalizeScoring(cfg);
  const limit = c.timeLimitSec || 60;
  const bands = [];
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

// Placement points per game. Winner gets 10 (or N when more than 10 entries); last place always gets at least 1.
// 1-4 entries: 10 | 10,5 | 10,6,3 | 10,7,4,2. Up to 10 entries: steps of 2 at the top, then steps of 1 (10 entries: 10..1; 8: 10,8,6,5,4,3,2,1; 5: 10,8,6,4,2).
function placementTable(n) {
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

module.exports = { placementTable, placementPoints, DEFAULT_SCORING, normalizeScoring, pointsFor, scoreBands, round2 };
