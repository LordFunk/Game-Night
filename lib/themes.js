// The looks the host can pick (names and colours: public/js/themes.js, public/themes/*.css)
const THEMES = ['expedition', 'tux', 'gatsby', 'seventies', 'steampunk', 'cyberpunk', 'grid', 'classic'], DEFAULT = 'expedition';
// Only the expedition is finished; the others wait for their own journeys. ALL_LOOKS=1 shows the button and the other looks again.
const LOOKS = !!process.env.ALL_LOOKS;
const themeOf = settings => (LOOKS && THEMES.includes(settings?.theme) ? settings.theme : DEFAULT);
module.exports = { LOOKS, THEMES, DEFAULT, themeOf };
