// Builds what each kind of client is allowed to see. Secrets and hidden scores never leave this file.
const pubPlayer = (p, sc, showAll, me, host) => ({ raw: host ? sc.raw.players[p.id] : undefined, id: p.id, name: p.name, photo: p.photo, teamId: p.teamId, connected: p.connected, bot: !!p.bot, color: p.color, emoji: p.emoji || '', buzzer: p.buzzer, score: showAll || p.id === me ? sc.players[p.id] : undefined });
const pubTeam = (t, sc, showAll, myTeam, host) => ({ raw: host ? sc.raw.teams[t.id] : undefined, id: t.id, name: t.name, photo: t.photo, color: t.color, score: showAll || t.id === myTeam ? sc.teams[t.id] : undefined });

// a box with questions that are not played: newest first
const isSong = id => /^(r?song|sp)-/.test(id || '');   // a song from the folder or from Spotify
const box = (engine, m) => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).map(([id]) => { const i = engine.item(id); return { id, song: isSong(id), title: i?.title || id, category: i?.category || '', about: !i ? '' : isSong(id) ? i.explanation || i.answer || '' : [i.prompt, i.kind === 'choice' ? i.options?.[i.correctIndex] : i.kind === 'text' ? i.answer : ''].filter(Boolean).join(' → ').slice(0, 260) }; });
const { themeOf, LOOKS } = require('./themes');
const { streaks, highlights } = require('./awards'), { said } = require('./show');
const { countsForTable } = require('./engine');
// changes with the name or the password, so that the TV loads the new code (it says nothing about the password itself)
const wifiMark = w => require('crypto').createHash('sha256').update(WIFI_SALT + w.name + '\n' + w.pass).digest('hex').slice(0, 10), WIFI_SALT = require('crypto').randomBytes(16).toString('hex');
function clockFields(r) {
  return {
    id: r.id, no: r.no, kind: r.kind, startAt: r.startAt, pausedAt: r.pausedAt, pausedTotalMs: r.pausedTotalMs,
    zeroAt: r.kind === 'reaction' ? (r.signaled ? r.signalAt : null) : r.startAt, timeLimitSec: r.scoring.timeLimitSec,
    spotify: !!r.spotifyUri, flashSec: r.flashSec || 0, blurStepSec: r.blurStepSec || 0, mediaOffsetSec: r.mediaOffsetSec || 0, practice: !!r.practice, reverse: !!r.reverse, revealStyle: r.revealStyle || '', pointsCfg: { maxPoints: r.scoring.maxPoints, graceSec: r.scoring.graceSec, intervalSec: r.scoring.intervalSec, deduction: r.scoring.deduction, minPoints: r.scoring.minPoints }, draw: !!r.draw, drawRule: r.drawRule || '',
    read: r.read || undefined, hideAfterSec: r.hideAfterSec ?? 3, target: r.kind === 'stopclock' ? Number(r.answer) : undefined,
    scope: r.pin?.scope, cards: !!r.cards, gameName: r.gameName || ''
  };
}

// The question list is big (thousands of questions): the same copy is used again as long as nothing in it has changed.
function libraryView(engine, locked, make) {
  const items = engine.lib.items, c = engine._libView; let same = c && c.locked === locked && c.refs.length === items.length;
  if (same) for (let i = 0; i < items.length; i++) { const a = items[i]; if (c.refs[i] !== a || c.media[i] !== a.mediaId || c.title[i] !== a.title || c.prompt[i] !== a.prompt) { same = false; break; } }
  if (same) return { ...engine.lib, items: c.items };
  const v = make(); engine._libView = { locked, refs: [...items], media: items.map(i => i.mediaId), title: items.map(i => i.title), prompt: items.map(i => i.prompt), items: v.items }; return v;
}
function viewFor(engine, role, ctx, info) {
  const blindHost = engine.g.settings.hostBlind !== false || (role === 'host' && !!ctx.stage);   // the laptop shows the picture for everybody: no answers there
  const g = engine.g, sc = engine.scores(), now = Date.now();
  const me = role === 'player' ? g.players.find(p => p.id === ctx.playerId) : null;
  const img = a => (a.image && info?.drawUrls ? '/drawing/' + a.id : a.image);   // screens fetch drawings by address once instead of getting them again with every update
  const showAll = role === 'host' || !!g.settings.showTotals;
  const v = {
    practice: !!g.practice, displays: info.displays || 0, tvs: info.tvs || 0, serverNow: now, role, phase: g.phase, roundNo: g.roundNo, gameName: g.name, info,
    settings: { sfxVolume: g.settings.sfxVolume ?? 70, sfxMuted: !!g.settings.sfxMuted, buzzers: g.settings.buzzers !== false, reactions: g.settings.reactions !== false, gameMusic: g.settings.gameMusic !== false, adultCards: !!g.settings.adultCards, wifi: !g.settings.wifi ? null : role === 'host' ? g.settings.wifi : role === 'display' ? { name: g.settings.wifi.name, v: wifiMark(g.settings.wifi) } : undefined, hostBlind: blindHost, stage: role === 'host' ? !!ctx.stage : undefined, usuk: role === 'host' ? !!g.settings.usuk : undefined, welcomeOff: role === 'host' ? !!g.settings.welcomeOff : undefined, deQuestions: role === 'host' ? g.settings.deQuestions : undefined, theme: themeOf(g.settings), lang: g.settings.lang || 'en', timeMode: g.settings.timeMode || 'normal', narrator: g.settings.narrator === 'off' ? 'off' : 'on', readQuestions: g.settings.readQuestions !== false, journey: g.settings.journey !== false, lastPicks: g.settings.lastPicks !== false, guide: g.settings.guide !== false, looks: LOOKS, films: g.settings.films || 'all', showTotals: !!g.settings.showTotals, lobbyLocked: g.settings.lobbyLocked, teamsEnabled: g.settings.teamsEnabled, joinRequired: !!g.settings.joinCode, placementMode: g.settings.placementMode !== false, autoRevealSec: g.settings.autoRevealSec ?? 2, autoContinueSec: engine.autoSec(), changeGraceSec: g.settings.changeGraceSec ?? 1, teamScoring: g.settings.teamScoring === 'sum' ? 'sum' : 'avg', blockTeamVotes: !!g.settings.blockTeamVotes },
    players: g.players.map(p => { const v = pubPlayer(p, sc, showAll, null, role === 'host'); if (role === 'display' && g.things?.[p.id]?.length) v.things = g.things[p.id]; return v; }),
    teams: g.teams.map(t => pubTeam(t, sc, showAll, null, role === 'host')),
    round: null, final: null, finale: engine.finaleView(role, ctx.playerId), test: !!g.test, tvTable: !!g.tvTable, allTime: role === 'host' || (role === 'display' && g.tvTable) ? engine.allTime() : undefined, saveProblem: role === 'host' ? !!engine.store.problem : undefined, tiebreak: g.tiebreak || null,
    gameResult: g.lastSettle && (role === 'host' || g.lastSettle.shown) ? g.lastSettle : null,
    canBack: role === 'host' ? engine.canGoBack() : undefined,
    badBox: role === 'host' ? box(engine, engine.lib.flagged) : undefined, usukBox: role === 'host' ? box(engine, engine.lib.usuk) : undefined
  };
  if (g.evening) {
    const ev = g.evening, cur = ev.queue[ev.gi];
    const txt = q => { const pl = engine.lib.playlists.find(p => p.id === q.playlistId); return pl ? engine.plText(pl) : q; };   // a game on trial has no list, its texts stand in the queue
    v.evening = { gi: ev.gi, ii: ev.ii, done: ev.done, total: ev.queue.length, games: ev.queue.map(q => { const T = txt(q); return { id: q.playlistId, key: q.key, name: T.name, icon: q.icon, rounds: q.itemIds.length, rules: T.rules, own: engine.ownRules(engine.lib.playlists.find(p => p.id === q.playlistId)) }; }),
      current: cur ? { id: cur.playlistId, hostNote: role === 'host' ? (txt(cur).hostNote || '').replace('{rounds}', String(cur.itemIds.length)) : undefined, name: txt(cur).name, icon: cur.icon, rules: engine.paceText(txt(cur).rules, engine.pace(cur)), own: engine.ownRules(engine.lib.playlists.find(p => p.id === cur.playlistId)), pace: engine.pace(cur), rounds: cur.itemIds.length, spare: role === 'host' && !ev.done && engine.item(cur.itemIds[0])?.kind !== 'manual' ? engine.spareItems(cur).length : undefined, roundIndex: Math.max(0, ev.ii + 1), film: engine.filmOn(cur), short: txt(cur).rules, mult: cur.mult || 1, worth: Math.round((cur.mult || 1) * (cur.unit || 100) * cur.itemIds.length), ride: (g.reins?.list || []).filter(x => x.key === cur.key).map(x => ({ id: x.id, to: x.to }))[0], canTest: role === 'host' && (g.phase === 'intro' || !!g.practice) ? !!engine.testItem() : undefined } : null };
  }
  const sh = g.phase === 'intro' && g.evening?.show, lang = g.settings.lang || 'en';
  if (sh) {
    const ev = g.evening, name = k => { const q = ev.queue.find(x => x.key === k), pl = q && engine.lib.playlists.find(p => p.id === q.playlistId); return q ? { key: k, id: q.playlistId, icon: q.icon, name: pl ? engine.plText(pl).name : q.name, rounds: q.itemIds.length } : null; };
    v.show = { stage: sh.stage, at: sh.at, until: sh.until, walk: sh.walk.map(w => ({ id: w.id, from: w.from ?? w.pos, pos: w.pos, rank: w.rank, score: w.score, gain: w.gain, pull: w.pull, up: w.up || 0, old: w.old || 0 })), first: !!sh.first, done: sh.done, end: !!sh.end, camps: ev.queue.length, icons: ev.queue.slice(0, sh.done).map(q => q.icon), enter: sh.enter, each: sh.each, who: sh.who, trail: sh.trail, picker: sh.picker, reins: sh.reins && { id: sh.reins.id, to: sh.reins.to, can: sh.reins.can || [] }, ride: sh.ride, gifts: sh.gifts?.length ? sh.gifts : undefined, choose: !!sh.choose, next: name(ev.queue[ev.gi]?.key), lines: sh.lines.map(l => said(l, lang)) };
  }
  const sk = engine.skipKey(); if (sk) v.skip = { n: g.skip?.key === sk ? g.skip.ids.length : 0, need: engine.skipNeed(), mine: !!me && g.skip?.key === sk && g.skip.ids.includes(me.id) };
  if (me) v.me = { id: me.id, name: me.name, photo: me.photo, teamId: me.teamId, gamble: engine.gambleState(me.id) || undefined };

  // end-of-game podium, revealed one place at a time by the host
  if (g.phase === 'ended') {
    const fin = !!g.finale?.done, more = engine.duelPending(), byTeam = g.settings.teamsEnabled && g.teams.length > 0, rows = engine.finalRows(), n = rows.length;
    const ranks = engine.podiumRanks(), k = ranks.length, total = engine.finalSteps(), st = g.finalReveal, full = st > k;   // ranks: the places shown one by one (shared places together)
    const wait = n > 1 && st === k && now < (g.finalWinnerAt || 0);   // drumroll before the winner
    const aw = g.awards || [], as = g.awardStep || 0, inAwards = as < aw.length, shownRanks = ranks.slice(Math.max(0, k - st));
    const next = inAwards ? 'award' : more ? 'more' : st >= total ? '' : st === k - 1 ? 'winner' : st < k - 1 ? ({ 2: '2nd', 3: '3rd' })[ranks[k - st - 1]] + ' place' : 'table';
    v.final = { mode: byTeam ? 'team' : 'player', total, step: st, next, drumroll: wait, auto: !!g.autoReveal, finale: fin, crown: g.crown && st >= k && !wait && (!inAwards || (fin && as === 0)) ? { id: g.crown.id, name: g.crown.name, photo: g.crown.photo, emoji: g.crown.emoji, color: g.crown.color } : undefined, topTied: !fin && n > 1 && rows[0].score === rows[1].score,
      line: g.lastLine && !wait && (!inAwards || (fin && as === 0)) ? said(g.lastLine, lang) : undefined, awardsTotal: aw.length, awardStep: as, award: fin ? as > 0 && !full && !g.finalTable : undefined, awards: aw.slice(0, as).map(a => (a.show?.imageId ? { ...a, show: { ...a.show, image: img({ id: a.show.imageId, image: 1 }) } } : a)),
      revealed: role === 'host' ? rows : rows.filter(r => !(r.rank === 1 && wait) && (full || (r.rank <= 3 && shownRanks.includes(r.rank)))) };
    const games = engine.playedGames(), over = !inAwards && st >= total && !wait && !more;
    if (games.length > 1) { const res = engine.favResult(); v.final.fav = { games, mine: role === 'player' ? g.favs?.[ctx.playerId] : undefined, voted: Object.keys(g.favs || {}).length, result: role === 'host' || over ? res.filter(x => x.votes) : undefined }; }
    if (over) { v.final.table = engine.finalTable(); v.final.tableOn = !!g.finalTable;
      const h = highlights(g), nm = id => g.players.find(p => p.id === id)?.name || '';
      v.final.souvenir = { name: g.name, date: g.endedAt, rows, crown: g.crown?.name, awards: aw, drawings: h.drawings.map(d => ({ image: img(d), name: nm(d.playerId), prompt: d.prompt })), texts: h.texts.map(d => ({ text: d.text, name: nm(d.playerId), prompt: d.prompt })) };
    }
  }

  if (role === 'player' && engine.snowNow(now)) v.snow = true;   // the snowball fight (public/js/snow.js)

  const r = g.round;
  if (r && !['lobby', 'ended', 'intro', 'finale'].includes(g.phase)) {
    const started = g.phase !== 'ready';
    // Totals stay hidden until the host shows them; the points of the round that just ended are visible (inside a programme game only the game's placement points count, shown on its result card)
    const roundPts = true;
    const out = { ...clockFields(r), title: role === 'host' || g.phase === 'revealed' ? r.title : `Round ${r.no}`, kind: r.kind };
    if (started || role === 'host') {
      out.prompt = r.prompt; out.mediaUrl = r.mediaUrl; out.mediaType = r.mediaType; out.videoOnPhones = r.videoOnPhones; out.options = r.options; if (r.tints) out.tints = r.tints;
    }
    if (role === 'host' && r.flashSec > 0 && ['ready', 'playing', 'paused'].includes(g.phase)) { out.mediaUrl = null; out.title = `Round ${r.no}`; }   // 3-second quiz: the game master plays along and must not see the picture on the control screen
    // 3-second quiz: the server itself withholds the question until the picture is gone (the screens must not be able to show it early)
    const flashOn = r.flashSec > 0 && ['ready', 'playing', 'paused'].includes(g.phase) && (g.phase === 'ready' || !r.startAt || engine.elapsedMs(r, now) < r.flashSec * 1000 + 150);
    if (flashOn && g.phase !== 'ready') { out.options = []; out.tints = undefined; out.prompt = undefined; out.title = `Round ${r.no}`; }
    if (flashOn && g.phase === 'ready' && role === 'host') { out.options = []; out.tints = undefined; out.prompt = undefined; out.title = `Round ${r.no}`; }
    if (['playing', 'paused'].includes(g.phase) && engine.hearing(r, now)) { out.hearing = true; out.prompt = undefined; out.title = `Round ${r.no}`; }   // first you hear the question, then you see it
    const blind = role === 'host' && blindHost && !r.practice && !['manual', 'party'].includes(r.kind) && ['ready', 'playing', 'paused', 'closed'].includes(g.phase);
    if (role === 'player' && r.kind === 'bluff') out.mediaUrl = null;   // the painting is only on the TV
    if ((role !== 'host' || blind) && g.phase === 'ready') { out.prompt = undefined; out.mediaUrl = null; out.options = []; out.tints = undefined; }
    if (r.letters && started) {   // Guess the country: only the letters that are already on the screen leave the server
      const L = r.letters, open = new Set(L.order.slice(0, L.n)); out.outlineSec = L.base;
      if (L.n > 0 && g.phase !== 'revealed') out.letters = [...r.answer].map((ch, i) => (open.has(i) || (r.gameId === 'game-anagram' && i === 0) || !/\p{L}/u.test(ch) ? ch : '')).map(ch => ch || '_');
    }
    if (r.hilo && started) {   // Higher or lower: the second number stays secret until the answer is shown
      const h = r.hilo, open = h.stage === 'show' || ['closed', 'revealed'].includes(g.phase), item = (x, v) => x && ({ cc: x.cc, e: x.e, name: x.name, v: v ? x.v : undefined });
      out.hilo = { icon: h.icon, q: h.q, note: h.note, u: h.u, d: h.d, y: h.y, i: h.i, n: h.items.length - 1, stage: h.stage, until: h.until, total: h.total, open, a: item(h.items[h.i], true), b: item(h.items[h.i + 1], open), alive: h.alive, wrong: open ? h.wrong || [] : undefined, right: h.right, picks: open ? h.picks[h.i] : undefined, mine: role === 'player' ? h.picks[h.i]?.[ctx.playerId] : undefined, last: open && !!h.last };
    }
    if (r.party) out.party = engine.partyView(r, role, role === 'player' ? ctx.playerId : null);
    out.answeredIds = r.party ? [] : r.hilo ? Object.keys(r.hilo.picks[r.hilo.i] || {}) : [...new Set(r.answers.filter(a => a.status !== 'voided' && !r.editing?.[a.playerId]).map(a => a.playerId))];   // whoever is rewriting an answer is still thinking
    if (r.kind === 'quip' && r.quip && ['closed', 'revealed'].includes(g.phase)) {
      const q = r.quip, byId = Object.fromEntries(r.answers.map(a => [a.id, a]));
      const mineIds = role === 'player' ? engine.votingBlocked(r, ctx.playerId) : new Set();
      const visible = q.stage === 'show' ? q.order.slice(0, q.shown) : q.order;
      out.quip = { stage: q.stage, shown: q.shown, total: q.order.length, votedIds: Object.keys(q.votes), order: role === 'host' ? q.order : undefined,
        items: visible.map(id => ({ id, text: byId[id]?.text, title: byId[id]?.title, image: byId[id] && img(byId[id]), own: mineIds.has(id), twice: q.same?.[id] ? true : undefined })),
        need: role === 'player' ? engine.votesNeeded(r, q.order.length - mineIds.size) : undefined, myVote: role === 'player' ? (q.votes[ctx.playerId] || null) : undefined };
    }
    if (r.bluff && ['closed', 'revealed'].includes(g.phase)) {
      const b = r.bluff, open = g.phase === 'revealed', mv = role === 'player' ? b.votes[ctx.playerId] : undefined;
      out.bluff = { at: b.at, votedIds: Object.keys(b.votes), myVote: mv, opts: b.opts.map(o => ({ id: o.id, text: o.text, own: role === 'player' ? o.by.includes(ctx.playerId) : undefined, ...(open ? { by: o.by, truth: !!o.truth, votes: Object.keys(b.votes).filter(p => b.votes[p] === o.id) } : {}) })) };
    }
    if (role === 'player') {
      const mine = r.answers.filter(a => a.playerId === ctx.playerId && a.status !== 'voided');
      const done = mine.some(a => ['correct', 'review', 'falsestart', 'guess', 'scored', 'vote', 'listed', 'ordered', 'pinned', 'bluff'].includes(a.status));
      const revealed = g.phase === 'revealed';
      out.myAnswers = mine.map(a => ({ id: a.id, text: (a.order || a.pin) && !revealed ? '' : a.text, order: a.order, pin: a.pin, card: a.card, optionIndex: a.optionIndex, items: revealed ? a.items?.map(i => ({ text: i.text, status: i.status })) : undefined, ...(revealed ? { status: a.status, points: roundPts ? a.points : undefined } : { status: a.status === 'falsestart' ? 'falsestart' : 'received' }) }));
      out.canAnswer = ['playing', 'paused'].includes(g.phase) && ((['text', 'choice', 'majority', 'guess', 'list', 'quip', 'order', 'pin', 'bluff'].includes(r.kind)) || (!done && mine.length < r.scoring.maxAttempts));
      if (engine.once(r)) { out.once = true; out.canAnswer = out.canAnswer && !mine.length; }
      out.locked = !out.canAnswer && g.phase === 'playing';
      const d = r.drafts?.[ctx.playerId]; if (d) out.draft = { text: d.text, items: d.items, order: d.order, pin: d.lat !== undefined ? { lat: d.lat, lon: d.lon } : undefined };
    }
    if (g.phase === 'revealed' && r.kind === 'manual' && roundPts) out.awards = engine.awardsFor(r.no);
    { const q = g.evening?.queue[g.evening.gi]; out.nasty = !!q && q.playlistId === 'game-gk' && q.key === r.gameKey && g.evening.ii + 1 === q.itemIds.length && q.itemIds.length > 2 && engine.item(r.itemId)?.level === 3; }
    out.gameId = r.gameKey ? r.gameKey.replace(/^g\d+:/, '') : (engine.lib.playlists.find(p => p.itemIds.includes(r.itemId))?.id || '');
    if (g.phase === 'revealed') {
      out.revealedAt = r.revealedAt || 0; if (r.react) out.react = said(r.react, g.settings.lang || 'en'); out.streaks = r.practice ? {} : streaks(g);
      out.answer = r.answer; out.correctIndex = r.kind === 'choice' ? r.correctIndex : undefined; out.explanation = r.explanation;
      if (r.icon) out.icon = r.icon;
      if (r.pin) out.pin = r.pin;
      if (r.kind === 'order') { out.order = r.order; out.years = r.years; }
      if (r.kind === 'majority') out.votes = r.votes || r.options.map(() => 0);
      if (r.kind === 'list') out.answerList = (r.answerList || []).filter(e => !e.extra).map(e => e.main);
      out.results = r.answers.filter(a => a.status !== 'voided').map(a => ({ playerId: a.playerId, text: a.text, title: a.title, image: img(a), status: a.status, elapsedMs: a.elapsedMs, diff: a.diff, rank: a.rank, won: a.won, order: a.order, pin: a.pin, km: a.km, alive: a.alive, found: a.found, fooled: a.fooled, perfect: a.perfect, hit: a.hit, optionIndex: a.optionIndex,
        items: a.items?.map(i => ({ text: i.text, k: i.k, status: i.status })), votes: a.votes, fast: (a.status === 'correct' && a.fast) || undefined, extra: roundPts ? a.extra : undefined, points: roundPts ? a.points : undefined }));
    }
    if (role === 'host') {
      Object.assign(out, { bad: !!engine.lib.flagged?.[String(r.itemId || '').replace(/^w:/, '')], song: isSong(r.itemId), hasVoice: !!engine.recording?.(r.prompt), answer: r.answer, accepted: r.accepted, correctIndex: r.correctIndex, scoring: r.scoring, presetName: r.presetName, strictness: r.strictness, country: r.country,
        readAloud: r.readAloud || '', lower: !!r.lower, timed: !!r.timed, draw: !!r.draw, drawRule: r.drawRule || '', inGame: !!r.gameKey, firstWins: r.firstWins, held: !!r.held, alone: g.phase === 'closed' && !!(r.quip || r.bluff) && !r.held && engine.autoSec() > 0, autoClose: r.autoClose, countdownSec: r.countdownSec, note: r.note, explanation: r.explanation, signaled: r.signaled, answers: r.answers.map(a => (a.image ? { ...a, image: img(a) } : a)) });
      if (blind) { out.title = `Round ${r.no}`; out.answer = ''; out.accepted = []; out.correctIndex = undefined; out.explanation = ''; out.answers = r.answers.map(a => ({ id: a.id, playerId: a.playerId, status: 'hidden', points: 0, elapsedMs: a.elapsedMs, hidden: true })); }
    }
    v.round = out;
  }

  if (role === 'host') {
    const reversed = new Set(g.ledger.filter(e => e.reverses).map(e => e.reverses));
    v.ledger = g.ledger.map(e => ({ ...e, reversed: reversed.has(e.id) }));
    const hideNo = blindHost && g.round && !g.round.practice && g.round.kind !== 'manual' && ['ready', 'playing', 'paused', 'closed'].includes(g.phase) ? g.round.no : null;
    v.rounds = g.rounds.map(({ snap, ...x }) => (x.no === hideNo ? { ...x, title: `Round ${x.no}`, answer: '', itemId: '' } : x));
    v.reviewRounds = g.rounds.filter(x => x.kind !== 'manual' && x.no !== hideNo).map(x => { const q = (g.round && g.round.no === x.no) ? g.round : x.snap; if (!q || !q.answers) return null;
      return { no: x.no, title: x.title, game: x.game, kind: x.kind, prompt: q.prompt, answer: q.answer ?? (q.options && q.correctIndex != null ? q.options[q.correctIndex] : ''), max: q.scoring?.maxPoints,
        answerList: q.kind === 'list' ? (q.answerList || []).filter(e => !e.extra).map(e => e.main || e) : undefined,
        answers: q.answers.filter(a => a.status !== 'voided').map(a => ({ id: a.id, playerId: a.playerId, text: a.text, status: a.status, points: a.points || 0, items: a.items ? a.items.map(i => ({ text: i.text, status: i.status })) : undefined, elapsedMs: a.elapsedMs, matched: a.matched, note: a.note, hostPoints: a.hostPoints })) }; }).filter(Boolean).reverse(); v.playlist = g.playlist; v.finalReveal = g.finalReveal; v.joinCode = g.settings.joinCode;
    v.libraryLocked = engine.blindLocked(blindHost);
    v.library = libraryView(engine, v.libraryLocked, () => (v.libraryLocked ? { ...engine.lib, items: engine.lib.items.map((i, n) => ({ id: i.id, kind: i.kind, title: `${i.category || 'Question'} #${n + 1}`, category: i.category || '', tags: [], mediaId: i.mediaId, presetId: i.presetId, needsMedia: i.needsMedia, langs: i.langs, locked: true })) } : { ...engine.lib, items: engine.lib.items.map(i => { if (!i.variants) return i; const { variants, ...x } = i; return x; }) }));
    v.history = engine.store.state.history.map(h => ({ counts: countsForTable(h), done: h.done !== false, games: [...new Map(h.rounds.filter(r => r.gameKey).map(r => [r.gameKey, r.game || 'Game']))].map(([key, name]) => ({ key, name, rounds: h.rounds.filter(r => r.gameKey === key).length })), id: h.id, name: h.name, startedAt: h.startedAt, endedAt: h.endedAt, rounds: h.rounds.length, players: h.players, teams: h.teams, ledgerCount: h.ledger.length }));
    v.backups = engine.store.backupCount();
    v.autoContinueAt = r && g.phase === 'revealed' && r.autoContinueAt && engine.pendingReviewCount(r) === 0 ? r.autoContinueAt : null;
    v.closeCall = g.closeCall || null;
    v.pendingReviews = r ? r.answers.filter(a => a.status === 'review').length + r.answers.filter(a => a.items).reduce((n, a) => n + a.items.filter(i => i.status === 'review').length, 0) : 0;
    v.tied = g.phase === 'ended' ? engine.tiedTop().map(t => t.name) : [];
    v.quickTest = !!engine.lib.quickBackup;
    v.musicError = g.musicError || ''; v.spotifySongs = (() => { const p = engine.lib.playlists.find(x => x.id === 'game-spotify'); return p ? engine.availableIds(p).length : 0; })();
    const hearts = engine.hearts(); v.gameOrder = engine.gameOrder();
    v.programme = engine.lib.playlists.map(p => ({ id: p.id, hearts: hearts[p.id] || 0, live: p.itemIds.length > 0 && p.itemIds.every(id => engine.item(id)?.kind === 'manual'), name: engine.plText(p).name, rules: engine.plText(p).rules, own: engine.ownRules(p), icon: p.icon, enabled: p.enabled !== false, rounds: engine.availableIds(p).length, played: engine.playedCount(p), total: p.itemIds.length, roundsToPlay: p.roundsToPlay || 0, missingMedia: p.itemIds.filter(id => { const it = engine.item(id); return it?.needsMedia && !it.mediaId; }).length }));
    if (engine.lang === 'de') v.deCounts = engine.deCounts();
    v.placementTable = require('./scoring').placementTable(engine.gameEntities().list.length);
    v.placementWho = engine.gameEntities().byTeam ? 'teams' : 'players';
  }
  return v;
}
module.exports = { viewFor };
