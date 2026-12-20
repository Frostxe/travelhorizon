/*
 * TravelHorizon app — settings.
 *
 * mode:   'auto' — use the real API if /healthz answers, otherwise switch to demo mode;
 *         'live' — always use the real API;
 *         'demo' — never call the server: enquiries are validated and the Telegram
 *                  message is built in the browser, but nothing is sent.
 * apiBase: '' means the same server that serves this page (/app/). The API only
 *          accepts requests from its own origin, so keep the app on the same domain.
 * photos: 'server' — photos from /img/<key> (local files or Wikimedia Commons);
 *         'art'    — drawn illustrations only (no network images).
 * tgLang: language of the Telegram message preview. Match TELEGRAM_MESSAGE_LANG on the server.
 */
window.TH_APP_CONFIG = {
  mode: 'auto',
  apiBase: '',
  photos: 'server',
  tgLang: 'ru'
};
