// Five kinds of games. A game that is not in the list (one of your own) gets its own group at the end.
export const CATS = [
  ['trivia', '🧠', 'Trivia', ['gk', 'write', 'knew', 'countries', 'lying', 'intruder', 'first', 'timeline', 'hilo', 'anagram']],
  ['guess', '🔍', 'Guessing', ['blur', 'flash', 'sound', 'doodle', 'outline', 'map', 'emoji', 'music', 'reverse', 'spotify']],
  ['funny', '😂', 'Funny & creative', ['quip', 'cards', 'art', 'draw', 'memory', 'majority']],
  ['party', '⚡', 'Party games on the phone', ['chairs', 'light', 'croc', 'stop']],
  ['live', '🏃', 'Physical games', ['darts', 'relay', 'padel', 'cups', 'chop']]
];
export const byCategory = list => { const known = new Set(CATS.flatMap(c => c[3].map(x => 'game-' + x))); return [...CATS.map(([id, icon, name, ids]) => ({ id, icon, name, games: ids.map(x => list.find(g => g.id === 'game-' + x)).filter(Boolean) })), { id: 'own', icon: '🎲', name: 'Your own games', games: list.filter(g => !known.has(g.id)) }].filter(c => c.games.length); };
