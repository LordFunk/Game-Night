// The looks the host can pick (names and colours: public/js/themes.js, public/themes/*.css)
const THEMES = ['expedition', 'tux', 'gatsby', 'seventies', 'steampunk', 'cyberpunk', 'grid', 'classic'], DEFAULT = 'expedition';
const themeOf = settings => (THEMES.includes(settings?.theme) ? settings.theme : DEFAULT);
module.exports = { THEMES, DEFAULT, themeOf };
