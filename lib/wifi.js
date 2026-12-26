'use strict';
// The text inside a Wi-Fi QR code, as phone cameras read it. \\ ; , : and " get a backslash in front.
const esc = x => String(x).replace(/([\\;,:"])/g, '\\$1');
const wifiText = w => `WIFI:T:${w.pass ? 'WPA' : 'nopass'};S:${esc(w.name)};${w.pass ? `P:${esc(w.pass)};` : ''};`;
module.exports = { wifiText };
