// AUURUUM · Setup — renders everything from CONFIG (config.js)
// Animations use Motion (https://motion.dev). If the CDN fails, the site still works without them.

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let Motion = null;
if (!REDUCED_MOTION) {
    try {
        Motion = await import('https://cdn.jsdelivr.net/npm/motion@12.43.0/+esm');
        document.documentElement.classList.add('js');
    } catch (error) {
        console.warn('Motion failed to load, animations disabled', error);
    }
}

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

// ---------- DOM helpers (text only, never innerHTML) ----------

// el('div', { className: 'x', text: 'hi', id: 'y' }, [child, 'text', null])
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

// "fa-solid fa-question" is an icon class; URLs and paths like "assets/x.png" are images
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

// A real link when there is a URL, a plain div otherwise
function card(url, props, children) {
    if (!url) return el('div', props, children);
    return el('a', { ...props, href: url, target: '_blank', rel: 'noopener noreferrer' }, [
        ...children,
        el('span', { className: 'card-arrow', 'aria-hidden': 'true' }, [el('i', { className: 'fa-solid fa-arrow-right' })])
    ]);
}

function camelToTitle(key) {
    // "fidelityFXSuperResolution" -> "Fidelity FX Super Resolution"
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

// ---------- Profile & hero ----------

function renderProfile() {
    const { profile, socials } = CONFIG;
    document.getElementById('navName').textContent = profile.username;
    document.getElementById('location').textContent = profile.location;
    document.getElementById('profileImage').src = profile.image;
    if (profile.flagImage) document.getElementById('profileFlag').src = profile.flagImage;

    // Split title into letters so they can animate individually
    const title = document.getElementById('username');
    title.setAttribute('aria-label', profile.username);
    title.replaceChildren(...[...profile.username].map(ch =>
        el('span', { className: 'char', 'aria-hidden': 'true', text: ch })
    ));

    const socialLinks = document.getElementById('socialLinks');
    socials.forEach(social => {
        const brand = brandOf(social);
        socialLinks.append(el('a', {
            className: 'social',
            href: social.url,
            target: '_blank',
            rel: 'noopener noreferrer',
            'aria-label': social.name,
            style: brand ? `--brand:${BRAND_COLORS[brand]}` : null
        }, [media(social.icon, '', ''), el('span', { text: social.name })]));
    });

    document.getElementById('year').textContent = new Date().getFullYear();
}

function renderTicker() {
    const items = [];
    CONFIG.games.forEach(game => {
        const edpi = game.settings.find(s => s.label === 'eDPI');
        if (edpi) items.push([game.name, `eDPI ${edpi.value}`]);
    });
    CONFIG.specs.forEach(spec => items.push([spec.category, spec.name]));
    CONFIG.gear.slice(0, 3).forEach(g => items.push([g.category, g.name]));

    const make = () => items.map(([key, value]) =>
        el('span', { className: 'ticker-item' }, [el('b', { text: key }), value])
    );
    // Two copies for a seamless loop
    document.getElementById('tickerTrack').append(...make(), ...make());
}

// ---------- Gear & specs ----------

function renderGear() {
    const grid = document.getElementById('gearGrid');
    const seen = new Set();
    CONFIG.gear.forEach((item, index) => {
        // Optional item.size ('big' | 'wide'); otherwise: first item is the hero piece,
        // keyboard, stream deck and the main (first) monitor are wide
        const firstOfCategory = !seen.has(item.category);
        seen.add(item.category);
        const size = item.size ?? (index === 0 ? 'big'
            : /KEYBOARD|STREAM/.test(item.category) || (item.category === 'MONITOR' && firstOfCategory) ? 'wide' : '');
        grid.append(card(item.url, { className: `card gear-item tilt ${size}`, 'data-reveal-item': '' }, [
            el('div', { className: 'label', text: item.category }),
            el('div', { className: 'gear-media' }, [media(item.image, item.name, '')]),
            el('div', { className: 'gear-name', text: item.name })
        ]));
    });
    document.getElementById('gearCount').textContent = `${String(CONFIG.gear.length).padStart(2, '0')} items`;
}

function renderSpecs() {
    const grid = document.getElementById('specsGrid');
    CONFIG.specs.forEach(item => {
        grid.append(card(item.url, { className: 'card spec-item', 'data-reveal-item': '' }, [
            el('div', { className: 'spec-media' }, [media(item.image, item.name, '')]),
            el('div', {}, [
                el('div', { className: 'label', text: item.category }),
                el('div', { className: 'spec-name', text: item.name })
            ])
        ]));
    });
}

// ---------- Ranks ----------

function renderRanks() {
    const ranksGrid = document.getElementById('ranksGrid');
    CONFIG.ranks.forEach((rank, index) => {
        const glyph = el('div', { className: 'rank-glyph', id: `rank-glyph-${index}`, text: rank.game.slice(0, 3).toUpperCase() });
        const image = el('img', {
            className: 'rank-image',
            id: `rank-image-${index}`,
            alt: `${rank.game} rank`,
            src: rank.rankImage || null,
            hidden: !rank.rankImage
        });

        ranksGrid.append(card(rank.openProfileUrl, { className: 'card rank-card', id: `rank-card-${index}`, 'data-reveal-item': '' }, [
            el('div', { className: 'rank-top' }, [el('div', { className: 'rank-game', text: rank.game })]),
            el('div', { className: 'rank-media' }, [rank.rankImage ? null : glyph, image]),
            el('div', { className: 'rank-value loading', id: `rank-value-${index}`, text: rank.rank }),
            el('div', { className: 'label rank-label', text: rank.label }),
            rank.peakRank ? el('div', { className: 'rank-peak', id: `rank-peak-${index}`, text: `Peak · ${rank.peakRank}` }) : null
        ]));

        if (rank.apiUrl) {
            fetchRankData(rank.apiUrl, index);
            if (rank.refreshInterval) {
                window.setInterval(() => fetchRankData(rank.apiUrl, index), rank.refreshInterval);
            }
        }
    });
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
    const button = el('button', { type: 'button', className: 'copy-button', 'aria-label': `Copy ${what}` }, [icon, text]);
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
    return el('div', { className: 'card panel' }, [
        el('div', { className: 'panel-title label', text: title }),
        ...children
    ]);
}

const HIGHLIGHTS = ['Sensitivity', 'DPI', 'eDPI'];

// Deadlock-style crosshair drawn from config values
function crosshairPreview(c) {
    const scale = 2;
    const size = 120;
    const canvas = el('canvas', { width: size * scale, height: size * scale, style: `width:${size}px;height:${size}px` });
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    const cx = size / 2;
    const cy = size / 2;

    const rect = (x, y, w, h, color, alpha, border, borderAlpha) => {
        if (border > 0 && borderAlpha > 0) {
            ctx.fillStyle = `rgba(0,0,0,${borderAlpha / 100})`;
            ctx.fillRect(x - border, y - border, w + border * 2, h + border * 2);
        }
        if (alpha > 0) {
            ctx.fillStyle = color.replace('A', alpha / 100);
            ctx.fillRect(x, y, w, h);
        }
    };

    const white = 'rgba(255,255,255,A)';
    const { lineWidth: lw = 0, lineHeight: lh = 0, lineGap: gap = 0, lineOpacity = 0, lineBorder = 0, lineBorderOpacity = 0 } = c;
    const half = lw / 2;
    rect(cx - half, cy - gap - lh, lw, lh, white, lineOpacity, lineBorder, lineBorderOpacity); // top
    rect(cx - half, cy + gap, lw, lh, white, lineOpacity, lineBorder, lineBorderOpacity); // bottom
    rect(cx - gap - lh, cy - half, lh, lw, white, lineOpacity, lineBorder, lineBorderOpacity); // left
    rect(cx + gap, cy - half, lh, lw, white, lineOpacity, lineBorder, lineBorderOpacity); // right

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

    return el('div', { className: 'crosshair-preview' }, [canvas, el('span', { className: 'label', text: 'Preview' })]);
}

function renderGames() {
    const tabs = document.getElementById('gameTabs');
    const container = document.getElementById('gameSettingsContainer');

    CONFIG.games.forEach((game, index) => {
        const active = index === 0;
        const tab = el('button', {
            type: 'button',
            role: 'tab',
            className: 'tab' + (active ? ' active' : ''),
            'aria-selected': String(active),
            'aria-controls': `game-${index}`,
            text: game.name
        });
        tab.addEventListener('click', () => switchGame(index));
        tabs.append(tab);

        const highlights = game.settings.filter(s => HIGHLIGHTS.includes(s.label));
        const codes = game.settings.filter(s => s.copy);
        const rest = game.settings.filter(s => !HIGHLIGHTS.includes(s.label) && !s.copy);

        const left = panel('Mouse & Display', [
            highlights.length ? el('div', { className: 'highlight-grid' }, highlights.map(s =>
                el('div', { className: 'highlight' }, [
                    el('div', { className: 'label', text: s.label }),
                    el('strong', { text: s.value })
                ])
            )) : null,
            ...rest.map(s => settingRow(s.label, s.value)),
            ...codes.map(s => el('div', { className: 'code-block' }, [
                el('div', { className: 'code-head' }, [
                    el('span', { className: 'label', text: s.label }),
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
            role: 'tabpanel'
        }, [left, el('div', { style: 'display:grid;gap:16px' }, right)]));
    });

    requestAnimationFrame(() => moveIndicator(0));
    window.addEventListener('resize', () => {
        const current = [...document.querySelectorAll('.tab')].findIndex(t => t.classList.contains('active'));
        moveIndicator(current);
    });
    document.fonts?.ready.then(() => moveIndicator(0));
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
    });
    moveIndicator(index);
    document.querySelectorAll('.game-panel').forEach((p, i) => {
        p.classList.toggle('active', i === index);
        if (i === index && Motion) {
            Motion.animate(p.querySelectorAll('.panel, .setting-row, .highlight'),
                { opacity: [0, 1], y: [12, 0] },
                { duration: 0.45, delay: Motion.stagger(0.015), ease: [0.22, 1, 0.36, 1] });
        }
    });
}

// ---------- Rank data ----------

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
    const rankCard = document.getElementById(`rank-card-${rankIndex}`);
    if (!rankCard) return;
    rankCard.querySelector('.rank-stats')?.remove();
    const stats = el('div', { className: 'rank-stats' }, rows.map(row => {
        if (typeof row === 'string') return el('div', { className: 'rank-stats-divider', text: row });
        return el('div', { className: 'rank-stats-row' }, row.map(([label, value]) =>
            el('div', { className: 'rank-stat' }, [el('span', { text: label }), el('strong', { text: String(value) })])
        ));
    }));
    rankCard.querySelector('.card-arrow')?.before(stats) ?? rankCard.append(stats);
    if (Motion) Motion.animate(stats.children, { opacity: [0, 1], y: [8, 0] }, { delay: Motion.stagger(0.06), duration: 0.5 });
}

// Count up numbers ("2.15", "Level 10") when Motion is available
function setRankValue(rankIndex, text, { error = false } = {}) {
    const node = document.getElementById(`rank-value-${rankIndex}`);
    if (!node) return;
    node.classList.remove('loading');
    node.classList.toggle('error', error);

    const match = /^(.*?)(-?\d+(?:\.\d+)?)(.*)$/.exec(text);
    if (!Motion || !match || node.dataset.counted === text) {
        node.textContent = text;
        return;
    }
    node.dataset.counted = text;
    const [, before, num, after] = match;
    const decimals = (num.split('.')[1] || '').length;
    Motion.animate(0, parseFloat(num), {
        duration: 1.2,
        ease: [0.22, 1, 0.36, 1],
        onUpdate: v => { node.textContent = `${before}${v.toFixed(decimals)}${after}`; }
    });
}

function setRankImage(rankIndex, src) {
    const img = document.getElementById(`rank-image-${rankIndex}`);
    if (!img || !src) return;
    img.onload = () => {
        document.getElementById(`rank-glyph-${rankIndex}`)?.remove();
        img.hidden = false;
        if (Motion) Motion.animate(img, { opacity: [0, 1], scale: [0.6, 1] }, { type: 'spring', bounce: 0.45 });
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
    if (color) {
        glyph.style.color = color;
        glyph.style.borderColor = color;
        glyph.style.background = `radial-gradient(circle at 30% 20%, ${color}44, ${color}0a)`;
        glyph.style.borderRadius = '50%';
        glyph.style.borderWidth = '3px';
        glyph.style.fontSize = '32px';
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

// ---------- Interactions ----------

function setupPointerEffects() {
    const cursor = document.getElementById('bgCursor');
    const fine = window.matchMedia('(pointer: fine)').matches;

    window.addEventListener('pointermove', e => {
        if (fine) {
            cursor.style.opacity = '1';
            cursor.style.translate = `${e.clientX}px ${e.clientY}px`;
        }
        const target = e.target.closest?.('.card');
        if (!target) return;
        const r = target.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        target.style.setProperty('--mx', `${x}px`);
        target.style.setProperty('--my', `${y}px`);
        if (fine && !REDUCED_MOTION && target.classList.contains('tilt')) {
            const rx = ((y / r.height) - 0.5) * -6;
            const ry = ((x / r.width) - 0.5) * 6;
            target.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        }
    }, { passive: true });

    document.addEventListener('pointerout', e => {
        const target = e.target.closest?.('.tilt');
        if (target && !target.contains(e.relatedTarget)) target.style.transform = '';
    });
}

function setupScroll() {
    const nav = document.getElementById('nav');
    const progress = document.getElementById('scrollProgress');
    const update = () => {
        const max = document.documentElement.scrollHeight - innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
        nav.classList.toggle('scrolled', scrollY > 30);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });

    // Highlight current section in nav
    const links = document.querySelectorAll('.nav-links a');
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

// ---------- Motion ----------

function setupMotion() {
    if (!Motion) return;
    const { animate, inView, stagger } = Motion;
    const ease = [0.22, 1, 0.36, 1];

    // Hero intro
    animate('.hero-avatar', { opacity: [0, 1], scale: [0.6, 1] }, { type: 'spring', bounce: 0.4, duration: 0.9 });
    animate('.hero-kicker', { opacity: [0, 1], y: [16, 0] }, { delay: 0.15, duration: 0.7, ease });
    animate('.hero-title .char',
        { y: ['110%', '0%'], opacity: [0, 1], rotate: [8, 0] },
        { delay: stagger(0.05, { startDelay: 0.25 }), duration: 0.9, ease });
    animate('.hero-sub', { opacity: [0, 1], y: [16, 0] }, { delay: 0.7, duration: 0.7, ease });
    animate('.socials', { opacity: [0, 1] }, { delay: 0.85, duration: 0.4 });
    animate('.social', { opacity: [0, 1], y: [14, 0], scale: [0.9, 1] }, { delay: stagger(0.06, { startDelay: 0.85 }), duration: 0.6, ease });
    animate('.hero-scroll', { opacity: [0, 1] }, { delay: 1.4, duration: 0.8 });
    animate('.nav', { opacity: [0, 1], y: [-20, 0] }, { delay: 0.2, duration: 0.8, ease });

    // Letters jump on hover
    document.querySelectorAll('.hero-title .char').forEach(ch => {
        ch.addEventListener('pointerenter', () => {
            animate(ch, { y: [0, -18, 0], rotate: [0, -6, 0] }, { duration: 0.6, ease: 'easeOut' });
        });
    });

    // Section headers
    inView('.section-head', head => {
        animate(head, { opacity: [0, 1], y: [24, 0] }, { duration: 0.8, ease });
    }, { margin: '0px 0px -10% 0px' });

    // Cards stagger in per grid
    document.querySelectorAll('#ranksGrid, #gearGrid, #specsGrid, #gameSettingsContainer').forEach(grid => {
        const items = grid.querySelectorAll('[data-reveal-item], .game-panel.active .panel');
        items.forEach(i => { i.style.opacity = '0'; });
        inView(grid, () => {
            animate(items, { opacity: [0, 1], y: [40, 0], scale: [0.97, 1] },
                { delay: stagger(0.06), duration: 0.8, ease });
        }, { margin: '0px 0px -10% 0px' });
    });
}

// ---------- Start ----------

renderProfile();
renderTicker();
renderRanks();
renderGear();
renderSpecs();
renderGames();
setupPointerEffects();
setupScroll();
setupMotion();
