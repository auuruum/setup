// auuruum · setup — renders everything from CONFIG (config.js)
// Same look and motion as the portfolio: loader, pill nav, bento cards.

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const DEADLOCK_RANK_NAMES = [
    'Obscurus', 'Initiate', 'Seeker', 'Acolyte', 'Sentinel', 'Mystic',
    'Ritualist', 'Emissary', 'Oracle', 'Phantom', 'Ascendant', 'Eternus'
];

const BRAND_COLORS = {
    youtube: '#ff3b3b',
    twitch: '#a970ff',
    steam: '#66c0f4',
    faceit: '#ff5500',
    discord: '#5865f2'
};

const RANK_COLORS = {
    cs2: '#4e85bf',
    faceit: '#ff5500',
    valorant: '#ff4655',
    deadlock: '#9a7a4a'
};

// Static, trusted icon markup (never config data)
const ARROW_SVG = '<svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>';

// ---------- DOM helpers (config text never goes through innerHTML) ----------

function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
        if (value === undefined || value === null || value === false) return;
        if (key === 'className') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key === 'style') node.style.cssText = value;
        else node.setAttribute(key, value === true ? '' : value);
    });
    children.forEach(child => {
        if (child === null || child === undefined) return;
        node.append(child instanceof Node ? child : String(child));
    });
    return node;
}

function arrowIcon() {
    const t = document.createElement('template');
    t.innerHTML = ARROW_SVG;
    return t.content.firstChild;
}

function isImageSource(value) {
    return /^(https?:|data:|\/|\.)/i.test(value) || value.includes('/') ||
        /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i.test(value);
}

function media(source, alt, className) {
    if (isImageSource(source)) {
        return el('img', { src: source, alt, className, loading: 'lazy', decoding: 'async' });
    }
    return el('i', { className: `${source} ${className || ''}`.trim(), 'aria-hidden': 'true' });
}

function linkProps(url, props) {
    return url ? { ...props, href: url, target: '_blank', rel: 'noopener noreferrer' } : props;
}

function camelToTitle(key) {
    return key
        .replace(/([a-z\d])([A-Z])/g, '$1 $2')
        .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
        .replace(/^./, s => s.toUpperCase());
}

function formatValue(value) {
    if (value === true) return 'Yes';
    if (value === false) return 'No';
    return value;
}

function brandOf(social) {
    const text = `${social.name} ${social.icon} ${social.url}`.toLowerCase();
    return Object.keys(BRAND_COLORS).find(brand => text.includes(brand));
}

function titleCase(text) {
    return text.toLowerCase().replace(/(^|\s)\S/g, s => s.toUpperCase());
}

// ---------- Profile & hero ----------

function socialButton(social, primary) {
    const brand = brandOf(social);
    return el('a', linkProps(social.url, {
        className: `button ${primary ? 'primary' : 'ghost'} ${brand ? 'brand' : ''}`.trim(),
        style: brand ? `--brand:${BRAND_COLORS[brand]}` : null
    }), [media(social.icon, '', ''), social.name]);
}

function renderProfile() {
    const { profile, socials } = CONFIG;
    document.getElementById('username').textContent = profile.username.toLowerCase();
    document.getElementById('location').textContent = profile.location;
    document.getElementById('profileImage').src = profile.image;
    if (profile.flagImage) document.getElementById('profileFlag').src = profile.flagImage;

    const website = socials.find(s => /website|portfolio/i.test(s.name));
    if (website) document.getElementById('portfolioLink').href = website.url;

    const hero = document.getElementById('socialLinks');
    const contact = document.getElementById('contactLinks');
    hero.append(el('a', { className: 'button primary', href: '#settings' }, ['Copy my settings']));
    socials.forEach(social => {
        hero.append(socialButton(social, false));
        contact.append(socialButton(social, /website|portfolio/i.test(social.name)));
    });

    // Intro line built from the real config
    const game = CONFIG.games.find(g => g.settings.some(s => s.label === 'DPI'));
    const dpi = game?.settings.find(s => s.label === 'DPI')?.value;
    const monitor = CONFIG.gear.find(g => g.category === 'MONITOR');
    const hz = monitor && /(\d{3})\s*Hz/i.exec(monitor.name)?.[1];
    const intro = document.getElementById('introLine');
    const parts = [];
    if (dpi) parts.push(`${dpi} DPI`);
    if (hz) parts.push(`a ${hz} Hz panel`);
    parts.push(`${CONFIG.gear.length} pieces of gear`);
    intro.replaceChildren(
        `${parts.join(', ')} and `, el('em', { text: 'four games' }),
        ' worth of settings. Everything below is what I actually play with — pulled live where it can be.'
    );

    document.getElementById('year').textContent = new Date().getFullYear();
}

// ---------- Gear & specs ----------

// 12-column rows: 7+5, 4+4+4, 5+7, 4+4+4 …
const GEAR_SPANS = ['span-7', 'span-5', '', '', '', 'span-5', 'span-7', '', '', ''];

function itemCard(item, span) {
    return el(item.url ? 'a' : 'div', linkProps(item.url, { className: `card fade-in ${span}`.trim() }), [
        el('div', { className: 'card-bg', 'aria-hidden': 'true' }),
        el('div', { className: 'card-media' }, [media(item.image, item.name, '')]),
        el('div', { className: 'card-shade', 'aria-hidden': 'true' }),
        el('div', { className: 'card-copy' }, [
            el('span', { text: item.category }),
            el('h3', { text: item.name })
        ]),
        item.url ? el('b', { className: 'card-pill' }, ['View ', arrowIcon(), ' ', el('em', { text: titleCase(item.category) })]) : null
    ]);
}

function renderGear() {
    const grid = document.getElementById('gearGrid');
    CONFIG.gear.forEach((item, index) => grid.append(itemCard(item, GEAR_SPANS[index % GEAR_SPANS.length])));
    document.getElementById('gearCount').textContent = `${CONFIG.gear.length} items`;
}

function renderSpecs() {
    const grid = document.getElementById('specsGrid');
    CONFIG.specs.forEach(item => grid.append(itemCard(item, '')));
}

// ---------- Ranks ----------

function renderRanks() {
    const grid = document.getElementById('ranksGrid');
    CONFIG.ranks.forEach((rank, index) => {
        const color = rank.color || RANK_COLORS[rank.type] || '#89aacc';
        const logo = el('span', { className: 'rank-logo', id: `rank-logo-${index}`, 'aria-hidden': 'true', text: rank.game.slice(0, 2) });

        grid.append(el(rank.openProfileUrl ? 'a' : 'div', linkProps(rank.openProfileUrl, {
            className: 'card rank-card span-6 fade-in',
            id: `rank-card-${index}`,
            style: `--brand:${color}`
        }), [
            el('div', { className: 'card-bg', 'aria-hidden': 'true' }),
            logo,
            el('span', { className: 'rings', 'aria-hidden': 'true' }),
            el('div', { className: 'card-copy' }, [
                el('span', { text: `${rank.game} · ${rank.label}` }),
                el('h3', { className: 'rank-value loading', id: `rank-value-${index}`, text: 'Loading…' }),
                rank.peakRank ? el('p', { className: 'rank-meta', id: `rank-peak-${index}`, text: 'Peak · —' }) : null,
                el('div', { className: 'rank-stats', id: `rank-stats-${index}` })
            ]),
            rank.openProfileUrl ? el('b', { className: 'card-pill' }, ['Open ', arrowIcon(), ' ', el('em', { text: 'profile' })]) : null
        ]));

        if (rank.apiUrl) {
            fetchRankData(rank.apiUrl, index);
            if (rank.refreshInterval) {
                window.setInterval(() => fetchRankData(rank.apiUrl, index), rank.refreshInterval);
            }
        }
    });
}

// Share in-flight requests so cards with the same apiUrl (CS2 + Faceit) fetch once
const pendingRequests = new Map();

function fetchJson(url) {
    if (!pendingRequests.has(url)) {
        const request = fetch(url, { cache: 'no-store' })
            .then(response => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.json();
            })
            .finally(() => pendingRequests.delete(url));
        pendingRequests.set(url, request);
    }
    return pendingRequests.get(url);
}

function setStats(rankIndex, pairs) {
    const box = document.getElementById(`rank-stats-${rankIndex}`);
    if (!box) return;
    box.replaceChildren(...pairs.map(([label, value]) =>
        el('span', {}, [label, el('strong', { text: String(value) })])
    ));
}

function countUp(node, text) {
    const match = /^(.*?)(-?\d+(?:\.\d+)?)(.*)$/.exec(text);
    if (REDUCED_MOTION || !match) {
        node.textContent = text;
        return;
    }
    const [, before, num, after] = match;
    const target = parseFloat(num);
    const decimals = (num.split('.')[1] || '').length;
    const start = performance.now();
    const tick = now => {
        const t = Math.min(1, (now - start) / 1100);
        const eased = 1 - Math.pow(1 - t, 3);
        node.textContent = `${before}${(target * eased).toFixed(decimals)}${after}`;
        if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
}

function setRankValue(rankIndex, text, { error = false } = {}) {
    const node = document.getElementById(`rank-value-${rankIndex}`);
    if (!node) return;
    node.classList.remove('loading');
    node.classList.toggle('error', error);
    countUp(node, text);
}

function setRankLogo(rankIndex, { src, text, color }) {
    const logo = document.getElementById(`rank-logo-${rankIndex}`);
    if (!logo) return;
    if (color) logo.closest('.rank-card')?.style.setProperty('--brand', color);
    if (text) logo.textContent = text;
    if (src) {
        const img = el('img', { alt: '' });
        img.onload = () => logo.replaceChildren(img);
        img.src = src;
    }
}

function faceitColor(level) {
    if (level >= 10) return '#fe1f00';
    if (level >= 8) return '#ff6309';
    if (level >= 4) return '#ffc800';
    if (level >= 2) return '#1ce400';
    return '#9a9a9a';
}

function fixed(value, digits) {
    return typeof value === 'number' ? value.toFixed(digits) : 'N/A';
}

const RANK_HANDLERS = {
    cs2(data, index) {
        if (!data?.ranks) return;
        setRankValue(index, fixed(data.ranks.leetify, 2));
        setStats(index, [
            ['Premier', data.ranks.premier || 'Unranked'],
            ['Winrate', `${data.winrate ? (data.winrate * 100).toFixed(1) : 0}%`],
            ['Aim', fixed(data.rating?.aim, 1)],
            ['Positioning', fixed(data.rating?.positioning, 1)],
            ['Utility', fixed(data.rating?.utility, 1)]
        ]);
    },

    faceit(data, index) {
        if (!data?.ranks) return;
        const level = data.ranks.faceit;
        setRankValue(index, `Level ${level || 'N/A'}`);
        if (level) setRankLogo(index, { text: String(level), color: faceitColor(level) });
        if (data.ranks.faceit_elo) setStats(index, [['ELO', data.ranks.faceit_elo]]);
    },

    deadlock(data, index, config) {
        if (!Number.isInteger(data?.rank)) return;
        const rankName = DEADLOCK_RANK_NAMES[data.rank] || 'Unknown';
        setRankValue(index, data.rank === 0 ? 'Unranked' : `${rankName} ${data.subrank || ''}`.trim());
        if (config.rankImageUrl) {
            setRankLogo(index, { src: `${config.rankImageUrl}?format=webp&v=${encodeURIComponent(data.badge)}` });
        }
    },

    valorant(data, index) {
        if (!data?.currentRank) return;
        setRankValue(index, data.currentRank);
        // Only accept https images from the proxy response
        if (typeof data.rankImage === 'string' && data.rankImage.startsWith('https://')) {
            setRankLogo(index, { src: data.rankImage });
        }
        if (data.peakRank) {
            const peak = document.getElementById(`rank-peak-${index}`);
            if (peak) peak.textContent = `Peak · ${data.peakRank}`;
        }
    }
};

async function fetchRankData(apiUrl, rankIndex) {
    const rankConfig = CONFIG.ranks[rankIndex];
    try {
        const data = await fetchJson(apiUrl);
        RANK_HANDLERS[rankConfig.type]?.(data, rankIndex, rankConfig);
    } catch (error) {
        console.error(`Failed to fetch rank data for ${rankConfig.game}:`, error);
        setRankValue(rankIndex, 'Unavailable', { error: true });
    }
}

// ---------- Game settings ----------

async function copyText(value) {
    try {
        await navigator.clipboard.writeText(value);
        return true;
    } catch {
        const area = el('textarea', { readonly: true, 'aria-hidden': 'true' });
        area.value = value;
        area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
        document.body.append(area);
        area.select();
        const ok = document.execCommand('copy');
        area.remove();
        return ok;
    }
}

let toastTimer;
function toast(message) {
    const node = document.getElementById('toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 2000);
}

function copyButton(value, what) {
    const icon = el('i', { className: 'fa-regular fa-copy', 'aria-hidden': 'true' });
    const label = el('span', { text: 'Copy' });
    const button = el('button', { type: 'button', className: 'button primary small', 'aria-label': `Copy ${what}` }, [icon, label]);
    button.addEventListener('click', async () => {
        const ok = await copyText(value);
        icon.className = ok ? 'fa-solid fa-check' : 'fa-solid fa-xmark';
        label.textContent = ok ? 'Copied' : 'Failed';
        button.classList.toggle('copied', ok);
        if (ok) toast(`${what} copied`);
        setTimeout(() => {
            icon.className = 'fa-regular fa-copy';
            label.textContent = 'Copy';
            button.classList.remove('copied');
        }, 1600);
    });
    return button;
}

function settingRow(label, value) {
    return el('div', { className: 'setting-row' }, [
        el('span', { className: 'setting-label', text: label }),
        el('span', { className: 'setting-value', text: formatValue(value) })
    ]);
}

function panel(title, children) {
    return el('article', { className: 'panel' }, [el('h3', { text: title }), ...children]);
}

const HIGHLIGHTS = ['Sensitivity', 'DPI', 'eDPI'];

// Deadlock-style crosshair drawn from config values
function crosshairPreview(c) {
    const scale = 2;
    const size = 140;
    const canvas = el('canvas', { width: size * scale, height: size * scale, style: `width:${size}px;height:${size}px` });
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const cx = size / 2;
    const cy = size / 2;

    const rect = (x, y, w, h, alpha, border, borderAlpha) => {
        if (border > 0 && borderAlpha > 0) {
            ctx.fillStyle = `rgba(0,0,0,${borderAlpha / 100})`;
            ctx.fillRect(x - border, y - border, w + border * 2, h + border * 2);
        }
        if (alpha > 0) {
            ctx.fillStyle = `rgba(255,255,255,${alpha / 100})`;
            ctx.fillRect(x, y, w, h);
        }
    };

    const { lineWidth: lw = 0, lineHeight: lh = 0, lineGap: gap = 0, lineOpacity = 0, lineBorder = 0, lineBorderOpacity = 0 } = c;
    const half = lw / 2;
    rect(cx - half, cy - gap - lh, lw, lh, lineOpacity, lineBorder, lineBorderOpacity);
    rect(cx - half, cy + gap, lw, lh, lineOpacity, lineBorder, lineBorderOpacity);
    rect(cx - gap - lh, cy - half, lh, lw, lineOpacity, lineBorder, lineBorderOpacity);
    rect(cx + gap, cy - half, lh, lw, lineOpacity, lineBorder, lineBorderOpacity);

    const ds = c.dotSize || 0;
    if (ds > 0) {
        if (c.dotBorder > 0 && c.dotBorderOpacity > 0) {
            ctx.fillStyle = `rgba(0,0,0,${c.dotBorderOpacity / 100})`;
            ctx.beginPath();
            ctx.arc(cx, cy, ds + c.dotBorder, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = `rgba(255,255,255,${(c.dotOpacity ?? 100) / 100})`;
        ctx.beginPath();
        ctx.arc(cx, cy, ds, 0, Math.PI * 2);
        ctx.fill();
    }

    return el('div', { className: 'crosshair-preview' }, [canvas]);
}

function renderGames() {
    const tabs = document.getElementById('gameTabs');
    const container = document.getElementById('gameSettingsContainer');

    CONFIG.games.forEach((game, index) => {
        const active = index === 0;
        const tab = el('button', {
            type: 'button',
            role: 'tab',
            id: `tab-${index}`,
            className: 'game-tab' + (active ? ' active' : ''),
            'aria-selected': String(active),
            'aria-controls': `game-${index}`,
            tabindex: active ? '0' : '-1',
            text: game.name
        });
        tab.addEventListener('click', () => switchGame(index));
        tabs.append(tab);

        const highlights = HIGHLIGHTS.map(h => game.settings.find(s => s.label === h)).filter(Boolean);
        const codes = game.settings.filter(s => s.copy);
        const rest = game.settings.filter(s => !HIGHLIGHTS.includes(s.label) && !s.copy);

        const stats = highlights.length ? el('div', { className: 'stats' }, highlights.map(s =>
            el('div', {}, [el('strong', { text: s.value }), el('span', { text: s.label })])
        )) : null;

        const left = panel('Mouse & display', [
            ...rest.map(s => settingRow(s.label, s.value)),
            ...codes.map(s => el('div', { className: 'code-block' }, [
                el('div', { className: 'code-head' }, [
                    el('span', { text: s.label }),
                    copyButton(String(s.value), `${game.name} ${s.label.toLowerCase()}`)
                ]),
                el('div', { className: 'code-value', text: s.value })
            ]))
        ]);

        const right = [];
        if (game.crosshair) {
            right.push(panel('Crosshair', [
                crosshairPreview(game.crosshair),
                el('div', { className: 'rows-2' }, Object.entries(game.crosshair).map(([k, v]) => settingRow(camelToTitle(k), v)))
            ]));
        }
        if (game.videoSettings) {
            right.push(panel('Video settings', Object.entries(game.videoSettings).map(([k, v]) => settingRow(camelToTitle(k), v))));
        }
        if (game.gameSettings) {
            right.push(panel('Game settings', Object.entries(game.gameSettings).map(([k, v]) => settingRow(camelToTitle(k), v))));
        }

        container.append(el('div', {
            className: 'game-panel' + (active ? ' active' : ''),
            id: `game-${index}`,
            role: 'tabpanel',
            'aria-labelledby': `tab-${index}`
        }, [
            stats,
            el('div', { className: 'panels' }, [left, right.length ? el('div', { className: 'panel-col' }, right) : null])
        ]));
    });

    tabs.addEventListener('keydown', e => {
        const all = [...tabs.querySelectorAll('.game-tab')];
        const current = all.findIndex(t => t.classList.contains('active'));
        const next = e.key === 'ArrowRight' ? current + 1 : e.key === 'ArrowLeft' ? current - 1 : null;
        if (next === null) return;
        const i = (next + all.length) % all.length;
        switchGame(i);
        all[i].focus();
    });
}

function switchGame(index) {
    document.querySelectorAll('.game-tab').forEach((tab, i) => {
        tab.classList.toggle('active', i === index);
        tab.setAttribute('aria-selected', String(i === index));
        tab.setAttribute('tabindex', i === index ? '0' : '-1');
    });
    document.querySelectorAll('.game-panel').forEach((p, i) => p.classList.toggle('active', i === index));
}

// ---------- Page behaviour (mirrors the portfolio) ----------

function setupLoader() {
    const loader = document.getElementById('loader');
    const count = document.getElementById('loaderCount');
    const progress = document.getElementById('loaderProgress');
    const word = document.getElementById('loaderWord');
    const words = ['Aim', 'Load', 'Play'];
    const started = performance.now();

    function dismiss() {
        loader.classList.add('done');
        document.body.classList.remove('loading');
        document.body.classList.add('ready');
    }

    function animate(now) {
        const p = Math.min((now - started) / 1900, 1);
        count.textContent = String(Math.round(p * 100)).padStart(3, '0');
        progress.style.transform = `scaleX(${p})`;
        word.textContent = words[Math.min(words.length - 1, Math.floor(p * words.length))];
        if (p < 1) return requestAnimationFrame(animate);
        setTimeout(dismiss, 320);
    }

    if (document.documentElement.classList.contains('intro-seen') || REDUCED_MOTION) {
        dismiss();
    } else {
        document.body.classList.add('loading');
        requestAnimationFrame(animate);
    }

    window.addEventListener('pageshow', e => {
        if (e.persisted) dismiss();
    });
}

function setupHeader() {
    const header = document.getElementById('siteHeader');
    const update = () => header.classList.toggle('scrolled', window.scrollY > 100);
    update();
    window.addEventListener('scroll', update, { passive: true });

    const links = document.querySelectorAll('.nav-pill > a[href^="#"]:not(.brand-mark)');
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(s => observer.observe(s));
}

function setupRoleWord() {
    const node = document.getElementById('roleWord');
    const roles = ['fragger', 'streamer', 'entry', 'lurker', 'builder'];
    let i = 0;
    if (REDUCED_MOTION) return;
    setInterval(() => {
        i = (i + 1) % roles.length;
        node.animate(
            [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
            { duration: 380, easing: 'ease-out' }
        );
        node.textContent = roles[i];
    }, 2000);
}

function setupFadeIn() {
    const nodes = document.querySelectorAll('.fade-in');
    if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
        nodes.forEach(n => n.classList.add('in'));
        return;
    }
    // Stagger cards that sit in the same grid
    document.querySelectorAll('.bento-grid').forEach(grid => {
        [...grid.children].forEach((card, i) => card.style.setProperty('--d', `${(i % 4) * 70}ms`));
    });
    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in');
            io.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px -8% 0px' });
    nodes.forEach(n => io.observe(n));
}

// Pause videos when off screen or reduced motion is on
function setupVideos() {
    const videos = document.querySelectorAll('.hero-video, .footer-video');
    if (REDUCED_MOTION) {
        videos.forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
        return;
    }
    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            const video = entry.target;
            if (entry.isIntersecting) video.play().catch(() => {});
            else video.pause();
        });
    });
    videos.forEach(v => io.observe(v));
}

// ---------- Start ----------

renderProfile();
renderGear();
renderSpecs();
renderRanks();
renderGames();
setupLoader();
setupHeader();
setupRoleWord();
setupFadeIn();
setupVideos();
