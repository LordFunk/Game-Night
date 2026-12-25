// Test players that play like real people. Everybody has an own character (how much they know, how fast they are, what they are good at, how carefully they type).
// Questions have a difficulty that is the same for all of them, so easy ones are known by nearly everybody and hard ones by few, and those who are wrong fall for the same tempting answer.
// As soon as the last real player has answered, everybody else is done within 3 seconds.
const fs = require('fs'), path = require('path');
const { draw } = require('./draw'), geo = require('../geo'), { nameOf } = require('../countries');
const L3 = ['en', 'de', 'sv'], rows = f => fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').filter(Boolean).map(l => l.split('|'));
const byId = f => { const o = {}; for (const [id, ...t] of rows(f)) (o[id] ||= []).push(t); return o; };
const QUIP = byId('quip.txt'), CARDS = byId('cards.txt'), BANK = byId('bank.txt'), TITLES = byId('titles.txt');
const FAME = new Map(require('../country-quiz.json').map(([, cc], i, a) => [cc, i / a.length]));
let MAP = null; const map = () => (MAP ||= require('../../public/map.json'));

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random()), about = (m, s = 0.4) => m * Math.exp(s * clamp(gauss(), -2, 2));
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const weighted = (list, w) => { const ws = list.map(w), sum = ws.reduce((a, b) => a + b, 0); let x = Math.random() * sum; for (let i = 0; i < list.length; i++) if ((x -= ws[i]) <= 0) return list[i]; return list[list.length - 1]; };
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const NAMES = ['Ada', 'Bruno', 'Clara', 'Dino', 'Elsa', 'Felix', 'Greta', 'Hugo', 'Ines', 'Jonas', 'Klara', 'Leo', 'Maja', 'Nils', 'Olivia', 'Paul', 'Rosa', 'Sven', 'Tilda', 'Uwe', 'Vera', 'Wilma', 'Yannick', 'Zoe'];
const FACES = ['🦊', '🐼', '🐸', '🐙', '🦄', '🐷', '🐔', '🦖', '🦈', '🐝', '🐵', '🦉', '👻', '👽', '💀', '🤡', '😎', '🥳', '🤠', '🧙', '🦸', '🧟', '🍕', '🍌', '🥑', '🌶️', '🍺', '🚀', '⚡'];
const DUNNO = { en: ['no idea', '?', '??', 'dunno', 'idk', 'pass'], de: ['keine Ahnung', '?', '??', 'kA', 'weiß nicht', 'puh'], sv: ['ingen aning', '?', '??', 'vet ej', 'vet inte', 'pass'] };
// how hard a game is on the whole (0 = everybody knows it, 1 = nobody)
const HARD = { 'Who is lying': 0.55, 'Word intruder': 0.32, 'What came first': 0.48, 'Picture quiz': 0.4, 'Guess the sound': 0.3, 'Guess the doodle': 0.22, 'Emoji movies': 0.5, 'Buchstabensalat': 0.4 };
const THEMES = [['devil', /devil|witch|demon|skelet|death|dead|ghost|hag|judgment|underworld|crypt|conjur|dracul|burial|fool who|knight,/i], ['war', /battle|soldier|troop|crusader|defense|cavalry|slay|samson|judith|joan|sabine|bandit|patrol|guardroom|head of/i], ['animal', /cat\b|dog|donkey|pig|elephant|tiger|horse|goat|geese|goose|monkey|frog|owl|rabbit|panther|fish|carp|eel|bird|cow|calves|raccoon|peacock|duck|lion|wolf|magpie|bull|ram\b|antelope|serpent|animals/i], ['sea', /sea|storm|ship|boat|gondola|whal|island|moon|wave|pool|cruise|volga|harbor|cave|rock|bridge|mineshaft|sunshine|sun\b|pasture|waterspout|city/i],
  ['party', /drink|party|merry|banquet|feast|gluttons|wedding|festival|dance|dancing|ball\b|masked|cockaigne|inn\b|meal|tea\b|spaghetti|smokers|household|midnight/i], ['music', /music|concert|card|chess|billiard|organ|lute|song|circus|comedian|player|rope/i], ['love', /love|kiss|proposal|infidelity|temptation|stolen|reply|beauty|declaration/i], ['child', /child|boy|girl|nursery|newborn|bubbles|family|school/i],
  ['work', /barber|dentist|doctor|market|kitchen|cooking|ironing|washer|peel|baker|maker|sawyer|studio|collector|printer|peddler|weighing|auction|teeth|nails|beggar|peasant|olives|operation|critic|fair\b/i], ['myth', /oedipus|orion|medea|midas|aeneas|virgil|paris|solomon|moses|salome|esther|cleopatra|pygmalion|athena|echo|bacchus|adam|cain|joseph|harmonia|allegor|eros|tobit|king|sultan|dream/i], ['woman', /woman|women|lady|ladies|maid|miss|nun|majas|mirror|gossip|antoinette|sleep|tears|sulking/i], ['man', /./]];

// What kind of answer fits: P a name, L a place, S something you say, A something you do, N a thing
const jokeKind = (en, card) => /["“]____/.test(en) ? (/book|film|tattoo|TV|theme park|ride|working title/i.test(en) ? 'P' : 'S') : /\b(bad|terrible|worst|rejected|weird|new) (name|title|motto|theme)|\bname (for|of|is)|nickname|title (for|of)|job title|IKEA product name|my new band/i.test(en) ? 'P'
  : /\bplace\b|^where\b/i.test(en) ? 'L' : /slogan|motto|\bsay\b|\bhear|shout|\bsaid|\btell\b|\bthinking\b|worst answer|best answer|opening line|advice|excuse|pick-up|whisper|\byell|scream|sentence|message|written|\bwrote|write|\bmumble|\bconfess|review|headline|horror story|warning label|sign in front|talk about|would post|\bask\b|complain|what .* means|house rules|\brule\b|\blaw\b|tip for/i.test(en) ? 'S'
  : /\bdo(es|ing)?\b.*\b(do|does|doing)\b|\bdo (at|when|with|in|after|to|for|during|all|on|as)\b|\bdoes (at|when|on|in|for)\b|\bdoing\b|happen|hobby|sport|idea|superpower|foreplay|signature move|get up to|villain|activity|bucket list|plan for|first thing I do|Olympic|ruin a|used? for|creative use|useless thing to do/i.test(en) ? 'A' : 'N';

module.exports = {
  jokeKind: (en, card) => (/mother-in-law walked in/i.test(en) ? 'A' : /family recipe|in my drink|birthday present|come with a warning|to the orgy|sauna club: no|smart speaker/i.test(en) ? 'N' : jokeKind(en, card)),
  // ----- who they are -----
  addBots(count = 4) {
    const g = this.g; if (g.settings.lobbyLocked) this.stop('Unlock the lobby first.');
    for (let i = 0; i < Math.min(12, Math.max(1, count)); i++) { const name = this.botName(); if (!name) break; g.players.push({ id: this.newId(), secret: this.newId() + this.newId(), name, photo: null, teamId: null, joinedAt: Date.now(), connected: true, bot: true, ...this.freshLook(), emoji: this.botFace() }); this.mind(g.players[g.players.length - 1]); }
    this.changed();
  },
  botName() { const used = new Set(this.g.players.map(p => p.name.toLowerCase())); return pick(NAMES.filter(n => !used.has(n.toLowerCase()))); },
  botFace() { const used = new Set(this.g.players.map(p => p.emoji)); return Math.random() < 0.2 ? '' : pick(FACES.filter(f => !used.has(f))) || ''; },
  removeBots() { const g = this.g; g.players = g.players.filter(p => !p.bot); if (g.test && !g.evening && ['lobby', 'ready', 'closed', 'revealed'].includes(g.phase)) { this.wipeTest(); g.phase = 'lobby'; } this.changed(); },
  mind(p) {
    if (p.mind) return p.mind; const used = this.g.players.filter(x => x.mind).map(x => x.mind.skill), gap = v => Math.min(1, ...used.map(u => Math.abs(u - v)));   // a mixed group: not everybody equally clever
    const skill = Array.from({ length: 5 }, () => rnd(0.36, 0.8)).sort((a, b) => gap(b) - gap(a))[0];
    return (p.mind = { skill, tempo: about(1, 0.22), lower: Math.random() < 0.45, sloppy: Math.random() < 0.4 ? rnd(0.1, 0.3) : 0.04, hasty: rnd(0.1, 0.6), chatty: Math.random() < 0.35 ? rnd(0.4, 0.75) : rnd(0.05, 0.3), clock: gauss() * 0.05, seed: Math.random() });
  },

  // ----- when they answer -----
  clearBots() { (this.botJobs || []).forEach(j => clearTimeout(j.t)); this.botJobs = []; clearInterval(this.botLoop); this.botRush = 0; },
  // extra = something a real person would leave out when the others are waiting (a change of mind, one more guess)
  botJob(ms, run, extra = false) {
    const job = { extra, at: Date.now() + ms, run: () => { if (job.done) return; if (this.g.phase === 'paused') { job.t = setTimeout(job.run, 1200); return; } job.done = true; clearTimeout(job.t); try { run(); } catch { /* the round is over */ } } };
    if (this.botRush) { if (extra) return; job.at = Math.min(job.at, Date.now() + rnd(100, Math.max(150, this.botRush - Date.now()))); }
    job.t = setTimeout(job.run, Math.max(0, job.at - Date.now())); (this.botJobs ||= []).push(job);
  },
  // Who has to answer before the test players hurry up. null = no real player is there at all: then they take their time.
  humansDone() {
    const g = this.g, r = g.round, hs = g.players.filter(p => !p.bot && (p.connected || r.answers.some(a => a.playerId === p.id))); if (!hs.length) return null;
    if (g.phase === 'closed') return hs.every(p => (r.bluff ? p.id in r.bluff.votes : r.quip ? p.id in r.quip.votes : true));
    if (r.hilo) return hs.every(p => !r.hilo.alive.includes(p.id) || p.id in r.hilo.picks[r.hilo.i]);
    return hs.every(p => this.playerDone(p));
  },
  hurryBots() {
    const r = this.g.round; if (this.botRush || !r || ['reaction', 'stopclock', 'hilo', 'party'].includes(r.kind) || !this.humansDone()) return;
    const now = Date.now(), from = Math.max(0, (r.startAt || 0) + (r.flashSec || 0) * 1000 + 300 - now); this.botRush = now + from + 2700;
    const open = (this.botJobs || []).filter(j => !j.done); for (const j of open) if (j.extra) { j.done = true; clearTimeout(j.t); }
    const rest = open.filter(j => !j.extra).sort((a, b) => a.at - b.at), times = rest.map(() => rnd(250, 2600)).sort((a, b) => a - b);   // the order they would have had anyway
    rest.forEach((j, i) => { j.at = Math.min(j.at, now + from + times[i]); clearTimeout(j.t); j.t = setTimeout(j.run, Math.max(0, j.at - now)); });
  },
  scheduleBots() {
    const g = this.g, r = g.round; this.clearBots(); const bots = g.players.filter(p => p.bot); if (r.kind === 'manual' || !bots.length) return;
    if (r.kind === 'hilo') return this.botsHilo(bots);
    const it = this.item(r.itemId) || {}, q = { r, it, id: r.itemId || r.prompt, lim: (r.scoring.timeLimitSec || 0), start: Math.max(0, r.startAt - Date.now()), taken: new Set() };
    for (const p of bots) this.botPlan(p, this.mind(p), q);
    this.hurryBots();
  },
  // sec = seconds after the start of the round; what() is asked at that moment
  botSay(q, p, sec, what, extra) {
    if (q.lim) sec = Math.min(sec, q.lim * rnd(0.86, 0.96)); if (this.humansDone() === null) sec = Math.min(sec, rnd(14, 24));
    this.botJob(q.start + Math.max(sec, (q.r.flashSec || 0) + 0.5) * 1000, () => { if (this.g.round === q.r && this.g.phase === 'playing') { const a = what(); if (a) this.submitAnswer(p.id, a); } }, extra);
  },

  // ----- what they know -----
  difficulty(q) {
    const { it, r } = q; if (it.level) return [0.2, 0.2, 0.47, 0.74][it.level] + (hash(q.id + 'd') - 0.5) * 0.24;
    let d = HARD[it.category] ?? 0.45; if (/^an-/.test(q.id)) d = 0.2 + 0.05 * String(r.answer).length; if (r.kind === 'choice' && r.options.length === 2) d = 0.42;
    return clamp(d + (hash(q.id + 'd') - 0.5) * 0.5, 0.05, 0.95);
  },
  knows(m, q, d) { const good = (hash(m.seed + (q.it.tags?.[0] || '') + q.it.category) - 0.5) * 1.8; return Math.random() < 1 / (1 + Math.exp(-((m.skill - d) * 6.5 + good + 0.1))); },   // everybody has strong and weak subjects
  botPlan(p, m, q) {
    const { r, it } = q, d = this.difficulty(q), say = (sec, what, extra) => this.botSay(q, p, sec, what, extra), T = q.lim || 40, tempo = m.tempo * (Math.random() < 0.06 ? rnd(1.8, 2.6) : 1);   // sometimes somebody is not looking
    const read = 0.6 + String(r.prompt || '').length / 30, type = s => 0.7 + String(s).length / 4.2;
    if (r.kind === 'reaction') { const early = Math.random() < 0.05; return this.botJob(early ? Math.max(300, r.signalAt - Date.now() - rnd(150, 1200)) : r.signalAt - Date.now() + about(300, 0.2) * m.tempo + (Math.random() < 0.08 ? rnd(300, 900) : 60), () => { if (this.g.round === r) this.submitAnswer(p.id, {}); }); }
    if (r.kind === 'stopclock') { const s = Number(r.answer) || 10, off = gauss() * (0.15 + 0.045 * s) * (1.4 - m.skill) + m.clock * s; return this.botJob(q.start + Math.max(0.8, s + off) * 1000, () => { if (this.g.round === r) this.submitAnswer(p.id, {}); }); }
    if (r.kind === 'choice') {
      const know = this.knows(m, q, d), right = r.correctIndex, tempting = i => (i === right ? 0.7 : 0.25 + 2.2 * hash(q.id + '#' + i) ** 2), guess = not => weighted(r.options.map((_, i) => i).filter(i => i !== not), tempting), first = know ? right : guess();
      const see = it.doodle ? T * clamp(0.1 + d * 0.5 + rnd(-0.05, 0.12), 0.06, 0.8) : r.blurStepSec || r.revealStyle ? T * clamp(0.2 + d * 0.6 + rnd(-0.1, 0.1), 0.1, 0.85) : it.sound ? about(2.4) : read + r.options.join('').length / 38;
      const sec = (r.flashSec || 0) + (r.flashSec ? 0.6 : 0) + see * (know ? 1 : 1.25) * tempo + about(know ? 1 + d * 2 : 3.2, 0.5) * tempo;
      say(sec, () => ({ optionIndex: first }));
      if (!know && Math.random() < 0.14) say(sec + rnd(1.5, 4), () => ({ optionIndex: guess(first) }), true);   // changes their mind
      return;
    }
    if (r.letters) return this.botCountry(p, m, q, say, tempo);
    if (r.kind === 'text') {
      const know = this.knows(m, q, d), see = r.blurStepSec || r.revealStyle ? T * clamp(0.2 + d * 0.6, 0.1, 0.85) : r.mediaType === 'audio' || r.spotifyUri ? 2.5 + about(4, 0.6) : read, idea = know ? null : this.botWrongText(q);
      const sec = know ? see * tempo + about(1.5 + d * 9, 0.55) * tempo + type(r.answer) * tempo : idea ? see * tempo + about(7 + d * 9, 0.4) * tempo + type(idea) : Math.max(8, T * rnd(0.6, 0.92));   // who has no idea thinks for a long time
      return say(sec, () => ({ text: know ? this.botTypes(m, r.answer, 'correct') : idea && Math.random() < 0.9 ? this.botTypes(m, idea, 'incorrect') : pick(DUNNO[this.lang] || DUNNO.en) }));
    }
    if (r.kind === 'guess') return say(read * tempo + about(5, 0.5) * tempo, () => ({ text: String(this.botNumber(m, q)) }));
    if (r.kind === 'majority') return say(read * tempo + r.options.join('').length / 40 + about(2.2, 0.5) * tempo, () => ({ optionIndex: weighted(r.options.map((_, i) => i), i => ((0.5 + 1.6 * hash(q.id + '#' + i)) / (i + 1) ** 0.4) ** 1.6) }));
    if (r.kind === 'order') return say((4 + r.options.join(' ').length / 26 + about(9, 0.4)) * tempo, () => ({ order: this.botOrder(m, r) }));
    if (r.kind === 'pin') return say(read * tempo + (3.5 + about(5.5, 0.45)) * tempo, () => this.botPin(m, q));
    if (r.kind === 'list') return this.botList(p, m, q, say, tempo);
    if (r.kind === 'bluff') return say((9 + about(11, 0.45)) * tempo, () => ({ text: this.botTitle(q) }));
    if (r.kind === 'quip' && r.draw) return say(T * rnd(0.35, 0.8), () => ({ image: draw(it.prompt || r.prompt, r.drawRule, m) }));
    if (r.kind === 'quip') return say((read + 7 + about(11, 0.5)) * tempo, () => ({ text: this.botJoke(m, q) }));
  },

  // ----- text: small letters, slips of the finger, and wrong answers that make sense -----
  botTypes(m, text, want) {
    const slip = t => { const k = [...t], i = Math.floor(rnd(1, k.length - 2)); if (Math.random() < 0.5) [k[i], k[i + 1]] = [k[i + 1], k[i]]; else k.splice(i, 1); return k.join(''); };
    const short = text.split(/: | [–-] /)[0]; const good = t => { try { return this.judgeText(t, this.g.round).status === want; } catch { return false; } }; if (short !== text && short.length > 2 && good(short)) text = short;   // nobody types the second half of a film title
    const tries = [text]; if (m.lower) tries.unshift(text.toLowerCase()); if (text.length > 5 && Math.random() < m.sloppy) tries.unshift(slip(tries[0]));
    return tries.find(good) || text;   // never an answer that the host would have to decide about
  },
  botWrongText(q) {
    if (/^an-/.test(q.id)) return Math.random() < 0.35 ? this.scrambled(q.r.answer) : null; if (Math.random() < 0.3) return null;
    const pool = this.lib.items.filter(i => i.kind === 'text' && i.category === q.it.category && i.id !== q.it.id && !i.langs?.length === !q.it.langs?.length).slice(0, 400); if (pool.length < 5) return null;
    const sign = t => new Set((String(t).match(/\p{Extended_Pictographic}/gu) || [])), mine = sign(q.it.prompt), like = i => { let n = 0; if (mine.size) for (const x of sign(i.prompt)) if (mine.has(x)) n++; return n; };   // the film that looks most like it
    const near = pool.map(i => [hash(q.id + i.id) * 0.9 - like(i), i]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(x => x[1]);
    for (const i of mix(near)) { const t = this.localize(i).answer; try { if (t && this.judgeText(t, q.r).status === 'incorrect') return t; } catch { /* next */ } } return null;
  },
  scrambled(w) { const k = [...String(w).toLowerCase()], i = Math.floor(rnd(1, k.length - 2)), t = k.splice(i, 2); k.splice(Math.floor(rnd(1, k.length)), 0, ...t.reverse()); const s = k.join(''); try { return this.judgeText(s, this.g.round).status === 'incorrect' ? s : null; } catch { return null; } },
  // Guess the country: some know it by the outline, some need the neighbours, some the letters; and some blurt out a neighbour first
  botCountry(p, m, q, say, tempo) {
    const { r, it } = q, B = r.letters.base, fame = FAME.get(it.id?.slice(3)) ?? 0.6, d = 0.22 + fame * 0.75 + (hash(q.id + 'd') - 0.5) * 0.2, n = r.letters.order.length, type = r.answer.length / 4.5;
    let step = this.knows(m, q, d + 0.12) ? 1 : this.knows(m, q, d - 0.18) ? 2 : 3, at = step === 1 ? 1 + about(3.5, 0.5) * tempo + type : step === 2 ? B * rnd(0.4, 0.95) + type : B + r.letters.step * clamp((0.25 + 0.5 * d - 0.25 * m.skill + rnd(-0.1, 0.2)) * n, 1, Math.max(1, n - 1)) + rnd(0.5, 1.5);
    if (at > q.lim - 1) at = q.lim - rnd(0.6, 1.2); const wrong = () => { const t = this.botNeighbour(q); return t ? { text: this.botTypes(m, t, 'incorrect') } : null; };
    if (step > 1 && Math.random() < m.hasty + 0.15) say(rnd(4, Math.max(5, at - 3)), wrong, true); if (step > 2 && Math.random() < m.hasty) say(rnd(B * 0.6, Math.max(B * 0.7, at - 2)), wrong, true);
    const job = () => {
      if (this.botRush && step > 1 && Math.random() > (step === 2 ? 0.45 : 0.15)) { this.botJob(30, () => { (r.gaveUp ||= {})[p.id] = 1; if (this.g.round === r && this.g.phase === 'playing' && this.everyoneDone()) this.closeRound('Everyone answered', true); else this.changed(); }); return wrong() || { text: pick(DUNNO[this.lang] || DUNNO.en) }; }   // the others are waiting: last guess
      return { text: this.botTypes(m, r.answer, 'correct') };
    };
    const keep = q.lim; q = { ...q, lim: 0 }; this.botJob(q.start + Math.min(at, keep - 0.5) * 1000, () => { if (this.g.round === r && this.g.phase === 'playing') this.submitAnswer(p.id, job()); });
  },
  botNeighbour(q) {
    const M = map(), k = q.it.outline, near = (M.q[k]?.[2] || []).map(i => M.c[i][0]), all = near.length ? near : [...FAME.keys()].map(cc => [hash(q.id + cc), cc]).sort((a, b) => a[0] - b[0]).slice(0, 6).map(x => x[1]);
    const known = all.filter(cc => FAME.has(cc) && cc !== q.it.id.slice(3)); if (!known.length) return null; const cc = weighted(known, c => 1.2 - FAME.get(c)); try { return this.localize(this.item('co-' + cc) || {}).answer || nameOf(cc, this.lang); } catch { return null; }
  },

  // ----- numbers, order, map, lists -----
  botNumber(m, q) {
    const v = Number(String(q.r.answer).replace(',', '.')) || 0, blur = 1.45 - m.skill, year = Number.isInteger(v) && v > 1000 && v < 2100 && /year|when|jahr|wann|år|när/i.test(q.r.prompt); if (year) return Math.round(v + (hash(q.id) - 0.5) * 20 + gauss() * 22 * blur);
    if (Math.random() < 0.1 * m.skill) return v; const x = v * Math.exp((hash(q.id) - 0.5) * 0.5 + gauss() * 0.42 * blur); if (!x) return Math.round(gauss() * 3);
    if (Number.isInteger(v) && Math.abs(v) < 20) return Math.max(0, Math.round(x)); const e = 10 ** (Math.floor(Math.log10(Math.abs(x))) - (Math.random() < 0.6 ? 1 : 0)), half = Math.random() < 0.3 ? 2 : 1; return +(Math.round(x / e * half) * e / half).toPrecision(4);   // people say round numbers
  },
  botOrder(m, r) { const now = new Date().getFullYear() + 4, feel = r.years.map(y => y + gauss() * (now - y) ** 0.8 * 0.36 * (1.5 - m.skill) * (Math.random() < 0.1 ? 3.5 : 1)); return r.options.map((_, i) => i).sort((a, b) => feel[a] - feel[b]); },
  botPin(m, q) {
    const { pin } = q.r, E = pin.scope === 'E', d = E ? 0.36 : 0.44, u = hash(q.id + 'd') - 0.5, sure = this.knows(m, q, d + u * 0.6), some = sure || this.knows(m, q, d - 0.25 + u * 0.6); let at = pin, km = about(sure ? (E ? 85 : 240) : E ? 300 : 850, 0.75);
    if (!some) {   // mixes it up with another place in the wider area
      const all = this.lib.items.filter(i => i.kind === 'pin' && i.id !== q.it.id && (i.scope === 'E') === E).map(i => { const [lat, lon] = String(i.answer).split(',').map(Number); return { lat, lon, far: geo.km(pin, { lat, lon }) }; }).filter(x => x.far > (E ? 250 : 900) && x.far < (E ? 1800 : 7500)); if (all.length) at = weighted(all, x => 1 / x.far); km = about(E ? 60 : 200, 0.6);
    }
    const w = Math.random() * 6.283, lat = clamp(at.lat + km / 111 * Math.sin(w), E ? 35 : -55, E ? 71 : 78); return { lat, lon: at.lon + km / (111 * Math.max(0.3, Math.cos(at.lat / 57.3))) * Math.cos(w) };
  },
  botList(p, m, q, say, tempo) {
    const { r } = q, cc = this.ccByName(), all = (r.answerList || []).map(e => { const c = cc.get(e.main.toLowerCase()), pop = c ? FAME.get(c) ?? 0.8 : 0.15 + 0.6 * hash(q.id + e.main); return { t: e.main, c, pop, turn: pop * 0.6 + rnd(0, 0.5) }; }).sort((a, b) => a.turn - b.turn);
    const mine = all.filter(x => Math.random() < 1 / (1 + Math.exp(-((m.skill - x.pop) * 5 + 0.7)))), items = (mine.length ? mine : all.slice(0, 1)).map(x => x.t), ok = t => { try { return this.checkList([t], r)[0]?.status; } catch { return ''; } };
    if (Math.random() < 0.45 && all.length) {   // one that does not belong there
      const c = all.find(x => x.c)?.c, M = map(), k = c ? M.c.findIndex(x => x[0] === c) : -1, n = k >= 0 ? (M.q[k]?.[2] || []).map(i => M.c[i][0]).filter(x => FAME.has(x)) : []; const w = n.length ? nameOf(pick(n), this.lang) : null; if (w && ok(w) === 'incorrect') items.splice(Math.floor(rnd(1, items.length + 1)), 0, w);
    }
    let sum = 2.5; const steps = items.map(t => (sum += (1 + t.length / 5) * tempo + (Math.random() < 0.25 ? rnd(1.5, 5) : 0.4))), end = sum + rnd(2, 6);   // writes one after the other
    say(end, () => { const el = (Date.now() - r.startAt - (r.pausedTotalMs || 0)) / 1000, n = Math.max(1, steps.filter(s => s < el).length); return { items: items.slice(0, n).map(t => { const s = m.lower ? t.toLowerCase() : t; return ok(s) === ok(t) ? s : t; }) }; });
  },
  ccByName() { const k = this.lang; if (this.ccNames?.k !== k) { this.ccNames = { k, m: new Map() }; for (const cc of FAME.keys()) for (const l of L3) this.ccNames.m.set(String(nameOf(cc, l)).toLowerCase(), cc); } return this.ccNames.m; },

  // ----- words -----
  fresh(list, q) { const used = (this.botUsed ||= new Set()), free = list.filter(x => !q.taken.has(x)), f = free.filter(x => !used.has(x[0])); const x = pick(f.length ? f : free.length ? free : list); q.taken.add(x); used.add(x[0]); if (used.size > 160) this.botUsed = new Set([...used].slice(80)); return x[Math.max(0, L3.indexOf(this.lang))]; },
  botJoke(m, q) {
    const { it, r } = q, en = String(it.prompt || r.prompt), own = (/^fb-/.test(q.id) ? CARDS : /^q-/.test(q.id) ? QUIP : {})[String(q.id).replace(/^\w+-/, '')] || [], left = own.filter(x => !q.taken.has(x)); if (left.length && Math.random() < 0.8) { const t = this.fresh(left, q); return m.lower && !this.cardMiddle(r) && Math.random() < 0.5 ? t.replace(/\.$/, '') : t; }
    const kind = this.jokeKind(en, r.cards);
    let t = this.fresh(BANK[kind], q); if (this.cardMiddle(r)) t = this.lang === 'de' ? t.replace(/^(Ein|Eine|Der|Die|Das|Mein|Meine|Zu|Drei|Im|In|Auf|Nichts|Allein|Fremde)\b/, x => x.toLowerCase()) : t.replace(/^(?!I\b|IKEA|Karen|Grandpa|Aunt|Morfar|Moster|Ryanair)\p{Lu}/u, x => x.toLowerCase());
    if (/["“„]____/.test(r.prompt)) t = t.replace(/^["„“]|["“”]$/g, '');
    return m.lower && !r.cards ? t[0].toLowerCase() + t.slice(1) : t;
  },
  cardMiddle(r) { return !!r.cards && /[\p{L},]\s+____/u.test(r.prompt); },
  botTitle(q) {
    const real = String(q.it.answer || ''), theme = THEMES.find(([, re]) => re.test(real))[0], left = TITLES[theme].filter(x => !q.taken.has(x)), pool = [...left, ...(left.length < 3 || Math.random() < 0.25 ? [...TITLES.man, ...TITLES.myth, ...TITLES.work].filter(x => !q.taken.has(x)) : [])];
    for (let i = 0; i < 6; i++) { const t = this.fresh(pool, q); if (!this.titleTooClose(t, q.r)) return t; } return this.fresh(TITLES.man, q);
  },

  // ----- voting -----
  botsVoteBluff() { const r = this.g.round, len = r.bluff.opts.map(o => o.text).join('').length / 45; for (const p of this.g.players.filter(x => x.bot)) { const m = this.mind(p); this.botJob((2.5 + len + about(3.5, 0.5)) * m.tempo * 1000, () => { if (this.g.round !== r || this.g.phase !== 'closed') return; const c = r.bluff.opts.filter(o => !o.by.includes(p.id)); this.bluffVote(p.id, { id: weighted(c, o => (o.truth ? 0.7 + m.skill : 0.35 + 1.3 * hash(r.id + o.id))).id }); }); } },
  scheduleBotVotes() {
    const r = this.g.round, taste = id => hash(r.id + id);
    for (const p of this.g.players.filter(x => x.bot)) { const m = this.mind(p); this.botJob((3 + r.quip.order.length * 1.1 + about(3, 0.5)) * m.tempo * 1000, () => { if (this.g.round !== r || r.quip?.stage !== 'vote') return; const own = this.votingBlocked(r, p.id), like = new Map(r.quip.order.map(id => [id, taste(id) + gauss() * 0.3])); this.quipVote(p.id, { picks: r.quip.order.filter(id => !own.has(id)).sort((a, b) => like.get(b) - like.get(a)).slice(0, r.cards ? 3 : undefined) }); }); }
  },
  // Higher or lower: numbers far apart are easy, close ones are a coin toss, and sometimes everybody is fooled by the size of a country
  botsHilo(bots) {
    const r = this.g.round, h = r.hilo; let q = -1, due = {};
    this.botLoop = setInterval(() => {
      const g = this.g, now = Date.now(); if (g.round !== r || !['playing', 'paused'].includes(g.phase)) return clearInterval(this.botLoop); if (g.phase !== 'playing' || h.stage !== 'ask' || now < r.startAt) return;
      if (q !== h.i) { q = h.i; due = {}; for (const p of bots) due[p.id] = now + about(h.i ? 2.6 : 5.2, 0.4) * this.mind(p).tempo * 1000; }
      const rush = this.humansDone(); if (rush && !due.rush) { due.rush = 1; for (const p of bots) due[p.id] = Math.min(due[p.id], now + rnd(200, 2300)); }
      for (const p of bots) {
        if (!h.alive.includes(p.id) || p.id in h.picks[h.i] || !(now >= due[p.id] || (h.until && now > h.until - 700))) continue;
        const a = h.items[h.i].v, b = h.items[h.i + 1].v, m = this.mind(p), far = a > 0 && b > 0 ? Math.abs(Math.log(b / a)) : 1, fooled = hash(r.itemId + a + b) < 0.12 ? 0.3 : 0, up = b > a;
        try { this.hiloPick(p.id, Math.random() < 0.5 + 0.43 * (1 - Math.exp(-far * 1.5 * (0.4 + m.skill))) - fooled ? up : !up); } catch { /* out */ }
      }
    }, 150);
  },

  // ----- after the round: emojis on the TV; at the end they vote for the best game -----
  botsReact() {
    const g = this.g, r = g.round; if (!r || r.practice) return; const pts = {}; for (const a of r.answers) if (a.status !== 'voided') pts[a.playerId] = (pts[a.playerId] || 0) + (a.points || 0); const top = Math.max(0, ...Object.values(pts));
    for (const p of g.players.filter(x => x.bot)) if (Math.random() < this.mind(p).chatty) {
      const mine = pts[p.id] || 0, e = ['quip', 'bluff'].includes(r.kind) ? ['😂', '😂', '😂', '💩', '👏', '❤️'] : mine && mine === top ? ['🎉', '🔥', '😂', '👏'] : mine ? ['👏', '😂', '🤔', '🔥'] : ['😱', '🤔', '💩', '😂'];
      const go = () => { try { if (this.g.round === r && this.g.players.includes(p)) { const x = this.react(p.id, { e: pick(e) }); if (x) this.onFx?.({ fx: 'react', ...x }); } } catch { /* not now */ } }, at = this.showMs(r) * 0.8 + rnd(500, 5000); setTimeout(go, at).unref?.(); if (Math.random() < 0.3) setTimeout(go, at + rnd(400, 1500)).unref?.();
    }
  },
  botsVoteGame() { for (const p of this.g.players.filter(x => x.bot)) setTimeout(() => { try { const list = this.playedGames(); if (this.g.phase === 'ended' && this.g.players.includes(p) && list.length) this.voteGame(p.id, { key: weighted(list, x => 0.3 + hash(this.g.id + x.key) + hash(p.id + x.key)).key }); } catch { /* new game */ } }, rnd(6000, 25000)).unref?.(); }
};
