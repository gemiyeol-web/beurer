
(function() {
const APP_ID = 'beurer';
const APP_CATEGORY = 'BRAND HUB';

const PREF_KEY = 'zalnet_app_theme_pref';

const DEFAULT_ACCENT = '#f97316';
const DEFAULT_ACCENT_RGB = '249, 115, 22';
const DEFAULT_ICON_BG = 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)';
const DEFAULT_LIGHT_TEXT = '#c2410c';
const DEFAULT_DARK_TEXT = '#fb923c';
const APP_SVG_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v3.5M12 18.5V22M4.93 4.93l2.48 2.48M16.59 16.59l2.48 2.48M2 12h3.5M18.5 12H22M4.93 19.07l2.48-2.48M16.59 7.41l2.48-2.48"/><circle cx="12" cy="12" r="4" fill="rgba(255,255,255,0.22)"/></svg>';
const PALETTE_BY_HEX = {
'#f97316': { iconBg: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)', lightText: '#c2410c', darkText: '#fb923c' },
'#0ea5e9': { iconBg: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)', lightText: '#0369a1', darkText: '#38bdf8' },
'#8b5cf6': { iconBg: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)', lightText: '#6d28d9', darkText: '#a78bfa' },
'#10b981': { iconBg: 'linear-gradient(135deg, #34d399 0%, #059669 100%)', lightText: '#047857', darkText: '#34d399' },
'#f59e0b': { iconBg: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)', lightText: '#b45309', darkText: '#fbbf24' },
'#14b8a6': { iconBg: 'linear-gradient(135deg, #2dd4bf 0%, #0d9488 100%)', lightText: '#0f766e', darkText: '#2dd4bf' },
'#6366f1': { iconBg: 'linear-gradient(135deg, #818cf8 0%, #4f46e5 100%)', lightText: '#4338ca', darkText: '#818cf8' },
'#f43f5e': { iconBg: 'linear-gradient(135deg, #fb7185 0%, #e11d48 100%)', lightText: '#be123c', darkText: '#fb7185' },
'#64748b': { iconBg: 'linear-gradient(135deg, #64748b 0%, #334155 100%)', lightText: '#334155', darkText: '#94a3b8' }
};
let launcherTheme = null;


function getSystemTheme() {
return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
}
function getSavedPref() {
try {
const v = window.localStorage.getItem(PREF_KEY);
if(!v && window.parent===window) return localStorage.getItem('zalnet_theme')==='dark'?'dark':'light'; return (v === 'light' || v === 'dark' || v === 'sync') ? v : 'sync';
} catch (_) { return 'sync'; }
}
function applyAccentVars(payload) {
const root = document.documentElement;
const accent = (payload && payload.accent) || DEFAULT_ACCENT;
const rgb = (payload && payload.accentRgb) || DEFAULT_ACCENT_RGB;
const matched = PALETTE_BY_HEX[String(accent).toLowerCase()];
const iconBg = (payload && payload.iconBg) || (matched && matched.iconBg) || DEFAULT_ICON_BG;
const lightText = (payload && payload.accentTextLight) || (matched && matched.lightText) || DEFAULT_LIGHT_TEXT;
const darkText = (payload && payload.accentTextDark) || (matched && matched.darkText) || DEFAULT_DARK_TEXT;
root.style.setProperty('--z-accent', accent);root.style.setProperty('--desk-accent',accent);
root.style.setProperty('--z-accent-rgb', rgb);
root.style.setProperty('--z-icon-bg', iconBg);
root.style.setProperty('--z-accent-text-light', lightText);
root.style.setProperty('--z-accent-text-dark', darkText);
root.style.setProperty('--z-accent-text', root.classList.contains('zalnet-dark') ? darkText : lightText);
}
function syncToggleUI(pref) {
document.querySelectorAll('.zalnet-theme-opt').forEach((btn) => {
const active = btn.getAttribute('data-theme-pref') === pref;
btn.classList.toggle('is-active', active);
btn.setAttribute('aria-pressed', active ? 'true' : 'false');
});
}
function applyUnifiedTheme(prefOverride) {
const pref = prefOverride || getSavedPref();
const resolved = pref === 'sync' ? (launcherTheme || getSystemTheme()) : pref;
const root = document.documentElement;
root.classList.toggle('zalnet-dark', resolved === 'dark');
root.classList.toggle('zalnet-light', resolved !== 'dark');
root.classList.toggle('dark', resolved === 'dark');
 root.classList.toggle('theme-dark',resolved==='dark');
 const label=document.getElementById('z-lg-theme-lbl');
 if(label) label.textContent=resolved==='dark'?'라이트 모드':'다크 모드';
root.setAttribute('data-zalnet-theme', resolved);
root.setAttribute('data-zalnet-pref', pref);
const lt = root.style.getPropertyValue('--z-accent-text-light') || DEFAULT_LIGHT_TEXT;
const dt = root.style.getPropertyValue('--z-accent-text-dark') || DEFAULT_DARK_TEXT;
root.style.setProperty('--z-accent-text', resolved === 'dark' ? dt : lt);
syncToggleUI(pref);
}
window.setZalnetAppThemePref = function(pref) {
if (pref !== 'sync' && pref !== 'light' && pref !== 'dark') return;
try { window.localStorage.setItem(PREF_KEY, pref); } catch (_) {}
applyUnifiedTheme(pref);
};
function stripLeadingSymbols(str) {
return String(str || '').replace(/^[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\uFE0F\u200D\u20E3◼■●◆★☆•·\s]+/u, '');
}
function mountUnifiedSeriesHeader() {
const headerEl = document.querySelector('body > header, .container > header, header');
if (headerEl) headerEl.classList.add('zalnet-header-branded');
const titleEl = document.querySelector('body > header h1, .container > header h1, header h1, h1');
if (!titleEl || titleEl.querySelector('.zalnet-series-title-col')) return;
const preservedNodes = [];
const cloneForText = titleEl.cloneNode(true);
cloneForText.querySelectorAll('.zalnet-app-icon-squircle, i, svg, img').forEach((n) => n.remove());
Array.from(titleEl.children).forEach((ch) => {
if (ch.classList.contains('zalnet-app-icon-squircle')) return;
const txt = (ch.textContent || '').trim();
if (ch.tagName === 'BUTTON' || ch.tagName === 'A' || /^v\d+(?:[._]\d+)*$/i.test(txt)) {
preservedNodes.push(ch);
}
});
cloneForText.querySelectorAll('button, a').forEach((n) => n.remove());
const rawTitle = stripLeadingSymbols((cloneForText.textContent || '').replace(/\s+/g, ' ').trim());
if (!rawTitle) return;
const wordsMatch = rawTitle.match(/^(\S+)(\s+[\s\S]+)$/);
const nameRow = document.createElement('span');
nameRow.className = 'zalnet-series-name-row';
if (wordsMatch) {
const w1 = document.createElement('span');
w1.className = 'zalnet-title-accent-word';
w1.textContent = wordsMatch[1];
const wRest = document.createElement('span');
wRest.className = 'zalnet-title-rest-word';
wRest.textContent = wordsMatch[2];
nameRow.appendChild(w1);
nameRow.appendChild(wRest);
} else {
const w1 = document.createElement('span');
w1.className = 'zalnet-title-accent-word';
w1.textContent = rawTitle;
nameRow.appendChild(w1);
}
preservedNodes.forEach((pNode) => nameRow.appendChild(pNode));
const eyebrow = document.createElement('span');
eyebrow.className = 'zalnet-series-eyebrow';
eyebrow.innerHTML = '<span>ZALNET SUITE</span><span>·</span><span class="zalnet-series-eyebrow-cat">' + APP_CATEGORY + '</span>';
const titleCol = document.createElement('span');
titleCol.className = 'zalnet-series-title-col';
titleCol.appendChild(eyebrow);
titleCol.appendChild(nameRow);
const iconWrap = document.createElement('span');
iconWrap.className = 'zalnet-app-icon-squircle';
iconWrap.setAttribute('aria-hidden', 'true');
iconWrap.innerHTML = APP_SVG_ICON;
titleEl.innerHTML = '';
titleEl.classList.add('zalnet-branded-title');
titleEl.appendChild(iconWrap);
titleEl.appendChild(titleCol);
}
function attachLauncherCardEffects() {
['body > section > div > div', '.kpi-card', '.date-summary-kpi', '.upload-card', '.mini-upload-card'].forEach((sel) => {
document.querySelectorAll(sel).forEach((el) => {
if (!el.closest('#custom-modal, .modal-backdrop, #floatingHoverPopup')) el.classList.add('zalnet-fx-card');
});
});
['.table-card', '.action-bar', 'main .bg-white.rounded-2xl', 'main .bg-white.rounded-xl'].forEach((sel) => {
document.querySelectorAll(sel).forEach((el) => {
if (!el.classList.contains('zalnet-fx-card') && !el.closest('#custom-modal, .modal-backdrop')) el.classList.add('zalnet-fx-panel');
});
});
}
function mountThemeSwitcher() {
document.querySelectorAll('.zalnet-theme-switch').forEach((el) => el.remove());
const wrap = document.createElement('div');
wrap.id = 'zalnet-theme-switch';
wrap.className = 'zalnet-theme-switch';
wrap.setAttribute('role', 'group');
wrap.setAttribute('aria-label', '앱 테마 설정');
wrap.title = '연동: 런처 테마 따라가기 / 라이트·다크: 이 앱만 개별 지정';
wrap.innerHTML =
'<button type="button" class="zalnet-theme-opt" data-theme-pref="sync" onclick="setZalnetAppThemePref(\'sync\')">연동</button>' +
'<button type="button" class="zalnet-theme-opt" data-theme-pref="light" onclick="setZalnetAppThemePref(\'light\')" title="라이트 모드">☀</button>' +
'<button type="button" class="zalnet-theme-opt" data-theme-pref="dark" onclick="setZalnetAppThemePref(\'dark\')" title="다크 모드">🌙</button>';
const slot = document.querySelector('header .header-actions, body > header .flex.flex-wrap.items-center.gap-1\\.5');
if (slot) {
wrap.style.marginLeft = '6px';
slot.appendChild(wrap);
} else {
wrap.classList.add('is-floating');
document.body.appendChild(wrap);
}
syncToggleUI(getSavedPref());
}
function initZalnetSkin() {

mountUnifiedSeriesHeader();
attachLauncherCardEffects();
mountThemeSwitcher();


}
if (window.__ZALNET_INITIAL_THEME__) {
if (window.__ZALNET_INITIAL_THEME__.theme === 'dark' || window.__ZALNET_INITIAL_THEME__.theme === 'light') {
launcherTheme = window.__ZALNET_INITIAL_THEME__.theme;
}
applyAccentVars(window.__ZALNET_INITIAL_THEME__);
} else {
applyAccentVars(null);
}
applyUnifiedTheme();
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', initZalnetSkin);
} else {
initZalnetSkin();
}
window.addEventListener('message', function(ev) {
const msg = ev.data;
if (!msg || typeof msg !== 'object') return;
if (msg.type === 'ZALNET_THEME_SYNC' && ev.source === window.parent) {
if (msg.theme === 'dark' || msg.theme === 'light') launcherTheme = msg.theme;
applyAccentVars(msg);
applyUnifiedTheme();
}
});
if (window.matchMedia) {
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function() {
if (getSavedPref() === 'sync' && !launcherTheme) applyUnifiedTheme('sync');
});
}
try {
if (window.parent && window.parent !== window) {
window.parent.postMessage({ type: 'ZALNET_THEME_REQUEST', appId: APP_ID }, '*');
}
} catch (_) {}
})();
