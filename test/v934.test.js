// Song titles: spelling, years and brackets are forgiven, other songs are not.
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path');
const { validateSong } = require('../lib/songmatch'), { parseSong } = require('../lib/songs');
const { Store } = require('../lib/store'), { Engine } = require('../lib/engine'), { viewFor } = require('../lib/views');
const st = (typed, answer, o = {}) => validateSong(typed, { answer, ...o }).status;

test('songs: other spellings, years and brackets count as correct', () => {
  for (const [title, ...typed] of [
    ['Sk8er Boi', 'skater boy', 'Skater Boi', 'sk8r boi', 'skaterboy'], ['Nothing Compares 2 U', 'nothing compares to you'], ['Good 4 U', 'good for you'], ['We R Who We R', 'we are who we are'],
    ['December, 1963 (Oh, What a Night)', 'december', 'December 1963', 'december (oh what a night)'], ['Candle In The Wind 1997', 'candle in the wind'], ["Summer of '69", 'summer of 69', 'summer of'],
    ['Macarena (Bayside Boys Mix)', 'macarena'], ["(I Can't Get No) Satisfaction", 'satisfaction', 'i cant get no satisfaction'], ['Hello [Live', 'hello'], ['Yesterday - Remastered 2009', 'yesterday'], ['Another Brick in the Wall, Pt. 2', 'another brick in the wall'],
    ['9 To 5', 'nine to five'], ["Rock 'n' Roll All Nite", 'rock and roll all night'], ['...Baby One More Time', 'hit me baby one more time'], ['1999', '1999'], ['강남스타일 (Gangnam Style)', 'gangnam style']
  ]) for (const t of typed) assert.equal(st(t, title), 'correct', `${t} = ${title}`);
  for (const t of ['Avril Lavigne - skater boy', 'skater boy by avril lavigne']) assert.equal(st(t, 'Sk8er Boi', { artist: 'Avril Lavigne' }), 'correct', t);
});
test('songs: wrong titles stay wrong, unclear ones go to the host', () => {
  for (const [t, title] of [['1989', '1999'], ['complicated', 'Sk8er Boi'], ['avril lavigne', 'Sk8er Boi'], ['part 1', 'Love Machine (Part 1)'], ['...', 'Hello'], ['2003', 'Candle In The Wind 1997']]) assert.equal(st(t, title, { artist: 'Avril Lavigne' }), 'incorrect', t);
  assert.equal(st('pina colada song', 'Escape (The Pina Colada Song)'), 'review'); assert.equal(st('ride', 'Rise'), 'correct'); assert.equal(st('ride', 'Rise', { others: ['Ride'] }), 'incorrect');
  assert.equal(st('skater boy', 'Sk8er Boi', { strictness: 'strict' }), 'incorrect'); assert.equal(st('skater boy', 'Sk8er Boi', { strictness: 'manual' }), 'review'); assert.equal(st('december', 'December, 1963', { strictness: 'strict' }), 'correct');
});
test('songs: numbers that belong to the title stay in it', () => {
  for (const [f, t] of [['7 Rings.mp3', '7 Rings'], ['99 Luftballons.mp3', '99 Luftballons'], ['Logic - 1-800-273-8255.mp3', '1-800-273-8255'], ['01 Waterloo.mp3', 'Waterloo'], ['12. ABBA - Waterloo.mp3', 'Waterloo']]) assert.equal(parseSong(f).title, t);
});
test('songs: a real round gives points for "skater boy", in all three music quizzes', () => {
  const e = new Engine(new Store(fs.mkdtempSync(path.join(os.tmpdir(), 'gn-934-'))), () => {}), p = ['Anna', 'Bo'].map(name => e.join({ name }).playerId);
  e.lib.media.push({ id: 'm1', name: 'Avril Lavigne - Sk8er Boi.mp3', type: 'audio', url: '/x.mp3', durationSec: 200 }, { id: 'm2', name: 'The Four Seasons - December, 1963 (Oh, What a Night).mp3', type: 'audio', url: '/y.mp3', durationSec: 200 });
  e.makeSongQuestions({ mediaIds: ['m1'] }); e.makeSongQuestions({ mediaIds: ['m2'], game: 'reverse' }); e.addSpotifyTracks([{ id: 'abc', uri: 'spotify:track:abc', title: 'Good 4 U', artists: ['Olivia Rodrigo'], durationMs: 180000 }]);
  for (const [id, good, bad] of [['song-m1', 'avril lavigne skater boy', 'complicated'], ['rsong-m2', 'december', 'sherry'], ['sp-abc', 'good for you', 'drivers license']]) {
    e.loadItem(id); e.updateRound({ countdownSec: 0 }); e.startRound(); const r = e.g.round; assert.equal(r.song, true);
    assert.ok(!/Avril|Seasons|Olivia/.test(JSON.stringify([viewFor(e, 'player', { playerId: p[0] }, { displays: 0 }).round, viewFor(e, 'display', {}, { displays: 0 }).round])), 'the artist does not leak');
    e.submitAnswer(p[0], { text: good }); e.submitAnswer(p[1], { text: bad });
    assert.deepEqual(p.map(x => r.answers.filter(a => a.playerId === x).at(-1).status), ['correct', 'incorrect'], id); assert.ok(r.answers.find(a => a.playerId === p[0]).points > 0);
    if (e.g.phase === 'playing') e.closeRound(); e.revealRound();
  }
});
