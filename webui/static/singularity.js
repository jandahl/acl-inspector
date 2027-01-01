const DATA = window.SINGULARITY_DATA || {};

const themePalettes = DATA.themes || {};
const themeNames = DATA.themeNames || {};
const THEME_KEY = DATA.themeStorageKey || 'acl.singularity.theme';
const DEFAULT_THEME = DATA.defaultTheme || (themePalettes.dark ? 'dark' : 'light');
let activeTheme = null;
let storedPreference = null;

const selectors = {
  themeToggle: document.querySelector('[data-role="theme-toggle"]'),
  settingsToggle: document.querySelector('[data-role="settings-toggle"]'),
  settingsOverlay: document.querySelector('[data-role="settings-overlay"]'),
  settingsClose: document.querySelector('[data-role="settings-close"]'),
  rankingPopularity: document.querySelector('[data-role="ranking-popularity"]'),
  rankingPopularityValue: document.querySelector('[data-role="ranking-popularity-value"]'),
  rankingHome: document.querySelector('[data-role="ranking-home"]'),
  rankingHomeValue: document.querySelector('[data-role="ranking-home-value"]'),
  motionForeground: document.querySelector('[data-role="motion-foreground"]'),
  motionForegroundValue: document.querySelector('[data-role="motion-foreground-value"]'),
  motionBackground: document.querySelector('[data-role="motion-background"]'),
  motionBackgroundValue: document.querySelector('[data-role="motion-background-value"]'),
};

const settingsTabs = Array.from(document.querySelectorAll('[data-role="settings-tab"]'));
const settingsPanels = Array.from(document.querySelectorAll('[data-role="settings-panel"]'));

const PREFERENCES_KEY = 'acl.singularity.prefs';
const defaultPreferences = {
  ranking: {
    popularity: 0.6,
    home: 0.4,
  },
  motion: {
    foreground: 260,
    background: 120,
  },
};

let preferences = loadPreferences();
let settingsOpen = false;
let lastFocusedElement = null;

function setToggleState(kind) {
  if (!selectors.themeToggle) {
    return;
  }
  const isLight = kind === 'light';
  selectors.themeToggle.setAttribute('aria-pressed', String(isLight));
  const themeName = themeNames[kind] || kind;
  selectors.themeToggle.setAttribute('title', `Theme: ${themeName}`);
}

function applyTheme(kind, persist = false) {
  if (!document.body || !themePalettes[kind]) {
    return false;
  }
  const palette = themePalettes[kind];
  Object.entries(palette).forEach(([token, value]) => {
    document.body.style.setProperty(`--sg-${token}`, value);
  });
  document.body.dataset.theme = kind;
  setToggleState(kind);
  activeTheme = kind;
  if (persist) {
    storedPreference = kind;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(THEME_KEY, kind);
      }
    } catch (err) {
      /* ignore storage errors */
    }
  }
  return true;
}

function readStoredTheme() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(THEME_KEY);
    }
  } catch (err) {
    return null;
  }
  return null;
}

function resolveSystemTheme() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return null;
  }
  if (window.matchMedia('(prefers-color-scheme: light)').matches && themePalettes.light) {
    return 'light';
  }
  if (window.matchMedia('(prefers-color-scheme: dark)').matches && themePalettes.dark) {
    return 'dark';
  }
  return null;
}

function handleSystemThemeChange(event) {
  if (storedPreference) {
    return;
  }
  const next = event.matches ? 'dark' : 'light';
  if (themePalettes[next]) {
    applyTheme(next, false);
  }
}

function initThemeControls() {
  const stored = readStoredTheme();
  if (stored && themePalettes[stored]) {
    storedPreference = stored;
    applyTheme(stored, false);
  } else {
    const system = resolveSystemTheme();
    if (!applyTheme(system || DEFAULT_THEME, false)) {
      const first = Object.keys(themePalettes)[0];
      if (first) {
        applyTheme(first, false);
      }
    }
  }

  if (selectors.themeToggle) {
    selectors.themeToggle.addEventListener('click', () => {
      const kinds = Object.keys(themePalettes);
      if (!kinds.length) {
        return;
      }
      let next = 'light';
      if (activeTheme === 'light' && themePalettes.dark) {
        next = 'dark';
      } else if (activeTheme === 'dark' && themePalettes.light) {
        next = 'light';
      } else if (activeTheme && kinds.length > 1) {
        const index = kinds.indexOf(activeTheme);
        next = kinds[(index + 1) % kinds.length];
      } else if (!themePalettes[next]) {
        next = kinds[0];
      }
      applyTheme(next, true);
    });
  }

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleSystemThemeChange);
    } else if (typeof media.addListener === 'function') {
      media.addListener(handleSystemThemeChange);
    }
  }

  if (!activeTheme && document.body) {
    const fallback = document.body.dataset.theme || DEFAULT_THEME;
    setToggleState(fallback);
  }
}

function clonePreferences(source) {
  return JSON.parse(JSON.stringify(source));
}

function loadPreferences() {
  const base = clonePreferences(defaultPreferences);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(PREFERENCES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (parsed.ranking && typeof parsed.ranking === 'object') {
            if (!Number.isNaN(Number(parsed.ranking.popularity))) {
              base.ranking.popularity = Number(parsed.ranking.popularity);
            }
            if (!Number.isNaN(Number(parsed.ranking.home))) {
              base.ranking.home = Number(parsed.ranking.home);
            }
          }
          if (parsed.motion && typeof parsed.motion === 'object') {
            if (!Number.isNaN(Number(parsed.motion.foreground))) {
              base.motion.foreground = Number(parsed.motion.foreground);
            }
            if (!Number.isNaN(Number(parsed.motion.background))) {
              base.motion.background = Number(parsed.motion.background);
            }
          }
        }
      }
    }
  } catch (err) {
    /* ignore corrupted preferences */
  }
  return base;
}

function savePreferences() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    }
  } catch (err) {
    /* ignore storage failures */
  }
}

function getRankingWeights() {
  return preferences.ranking;
}

function formatWeight(value) {
  return Number.parseFloat(value).toFixed(1);
}

function computeItemScore(item, index) {
  const weights = getRankingWeights();
  const baseScore =
    typeof item.score === 'number'
      ? -item.score
      : -(typeof item.rank === 'number' ? item.rank : index);
  const popularitySignal =
    typeof item.popularity === 'number'
      ? item.popularity
      : Number((item.signals && item.signals.popularity) || 0);
  let scopeBoost = 0;
  if (item.home === 'home') {
    scopeBoost = weights.home;
  } else if (item.home === 'probable') {
    scopeBoost = weights.home * 0.5;
  }
  return baseScore + popularitySignal * weights.popularity + scopeBoost;
}

function rankSuggestions(items) {
  return (items || [])
    .map((entry, idx) => ({
      entry,
      idx,
      score: computeItemScore(entry, idx),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return a.idx - b.idx;
    })
    .map((payload) => payload.entry);
}

function rerenderSuggestions() {
  const input = document.querySelector('#acl-core-search input');
  if (input?.value) input.dispatchEvent(new Event('input', { bubbles: true }));
}

function applyMotionPreferences() {
  const fg = preferences.motion.foreground;
  const stage = Math.round(fg * 1.05);
  const search = Math.round(fg * 1.2);
  const delayStep = Math.max(10, Math.round(fg / 8));
  const bg = preferences.motion.background;
  const halo = Math.round(bg * 1.1);
  if (document.body) {
    document.body.style.setProperty('--sg-motion-foreground', `${fg}ms`);
    document.body.style.setProperty('--sg-motion-stage', `${stage}ms`);
    document.body.style.setProperty('--sg-motion-search', `${search}ms`);
    document.body.style.setProperty('--sg-motion-delay-step', `${delayStep}ms`);
    document.body.style.setProperty('--sg-motion-background', `${bg}s`);
    document.body.style.setProperty('--sg-motion-halo', `${halo}s`);
  }
}

function refreshRankingView() {
  if (selectors.rankingPopularity) {
    selectors.rankingPopularity.value = String(preferences.ranking.popularity);
  }
  if (selectors.rankingHome) {
    selectors.rankingHome.value = String(preferences.ranking.home);
  }
  if (selectors.rankingPopularityValue) {
    selectors.rankingPopularityValue.textContent = `${formatWeight(preferences.ranking.popularity)}`;
  }
  if (selectors.rankingHomeValue) {
    selectors.rankingHomeValue.textContent = `${formatWeight(preferences.ranking.home)}`;
  }
}

function refreshMotionView() {
  if (selectors.motionForeground) {
    selectors.motionForeground.value = String(preferences.motion.foreground);
  }
  if (selectors.motionBackground) {
    selectors.motionBackground.value = String(preferences.motion.background);
  }
  if (selectors.motionForegroundValue) {
    selectors.motionForegroundValue.textContent = `${Math.round(preferences.motion.foreground)} ms`;
  }
  if (selectors.motionBackgroundValue) {
    selectors.motionBackgroundValue.textContent = `${Math.round(preferences.motion.background)} s`;
  }
  applyMotionPreferences();
}

function refreshSettingsView() {
  refreshRankingView();
  refreshMotionView();
}

function activateSettingsTab(tabName) {
  const activeName = tabName || 'general';
  settingsTabs.forEach((button) => {
    const isActive = button.dataset.tab === activeName;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
  settingsPanels.forEach((panel) => {
    const isActive = panel.dataset.tab === activeName;
    panel.classList.toggle('is-active', isActive);
    panel.hidden = !isActive;
  });
}

function openSettings(tabName = 'motion') {
  if (!selectors.settingsOverlay) {
    return;
  }
  settingsOpen = true;
  lastFocusedElement = document.activeElement;
  selectors.settingsOverlay.hidden = false;
  refreshSettingsView();
  activateSettingsTab(tabName);
  window.setTimeout(() => {
    const target = settingsTabs.find((button) => button.dataset.tab === tabName) || settingsTabs[0];
    if (target) {
      target.focus();
    }
  }, 0);
}

function closeSettings() {
  if (!selectors.settingsOverlay) {
    return;
  }
  selectors.settingsOverlay.hidden = true;
  settingsOpen = false;
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
  lastFocusedElement = null;
}

function handleRankingChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  const value = Number(target.value);
  if (Number.isNaN(value)) {
    return;
  }
  if (target === selectors.rankingPopularity) {
    preferences.ranking.popularity = value;
  } else if (target === selectors.rankingHome) {
    preferences.ranking.home = value;
  }
  refreshRankingView();
  savePreferences();
  rerenderSuggestions();
}

function handleMotionChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) {
    return;
  }
  const value = Number(target.value);
  if (Number.isNaN(value)) {
    return;
  }
  if (target === selectors.motionForeground) {
    preferences.motion.foreground = value;
  } else if (target === selectors.motionBackground) {
    preferences.motion.background = value;
  }
  refreshMotionView();
  savePreferences();
  rerenderSuggestions();
}

function handleGlobalKeydown(event) {
  if (event.key === 'Escape' && settingsOpen) {
    event.preventDefault();
    closeSettings();
  }
}

function initEvents() {
  if (selectors.settingsToggle) {
    selectors.settingsToggle.addEventListener('click', () => openSettings('motion'));
  }
  if (selectors.settingsOverlay) {
    selectors.settingsOverlay.addEventListener('click', (event) => {
      if (event.target === selectors.settingsOverlay) {
        closeSettings();
      }
    });
  }
  if (selectors.settingsClose) {
    selectors.settingsClose.addEventListener('click', () => closeSettings());
  }
  settingsTabs.forEach((button) => {
    button.addEventListener('click', () => activateSettingsTab(button.dataset.tab || 'general'));
  });
  if (selectors.rankingPopularity) {
    selectors.rankingPopularity.addEventListener('input', handleRankingChange);
  }
  if (selectors.rankingHome) {
    selectors.rankingHome.addEventListener('input', handleRankingChange);
  }
  if (selectors.motionForeground) {
    selectors.motionForeground.addEventListener('input', handleMotionChange);
  }
  if (selectors.motionBackground) {
    selectors.motionBackground.addEventListener('input', handleMotionChange);
  }
  document.addEventListener('keydown', handleGlobalKeydown);
}

function init() {
  initThemeControls();
  initEvents();
  refreshSettingsView();
  activateSettingsTab('general');
}

init();

window.aclRankSuggestions = rankSuggestions;
