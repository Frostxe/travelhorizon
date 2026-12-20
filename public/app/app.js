/*
 * TravelHorizon app — a single-page front end over the existing API.
 *
 * Views (hash): #tours, #enquiry, #account.
 * Tours, prices and texts come from /data.js and /i18n.js (the same source the
 * server uses), plus any edits saved in the Site Editor (GET /api/content).
 * The enquiry goes to POST /api/contact, and the server forwards it to Telegram.
 * The right-hand preview builds the bot message exactly like buildTelegramMessage()
 * in server.js, so the team sees what the visitor sees.
 * Without a reachable server the app runs in demo mode: same checks, nothing sent.
 */
(function () {
  'use strict';

  var DATA = window.TH_DATA;
  var I18N = window.TH_I18N;
  var CFG = Object.assign({ mode: 'auto', apiBase: '', photos: 'server', tgLang: 'ru' }, window.TH_APP_CONFIG || {});
  var LANGS = DATA.languages;
  var LIMITS = { name: 100, email: 254, message: 2000 };
  var EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[^\s@<>()[\]\\,;:"_]+\.[^\s@<>()[\]\\,;:"_]{2,}$/;

  // ------------------------------------------------------------------ app texts
  var APP = {
    en: {
      'app.nav.enquiry': 'Enquiry',
      'app.loading': 'Loading…',
      'app.demo.text': 'Demo mode: the TravelHorizon server is not reachable from this address. Enquiries are checked and shown as the bot message, but nothing goes to Telegram.',
      'app.demo.fail': 'Simulate a Telegram failure',
      'app.bot.on': 'Telegram bot connected',
      'app.bot.off': 'Telegram bot is not configured on the server',
      'app.bot.demo': 'Demo: the bot is not called',
      'app.hero.tours': 'routes to choose from',
      'app.hero.from': 'per person, from',
      'app.hero.group': 'travelers in one enquiry',
      'app.enq.title': 'Enquiry to the team',
      'app.enq.lead': 'Three short steps. Next to the form is exactly the message the team receives in Telegram.',
      'app.step.tour': 'Tour',
      'app.step.group': 'Group',
      'app.step.contact': 'Contacts',
      'app.step.check': 'Check and send',
      'app.next': 'Next',
      'app.back': 'Back',
      'app.edit': 'Edit',
      'app.none.sub': 'custom plan or a general question',
      'app.check.title': 'Check before sending',
      'app.prefill': 'Filled in from your account.',
      'app.tg.title': 'In the team’s Telegram',
      'app.tg.sub': 'bot',
      'app.tg.today': 'Today',
      'app.tg.draft': 'Draft: the message changes as you type.',
      'app.tg.sending': 'Sending to Telegram…',
      'app.tg.sent': 'Delivered to the team chat.',
      'app.tg.demoSent': 'Demo: built and checked, not sent.',
      'app.tg.failed': 'Not delivered.',
      'app.tg.note': 'The message language is set on the server (TELEGRAM_MESSAGE_LANG).',
      'app.done.title': 'Sent to Telegram',
      'app.done.demoTitle': 'Enquiry checked (demo)',
      'app.done.demo': 'In demo mode the message is not sent. On the TravelHorizon server it goes straight to the team’s Telegram chat.',
      'app.done.again': 'New enquiry',
      'app.done.tours': 'Back to tours',
      'app.err.origin': 'The server accepts enquiries only from its own address. Open the app at /app/ on the TravelHorizon site.',
      'app.hist.title': 'Sent from this browser',
      'app.hist.empty': 'No enquiries yet.',
      'app.acc.side.title': 'What the account gives you',
      'app.acc.side.1': 'Your name and email fill in the enquiry by themselves.',
      'app.acc.side.2': 'Enquiries sent from this browser are listed here.',
      'app.acc.side.3': 'The team still replies by email; Telegram is only for the team.',
      'app.foot.classic': 'Classic website',
      'app.foot.credits': 'Photo credits'
    },
    ru: {
      'app.nav.enquiry': 'Заявка',
      'app.loading': 'Загрузка…',
      'app.demo.text': 'Демо-режим: сервер TravelHorizon с этого адреса недоступен. Заявка проверяется и показывается как сообщение бота, но в Telegram не уходит.',
      'app.demo.fail': 'Имитировать сбой Telegram',
      'app.bot.on': 'Telegram-бот подключён',
      'app.bot.off': 'Telegram-бот на сервере не настроен',
      'app.bot.demo': 'Демо: бот не вызывается',
      'app.hero.tours': 'маршрута на выбор',
      'app.hero.from': 'с человека, от',
      'app.hero.group': 'человек в одной заявке',
      'app.enq.title': 'Заявка команде',
      'app.enq.lead': 'Три коротких шага. Рядом с формой — ровно то сообщение, которое команда получит в Telegram.',
      'app.step.tour': 'Тур',
      'app.step.group': 'Группа',
      'app.step.contact': 'Контакты',
      'app.step.check': 'Проверка',
      'app.next': 'Далее',
      'app.back': 'Назад',
      'app.edit': 'Изменить',
      'app.none.sub': 'индивидуально или общий вопрос',
      'app.check.title': 'Проверьте перед отправкой',
      'app.prefill': 'Подставлено из вашего аккаунта.',
      'app.tg.title': 'В Telegram команды',
      'app.tg.sub': 'бот',
      'app.tg.today': 'Сегодня',
      'app.tg.draft': 'Черновик: сообщение меняется по мере ввода.',
      'app.tg.sending': 'Отправляем в Telegram…',
      'app.tg.sent': 'Доставлено в чат команды.',
      'app.tg.demoSent': 'Демо: собрано и проверено, но не отправлено.',
      'app.tg.failed': 'Не доставлено.',
      'app.tg.note': 'Язык сообщения задаётся на сервере (TELEGRAM_MESSAGE_LANG).',
      'app.done.title': 'Отправлено в Telegram',
      'app.done.demoTitle': 'Заявка проверена (демо)',
      'app.done.demo': 'В демо-режиме сообщение не отправляется. На сервере TravelHorizon оно сразу уходит в Telegram-чат команды.',
      'app.done.again': 'Новая заявка',
      'app.done.tours': 'К турам',
      'app.err.origin': 'Сервер принимает заявки только со своего адреса. Откройте приложение по адресу /app/ на сайте TravelHorizon.',
      'app.hist.title': 'Отправлено из этого браузера',
      'app.hist.empty': 'Заявок пока нет.',
      'app.acc.side.title': 'Что даёт аккаунт',
      'app.acc.side.1': 'Имя и email подставляются в заявку сами.',
      'app.acc.side.2': 'Здесь видны заявки, отправленные из этого браузера.',
      'app.acc.side.3': 'Команда отвечает по email, Telegram — только для команды.',
      'app.foot.classic': 'Обычная версия сайта',
      'app.foot.credits': 'Авторы фото'
    },
    ky: {
      'app.nav.enquiry': 'Өтүнмө',
      'app.loading': 'Жүктөлүүдө…',
      'app.demo.text': 'Демо режим: TravelHorizon сервери бул даректен жеткиликсиз. Өтүнмө текшерилип, бот билдирүүсү катары көрсөтүлөт, бирок Telegramга жөнөтүлбөйт.',
      'app.demo.fail': 'Telegram катасын окшоштуруу',
      'app.bot.on': 'Telegram-бот туташкан',
      'app.bot.off': 'Telegram-бот серверде жөндөлгөн эмес',
      'app.bot.demo': 'Демо: бот чакырылбайт',
      'app.hero.tours': 'тандоо үчүн маршрут',
      'app.hero.from': 'бир кишиге, баштап',
      'app.hero.group': 'бир өтүнмөдө киши',
      'app.enq.title': 'Командага өтүнмө',
      'app.enq.lead': 'Үч кыска кадам. Форманын жанында команда Telegramдан ала турган билдирүү көрсөтүлгөн.',
      'app.step.tour': 'Тур',
      'app.step.group': 'Топ',
      'app.step.contact': 'Байланыш',
      'app.step.check': 'Текшерүү',
      'app.next': 'Кийинки',
      'app.back': 'Артка',
      'app.edit': 'Өзгөртүү',
      'app.none.sub': 'жеке программа же жалпы суроо',
      'app.check.title': 'Жөнөтүүдөн мурун текшериңиз',
      'app.prefill': 'Аккаунтуңуздан алынды.',
      'app.tg.title': 'Команданын Telegramында',
      'app.tg.sub': 'бот',
      'app.tg.today': 'Бүгүн',
      'app.tg.draft': 'Долбоор: билдирүү жазган сайын өзгөрөт.',
      'app.tg.sending': 'Telegramга жөнөтүлүүдө…',
      'app.tg.sent': 'Команданын чатына жетти.',
      'app.tg.demoSent': 'Демо: түзүлдү жана текшерилди, бирок жөнөтүлгөн жок.',
      'app.tg.failed': 'Жеткен жок.',
      'app.tg.note': 'Билдирүүнүн тили серверде коюлат (TELEGRAM_MESSAGE_LANG).',
      'app.done.title': 'Telegramга жөнөтүлдү',
      'app.done.demoTitle': 'Өтүнмө текшерилди (демо)',
      'app.done.demo': 'Демо режимде билдирүү жөнөтүлбөйт. TravelHorizon серверинде ал дароо команданын Telegram чатына кетет.',
      'app.done.again': 'Жаңы өтүнмө',
      'app.done.tours': 'Турларга',
      'app.err.origin': 'Сервер өтүнмөлөрдү өз дарегинен гана кабыл алат. Тиркемени TravelHorizon сайтындагы /app/ дареги аркылуу ачыңыз.',
      'app.hist.title': 'Бул браузерден жөнөтүлгөн',
      'app.hist.empty': 'Азырынча өтүнмө жок.',
      'app.acc.side.title': 'Аккаунт эмне берет',
      'app.acc.side.1': 'Атыңыз жана email өтүнмөгө өзү жазылат.',
      'app.acc.side.2': 'Бул браузерден жөнөтүлгөн өтүнмөлөр ушул жерде көрүнөт.',
      'app.acc.side.3': 'Команда email аркылуу жооп берет, Telegram команда үчүн гана.',
      'app.foot.classic': 'Сайттын кадимки версиясы',
      'app.foot.credits': 'Сүрөттөрдүн авторлору'
    }
  };

  // Labels of the Telegram message — copied from TG_LABELS in server.js.
  var TG_LABELS = {
    ru: { heading: 'Новая заявка с сайта TravelHorizon', name: 'Имя', email: 'Email', tour: 'Тур', notSelected: 'Не выбран', travelers: 'Путешественников', interest: 'Интерес', language: 'Язык сайта', estimate: 'Оценка', message: 'Сообщение', noMessage: '—' },
    en: { heading: 'New enquiry from the TravelHorizon website', name: 'Name', email: 'Email', tour: 'Tour', notSelected: 'Not selected', travelers: 'Travelers', interest: 'Interest', language: 'Site language', estimate: 'Estimated total', message: 'Message', noMessage: '—' }
  };

  // ------------------------------------------------------------------ state
  var S = {
    lang: pickLang(),
    mode: 'loading',          // 'live' | 'demo'
    health: null,
    overrides: {},
    user: null,
    providers: { password: true, google: false },
    filter: 'all',
    step: 0,
    form: { tour: '', interest: 'general', travelers: 2, message: '', name: '', email: '', website: '' },
    errors: {},
    alert: '',
    sending: false,
    result: null,             // null | 'sent' | 'demo' | 'failed'
    tgLang: CFG.tgLang === 'en' ? 'en' : 'ru',
    authTab: 'login',
    auth: { name: '', email: '' },
    authErrors: {},
    authAlert: '',
    authBusy: false,
    demoFail: false
  };
  var STEPS = ['tour', 'group', 'contact', 'check'];

  function pickLang() {
    var lang = null;
    try { lang = localStorage.getItem('th_lang'); } catch (e) { lang = null; }
    if (LANGS.indexOf(lang) === -1) {
      var nav = String((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
      lang = nav.indexOf('ky') === 0 ? 'ky' : nav.indexOf('ru') === 0 ? 'ru' : DATA.defaultLanguage;
    }
    return lang;
  }

  // ------------------------------------------------------------------ helpers
  function $(sel, root) { return (root || document).querySelector(sel); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function t(key, vars) {
    var o = S.overrides[S.lang];
    var text = (o && typeof o[key] === 'string' && o[key] !== '') ? o[key]
      : (I18N[S.lang] && I18N[S.lang][key]) || (APP[S.lang] && APP[S.lang][key])
      || I18N.en[key] || APP.en[key] || key;
    if (vars) text = text.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? vars[k] : m; });
    return text;
  }
  function locale() {
    if (S.lang === 'ru') return 'ru-RU';
    if (S.lang === 'ky') {
      try { if (Intl.NumberFormat.supportedLocalesOf(['ky-KG']).length) return 'ky-KG'; } catch (e) { /* no Intl */ }
      return 'ru-RU';
    }
    return 'en-US';
  }
  function num(n) { try { return new Intl.NumberFormat(locale()).format(n); } catch (e) { return String(n); } }
  function money(n) {
    try { return new Intl.NumberFormat(locale(), { style: 'currency', currency: DATA.currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n); }
    catch (e) { return '$' + num(n); }
  }
  function plural(base, n) {
    var rule = 'other';
    try { rule = new Intl.PluralRules(locale()).select(n); } catch (e) { rule = n === 1 ? 'one' : 'other'; }
    var key = base + '.' + rule;
    var dict = I18N[S.lang] || {};
    if (!dict[key] && !(S.overrides[S.lang] || {})[key]) key = base + '.' + (n === 1 ? 'one' : 'other');
    return t(key, { n: num(n) });
  }
  function month(m, style) {
    try { return new Intl.DateTimeFormat(locale(), { month: style || 'short' }).format(new Date(2026, m - 1, 15)); }
    catch (e) { return String(m); }
  }
  function seasonText(s) { return month(s[0], S.lang === 'en' ? 'short' : 'long') + ' – ' + month(s[1], S.lang === 'en' ? 'short' : 'long'); }
  function minPrice() { return Math.min.apply(null, DATA.tourOrder.map(function (k) { return DATA.tours[k].price; })); }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* storage unavailable */ } }
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  // ------------------------------------------------------------------ pictures
  // Each scene is drawn as SVG; a real photo (if enabled) fades in on top.
  var SCENES = {
    'hero':          { sky: ['#f6c39b', '#9fd0dc'], sun: '#fff4d8', far: '#7d97a6', mid: '#4d7280', near: '#6f9a5a', lake: '#2e86a0', yurts: 3, trees: 0, seed: 3 },
    'tour-ala':      { sky: ['#cfe8f1', '#7fbcd2'], sun: '#ffffff', far: '#8aa1ad', mid: '#56707c', near: '#2f5a3e', lake: '#22b3b5', yurts: 0, trees: 7, seed: 11 },
    'tour-song':     { sky: ['#ffe1b8', '#a8d4e0'], sun: '#fff7e3', far: '#93a7b3', mid: '#7f9a6a', near: '#8fb05f', lake: '#2c78a8', yurts: 4, trees: 0, seed: 5 },
    'tour-issyk':    { sky: ['#f9b79a', '#7fa9cc'], sun: '#ffe9c9', far: '#7f8fb0', mid: '#5c6f94', near: '#c4a86a', lake: '#1f5f97', yurts: 0, trees: 0, seed: 8, wide: true },
    'tour-jyrgalan': { sky: ['#d9ecf2', '#89b9cf'], sun: '#ffffff', far: '#9aaab4', mid: '#5f7d6a', near: '#4f7f45', lake: null, yurts: 1, trees: 9, seed: 2 },
    'exp-horse':     { sky: ['#ffe6c4', '#a7cfdc'], sun: '#fff', far: '#9badb7', mid: '#7a9a63', near: '#94b264', lake: '#357fa6', yurts: 2, trees: 0, seed: 21 },
    'exp-yurt':      { sky: ['#fbc6a1', '#93bfd6'], sun: '#fff1db', far: '#8c9fb2', mid: '#6b8a63', near: '#89a85f', lake: '#2f78a0', yurts: 5, trees: 0, seed: 14 },
    'exp-food':      { sky: ['#ffd9b0', '#e8b38f'], sun: '#fff', far: '#b49a8a', mid: '#8c7a63', near: '#a2915c', lake: null, yurts: 2, trees: 0, seed: 9 },
    'exp-trek':      { sky: ['#d5e9f0', '#7eb2c9'], sun: '#fff', far: '#8ea4b0', mid: '#4f6c74', near: '#3c6447', lake: '#26a5ad', yurts: 0, trees: 6, seed: 17 },
    'about':         { sky: ['#f7c8a8', '#86b4d0'], sun: '#fff', far: '#8296ad', mid: '#5d7290', near: '#b9a06a', lake: '#215f96', yurts: 0, trees: 0, seed: 6, wide: true },
    'partners':      { sky: ['#ffe0bb', '#9fcde0'], sun: '#fff', far: '#93a6b2', mid: '#738f63', near: '#8aaa5d', lake: '#2c78a8', yurts: 4, trees: 0, seed: 4 }
  };
  var artId = 0;

  function rng(seed) {
    var a = seed * 9301 + 49297;
    return function () { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
  }
  function ridge(r, base, amp, step) {
    var d = 'M0 260 L0 ' + (base - r() * amp).toFixed(1);
    for (var x = step; x < 400 + step; x += step) {
      var peak = (x / step) % 2 === 1;
      var y = base - (peak ? amp * (0.55 + r() * 0.45) : amp * r() * 0.35);
      d += ' L' + Math.min(x, 400) + ' ' + y.toFixed(1);
    }
    return d + ' L400 260 Z';
  }
  function art(key) {
    var s = SCENES[key] || SCENES.hero;
    var r = rng(s.seed);
    var id = 'a' + (++artId);
    var out = '<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + s.sky[1] + '"/><stop offset="1" stop-color="' + s.sky[0] + '"/></linearGradient></defs>'
      + '<rect width="400" height="260" fill="url(#' + id + ')"/>'
      + '<circle cx="' + (250 + r() * 100).toFixed(0) + '" cy="' + (40 + r() * 25).toFixed(0) + '" r="18" fill="' + s.sun + '" opacity=".9"/>';
    var far = ridge(r, 150, 85, 40);
    out += '<path d="' + far + '" fill="#ffffff"/>'
      + '<path d="' + far + '" fill="' + s.far + '" transform="translate(0 16)"/>';
    out += '<path d="' + ridge(r, 175, 45, 55) + '" fill="' + s.mid + '"/>';
    if (s.lake) {
      var lw = s.wide ? 520 : 300;
      out += '<ellipse cx="' + (200 + (r() - 0.5) * 80).toFixed(0) + '" cy="206" rx="' + lw / 2 + '" ry="26" fill="' + s.lake + '"/>'
        + '<path d="M120 204h60M210 212h70M150 220h40" stroke="#ffffff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>';
    }
    out += '<path d="M0 260 L0 ' + (s.lake ? 232 : 214) + ' Q100 ' + (s.lake ? 222 : 200) + ' 200 ' + (s.lake ? 230 : 212) + ' T400 ' + (s.lake ? 226 : 206) + ' L400 260 Z" fill="' + s.near + '"/>';
    var i;
    for (i = 0; i < s.trees; i++) {
      var tx = 20 + r() * 360, th = 22 + r() * 22, ty = (s.lake ? 238 : 222) + r() * 14;
      out += '<path d="M' + tx.toFixed(0) + ' ' + (ty - th).toFixed(0) + ' l' + (th * 0.32).toFixed(0) + ' ' + th.toFixed(0) + ' h-' + (th * 0.64).toFixed(0) + 'z" fill="#1f3f2c"/>';
    }
    for (i = 0; i < s.yurts; i++) {
      var yx = 40 + i * (300 / Math.max(1, s.yurts)) + r() * 30, yy = (s.lake ? 240 : 228) + r() * 6, w = 18 + r() * 6;
      out += '<path d="M' + yx.toFixed(0) + ' ' + yy.toFixed(0) + ' v-' + (w * 0.45).toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -' + (w * 0.55).toFixed(0) + ' ' + w.toFixed(0) + ' 0 v' + (w * 0.45).toFixed(0) + 'z" fill="#fbf8f1"/>'
        + '<rect x="' + yx.toFixed(0) + '" y="' + (yy - w * 0.3).toFixed(0) + '" width="' + w.toFixed(0) + '" height="3" fill="#d4382a"/>';
    }
    return out + '</svg>';
  }
  function pic(key, cls, extra) {
    var image = DATA.images[key];
    var alt = image ? t(image.caption) : '';
    var photo = CFG.photos === 'server' ? '<img data-photo="' + esc(key) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async">' : '';
    return '<div class="pic ' + (cls || '') + '"' + (photo ? '' : ' role="img" aria-label="' + esc(alt) + '"') + '>' + art(key) + photo + (extra || '') + '</div>';
  }
  function hydratePhotos(root) {
    all('img[data-photo]', root).forEach(function (img) {
      if (img.getAttribute('src')) return;
      var w = img.parentNode.clientWidth > 600 ? 1280 : img.parentNode.clientWidth > 300 ? 960 : 500;
      img.addEventListener('load', function () { img.classList.add('ready'); });
      img.addEventListener('error', function () { img.remove(); });
      img.src = CFG.apiBase + '/img/' + encodeURIComponent(img.getAttribute('data-photo')) + '?w=' + w;
    });
  }

  // ------------------------------------------------------------------ API
  function api(method, path, body) {
    if (S.mode === 'demo') return Mock.call(method, path, body);
    var opts = { method: method, headers: { Accept: 'application/json' }, credentials: 'same-origin' };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    return fetch(CFG.apiBase + path, opts).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        return { status: res.status, body: data, retryAfter: Number(res.headers.get('Retry-After')) || 0 };
      });
    }, function () { return { status: 0, body: null }; });
  }

  function detectMode() {
    if (CFG.mode === 'demo') return Promise.resolve('demo');
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 4000);
    return fetch(CFG.apiBase + '/healthz', { headers: { Accept: 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; })
      .then(function (data) {
        clearTimeout(timer);
        if (data && data.ok === true) { S.health = data; return 'live'; }
        return CFG.mode === 'live' ? 'live' : 'demo';
      });
  }

  // ------------------------------------------------------------------ validation + Telegram message (mirror server.js)
  function validateEnquiry(f) {
    var e = {};
    var name = String(f.name || '').trim();
    if (!name || name.length > LIMITS.name) e.name = 'invalid';
    var email = String(f.email || '').trim();
    if (!email || email.length > LIMITS.email || !EMAIL_RE.test(email)) e.email = 'invalid';
    if (f.tour && DATA.tourOrder.indexOf(f.tour) === -1) e.tour = 'invalid';
    var n = Number(f.travelers);
    if (!Number.isInteger(n) || n < DATA.travelers.min || n > DATA.travelers.max) e.travelers = 'invalid';
    if (DATA.interests.indexOf(f.interest) === -1) e.interest = 'invalid';
    if (String(f.message || '').trim().length > LIMITS.message) e.message = 'invalid';
    return e;
  }
  var STEP_FIELDS = { tour: ['tour', 'interest'], group: ['travelers', 'message'], contact: ['name', 'email'], check: [] };

  function payload() {
    var f = S.form;
    return { name: f.name.trim(), email: f.email.trim(), tour: f.tour, travelers: Number(f.travelers), interest: f.interest, message: f.message.trim(), language: S.lang, website: f.website };
  }
  function usd(n) { return 'USD ' + Number(n).toLocaleString('en-US'); }

  // Returns Telegram-flavoured HTML (<b> only), like buildTelegramMessage(). Blank fields show as "…".
  function tgMessage(p, lang) {
    var L = TG_LABELS[lang] || TG_LABELS.ru;
    var dict = I18N[lang] || I18N.en;
    var blank = '<span class="muted">…</span>';
    var tourText = p.tour ? (dict['tour.' + p.tour + '.name'] || p.tour) + ' (' + p.tour + ')' : L.notSelected;
    var interestText = dict['interest.' + p.interest] || p.interest;
    var lines = [
      '<b>' + esc(L.heading) + '</b>',
      '',
      '<b>' + L.name + ':</b> ' + (p.name ? esc(p.name) : blank),
      '<b>' + L.email + ':</b> ' + (p.email ? '<a>' + esc(p.email) + '</a>' : blank),
      '<b>' + L.tour + ':</b> ' + esc(tourText),
      '<b>' + L.travelers + ':</b> ' + esc(p.travelers),
      '<b>' + L.interest + ':</b> ' + esc(interestText),
      '<b>' + L.language + ':</b> ' + esc(String(p.language).toUpperCase())
    ];
    if (p.tour && DATA.tours[p.tour] && Number.isInteger(p.travelers)) {
      var price = DATA.tours[p.tour].price;
      lines.push('<b>' + L.estimate + ':</b> ' + usd(price) + ' × ' + p.travelers + ' = ' + usd(price * p.travelers));
    }
    lines.push('', '<b>' + L.message + ':</b>', p.message ? esc(p.message) : L.noMessage);
    return lines.join('\n');
  }

  // ------------------------------------------------------------------ demo API
  var Mock = {
    users: [],
    session: null,
    call: function (method, path, body) {
      var self = this;
      return new Promise(function (resolve) {
        setTimeout(function () { resolve(self.route(method, path, body)); }, path === '/api/contact' ? 900 : 350);
      });
    },
    route: function (method, path, body) {
      var key = method + ' ' + path;
      if (key === 'GET /api/content') return { status: 200, body: { overrides: { en: {}, ru: {}, ky: {} } } };
      if (key === 'GET /api/auth/providers') return { status: 200, body: { password: true, google: false } };
      if (key === 'GET /api/auth/me') return this.session ? { status: 200, body: { authenticated: true, user: this.session } } : { status: 401, body: { authenticated: false } };
      if (key === 'POST /api/auth/logout') { this.session = null; return { status: 200, body: { signedOut: true } }; }
      if (key === 'POST /api/auth/register') {
        var f = {};
        var name = String(body.name || '').trim(), email = String(body.email || '').trim().toLowerCase(), pw = String(body.password || '');
        if (name.length < 2 || name.length > 100) f.name = 'invalid';
        if (!EMAIL_RE.test(email)) f.email = 'invalid';
        if (pw.length < 8 || pw.length > 128) f.password = 'too_short';
        else if (!/[A-Za-zА-Яа-яЁё]/.test(pw) || !/\d/.test(pw)) f.password = 'weak';
        if (Object.keys(f).length) return { status: 400, body: { error: 'validation', fields: f } };
        if (this.users.some(function (u) { return u.email === email; })) return { status: 409, body: { error: 'email_taken' } };
        var user = { id: 'demo-' + (this.users.length + 1), name: name, email: email, picture: null, providers: ['password'], createdAt: new Date().toISOString(), pw: pw };
        this.users.push(user);
        this.session = publicUser(user);
        return { status: 201, body: { authenticated: true, user: this.session } };
      }
      if (key === 'POST /api/auth/login') {
        var em = String(body.email || '').trim().toLowerCase();
        var found = this.users.filter(function (u) { return u.email === em && u.pw === body.password; })[0];
        if (!found) return { status: 401, body: { error: 'invalid_credentials' } };
        this.session = publicUser(found);
        return { status: 200, body: { authenticated: true, user: this.session } };
      }
      if (key === 'POST /api/contact') {
        var errs = validateEnquiry(body);
        if (Object.keys(errs).length) return { status: 400, body: { error: 'validation', fields: errs } };
        if (S.demoFail) return { status: 502, body: { error: 'delivery_failed' } };
        var p = body.tour ? DATA.tours[body.tour].price : null;
        return { status: 200, body: { sent: true, demo: true, estimatedTotal: p === null ? null : p * body.travelers } };
      }
      return { status: 404, body: { error: 'not_found' } };
    }
  };
  function publicUser(u) { return { id: u.id, name: u.name, email: u.email, picture: u.picture, providers: u.providers, createdAt: u.createdAt }; }

  // ------------------------------------------------------------------ chrome (header, footer, demo bar)
  function renderChrome() {
    document.documentElement.lang = S.lang;
    document.title = 'TravelHorizon — ' + t('nav.tours') + ' · ' + t('app.nav.enquiry');
    all('[data-t]').forEach(function (el) { el.textContent = t(el.getAttribute('data-t')); });
    all('#langs button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === S.lang)); });
    $('#nav-account').textContent = S.user ? t('nav.accountSignedIn') : t('nav.account');
    var demo = $('#demo');
    demo.hidden = S.mode !== 'demo';
    $('#demo-text').textContent = t('app.demo.text');
    $('#demo-fail').checked = S.demoFail;
    var bot = $('#bot-status');
    bot.className = 'bot ' + (S.mode === 'demo' ? '' : S.health && S.health.telegram ? 'on' : 'off');
    $('span', bot).textContent = S.mode === 'demo' ? t('app.bot.demo') : S.health && S.health.telegram ? t('app.bot.on') : t('app.bot.off');
    var links = [];
    if (S.mode === 'live') {
      links.push('<a href="' + esc(CFG.apiBase) + '/index.html">' + esc(t('app.foot.classic')) + '</a>');
      links.push('<a href="' + esc(CFG.apiBase) + '/api/docs/">' + esc(t('footer.api')) + '</a>');
      if (CFG.photos === 'server') links.push('<a href="' + esc(CFG.apiBase) + '/about.html#credits">' + esc(t('app.foot.credits')) + '</a>');
    }
    $('#foot-links').innerHTML = links.join(' · ') + (links.length ? '<br>' : '') + esc(t('footer.copy', { year: new Date().getFullYear() }));
  }

  function currentView() {
    var h = (location.hash || '').replace(/^#/, '');
    return h === 'enquiry' || h === 'account' ? h : 'tours';
  }
  function render() {
    var view = currentView();
    all('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    renderChrome();
    var main = $('#view');
    main.innerHTML = view === 'enquiry' ? viewEnquiry() : view === 'account' ? viewAccount() : viewTours();
    hydratePhotos(main);
    if (view === 'enquiry') { updatePreview(); updateEstimate(); }
    snapshot();
  }

  // ------------------------------------------------------------------ view: tours
  function tourCard(key) {
    var tour = DATA.tours[key];
    var cells = '';
    for (var m = 1; m <= 12; m++) cells += '<i class="' + (m >= tour.season[0] && m <= tour.season[1] ? 'on' : '') + '"></i>';
    return '<article class="card">'
      + pic(tour.image, '', '<span class="tag">' + esc(t('tour.' + key + '.activity')) + '</span>')
      + '<div class="card-b">'
      + '<h3>' + esc(t('tour.' + key + '.name')) + '</h3>'
      + '<p>' + esc(t('tour.' + key + '.summary')) + '</p>'
      + '<dl class="facts">'
      + '<div><dt>' + esc(t('tours.label.start')) + '</dt><dd>' + esc(t('place.' + tour.start)) + '</dd></div>'
      + '<div><dt>' + esc(t('tours.label.duration')) + '</dt><dd>' + esc(plural('units.days', tour.days)) + '</dd></div>'
      + '</dl>'
      + '<div><div class="season-l"><span>' + esc(t('tours.label.season')) + '</span><span>' + esc(seasonText(tour.season)) + '</span></div>'
      + '<div class="season" aria-hidden="true">' + cells + '</div></div>'
      + '<div class="card-f"><div class="price">' + esc(money(tour.price)) + '<small>' + esc(t('estimate.perTraveler')) + '</small></div>'
      + '<button class="btn small" type="button" data-enquire="' + key + '">' + esc(t('tours.enquire')) + '</button></div>'
      + '</div></article>';
  }
  function visibleTours() {
    return DATA.tourOrder.filter(function (k) { return S.filter === 'all' || DATA.tours[k].categories.indexOf(S.filter) !== -1; });
  }
  function toursList() {
    var keys = visibleTours();
    return '<p class="count" aria-live="polite">' + esc(plural('tours.count', keys.length)) + '</p>'
      + (keys.length ? '<div class="cards">' + keys.map(tourCard).join('') + '</div>'
        : '<div class="empty"><h3>' + esc(t('tours.empty.title')) + '</h3><p>' + esc(t('tours.empty.text')) + '</p><button class="btn plain" type="button" data-filter="all">' + esc(t('tours.empty.reset')) + '</button></div>');
  }
  function viewTours() {
    return '<section class="hero"><div class="wrap hero-in">'
      + '<div><p class="kicker">' + esc(t('home.hero.kicker')) + '</p>'
      + '<h1>' + esc(t('home.hero.title')) + '</h1>'
      + '<p class="lead">' + esc(t('home.hero.lead')) + '</p>'
      + '<div class="btns"><a class="btn" href="#enquiry">' + esc(t('home.hero.ctaEnquire')) + '</a><a class="btn ghost" href="#list">' + esc(t('home.hero.ctaTours')) + '</a></div>'
      + '<div class="hero-facts">'
      + '<div><b>' + num(DATA.tourOrder.length) + '</b><span>' + esc(t('app.hero.tours')) + '</span></div>'
      + '<div><b>' + esc(money(minPrice())) + '</b><span>' + esc(t('app.hero.from')) + '</span></div>'
      + '<div><b>' + DATA.travelers.min + '–' + DATA.travelers.max + '</b><span>' + esc(t('app.hero.group')) + '</span></div>'
      + '</div></div>'
      + pic('hero', 'hero-art')
      + '</div></section>'
      + '<section class="section wrap" id="list" aria-labelledby="tours-h">'
      + '<div class="sec-head"><div><h2 id="tours-h">' + esc(t('home.tours.title')) + '</h2><p>' + esc(t('tours.hero.lead')) + '</p></div></div>'
      + '<div class="chips" role="group" aria-label="' + esc(t('tours.filter.label')) + '"><span class="lbl">' + esc(t('tours.filter.label')) + '</span>'
      + DATA.filters.map(function (f) { return '<button type="button" class="chip" data-filter="' + f + '" aria-pressed="' + (S.filter === f) + '">' + esc(t('tours.filter.' + f)) + '</button>'; }).join('')
      + '</div><div id="tour-list">' + toursList() + '</div>'
      + '<div class="custom"><div><h3>' + esc(t('tours.custom.title')) + '</h3><p>' + esc(t('tours.custom.text')) + '</p></div>'
      + '<button type="button" class="btn ghost" data-enquire="">' + esc(t('tours.custom.cta')) + '</button></div>'
      + '</section>';
  }

  // ------------------------------------------------------------------ view: enquiry
  function err(field) {
    return S.errors[field] ? '<p class="err" id="e-' + field + '">' + esc(t('form.error.' + field)) + '</p>' : '';
  }
  function cls(field) { return 'field' + (S.errors[field] ? ' bad' : ''); }
  function aria(field) { return S.errors[field] ? ' aria-invalid="true" aria-describedby="e-' + field + '"' : ''; }

  function stepTour() {
    var f = S.form;
    var opts = DATA.tourOrder.map(function (k) {
      var tour = DATA.tours[k];
      return '<label>' + pic(tour.image) + '<input type="radio" name="tour" value="' + k + '"' + (f.tour === k ? ' checked' : '') + '>'
        + '<span><b>' + esc(t('tour.' + k + '.name')) + '</b><small>' + esc(plural('units.days', tour.days)) + ' · ' + esc(money(tour.price)) + '</small></span></label>';
    }).join('');
    opts += '<label><span class="none-ic" aria-hidden="true">?</span><input type="radio" name="tour" value=""' + (f.tour === '' ? ' checked' : '') + '>'
      + '<span><b>' + esc(t('form.tour.none')) + '</b><small>' + esc(t('app.none.sub')) + '</small></span></label>';
    return '<fieldset class="' + cls('tour') + '"><legend class="lab">' + esc(t('form.tour')) + '</legend><div class="pick">' + opts + '</div>' + err('tour') + '</fieldset>'
      + '<div class="' + cls('interest') + '"><label for="f-interest">' + esc(t('form.interest')) + '</label>'
      + '<select id="f-interest" name="interest"' + aria('interest') + '>' + DATA.interests.map(function (i) {
        return '<option value="' + i + '"' + (f.interest === i ? ' selected' : '') + '>' + esc(t('interest.' + i)) + '</option>';
      }).join('') + '</select>' + err('interest') + '</div>';
  }
  function stepGroup() {
    var f = S.form;
    return '<div class="' + cls('travelers') + '"><label for="f-travelers">' + esc(t('form.travelers')) + '</label>'
      + '<div class="stepper"><button type="button" data-step-n="-1" aria-label="' + esc(t('form.travelers.less')) + '">−</button>'
      + '<input id="f-travelers" name="travelers" type="text" inputmode="numeric" autocomplete="off" value="' + esc(f.travelers) + '"' + aria('travelers') + '>'
      + '<button type="button" data-step-n="1" aria-label="' + esc(t('form.travelers.more')) + '">+</button></div>'
      + '<p class="hint">' + esc(t('form.travelers.hint')) + '</p>' + err('travelers') + '</div>'
      + '<div class="est" id="est" aria-live="polite"></div>'
      + '<div class="' + cls('message') + '"><label for="f-message">' + esc(t('form.message')) + ' <span class="opt">' + esc(t('form.optional')) + '</span></label>'
      + '<textarea id="f-message" name="message" maxlength="2000" placeholder="' + esc(t('form.message.placeholder')) + '"' + aria('message') + '>' + esc(f.message) + '</textarea>' + err('message') + '</div>';
  }
  function stepContact() {
    var f = S.form;
    return (S.user ? '<p class="alert good">' + esc(t('app.prefill')) + '</p>' : '')
      + '<div class="' + cls('name') + '"><label for="f-name">' + esc(t('form.name')) + '</label>'
      + '<input id="f-name" name="name" type="text" autocomplete="name" maxlength="100" value="' + esc(f.name) + '"' + aria('name') + '>' + err('name') + '</div>'
      + '<div class="' + cls('email') + '"><label for="f-email">' + esc(t('form.email')) + '</label>'
      + '<input id="f-email" name="email" type="email" autocomplete="email" maxlength="254" value="' + esc(f.email) + '"' + aria('email') + '>' + err('email') + '</div>'
      + '<div class="hp" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" type="text" tabindex="-1" autocomplete="off" value="' + esc(f.website) + '"></div>';
  }
  function stepCheck() {
    var f = S.form;
    var rows = [
      [t('form.tour'), f.tour ? t('tour.' + f.tour + '.name') : t('form.tour.none'), 0],
      [t('form.interest'), t('interest.' + f.interest), 0],
      [t('form.travelers'), String(f.travelers), 1],
      [t('form.message'), f.message.trim() || '—', 1],
      [t('form.name'), f.name, 2],
      [t('form.email'), f.email, 2]
    ];
    if (f.tour) rows.splice(3, 0, [t('estimate.total'), money(DATA.tours[f.tour].price * Number(f.travelers)), 1]);
    return '<h3>' + esc(t('app.check.title')) + '</h3><dl class="summary">' + rows.map(function (r) {
      return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + ' <button type="button" class="linkish" data-goto="' + r[2] + '" aria-label="' + esc(t('app.edit') + ': ' + r[0]) + '">' + esc(t('app.edit')) + '</button></dd>';
    }).join('') + '</dl><p class="privacy">' + esc(t('form.privacy')) + '</p>';
  }
  function viewDone() {
    var demo = S.result === 'demo';
    return '<div class="done-box"><div class="tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'
      + '<h2>' + esc(t(demo ? 'app.done.demoTitle' : 'app.done.title')) + '</h2>'
      + '<p>' + esc(demo ? t('app.done.demo') : t('form.success')) + '</p>'
      + '<div class="nav-btns center"><button type="button" class="btn" data-new>' + esc(t('app.done.again')) + '</button><a class="btn plain" href="#tours">' + esc(t('app.done.tours')) + '</a></div></div>';
  }
  function viewEnquiry() {
    var body;
    if (S.result === 'sent' || S.result === 'demo') {
      body = viewDone();
    } else {
      var name = STEPS[S.step];
      body = '<ol class="steps">' + STEPS.map(function (s, i) {
        return '<li><button type="button" data-goto="' + i + '"' + (i === S.step ? ' aria-current="step"' : '') + (i < S.step ? ' class="done"' : '') + '>' + esc(t('app.step.' + s)) + '</button></li>';
      }).join('') + '</ol>'
        + '<form id="enq" novalidate>'
        + (S.alert ? '<div class="alert bad" role="alert" tabindex="-1" id="enq-alert">' + esc(S.alert) + '</div>' : '')
        + (name === 'tour' ? stepTour() : name === 'group' ? stepGroup() : name === 'contact' ? stepContact() : stepCheck())
        + '<div class="nav-btns">'
        + (S.step > 0 ? '<button type="button" class="btn plain" data-prev>' + esc(t('app.back')) + '</button>' : '<span></span>')
        + (name === 'check'
          ? '<button type="submit" class="btn" id="send"' + (S.sending ? ' disabled' : '') + '>' + esc(S.sending ? t('form.sending') : t('form.submit')) + '</button>'
          : '<button type="submit" class="btn">' + esc(t('app.next')) + '</button>')
        + '</div></form>';
    }
    return '<div class="wrap enq">'
      + '<div><h1>' + esc(t('app.enq.title')) + '</h1><p class="muted">' + esc(t('app.enq.lead')) + '</p><div class="panel">' + body + '</div></div>'
      + '<aside class="tg-wrap" aria-labelledby="tg-h"><div class="tg-title"><h3 id="tg-h">' + esc(t('app.tg.title')) + '</h3>'
      + '<div class="tg-langs" role="group" aria-label="TELEGRAM_MESSAGE_LANG">'
      + ['ru', 'en'].map(function (l) { return '<button type="button" data-tglang="' + l + '" aria-pressed="' + (S.tgLang === l) + '">' + l.toUpperCase() + '</button>'; }).join('')
      + '</div></div>'
      + '<div class="tg"><div class="tg-head"><span class="tg-ava" aria-hidden="true">TH</span><div><b>TravelHorizon</b><small>' + esc(t('app.tg.sub')) + '</small></div></div>'
      + '<div class="tg-body" id="tg-body"></div></div>'
      + '<p id="tg-state" aria-live="polite"></p><p>' + esc(t('app.tg.note')) + '</p></aside></div>';
  }

  function updatePreview() {
    var box = $('#tg-body');
    if (!box) return;
    var now = new Date();
    var time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    var state = S.sending ? 'sending' : S.result === 'sent' ? 'sent' : S.result === 'demo' ? 'demo' : S.result === 'failed' ? 'failed' : 'draft';
    var ticks = state === 'sent' || state === 'demo'
      ? '<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M1 6.5l3 3L10 2.5M6 9.5l1 1 7-8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
      : state === 'failed' ? '!' : '';
    var p = state === 'draft' ? payload() : (S.lastSent || payload());
    var msgCls = 'tg-msg ' + (state === 'draft' ? 'draft' : state === 'failed' ? 'fail' : state === 'sending' ? 'draft' : 'sent');
    box.innerHTML = '<span class="tg-day">' + esc(t('app.tg.today')) + '</span>'
      + (state === 'sending' ? '<div class="tg-typing" aria-hidden="true"><i></i><i></i><i></i></div>'
        : '<div class="' + msgCls + '">' + tgMessage(p, S.tgLang) + '<div class="tg-meta">' + time + ' ' + ticks + '</div></div>');
    var label = { draft: 'app.tg.draft', sending: 'app.tg.sending', sent: 'app.tg.sent', demo: 'app.tg.demoSent', failed: 'app.tg.failed' }[state];
    $('#tg-state').textContent = t(label);
  }
  function updateEstimate() {
    var box = $('#est');
    if (!box) return;
    var f = S.form;
    var n = Number(f.travelers);
    if (!f.tour) {
      box.innerHTML = '<h3>' + esc(t('estimate.title')) + '</h3><p>' + esc(t('estimate.none')) + '</p>';
      return;
    }
    var price = DATA.tours[f.tour].price;
    var ok = Number.isInteger(n) && n >= DATA.travelers.min && n <= DATA.travelers.max;
    box.innerHTML = '<h3>' + esc(t('estimate.title')) + '</h3>'
      + '<div class="est-row"><span>' + esc(t('estimate.tour')) + '</span><span>' + esc(t('tour.' + f.tour + '.name')) + '</span></div>'
      + '<div class="est-row"><span>' + esc(t('estimate.perTraveler')) + '</span><span>' + esc(money(price)) + '</span></div>'
      + '<div class="est-row"><span>' + esc(t('estimate.travelers')) + '</span><span>' + (ok ? num(n) : '—') + '</span></div>'
      + '<div class="est-row est-total"><span>' + esc(t('estimate.total')) + '</span><b>' + (ok ? esc(money(price * n)) : '—') + '</b></div>'
      + '<p>' + esc(t('estimate.note')) + '</p>';
  }

  function stepErrors(i) {
    var e = validateEnquiry(S.form);
    var out = {};
    STEP_FIELDS[STEPS[i]].forEach(function (k) { if (e[k]) out[k] = e[k]; });
    return out;
  }
  function goStep(target) {
    target = Math.max(0, Math.min(STEPS.length - 1, target));
    // Moving forward checks every step on the way.
    for (var i = S.step; i < target; i++) {
      var e = stepErrors(i);
      if (Object.keys(e).length) { S.step = i; S.errors = e; S.alert = t('form.error.summary'); return rerenderForm(true); }
    }
    S.step = target; S.errors = {}; S.alert = '';
    rerenderForm(true);
  }
  function rerenderForm(focus) {
    render();
    if (!focus) return;
    var target = $('#enq-alert') || $('#enq [aria-invalid=true]') || $('#enq input:not([tabindex="-1"]), #enq select, #enq textarea');
    if (target) target.focus({ preventScroll: false });
  }

  function send() {
    var e = validateEnquiry(S.form);
    if (Object.keys(e).length) {
      for (var i = 0; i < STEPS.length; i++) {
        if (STEP_FIELDS[STEPS[i]].some(function (k) { return e[k]; })) { S.step = i; break; }
      }
      S.errors = e; S.alert = t('form.error.summary');
      return rerenderForm(true);
    }
    var body = payload();
    S.sending = true; S.alert = ''; S.result = null; S.lastSent = body;
    render();
    api('POST', '/api/contact', body).then(function (res) {
      S.sending = false;
      if (res.status === 200 && res.body && res.body.sent) {
        S.result = res.body.demo ? 'demo' : 'sent';
        remember(body);
        render();
        var h = $('.done-box h2'); if (h) { h.tabIndex = -1; h.focus(); }
        return;
      }
      S.result = 'failed';
      var code = res.body && res.body.error;
      if (res.status === 400 && res.body && res.body.fields) {
        S.errors = res.body.fields; S.alert = t('form.error.summary');
        for (var j = 0; j < STEPS.length; j++) {
          if (STEP_FIELDS[STEPS[j]].some(function (k) { return S.errors[k]; })) { S.step = j; break; }
        }
      } else if (res.status === 429) S.alert = t('form.error.rate');
      else if (res.status === 502 || res.status === 503) S.alert = t('form.error.delivery');
      else if (code === 'forbidden_origin') S.alert = t('app.err.origin');
      else if (res.status === 0) S.alert = t('form.error.network');
      else S.alert = t('form.error.generic');
      rerenderForm(true);
    });
  }
  function remember(body) {
    var list = history();
    list.unshift({ at: new Date().toISOString(), tour: body.tour, travelers: body.travelers, interest: body.interest, demo: S.mode === 'demo' });
    save('th_app_history', JSON.stringify(list.slice(0, 20)));
  }
  function history() {
    try { var v = JSON.parse(load('th_app_history') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function resetForm() {
    S.form = { tour: '', interest: 'general', travelers: 2, message: '', name: S.user ? S.user.name : '', email: S.user ? S.user.email : '', website: '' };
    S.step = 0; S.errors = {}; S.alert = ''; S.result = null; S.lastSent = null;
  }

  // ------------------------------------------------------------------ view: account
  function authErr(field) {
    var code = S.authErrors[field];
    if (!code) return '';
    var key = field === 'password' ? (code === 'empty' ? 'auth.error.passwordEmpty' : 'auth.error.password') : 'auth.error.' + field;
    return '<p class="err" id="ae-' + field + '">' + esc(t(key)) + '</p>';
  }
  function authField(field, type, auto) {
    var bad = S.authErrors[field];
    var hint = field === 'password' && S.authTab === 'register' ? '<p class="hint">' + esc(t('auth.field.passwordHint')) + '</p>' : '';
    var value = field === 'password' ? '' : ' value="' + esc(S.auth[field] || '') + '"';
    return '<div class="field' + (bad ? ' bad' : '') + '"><label for="a-' + field + '">' + esc(t('auth.field.' + field)) + '</label>'
      + '<input id="a-' + field + '" name="' + field + '" type="' + type + '" autocomplete="' + auto + '"' + value
      + (bad ? ' aria-invalid="true" aria-describedby="ae-' + field + '"' : '') + '>' + hint + authErr(field) + '</div>';
  }
  function viewAccount() {
    var side = '<aside class="acc-side">' + pic('partners') + '<div class="txt"><h3>' + esc(t('app.acc.side.title')) + '</h3><ul>'
      + ['1', '2', '3'].map(function (n) { return '<li>' + esc(t('app.acc.side.' + n)) + '</li>'; }).join('') + '</ul></div></aside>';
    var main;
    if (S.user) {
      var u = S.user;
      var since = '';
      try { since = new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(u.createdAt)); } catch (e) { since = ''; }
      var methods = u.providers || [];
      var method = methods.length > 1 ? 'auth.method.both' : methods[0] === 'google' ? 'auth.method.google' : 'auth.method.password';
      var list = history();
      main = '<div class="panel"><div class="me"><span class="ava" aria-hidden="true">' + esc((u.name || '?').charAt(0).toUpperCase()) + '</span>'
        + '<div><p class="muted">' + esc(t('auth.account.hello')) + '</p><h2>' + esc(u.name) + '</h2></div></div>'
        + '<dl class="summary"><dt>' + esc(t('auth.field.email')) + '</dt><dd>' + esc(u.email) + '</dd>'
        + (since ? '<dt>' + esc(t('auth.account.since')) + '</dt><dd>' + esc(since) + '</dd>' : '')
        + '<dt>' + esc(t('auth.account.method')) + '</dt><dd>' + esc(t(method)) + '</dd></dl>'
        + '<div class="nav-btns"><button type="button" class="btn" data-enquire="">' + esc(t('auth.account.enquiry')) + '</button>'
        + '<button type="button" class="btn plain" data-logout>' + esc(t('auth.account.logout')) + '</button></div>'
        + '<h3 class="hist-h">' + esc(t('app.hist.title')) + '</h3>'
        + (list.length ? '<ul class="hist">' + list.map(function (h) {
          var when = '';
          try { when = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(h.at)); } catch (e) { when = h.at; }
          return '<li><span>' + esc(h.tour ? t('tour.' + h.tour + '.name') : t('interest.' + h.interest)) + '<small>' + esc(when) + (h.demo ? ' · demo' : '') + '</small></span><span>' + esc(t('estimate.travelers')) + ': ' + esc(h.travelers) + '</span></li>';
        }).join('') + '</ul>' : '<p class="muted">' + esc(t('app.hist.empty')) + '</p>')
        + '</div>';
    } else {
      var reg = S.authTab === 'register';
      main = '<div class="panel"><div class="tabs" role="tablist">'
        + '<button type="button" role="tab" data-tab="login" aria-selected="' + !reg + '">' + esc(t('auth.login.title')) + '</button>'
        + '<button type="button" role="tab" data-tab="register" aria-selected="' + reg + '">' + esc(t('auth.register.title')) + '</button></div>'
        + '<p class="muted">' + esc(t(reg ? 'auth.register.lead' : 'auth.login.lead')) + '</p>'
        + '<form id="auth" novalidate>'
        + (S.authAlert ? '<div class="alert bad" role="alert" id="auth-alert" tabindex="-1">' + esc(S.authAlert) + '</div>' : '')
        + (reg ? authField('name', 'text', 'name') : '')
        + authField('email', 'email', 'email')
        + authField('password', 'password', reg ? 'new-password' : 'current-password')
        + '<button type="submit" class="btn"' + (S.authBusy ? ' disabled' : '') + '>' + esc(t(reg ? (S.authBusy ? 'auth.register.submitting' : 'auth.register.submit') : (S.authBusy ? 'auth.login.submitting' : 'auth.login.submit'))) + '</button>'
        + '</form>'
        + (S.mode === 'live' && S.providers.google
          ? '<p class="or">' + esc(t('auth.or')) + '</p><a class="btn ghost" href="' + esc(CFG.apiBase) + '/api/auth/google">' + esc(t(reg ? 'auth.google.register' : 'auth.google.login')) + '</a>' : '')
        + '</div>';
    }
    return '<div class="wrap acc"><div><h1>' + esc(S.user ? t('auth.account.title') : t(S.authTab === 'register' ? 'auth.register.title' : 'auth.login.title')) + '</h1>' + main + '</div>' + side + '</div>';
  }
  function submitAuth(form) {
    var reg = S.authTab === 'register';
    var data = { email: form.email.value.trim(), password: form.password.value };
    if (reg) data.name = form.name.value.trim();
    S.auth = { name: data.name || '', email: data.email };
    var e = {};
    if (reg && (data.name.length < 2 || data.name.length > 100)) e.name = 'invalid';
    if (!EMAIL_RE.test(data.email)) e.email = 'invalid';
    if (!data.password) e.password = 'empty';
    else if (reg && (data.password.length < 8 || !/[A-Za-zА-Яа-яЁё]/.test(data.password) || !/\d/.test(data.password))) e.password = 'weak';
    if (Object.keys(e).length) { S.authErrors = e; S.authAlert = t('auth.error.summary'); return renderAuthFocus(); }
    S.authBusy = true; S.authErrors = {}; S.authAlert = '';
    render();
    api('POST', reg ? '/api/auth/register' : '/api/auth/login', data).then(function (res) {
      S.authBusy = false;
      if ((res.status === 200 || res.status === 201) && res.body && res.body.user) {
        S.user = res.body.user;
        if (!S.form.name) S.form.name = S.user.name;
        if (!S.form.email) S.form.email = S.user.email;
        S.auth = { name: '', email: '' };
        render();
        return;
      }
      var code = res.body && res.body.error;
      if (res.status === 400 && res.body && res.body.fields) { S.authErrors = res.body.fields; S.authAlert = t('auth.error.summary'); }
      else if (res.status === 409) S.authAlert = t('auth.error.taken');
      else if (res.status === 401) S.authAlert = t('auth.error.invalid');
      else if (res.status === 429) S.authAlert = t('auth.error.rate', { minutes: Math.max(1, Math.ceil((res.retryAfter || (res.body && res.body.retryAfter) || 60) / 60)) });
      else if (code === 'forbidden_origin') S.authAlert = t('app.err.origin');
      else if (res.status === 0) S.authAlert = t('auth.error.network');
      else S.authAlert = t('auth.error.server');
      renderAuthFocus();
    });
  }
  function renderAuthFocus() {
    render();
    var el = $('#auth-alert') || $('#auth [aria-invalid=true]');
    if (el) el.focus();
  }

  // ------------------------------------------------------------------ events
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('button, a');
    if (!el) return;
    if (el.hasAttribute('data-lang')) {
      S.lang = el.getAttribute('data-lang'); save('th_lang', S.lang); render(); return;
    }
    if (el.hasAttribute('data-filter')) {
      S.filter = el.getAttribute('data-filter');
      all('[data-filter].chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === S.filter)); });
      $('#tour-list').innerHTML = toursList(); hydratePhotos($('#tour-list')); snapshot(); return;
    }
    if (el.hasAttribute('data-enquire')) {
      if (S.result) resetForm();
      S.form.tour = el.getAttribute('data-enquire');
      if (!S.form.tour && el.closest('.custom')) S.form.interest = 'experience';
      S.step = S.form.tour ? 1 : 0; S.errors = {}; S.alert = '';
      if (location.hash === '#enquiry') render(); else location.hash = 'enquiry';
      window.scrollTo(0, 0);
      return;
    }
    if (el.hasAttribute('data-goto')) { goStep(Number(el.getAttribute('data-goto'))); return; }
    if (el.hasAttribute('data-prev')) { S.step = Math.max(0, S.step - 1); S.errors = {}; S.alert = ''; rerenderForm(true); return; }
    if (el.hasAttribute('data-step-n')) {
      var n = Number(S.form.travelers) || 0;
      n = Math.max(DATA.travelers.min, Math.min(DATA.travelers.max, n + Number(el.getAttribute('data-step-n'))));
      S.form.travelers = n; $('#f-travelers').value = n;
      syncStepper(); updateEstimate(); updatePreview(); snapshot(); return;
    }
    if (el.hasAttribute('data-tglang')) {
      S.tgLang = el.getAttribute('data-tglang');
      all('[data-tglang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tglang') === S.tgLang)); });
      updatePreview(); snapshot(); return;
    }
    if (el.hasAttribute('data-new')) { resetForm(); render(); return; }
    if (el.hasAttribute('data-tab')) { S.authTab = el.getAttribute('data-tab'); S.authErrors = {}; S.authAlert = ''; render(); return; }
    if (el.hasAttribute('data-logout')) {
      api('POST', '/api/auth/logout').then(function () { S.user = null; render(); });
    }
  });
  function syncStepper() {
    var n = Number(S.form.travelers);
    var minus = $('[data-step-n="-1"]'), plus = $('[data-step-n="1"]');
    if (minus) minus.disabled = n <= DATA.travelers.min;
    if (plus) plus.disabled = n >= DATA.travelers.max;
  }

  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (!el.closest('#enq')) return;
    if (el.name === 'travelers') {
      var v = el.value.replace(/\D/g, '').slice(0, 3);
      if (v !== el.value) el.value = v;
      S.form.travelers = v === '' ? '' : Number(v);
      syncStepper(); updateEstimate();
    } else if (el.name in S.form) {
      S.form[el.name] = el.value;
    }
    if (S.result === 'failed') { S.result = null; S.lastSent = null; }
    if (S.errors[el.name] && !validateEnquiry(S.form)[el.name]) {
      delete S.errors[el.name];
      var box = el.closest('.field'); if (box) { box.classList.remove('bad'); var e = $('.err', box); if (e) e.remove(); }
      el.removeAttribute('aria-invalid');
    }
    updatePreview(); snapshot();
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el.id === 'demo-fail') { S.demoFail = el.checked; return; }
    if (el.closest('#enq') && (el.name === 'tour' || el.name === 'interest')) {
      S.form[el.name] = el.value; updatePreview(); snapshot();
    }
  });
  document.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (ev.target.id === 'enq') {
      if (STEPS[S.step] === 'check') send(); else goStep(S.step + 1);
    } else if (ev.target.id === 'auth') {
      submitAuth(ev.target);
    }
  });
  window.addEventListener('hashchange', function () {
    var v = currentView();
    render();
    if (v !== 'tours' || location.hash === '#tours') window.scrollTo(0, 0);
    var main = $('#view'); if (main && location.hash !== '#list') main.focus({ preventScroll: true });
  });

  // ------------------------------------------------------------------ keep state across page reloads in the Claude preview
  function snapshot() {
    var hot = window.claude && window.claude.hot;
    if (!hot || !hot.snapshot) return;
    hot.snapshot(function () {
      return { lang: S.lang, filter: S.filter, step: S.step, tgLang: S.tgLang, authTab: S.authTab, form: S.form };
    });
  }
  function restore(d) {
    if (!d || typeof d !== 'object') return;
    if (LANGS.indexOf(d.lang) !== -1) S.lang = d.lang;
    if (DATA.filters.indexOf(d.filter) !== -1) S.filter = d.filter;
    if (typeof d.step === 'number') S.step = Math.max(0, Math.min(STEPS.length - 1, d.step));
    if (d.tgLang === 'en' || d.tgLang === 'ru') S.tgLang = d.tgLang;
    if (d.authTab === 'register' || d.authTab === 'login') S.authTab = d.authTab;
    if (d.form && typeof d.form === 'object') Object.keys(S.form).forEach(function (k) { if (d.form[k] !== undefined) S.form[k] = d.form[k]; });
  }

  // ------------------------------------------------------------------ boot
  function start(data) {
    restore(data);
    detectMode().then(function (mode) {
      S.mode = mode;
      return Promise.all([
        api('GET', '/api/content'),
        api('GET', '/api/auth/me'),
        api('GET', '/api/auth/providers')
      ]);
    }).then(function (r) {
      if (r[0].status === 200 && r[0].body && r[0].body.overrides) S.overrides = r[0].body.overrides;
      if (r[1].status === 200 && r[1].body && r[1].body.user) {
        S.user = r[1].body.user;
        if (!S.form.name) S.form.name = S.user.name;
        if (!S.form.email) S.form.email = S.user.email;
      }
      if (r[2].status === 200 && r[2].body) S.providers = r[2].body;
      render();
    });
  }
  var hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
