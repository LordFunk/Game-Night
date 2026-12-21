// Open Trivia DB (https://opentdb.com, CC BY-SA 4.0) — free multiple-choice questions, downloaded on demand.
const dec = s => { try { return decodeURIComponent(s); } catch { return String(s); } };
function parseOpenTdb(json) {
  if (!json || json.response_code !== 0 || !Array.isArray(json.results)) return [];
  return json.results.map(r => ({ question: dec(r.question), correct: dec(r.correct_answer), wrong: (r.incorrect_answers || []).map(dec), category: dec(r.category || ''), difficulty: r.difficulty || '' }))
    .filter(q => q.question && q.correct && q.wrong.length >= 1);
}
async function fetchOpenTdb({ amount = 20, category, difficulty } = {}) {
  const u = new URL('https://opentdb.com/api.php');
  u.searchParams.set('amount', String(Math.min(50, Math.max(1, Number(amount) || 20)))); u.searchParams.set('type', 'multiple'); u.searchParams.set('encode', 'url3986');
  if (category) u.searchParams.set('category', String(Number(category))); if (['easy', 'medium', 'hard'].includes(difficulty)) u.searchParams.set('difficulty', difficulty);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
  try { const r = await fetch(u, { signal: ctl.signal }); return parseOpenTdb(await r.json()); }
  catch { throw new Error('Could not reach Open Trivia DB — is the laptop online?'); }
  finally { clearTimeout(t); }
}
// Up to 500 questions: Open Trivia DB gives 50 per request and allows one request per 5 seconds, so big downloads take about a minute.
async function fetchMany({ amount = 20, category, difficulty } = {}, { fetchOne = fetchOpenTdb, wait = ms => new Promise(r => setTimeout(r, ms)), gapMs = 5200 } = {}) {
  const want = Math.min(500, Math.max(1, Number(amount) || 20)), seen = new Set(), out = []; let calls = 0, empty = 0;
  while (out.length < want && calls < 16 && empty < 2) {
    if (calls++) await wait(gapMs);
    let got = []; try { got = await fetchOne({ amount: Math.min(50, want - out.length + 5), category, difficulty }); } catch (e) { if (!out.length) throw e; break; }
    let fresh = 0; for (const q of got) if (out.length < want && !seen.has(q.question)) { seen.add(q.question); out.push(q); fresh++; }
    empty = fresh === 0 ? empty + 1 : 0; if (want <= 50) break;
  }
  return out;
}
module.exports = { parseOpenTdb, fetchOpenTdb, fetchMany };
