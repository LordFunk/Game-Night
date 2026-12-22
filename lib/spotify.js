'use strict';
// Spotify connection (Authorization Code + PKCE, no client secret). The Spotify app on the laptop does the playing; we only send "play this track from 0:30" / "pause".
// Needs the host's own free developer app (client id) and Spotify Premium. Everything here talks to Spotify through `this.fetch` so tests can mock it.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SCOPES = 'user-modify-playback-state user-read-playback-state playlist-read-private playlist-read-collaborative';
const API = 'https://api.spotify.com/v1', ACCOUNTS = 'https://accounts.spotify.com';
const b64u = b => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

class SpotifyError extends Error {}

class Spotify {
  constructor(dir, { fetchFn } = {}) {
    this.file = path.join(dir, 'spotify.json'); this.fetch = fetchFn || ((...a) => fetch(...a));
    try { this.s = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { this.s = {}; }
    this.pending = new Map();   // state -> { verifier, redirectUri }
    this.deviceName = '';
  }
  save() { try { fs.writeFileSync(this.file, JSON.stringify(this.s)); } catch { /* best effort */ } }
  status() { return { clientId: this.s.clientId || '', connected: !!this.s.refresh, device: this.deviceName || this.s.deviceName || '' }; }
  setClientId(id) { id = String(id || '').trim(); if (id && !/^[0-9a-f]{32}$/i.test(id)) throw new SpotifyError('A Spotify client id has 32 letters and digits — copy it from the developer dashboard.'); this.s.clientId = id; this.save(); }
  logout() { delete this.s.access; delete this.s.refresh; delete this.s.expires; this.save(); }
  authUrl(redirectUri) {
    if (!this.s.clientId) throw new SpotifyError('Enter your Spotify client id first.');
    const verifier = b64u(crypto.randomBytes(48)), state = b64u(crypto.randomBytes(12));
    this.pending.set(state, { verifier, redirectUri });
    const q = new URLSearchParams({ response_type: 'code', client_id: this.s.clientId, scope: SCOPES, redirect_uri: redirectUri, state, code_challenge_method: 'S256', code_challenge: b64u(crypto.createHash('sha256').update(verifier).digest()) });
    return `${ACCOUNTS}/authorize?${q}`;
  }
  async token(body) {
    let r; try { r = await this.fetch(`${ACCOUNTS}/api/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: this.s.clientId, ...body }).toString() }); }
    catch { throw new SpotifyError('Cannot reach Spotify — is the laptop online?'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new SpotifyError('Spotify refused the login: ' + (j.error_description || j.error || r.status)), { code: j.error });
    this.s.access = j.access_token; this.s.expires = Date.now() + (j.expires_in || 3600) * 1000 - 30000; if (j.refresh_token) this.s.refresh = j.refresh_token; this.save();
  }
  async finish(code, state) {
    const p = this.pending.get(state); if (!p) throw new SpotifyError('This login link has expired — press "Connect Spotify" again.');
    this.pending.delete(state);
    await this.token({ grant_type: 'authorization_code', code, redirect_uri: p.redirectUri, code_verifier: p.verifier });
  }
  async finishFromUrl(url) {
    let u; try { u = new URL(String(url).trim()); } catch { throw new SpotifyError('Paste the whole address from the browser bar.'); }
    if (u.searchParams.get('error')) throw new SpotifyError('Spotify: ' + u.searchParams.get('error'));
    const code = u.searchParams.get('code'), state = u.searchParams.get('state'); if (!code || !state) throw new SpotifyError('That address has no login code in it.');
    return this.finish(code, state);
  }
  async access() {
    if (!this.s.refresh) throw new SpotifyError('Spotify is not connected (Library → Spotify).');
    if (!this.s.access || Date.now() > (this.s.expires || 0)) {
      try { await this.token({ grant_type: 'refresh_token', refresh_token: this.s.refresh }); }
      catch (e) { if (e.code !== 'invalid_grant') throw e;   // no internet for a moment: keep the login and try again next time
        this.logout(); throw new SpotifyError('The Spotify login has expired — connect Spotify again (Library → Spotify).'); }
    }
    return this.s.access;
  }
  async api(method, p, body) {
    const r = await this.fetch(API + p, { method, headers: { authorization: 'Bearer ' + await this.access(), ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 204 || r.status === 202) return {};
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = j.error?.message || r.status;
      if (r.status === 403) throw new SpotifyError('Spotify says no (' + msg + '). Playing needs Spotify Premium on the connected account.');
      if (r.status === 404) throw new SpotifyError('Spotify cannot find a player (' + msg + '). Open the Spotify app on this laptop and start any song once.');
      throw new SpotifyError('Spotify error ' + r.status + ': ' + msg);
    }
    return j;
  }
  async devices() { return (await this.api('GET', '/me/player/devices')).devices || []; }
  // Pick the player: the one the host chose, else the active one, else a computer, else the first.
  async pickDevice() {
    const d = await this.devices(); if (!d.length) throw new SpotifyError('No Spotify player is open. Open the Spotify app on this laptop (and start any song once).');
    const dev = d.find(x => x.id === this.s.deviceId) || d.find(x => x.is_active) || d.find(x => /computer/i.test(x.type)) || d[0];
    this.deviceName = dev.name; this.s.deviceName = dev.name; return dev;
  }
  async play(uri, positionMs = 0) {
    const dev = await this.pickDevice();
    await this.api('PUT', '/me/player/play?device_id=' + encodeURIComponent(dev.id), { uris: [uri], position_ms: Math.max(0, Math.round(positionMs)) });
  }
  async resume() { const dev = await this.pickDevice(); await this.api('PUT', '/me/player/play?device_id=' + encodeURIComponent(dev.id), {}); }
  async pause() { try { await this.api('PUT', '/me/player/pause'); } catch (e) { if (!/player|Premium/.test(e.message)) throw e; } }
  // Engine -> Spotify. { cmd:'play', uri, positionMs, delayMs } | 'pause' | 'resume'
  async command(c) {
    if (c.cmd === 'play') { if (c.delayMs > 0) await new Promise(r => setTimeout(r, c.delayMs)); if (this.cancelled === c.seq) return; return this.play(c.uri, c.positionMs); }
    if (c.cmd === 'pause') { this.cancelled = c.seq; return this.pause(); }
    if (c.cmd === 'resume') return this.resume();
  }
  static playlistId(s) { const m = String(s || '').match(/playlist[/:]([A-Za-z0-9]{10,30})/) || String(s || '').trim().match(/^([A-Za-z0-9]{10,30})$/); return m ? m[1] : null; }
  async playlistTracks(input, max = 500) {
    const id = Spotify.playlistId(input); if (!id) throw new SpotifyError('Paste a Spotify playlist link (Share → Copy link to playlist).');
    const out = []; let url = `/playlists/${id}/items?limit=50&market=from_token`, first = true;
    while (url && out.length < max) {
      let j;
      try { j = await this.api('GET', url); } catch (e) { if (first && /404|not find/i.test(e.message) && !url.includes('/tracks')) { url = `/playlists/${id}/tracks?limit=50&market=from_token`; first = false; continue; } throw e; }
      first = false;
      for (const x of j.items || []) { const t = x.item || x.track; if (t && t.type !== 'episode' && t.uri && !t.is_local && t.name) out.push({ uri: t.uri, id: t.id || t.uri.split(':').pop(), title: t.name, artists: (t.artists || []).map(a => a.name), durationMs: t.duration_ms || 0 }); }
      url = j.next ? j.next.replace(API, '') : null;
    }
    return out.slice(0, max);
  }
}
module.exports = { Spotify, SpotifyError };
