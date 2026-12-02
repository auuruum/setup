// auuruum · setup — renders everything from CONFIG (config.js)
// Aurum design language (shared with the portfolio). No animation library needed.

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const DEADLOCK_RANK_NAMES = [
    'Obscurus', 'Initiate', 'Seeker', 'Acolyte', 'Sentinel', 'Mystic',
    'Ritualist', 'Emissary', 'Oracle', 'Phantom', 'Ascendant', 'Eternus'
];

const BRAND_COLORS = {
    youtube: '#ff3b3b',
    twitch: '#a970ff',
    steam: '#66c0f4',
    faceit: '#ff5500',
    discord: '#5865f2',
    github: '#ffffff'
};

const RANK_COLORS = {
    cs2: '#e8b65a',
    faceit: '#ff5500',
    valorant: '#ff4655',
    deadlock: '#c9a77c'
};

const ARROW_SVG = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>';

// ---------- DOM helpers (text only, never innerHTML for config data) ----------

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

// Static, trusted SVG markup only (our own arrow icon)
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
    if (value === true) return 'On';
    if (value === false) return 'Off';
    return value;
}

function brandOf(social) {
    const text = `${social.name} ${social.icon} ${social.url}`.toLowerCase();
    return Object.keys(BRAND_COLORS).find(brand => text.includes(brand));
}

function pad2(n) {
    return String(n).padStart(2, '0');
}

function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

// ---------- Profile & hero ----------

function renderProfile() {
    const { profile, socials } = CONFIG;
    const lower = profile.username.toLowerCase();
    document.getElementById('navName').textContent = lower;
    document.getElementById('avatarName').textContent = lower;
    document.getElementById('location').textContent = profile.location;
    document.getElementById('profileImage').src = profile.image;
    if (profile.flagImage) document.getElementById('profileFlag').src = profile.flagImage;

    const website = socials.find(s => /website|portfolio/i.test(s.name));
    if (website) document.getElementById('portfolioLink').href = website.url;

    const heroLinks = document.getElementById('socialLinks');
    const outroLinks = document.getElementById('outroLinks');
    socials.forEach((social, index) => {
        const brand = brandOf(social);
        const style = brand ? `--brand:${BRAND_COLORS[brand]}` : null;

        heroLinks.append(el('a', linkProps(social.url, {
            className: 'social magnetic',
            'aria-label': social.name,
            style
        }), [media(social.icon, '', ''), el('span', { text: social.name })]));

        outroLinks.append(el('li', {}, [
            el('a', linkProps(social.url, { className: 'outro-row', style, 'data-cursor': 'Open' }), [
                el('span', { className: 'or-icon' }, [media(social.icon, '', '')]),
                el('span', { className: 'or-name', text: social.name }),
                el('span', { className: 'or-host mono', text: hostOf(social.url) }),
                el('span', { className: 'or-arrow', 'aria-hidden': 'true', text: '↗' })
            ])
        ]));
    });

    // DPI line from the first game that has DPI + eDPI
    const game = CONFIG.games.find(g => g.settings.some(s => s.label === 'DPI'));
    if (game) {
        const dpi = game.settings.find(s => s.label === 'DPI')?.value;
        const edpi = game.settings.find(s => s.label === 'eDPI')?.value;
        document.getElementById('heroDpi').textContent = [dpi && `${dpi} DPI`, edpi && `eDPI ${edpi}`].filter(Boolean).join(' · ');
    }

    document.getElementById('year').textContent = new Date().getFullYear();
}

function renderTicker() {
    const items = [];
    CONFIG.games.forEach(game => {
        const edpi = game.settings.find(s => s.label === 'eDPI');
        if (edpi) items.push(`${game.name} eDPI ${edpi.value}`);
    });
    CONFIG.specs.forEach(spec => items.push(spec.name.replace(/^(AMD|Asus Dual|Patriot)\s+/i, '')));
    CONFIG.gear.slice(0, 4).forEach(g => items.push(g.name));

    const make = () => items.flatMap(text => [el('span', { text }), el('b', { text: '✦' })]);
    document.getElementById('tickerTrack').append(...make(), ...make());
}

// ---------- Gear ----------

function renderGear() {
    const list = document.getElementById('gearGrid');
    CONFIG.gear.forEach((item, index) => {
        const tag = item.url ? 'a' : 'div';
        const row = el(tag, linkProps(item.url, {
            className: 'gear-row',
            'data-preview': item.image,
            'data-cursor': item.url ? 'Open' : null
        }), [
            el('span', { className: 'gr-num mono', text: pad2(index + 1) }),
            el('span', { className: 'gr-title' }, [
                el('img', { className: 'gr-thumb', src: item.image, alt: '', loading: 'lazy', decoding: 'async' }),
                el('span', { text: item.name })
            ]),
            el('span', { className: 'gr-tag mono', text: item.category }),
            el('span', { className: 'gr-arrow', 'aria-hidden': 'true', text: item.url ? '↘' : '·' })
        ]);
        list.append(el('li', { className: 'rv', style: `--d:${Math.min(index, 8) * 40}ms` }, [row]));
    });
    document.getElementById('gearCount').textContent = `· ${pad2(CONFIG.gear.length)} items`;
}

function setupGearPreview() {
    const preview = document.getElementById('preview');
    const img = document.getElementById('previewImg');
    if (!FINE_POINTER) return;

    let x = 0, y = 0, px = 0, py = 0, raf = 0, lastX = 0;
    const loop = () => {
        px += (x - px) * 0.18;
        py += (y - py) * 0.18;
        const rot = Math.max(-10, Math.min(10, (x - lastX) * 0.6));
        lastX = px;
        preview.style.setProperty('--px', `${px}px`);
        preview.style.setProperty('--py', `${py}px`);
        preview.style.setProperty('--rot', `${rot}deg`);
        raf = preview.classList.contains('on') ? requestAnimationFrame(loop) : 0;
    };

    document.querySelectorAll('.gear-row[data-preview]').forEach(row => {
        row.addEventListener('pointerenter', e => {
            img.src = row.dataset.preview;
            if (!preview.classList.contains('on')) { px = e.clientX; py = e.clientY; }
            preview.classList.add('on');
            if (!raf) raf = requestAnimationFrame(loop);
        });
        row.addEventListener('pointerleave', () => preview.classList.remove('on'));
    });
    window.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; }, { passive: true });
}

// ---------- Specs ----------

function renderSpecs() {
    const grid = document.getElementById('specsGrid');
    CONFIG.specs.forEach((item, index) => {
        grid.append(el(item.url ? 'a' : 'div', linkProps(item.url, {
            className: 'spec-tile tilt glow rv',
            style: `--d:${index * 90}ms`
        }), [
            el('span', { className: 'st-symbol', 'aria-hidden': 'true', text: item.category }),
            el('div', { className: 'st-top' }, [
                el('span', { className: 'st-num', text: pad2(index + 1) }),
                el('span', { className: 'st-cat mono', text: item.category })
            ]),
            el('div', { className: 'st-media' }, [media(item.image, item.name, '')]),
            el('div', { className: 'st-name', text: item.name })
        ]));
    });
}

// ---------- Ranks ----------

function renderRanks() {
    const grid = document.getElementById('ranksGrid');
    CONFIG.ranks.forEach((rank, index) => {
        const glyph = el('div', { className: 'rank-glyph', id: `rank-glyph-${index}`, text: rank.game.slice(0, 3).toUpperCase() });
        const image = el('img', {
            className: 'rank-image',
            id: `rank-image-${index}`,
            alt: `${rank.game} rank`,
            src: rank.rankImage || null,
            hidden: !rank.rankImage
        });
        const color = rank.color || RANK_COLORS[rank.type] || '#e8b65a';

        grid.append(el(rank.openProfileUrl ? 'a' : 'div', linkProps(rank.openProfileUrl, {
            className: 'rank-card tilt glow rv',
            id: `rank-card-${index}`,
            style: `--brand:${color};--d:${index * 90}ms`,
            'data-cursor': rank.openProfileUrl ? 'Profile' : null
        }), [
            el('div', { className: 'rank-top' }, [
                el('span', { className: 'rank-game mono', text: rank.game }),
                el('span', { className: 'rank-idx mono', text: pad2(index + 1) })
            ]),
            el('div', { className: 'rank-media' }, [rank.rankImage ? null : glyph, image]),
            el('div', { className: 'rank-value loading', id: `rank-value-${index}`, text: 'Loading' }),
            el('div', { className: 'rank-label mono', text: rank.label }),
            rank.peakRank ? el('div', { className: 'rank-peak', id: `rank-peak-${index}`, text: 'Peak · —' }) : null,
            el('div', { className: 'rank-slot', id: `rank-slot-${index}` }),
            rank.openProfileUrl ? el('span', { className: 'card-go' }, ['Open profile', arrowIcon()]) : null
        ]));

        if (rank.apiUrl) {
            fetchRankData(rank.apiUrl, index);
            if (rank.refreshInterval) {
                window.setInterval(() => fetchRankData(rank.apiUrl, index), rank.refreshInterval);
            }
        }
    });
}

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

// rows: [[[label, value], ...], 'Divider title', [[label, value], ...]]
function setStats(rankIndex, rows) {
    const slot = document.getElementById(`rank-slot-${rankIndex}`);
    if (!slot) return;
    const stats = el('div', { className: 'rank-stats' }, rows.map((row, i) => {
        if (typeof row === 'string') return el('div', { className: 'rank-stats-divider', text: row, style: `--i:${i}` });
        return el('div', { className: 'rank-stats-row', style: `--i:${i}` }, row.map(([label, value]) =>
            el('div', { className: 'rank-stat' }, [el('span', { text: label }), el('strong', { text: String(value) })])
        ));
    }));
    slot.replaceChildren(stats);
}

function countUp(node, text) {
    const match = /^(.*?)(-?\d+(?:\.\d+)?)(.*)$/.exec(text);
    if (REDUCED_MOTION || !match || node.dataset.counted === text) {
        node.textContent = text;
        return;
    }
    node.dataset.counted = text;
    const [, before, num, after] = match;
    const target = parseFloat(num);
    const decimals = (num.split('.')[1] || '').length;
    const start = performance.now();
    const duration = 1200;
    const tick = now => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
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

function setRankImage(rankIndex, src) {
    const img = document.getElementById(`rank-image-${rankIndex}`);
    if (!img || !src) return;
    img.onload = () => {
        document.getElementById(`rank-glyph-${rankIndex}`)?.remove();
        img.hidden = false;
        img.classList.add('pop');
    };
    img.src = src;
}

function faceitColor(level) {
    if (level >= 10) return '#fe1f00';
    if (level >= 8) return '#ff6309';
    if (level >= 4) return '#ffc800';
    if (level >= 2) return '#1ce400';
    return '#eeeeee';
}

function setGlyph(rankIndex, text, color) {
    const glyph = document.getElementById(`rank-glyph-${rankIndex}`);
    if (!glyph) return;
    glyph.textContent = text;
    glyph.classList.add('round', 'pop');
    if (color) {
        glyph.style.color = color;
        glyph.style.borderColor = color;
        glyph.style.background = `radial-gradient(circle at 30% 20%, ${color}44, ${color}0a)`;
    }
}

function fixed(value, digits) {
    return typeof value === 'number' ? value.toFixed(digits) : 'N/A';
}

const RANK_HANDLERS = {
    cs2(data, index) {
        if (!data?.ranks) return;
        setRankValue(index, fixed(data.ranks.leetify, 2));
        setStats(index, [
            [['Premier', data.ranks.premier || 'Unranked'], ['Winrate', `${data.winrate ? (data.winrate * 100).toFixed(1) : 0}%`]],
            'Ratings',
            [['Aim', fixed(data.rating?.aim, 1)], ['Position', fixed(data.rating?.positioning, 1)], ['Utility', fixed(data.rating?.utility, 1)]]
        ]);
    },

    faceit(data, index) {
        if (!data?.ranks) return;
        const level = data.ranks.faceit;
        setRankValue(index, `Level ${level || 'N/A'}`);
        if (level) setGlyph(index, String(level), faceitColor(level));
        if (data.ranks.faceit_elo) setStats(index, [[['ELO', data.ranks.faceit_elo]]]);
    },

    deadlock(data, index, config) {
        if (!Number.isInteger(data?.rank)) return;
        const rankName = DEADLOCK_RANK_NAMES[data.rank] || 'Unknown';
        setRankValue(index, data.rank === 0 ? 'Unranked' : `${rankName} ${data.subrank || ''}`.trim());
        if (config.rankImageUrl) {
            setRankImage(index, `${config.rankImageUrl}?format=webp&v=${encodeURIComponent(data.badge)}`);
        }
    },

    valorant(data, index) {
        if (!data?.currentRank) return;
        setRankValue(index, data.currentRank);
        if (typeof data.rankImage === 'string' && data.rankImage.startsWith('https://')) {
            setRankImage(index, data.rankImage);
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
    toastTimer = setTimeout(() => node.classList.remove('show'), 1800);
}

function copyButton(value, what) {
    const icon = el('i', { className: 'fa-regular fa-copy', 'aria-hidden': 'true' });
    const text = el('span', { text: 'Copy' });
    const button = el('button', { type: 'button', className: 'copy-button', 'aria-label': `Copy ${what}`, 'data-cursor': 'Copy' }, [icon, text]);
    button.addEventListener('click', async () => {
        const ok = await copyText(value);
        icon.className = ok ? 'fa-solid fa-check' : 'fa-solid fa-xmark';
        text.textContent = ok ? 'Copied' : 'Failed';
        button.classList.toggle('copied', ok);
        if (ok) toast(`${what} copied`);
        setTimeout(() => {
            icon.className = 'fa-regular fa-copy';
            text.textContent = 'Copy';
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
    return el('div', { className: 'panel' }, [
        el('div', { className: 'panel-title label mono', text: title }),
        ...children
    ]);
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

    return el('div', { className: 'crosshair-preview' }, [canvas, el('span', { className: 'mono', text: 'Preview' })]);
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
            className: 'tab' + (active ? ' active' : ''),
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

        const bigStats = highlights.length ? el('div', { className: 'big-stats' }, highlights.map(s =>
            el('div', { className: 'big-stat' }, [
                el('span', { className: 'label mono', text: s.label }),
                el('strong', { text: s.value })
            ])
        )) : null;

        const left = panel('Mouse & display', [
            ...rest.map(s => settingRow(s.label, s.value)),
            ...codes.map(s => el('div', { className: 'code-block' }, [
                el('div', { className: 'code-head' }, [
                    el('span', { className: 'label mono', text: s.label }),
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
            right.push(panel('Video', Object.entries(game.videoSettings).map(([k, v]) => settingRow(camelToTitle(k), v))));
        }
        if (game.gameSettings) {
            right.push(panel('Game', Object.entries(game.gameSettings).map(([k, v]) => settingRow(camelToTitle(k), v))));
        }

        container.append(el('div', {
            className: 'game-panel' + (active ? ' active' : ''),
            id: `game-${index}`,
            role: 'tabpanel',
            'aria-labelledby': `tab-${index}`
        }, [
            bigStats,
            el('div', { className: 'panels' }, [left, right.length ? el('div', { className: 'panel-col' }, right) : null])
        ]));
    });

    // Arrow keys move between tabs
    tabs.addEventListener('keydown', e => {
        const all = [...tabs.querySelectorAll('.tab')];
        const current = all.findIndex(t => t.classList.contains('active'));
        const next = e.key === 'ArrowRight' ? current + 1 : e.key === 'ArrowLeft' ? current - 1 : null;
        if (next === null) return;
        const i = (next + all.length) % all.length;
        switchGame(i);
        all[i].focus();
    });

    requestAnimationFrame(() => moveIndicator(0));
    window.addEventListener('resize', () => {
        const current = [...document.querySelectorAll('.tab')].findIndex(t => t.classList.contains('active'));
        moveIndicator(current);
    });
    document.fonts?.ready.then(() => {
        const current = [...document.querySelectorAll('.tab')].findIndex(t => t.classList.contains('active'));
        moveIndicator(current);
    });
}

function moveIndicator(index) {
    const tab = document.querySelectorAll('.tab')[index];
    const indicator = document.getElementById('tabsIndicator');
    if (!tab) return;
    indicator.style.width = `${tab.offsetWidth}px`;
    indicator.style.transform = `translateX(${tab.offsetLeft}px)`;
}

function switchGame(index) {
    document.querySelectorAll('.tab').forEach((tab, i) => {
        tab.classList.toggle('active', i === index);
        tab.setAttribute('aria-selected', String(i === index));
        tab.setAttribute('tabindex', i === index ? '0' : '-1');
    });
    moveIndicator(index);
    document.querySelectorAll('.game-panel').forEach((p, i) => p.classList.toggle('active', i === index));
}

// ---------- Interactions ----------

function setupCursor() {
    if (!FINE_POINTER || REDUCED_MOTION) return;
    const cursor = document.getElementById('cursor');
    const dot = cursor.querySelector('.cursor-dot');
    const ring = cursor.querySelector('.cursor-ring');
    const label = document.getElementById('cursorLabel');
    document.documentElement.classList.add('has-cursor');

    let x = -100, y = -100, rx = -100, ry = -100;
    window.addEventListener('pointermove', e => {
        x = e.clientX;
        y = e.clientY;
        dot.style.setProperty('--x', `${x}px`);
        dot.style.setProperty('--y', `${y}px`);
    }, { passive: true });
    const loop = () => {
        rx += (x - rx) * 0.2;
        ry += (y - ry) * 0.2;
        ring.style.setProperty('--x', `${rx}px`);
        ring.style.setProperty('--y', `${ry}px`);
        requestAnimationFrame(loop);
    };
    loop();

    document.addEventListener('pointerover', e => {
        const target = e.target.closest('a, button, [data-cursor]');
        const text = target?.dataset.cursor;
        cursor.classList.toggle('is-hover', Boolean(target) && !text);
        cursor.classList.toggle('is-label', Boolean(text));
        label.textContent = text || '';
    });
    window.addEventListener('pointerdown', () => cursor.classList.add('is-down'));
    window.addEventListener('pointerup', () => cursor.classList.remove('is-down'));
    document.addEventListener('pointerleave', () => cursor.classList.remove('is-hover', 'is-label'));
}

function setupTilt() {
    if (!FINE_POINTER || REDUCED_MOTION) return;
    document.querySelectorAll('.tilt, .glow').forEach(card => {
        card.addEventListener('pointermove', e => {
            const r = card.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            card.style.setProperty('--mx', `${px * 100}%`);
            card.style.setProperty('--my', `${py * 100}%`);
            if (card.classList.contains('tilt')) {
                card.classList.add('tilting');
                card.style.setProperty('--rx', `${(py - 0.5) * -7}deg`);
                card.style.setProperty('--ry', `${(px - 0.5) * 7}deg`);
            }
        });
        card.addEventListener('pointerleave', () => {
            card.classList.remove('tilting');
            card.style.setProperty('--rx', '0deg');
            card.style.setProperty('--ry', '0deg');
        });
    });
}

function setupMagnetic() {
    if (!FINE_POINTER || REDUCED_MOTION) return;
    document.querySelectorAll('.magnetic').forEach(node => {
        node.style.transition = 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), color 0.35s, border-color 0.35s, background 0.3s';
        node.addEventListener('pointermove', e => {
            const r = node.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height / 2);
            node.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
        });
        node.addEventListener('pointerleave', () => { node.style.transform = ''; });
    });
}

function setupScroll() {
    const header = document.getElementById('siteHeader');
    const progress = document.getElementById('scrollProgress');
    let lastY = scrollY;
    const update = () => {
        const max = document.documentElement.scrollHeight - innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
        header.classList.toggle('scrolled', scrollY > 30);
        header.classList.toggle('hidden', scrollY > 400 && scrollY > lastY + 2);
        if (scrollY < lastY - 2 || scrollY <= 400) header.classList.remove('hidden');
        lastY = scrollY;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });

    const links = document.querySelectorAll('.nav a');
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            links.forEach(a => a.classList.toggle('active', a.dataset.section === entry.target.id));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(s => observer.observe(s));
    window.addEventListener('scroll', () => {
        if (scrollY < innerHeight * 0.5) links.forEach(a => a.classList.remove('active'));
    }, { passive: true });
}

function setupReveal() {
    const nodes = document.querySelectorAll('.rv');
    if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
        nodes.forEach(n => n.classList.add('in'));
        return;
    }
    const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('in');
            io.unobserve(entry.target);
        });
    }, { rootMargin: '0px 0px -8% 0px' });
    nodes.forEach(n => io.observe(n));
}

function setupClockAndRole() {
    const time = document.getElementById('localTime');
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Vilnius' });
    const tick = () => { time.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 15000);

    const role = document.getElementById('roleWord');
    const words = ['fragger', 'streamer', 'entry', 'lurker', 'builder'];
    let i = 0;
    if (REDUCED_MOTION) return;
    setInterval(() => {
        role.classList.add('swap');
        setTimeout(() => {
            i = (i + 1) % words.length;
            role.textContent = words[i];
            role.classList.remove('swap');
        }, 300);
    }, 2600);
}

function runIntro() {
    const intro = document.getElementById('intro');
    const ready = () => document.body.classList.add('is-ready');
    if (document.documentElement.classList.contains('intro-seen')) {
        requestAnimationFrame(ready);
        return;
    }
    const number = document.getElementById('introNumber');
    const bar = document.getElementById('introBar');
    const word = document.getElementById('introWord');
    const words = ['Calibrating', 'Loading gear', 'Fetching ranks', 'Ready'];
    const duration = 1500;
    const start = performance.now();
    const tick = now => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        number.textContent = pad2(Math.round(eased * 79));
        bar.style.transform = `scaleX(${eased})`;
        word.textContent = words[Math.min(words.length - 1, Math.floor(t * words.length))];
        if (t < 1) return requestAnimationFrame(tick);
        setTimeout(() => {
            intro.classList.add('done');
            setTimeout(ready, 250);
        }, 220);
    };
    requestAnimationFrame(tick);
}

// ---------- Start ----------

renderProfile();
renderTicker();
renderRanks();
renderGear();
renderSpecs();
renderGames();
setupCursor();
setupTilt();
setupMagnetic();
setupGearPreview();
setupScroll();
setupReveal();
setupClockAndRole();
runIntro();
