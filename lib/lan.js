// Which address do the phones have to open? Real Wi-Fi / cable adapters win over VPNs and virtual machines, which phones cannot reach.
const VIRTUAL = /vmware|virtualbox|vbox|hyper-v|vethernet|wsl|docker|vpn|wireguard|nordlynx|tailscale|zerotier|hamachi|openvpn|proton|mullvad|bluetooth|^(br-|veth|virbr|utun|tun|tap|wg|ppp)/i;
const PRIVATE = /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/;
function pickLanAddress(interfaces) {
  const all = Object.entries(interfaces).flatMap(([name, list]) => (list || []).filter(n => n.family === 'IPv4' && !n.internal).map(n => ({ name, address: n.address })));
  const score = n => (VIRTUAL.test(n.name) ? 0 : 4) + (PRIVATE.test(n.address) ? 2 : 0) + (/^169\.254\./.test(n.address) ? -5 : 0);
  return all.sort((a, b) => score(b) - score(a))[0]?.address || 'localhost';   // the sort is stable: equal adapters keep the system's order
}
module.exports = { pickLanAddress };
