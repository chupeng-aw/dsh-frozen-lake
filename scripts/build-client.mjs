// Zero-dependency builder: wraps the 5 ES modules into isolated IIFEs inside a single
// self-contained DSH client bundle (window.__ModuleLoader__.load) with live
// plugin-detail settings panel (plugins.bundle.config).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const outFile = path.join(rootDir, 'client.js');

/**
 * Strip ES module import/export syntax from a source file and return
 * { body, exports[] } suitable for wrapping in an IIFE.
 */
function transformModule(code, fileName) {
  let text = code.replace(/\r\n/g, '\n');

  // Remove import statements (single-line and multi-line)
  text = text.replace(/^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"][^'"]+['"];?\s*$/gm, '');

  const exportedNames = new Set();

  // Remove re-export statements like: export { HockeyScene, SkatingScene, SnowballScene };
  text = text.replace(/^\s*export\s*\{([^}]+)\};?\s*$/gm, (_, list) => {
    for (const part of list.split(',')) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      const m = cleaned.match(/^(\w+)(?:\s+as\s+(\w+))?$/);
      if (m) exportedNames.add(m[1]);
    }
    return '';
  });

  // Convert `export class Foo`, `export function foo`, `export const foo`, `export let foo`
  text = text.replace(/^\s*export\s+(class|function|const|let|var)\s+(\w+)/gm, (_, kw, name) => {
    exportedNames.add(name);
    return `${kw} ${name}`;
  });

  if (/\bexport\s+/.test(text)) {
    throw new Error(`Unhandled export syntax remaining in ${fileName}`);
  }
  if (/^\s*import\s+/m.test(text)) {
    throw new Error(`Unhandled import syntax remaining in ${fileName}`);
  }

  return { body: text, exports: [...exportedNames] };
}

function wrapIIFE(varName, fileName, injectedVars = []) {
  const raw = fs.readFileSync(path.join(srcDir, fileName), 'utf8');
  const { body, exports } = transformModule(raw, fileName);
  const destructure = injectedVars.length > 0 ? injectedVars.join('\n') + '\n' : '';
  return `    // ---- ${fileName} ----
    const ${varName} = (function () {
${destructure}${body}
      return { ${exports.join(', ')} };
    })();`;
}

const iceMod = wrapIIFE('__IceMod', 'ice-surface.js');
const spritesMod = wrapIIFE('__SpritesMod', 'sprites.js');
const snowballMod = wrapIIFE('__SnowballMod', 'scene-snowball.js', [
  '      const { PALETTES, drawMiniaturePerson, drawSnowman, drawFlyingSnowball } = __SpritesMod;',
]);
const playMod = wrapIIFE('__PlayMod', 'scenes-play.js', [
  '      const { PALETTES, drawMiniaturePerson, drawHockeySkater, drawHockeyGoalie, drawTopDownGoalNet } = __SpritesMod;',
]);
const scenesMod = wrapIIFE('__ScenesMod', 'scenes.js', [
  '      const { HockeyScene, SkatingScene } = __PlayMod;',
  '      const { SnowballScene } = __SnowballMod;',
  '      const { PALETTES, drawMiniaturePerson, drawTopDownFishingTent, drawWoodenSled, drawFishingGearPack, drawVerticalIceAuger, drawMiniFish } = __SpritesMod;',
]);

const clientBundle = `window.__ModuleLoader__.load({
  id: 'dsh-frozen-lake',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const SKY_OVERFLOW = 40;
    const MIN_CARD_WIDTH = 220;
    const MIN_CARD_HEIGHT = 48;
    const HOVER_RESUME_DELAY_MS = 500;
    const FULL_FREEZE_DURATION_SEC = 1.35;
    const QUICK_FREEZE_DURATION_SEC = 0.35;
    const MELT_DURATION_SEC = 0.26;
    const STORAGE_KEY = 'dsh-frozen-lake:settings:v1';
    const STYLE_ID = 'dsh-frozen-lake-style';
    let styleRefCount = 0;

    function ensureBlurStyle() {
      styleRefCount += 1;
      if (typeof document === 'undefined' || !document.head) return;
      if (document.getElementById(STYLE_ID)) return;
      const el = document.createElement('style');
      el.id = STYLE_ID;
      el.textContent =
        '[data-composer-card][data-dsh-frozen-active="1"] > :not([data-dsh-plugin="frozen-lake"]):not([data-composer-overlay]) { ' +
        'filter: blur(var(--dsh-frozen-blur, 0px)); ' +
        '}';
      document.head.appendChild(el);
    }

    function releaseBlurStyle() {
      styleRefCount = Math.max(0, styleRefCount - 1);
      if (styleRefCount > 0 || typeof document === 'undefined') return;
      const el = document.getElementById(STYLE_ID);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }

    function getTargetBlurPx(opacity) {
      return 0.7 + 1.35 * opacity;
    }

${iceMod}

${spritesMod}

${snowballMod}

${playMod}

${scenesMod}

    const { IceSurface, drawSuperellipseRectPath } = __IceMod;
    const { SCENE_ORDER, SCENE_META, createScene } = __ScenesMod;

    function parseCornerShapeK(cs) {
      const raw = (cs.getPropertyValue('corner-shape') || '').trim().toLowerCase();
      if (!raw || raw === 'round') return 1;
      if (raw === 'squircle') return 2;
      if (raw === 'bevel') return 0;
      const m = raw.match(/superellipse\(\s*([+-]?\d*\.?\d+)\s*\)/);
      if (m) {
        const val = parseFloat(m[1]);
        if (Number.isFinite(val)) return val;
      }
      return 1;
    }

    function parseRadii(cs) {
      return [
        parseFloat(cs.borderTopLeftRadius) || 0,
        parseFloat(cs.borderTopRightRadius) || 0,
        parseFloat(cs.borderBottomRightRadius) || 0,
        parseFloat(cs.borderBottomLeftRadius) || 0,
      ];
    }

    function getIceFrameShadow(theme) {
      return theme === 'dark'
        ? 'inset 0 0 0 1.25px rgba(176, 220, 255, 0.54), inset 0 0 0 2.3px rgba(255, 255, 255, 0.28), 0 0 0 0.5px rgba(176, 220, 255, 0.30)'
        : 'inset 0 0 0 1.25px rgba(136, 188, 238, 0.78), inset 0 0 0 2.3px rgba(255, 255, 255, 0.56), 0 0 0 0.5px rgba(136, 188, 238, 0.44)';
    }

    // ------------------------------------------------------------------------
    // Persistent Settings Store (localStorage, instant live propagation)
    // ------------------------------------------------------------------------
    const DEFAULT_SETTINGS = Object.freeze({
      idleDelaySec: 3.5,
      initialScene: 'fishing',
      autoCycle: true,
      restBetweenSec: 1.8,
      opacity: 1.0,
      freezeWhenFocused: true,
      showCloseButton: true,
    });

    function clampNum(val, min, max, fallback) {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, n));
    }

    function normalizeSettings(raw) {
      const src = raw && typeof raw === 'object' ? raw : {};
      const scene = SCENE_ORDER.includes(src.initialScene) ? src.initialScene : DEFAULT_SETTINGS.initialScene;
      return {
        idleDelaySec: Math.round(clampNum(src.idleDelaySec, 1.0, 30.0, DEFAULT_SETTINGS.idleDelaySec) * 2) / 2,
        initialScene: scene,
        autoCycle: typeof src.autoCycle === 'boolean' ? src.autoCycle : DEFAULT_SETTINGS.autoCycle,
        restBetweenSec: Math.round(clampNum(src.restBetweenSec, 0.0, 5.0, DEFAULT_SETTINGS.restBetweenSec) * 5) / 5,
        opacity: Math.round(clampNum(src.opacity, 0.4, 1.0, DEFAULT_SETTINGS.opacity) * 20) / 20,
        freezeWhenFocused: typeof src.freezeWhenFocused === 'boolean' ? src.freezeWhenFocused : DEFAULT_SETTINGS.freezeWhenFocused,
        showCloseButton: typeof src.showCloseButton === 'boolean' ? src.showCloseButton : DEFAULT_SETTINGS.showCloseButton,
      };
    }

    function loadSettings() {
      try {
        const text = window.localStorage.getItem(STORAGE_KEY);
        if (!text) return { ...DEFAULT_SETTINGS };
        return normalizeSettings(JSON.parse(text));
      } catch (_err) {
        return { ...DEFAULT_SETTINGS };
      }
    }

    function saveSettings(settings) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch (_err) {
        // Ignore storage quota or sandbox errors
      }
    }

    const SettingsStore = (function () {
      let current = loadSettings();
      const listeners = new Set();

      const notify = (prev) => {
        for (const fn of [...listeners]) {
          try {
            fn(current, prev);
          } catch (_err) {}
        }
      };

      return {
        get: () => ({ ...current }),
        update: (patch) => {
          const prev = current;
          current = normalizeSettings({ ...current, ...(patch || {}) });
          saveSettings(current);
          notify(prev);
          return { ...current };
        },
        reset: () => {
          const prev = current;
          current = { ...DEFAULT_SETTINGS };
          saveSettings(current);
          notify(prev);
          return { ...current };
        },
        subscribe: (fn) => {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
      };
    })();

    // ------------------------------------------------------------------------
    // DSH Composer Adapter — mounts non-invasively inside [data-composer-card]
    // ------------------------------------------------------------------------
    class DshFrozenLakeOverlay {
      constructor(cardEl, options = {}) {
        this.cardEl = cardEl;
        this.theme = options.theme === 'dark' ? 'dark' : 'light';
        this.reducedMotion = Boolean(options.reducedMotion);

        const cfg = normalizeSettings(options.settings || SettingsStore.get());
        this.idleDelayMs = cfg.idleDelaySec * 1000;
        this.restBetweenSec = cfg.restBetweenSec;
        this.autoCycle = cfg.autoCycle;
        this.opacity = cfg.opacity;
        this.freezeWhenFocused = cfg.freezeWhenFocused;
        this.showCloseButton = cfg.showCloseButton;
        this.initialScene = cfg.initialScene;

        this.state = 'melted'; // melted | freezing | resting | active | melting
        this.freezeMode = 'full'; // full | quick
        this.pausedByHover = false;
        this.pausedState = null; // active | resting | null
        this._preserveSceneOnMelt = false;
        this.freezeProgress = 0;
        this.restTimer = 0;
        this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(this.initialScene));
        this.scene = null;
        this.ice = new IceSurface();

        this.isHovered = false;
        this.dismissedUntilLeave = false;
        this.lastActivityAt = performance.now();
        this._idleTimer = 0;
        this._rafId = 0;
        this._lastTs = 0;
        this._width = 0;
        this._height = 0;
        this._dpr = 1;
        this._radii = [20, 20, 20, 20];
        this._cornerShapeK = 1;
        this._destroyed = false;
        this._origPosition = '';
        this._changedPosition = false;
        this._pointerX = -9999;
        this._pointerY = -9999;

        this._buildDOM();
        this._bindEvents();
        this._measure();
        this._scheduleIdleCheck();
      }

      _buildDOM() {
        ensureBlurStyle();
        const computed = window.getComputedStyle(this.cardEl);
        if (computed.position === 'static') {
          this._origPosition = this.cardEl.style.position;
          this.cardEl.style.position = 'relative';
          this._changedPosition = true;
        }

        this.root = document.createElement('div');
        this.root.className = 'dsh-frozen-lake-root';
        this.root.setAttribute('aria-hidden', 'true');
        this.root.setAttribute('data-dsh-plugin', 'frozen-lake');
        Object.assign(this.root.style, {
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          pointerEvents: 'none',
          overflow: 'visible',
          zIndex: '4',
        });

        this.iceShell = document.createElement('div');
        this.iceShell.className = 'dsh-frozen-lake-shell';
        Object.assign(this.iceShell.style, {
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          overflow: 'hidden',
          pointerEvents: 'none',
        });

        this.backdrop = document.createElement('div');
        this.backdrop.className = 'dsh-frozen-lake-backdrop';
        Object.assign(this.backdrop.style, {
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          pointerEvents: 'none',
          opacity: '0',
          background: this.theme === 'dark' ? 'rgba(130, 188, 238, 0.08)' : 'rgba(226, 243, 255, 0.16)',
        });

        this.iceCanvas = document.createElement('canvas');
        this.iceCanvas.className = 'dsh-frozen-lake-ice-canvas';
        Object.assign(this.iceCanvas.style, {
          position: 'absolute',
          inset: '0',
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          display: 'block',
        });
        this.iceCtx = this.iceCanvas.getContext('2d');
        this.canvas = this.iceCanvas;

        this.iceShell.appendChild(this.backdrop);
        this.iceShell.appendChild(this.iceCanvas);

        this.iceFrame = document.createElement('div');
        this.iceFrame.className = 'dsh-frozen-lake-frame';
        Object.assign(this.iceFrame.style, {
          position: 'absolute',
          inset: '0',
          borderRadius: 'inherit',
          boxSizing: 'border-box',
          pointerEvents: 'none',
          opacity: '0',
          boxShadow: getIceFrameShadow(this.theme),
        });

        this.sceneCanvas = document.createElement('canvas');
        this.sceneCanvas.className = 'dsh-frozen-lake-scene-canvas';
        Object.assign(this.sceneCanvas.style, {
          position: 'absolute',
          left: '0',
          top: '-' + SKY_OVERFLOW + 'px',
          width: '100%',
          height: 'calc(100% + ' + SKY_OVERFLOW + 'px)',
          pointerEvents: 'none',
          display: 'block',
        });
        this.sceneCtx = this.sceneCanvas.getContext('2d');

        // Dismiss button carries data-composer-overlay so InputBar.onCardMouseDown skips caret stealing
        this.closeBtn = document.createElement('button');
        this.closeBtn.type = 'button';
        this.closeBtn.title = '融化冰面';
        this.closeBtn.setAttribute('data-composer-overlay', '');
        this.closeBtn.textContent = '×';
        Object.assign(this.closeBtn.style, {
          position: 'absolute',
          top: '9px',
          right: '11px',
          width: '18px',
          height: '18px',
          borderRadius: '999px',
          border: '1px solid rgba(128, 166, 204, 0.34)',
          background: this.theme === 'dark' ? 'rgba(30, 46, 66, 0.56)' : 'rgba(255, 255, 255, 0.42)',
          color: this.theme === 'dark' ? '#cce4fa' : '#526c88',
          fontSize: '12px',
          lineHeight: '16px',
          textAlign: 'center',
          padding: '0',
          cursor: 'pointer',
          pointerEvents: 'none',
          opacity: '0',
          transition: 'opacity 160ms ease',
        });
        this.closeBtn.style.setProperty('corner-shape', 'round');
        this.closeBtn.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
        });
        this.closeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.dismissedUntilLeave = true;
          this.meltNow(false);
        });

        this.root.appendChild(this.iceShell);
        this.root.appendChild(this.iceFrame);
        this.root.appendChild(this.sceneCanvas);
        this.root.appendChild(this.closeBtn);
        this.cardEl.appendChild(this.root);
      }

      _hasInputFocus() {
        const active = document.activeElement;
        return Boolean(active && this.cardEl.contains(active) && active !== this.closeBtn);
      }

      _bindEvents() {
        this._onPointerEnter = () => {
          this.isHovered = true;
          this.lastActivityAt = performance.now();
          if (this.state === 'active' || this.state === 'resting' || this.state === 'freezing') {
            this.pauseForHover();
          }
        };
        this._onPointerLeave = () => {
          this.isHovered = false;
          this.dismissedUntilLeave = false;
          this.lastActivityAt = performance.now();
          this._scheduleIdleCheck();
        };
        this._onFocusIn = () => {
          if (!this.freezeWhenFocused) {
            this.lastActivityAt = performance.now();
            this.meltNow(false);
          }
        };
        this._onFocusOut = () => {
          if (!this.freezeWhenFocused) {
            this.lastActivityAt = performance.now();
            this._scheduleIdleCheck();
          }
        };
        this._onPointerDown = () => {
          this.lastActivityAt = performance.now();
          if (this.state === 'active' || this.state === 'resting' || this.state === 'freezing') {
            this.pauseForHover();
          } else {
            this._scheduleIdleCheck();
          }
        };
        this._onContentActivity = (e) => {
          if (e && e.type === 'keydown') {
            const k = e.key;
            if (k === 'Shift' || k === 'Control' || k === 'Alt' || k === 'Meta' || k === 'CapsLock') {
              return;
            }
          }
          this.lastActivityAt = performance.now();
          this.meltNow(false);
        };
        this._onWindowPointerMove = (e) => {
          this._pointerX = e.clientX;
          this._pointerY = e.clientY;
          if (!this.isHovered && (this.state === 'active' || this.state === 'resting' || this.state === 'freezing')) {
            const rect = this.cardEl.getBoundingClientRect();
            if (
              e.clientX >= rect.left &&
              e.clientX <= rect.right &&
              e.clientY >= rect.top &&
              e.clientY <= rect.bottom
            ) {
              this.isHovered = true;
              this.lastActivityAt = performance.now();
              this.pauseForHover();
            }
          }
        };
        this._onVisibility = () => {
          if (document.hidden) {
            this._stopLoop();
            this._clearIdleTimer();
          } else if (this.state !== 'melted') {
            this._lastTs = performance.now();
            this._startLoop();
          } else {
            this._scheduleIdleCheck();
          }
        };

        this.cardEl.addEventListener('pointerenter', this._onPointerEnter, { passive: true });
        this.cardEl.addEventListener('pointerleave', this._onPointerLeave, { passive: true });
        this.cardEl.addEventListener('focusin', this._onFocusIn, { passive: true });
        this.cardEl.addEventListener('focusout', this._onFocusOut, { passive: true });
        this.cardEl.addEventListener('pointerdown', this._onPointerDown, { capture: true, passive: true });
        this.cardEl.addEventListener('keydown', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('beforeinput', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('input', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('compositionstart', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('paste', this._onContentActivity, { capture: true, passive: true });
        this.cardEl.addEventListener('drop', this._onContentActivity, { capture: true, passive: true });
        window.addEventListener('pointermove', this._onWindowPointerMove, { capture: true, passive: true });
        this._onWindowResize = () => this._measure();
        window.addEventListener('resize', this._onWindowResize, { passive: true });
        document.addEventListener('visibilitychange', this._onVisibility);

        this._ro = new ResizeObserver(() => this._measure());
        this._ro.observe(this.cardEl);

        this._mo = new MutationObserver(() => {
          if (this._destroyed) return;
          if (this._hasBlockingContent()) {
            this.meltNow(false);
          } else if (this.state === 'melted' && !this._idleTimer) {
            this._scheduleIdleCheck();
          }
        });
        this._mo.observe(this.cardEl, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['data-composer-chip', 'data-composer-command', 'data-composer-quote', 'data-composer-composing', 'data-composer-placeholder', 'style', 'class', 'hidden'],
        });
      }

      applySettings(nextRaw, prevRaw) {
        const next = normalizeSettings(nextRaw);
        const prev = normalizeSettings(prevRaw || {
          idleDelaySec: this.idleDelayMs / 1000,
          initialScene: this.initialScene,
          autoCycle: this.autoCycle,
          restBetweenSec: this.restBetweenSec,
          opacity: this.opacity,
          freezeWhenFocused: this.freezeWhenFocused,
          showCloseButton: this.showCloseButton,
        });

        this.idleDelayMs = next.idleDelaySec * 1000;
        this.restBetweenSec = next.restBetweenSec;
        this.autoCycle = next.autoCycle;
        this.opacity = next.opacity;
        this.freezeWhenFocused = next.freezeWhenFocused;
        this.showCloseButton = next.showCloseButton;

        if (next.initialScene !== prev.initialScene) {
          this.initialScene = next.initialScene;
          this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(next.initialScene));
          if (this.state === 'active' || this.state === 'freezing' || this.state === 'resting') {
            this.ice.clearTrails();
            this.restTimer = 0;
            this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
            if (this.state === 'resting') this.state = 'active';
          } else if (this.pausedByHover) {
            this.pausedByHover = false;
            this.pausedState = null;
            this._preserveSceneOnMelt = false;
            this.scene = null;
            this.ice.clearTrails();
          }
        }

        if (!this.freezeWhenFocused && this._hasInputFocus()) {
          this.meltNow(false);
        } else if (this.state === 'melted' && next.idleDelaySec !== prev.idleDelaySec) {
          this._scheduleIdleCheck();
        } else if (this.state === 'melted' && next.freezeWhenFocused && !prev.freezeWhenFocused) {
          this.lastActivityAt = performance.now();
          this._scheduleIdleCheck();
        }

        this._render();
      }

      _isPointerInsideCard() {
        if (this.isHovered) return true;
        const rect = this.cardEl.getBoundingClientRect();
        return (
          this._pointerX >= rect.left &&
          this._pointerX <= rect.right &&
          this._pointerY >= rect.top &&
          this._pointerY <= rect.bottom
        );
      }

      _hasBlockingContent() {
        if (this._destroyed || this.reducedMotion || document.hidden || this.dismissedUntilLeave) return true;
        if (!this.cardEl.isConnected) return true;
        if (!this.freezeWhenFocused && this._hasInputFocus()) return true;

        const rect = this.cardEl.getBoundingClientRect();
        if (rect.width < MIN_CARD_WIDTH || rect.height < MIN_CARD_HEIGHT) return true;

        const inputEl = this.cardEl.querySelector('[data-composer-input]');
        if (inputEl) {
          const text = (inputEl.textContent || '').replace(/[\\u200B\\uFEFF\\s]+/g, '');
          if (text.length > 0) return true;
          const isTrigger = this.cardEl.querySelector('[data-composer-input][aria-haspopup="menu"]');
          if (!isTrigger && !this.cardEl.querySelector('[data-composer-placeholder]')) {
            return true;
          }
        }

        if (
          this.cardEl.querySelector(
            '[data-composer-chip], [data-composer-command], [data-composer-quote], [data-composer-text-ref], [data-composer-composing]'
          )
        ) {
          return true;
        }

        const overlays = this.cardEl.querySelectorAll('[data-composer-overlay]');
        for (let i = 0; i < overlays.length; i++) {
          const ov = overlays[i];
          if (ov === this.closeBtn) continue;
          const children = ov.children;
          for (let j = 0; j < children.length; j++) {
            const r = children[j].getBoundingClientRect();
            if (r.height > 2 && r.width > 2) return true;
          }
        }

        if (this.cardEl.querySelector('img, [data-attachment-id]')) {
          return true;
        }

        return false;
      }

      _isBusy() {
        return this._hasBlockingContent() || this._isPointerInsideCard();
      }

      _measure() {
        const rect = this.cardEl.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        const cs = window.getComputedStyle(this.cardEl);

        const bt = parseFloat(cs.borderTopWidth) || 0;
        const br = parseFloat(cs.borderRightWidth) || 0;
        const bb = parseFloat(cs.borderBottomWidth) || 0;
        const bl = parseFloat(cs.borderLeftWidth) || 0;
        this.root.style.top = (-bt) + 'px';
        this.root.style.right = (-br) + 'px';
        this.root.style.bottom = (-bb) + 'px';
        this.root.style.left = (-bl) + 'px';

        const rTL = cs.borderTopLeftRadius;
        const rTR = cs.borderTopRightRadius;
        const rBR = cs.borderBottomRightRadius;
        const rBL = cs.borderBottomLeftRadius;
        const cornerShape = (cs.getPropertyValue('corner-shape') || '').trim();
        const syncLayers = [this.root, this.iceShell, this.backdrop, this.iceFrame];
        for (let i = 0; i < syncLayers.length; i++) {
          const el = syncLayers[i];
          el.style.borderTopLeftRadius = rTL;
          el.style.borderTopRightRadius = rTR;
          el.style.borderBottomRightRadius = rBR;
          el.style.borderBottomLeftRadius = rBL;
          if (cornerShape) {
            el.style.setProperty('corner-shape', cornerShape);
          }
        }

        const radii = parseRadii(cs);
        const cornerShapeK = parseCornerShapeK(cs);

        this._width = w;
        this._height = h;
        this._dpr = dpr;
        this._radii = radii;
        this._cornerShapeK = cornerShapeK;

        if (w <= 0 || h <= 0) return;

        const pxW = Math.max(1, Math.round(w * dpr));
        const pxIceH = Math.max(1, Math.round(h * dpr));
        this.iceCanvas.width = pxW;
        this.iceCanvas.height = pxIceH;
        this.iceCtx.setTransform(pxW / w, 0, 0, pxIceH / h, 0, 0);

        const totalSceneH = h + SKY_OVERFLOW;
        const pxSceneH = Math.max(1, Math.round(totalSceneH * dpr));
        this.sceneCanvas.width = pxW;
        this.sceneCanvas.height = pxSceneH;
        this.sceneCtx.setTransform(pxW / w, 0, 0, pxSceneH / totalSceneH, 0, 0);

        this.ice.resize(w, h, radii, this.theme, null, {
          dpr,
          fullBleed: true,
          cornerShapeK,
        });
        if (this.scene) this.scene.resize(w, h);
        this._render();
      }

      _clearIdleTimer() {
        if (this._idleTimer) {
          window.clearTimeout(this._idleTimer);
          this._idleTimer = 0;
        }
      }

      _scheduleIdleCheck() {
        this._clearIdleTimer();
        if (this._destroyed || this.reducedMotion || document.hidden) return;
        const canResumePaused = this.pausedByHover && (Boolean(this.scene) || this.pausedState === 'resting');
        const targetDelayMs = canResumePaused ? HOVER_RESUME_DELAY_MS : this.idleDelayMs;
        const elapsed = performance.now() - this.lastActivityAt;
        const waitMs = Math.max(50, targetDelayMs - elapsed);
        this._idleTimer = window.setTimeout(() => {
          this._idleTimer = 0;
          if (this._destroyed) return;
          if (this._hasBlockingContent()) {
            this.pausedByHover = false;
            this.pausedState = null;
            this._preserveSceneOnMelt = false;
            this.scene = null;
            this.restTimer = 0;
            this.ice.clearTrails();
            this.lastActivityAt = performance.now();
            this._scheduleIdleCheck();
            return;
          }
          if (this._isPointerInsideCard()) {
            this.lastActivityAt = performance.now();
            this._scheduleIdleCheck();
            return;
          }
          const idleNow = performance.now() - this.lastActivityAt;
          if (idleNow < targetDelayMs) {
            this._scheduleIdleCheck();
            return;
          }
          if (this.state === 'melted') {
            if (this.pausedByHover && (Boolean(this.scene) || this.pausedState === 'resting')) {
              this.resumeFromHover();
            } else {
              this.freezeNow(null, true, 'full');
            }
          } else if (this.state === 'melting' && this._preserveSceneOnMelt) {
            this.resumeFromHover();
          }
        }, waitMs);
      }

      setTheme(theme) {
        const next = theme === 'dark' ? 'dark' : 'light';
        if (this.theme === next) return;
        this.theme = next;
        if (this._width > 0 && this._height > 0) {
          this.ice.resize(this._width, this._height, this._radii, next, null, {
            dpr: this._dpr,
            fullBleed: true,
            cornerShapeK: this._cornerShapeK,
          });
        } else {
          this.ice.theme = next;
        }
        if (this.backdrop) {
          this.backdrop.style.background = next === 'dark' ? 'rgba(130, 188, 238, 0.08)' : 'rgba(226, 243, 255, 0.16)';
        }
        if (this.iceFrame) {
          this.iceFrame.style.boxShadow = getIceFrameShadow(next);
        }
        if (this.closeBtn) {
          this.closeBtn.style.background = next === 'dark' ? 'rgba(30, 46, 66, 0.56)' : 'rgba(255, 255, 255, 0.42)';
          this.closeBtn.style.color = next === 'dark' ? '#cce4fa' : '#526c88';
        }
        this._render();
      }

      setReducedMotion(flag) {
        this.reducedMotion = Boolean(flag);
        if (this.reducedMotion) {
          this._clearIdleTimer();
          this.state = 'melted';
          this.freezeProgress = 0;
          this.scene = null;
          this.ice.clearTrails();
          this._stopLoop();
          this._render();
        } else if (this.state === 'melted') {
          this.lastActivityAt = performance.now();
          this._scheduleIdleCheck();
        }
      }

      freezeNow(sceneId = null, resetSeed = true, mode = 'full') {
        if (this._destroyed || this.reducedMotion) return;
        this._measure();
        if (this._width < MIN_CARD_WIDTH || this._height < MIN_CARD_HEIGHT) return;
        this._clearIdleTimer();
        this.pausedByHover = false;
        this.pausedState = null;
        this._preserveSceneOnMelt = false;
        this.freezeMode = mode === 'quick' ? 'quick' : 'full';
        if (resetSeed) this.ice.reseed();
        if (sceneId && SCENE_ORDER.includes(sceneId)) {
          this.sceneIndex = SCENE_ORDER.indexOf(sceneId);
        } else if (!this.autoCycle) {
          this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(this.initialScene));
        }
        this.restTimer = 0;
        this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
        this.state = this.freezeProgress >= 0.99 ? 'active' : 'freezing';
        this._lastTs = performance.now();
        this._startLoop();
      }

      pauseForHover() {
        this._clearIdleTimer();
        if (this.state === 'active' || this.state === 'resting' || this.state === 'freezing') {
          this.pausedState = this.state === 'resting' ? 'resting' : 'active';
          this.pausedByHover = true;
          this._preserveSceneOnMelt = true;
          this.state = 'melting';
          this._lastTs = performance.now();
          this._startLoop();
        }
      }

      resumeFromHover() {
        if (this._destroyed || this.reducedMotion || this._isBusy()) return;
        this._measure();
        if (this._width < MIN_CARD_WIDTH || this._height < MIN_CARD_HEIGHT) return;
        this._clearIdleTimer();
        if (!this.scene && this.pausedState !== 'resting') {
          this.freezeNow(null, true, 'full');
          return;
        }
        this.pausedByHover = false;
        this._preserveSceneOnMelt = false;
        this.freezeMode = 'quick';
        this.state = this.freezeProgress >= 0.99 ? (this.pausedState || 'active') : 'freezing';
        if (this.state !== 'freezing') {
          this.pausedState = null;
        }
        this._lastTs = performance.now();
        this._startLoop();
      }

      meltNow(preserveScene = false) {
        this._clearIdleTimer();
        if (!preserveScene) {
          this.pausedByHover = false;
          this.pausedState = null;
          this._preserveSceneOnMelt = false;
        }
        if (this.state === 'melted') {
          if (!preserveScene) {
            this.scene = null;
            this.restTimer = 0;
            this.ice.clearTrails();
          }
          this._scheduleIdleCheck();
          return;
        }
        if (this.state === 'melting') {
          if (!preserveScene) {
            this._preserveSceneOnMelt = false;
          }
          return;
        }
        this.state = 'melting';
        this._lastTs = performance.now();
        this._startLoop();
      }

      setScene(sceneId) {
        if (!SCENE_ORDER.includes(sceneId)) return;
        this.sceneIndex = SCENE_ORDER.indexOf(sceneId);
        this.ice.clearTrails();
        this.freezeNow(sceneId, false, 'full');
      }

      _startLoop() {
        if (this._rafId || this._destroyed || document.hidden) return;
        const tick = (ts) => {
          this._rafId = 0;
          if (this._destroyed || document.hidden) return;
          const dt = Math.min(0.05, Math.max(0.001, (ts - this._lastTs) / 1000));
          this._lastTs = ts;

          this._step(dt);
          this._render();

          if (this.state !== 'melted') {
            this._rafId = window.requestAnimationFrame(tick);
          } else {
            this._scheduleIdleCheck();
          }
        };
        this._rafId = window.requestAnimationFrame(tick);
      }

      _stopLoop() {
        if (this._rafId) {
          window.cancelAnimationFrame(this._rafId);
          this._rafId = 0;
        }
      }

      _step(dt) {
        if (this.state === 'freezing') {
          const dur = this.freezeMode === 'quick' ? QUICK_FREEZE_DURATION_SEC : FULL_FREEZE_DURATION_SEC;
          this.freezeProgress = Math.min(1, this.freezeProgress + dt / dur);
          if (this.freezeProgress >= 1) {
            const nextState = this.pausedState || (this.restTimer > 0 ? 'resting' : 'active');
            this.pausedState = null;
            this.state = nextState;
            if (!this.scene && this.state === 'active') {
              this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
            }
          }
        } else if (this.state === 'melting') {
          this.freezeProgress = Math.max(0, this.freezeProgress - dt / MELT_DURATION_SEC);
          if (this.freezeProgress <= 0) {
            this.state = 'melted';
            if (!this._preserveSceneOnMelt) {
              this.scene = null;
              this.restTimer = 0;
              this.ice.clearTrails();
              if (this.autoCycle) {
                this.sceneIndex = (this.sceneIndex + 1) % SCENE_ORDER.length;
              } else {
                this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(this.initialScene));
              }
            } else {
              this._preserveSceneOnMelt = false;
            }
            return;
          }
        }

        if (this.state !== 'melting' && this.state !== 'melted') {
          if (this._hasBlockingContent()) {
            this.meltNow(false);
            return;
          }
          if (this._isPointerInsideCard()) {
            this.pauseForHover();
            return;
          }
        }

        if (this.state === 'melting' && this._preserveSceneOnMelt) {
          return;
        }

        if (this.state === 'freezing') {
          if (this.freezeMode === 'full' && this.freezeProgress < 0.72) {
            return;
          }
          if (this.freezeMode === 'quick' && this.freezeProgress < 0.35) {
            return;
          }
        }

        this.ice.update(dt);

        if (this.state === 'resting') {
          this.restTimer -= dt;
          if (this.restTimer <= 0) {
            this.restTimer = 0;
            this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
            this.state = 'active';
          }
          return;
        }

        if (this.scene && (this.state === 'active' || this.state === 'freezing')) {
          this.scene.update(dt, this.ice);
          if (this.scene.isFinished()) {
            this.scene = null;
            if (this.autoCycle) {
              this.sceneIndex = (this.sceneIndex + 1) % SCENE_ORDER.length;
            } else {
              this.sceneIndex = Math.max(0, SCENE_ORDER.indexOf(this.initialScene));
            }
            this.restTimer = this.restBetweenSec;
            this.state = this.restTimer <= 0.01 ? 'active' : 'resting';
            if (this.state === 'active') {
              this.scene = createScene(SCENE_ORDER[this.sceneIndex], this._width, this._height);
            }
          }
        }
      }

      _setCardBlur(px) {
        if (px > 0.04) {
          this.cardEl.setAttribute('data-dsh-frozen-active', '1');
          this.cardEl.style.setProperty('--dsh-frozen-blur', px.toFixed(2) + 'px');
        } else {
          this.cardEl.removeAttribute('data-dsh-frozen-active');
          this.cardEl.style.removeProperty('--dsh-frozen-blur');
        }
      }

      _render() {
        const iceCtx = this.iceCtx;
        const sceneCtx = this.sceneCtx;
        if (!iceCtx || !sceneCtx || this._width <= 0 || this._height <= 0) return;

        const fp = this.freezeProgress;
        const isOrganicCreep = this.freezeMode === 'full' && this.state === 'freezing' && fp < 0.995;

        iceCtx.clearRect(0, 0, this._width, this._height);
        sceneCtx.clearRect(0, 0, this._width, this._height + SKY_OVERFLOW);

        let charAlpha = 0;
        if (isOrganicCreep) {
          const t = fp < 0.5 ? 2 * fp * fp : 1 - Math.pow(-2 * fp + 2, 2) / 2;
          const rx = Math.max(0, (1 - t) * 58);
          const ry = Math.max(0, (1 - t) * 62);
          const mask = 'radial-gradient(ellipse ' + rx.toFixed(1) + '% ' + ry.toFixed(1) + '% at 50% 50%, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 56%, rgba(0,0,0,1) 100%)';
          this.backdrop.style.webkitMaskImage = mask;
          this.backdrop.style.maskImage = mask;
          this.backdrop.style.opacity = String((Math.min(1, t * 2.2) * this.opacity).toFixed(3));
          const blurT = fp <= 0.25 ? 0 : Math.min(1, (fp - 0.25) / 0.75);
          const blurEase = blurT * blurT * (3 - 2 * blurT);
          this._setCardBlur(getTargetBlurPx(this.opacity) * blurEase);
          if (this.iceFrame) {
            this.iceFrame.style.opacity = String((Math.min(1, t * 1.8) * this.opacity).toFixed(3));
          }
          if (this.closeBtn) {
            this.closeBtn.style.opacity = '0';
            this.closeBtn.style.pointerEvents = 'none';
          }
          if (fp <= 0.005) return;

          this.ice.drawFreezeIn(iceCtx, 0, fp, this.opacity);
          charAlpha = fp <= 0.72 ? 0 : ((fp - 0.72) / 0.28) * Math.min(1, this.opacity + 0.18);
        } else {
          this.backdrop.style.webkitMaskImage = '';
          this.backdrop.style.maskImage = '';
          const eased = 1 - Math.pow(1 - fp, 3);
          const iceAlpha = eased * this.opacity;
          charAlpha = eased * Math.min(1, this.opacity + 0.18);

          this.backdrop.style.opacity = String(iceAlpha.toFixed(3));
          this._setCardBlur(eased <= 0.005 ? 0 : getTargetBlurPx(this.opacity) * eased);
          if (this.iceFrame) {
            this.iceFrame.style.opacity = String(iceAlpha.toFixed(3));
          }
          if (this.closeBtn) {
            const showBtn = this.showCloseButton && eased > 0.75 && (this.state === 'active' || this.state === 'resting');
            this.closeBtn.style.opacity = showBtn ? '0.62' : '0';
            this.closeBtn.style.pointerEvents = showBtn ? 'auto' : 'none';
          }
          if (eased <= 0.005) return;

          this.ice.drawBase(iceCtx, 0, iceAlpha);
        }

        if (charAlpha <= 0.005) return;

        sceneCtx.save();
        drawSuperellipseRectPath(
          sceneCtx,
          0,
          0,
          this._width,
          this._height + SKY_OVERFLOW,
          [0, 0, this._radii[2], this._radii[3]],
          this._cornerShapeK,
        );
        sceneCtx.clip();

        if (this.scene) {
          const items = this.scene.getRenderables();
          items.sort((a, b) => a.y - b.y);
          for (let i = 0; i < items.length; i++) {
            items[i].draw(sceneCtx, SKY_OVERFLOW, charAlpha);
          }
        }

        this.ice.drawForegroundParticles(sceneCtx, SKY_OVERFLOW, charAlpha);
        sceneCtx.restore();
      }

      destroy() {
        this._destroyed = true;
        this._clearIdleTimer();
        this._stopLoop();
        this._ro.disconnect();
        this._mo.disconnect();
        this.cardEl.removeEventListener('pointerenter', this._onPointerEnter);
        this.cardEl.removeEventListener('pointerleave', this._onPointerLeave);
        this.cardEl.removeEventListener('focusin', this._onFocusIn);
        this.cardEl.removeEventListener('focusout', this._onFocusOut);
        this.cardEl.removeEventListener('pointerdown', this._onPointerDown, true);
        this.cardEl.removeEventListener('keydown', this._onContentActivity, true);
        this.cardEl.removeEventListener('beforeinput', this._onContentActivity, true);
        this.cardEl.removeEventListener('input', this._onContentActivity, true);
        this.cardEl.removeEventListener('compositionstart', this._onContentActivity, true);
        this.cardEl.removeEventListener('paste', this._onContentActivity, true);
        this.cardEl.removeEventListener('drop', this._onContentActivity, true);
        window.removeEventListener('pointermove', this._onWindowPointerMove, true);
        window.removeEventListener('resize', this._onWindowResize);
        document.removeEventListener('visibilitychange', this._onVisibility);
        if (this.root && this.root.parentNode) {
          this.root.parentNode.removeChild(this.root);
        }
        this._setCardBlur(0);
        releaseBlurStyle();
        if (this._changedPosition) {
          this.cardEl.style.position = this._origPosition;
        }
      }
    }

    // ------------------------------------------------------------------------
    // Native DSH Plugin Detail Config Panel (plugins.bundle.config)
    // ------------------------------------------------------------------------
    function isZhLocale() {
      try {
        const lang = (document.documentElement.lang || navigator.language || 'zh').toLowerCase();
        return lang.startsWith('zh');
      } catch (_err) {
        return true;
      }
    }

    function ToggleSwitch(props) {
      const checked = Boolean(props.checked);
      const accent = 'var(--dsw-alias-state-business-primary, #2563eb)';
      const offBg = 'var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.38))';
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': props.label,
        onClick: props.onToggle,
        style: {
          position: 'relative',
          width: '36px',
          height: '20px',
          borderRadius: '999px',
          cornerShape: 'round',
          border: 'none',
          padding: '0',
          cursor: 'pointer',
          flexShrink: '0',
          background: checked ? accent : offBg,
          transition: 'background 150ms ease',
        },
      },
      h('span', {
        style: {
          position: 'absolute',
          top: '2px',
          left: checked ? '18px' : '2px',
          width: '16px',
          height: '16px',
          borderRadius: '999px',
          cornerShape: 'round',
          background: '#ffffff',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.22)',
          transition: 'left 150ms ease',
        },
      }));
    }

    function FrozenLakeConfigPanel() {
      const zh = isZhLocale();
      const [cfg, setCfg] = React.useState(() => SettingsStore.get());

      React.useEffect(() => {
        return SettingsStore.subscribe((next) => setCfg(next));
      }, []);

      const update = (patch) => SettingsStore.update(patch);
      const resetAll = () => SettingsStore.reset();

      const borderCol = 'var(--dsw-alias-border-l3, rgba(148, 163, 184, 0.28))';
      const labelPri = 'var(--dsw-alias-label-primary, inherit)';
      const labelSec = 'var(--dsw-alias-label-secondary, #64748b)';
      const labelTer = 'var(--dsw-alias-label-tertiary, #94a3b8)';
      const accent = 'var(--dsw-alias-state-business-primary, #2563eb)';
      const bgCard = 'var(--dsw-alias-bg-base, rgba(148, 163, 184, 0.06))';
      const radius = 'var(--dsw-radius-lg, 12px)';

      const sceneItems = zh
        ? [
            { id: 'fishing', label: '🎣 冰钓' },
            { id: 'snowball', label: '⛄ 打雪仗' },
            { id: 'hockey', label: '🏒 打冰球' },
            { id: 'skating', label: '⛸️ 滑冰' },
          ]
        : [
            { id: 'fishing', label: '🎣 Fishing' },
            { id: 'snowball', label: '⛄ Snowball' },
            { id: 'hockey', label: '🏒 Hockey' },
            { id: 'skating', label: '⛸️ Skating' },
          ];

      const idlePresets = [2, 3.5, 5, 10];

      const rowStyle = {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '12px 0',
        borderBottom: '0.5px solid ' + borderCol,
      };

      const switchRowStyle = {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
        padding: '12px 0',
        borderBottom: '0.5px solid ' + borderCol,
      };

      const chipStyle = (active) => ({
        padding: '4px 10px',
        borderRadius: '999px',
        cornerShape: 'round',
        fontSize: '12px',
        lineHeight: '18px',
        cursor: 'pointer',
        border: active ? '1px solid ' + accent : '1px solid ' + borderCol,
        background: active ? 'color-mix(in srgb, ' + accent + ' 14%, transparent)' : 'transparent',
        color: active ? accent : labelSec,
        fontWeight: active ? '600' : '400',
        transition: 'all 120ms ease',
      });

      const rangeStyle = {
        width: '100%',
        accentColor: accent,
        cursor: 'pointer',
      };

      return h('div', {
        'data-dsh-plugin-config': 'frozen-lake',
        style: {
          display: 'flex',
          flexDirection: 'column',
          padding: '14px 16px 12px',
          borderRadius: radius,
          border: '0.5px solid ' + borderCol,
          background: bgCard,
          color: labelPri,
          fontSize: '13px',
          lineHeight: '1.5',
        },
      },
      // Header
      h('div', {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          paddingBottom: '10px',
          borderBottom: '0.5px solid ' + borderCol,
        },
      },
        h('span', { style: { fontSize: '14px', fontWeight: '600', color: labelPri } },
          zh ? '冰湖外观与行为设置' : 'Frozen Lake Settings'),
        h('button', {
          type: 'button',
          onClick: resetAll,
          'data-frozen-lake-reset': '',
          style: {
            padding: '4px 10px',
            borderRadius: '999px',
            cornerShape: 'round',
            border: '1px solid ' + borderCol,
            background: 'transparent',
            color: labelSec,
            fontSize: '12px',
            cursor: 'pointer',
          },
        }, zh ? '恢复默认' : 'Reset'),
      ),

      // 1. Idle freeze delay
      h('div', { style: rowStyle },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '闲置结冰时间' : 'Idle freeze delay'),
          h('span', {
            'data-frozen-lake-idle-val': '',
            style: { fontVariantNumeric: 'tabular-nums', color: accent, fontWeight: '600' },
          }, cfg.idleDelaySec.toFixed(1) + 's'),
        ),
        h('input', {
          type: 'range',
          min: 1,
          max: 30,
          step: 0.5,
          value: cfg.idleDelaySec,
          'aria-label': zh ? '闲置结冰时间' : 'Idle freeze delay',
          onChange: (e) => update({ idleDelaySec: Number(e.target.value) }),
          style: rangeStyle,
        }),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          idlePresets.map((sec) =>
            h('button', {
              key: String(sec),
              type: 'button',
              'data-frozen-lake-preset': String(sec),
              onClick: () => update({ idleDelaySec: sec }),
              style: chipStyle(Math.abs(cfg.idleDelaySec - sec) < 0.01),
            }, sec + 's'),
          ),
        ),
      ),

      // 2. Initial / fixed scene
      h('div', { style: rowStyle },
        h('span', { style: { fontWeight: '500' } },
          zh ? '默认 / 当前场景' : 'Default / current scene'),
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
          sceneItems.map((item) =>
            h('button', {
              key: item.id,
              type: 'button',
              'data-frozen-lake-scene': item.id,
              onClick: () => update({ initialScene: item.id }),
              style: chipStyle(cfg.initialScene === item.id),
            }, item.label),
          ),
        ),
      ),

      // 3. Auto cycle
      h('div', { style: switchRowStyle },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '自动轮播四幕' : 'Auto-cycle scenes'),
          h('span', { style: { fontSize: '12px', color: labelSec } },
            zh ? '开启后依次播放四幕；关闭后循环播放上方所选场景' : 'Cycle all four scenes, or loop the selected scene'),
        ),
        h(ToggleSwitch, {
          label: zh ? '自动轮播四幕' : 'Auto-cycle scenes',
          checked: cfg.autoCycle,
          onToggle: () => update({ autoCycle: !cfg.autoCycle }),
        }),
      ),

      // 4. Ice opacity
      h('div', { style: rowStyle },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '冰层不透明度' : 'Ice opacity'),
          h('span', {
            'data-frozen-lake-opacity-val': '',
            style: { fontVariantNumeric: 'tabular-nums', color: labelSec, fontWeight: '500' },
          }, Math.round(cfg.opacity * 100) + '%'),
        ),
        h('input', {
          type: 'range',
          min: 0.4,
          max: 1.0,
          step: 0.05,
          value: cfg.opacity,
          'aria-label': zh ? '冰层不透明度' : 'Ice opacity',
          onChange: (e) => update({ opacity: Number(e.target.value) }),
          style: rangeStyle,
        }),
      ),

      // 5. Rest pause between scenes
      h('div', { style: rowStyle },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '幕间静谧留白时间' : 'Pause between scenes'),
          h('span', {
            'data-frozen-lake-rest-val': '',
            style: { fontVariantNumeric: 'tabular-nums', color: labelSec, fontWeight: '500' },
          }, cfg.restBetweenSec.toFixed(1) + 's'),
        ),
        h('input', {
          type: 'range',
          min: 0,
          max: 5,
          step: 0.2,
          value: cfg.restBetweenSec,
          'aria-label': zh ? '幕间静谧留白时间' : 'Pause between scenes',
          onChange: (e) => update({ restBetweenSec: Number(e.target.value) }),
          style: rangeStyle,
        }),
      ),

      // 6. Freeze when focused
      h('div', { style: switchRowStyle },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '光标在空框内时也允许结冰' : 'Freeze while empty input is focused'),
          h('span', { style: { fontSize: '12px', color: labelSec } },
            zh ? '适配 DSH 桌面端打开会话时自动聚焦空输入框的行为' : 'Supports DSH desktop auto-focus on empty composers'),
        ),
        h(ToggleSwitch, {
          label: zh ? '光标在空框内时也允许结冰' : 'Freeze while empty input is focused',
          checked: cfg.freezeWhenFocused,
          onToggle: () => update({ freezeWhenFocused: !cfg.freezeWhenFocused }),
        }),
      ),

      // 7. Show close button
      h('div', { style: { ...switchRowStyle, borderBottom: 'none' } },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
          h('span', { style: { fontWeight: '500' } }, zh ? '显示右上角 × 融化按钮' : 'Show × melt button'),
          h('span', { style: { fontSize: '12px', color: labelSec } },
            zh ? '在冰面右上角保留一个轻盈的手动融化小按钮' : 'Show a subtle dismiss button at the top-right corner'),
        ),
        h(ToggleSwitch, {
          label: zh ? '显示右上角 × 融化按钮' : 'Show × melt button',
          checked: cfg.showCloseButton,
          onToggle: () => update({ showCloseButton: !cfg.showCloseButton }),
        }),
      ),

      // Footer note
      h('div', { style: { paddingTop: '6px', fontSize: '11.5px', color: labelTer } },
        zh ? '所有修改自动保存在本地并实时生效，无需重启。' : 'All changes are saved locally and apply immediately.'),
      );
    }

    function FrozenLakeBridge(props) {
      const activeScheme = props.useTheme((snapshot) => snapshot.active.colorScheme);
      const schemeRef = React.useRef(activeScheme);
      schemeRef.current = activeScheme;
      const instancesRef = React.useRef(new Map());

      React.useEffect(() => {
        for (const inst of instancesRef.current.values()) {
          inst.setTheme(activeScheme);
        }
      }, [activeScheme]);

      React.useEffect(() => {
        const instances = instancesRef.current;
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        let scanScheduled = false;
        let disposed = false;

        const syncCards = () => {
          scanScheduled = false;
          if (disposed) return;

          const found = new Set(document.querySelectorAll('[data-composer-card]'));
          for (const [el, inst] of instances.entries()) {
            if (!found.has(el) || !el.isConnected) {
              inst.destroy();
              instances.delete(el);
            }
          }
          const curSettings = SettingsStore.get();
          for (const el of found) {
            if (!instances.has(el)) {
              const inst = new DshFrozenLakeOverlay(el, {
                theme: schemeRef.current,
                reducedMotion: motionQuery.matches,
                settings: curSettings,
              });
              instances.set(el, inst);
            }
          }
        };

        const scheduleScan = () => {
          if (disposed || scanScheduled) return;
          scanScheduled = true;
          window.requestAnimationFrame(syncCards);
        };

        const onMotionChange = () => {
          for (const inst of instances.values()) {
            inst.setReducedMotion(motionQuery.matches);
          }
        };

        const unsubSettings = SettingsStore.subscribe((next, prev) => {
          for (const inst of instances.values()) {
            inst.applySettings(next, prev);
          }
        });

        syncCards();

        const observer = new MutationObserver(scheduleScan);
        observer.observe(document.body, { childList: true, subtree: true });
        motionQuery.addEventListener('change', onMotionChange);

        window.__dshFrozenLake = {
          getInstances: () => [...instances.values()],
          getSettings: () => SettingsStore.get(),
          updateSettings: (patch) => SettingsStore.update(patch),
          resetSettings: () => SettingsStore.reset(),
          freezeNow: (sceneId, mode) => {
            for (const inst of instances.values()) inst.freezeNow(sceneId, true, mode || 'full');
          },
          pauseForHover: () => {
            for (const inst of instances.values()) inst.pauseForHover();
          },
          resumeFromHover: () => {
            for (const inst of instances.values()) inst.resumeFromHover();
          },
          meltNow: (preserveScene) => {
            for (const inst of instances.values()) inst.meltNow(Boolean(preserveScene));
          },
          setScene: (sceneId) => {
            for (const inst of instances.values()) inst.setScene(sceneId);
          },
        };

        return () => {
          disposed = true;
          unsubSettings();
          observer.disconnect();
          motionQuery.removeEventListener('change', onMotionChange);
          for (const inst of instances.values()) {
            inst.destroy();
          }
          instances.clear();
          delete window.__dshFrozenLake;
        };
      }, []);

      return null;
    }

    return {
      inject: ['slots', 'theme'],
      apply(ctx) {
        const disposeOverlay = ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({
            name: 'shell.overlay',
            id: 'frozen-lake',
            order: 55,
            label: 'Frozen lake composer',
          }, FrozenLakeBridge),
        );
        const disposeConfig = ctx.slots.inject('plugins.bundle.config', () =>
          ctx.slots.register({
            name: 'plugins.bundle.config',
            key: 'dsh-frozen-lake',
          }, FrozenLakeConfigPanel),
        );
        return () => {
          if (typeof disposeOverlay === 'function') disposeOverlay();
          if (typeof disposeConfig === 'function') disposeConfig();
        };
      },
    };
  },
});
`;

fs.writeFileSync(outFile, clientBundle, 'utf8');
console.log(`Built ${outFile} (${(Buffer.byteLength(clientBundle, 'utf8') / 1024).toFixed(1)} KB)`);
