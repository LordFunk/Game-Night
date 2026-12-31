// Awards and souvenir data for the closing ceremony, worked out from the finished rounds.
const { countsFor } = require('./scoring');
const round2 = x => Math.round(x * 100) / 100;
const SPEED = ['text', 'choice', 'reaction', 'order'];   // rounds with a right answer, where speed counts
const ok = a => a.status === 'correct' || (a.perfect === true && a.points > 0);
const live = r => (r.answers || []).filter(a => a.status !== 'voided');

// All finished, real rounds of this evening: [{no, kind, answers, ...}] oldest first.
function finishedRounds(g) {
  return g.rounds.filter(x => !x.practice).map(x => {
    const cur = g.round && g.round.no === x.no ? (['revealed', 'ended'].includes(g.phase) ? g.round : null) : x.snap;
    return cur && cur.answers ? { answer: cur.answer, no: x.no, gameKey: x.gameKey, kind: cur.kind, draw: cur.draw, prompt: cur.prompt, answers: live(cur) } : null;
  }).filter(Boolean);
}

// Right answers in a row, up to and including the latest finished round with a right answer. {playerId: n}
function streaks(g) {
  const out = {}; for (const p of g.players) out[p.id] = 0;
  for (const r of finishedRounds(g)) {
    if (!SPEED.includes(r.kind)) continue;
    const right = new Set(r.answers.filter(ok).map(a => a.playerId));
    for (const p of g.players) out[p.id] = right.has(p.id) ? out[p.id] + 1 : 0;
  }
  return out;
}

// Biggest climb: the place after the first half of the evening compared with the final place.
function comeback(g) {
  const counts = g.settings.teamsEnabled ? e => !e.placement : countsFor(g);
  const es = g.ledger.filter(e => e.playerId && counts(e)), steps = [...new Set(es.map(e => e.roundNo))].sort((a, b) => a - b);
  if (steps.length < 3 || g.players.length < 3) return null;
  const half = steps[Math.ceil(steps.length / 2) - 1];
  const ranks = max => { const s = {}; for (const p of g.players) s[p.id] = 0; for (const e of es) if (e.roundNo <= max && e.playerId in s) s[e.playerId] += e.points; return Object.fromEntries(g.players.map(p => [p.id, 1 + g.players.filter(q => round2(s[q.id]) > round2(s[p.id])).length])); };
  const a = ranks(half), b = ranks(Infinity), up = g.players.map(p => ({ id: p.id, v: a[p.id] - b[p.id], from: a[p.id], to: b[p.id] })).sort((x, y) => y.v - x.v);
  return up[0].v > 0 ? up : null;
}

function computeAwards(g, max = 6) {
  const rs = finishedRounds(g), P = {};
  for (const p of g.players) P[p.id] = { id: p.id, t: [], all: [], right: 0, wrong: 0, streak: 0, best: 0, quip: 0, art: 0, maj: 0, stop: [], off: 0, km: [], fool: 0 };
  for (const r of rs) {
    for (const a of r.answers) {
      const s = P[a.playerId]; if (!s) continue;
      if (SPEED.includes(r.kind)) { if (ok(a)) { s.right++; if (r.kind !== 'order') s.t.push(a.elapsedMs / 1000); } else if (r.kind !== 'order' || !a.points) s.wrong++; }
      if (['text', 'choice', 'majority', 'guess'].includes(r.kind)) s.all.push(a.elapsedMs / 1000);
      if (r.kind === 'quip') { if (r.draw) s.art += a.quipPoints || 0; else s.quip += a.quipPoints || 0; }
      if (r.kind === 'hilo') s.right += Number(a.text) || 0;
      if (r.kind === 'majority' && a.won) s.maj++;
      if (r.kind === 'stopclock' && Number.isFinite(a.diff)) s.stop.push(a.diff);
      if (r.kind === 'guess' && a.rank > 1) s.off++;
      if (r.kind === 'bluff') s.fool += a.fooled || 0;
      if (r.kind === 'pin' && Number.isFinite(a.km)) s.km.push(a.km);
    }
    if (SPEED.includes(r.kind)) { const right = new Set(r.answers.filter(ok).map(a => a.playerId)); for (const s of Object.values(P)) { s.streak = right.has(s.id) ? s.streak + 1 : 0; s.best = Math.max(s.best, s.streak); } }
  }
  const list = Object.values(P), avg = a => a.reduce((x, y) => x + y, 0) / a.length, out = [];
  // pick(key, value function or null, low = smallest wins, min = value needed)
  const pick = (key, f, { low = false, min = 0.0001, digits = 0 } = {}) => {
    const v = list.map(s => ({ id: s.id, v: f(s) })).filter(x => x.v !== null && Number.isFinite(x.v) && (low || x.v >= min)); if (!v.length) return;
    const best = low ? Math.min(...v.map(x => x.v)) : Math.max(...v.map(x => x.v)), win = v.filter(x => Math.abs(x.v - best) < 1e-6);
    if (win.length > 3 || (win.length === list.length && list.length > 1)) return;   // "everybody won" is not an award
    out.push({ key, ids: win.map(x => x.id), value: +best.toFixed(digits) });
  };
  const most = Math.max(0, ...list.map(s => s.t.length)), need = Math.max(1, Math.min(3, most)), mostAll = Math.max(0, ...list.map(s => s.all.length)), needAll = Math.max(2, Math.min(4, mostAll));
  pick('fastest', s => (s.t.length >= need ? avg(s.t) : null), { low: true, digits: 1 });
  pick('wrong', s => (s.wrong + s.off) - s.right * 1e-3 - (s.t.length ? avg(s.t) * 1e-5 : 0), { min: 1.5 });   // same number wrong: fewer right answers decides
  const cb = comeback(g); if (cb && cb[0].v > 1) { const w = cb.filter(x => x.v === cb[0].v); if (w.length <= 3) out.push({ key: 'comeback', ids: w.map(x => x.id), value: cb[0].v }); }
  const F = id => g.feats?.[id] || {}; pick('professor', s => F(s.id).prof || 0, { min: 1 }); pick('dominator', s => F(s.id).dom || 0, { min: 1 }); pick('breaker', s => F(s.id).broke || 0, { min: 1 }); pick('gambler', s => F(s.id).gamble || 0, { min: 1 });
  pick('streak', s => s.best, { min: 3 });
  pick('funny', s => round2(s.quip), { digits: 1 });
  pick('artist', s => round2(s.art), { digits: 1 });
  pick('clock', s => (s.stop.length ? avg(s.stop) : null), { low: true, digits: 2 });
  pick('liar', s => (s.fool > 1 ? s.fool : null), {});
  pick('map', s => (s.km.length > 1 ? avg(s.km) : null), { low: true });
  pick('brain', s => s.right, { min: 3 });
  pick('herd', s => s.maj, { min: 2 });
  pick('slow', s => (s.all.length >= needAll ? avg(s.all) : null), { min: 1, digits: 1 });
  // The answer of the night: a typed one that was wrong, with a few letters and not just "no idea"
  const no = /^(\?+|no idea|dont know|don't know|keine ahnung|weiß nicht|vet ej|vet inte|ingen aning|x+)$/i, tried = rs.filter(r => r.kind === 'text').flatMap(r => r.answers.filter(a => a.status === 'incorrect' && !g.players.find(p => p.id === a.playerId)?.bot && /\p{L}{3}/u.test(a.text || '') && String(a.text).length <= 40 && !no.test(String(a.text).trim())).map(a => ({ a, r })));
  if (tried.length) { const { a, r } = tried.sort((x, y) => String(y.a.text).length - String(x.a.text).length || x.r.no - y.r.no)[0]; out.splice(1, 0, { key: 'answer', ids: [a.playerId], value: '', show: { prompt: r.prompt, text: a.text } }); }
  const H = highlights(g); for (const a of out) { const q = a.key === 'funny' ? H.all.find(x => !x.draw && a.ids.includes(x.playerId)) : a.key === 'artist' ? H.all.find(x => x.draw && x.image && a.ids.includes(x.playerId)) : null; if (q) a.show = { prompt: q.prompt, text: q.draw ? q.title : q.text, imageId: q.draw ? q.id : undefined }; }   // the joke itself, the drawing itself
  // As many friends as possible win something: first awards for somebody who has none yet, then more, but nobody gets more than two.
  const n = {}, chosen = [], room = Math.min(max, Math.max(4, g.players.length)), take = a => { chosen.push(a); a.ids.forEach(id => { n[id] = (n[id] || 0) + 1; }); };
  const order = ['answer', 'funny', 'artist', 'liar', 'comeback', 'wrong', 'professor', 'dominator', 'breaker', 'gambler', 'fastest', 'streak', 'map', 'brain', 'herd', 'slow', 'clock'], by = [...out].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  for (const a of by) if (chosen.length < room && a.ids.some(id => !n[id]) && a.ids.every(id => (n[id] || 0) < 2)) take(a);
  for (const a of by) if (chosen.length < Math.min(room, 5) && !chosen.includes(a) && a.ids.every(id => (n[id] || 0) < 2)) take(a);
  const left = g.players.filter(p => !n[p.id]); if (chosen.length && left.length && left.length <= 3) take({ key: 'survivor', ids: left.map(p => p.id), value: '' });
  return chosen;
}

// Best drawings and funniest texts for the souvenir picture.
function highlights(g) {
  const quips = finishedRounds(g).filter(r => r.kind === 'quip').flatMap(r => r.answers.filter(a => a.quipPoints > 0 && a.rank === 1).map(a => ({ id: a.id, playerId: a.playerId, draw: !!r.draw, prompt: r.prompt, text: a.text, title: a.title, image: a.image, p: a.quipPoints }))).sort((a, b) => b.p - a.p);
  return { all: quips, drawings: quips.filter(q => q.draw && q.image).slice(0, 3), texts: quips.filter(q => !q.draw).slice(0, 2) };
}
module.exports = { finishedRounds, streaks, computeAwards, highlights };
