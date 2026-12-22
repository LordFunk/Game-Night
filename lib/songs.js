// Works out the song title (a number belongs to the title in "7 Rings" and "99 Luftballons") (and artist) from an uploaded file name, e.g. "03 - Queen - Bohemian Rhapsody (Official Video).m4a".
function parseSong(fileName) {
  let n = String(fileName || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_]+/g, ' ');
  n = n.replace(/\s*[\(\[][^\)\]]*(official|video|audio|lyrics?|remaster|remastered|live|hd|hq|explicit|version|mix|radio edit|feat|ft\.)[^\)\]]*[\)\]]/gi, ' ');
  n = n.replace(/^\s*(?:track\s*\d{1,3}\s*[-.)]*|0\d{0,2}\s*[-.)]*|\d{1,3}(?:\s*[.)]|\s*-(?!\d)|(?=\s+\S.*\s[-–—]\s)))\s*/i, '').replace(/\s+/g, ' ').trim();
  const parts = n.split(/\s+[-–—]\s+/).map(x => x.trim()).filter(Boolean);
  let artist = '', title = n;
  if (parts.length >= 2) { artist = parts[0]; title = parts.slice(1).join(' - '); }
  title = title.replace(/^\s*\d{1,3}\s*(?:[.)]|-(?!\d))\s*/, '').trim() || n;
  const accepted = [...new Set([n, artist && `${artist} ${title}`, artist && `${title} ${artist}`].filter(x => x && x.toLowerCase() !== title.toLowerCase()))];
  return { title, artist, accepted };
}
module.exports = { parseSong };
