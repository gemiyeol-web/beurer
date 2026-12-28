
(function __cpuGuardInitV2() {
  'use strict';
  if (window.__CPU_GUARD_INSTALLED__) return;
  window.__CPU_GUARD_INSTALLED__ = true;

  const BOOT_TS = Date.now();
  const USER_ACTIVE_WINDOW_MS = 1600;
  const IDLE_RAF_THRESHOLD_MS = 12000;
  const MIN_INTERVAL_MS = 250;
  const IDLE_RAF_STEP_MS = 500;
  const HIDDEN_RAF_STEP_MS = 1000;
  const WAVE_DEBOUNCE_MS = 65;
  const TAILWIND_DEBOUNCE_MS = 110;

  const OrigMO = window.MutationObserver;
  const origSetInterval = window.setInterval.bind(window);
  const origClearInterval = window.clearInterval.bind(window);
  const origSetTimeout = window.setTimeout.bind(window);
  const origClearTimeout = window.clearTimeout.bind(window);
  const origRAF = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : null;
  const origCancelRAF = window.cancelAnimationFrame ? window.cancelAnimationFrame.bind(window) : null;

  let lastUserEventTs = Date.now();
  let lastPointerOrKeyTs = Date.now();
  let inWave = false;
  let inWaveAsync = false;
  let waveTimer = null;
  let waveWinStart = Date.now();
  let waveWinCount = 0;

  const diag = {};
  const nonTailwindControllers = [];
  const allControllers = [];
  const rafEntriesByStack = new Map();
  const tailwindSeenClasses = new Set();
  let tailwindSeeded = false;
  let moSeq = 0;
  let intSeq = 0;
  let rafSeq = 0;

  function __cpuGuardGetStack() {
    try {
      const raw = (new Error()).stack || '';
      const lines = raw.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.indexOf('__cpuGuard') !== -1) continue;
        return line.replace(/^at\s+/, '').slice(0, 120);
      }
      return (lines[2] || lines[1] || 'unknown').replace(/^at\s+/, '').slice(0, 120);
    } catch (_) {
      return 'unknown';
    }
  }

  function isRecentUserEvent() {
    return (Date.now() - lastUserEventTs) <= USER_ACTIVE_WINDOW_MS;
  }

  function isIdleForRaf() {
    return document.hidden || (Date.now() - lastPointerOrKeyTs) > IDLE_RAF_THRESHOLD_MS;
  }

  const NOISE_TAGS = { STYLE: 1, HEAD: 1, SCRIPT: 1 };

  function isNoiseNode(node) {
    if (!node) return false;
    if (node.nodeType === 1) {
      if (NOISE_TAGS[node.tagName]) return true;
      if (node.closest && node.closest('head, style, script')) return true;
      return false;
    }
    const p = node.parentElement;
    if (p) {
      if (NOISE_TAGS[p.tagName]) return true;
      if (p.closest && p.closest('head, style, script')) return true;
    }
    return false;
  }

  function isNoiseRecord(rec) {
    if (!rec) return true;
    if (isNoiseNode(rec.target)) return true;
    if (rec.type === 'childList') {
      const added = rec.addedNodes ? Array.prototype.slice.call(rec.addedNodes) : [];
      const removed = rec.removedNodes ? Array.prototype.slice.call(rec.removedNodes) : [];
      const all = added.concat(removed);
      if (all.length > 0 && all.every(function (n) { return isNoiseNode(n) || n.nodeType === 8; })) {
        return true;
      }
    }
    return false;
  }

  function detectTailwind(stack, callback) {
    if (stack && stack.toLowerCase().indexOf('tailwind') !== -1) return true;
    try {
      const src = Function.prototype.toString.call(callback);
      if (src.indexOf('tailwindcss') !== -1) return true;
    } catch (_) {}
    return false;
  }

  function collectNewClassesFromElement(el) {
    let hasNew = false;
    if (!el || el.nodeType !== 1 || !el.classList || el.classList.length === 0) return false;
    for (let i = 0; i < el.classList.length; i++) {
      const tok = el.classList[i];
      if (tok && !tailwindSeenClasses.has(tok)) {
        tailwindSeenClasses.add(tok);
        hasNew = true;
      }
    }
    return hasNew;
  }

  function seedTailwindClasses() {
    if (tailwindSeeded) return;
    tailwindSeeded = true;
    try {
      const all = document.querySelectorAll('[class]');
      for (let i = 0; i < all.length; i++) {
        collectNewClassesFromElement(all[i]);
      }
    } catch (_) {}
  }

  window.addEventListener('load', function () {
    origSetTimeout(seedTailwindClasses, 800);
  });

  // 모든 비-Tailwind 옵저버의 자기/교차 유발 변이 레코드 즉시 폐기(핑퐁 원천 차단)
  function drainNonTailwindObservers() {
    for (let i = 0; i < nonTailwindControllers.length; i++) {
      const c = nonTailwindControllers[i];
      try {
        const dropped = c.realObserver.takeRecords();
        if (dropped && dropped.length > 0) {
          c.stat.waveDrained += dropped.length;
        }
      } catch (_) {}
      if (c.pendingRecords.length > 0) {
        c.stat.waveDrained += c.pendingRecords.length;
        c.pendingRecords = [];
      }
    }
  }

  // 통합 단일 패스 웨이브 실행: 1회 실제 DOM 변경당 각 테마 옵저버를 딱 1번만 실행 후 연쇄 변이 폐기
  function flushObserverWave() {
    waveTimer = null;
    const now = Date.now();
    if (now - waveWinStart > 1000) {
      waveWinStart = now;
      waveWinCount = 0;
    }

    const targets = [];
    for (let i = 0; i < nonTailwindControllers.length; i++) {
      const c = nonTailwindControllers[i];
      if (c.pendingRecords.length > 0 && c.stat.state !== 'circuit-broken') {
        targets.push({ ctrl: c, batch: c.pendingRecords });
        c.pendingRecords = [];
      }
    }
    if (targets.length === 0) return;

    // 사용자 이벤트 없이 연속 웨이브가 폭주하면 서킷 브레이커 작동
    if (!isRecentUserEvent() && (now - BOOT_TS) > 3000) {
      waveWinCount++;
      if (waveWinCount >= 12) {
        for (let i = 0; i < targets.length; i++) {
          targets[i].ctrl.stat.state = 'circuit-broken';
          targets[i].ctrl.stat.circuitBroken++;
        }
        drainNonTailwindObservers();
        return;
      }
    }

    inWave = true;
    try {
      for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        const c = item.ctrl;
        try {
          c.stat.calls++;
          c.callback.call(c.realObserver, item.batch, c.realObserver);
        } catch (_) {}
        // 자기 자신이 만든 레코드 즉시 비우기
        try {
          const selfDropped = c.realObserver.takeRecords();
          if (selfDropped && selfDropped.length > 0) {
            c.stat.waveDrained += selfDropped.length;
          }
        } catch (_) {}
      }
    } finally {
      inWave = false;
      // 웨이브 중 서로에게 유발한 모든 교차 변이 일괄 폐기
      drainNonTailwindObservers();
    }
  }

  function scheduleObserverWave() {
    if (waveTimer) return;
    const delay = isRecentUserEvent() ? WAVE_DEBOUNCE_MS : 160;
    waveTimer = origSetTimeout(flushObserverWave, delay);
  }

  // [1] MutationObserver 래핑
  if (typeof OrigMO === 'function') {
    const GuardedMutationObserver = function __cpuGuardMO(callback) {
      const stack = __cpuGuardGetStack();
      const isTailwind = detectTailwind(stack, callback);
      const key = 'MO#' + (++moSeq) + (isTailwind ? ' (tailwindcss)' : '');

      const stat = {
        type: 'MutationObserver',
        state: 'active',
        calls: 0,
        throttled: 0,
        circuitBroken: 0,
        waveDrained: 0,
        noiseIgnored: 0,
        stack: stack
      };
      diag[key] = stat;

      let twTimer = null;
      let twPending = [];
      let twWinStart = Date.now();
      let twWinCount = 0;

      const ctrl = {
        isTailwind: isTailwind,
        callback: callback,
        stat: stat,
        pendingRecords: [],
        realObserver: null,
        release: function () {
          twWinCount = 0;
          if (stat.state !== 'active') stat.state = 'active';
          if (twTimer) {
            origClearTimeout(twTimer);
            twTimer = null;
          }
        }
      };

      const wrappedCb = function __cpuGuardMOCallback(records, observer) {
        if (!records || records.length === 0) return;

        // 비-Tailwind 옵저버: 웨이브 또는 웨이브 파생 rAF 실행 중 발생한 교차 변이는 즉시 폐기
        if (!isTailwind && (inWave || inWaveAsync)) {
          stat.waveDrained += records.length;
          return;
        }

        const filtered = [];
        for (let i = 0; i < records.length; i++) {
          const r = records[i];
          if (isNoiseRecord(r)) {
            stat.noiseIgnored++;
            continue;
          }

          if (isTailwind) {
            // Tailwind CDN: 초기 파싱 이후 class 변경만 허용 + 이미 컴파일된 클래스만 있으면 스킵
            if (document.readyState !== 'loading') {
              if (r.type === 'attributes') {
                if (r.attributeName !== 'class') {
                  stat.noiseIgnored++;
                  continue;
                }
                if (tailwindSeeded && !collectNewClassesFromElement(r.target)) {
                  stat.noiseIgnored++;
                  continue;
                }
              } else if (r.type === 'childList') {
                if (tailwindSeeded) {
                  let anyNew = false;
                  const added = r.addedNodes || [];
                  for (let a = 0; a < added.length; a++) {
                    const nd = added[a];
                    if (nd && nd.nodeType === 1) {
                      if (collectNewClassesFromElement(nd)) anyNew = true;
                      if (nd.querySelectorAll) {
                        const kids = nd.querySelectorAll('[class]');
                        for (let k = 0; k < kids.length; k++) {
                          if (collectNewClassesFromElement(kids[k])) anyNew = true;
                        }
                      }
                    }
                  }
                  if (!anyNew) {
                    stat.noiseIgnored++;
                    continue;
                  }
                }
              } else {
                stat.noiseIgnored++;
                continue;
              }
            }
          }
          filtered.push(r);
        }

        if (filtered.length === 0) return;

        // Tailwind CDN 전용 디바운스 실행
        if (isTailwind) {
          const now = Date.now();
          if (now - twWinStart > 1000) {
            twWinStart = now;
            twWinCount = 0;
          }
          if (document.readyState === 'loading') {
            stat.calls++;
            callback.call(observer, filtered, observer);
            return;
          }
          if (stat.state === 'circuit-broken' && !isRecentUserEvent()) {
            stat.circuitBroken++;
            return;
          }
          twWinCount++;
          if (!isRecentUserEvent() && twWinCount >= 18) {
            stat.state = 'circuit-broken';
            stat.circuitBroken++;
            twPending = [];
            return;
          }
          twPending.push.apply(twPending, filtered);
          if (!twTimer) {
            twTimer = origSetTimeout(function () {
              twTimer = null;
              const batch = twPending;
              twPending = [];
              if (batch.length > 0) {
                stat.calls++;
                callback.call(observer, batch, observer);
              }
            }, TAILWIND_DEBOUNCE_MS);
          } else {
            stat.throttled++;
          }
          return;
        }

        // 비-Tailwind 옵저버: 단일 패스 웨이브 버퍼에 병합
        if (stat.state === 'circuit-broken') {
          stat.circuitBroken++;
          return;
        }
        if (ctrl.pendingRecords.length > 0) {
          stat.throttled++;
        }
        if (ctrl.pendingRecords.length < 40) {
          ctrl.pendingRecords.push.apply(ctrl.pendingRecords, filtered);
        }
        scheduleObserverWave();
      };

      const realObserver = new OrigMO(wrappedCb);
      ctrl.realObserver = realObserver;
      allControllers.push(ctrl);
      if (!isTailwind) nonTailwindControllers.push(ctrl);

      this.observe = function (target, options) {
        return realObserver.observe(target, options);
      };
      this.disconnect = function () {
        ctrl.pendingRecords = [];
        if (twTimer) {
          origClearTimeout(twTimer);
          twTimer = null;
        }
        return realObserver.disconnect();
      };
      this.takeRecords = function () {
        return realObserver.takeRecords();
      };
    };

    GuardedMutationObserver.prototype = OrigMO.prototype;
    window.MutationObserver = GuardedMutationObserver;
  }

  // [2] setInterval 래핑: 250ms 미만 보정 & 비활성 시 일시 정지
  const intervalMap = new Map();

  window.setInterval = function __cpuGuardSetInterval(fn, delay) {
    const stack = __cpuGuardGetStack();
    const extraArgs = Array.prototype.slice.call(arguments, 2);
    const numericDelay = Number(delay) || 0;
    const adjustedDelay = numericDelay < MIN_INTERVAL_MS ? MIN_INTERVAL_MS : numericDelay;
    const key = 'INT#' + (++intSeq);

    const stat = {
      type: 'setInterval',
      state: numericDelay < MIN_INTERVAL_MS ? 'clamped(' + numericDelay + '->' + adjustedDelay + 'ms)' : 'active(' + adjustedDelay + 'ms)',
      calls: 0,
      throttled: numericDelay < MIN_INTERVAL_MS ? 1 : 0,
      circuitBroken: 0,
      waveDrained: 0,
      noiseIgnored: 0,
      stack: stack
    };
    diag[key] = stat;

    const realId = origSetInterval(function () {
      if (document.hidden) {
        stat.throttled++;
        stat.state = 'paused(hidden)';
        return;
      }
      stat.state = 'active(' + adjustedDelay + 'ms)';
      stat.calls++;
      if (typeof fn === 'function') {
        fn.apply(window, extraArgs);
      } else if (typeof fn === 'string') {
        (0, eval)(fn);
      }
    }, adjustedDelay);

    intervalMap.set(realId, stat);
    return realId;
  };

  window.clearInterval = function __cpuGuardClearInterval(id) {
    const stat = intervalMap.get(id);
    if (stat) {
      stat.state = 'cleared';
      intervalMap.delete(id);
    }
    return origClearInterval(id);
  };

  // [3] requestAnimationFrame 래핑: 비활성/유휴 절전 + 웨이브 파생 rAF의 교차 핑퐁 차단
  if (origRAF && origCancelRAF) {
    let virtualRafId = 1;
    const pendingRafs = new Map();

    function getRafStat(stack) {
      let stat = rafEntriesByStack.get(stack);
      if (!stat) {
        const key = 'RAF#' + (++rafSeq);
        stat = {
          type: 'requestAnimationFrame',
          state: '60fps',
          calls: 0,
          throttled: 0,
          circuitBroken: 0,
          waveDrained: 0,
          noiseIgnored: 0,
          stack: stack
        };
        rafEntriesByStack.set(stack, stat);
        diag[key] = stat;
      }
      return stat;
    }

    function runRafCallback(item, ts) {
      item.stat.calls++;
      if (item.fromWave) {
        inWaveAsync = true;
        try {
          item.cb(ts);
        } finally {
          inWaveAsync = false;
          drainNonTailwindObservers();
        }
      } else {
        item.cb(ts);
      }
    }

    function wakeSleepingRafs() {
      pendingRafs.forEach(function (item, vid) {
        if (item.mode === 'timeout') {
          origClearTimeout(item.nativeId);
          item.mode = 'raf';
          item.stat.state = '60fps';
          item.nativeId = origRAF(function (ts) {
            pendingRafs.delete(vid);
            runRafCallback(item, ts);
          });
        }
      });
    }

    const callbackStats = new WeakMap();
    window.requestAnimationFrame = function __cpuGuardRAF(cb) {
      let stat = callbackStats.get(cb);
      if (!stat) {
        stat = getRafStat(cb.name || 'anonymous');
        callbackStats.set(cb,stat);
      }
      const vid = virtualRafId++;
      const fromWave = inWave || inWaveAsync;

      const item = { mode: 'raf', nativeId: 0, cb: cb, stat: stat, fromWave: fromWave };

      if (isIdleForRaf()) {
        const step = document.hidden ? HIDDEN_RAF_STEP_MS : IDLE_RAF_STEP_MS;
        stat.throttled++;
        stat.state = document.hidden ? 'paused(hidden)' : 'power-save(' + step + 'ms)';
        item.mode = 'timeout';
        item.nativeId = origSetTimeout(function () {
          pendingRafs.delete(vid);
          if (document.hidden) {
            stat.throttled++;
            return;
          }
          runRafCallback(item, performance.now());
        }, step);
        pendingRafs.set(vid, item);
        return vid;
      }

      stat.state = '60fps';
      item.nativeId = origRAF(function (ts) {
        pendingRafs.delete(vid);
        runRafCallback(item, ts);
      });
      pendingRafs.set(vid, item);
      return vid;
    };

    window.cancelAnimationFrame = function __cpuGuardCancelRAF(vid) {
      const item = pendingRafs.get(vid);
      if (!item) {
        origCancelRAF(vid);
        return;
      }
      pendingRafs.delete(vid);
      if (item.mode === 'timeout') {
        origClearTimeout(item.nativeId);
      } else {
        origCancelRAF(item.nativeId);
      }
    };

    function onRealEvent(isPointerMoveOnly) {
      const now = Date.now();
      lastPointerOrKeyTs = now;
      if (!isPointerMoveOnly) {
        lastUserEventTs = now;
        waveWinCount = 0;
        for (let i = 0; i < allControllers.length; i++) {
          allControllers[i].release();
        }
      }
      if (document.documentElement?.classList.contains('cpu-guard-idle')) {
        document.documentElement.classList.remove('cpu-guard-idle');
      }
      wakeSleepingRafs();
    }

    const activeEvents = ['pointerdown', 'click', 'keydown', 'input', 'change', 'submit', 'touchstart', 'wheel', 'focusin', 'hashchange', 'popstate'];
    for (let i = 0; i < activeEvents.length; i++) {
      window.addEventListener(activeEvents[i], function () { onRealEvent(false); }, { capture: true, passive: true });
    }
    window.addEventListener('message', function () { onRealEvent(false); }, true);
    window.addEventListener('mousemove', function () { onRealEvent(true); }, { capture: true, passive: true });
    window.addEventListener('scroll', function () { onRealEvent(true); }, { capture: true, passive: true });

    document.addEventListener('visibilitychange', function () {
      const hidden = document.hidden;
      if (document.documentElement) {
        document.documentElement.classList.toggle('cpu-guard-hidden', hidden);
      }
      if (!hidden) onRealEvent(false);
    });

    origSetInterval(function () {
      if (!document.documentElement) return;
      const idle = (Date.now() - lastPointerOrKeyTs) > IDLE_RAF_THRESHOLD_MS;
      document.documentElement.classList.toggle('cpu-guard-idle', idle);
      document.documentElement.classList.toggle('cpu-guard-hidden', document.hidden);
    }, 2000);
  }

  Object.defineProperties(diag, {
    table: {
      enumerable: false,
      value: function () {
        console.table(diag);
        return diag;
      }
    },
    releaseAll: {
      enumerable: false,
      value: function () {
        lastUserEventTs = Date.now();
        lastPointerOrKeyTs = Date.now();
        waveWinCount = 0;
        for (let i = 0; i < allControllers.length; i++) {
          allControllers[i].release();
        }
        return '모든 서킷 브레이커 및 감속 상태가 해제되었습니다.';
      }
    },
    resetStats: {
      enumerable: false,
      value: function () {
        Object.keys(diag).forEach(function (k) {
          diag[k].calls = 0;
          diag[k].throttled = 0;
          diag[k].circuitBroken = 0;
          diag[k].waveDrained = 0;
          diag[k].noiseIgnored = 0;
        });
        return '진단 카운터를 초기화했습니다.';
      }
    }
  });

  window.__CPU_DIAG__ = diag;
})();

{{shared:windowed-rows.js}}
