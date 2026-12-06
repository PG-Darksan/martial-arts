(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------
  const DOJOS_URL = './data/dojos.json?v=20261205-1';
  const DEFAULT_CENTER = { lat: 35.6812, lng: 139.7671, label: '東京駅' };
  const DEFAULT_RADIUS_KM = 10;
  const MAX_RADIUS_KM = 100;
  const PAGE_SIZE = 60;
  const GEOCODE_ENDPOINT = 'https://nominatim.openstreetmap.org/search';
  const GEOCODE_TIMEOUT_MS = 10000;
  const OVERPASS_ENDPOINTS = [
    'https://overpass-api.de/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  ];
  const PREFS_KEY = 'martial-arts-radar.prefs.v1';
  const JST_OFFSET_MS = 9 * 3600 * 1000;

  // Footer visitor counter: each browser is counted once per day with the Abacus counting API.
  const VISITOR_API = 'https://abacus.jasoncameron.dev';
  const VISITOR_COUNTER = 'martial-arts-hisator-notebook/visitors';
  const VISITOR_COUNT_OFFSET = 0;
  const VISITOR_DAY_KEY = 'martial-arts-radar.visitor-day.v1';
  const VISITOR_CACHE_KEY = 'martial-arts-radar.visitor-last.v1';

  const CATEGORY_ORDER = [
    'ボクシング',
    'キックボクシング',
    'MMA・総合格闘技',
    'ブラジリアン柔術',
    '空手',
    '柔道',
    '合気道',
    '剣道・居合道',
    'ムエタイ',
    'レスリング',
    'テコンドー・中国武術',
    'その他武道・道場',
  ];

  const SPORT_BADGE_META = Object.freeze({
    ボクシング: { main: '拳', sub: 'BOX' },
    キックボクシング: { main: '蹴', sub: 'KICK' },
    'MMA・総合格闘技': { main: '総合', sub: 'MMA' },
    ブラジリアン柔術: { main: '柔術', sub: 'BJJ' },
    空手: { main: '空手', sub: 'KARATE' },
    柔道: { main: '柔道', sub: 'JUDO' },
    合気道: { main: '合気', sub: 'AIKI' },
    '剣道・居合道': { main: '剣道', sub: 'KENDO' },
    ムエタイ: { main: 'ムエ', sub: 'MUAY' },
    レスリング: { main: '組技', sub: 'WREST' },
    'テコンドー・中国武術': { main: '武術', sub: 'WUSHU' },
    'その他武道・道場': { main: '道場', sub: 'DOJO' },
  });

  const COND_LABELS = Object.freeze({
    trial: '体験あり',
    beginner: '初心者歓迎',
    women: '女性向け',
    kids: 'キッズOK',
    hasUrl: '公式サイトあり',
  });

  // All 47 Japanese prefectures for nationwide portal deep-links & area detection
  const PREFECTURES = Object.freeze([
    { short: '北海道', full: '北海道', slug: 'hokkaido', lat: 43.0686, lng: 141.3508 },
    { short: '青森', full: '青森県', slug: 'aomori', lat: 40.8244, lng: 140.7400 },
    { short: '岩手', full: '岩手県', slug: 'iwate', lat: 39.7020, lng: 141.1545 },
    { short: '宮城', full: '宮城県', slug: 'miyagi', lat: 38.2601, lng: 140.8824 },
    { short: '秋田', full: '秋田県', slug: 'akita', lat: 39.7186, lng: 140.1024 },
    { short: '山形', full: '山形県', slug: 'yamagata', lat: 38.2486, lng: 140.3275 },
    { short: '福島', full: '福島県', slug: 'fukushima', lat: 37.7542, lng: 140.4592 },
    { short: '茨城', full: '茨城県', slug: 'ibaraki', lat: 36.3708, lng: 140.4760 },
    { short: '栃木', full: '栃木県', slug: 'tochigi', lat: 36.5590, lng: 139.8984 },
    { short: '群馬', full: '群馬県', slug: 'gunma', lat: 36.3229, lng: 139.0129 },
    { short: '埼玉', full: '埼玉県', slug: 'saitama', lat: 35.9063, lng: 139.6240 },
    { short: '千葉', full: '千葉県', slug: 'chiba', lat: 35.6131, lng: 140.1134 },
    { short: '東京', full: '東京都', slug: 'tokyo', lat: 35.6812, lng: 139.7671 },
    { short: '神奈川', full: '神奈川県', slug: 'kanagawa', lat: 35.4658, lng: 139.6223 },
    { short: '新潟', full: '新潟県', slug: 'niigata', lat: 37.9122, lng: 139.0616 },
    { short: '富山', full: '富山県', slug: 'toyama', lat: 36.7016, lng: 137.2133 },
    { short: '石川', full: '石川県', slug: 'ishikawa', lat: 36.5781, lng: 136.6480 },
    { short: '福井', full: '福井県', slug: 'fukui', lat: 36.0619, lng: 136.2235 },
    { short: '山梨', full: '山梨県', slug: 'yamanashi', lat: 35.6672, lng: 138.5689 },
    { short: '長野', full: '長野県', slug: 'nagano', lat: 36.6431, lng: 138.1887 },
    { short: '岐阜', full: '岐阜県', slug: 'gifu', lat: 35.4095, lng: 136.7566 },
    { short: '静岡', full: '静岡県', slug: 'shizuoka', lat: 34.9717, lng: 138.3891 },
    { short: '愛知', full: '愛知県', slug: 'aichi', lat: 35.1709, lng: 136.8815 },
    { short: '三重', full: '三重県', slug: 'mie', lat: 34.7341, lng: 136.5105 },
    { short: '滋賀', full: '滋賀県', slug: 'shiga', lat: 35.0226, lng: 135.9612 },
    { short: '京都', full: '京都府', slug: 'kyoto', lat: 35.0037, lng: 135.7595 },
    { short: '大阪', full: '大阪府', slug: 'osaka', lat: 34.7025, lng: 135.4959 },
    { short: '兵庫', full: '兵庫県', slug: 'hyogo', lat: 34.6933, lng: 135.1955 },
    { short: '奈良', full: '奈良県', slug: 'nara', lat: 34.6808, lng: 135.8194 },
    { short: '和歌山', full: '和歌山県', slug: 'wakayama', lat: 34.2323, lng: 135.1917 },
    { short: '鳥取', full: '鳥取県', slug: 'tottori', lat: 35.4938, lng: 134.2260 },
    { short: '島根', full: '島根県', slug: 'shimane', lat: 35.4641, lng: 133.0637 },
    { short: '岡山', full: '岡山県', slug: 'okayama', lat: 34.6665, lng: 133.9185 },
    { short: '広島', full: '広島県', slug: 'hiroshima', lat: 34.3946, lng: 132.4573 },
    { short: '山口', full: '山口県', slug: 'yamaguchi', lat: 34.1731, lng: 131.4807 },
    { short: '徳島', full: '徳島県', slug: 'tokushima', lat: 34.0746, lng: 134.5514 },
    { short: '香川', full: '香川県', slug: 'kagawa', lat: 34.3507, lng: 134.0466 },
    { short: '愛媛', full: '愛媛県', slug: 'ehime', lat: 33.8400, lng: 132.7515 },
    { short: '高知', full: '高知県', slug: 'kochi', lat: 33.5670, lng: 133.5435 },
    { short: '福岡', full: '福岡県', slug: 'fukuoka', lat: 33.5902, lng: 130.4017 },
    { short: '佐賀', full: '佐賀県', slug: 'saga', lat: 33.2643, lng: 130.2974 },
    { short: '長崎', full: '長崎県', slug: 'nagasaki', lat: 32.7525, lng: 129.8705 },
    { short: '熊本', full: '熊本県', slug: 'kumamoto', lat: 32.8025, lng: 130.7079 },
    { short: '大分', full: '大分県', slug: 'oita', lat: 33.2327, lng: 131.6067 },
    { short: '宮崎', full: '宮崎県', slug: 'miyazaki', lat: 31.9158, lng: 131.4317 },
    { short: '鹿児島', full: '鹿児島県', slug: 'kagoshima', lat: 31.5838, lng: 130.5416 },
    { short: '沖縄', full: '沖縄県', slug: 'okinawa', lat: 26.2145, lng: 127.6792 },
  ]);

  const PREF_BY_SHORT = Object.fromEntries(PREFECTURES.map(function (p) { return [p.short, p]; }));

  function categorySearchTerm(cat) {
    if (!cat || cat === 'all') return '格闘技 ジム 道場';
    if (cat === 'MMA・総合格闘技') return '総合格闘技 MMA ジム';
    if (cat === '剣道・居合道') return '剣道 道場';
    if (cat === 'テコンドー・中国武術') return 'テコンドー 少林寺拳法 道場';
    if (cat === 'その他武道・道場') return '武道館 道場';
    return cat + ' ジム 道場';
  }

  // 14 verified martial arts data sources & federation directories (2 map-aggregated + 12 external portals/federations)
  const DOJO_SOURCES = Object.freeze([
    {
      id: 'osm',
      name: 'OpenStreetMap',
      desc: '全国47都道府県の道場・ボクシング・キック・空手・柔道・武道館の位置データ（定期自動更新）',
      aggregated: true,
      urlFor: function (_pref, _cat, center) {
        return 'https://www.openstreetmap.org/#map=13/' + center.lat.toFixed(4) + '/' + center.lng.toFixed(4);
      },
    },
    {
      id: 'official',
      name: '公式・主要道場',
      desc: '講道館・合気会・極真会館・主要MMA/BJJ/ボクシング/キックジムの公式拠点情報',
      aggregated: true,
      urlFor: function () {
        return 'https://martial-arts.hisator-notebook.com/';
      },
    },
    {
      id: 'gmaps',
      name: 'Google マップ周辺検索',
      desc: 'いま見ている地点周辺の格闘技ジム・道場を口コミ・写真・営業時間つきで検索',
      aggregated: false,
      urlFor: function (_pref, cat, center) {
        const q = encodeURIComponent(categorySearchTerm(cat));
        return 'https://www.google.com/maps/search/' + q + '/@' + center.lat.toFixed(5) + ',' + center.lng.toFixed(5) + ',13z';
      },
    },
    {
      id: 'sposuru',
      name: 'スポスル（格闘技）',
      desc: '子ども〜大人向けの空手・柔道・ボクシング・格闘技スクール検索＆口コミ',
      aggregated: false,
      urlFor: function () {
        return 'https://sposuru.com/sports_info/3';
      },
    },
    {
      id: 'streetacademy',
      name: 'ストアカ（体験レッスン）',
      desc: '1回から参加できるキックボクシング・ボクシング・護身術の体験講座',
      aggregated: false,
      urlFor: function () {
        return 'https://www.street-academy.com/zenkoku/kickboxing';
      },
    },
    {
      id: 'fitmap',
      name: 'FITMAP',
      desc: 'エリア別のキックボクシング・ボクシング・フィットネスジム比較',
      aggregated: false,
      urlFor: function () {
        return 'https://fitmap.jp/';
      },
    },
    {
      id: 'jmty',
      name: 'ジモティー（スポーツ）',
      desc: '地域の格闘技サークル・体験教室・スパーリングメンバー募集情報',
      aggregated: false,
      urlFor: function (pref) {
        return pref ? 'https://jmty.jp/' + pref.slug + '/com-spo' : 'https://jmty.jp/all/com-spo';
      },
    },
    {
      id: 'jbjjf',
      name: 'JBJJF（ブラジリアン柔術連盟）',
      desc: '一般社団法人 日本ブラジリアン柔術連盟の全国公式加盟アカデミー一覧',
      aggregated: false,
      urlFor: function () {
        return 'https://www.jbjjf.com/academylist_latest/';
      },
    },
    {
      id: 'shooto',
      name: '日本修斗協会（MMA）',
      desc: '北海道〜沖縄の日本修斗協会公認オフィシャル総合格闘技ジム一覧',
      aggregated: false,
      urlFor: function () {
        return 'https://j-shooto.com/official-gym-list/';
      },
    },
    {
      id: 'jpba',
      name: 'JPBA（日本プロボクシング協会）',
      desc: '日本プロボクシング協会の公式サイト・加盟ジム関連情報',
      aggregated: false,
      urlFor: function () {
        return 'https://jpba.gr.jp/';
      },
    },
    {
      id: 'kyokushin',
      name: '極真会館（公式道場検索）',
      desc: '国際空手道連盟 極真会館の全国支部・道場検索ページ',
      aggregated: false,
      urlFor: function () {
        return 'https://www.kyokushinkaikan.org/branch/';
      },
    },
    {
      id: 'jkf',
      name: '全日本空手道連盟（JKF）',
      desc: '公益財団法人 全日本空手道連盟の全国登録道場・都道府県連盟案内',
      aggregated: false,
      urlFor: function () {
        return 'https://www.jkf.ne.jp/dojo-fed';
      },
    },
    {
      id: 'ajjf',
      name: '全日本柔道連盟 道場ナビ',
      desc: '公認指導者が在籍する全国の柔道場・チームをエリアから検索',
      aggregated: false,
      urlFor: function () {
        return 'https://www.judo.or.jp/dojo-navi/area';
      },
    },
    {
      id: 'aikikai',
      name: '公益財団法人 合気会',
      desc: '全国の合気会公認・国内登録合気道道場および団体検索',
      aggregated: false,
      urlFor: function () {
        return 'https://aikikai.or.jp/';
      },
    },
  ]);

  const SOURCE_BY_ID = Object.fromEntries(DOJO_SOURCES.map(function (s) { return [s.id, s]; }));

  const licenseApi = window.hisatorLicense || null;

  const dom = {
    placeForm: document.getElementById('place-form'),
    placeInput: document.getElementById('place-input'),
    locateBtn: document.getElementById('locate-btn'),
    centerLabel: document.getElementById('center-label'),
    radiusRange: document.getElementById('radius-range'),
    radiusOut: document.getElementById('radius-out'),
    radiusPresets: document.getElementById('radius-presets'),
    quickFilterBox: document.getElementById('quick-filter-box'),
    quickFilterChips: document.getElementById('quick-filter-chips'),
    quickClearBtn: document.getElementById('quick-clear-btn'),
    categoryChips: document.getElementById('category-chips'),
    keywordInput: document.getElementById('keyword-input'),
    sortSelect: document.getElementById('sort-select'),
    sourceFilter: document.getElementById('source-filter'),
    resultCount: document.getElementById('result-count'),
    shareBtn: document.getElementById('share-btn'),
    sourcesBar: document.getElementById('sources-bar'),
    sourcesMeta: document.getElementById('sources-meta'),
    liveOsmBtn: document.getElementById('live-osm-btn'),
    dojoList: document.getElementById('dojo-list'),
    listMoreWrap: document.getElementById('list-more-wrap'),
    listMoreBtn: document.getElementById('list-more-btn'),
    portalHub: document.getElementById('portal-hub'),
    inlineSponsorCard: document.getElementById('inline-sponsor-card'),
    footerHisatorLink: document.getElementById('footer-hisator-link'),
    sampleNote: document.getElementById('sample-note'),
    footerVisitors: document.getElementById('footer-visitors'),
    footerVisitorsCount: document.getElementById('footer-visitors-count'),
    toast: document.getElementById('toast'),
    dialogSources: document.getElementById('dialog-sources'),
    sourcesBody: document.getElementById('sources-body'),
    dialogLicense: document.getElementById('dialog-license'),
    licenseBody: document.getElementById('license-body'),
    dialogAdPopup: document.getElementById('dialog-ad-popup'),
    headerAdBtns: document.querySelectorAll('[data-open-ad]'),
    licenseOpeners: document.querySelectorAll('[data-open-license]'),
    sourcesOpeners: document.querySelectorAll('[data-open-sources]'),
    adPopupLicenseBtn: document.getElementById('ad-popup-license-btn'),
    adPopupDismissBtn: document.getElementById('ad-popup-dismiss-btn'),
  };

  const state = {
    center: Object.assign({}, DEFAULT_CENTER),
    radiusKm: DEFAULT_RADIUS_KM,
    category: 'all',
    conds: {
      trial: false,
      beginner: false,
      women: false,
      kids: false,
      hasUrl: false,
    },
    keyword: '',
    source: 'all',
    sort: 'distance',
    selectedId: null,
    visibleCount: PAGE_SIZE,
    dojos: [],
    sources: [],
    updatedAt: null,
    isLiveLoading: false,
  };

  let centerSeq = 0;
  let radiusFitTimer = null;
  let geocodeController = null;

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------
  function safeGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // storage unavailable
    }
  }

  function toRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function distanceKm(a, b) {
    const R = 6371;
    const dLat = toRad(b.lat - a.lat);
    const dLng = toRad(b.lng - a.lng);
    const h =
      Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function formatDistance(km) {
    if (km < 1) return Math.max(10, Math.round((km * 1000) / 10) * 10) + 'm';
    if (km < 10) return km.toFixed(1) + 'km';
    return Math.round(km) + 'km';
  }

  function formatWalkTime(km) {
    if (km > 2.5) return '';
    const mins = Math.max(1, Math.round((km * 1000) / 80));
    return '徒歩約' + mins + '分';
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toJstParts(d) {
    const j = new Date(d.getTime() + JST_OFFSET_MS);
    return {
      year: j.getUTCFullYear(),
      month: j.getUTCMonth() + 1,
      day: j.getUTCDate(),
      hours: j.getUTCHours(),
      minutes: j.getUTCMinutes(),
    };
  }

  function formatLocalTime(d) {
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function formatUpdatedDate(raw) {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '';
    const p = toJstParts(d);
    return p.month + '/' + p.day + '更新';
  }

  function clampRadius(r) {
    const n = Math.round(Number(r));
    if (!Number.isFinite(n)) return DEFAULT_RADIUS_KM;
    return Math.min(MAX_RADIUS_KM, Math.max(1, n));
  }

  function isValidLatLng(lat, lng) {
    return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  }

  function cancelPendingFit() {
    if (radiusFitTimer !== null) {
      window.clearTimeout(radiusFitTimer);
      radiusFitTimer = null;
    }
  }

  function nearestPrefecture(center) {
    let best = PREF_BY_SHORT['東京'];
    let bestD = Infinity;
    for (let i = 0; i < PREFECTURES.length; i += 1) {
      const p = PREFECTURES[i];
      const d = distanceKm(center, p);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function activeCondKeys() {
    return Object.keys(state.conds).filter(function (k) {
      return Boolean(state.conds[k]);
    });
  }

  function googleMapsPlaceUrl(dojo) {
    const q = [dojo.name, dojo.address || dojo.area].filter(Boolean).join(' ');
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
  }

  function googleMapsDirUrl(dojo) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + dojo.lat + ',' + dojo.lng;
  }

  let toastTimer = null;
  function showToast(text) {
    dom.toast.textContent = text;
    dom.toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      dom.toast.hidden = true;
    }, 2800);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  // ---------------------------------------------------------------------------
  // Map
  // ---------------------------------------------------------------------------
  let map = null;
  let radiusCircle = null;
  let centerMarker = null;
  let markerLayer = null;
  const markersById = new Map();

  function initMap() {
    if (typeof window.L === 'undefined') {
      document.getElementById('map').textContent = '地図を読み込めませんでした。通信環境を確認して再読み込みしてください。';
      return;
    }
    map = L.map('map', { zoomControl: true, attributionControl: true }).setView(
      [state.center.lat, state.center.lng],
      12
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);

    radiusCircle = L.circle([state.center.lat, state.center.lng], {
      radius: state.radiusKm * 1000,
      color: '#D94122',
      weight: 2,
      fillColor: '#FF6B4A',
      fillOpacity: 0.08,
      interactive: false,
    }).addTo(map);

    centerMarker = L.marker([state.center.lat, state.center.lng], {
      icon: L.divIcon({ className: '', html: '<div class="center-pin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }),
      keyboard: false,
      zIndexOffset: 1000,
      title: '検索の中心',
    }).addTo(map);

    markerLayer = L.layerGroup().addTo(map);

    if (typeof ResizeObserver === 'function') {
      let resizeTimer = null;
      new ResizeObserver(function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(function () {
          map.invalidateSize({ pan: false });
        }, 120);
      }).observe(document.getElementById('map'));
    }

    map.on('click', function (e) {
      setCenter(e.latlng.lat, e.latlng.lng, '地図で選んだ地点', { fit: true });
    });
  }

  function pinIcon(label, selected) {
    return L.divIcon({
      className: '',
      html: '<div class="pin' + (selected ? ' is-selected' : '') + '"><span>' + label + '</span></div>',
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -28],
    });
  }

  function updateMarkerSelected(entry, selected) {
    if (!entry) return;
    const iconEl = entry.marker.getElement();
    const pinEl = iconEl ? iconEl.querySelector('.pin') : null;
    if (pinEl) {
      pinEl.classList.toggle('is-selected', selected);
    } else {
      entry.marker.setIcon(pinIcon(String(entry.index + 1), selected));
    }
    entry.marker.setZIndexOffset(selected ? 500 : 0);
  }

  function fitToRadius() {
    if (!map || !radiusCircle) return;
    map.fitBounds(radiusCircle.getBounds(), { padding: [16, 16], animate: false });
  }

  function syncMapCenter() {
    if (!map) return;
    const ll = [state.center.lat, state.center.lng];
    radiusCircle.setLatLng(ll);
    radiusCircle.setRadius(state.radiusKm * 1000);
    centerMarker.setLatLng(ll);
  }

  function renderMarkers(list) {
    if (!map) return;
    markerLayer.clearLayers();
    markersById.clear();
    list.forEach(function (item, i) {
      const dojo = item.dojo;
      const marker = L.marker([dojo.lat, dojo.lng], {
        icon: pinIcon(String(i + 1), dojo.id === state.selectedId),
        title: dojo.name,
        zIndexOffset: dojo.id === state.selectedId ? 500 : 0,
      });

      const popup = el('div');
      const badges = el('div', 'popup-badges');
      dojo.categories.slice(0, 3).forEach(function (cat) {
        badges.appendChild(el('span', 'cat-tag', cat));
      });
      if (dojo.sourceName) {
        const srcBadge = el('span', 'source-tag', dojo.sourceName);
        if (dojo.source) srcBadge.dataset.src = dojo.source;
        badges.appendChild(srcBadge);
      }
      popup.appendChild(badges);
      popup.appendChild(el('span', 'popup-title', dojo.name));
      const place = dojo.address || dojo.area;
      popup.appendChild(
        el('span', 'popup-meta', (place ? place + '｜' : '') + formatDistance(item.distance))
      );

      const popupActions = el('div', 'popup-actions');
      if (dojo.url) {
        const siteLink = el('a', 'popup-apply-link', '公式サイト ↗');
        siteLink.href = dojo.url;
        siteLink.target = '_blank';
        siteLink.rel = 'noopener noreferrer';
        popupActions.appendChild(siteLink);
      }
      const gmapLink = el('a', dojo.url ? 'popup-sub-link' : 'popup-apply-link', 'Googleマップ ↗');
      gmapLink.href = googleMapsPlaceUrl(dojo);
      gmapLink.target = '_blank';
      gmapLink.rel = 'noopener noreferrer';
      popupActions.appendChild(gmapLink);

      const dirLink = el('a', 'popup-sub-link', '経路 ↗');
      dirLink.href = googleMapsDirUrl(dojo);
      dirLink.target = '_blank';
      dirLink.rel = 'noopener noreferrer';
      popupActions.appendChild(dirLink);

      popup.appendChild(popupActions);
      marker.bindPopup(popup);
      marker.on('click', function () {
        selectDojo(dojo.id, { scrollList: true, panMap: false, keepOpen: true });
      });
      marker.addTo(markerLayer);
      markersById.set(dojo.id, { marker: marker, index: i });
    });
  }

  // ---------------------------------------------------------------------------
  // Dojos data, filtering & live OSM补完
  // ---------------------------------------------------------------------------
  function richnessScore(d) {
    let score = 0;
    if (d.source === 'official') score += 4;
    if (d.url) score += 3;
    if (d.address) score += 2;
    if (d.hours) score += 2;
    if (d.phone) score += 1;
    if (d.description) score += 2;
    if (d.trial) score += 1;
    if (d.beginner) score += 1;
    return score;
  }

  function normalizeDojo(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const lat = Number(raw.lat);
    const lng = Number(raw.lng);
    if (!isValidLatLng(lat, lng) || !raw.name) return null;
    const srcId = String(raw.source || 'osm');
    const srcName = String(raw.sourceName || (SOURCE_BY_ID[srcId] ? SOURCE_BY_ID[srcId].name : 'OpenStreetMap'));
    const catsRaw = Array.isArray(raw.categories) && raw.categories.length > 0
      ? raw.categories.map(String)
      : [String(raw.category || 'その他武道・道場')];
    const cats = Array.from(new Set(catsRaw));
    const url = /^https?:\/\//.test(raw.url || '') ? raw.url : '';
    const osmUrl = /^https?:\/\//.test(raw.osmUrl || '') ? raw.osmUrl : '';
    const d = {
      id: String(raw.id || raw.name + '-' + lat.toFixed(4) + '-' + lng.toFixed(4)),
      source: srcId,
      sourceName: srcName,
      name: String(raw.name).trim(),
      category: String(raw.category || cats[0] || 'その他武道・道場'),
      categories: cats,
      area: String(raw.area || ''),
      address: String(raw.address || ''),
      lat: lat,
      lng: lng,
      hours: String(raw.hours || ''),
      phone: String(raw.phone || ''),
      trial: Boolean(raw.trial),
      beginner: Boolean(raw.beginner),
      women: Boolean(raw.women),
      kids: Boolean(raw.kids),
      description: String(raw.description || ''),
      url: url,
      osmUrl: osmUrl,
    };
    d.searchBlob = [d.name, d.area, d.address, d.categories.join(' '), d.description].join(' ').toLowerCase();
    d.richness = richnessScore(d);
    return d;
  }

  async function loadDojos() {
    try {
      const res = await fetch(DOJOS_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.dojos;
      state.updatedAt = data && data.updated ? String(data.updated) : null;
      state.sources = data && Array.isArray(data.sources) ? data.sources : [];
      state.dojos = (Array.isArray(list) ? list : []).map(normalizeDojo).filter(Boolean);
    } catch (_) {
      state.dojos = [];
      dom.resultCount.textContent = '道場・ジム情報を読み込めませんでした';
      return false;
    }
    return true;
  }

  function matchesConditions(d) {
    if (state.conds.trial && !d.trial) return false;
    if (state.conds.beginner && !d.beginner) return false;
    if (state.conds.women && !d.women) return false;
    if (state.conds.kids && !d.kids) return false;
    if (state.conds.hasUrl && !d.url) return false;
    return true;
  }

  function matchesCategory(d) {
    if (state.category === 'all') return true;
    return d.categories.includes(state.category) || d.category === state.category;
  }

  function matchesKeyword(d) {
    const q = state.keyword.trim().toLowerCase();
    if (!q) return true;
    const tokens = q.split(/[\s　]+/).filter(Boolean);
    return tokens.every(function (t) {
      return d.searchBlob.includes(t);
    });
  }

  function computeResults(opts) {
    const ignoreSource = Boolean(opts && opts.ignoreSource);
    const out = [];
    for (const d of state.dojos) {
      if (!matchesCategory(d)) continue;
      if (!ignoreSource && state.source !== 'all' && d.source !== state.source) continue;
      if (!matchesConditions(d)) continue;
      if (!matchesKeyword(d)) continue;
      const dist = distanceKm(state.center, d);
      if (dist > state.radiusKm) continue;
      out.push({ dojo: d, distance: dist });
    }
    out.sort(function (a, b) {
      if (state.sort === 'richness') {
        return b.dojo.richness - a.dojo.richness || a.distance - b.distance;
      }
      if (state.sort === 'name') {
        return a.dojo.name.localeCompare(b.dojo.name, 'ja') || a.distance - b.distance;
      }
      return a.distance - b.distance || b.dojo.richness - a.dojo.richness;
    });
    return out;
  }

  function nearestOutside() {
    let best = null;
    for (const d of state.dojos) {
      if (!matchesCategory(d)) continue;
      if (state.source !== 'all' && d.source !== state.source) continue;
      if (!matchesConditions(d)) continue;
      if (!matchesKeyword(d)) continue;
      const dist = distanceKm(state.center, d);
      if (dist > state.radiusKm && (!best || dist < best.distance)) {
        best = { dojo: d, distance: dist };
      }
    }
    return best;
  }

  function countBySource() {
    const counts = {};
    for (const d of state.dojos) {
      if (!d.source) continue;
      counts[d.source] = (counts[d.source] || 0) + 1;
    }
    return counts;
  }

  // On-demand browser-side live Overpass search around current map center
  function classifyLiveTags(tags, name) {
    const sport = String(tags.sport || '').toLowerCase();
    const text = (name + ' ' + String(tags.description || '') + ' ' + String(tags['name:en'] || '')).toLowerCase();
    const cats = [];
    function add(c) {
      if (!cats.includes(c)) cats.push(c);
    }
    if (/kickboxing|shoot_boxing/.test(sport) || /キックボクシング|キック|k-1|シュートボクシング|ファイトフィット|トイカツ/.test(text)) add('キックボクシング');
    if (/muay/.test(sport) || /ムエタイ|muay/.test(text)) add('ムエタイ');
    const noKick = text.replace(/キックボクシング|シュートボクシング|kickboxing/g, '');
    if (/(^|;)boxing(;|$)/.test(sport) || /ボクシング|拳闘|\bboxing\b/.test(noKick)) add('ボクシング');
    if (/mma|mixed_martial_arts/.test(sport) || /総合格闘技|\bmma\b|修斗|パンクラス|パラエストラ|リバーサルジム/.test(text)) add('MMA・総合格闘技');
    if (/bjj|jiu-?jitsu|jujitsu/.test(sport) || /ブラジリアン柔術|柔術|\bbjj\b|トライフォース|カルペディエム/.test(text)) add('ブラジリアン柔術');
    if (/karate/.test(sport) || /空手|極真|新極真|正道会館/.test(text)) add('空手');
    if (/judo/.test(sport) || /柔道|講道館/.test(text)) add('柔道');
    if (/aikido/.test(sport) || /合気道|合氣道|合気会/.test(text)) add('合気道');
    if (/kendo|iaido|naginata/.test(sport) || /剣道|居合|薙刀/.test(text)) add('剣道・居合道');
    if (/wrestling|sambo|grappling/.test(sport) || /レスリング|グラップリング|サンボ/.test(text)) add('レスリング');
    if (/taekwondo|kung_fu|wushu|shorinji_kempo|capoeira/.test(sport) || /テコンドー|少林寺拳法|中国武術|カンフー|カポエイラ|太極拳/.test(text)) add('テコンドー・中国武術');
    if (cats.length === 0) add('その他武道・道場');
    return cats;
  }

  async function liveSearchOsm() {
    if (state.isLiveLoading) return;
    state.isLiveLoading = true;
    if (dom.liveOsmBtn) {
      dom.liveOsmBtn.disabled = true;
      dom.liveOsmBtn.textContent = '取得中…';
    }
    const radiusM = Math.min(Math.max(state.radiusKm, 2), 15) * 1000;
    const around = 'around:' + radiusM + ',' + state.center.lat.toFixed(5) + ',' + state.center.lng.toFixed(5);
    const exactSports = [
      'martial_arts', 'karate', 'judo', 'boxing', 'kickboxing', 'bjj', 'brazilian_jiu-jitsu',
      'jiu-jitsu', 'mma', 'mixed_martial_arts', 'aikido', 'kendo', 'muay_thai', 'wrestling',
      'taekwondo', 'kung_fu', 'shorinji_kempo', 'capoeira', 'sambo', 'iaido', 'naginata',
    ];
    const nameRe = 'ボクシング|キック|ムエタイ|総合格闘技|格闘技|MMA|柔術|BJJ|空手|極真|柔道|合気道|剣道|居合|少林寺拳法|テコンドー|レスリング|武道館|ファイトフィット|トイカツ|パラエストラ|トライフォース|K-1ジム';
    const clauses = ['nwr["amenity"="dojo"](' + around + ');'].concat(
      exactSports.map(function (sp) { return 'nwr["sport"="' + sp + '"](' + around + ');'; }),
      ['nwr["leisure"="fitness_centre"]["name"~"' + nameRe + '"](' + around + ');']
    );
    const query = '[out:json][timeout:20];(' + clauses.join('') + ');out center tags;';

    const schoolRe = /(小学校|中学校|高等学校|高校|中学|大学|短大|専門学校|高専|警察学校|自衛隊)/;
    const junkRe = /(ラーメン|焼肉|居酒屋|食堂|将棋|囲碁|麻雀|ゴルフ|書道|そろばん|学習塾|整体|整骨|弓道)/;

    let payload = null;
    for (let i = 0; i < OVERPASS_ENDPOINTS.length; i += 1) {
      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = controller ? window.setTimeout(function () { controller.abort(); }, 25000) : null;
      try {
        const res = await fetch(OVERPASS_ENDPOINTS[i], {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', Accept: 'application/json' },
          body: 'data=' + encodeURIComponent(query),
          signal: controller ? controller.signal : undefined,
        });
        if (res.ok) {
          payload = await res.json();
          if (timer !== null) window.clearTimeout(timer);
          break;
        }
      } catch (_) {
        // try next endpoint
      } finally {
        if (timer !== null) window.clearTimeout(timer);
      }
    }

    state.isLiveLoading = false;
    if (dom.liveOsmBtn) {
      dom.liveOsmBtn.disabled = false;
      dom.liveOsmBtn.textContent = '周辺をライブ検索';
    }

    if (!payload || !Array.isArray(payload.elements)) {
      showToast('OpenStreetMap からのライブ取得に失敗しました。時間をおいてお試しください');
      return;
    }

    const existingIds = new Set(state.dojos.map(function (d) { return d.id; }));
    let added = 0;
    const pref = nearestPrefecture(state.center);

    payload.elements.forEach(function (item) {
      const tags = item.tags || {};
      const name = String(tags['name:ja'] || tags.name || tags['name:en'] || '').trim();
      if (!name || name.length < 2 || schoolRe.test(name)) return;
      if (tags.access === 'private' || tags.amenity === 'school' || tags.amenity === 'university') return;
      if (junkRe.test(name) && !tags.sport) return;
      const lat = item.lat != null ? item.lat : (item.center && item.center.lat);
      const lng = item.lon != null ? item.lon : (item.center && item.center.lon);
      if (!isValidLatLng(Number(lat), Number(lng))) return;
      const osmId = 'osm-' + String(item.type || 'n')[0] + item.id;
      if (existingIds.has(osmId)) return;
      // Also avoid adding if very close to an existing dojo with similar name
      const dup = state.dojos.some(function (ex) {
        return distanceKm(ex, { lat: Number(lat), lng: Number(lng) }) < 0.12 &&
          (ex.name.includes(name) || name.includes(ex.name));
      });
      if (dup) return;

      const cats = classifyLiveTags(tags, name);
      const rawUrl = tags.website || tags['contact:website'] || tags.url || '';
      const url = /^https?:\/\//.test(rawUrl) ? rawUrl : (rawUrl && /\./.test(rawUrl) ? 'https://' + rawUrl : '');
      const address = tags['addr:full'] || [tags['addr:province'], tags['addr:city'], tags['addr:suburb'], tags['addr:housenumber']].filter(Boolean).join('');
      const areaCity = tags['addr:city'] || tags['addr:suburb'] || '';
      const area = areaCity ? pref.short + '・' + areaCity : pref.short;
      const dojo = normalizeDojo({
        id: osmId,
        source: 'live',
        sourceName: 'OSMライブ検索',
        name: name,
        category: cats[0],
        categories: cats,
        area: area,
        address: address,
        lat: Number(lat),
        lng: Number(lng),
        hours: tags.opening_hours || '',
        phone: tags.phone || tags['contact:phone'] || '',
        trial: /体験|見学/.test(name + ' ' + (tags.description || '')),
        beginner: /初心者|未経験|フィットネス|教室/.test(name + ' ' + (tags.description || '')),
        women: /女性|レディース/.test(name + ' ' + (tags.description || '')),
        kids: /キッズ|少年|子供|子ども|空手|柔道|剣道/.test(name + ' ' + (tags.description || '')),
        description: tags['description:ja'] || tags.description || '',
        url: url,
        osmUrl: 'https://www.openstreetmap.org/' + item.type + '/' + item.id,
      });
      if (dojo) {
        state.dojos.push(dojo);
        existingIds.add(osmId);
        added += 1;
      }
    });

    if (added > 0) {
      renderCategoryChips();
      renderSourceFilter();
      render();
      showToast('周辺から新たに ' + added + ' 件の道場・ジムを取得しました');
    } else {
      showToast('半径' + Math.round(radiusM / 1000) + 'km以内の最新データはすでに表示済みです');
    }
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------
  function renderCategoryChips() {
    const present = new Set();
    state.dojos.forEach(function (d) {
      d.categories.forEach(function (c) { present.add(c); });
    });
    const cats = CATEGORY_ORDER.filter(function (c) { return present.has(c); });
    present.forEach(function (c) {
      if (!cats.includes(c)) cats.push(c);
    });
    if (state.category !== 'all' && !cats.includes(state.category)) state.category = 'all';
    dom.categoryChips.textContent = '';
    ['all'].concat(cats).forEach(function (cat) {
      const btn = el('button', 'chip', cat === 'all' ? 'すべて' : cat);
      btn.type = 'button';
      btn.dataset.cat = cat;
      btn.setAttribute('aria-pressed', String(state.category === cat));
      dom.categoryChips.appendChild(btn);
    });
  }

  function renderQuickFilterUi() {
    const active = activeCondKeys();
    if (dom.quickFilterBox) dom.quickFilterBox.classList.toggle('is-active', active.length > 0);
    if (dom.quickClearBtn) dom.quickClearBtn.hidden = active.length === 0;
    if (dom.quickFilterChips) {
      dom.quickFilterChips.querySelectorAll('[data-cond]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(Boolean(state.conds[b.dataset.cond])));
      });
    }
  }

  function renderSourceFilter() {
    if (!dom.sourceFilter) return;
    const counts = countBySource();
    const activeIds = Object.keys(counts).sort(function (a, b) {
      return counts[b] - counts[a];
    });
    if (state.source !== 'all' && !activeIds.includes(state.source)) {
      state.source = 'all';
    }
    dom.sourceFilter.textContent = '';
    const allOpt = el('option', '', 'すべての情報源（全' + state.dojos.length.toLocaleString('ja-JP') + '件）');
    allOpt.value = 'all';
    dom.sourceFilter.appendChild(allOpt);
    activeIds.forEach(function (sid) {
      const meta = SOURCE_BY_ID[sid];
      const name = sid === 'live' ? 'OSMライブ検索' : (meta ? meta.name : sid);
      const opt = el('option', '', name + '（' + counts[sid].toLocaleString('ja-JP') + '件）');
      opt.value = sid;
      dom.sourceFilter.appendChild(opt);
    });
    dom.sourceFilter.value = state.source;
  }

  function renderSourcesBar() {
    if (!dom.sourcesBar || !dom.sourcesMeta) return;
    const total = state.dojos.length;
    const updatedText = formatUpdatedDate(state.updatedAt);
    const parts = ['全国 ' + total.toLocaleString('ja-JP') + ' 件の道場・ジムを収録'];
    if (updatedText) parts.push(updatedText);
    dom.sourcesMeta.textContent = parts.join('・');
    dom.sourcesBar.hidden = false;
  }

  function renderPortalHub() {
    if (!dom.portalHub) return;
    const pref = nearestPrefecture(state.center);
    const externalSources = DOJO_SOURCES.filter(function (s) { return !s.aggregated; });
    dom.portalHub.textContent = '';

    const head = el('div', 'portal-hub-head');
    head.appendChild(el('h2', 'portal-hub-title', pref.full + '周辺を他の情報源・連盟で探す'));
    const allBtn = el('button', 'sources-bar-btn', '全' + DOJO_SOURCES.length + 'サイト一覧');
    allBtn.type = 'button';
    allBtn.addEventListener('click', function () {
      openDialog('sources', allBtn);
    });
    head.appendChild(allBtn);
    dom.portalHub.appendChild(head);

    dom.portalHub.appendChild(
      el(
        'p',
        'portal-hub-sub',
        '地図上の掲載データに加え、Googleマップの口コミ検索や各競技連盟の公式道場検索へ直接移動できます。'
      )
    );

    const grid = el('div', 'portal-hub-grid');
    externalSources.slice(0, 8).forEach(function (src) {
      const a = el('a', 'portal-link-card');
      a.href = src.urlFor(pref, state.category, state.center);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.appendChild(el('span', 'portal-link-name', src.name + ' ↗'));
      a.appendChild(el('span', 'portal-link-desc', src.desc));
      grid.appendChild(a);
    });
    dom.portalHub.appendChild(grid);
    dom.portalHub.hidden = false;
  }

  function renderRadiusUi() {
    dom.radiusRange.value = String(state.radiusKm);
    dom.radiusOut.textContent = state.radiusKm + ' km';
    dom.radiusPresets.querySelectorAll('[data-r]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.r) === state.radiusKm));
    });
  }

  function buildCard(item, index) {
    const dojo = item.dojo;
    const isSelected = dojo.id === state.selectedId;
    const li = el('li', 'event-card' + (isSelected ? ' is-selected' : ''));
    li.dataset.id = dojo.id;
    li.tabIndex = 0;
    li.setAttribute('aria-label', dojo.name);
    li.setAttribute('aria-expanded', String(isSelected));

    const badgeMeta = SPORT_BADGE_META[dojo.category] || { main: '道場', sub: 'DOJO' };
    const badge = el('div', 'sport-badge');
    badge.dataset.cat = dojo.category;
    badge.appendChild(el('span', 'sport-badge-main', badgeMeta.main));
    badge.appendChild(el('span', 'sport-badge-sub', badgeMeta.sub));
    li.appendChild(badge);

    const main = el('div', 'event-main');
    const top = el('div', 'event-meta-top');
    top.appendChild(el('span', 'distance-tag', (index + 1) + '. ' + formatDistance(item.distance)));
    const walk = formatWalkTime(item.distance);
    if (walk) top.appendChild(el('span', 'walk-tag', walk));
    dojo.categories.slice(0, 3).forEach(function (cat) {
      top.appendChild(el('span', 'cat-tag', cat));
    });
    if (dojo.sourceName) {
      const srcTag = el('span', 'source-tag', dojo.sourceName);
      if (dojo.source) srcTag.dataset.src = dojo.source;
      top.appendChild(srcTag);
    }
    main.appendChild(top);
    main.appendChild(el('h2', 'event-title', dojo.name));

    const facts = el('ul', 'event-facts');
    function fact(k, v) {
      const row = el('li');
      row.appendChild(el('span', 'k', k));
      row.appendChild(el('span', '', v));
      facts.appendChild(row);
    }
    if (dojo.categories.length > 1) {
      fact('種目', dojo.categories.join(' / '));
    }
    const placeText = dojo.address || dojo.area;
    if (placeText) fact('場所', placeText);
    if (dojo.hours) fact('営業', dojo.hours);
    if (dojo.phone) fact('電話', dojo.phone);
    if (facts.children.length > 0) main.appendChild(facts);

    const condPills = [];
    if (dojo.trial) condPills.push('体験あり');
    if (dojo.beginner) condPills.push('初心者歓迎');
    if (dojo.women) condPills.push('女性向け');
    if (dojo.kids) condPills.push('キッズOK');
    if (condPills.length > 0) {
      const tagRow = el('div', 'cond-tags');
      condPills.forEach(function (lbl) {
        tagRow.appendChild(el('span', 'cond-pill', lbl));
      });
      main.appendChild(tagRow);
    }

    if (dojo.description) main.appendChild(el('p', 'event-desc', dojo.description));

    const actions = el('div', 'event-actions');
    if (dojo.url) {
      const siteBtn = el('a', 'btn btn-primary btn-sm', '公式サイト ↗');
      siteBtn.href = dojo.url;
      siteBtn.target = '_blank';
      siteBtn.rel = 'noopener noreferrer';
      actions.appendChild(siteBtn);
    }
    const gmapBtn = el('a', dojo.url ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm', 'Googleマップで見る ↗');
    gmapBtn.href = googleMapsPlaceUrl(dojo);
    gmapBtn.target = '_blank';
    gmapBtn.rel = 'noopener noreferrer';
    actions.appendChild(gmapBtn);

    const dirBtn = el('a', 'btn btn-secondary btn-sm', '経路 ↗');
    dirBtn.href = googleMapsDirUrl(dojo);
    dirBtn.target = '_blank';
    dirBtn.rel = 'noopener noreferrer';
    actions.appendChild(dirBtn);

    main.appendChild(actions);
    li.appendChild(main);
    return li;
  }

  function render() {
    const results = computeResults();
    const shown = results.slice(0, state.visibleCount);

    dom.resultCount.textContent = '';
    dom.resultCount.appendChild(document.createTextNode('半径' + state.radiusKm + 'km以内に '));
    dom.resultCount.appendChild(el('strong', '', String(results.length)));
    dom.resultCount.appendChild(document.createTextNode(' 件'));
    if (state.category !== 'all') {
      dom.resultCount.appendChild(el('span', 'results-filter-badge', state.category));
    }

    if (state.selectedId && !shown.some(function (r) { return r.dojo.id === state.selectedId; })) {
      state.selectedId = null;
      if (map) map.closePopup();
    }

    dom.dojoList.textContent = '';
    if (results.length === 0) {
      const empty = el('li', 'empty-state');
      empty.appendChild(el('p', '', 'この条件では道場・ジムが見つかりませんでした。'));
      const near = nearestOutside();
      const emptyActions = el('div', 'empty-state-actions');

      const hasFilters =
        state.category !== 'all' ||
        state.source !== 'all' ||
        state.keyword.trim() !== '' ||
        activeCondKeys().length > 0;

      if (hasFilters) {
        const resetBtn = el('button', 'btn btn-secondary btn-sm', '絞り込みをすべて解除');
        resetBtn.type = 'button';
        resetBtn.addEventListener('click', function () {
          state.category = 'all';
          state.source = 'all';
          state.keyword = '';
          Object.keys(state.conds).forEach(function (k) { state.conds[k] = false; });
          state.visibleCount = PAGE_SIZE;
          if (dom.keywordInput) dom.keywordInput.value = '';
          if (dom.sourceFilter) dom.sourceFilter.value = 'all';
          updateUrl();
          render();
        });
        emptyActions.appendChild(resetBtn);
      }

      if (near) {
        const needed = Math.ceil(near.distance + 1);
        if (needed <= MAX_RADIUS_KM && needed > state.radiusKm) {
          const btn = el(
            'button',
            'btn btn-secondary btn-sm',
            '半径を' + needed + 'kmに広げる（最寄り ' + formatDistance(near.distance) + '）'
          );
          btn.type = 'button';
          btn.addEventListener('click', function () {
            setRadius(needed, { fit: true });
          });
          emptyActions.appendChild(btn);
        } else if (near.distance > MAX_RADIUS_KM) {
          const areaLabel = near.dojo.area || near.dojo.name;
          empty.appendChild(
            el(
              'p',
              'empty-state-sub',
              '最寄りの掲載道場は ' + areaLabel + '（約 ' + formatDistance(near.distance) + ' 先）です。'
            )
          );
          const moveBtn = el('button', 'btn btn-secondary btn-sm', areaLabel + ' を中心にする');
          moveBtn.type = 'button';
          moveBtn.addEventListener('click', function () {
            setCenter(near.dojo.lat, near.dojo.lng, areaLabel, { fit: true });
          });
          emptyActions.appendChild(moveBtn);
        }
      }

      const liveBtn = el('button', 'btn btn-secondary btn-sm', 'この周辺をOSMでライブ検索');
      liveBtn.type = 'button';
      liveBtn.addEventListener('click', function () {
        liveSearchOsm();
      });
      emptyActions.appendChild(liveBtn);

      const gmapsFallback = el('a', 'btn btn-primary btn-sm', 'Googleマップで周辺を直接検索 ↗');
      gmapsFallback.href = SOURCE_BY_ID.gmaps.urlFor(nearestPrefecture(state.center), state.category, state.center);
      gmapsFallback.target = '_blank';
      gmapsFallback.rel = 'noopener noreferrer';
      emptyActions.appendChild(gmapsFallback);

      empty.appendChild(emptyActions);
      dom.dojoList.appendChild(empty);
      if (dom.listMoreWrap) dom.listMoreWrap.hidden = true;
    } else {
      const frag = document.createDocumentFragment();
      shown.forEach(function (item, i) {
        frag.appendChild(buildCard(item, i));
      });
      dom.dojoList.appendChild(frag);
      if (dom.listMoreWrap && dom.listMoreBtn) {
        const remaining = results.length - shown.length;
        if (remaining > 0) {
          const nextBatch = Math.min(PAGE_SIZE, remaining);
          dom.listMoreBtn.textContent = 'さらに' + nextBatch + '件を表示（残り ' + remaining + '件）';
          dom.listMoreWrap.hidden = false;
        } else {
          dom.listMoreWrap.hidden = true;
        }
      }
    }

    if (dom.sampleNote) {
      dom.sampleNote.textContent =
        '※ OpenStreetMap の公開地図データおよび主要道場・ジムの公開情報をもとに掲載・定期更新しています。最新の営業時間・料金・体験予約・休館日は各公式サイトや Google マップでご確認ください。';
      dom.sampleNote.hidden = false;
    }

    renderSourcesBar();
    renderPortalHub();
    renderMarkers(shown);
    renderRadiusUi();
    renderQuickFilterUi();
    if (dom.sourceFilter) dom.sourceFilter.value = state.source;
    dom.categoryChips.querySelectorAll('[data-cat]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.cat === state.category));
    });
  }

  function selectDojo(id, opts) {
    cancelPendingFit();
    const prevId = state.selectedId;
    const nextId = prevId === id && !(opts && opts.keepOpen) ? null : id;
    state.selectedId = nextId;

    let selectedCard = null;
    dom.dojoList.querySelectorAll('.event-card').forEach(function (card) {
      const isSelected = card.dataset.id === state.selectedId;
      card.classList.toggle('is-selected', isSelected);
      card.setAttribute('aria-expanded', String(isSelected));
      if (isSelected) selectedCard = card;
    });

    if (prevId && prevId !== nextId) {
      updateMarkerSelected(markersById.get(prevId), false);
    }
    if (nextId) {
      updateMarkerSelected(markersById.get(nextId), true);
    }

    if (!state.selectedId) {
      if (map) map.closePopup();
      return;
    }

    const entry = markersById.get(state.selectedId);
    if (entry && opts && opts.panMap && map) {
      map.panTo(entry.marker.getLatLng(), { animate: false });
      entry.marker.openPopup();
    }
    if (opts && opts.scrollList && selectedCard) {
      selectedCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // ---------------------------------------------------------------------------
  // State changes
  // ---------------------------------------------------------------------------
  function savePrefs() {
    safeSet(
      PREFS_KEY,
      JSON.stringify({
        radiusKm: state.radiusKm,
        sort: state.sort,
      })
    );
  }

  function updateUrl() {
    const params = new URLSearchParams(window.location.search);
    params.set('lat', state.center.lat.toFixed(5));
    params.set('lng', state.center.lng.toFixed(5));
    params.set('r', String(state.radiusKm));
    if (state.category !== 'all') params.set('cat', state.category);
    else params.delete('cat');
    const conds = activeCondKeys();
    if (conds.length > 0) params.set('cond', conds.join(','));
    else params.delete('cond');
    if (state.keyword.trim()) params.set('q', state.keyword.trim());
    else params.delete('q');
    if (state.source !== 'all') params.set('src', state.source);
    else params.delete('src');
    if (state.sort !== 'distance') params.set('sort', state.sort);
    else params.delete('sort');
    params.delete('previewAd');
    try {
      window.history.replaceState(null, '', window.location.pathname + '?' + params.toString());
    } catch (_) {
      // ignore (e.g. file://)
    }
  }

  function setCenter(lat, lng, label, opts) {
    centerSeq += 1;
    cancelPendingFit();
    state.center = { lat: lat, lng: lng, label: label };
    state.visibleCount = PAGE_SIZE;
    dom.centerLabel.textContent = label;
    syncMapCenter();
    if (opts && opts.fit) fitToRadius();
    updateUrl();
    render();
  }

  function setRadius(r, opts) {
    state.radiusKm = clampRadius(r);
    state.visibleCount = PAGE_SIZE;
    syncMapCenter();
    if (opts && opts.fit) {
      cancelPendingFit();
      fitToRadius();
    }
    if (!(opts && opts.deferPersist)) {
      savePrefs();
      updateUrl();
    }
    render();
  }

  function locate(opts) {
    const silent = Boolean(opts && opts.silent);
    if (!('geolocation' in navigator)) {
      if (!silent) showToast('このブラウザは位置情報に対応していません');
      return;
    }
    const reqSeq = centerSeq;
    if (!silent) dom.locateBtn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        if (!silent) dom.locateBtn.disabled = false;
        if (silent && reqSeq !== centerSeq) return;
        setCenter(pos.coords.latitude, pos.coords.longitude, '現在地', { fit: true });
        if (!silent) showToast('現在地を中心にしました');
      },
      function (err) {
        if (!silent) dom.locateBtn.disabled = false;
        if (silent) return;
        if (err && err.code === 1) {
          showToast('位置情報の利用が許可されていません。地名検索か地図タップで指定してください');
        } else {
          showToast('現在地を取得できませんでした');
        }
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 5 * 60 * 1000 }
    );
  }

  async function geocode(query) {
    if (geocodeController) geocodeController.abort();
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    geocodeController = controller;
    const timer = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, GEOCODE_TIMEOUT_MS)
      : null;
    const url =
      GEOCODE_ENDPOINT +
      '?format=jsonv2&limit=1&countrycodes=jp&accept-language=ja&q=' +
      encodeURIComponent(query);
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller ? controller.signal : undefined,
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const list = await res.json();
      if (!Array.isArray(list) || list.length === 0) return null;
      const hit = list[0];
      const lat = Number(hit.lat);
      const lng = Number(hit.lon);
      if (!isValidLatLng(lat, lng)) return null;
      return { lat: lat, lng: lng, label: hit.name || query };
    } finally {
      if (timer !== null) window.clearTimeout(timer);
      if (geocodeController === controller) geocodeController = null;
    }
  }

  // ---------------------------------------------------------------------------
  // Dialogs (sources + ad popup + ad-free settings)
  // ---------------------------------------------------------------------------
  const dialogs = { sources: dom.dialogSources, license: dom.dialogLicense, ad: dom.dialogAdPopup };
  let activeDialogName = null;
  let dialogOpener = null;
  let pendingAdPopup = false;
  let currentAdIsPreview = false;
  let licenseMessage = null;

  function renderSourcesPanel() {
    const body = dom.sourcesBody;
    if (!body) return;
    body.textContent = '';
    const pref = nearestPrefecture(state.center);
    const totalCounts = countBySource();
    const inRadiusCounts = {};
    computeResults({ ignoreSource: true }).forEach(function (item) {
      const sid = item.dojo.source;
      if (sid) inRadiusCounts[sid] = (inRadiusCounts[sid] || 0) + 1;
    });

    const areaStrip = el('div', 'sources-modal-area');
    areaStrip.appendChild(el('span', '', '対象エリア：' + pref.full + '周辺（地図の中心に合わせて自動切替）'));
    const updated = formatUpdatedDate(state.updatedAt);
    if (updated) areaStrip.appendChild(el('span', 'source-dir-count', updated));
    body.appendChild(areaStrip);

    const sec1 = el('section', 'sources-section');
    const liveSources = DOJO_SOURCES.filter(function (s) { return s.aggregated; });
    sec1.appendChild(el('h3', 'sources-section-title', '地図・一覧に掲載中のデータソース（' + liveSources.length + 'ソース）'));
    sec1.appendChild(
      el(
        'p',
        'sources-section-desc',
        'OpenStreetMap の全国の道場・ジムデータと主要公式拠点を統合しています。ソース別の絞り込みも可能です。'
      )
    );
    const grid1 = el('div', 'sources-modal-grid');
    liveSources.forEach(function (src) {
      const card = el('div', 'source-dir-card');
      const top = el('div', 'source-dir-top');
      top.appendChild(el('span', 'source-dir-name', src.name));
      const nHere = inRadiusCounts[src.id] || 0;
      const nAll = totalCounts[src.id] || 0;
      const countText = nHere > 0 ? '範囲内 ' + nHere + '件 / 全国 ' + nAll + '件' : '全国 ' + nAll + '件';
      top.appendChild(el('span', 'source-dir-count', countText));
      card.appendChild(top);
      card.appendChild(el('p', 'source-dir-desc', src.desc));

      const acts = el('div', 'source-dir-actions');
      if (nAll > 0) {
        const isCurrent = state.source === src.id;
        const filterBtn = el(
          'button',
          'btn ' + (isCurrent ? 'btn-primary' : 'btn-secondary') + ' btn-sm',
          isCurrent ? '絞り込み解除' : 'この情報源で絞る'
        );
        filterBtn.type = 'button';
        filterBtn.addEventListener('click', function () {
          state.source = isCurrent ? 'all' : src.id;
          state.visibleCount = PAGE_SIZE;
          if (dom.sourceFilter) dom.sourceFilter.value = state.source;
          updateUrl();
          render();
          closeDialog();
          showToast(isCurrent ? '情報源の絞り込みを解除しました' : src.name + ' で絞り込みました');
        });
        acts.appendChild(filterBtn);
      }
      const siteLink = el('a', 'btn btn-secondary btn-sm', 'サイトを開く ↗');
      siteLink.href = src.urlFor(pref, state.category, state.center);
      siteLink.target = '_blank';
      siteLink.rel = 'noopener noreferrer';
      acts.appendChild(siteLink);
      card.appendChild(acts);
      grid1.appendChild(card);
    });
    sec1.appendChild(grid1);
    body.appendChild(sec1);

    const sec2 = el('section', 'sources-section');
    const extSources = DOJO_SOURCES.filter(function (s) { return !s.aggregated; });
    sec2.appendChild(el('h3', 'sources-section-title', 'さらに探せる外部ポータル・競技連盟（' + extSources.length + 'サイト）'));
    sec2.appendChild(
      el(
        'p',
        'sources-section-desc',
        pref.full + '周辺の口コミ検索や、各競技連盟の公式加盟道場リストへ直接移動して探せます。'
      )
    );
    const grid2 = el('div', 'sources-modal-grid');
    extSources.forEach(function (src) {
      const card = el('div', 'source-dir-card');
      const top = el('div', 'source-dir-top');
      top.appendChild(el('span', 'source-dir-name', src.name));
      card.appendChild(top);
      card.appendChild(el('p', 'source-dir-desc', src.desc));
      const acts = el('div', 'source-dir-actions');
      const siteLink = el('a', 'btn btn-primary btn-sm', '公式サイトで探す ↗');
      siteLink.href = src.urlFor(pref, state.category, state.center);
      siteLink.target = '_blank';
      siteLink.rel = 'noopener noreferrer';
      acts.appendChild(siteLink);
      card.appendChild(acts);
      grid2.appendChild(card);
    });
    sec2.appendChild(grid2);
    body.appendChild(sec2);
  }

  function getLicenseStatus() {
    if (licenseApi) return licenseApi.getStatus();
    return { plan: 'free', isAdFree: false, uid: null, verifiedAt: null, reason: null };
  }

  function focusFirst(dialogEl) {
    const title = dialogEl.querySelector('.modal-title');
    if (title) title.focus({ preventScroll: true });
  }

  function openDialog(name, opener) {
    const node = dialogs[name];
    if (!node) return;
    if (activeDialogName && activeDialogName !== name) {
      closeDialog({ restoreFocus: false, suppressPendingAd: true });
    }
    activeDialogName = name;
    dialogOpener = opener || document.activeElement;
    if (name === 'license') renderLicensePanel();
    if (name === 'sources') renderSourcesPanel();
    node.hidden = false;
    document.body.style.overflow = 'hidden';
    focusFirst(node);
  }

  function closeDialog(opts) {
    if (!activeDialogName) return;
    const closingName = activeDialogName;
    const restoreFocus = !opts || opts.restoreFocus !== false;
    dialogs[closingName].hidden = true;
    activeDialogName = null;
    document.body.style.overflow = '';
    const opener = dialogOpener;
    dialogOpener = null;

    if (closingName === 'ad') {
      const wasPreview = currentAdIsPreview;
      currentAdIsPreview = false;
      if (!wasPreview && licenseApi) licenseApi.recordAdDismissed();
    }
    if (closingName === 'license') licenseMessage = null;

    if (restoreFocus && opener && document.contains(opener) && opener.offsetParent !== null) {
      opener.focus({ preventScroll: true });
    }

    if (closingName !== 'ad' && pendingAdPopup && !(opts && opts.suppressPendingAd)) {
      pendingAdPopup = false;
      if (!getLicenseStatus().isAdFree) showAdPopupDialog({ preview: false });
    }
  }

  function isTyping() {
    const a = document.activeElement;
    return Boolean(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.type !== 'range');
  }

  function showAdPopupDialog(options) {
    const preview = Boolean(options && options.preview);
    const manual = Boolean(options && options.manual);
    if (!preview && !manual && getLicenseStatus().isAdFree) return;

    if (!preview && !manual && isTyping()) {
      pendingAdPopup = true;
      return;
    }
    if (activeDialogName && activeDialogName !== 'ad') {
      if (preview || manual) {
        closeDialog({ restoreFocus: false, suppressPendingAd: true });
      } else {
        pendingAdPopup = true;
        return;
      }
    }
    if (activeDialogName === 'ad') return;

    currentAdIsPreview = preview;
    dom.adPopupDismissBtn.textContent = preview ? '閉じる（プレビュー）' : '閉じる（次は30分後）';
    openDialog('ad', (options && options.openerEl) || document.activeElement);
    if (!preview && licenseApi && typeof licenseApi.recordAdShown === 'function') {
      licenseApi.recordAdShown();
    }
  }

  function showPendingAdIfAny() {
    if (!pendingAdPopup || activeDialogName || isTyping()) return;
    pendingAdPopup = false;
    if (!getLicenseStatus().isAdFree) {
      window.setTimeout(function () {
        showAdPopupDialog({ preview: false });
      }, 0);
    }
  }

  function formatDateTime(ms) {
    const d = new Date(ms);
    return d.getFullYear() + '/' + pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) + ' ' + formatLocalTime(d);
  }

  function applyLicenseUi() {
    const lic = getLicenseStatus();
    dom.headerAdBtns.forEach(function (btn) {
      btn.hidden = lic.isAdFree;
    });
    if (dom.inlineSponsorCard) {
      dom.inlineSponsorCard.hidden = lic.isAdFree;
    }
    if (dom.footerHisatorLink) {
      dom.footerHisatorLink.hidden = lic.isAdFree;
    }
    const footerBtn = document.getElementById('footer-license-btn');
    if (footerBtn) {
      footerBtn.textContent = lic.isAdFree ? 'Hisator ' + lic.plan.toUpperCase() + '（広告非表示）' : '広告非表示';
    }
    if (lic.isAdFree && activeDialogName === 'ad') {
      pendingAdPopup = false;
      closeDialog({ restoreFocus: false, suppressPendingAd: true });
    }
    if (activeDialogName === 'license') renderLicensePanel();
  }

  function renderLicensePanel() {
    const body = dom.licenseBody;
    body.textContent = '';
    const lic = getLicenseStatus();

    const feedbackP = el('p', 'auth-message');
    feedbackP.hidden = true;
    function setMessage(kind, text) {
      licenseMessage = { kind: kind, text: text };
      feedbackP.className = 'auth-message ' + (kind === 'error' ? 'is-error' : 'is-success');
      feedbackP.textContent = text;
      feedbackP.hidden = false;
    }
    if (licenseMessage) setMessage(licenseMessage.kind, licenseMessage.text);

    const statusBox = el('div', 'license-status-card' + (lic.isAdFree ? ' is-pro' : ''));
    const head = el('div', 'license-status-head');
    head.appendChild(
      el(
        'span',
        'license-plan-badge',
        lic.isAdFree ? '✓ HisatorNotebook ' + lic.plan.toUpperCase() + ' で広告非表示中' : '広告あり'
      )
    );
    if (lic.uid) {
      const clearBtn = el('button', 'btn btn-danger btn-sm', '登録を解除');
      clearBtn.type = 'button';
      clearBtn.addEventListener('click', function () {
        licenseMessage = null;
        if (licenseApi) licenseApi.clearUid();
      });
      head.appendChild(clearBtn);
    }
    statusBox.appendChild(head);

    let descText;
    if (lic.isAdFree) {
      descText = 'HisatorNotebook ' + lic.plan.toUpperCase() + ' の利用者 ID で広告を非表示にしています。画面中央の広告・ページ内PR・ヘッダーの広告ボタンは表示されません。';
    } else if (lic.reason === 'lapsed') {
      descText = '登録した利用者 ID をログイン済みのアカウントとして確認できなくなったため、広告表示に戻りました。';
    } else if (lic.reason === 'unverified') {
      descText = 'しばらく利用者 ID を確認できていないため、広告表示に戻っています。インターネットに接続すると自動で再確認します。';
    } else {
      descText = 'HisatorNotebook に Google アカウントでログインしている方は、Free プランでも利用者 ID (UID) を入力すると広告が非表示になります。';
    }
    statusBox.appendChild(el('p', 'license-status-desc', descText));

    const metaList = el('ul', 'license-meta-list');
    if (lic.uid) metaList.appendChild(el('li', '', '登録中の利用者 ID：' + lic.uid));
    if (lic.isAdFree && lic.verifiedAt) metaList.appendChild(el('li', '', '最終確認：' + formatDateTime(lic.verifiedAt)));
    if (!lic.isAdFree && licenseApi) {
      const nextAt = licenseApi.getNextAdAt();
      if (nextAt) {
        const mins = Math.max(0, Math.ceil((nextAt - Date.now()) / 60000));
        metaList.appendChild(
          el(
            'li',
            '',
            mins === 0
              ? '次回の広告：間もなく画面中央に表示されます（30分に1回）'
              : '次回の広告まで：約 ' + mins + ' 分（30分に1回、画面中央に表示）'
          )
        );
      }
    }
    if (metaList.children.length > 0) statusBox.appendChild(metaList);

    if (!lic.isAdFree && licenseApi) {
      const previewWrap = el('div');
      previewWrap.style.marginTop = '10px';
      const previewBtn = el('button', 'btn btn-secondary btn-sm', '画面中央の広告をプレビュー');
      previewBtn.type = 'button';
      previewBtn.addEventListener('click', function () {
        licenseApi.triggerAdPreview();
      });
      previewWrap.appendChild(previewBtn);
      statusBox.appendChild(previewWrap);
    }
    body.appendChild(statusBox);

    if (lic.isAdFree) {
      body.appendChild(feedbackP);
      return;
    }

    const form = el('form', 'auth-form');
    form.noValidate = true;
    const field = el('div', 'form-field');
    const label = el('label', 'form-label', 'HisatorNotebook の利用者 ID (UID)');
    label.htmlFor = 'adfree-uid-input';
    const input = el('input', 'form-input');
    input.id = 'adfree-uid-input';
    input.type = 'text';
    input.maxLength = 160;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'off');
    input.placeholder = '利用者 ID を貼り付け';
    if (lic.uid) input.value = lic.uid;
    field.appendChild(label);
    field.appendChild(input);
    field.appendChild(
      el('span', 'field-hint', 'HisatorNotebook の設定 →「Google アカウント」にある「利用者 ID (UID)」をコピーして貼り付けてください。')
    );

    const verifyBtn = el('button', 'btn btn-primary', '確認して広告を非表示にする');
    verifyBtn.type = 'submit';

    form.appendChild(field);
    form.appendChild(feedbackP);
    form.appendChild(verifyBtn);

    const errorText = {
      empty: '利用者 ID (UID) を入力してください。',
      format: '利用者 ID の形式が正しくありません。HisatorNotebook からコピーした ID をそのまま貼り付けてください。',
      'not-pro': 'この利用者 ID はログイン済みのアカウントではありません。HisatorNotebook の設定 →「Google アカウント」でログインしてから、そこに表示される利用者 ID を入力してください。',
      'rate-limit': '確認の回数が多すぎます。1分ほど待ってから再度お試しください。',
      storage: 'ブラウザの保存領域が利用できないため、登録できません。',
      network: '確認できませんでした。インターネット接続を確認して、しばらくしてから再度お試しください。',
    };

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!licenseApi) {
        setMessage('error', errorText.network);
        return;
      }
      verifyBtn.disabled = true;
      verifyBtn.textContent = '確認中...';
      const res = await licenseApi.applyUid(input.value);
      verifyBtn.disabled = false;
      verifyBtn.textContent = '確認して広告を非表示にする';
      if (!res.ok) {
        setMessage('error', errorText[res.reason] || errorText.network);
        return;
      }
      licenseMessage = {
        kind: 'success',
        text: 'HisatorNotebook ' + res.status.plan.toUpperCase() + ' を確認しました！広告を非表示にしました。',
      };
      if (activeDialogName === 'license') renderLicensePanel();
    });
    body.appendChild(form);
  }

  // ---------------------------------------------------------------------------
  // Visitor counter (footer) — Abacus Counting API (1 browser = 1 count / day)
  // ---------------------------------------------------------------------------
  let visitorCount = null;

  function renderVisitorCount() {
    if (!dom.footerVisitors || !dom.footerVisitorsCount) return;
    if (visitorCount === null) {
      dom.footerVisitors.hidden = true;
      return;
    }
    let text;
    try {
      text = visitorCount.toLocaleString('ja-JP');
    } catch (_) {
      text = String(visitorCount);
    }
    dom.footerVisitorsCount.textContent = text;
    dom.footerVisitors.setAttribute('aria-label', '累計来客数 ' + text + '人');
    dom.footerVisitors.hidden = false;
  }

  function fetchVisitorApi(action) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller
      ? window.setTimeout(function () {
          controller.abort();
        }, 8000)
      : null;
    const url = VISITOR_API + '/' + action + '/' + VISITOR_COUNTER;
    return window
      .fetch(url, { cache: 'no-store', credentials: 'omit', signal: controller ? controller.signal : undefined })
      .then(function (res) {
        if (res.status === 404 && action === 'get') return { notFound: true };
        return res.ok ? res.json().catch(function () { return null; }) : null;
      })
      .finally(function () {
        if (timer !== null) window.clearTimeout(timer);
      });
  }

  function loadVisitorCount() {
    if (!dom.footerVisitors || typeof window.fetch !== 'function') return;

    const cached = Number(safeGet(VISITOR_CACHE_KEY));
    if (Number.isFinite(cached) && cached > 0) {
      visitorCount = Math.floor(cached);
      renderVisitorCount();
    }

    const now = new Date();
    const today = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
    const lastDay = safeGet(VISITOR_DAY_KEY);
    const alreadyCounted = lastDay === today;

    if (!/^https?:$/.test(window.location.protocol)) {
      visitorCount = cached > 0 ? Math.floor(cached) : 1;
      renderVisitorCount();
      return;
    }

    const isLocalHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    const firstAction = (alreadyCounted || isLocalHost) ? 'get' : 'hit';

    fetchVisitorApi(firstAction)
      .then(function (data) {
        if (data && data.notFound && !isLocalHost) {
          return fetchVisitorApi('hit');
        }
        return data;
      })
      .then(function (data) {
        const raw = data ? (data.value !== undefined ? data.value : data.count) : undefined;
        const n = Number(raw);
        if (raw === undefined || raw === null || !Number.isFinite(n) || n < 0) {
          if (visitorCount === null) {
            visitorCount = Math.max(1, cached || 1);
            renderVisitorCount();
          }
          return;
        }
        if (!alreadyCounted && !isLocalHost) safeSet(VISITOR_DAY_KEY, today);
        visitorCount = Math.floor(n) + VISITOR_COUNT_OFFSET;
        safeSet(VISITOR_CACHE_KEY, String(visitorCount));
        renderVisitorCount();
      })
      .catch(function () {
        if (visitorCount === null) {
          visitorCount = Math.max(1, cached || 1);
          renderVisitorCount();
        }
      });
  }

  async function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // fallback below
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Events binding
  // ---------------------------------------------------------------------------
  function bindEvents() {
    let geocodeReqId = 0;
    dom.placeForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const q = dom.placeInput.value.trim();
      if (!q) return;
      const myReqId = ++geocodeReqId;
      const startSeq = centerSeq;
      const btn = dom.placeForm.querySelector('button');
      btn.disabled = true;
      try {
        const hit = await geocode(q);
        if (myReqId !== geocodeReqId) return;
        if (!hit) {
          showToast('「' + q + '」が見つかりませんでした');
        } else if (startSeq === centerSeq) {
          dom.placeInput.blur();
          setCenter(hit.lat, hit.lng, hit.label, { fit: true });
        }
      } catch (_) {
        if (myReqId !== geocodeReqId) return;
        showToast('地名検索に失敗しました。時間をおいて再度お試しください');
      } finally {
        if (myReqId === geocodeReqId) btn.disabled = false;
      }
    });

    dom.placeInput.addEventListener('blur', function () {
      window.setTimeout(showPendingAdIfAny, 300);
    });

    dom.locateBtn.addEventListener('click', function () {
      locate({ silent: false });
    });

    dom.radiusRange.addEventListener('input', function () {
      setRadius(dom.radiusRange.value, { deferPersist: true });
      cancelPendingFit();
      radiusFitTimer = window.setTimeout(function () {
        radiusFitTimer = null;
        fitToRadius();
      }, 250);
    });

    dom.radiusRange.addEventListener('change', function () {
      savePrefs();
      updateUrl();
    });

    dom.radiusPresets.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-r]');
      if (btn) setRadius(btn.dataset.r, { fit: true });
    });

    if (dom.quickFilterChips) {
      dom.quickFilterChips.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-cond]');
        if (!btn) return;
        const key = btn.dataset.cond;
        if (!(key in state.conds)) return;
        state.conds[key] = !state.conds[key];
        state.visibleCount = PAGE_SIZE;
        updateUrl();
        render();
      });
    }

    if (dom.quickClearBtn) {
      dom.quickClearBtn.addEventListener('click', function () {
        Object.keys(state.conds).forEach(function (k) { state.conds[k] = false; });
        state.visibleCount = PAGE_SIZE;
        updateUrl();
        render();
      });
    }

    dom.categoryChips.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-cat]');
      if (!btn) return;
      state.category = btn.dataset.cat;
      state.visibleCount = PAGE_SIZE;
      updateUrl();
      render();
    });

    if (dom.keywordInput) {
      dom.keywordInput.addEventListener('input', function () {
        state.keyword = dom.keywordInput.value;
        state.visibleCount = PAGE_SIZE;
        updateUrl();
        render();
      });
      dom.keywordInput.addEventListener('blur', function () {
        window.setTimeout(showPendingAdIfAny, 300);
      });
    }

    dom.sortSelect.addEventListener('change', function () {
      state.sort = dom.sortSelect.value;
      state.visibleCount = PAGE_SIZE;
      savePrefs();
      updateUrl();
      render();
    });

    if (dom.sourceFilter) {
      dom.sourceFilter.addEventListener('change', function () {
        state.source = dom.sourceFilter.value;
        state.visibleCount = PAGE_SIZE;
        updateUrl();
        render();
      });
    }

    if (dom.liveOsmBtn) {
      dom.liveOsmBtn.addEventListener('click', function () {
        liveSearchOsm();
      });
    }

    if (dom.listMoreBtn) {
      dom.listMoreBtn.addEventListener('click', function () {
        state.visibleCount += PAGE_SIZE;
        render();
      });
    }

    dom.dojoList.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      const card = e.target.closest('.event-card');
      if (card) selectDojo(card.dataset.id, { panMap: true });
    });

    dom.dojoList.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.event-card');
      if (!card || e.target !== card) return;
      e.preventDefault();
      selectDojo(card.dataset.id, { panMap: true });
    });

    dom.shareBtn.addEventListener('click', async function () {
      updateUrl();
      const url = window.location.href;
      const catText = state.category !== 'all' ? '（' + state.category + '）' : '';
      if (navigator.share) {
        try {
          await navigator.share({ title: '格闘技レーダー', text: '半径' + state.radiusKm + 'kmの格闘技ジム・道場' + catText, url: url });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      const copied = await copyText(url);
      showToast(copied ? 'この条件のURLをコピーしました' : 'URLをコピーできませんでした');
    });

    // Dialogs
    document.querySelectorAll('[data-dialog-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeDialog();
      });
    });

    let overlayPointerDown = null;
    Object.keys(dialogs).forEach(function (name) {
      if (!dialogs[name]) return;
      dialogs[name].addEventListener('mousedown', function (e) {
        overlayPointerDown = e.target === dialogs[name] ? name : null;
      });
      dialogs[name].addEventListener('click', function (e) {
        if (e.target === dialogs[name] && overlayPointerDown === name) closeDialog();
        overlayPointerDown = null;
      });
    });

    document.addEventListener('keydown', function (e) {
      if (!activeDialogName) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDialog();
        return;
      }
      if (e.key === 'Tab') {
        const panel = dialogs[activeDialogName];
        const focusables = Array.from(
          panel.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')
        ).filter(function (node) {
          return node.offsetParent !== null;
        });
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !panel.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !panel.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    dom.sourcesOpeners.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openDialog('sources', btn);
      });
    });

    dom.licenseOpeners.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openDialog('license', btn);
      });
    });

    dom.headerAdBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        showAdPopupDialog({ manual: true, openerEl: btn });
      });
    });

    dom.adPopupLicenseBtn.addEventListener('click', function () {
      closeDialog({ restoreFocus: false, suppressPendingAd: true });
      openDialog('license', document.getElementById('footer-license-btn'));
    });
  }

  // ---------------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------------
  function readInitialState() {
    try {
      const prefs = JSON.parse(safeGet(PREFS_KEY) || 'null');
      if (prefs) {
        if (prefs.radiusKm) state.radiusKm = clampRadius(prefs.radiusKm);
        if (['distance', 'richness', 'name'].includes(prefs.sort)) state.sort = prefs.sort;
      }
    } catch (_) {
      // ignore broken prefs
    }
    const params = new URLSearchParams(window.location.search);
    const lat = parseFloat(params.get('lat'));
    const lng = parseFloat(params.get('lng'));
    const fromUrl = isValidLatLng(lat, lng);
    if (fromUrl) state.center = { lat: lat, lng: lng, label: '共有された地点' };
    if (params.get('r')) state.radiusKm = clampRadius(params.get('r'));
    if (params.get('cat')) state.category = params.get('cat');
    if (params.get('cond')) {
      params.get('cond').split(',').forEach(function (k) {
        if (k in state.conds) state.conds[k] = true;
      });
    }
    if (params.get('q')) state.keyword = params.get('q');
    if (params.get('src')) state.source = params.get('src');
    if (['distance', 'richness', 'name'].includes(params.get('sort'))) state.sort = params.get('sort');

    dom.sortSelect.value = state.sort;
    dom.centerLabel.textContent = state.center.label;
    if (dom.keywordInput) dom.keywordInput.value = state.keyword;
    return fromUrl;
  }

  async function init() {
    const centerFromUrl = readInitialState();
    initMap();
    syncMapCenter();
    fitToRadius();
    bindEvents();

    if (licenseApi) {
      licenseApi.setAdTriggerHandler(function (opts) {
        showAdPopupDialog(opts);
      });
      licenseApi.onChange(applyLicenseUi);
    }
    applyLicenseUi();
    loadVisitorCount();

    renderRadiusUi();
    renderQuickFilterUi();
    const ok = await loadDojos();
    if (ok) {
      renderCategoryChips();
      renderSourceFilter();
      render();
    } else {
      renderSourcesBar();
      renderPortalHub();
    }

    if (!centerFromUrl && navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then(function (p) {
          if (p.state === 'granted') locate({ silent: true });
        })
        .catch(function () {});
    }
  }

  init();
})();
