/**
 * VarsityHub - Motion Brew Inspired Text Animations (Vanilla JS + CSS)
 * Faithful Vanilla JS ports of Motion Brew's BlurText (with multi-phrase switching)
 * and FlipWords (rotateX + letter-by-letter stagger + smooth layout reflow).
 * Supports prefers-reduced-motion and cleans up timers across SPA page switches.
 */
(function(window) {
  'use strict';

  window.VH = window.VH || {};

  const activeCleanups = [];

  function prefersReducedMotion() {
    return Boolean(
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function clearAll() {
    while (activeCleanups.length > 0) {
      const fn = activeCleanups.pop();
      try { if (typeof fn === 'function') fn(); } catch (_) {}
    }
  }

  /**
   * Mounts BlurText onto a target element.
   * Cycles between 2+ phrases if `phrases` has multiple entries, animating
   * each word/piece from blurred + offset + transparent into sharp focus.
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountBlurText(el, opts) {
    if (!el) return null;
    const config = opts || {};
    const phrases = Array.isArray(config.phrases) && config.phrases.length > 0
      ? config.phrases
      : [String(config.text || el.textContent || '')];
    const splitBy = config.splitBy === 'letter' ? 'letter' : 'word';
    const blurPx = config.blur !== undefined ? Number(config.blur) : 13;
    const accentTailWords = Number(config.accentTailWords) || 0;
    const accentColor = config.accentColor || '#C1FBD4';
    const intervalMs = Number(config.intervalMs) || 5200;
    const staggerMs = Number(config.staggerMs) || 45;
    const reduced = prefersReducedMotion();

    if (el.style && typeof el.style.setProperty === 'function') {
      el.style.setProperty('--vh-bt-blur', blurPx + 'px');
    } else if (el.style) {
      el.style['--vh-bt-blur'] = blurPx + 'px';
    }

    let phraseIdx = 0;
    let timerId = null;
    let swapTimeoutId = null;
    let observer = null;
    let isDisposed = false;

    function buildTokens(text) {
      el.setAttribute('aria-label', text);
      if (reduced) {
        el.textContent = text;
        return;
      }
      const pieces = splitBy === 'letter' ? text.split('') : text.split(/\s+/).filter(Boolean);
      const accentStart = accentTailWords > 0 ? Math.max(0, pieces.length - accentTailWords) : pieces.length;
      const html = pieces.map(function(piece, idx) {
        const delay = idx * staggerMs;
        const safe = String(piece)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
        const trail = (splitBy === 'word' && idx < pieces.length - 1) ? ' ' : '';
        const colorStyle = idx >= accentStart ? '; color:' + accentColor + '; font-weight:500;' : '';
        return '<span class="vh-bt-token" data-text="' + safe + '" style="transition-delay:' + delay + 'ms; --vh-bt-delay:' + delay + 'ms' + colorStyle + '">' + safe + '</span>' + trail;
      }).join('');
      el.innerHTML = html;
    }

    function animateIn() {
      if (isDisposed || reduced) return;
      const tokens = el.querySelectorAll ? el.querySelectorAll('.vh-bt-token') : [];
      const trigger = function() {
        tokens.forEach(function(tok) {
          tok.classList.add('is-visible');
          tok.classList.remove('is-leaving');
        });
      };
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(function() {
          window.requestAnimationFrame(trigger);
        });
      } else {
        trigger();
      }
    }

    function cyclePhrase() {
      if (isDisposed || phrases.length < 2) return;
      if (reduced) {
        phraseIdx = (phraseIdx + 1) % phrases.length;
        buildTokens(phrases[phraseIdx]);
        return;
      }
      const tokens = el.querySelectorAll ? el.querySelectorAll('.vh-bt-token') : [];
      tokens.forEach(function(tok, idx) {
        tok.style.transitionDelay = (idx * Math.min(20, staggerMs / 2)) + 'ms';
        tok.classList.remove('is-visible');
        tok.classList.add('is-leaving');
      });
      swapTimeoutId = setTimeout(function() {
        if (isDisposed) return;
        phraseIdx = (phraseIdx + 1) % phrases.length;
        buildTokens(phrases[phraseIdx]);
        animateIn();
      }, 360);
    }

    buildTokens(phrases[0]);

    function startRevealing() {
      animateIn();
      if (phrases.length > 1 && typeof setInterval === 'function') {
        timerId = setInterval(cyclePhrase, intervalMs);
      }
    }

    if (!reduced && typeof window.IntersectionObserver === 'function') {
      observer = new window.IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            if (observer) {
              observer.disconnect();
              observer = null;
            }
            startRevealing();
          }
        });
      }, { threshold: 0.1 });
      observer.observe(el);
    } else {
      startRevealing();
    }

    const cleanup = function() {
      isDisposed = true;
      if (timerId) clearInterval(timerId);
      if (swapTimeoutId) clearTimeout(swapTimeoutId);
      if (observer) observer.disconnect();
    };
    activeCleanups.push(cleanup);
    return cleanup;
  }

  /**
   * Mounts FlipWords onto a container element.
   * Renders `{ before } <slot> { after }` with letter-by-letter enter stagger,
   * rotateX + blur exit, smooth slot width transition, and sr-only full list.
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountFlipWords(el, opts) {
    if (!el) return null;
    const config = opts || {};
    const before = config.before ? String(config.before) : '';
    const after = config.after ? String(config.after) : '';
    const words = Array.isArray(config.words) && config.words.length > 0
      ? config.words.map(String)
      : ['precise', 'disciplined', 'fearless'];
    const accentColor = config.accentColor || '#C1FBD4';
    const intervalMs = Number(config.intervalMs) || 3200;
    const staggerMs = Number(config.staggerMs) || 26;
    const reduced = prefersReducedMotion();

    let wordIdx = 0;
    let timerId = null;
    let swapTimeoutId = null;
    let isDisposed = false;

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function renderLettersHtml(word) {
      if (reduced) return '<span class="vh-fw-word is-visible">' + esc(word) + '</span>';
      const chars = word.split('').map(function(ch, idx) {
        const displayChar = ch === ' ' ? '&nbsp;' : esc(ch);
        return '<span class="vh-fw-letter" style="transition-delay:' + (idx * staggerMs) + 'ms">' + displayChar + '</span>';
      }).join('');
      return '<span class="vh-fw-word">' + chars + '</span>';
    }

    el.innerHTML =
      (before ? '<span>' + esc(before) + ' </span>' : '') +
      '<span class="vh-fw-slot" aria-hidden="true" style="color:' + esc(accentColor) + '">' +
        renderLettersHtml(words[0]) +
      '</span>' +
      (after ? ' <span>' + esc(after) + '</span>' : '') +
      '<span class="sr-only">' + esc(words.join(', ')) + '</span>';

    const slotEl = el.querySelector ? el.querySelector('.vh-fw-slot') : null;

    function revealWord() {
      if (!slotEl || isDisposed || reduced) return;
      const wordEl = slotEl.querySelector('.vh-fw-word');
      if (!wordEl) return;
      const letters = wordEl.querySelectorAll('.vh-fw-letter');
      const activate = function() {
        letters.forEach(function(l) { l.classList.add('is-visible'); });
      };
      if (typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(function() {
          window.requestAnimationFrame(activate);
        });
      } else {
        activate();
      }
    }

    revealWord();

    function cycleWord() {
      if (!slotEl || isDisposed || words.length < 2) return;
      const currentWordEl = slotEl.querySelector('.vh-fw-word');
      if (reduced) {
        wordIdx = (wordIdx + 1) % words.length;
        slotEl.innerHTML = renderLettersHtml(words[wordIdx]);
        return;
      }
      if (currentWordEl) {
        currentWordEl.classList.add('is-exiting');
      }
      swapTimeoutId = setTimeout(function() {
        if (isDisposed || !slotEl) return;
        wordIdx = (wordIdx + 1) % words.length;
        const nextWord = words[wordIdx];
        const prevWidth = slotEl.offsetWidth || 0;
        slotEl.style.width = 'auto';
        slotEl.innerHTML = renderLettersHtml(nextWord);
        const nextWidth = slotEl.offsetWidth || prevWidth;
        if (prevWidth && nextWidth && Math.abs(prevWidth - nextWidth) > 1) {
          slotEl.style.width = prevWidth + 'px';
          if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(function() {
              slotEl.style.width = nextWidth + 'px';
              setTimeout(function() {
                if (!isDisposed && slotEl) slotEl.style.width = 'auto';
              }, 300);
            });
          } else {
            slotEl.style.width = 'auto';
          }
        }
        revealWord();
      }, 240);
    }

    if (words.length > 1 && typeof setInterval === 'function') {
      timerId = setInterval(cycleWord, intervalMs);
    }

    const cleanup = function() {
      isDisposed = true;
      if (timerId) clearInterval(timerId);
      if (swapTimeoutId) clearTimeout(swapTimeoutId);
    };
    activeCleanups.push(cleanup);
    return cleanup;
  }

  /**
   * Mounts a scene-by-scene single-loop WebP hero sequence.
   * Plays each scene strictly once (1 loop per WebP), advances sequentially,
   * and returns to Scene 1 right after the final scene completes.
   *
   * @param {HTMLElement|null} container
   * @param {Object} opts
   */
  function mountHeroSceneReel(container, opts) {
    if (!container) return null;
    const config = opts || {};
    const scenes = Array.isArray(config.scenes) && config.scenes.length > 0
      ? config.scenes
      : [];
    if (scenes.length === 0) return null;

    const reduced = prefersReducedMotion();
    const isHttp = Boolean(
      typeof window !== 'undefined' &&
      window.location &&
      typeof window.location.protocol === 'string' &&
      window.location.protocol.indexOf('http') === 0
    );

    let activeIndex = 0;
    let activeLayer = 0;
    let playCount = 0;
    let timerId = null;
    let isDisposed = false;

    const layers = container.querySelectorAll ? container.querySelectorAll('.vh-hero-scene-layer') : [];
    const indicatorEl = config.indicatorEl || (typeof document !== 'undefined' ? document.getElementById('vh-hero-scene-badge') : null);

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function updateIndicator(idx) {
      if (!indicatorEl) return;
      const num = String(idx + 1).padStart(2, '0');
      const total = String(scenes.length).padStart(2, '0');
      indicatorEl.textContent = 'SCENE ' + num + ' / ' + total;
    }

    function playScene(idx, initial) {
      if (isDisposed) return;
      const scene = scenes[idx];
      const dur = Number(scene.durationMs) || 4800;
      playCount += 1;

      if (layers && layers.length >= 2) {
        const nextLayerIdx = initial ? 0 : (1 - activeLayer);
        const prevLayerIdx = 1 - nextLayerIdx;
        const incoming = layers[nextLayerIdx];
        const outgoing = layers[prevLayerIdx];

        const srcUrl = isHttp ? (scene.src + '?play=' + playCount) : scene.src;
        incoming.setAttribute('alt', scene.alt || ('Hero Scene ' + (idx + 1)));
        incoming.setAttribute('data-scene-index', String(idx));
        incoming.setAttribute('src', srcUrl);
        incoming.classList.remove('is-playing-once');
        if (!reduced) {
          void incoming.offsetWidth;
          incoming.style.animationDuration = dur + 'ms';
          incoming.classList.add('is-playing-once');
        }
        incoming.classList.add('is-active');
        if (!initial && outgoing) {
          outgoing.classList.remove('is-active');
        }
        activeLayer = nextLayerIdx;
      } else {
        container.setAttribute('data-active-scene', String(idx));
      }

      updateIndicator(idx);

      if (scenes.length > 1 && typeof setTimeout === 'function') {
        timerId = setTimeout(function() {
          if (isDisposed) return;
          // After the final scene finishes its 1 loop, return cleanly to first scene (0)
          activeIndex = (idx + 1) % scenes.length;
          playScene(activeIndex, false);
        }, dur);
      }
    }

    playScene(0, true);

    const cleanup = function() {
      isDisposed = true;
      if (timerId) clearTimeout(timerId);
    };
    activeCleanups.push(cleanup);
    return {
      cleanup: cleanup,
      getActiveIndex: function() { return activeIndex; },
      next: function() {
        if (timerId) clearTimeout(timerId);
        activeIndex = (activeIndex + 1) % scenes.length;
        playScene(activeIndex, false);
      },
      scenes: scenes.map(function(s) { return esc(s.src); })
    };
  }

  /**
   * Dual-buffer native <video> playlist controller.
   * Plays each WebM clip cleanly once (ended event), preloads the next clip
   * into the inactive buffer for zero-gap handoff, caches each clip in memory
   * as an object URL so looping never re-hits the CDN, pauses when hidden,
   * and trips an error circuit-breaker if clips fail to load.
   */
  const heroVideoBlobCache = {};
  const heroVideoBlobPending = {};

  function getCachedVideoUrl(rawSrc) {
    return heroVideoBlobCache[rawSrc] || rawSrc;
  }

  function ensureVideoCached(rawSrc) {
    if (!rawSrc || heroVideoBlobCache[rawSrc] || heroVideoBlobPending[rawSrc]) return;
    if (typeof window.fetch !== 'function' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    heroVideoBlobPending[rawSrc] = true;
    try {
      window.fetch(rawSrc, { cache: 'force-cache' })
        .then(function(res) { return res && res.ok ? res.blob() : null; })
        .then(function(blob) {
          if (blob) {
            heroVideoBlobCache[rawSrc] = URL.createObjectURL(blob);
          }
        })
        .catch(function() {})
        .finally(function() { delete heroVideoBlobPending[rawSrc]; });
    } catch (_) {
      delete heroVideoBlobPending[rawSrc];
    }
  }

  function mountHeroVideoPlaylist(stageEl, opts) {
    if (!stageEl) return null;
    const config = opts || {};
    const srcs = Array.isArray(config.srcs) && config.srcs.length > 0 ? config.srcs : [];
    if (srcs.length === 0) return null;

    const videos = stageEl.querySelectorAll ? stageEl.querySelectorAll('video.vh-hero-video') : [];
    const indicatorEl = typeof document !== 'undefined' ? document.getElementById('vh-hero-scene-badge') : null;
    let activeIdx = 0;
    let activeBuf = 0;
    let isDisposed = false;
    let errorCount = 0;
    const failedSrcs = {};
    const listeners = [];

    function updateBadge(idx) {
      if (!indicatorEl) return;
      indicatorEl.textContent = 'SCENE ' + String(idx + 1).padStart(2, '0') + ' / ' + String(srcs.length).padStart(2, '0');
    }

    function safePlay(vid) {
      if (!vid || typeof vid.play !== 'function') return;
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const p = vid.play();
        if (p && typeof p.catch === 'function') p.catch(function() {});
      } catch (_) {}
    }

    function preloadBuffer(bufIdx, sceneIdx) {
      const vid = videos[bufIdx];
      if (!vid || isDisposed) return;
      const rawSrc = srcs[sceneIdx];
      if (!rawSrc || failedSrcs[rawSrc]) return;
      const resolvedSrc = getCachedVideoUrl(rawSrc);
      ensureVideoCached(rawSrc);
      vid.setAttribute('data-raw-src', rawSrc);
      if (vid.getAttribute('src') !== resolvedSrc) {
        vid.setAttribute('src', resolvedSrc);
        if (typeof vid.load === 'function') {
          try { vid.load(); } catch (_) {}
        }
      }
      vid.currentTime = 0;
    }

    function advanceTo(nextSceneIdx, initial) {
      if (isDisposed) return;
      activeIdx = ((nextSceneIdx % srcs.length) + srcs.length) % srcs.length;
      if (failedSrcs[srcs[activeIdx]]) {
        const fallbackIdx = srcs.findIndex(function(s) { return !failedSrcs[s]; });
        if (fallbackIdx === -1) {
          isDisposed = true;
          for (let v = 0; v < videos.length; v++) {
            try { videos[v].style.display = 'none'; } catch (_) {}
          }
          return;
        }
        activeIdx = fallbackIdx;
      }
      const upcomingIdx = (activeIdx + 1) % srcs.length;
      const rawActive = srcs[activeIdx];
      const resolvedActive = getCachedVideoUrl(rawActive);
      ensureVideoCached(rawActive);

      if (videos.length >= 2) {
        const nextBuf = initial ? 0 : (1 - activeBuf);
        const prevBuf = 1 - nextBuf;
        const activeVid = videos[nextBuf];
        const idleVid = videos[prevBuf];

        activeVid.setAttribute('data-raw-src', rawActive);
        if (activeVid.getAttribute('src') !== resolvedActive) {
          activeVid.setAttribute('src', resolvedActive);
          if (typeof activeVid.load === 'function') {
            try { activeVid.load(); } catch (_) {}
          }
        }
        try { activeVid.currentTime = 0; } catch (_) {}
        activeVid.classList.add('is-active');
        if (!initial && idleVid) {
          idleVid.classList.remove('is-active');
          if (typeof idleVid.pause === 'function') {
            try { idleVid.pause(); } catch (_) {}
          }
        }
        activeBuf = nextBuf;
        safePlay(activeVid);

        if (srcs.length > 1 && !failedSrcs[srcs[upcomingIdx]]) {
          preloadBuffer(1 - nextBuf, upcomingIdx);
        }
      } else if (videos.length === 1) {
        const onlyVid = videos[0];
        onlyVid.setAttribute('data-raw-src', rawActive);
        if (onlyVid.getAttribute('src') !== resolvedActive) {
          onlyVid.setAttribute('src', resolvedActive);
          if (typeof onlyVid.load === 'function') {
            try { onlyVid.load(); } catch (_) {}
          }
        }
        onlyVid.classList.add('is-active');
        safePlay(onlyVid);
      }
      updateBadge(activeIdx);
    }

    function bindVideoEvents(vid, bufIdx) {
      if (!vid || typeof vid.addEventListener !== 'function') return;
      const onEnded = function() {
        if (isDisposed || bufIdx !== activeBuf) return;
        advanceTo((activeIdx + 1) % srcs.length, false);
      };
      const onError = function() {
        if (isDisposed) return;
        const failedRaw = vid.getAttribute('data-raw-src') || srcs[activeIdx] || '';
        if (failedRaw) failedSrcs[failedRaw] = true;
        errorCount += 1;
        if (errorCount >= srcs.length || Object.keys(failedSrcs).length >= srcs.length) {
          isDisposed = true;
          for (let v = 0; v < videos.length; v++) {
            try {
              if (typeof videos[v].pause === 'function') videos[v].pause();
              videos[v].style.display = 'none';
            } catch (_) {}
          }
          return;
        }
        if (bufIdx === activeBuf && srcs.length > 1) {
          advanceTo((activeIdx + 1) % srcs.length, false);
        }
      };
      vid.addEventListener('ended', onEnded);
      vid.addEventListener('error', onError);
      listeners.push(function() {
        if (typeof vid.removeEventListener === 'function') {
          vid.removeEventListener('ended', onEnded);
          vid.removeEventListener('error', onError);
        }
      });
    }

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const onVisChange = function() {
        if (isDisposed) return;
        const activeVid = videos[activeBuf];
        if (!activeVid) return;
        if (document.hidden) {
          if (typeof activeVid.pause === 'function') {
            try { activeVid.pause(); } catch (_) {}
          }
        } else {
          safePlay(activeVid);
        }
      };
      document.addEventListener('visibilitychange', onVisChange);
      listeners.push(function() {
        if (typeof document.removeEventListener === 'function') {
          document.removeEventListener('visibilitychange', onVisChange);
        }
      });
    }

    for (let i = 0; i < videos.length; i++) {
      bindVideoEvents(videos[i], i);
    }

    advanceTo(0, true);

    const cleanup = function() {
      isDisposed = true;
      while (listeners.length > 0) {
        const fn = listeners.pop();
        try { fn(); } catch (_) {}
      }
    };
    activeCleanups.push(cleanup);

    return {
      cleanup: cleanup,
      getActiveIndex: function() { return activeIdx; },
      next: function() { advanceTo((activeIdx + 1) % srcs.length, false); },
      srcs: srcs.slice()
    };
  }

  /**
   * Automatically initializes scroll-triggered BlurText (blur: 13) and
   * section/block scroll reveals (`data-vh-scroll-reveal`) inside a root node.
   */
  function mountScrollReveals(rootEl) {
    const scope = rootEl || (typeof document !== 'undefined' ? document : null);
    if (!scope || typeof scope.querySelectorAll !== 'function') return null;
    const reduced = prefersReducedMotion();

    const blurTargets = scope.querySelectorAll('[data-vh-blur-reveal]');
    blurTargets.forEach(function(el) {
      mountBlurText(el, {
        text: el.textContent || '',
        blur: Number(el.getAttribute('data-vh-blur')) || 13,
        splitBy: el.getAttribute('data-vh-split') || 'word',
        staggerMs: Number(el.getAttribute('data-vh-stagger')) || 38,
        accentTailWords: Number(el.getAttribute('data-vh-blur-accent')) || 0,
        accentColor: el.getAttribute('data-vh-accent-color') || '#C1FBD4'
      });
    });

    const revealBlocks = scope.querySelectorAll('[data-vh-scroll-reveal]');
    if (!revealBlocks || revealBlocks.length === 0) return null;

    if (reduced || typeof window.IntersectionObserver !== 'function') {
      revealBlocks.forEach(function(el) {
        el.classList.add('vh-scroll-reveal', 'is-revealed');
      });
      return null;
    }

    revealBlocks.forEach(function(el) {
      el.classList.add('vh-scroll-reveal');
    });

    const io = new window.IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });

    revealBlocks.forEach(function(el) {
      io.observe(el);
    });

    const cleanup = function() {
      io.disconnect();
    };
    activeCleanups.push(cleanup);
    return cleanup;
  }

  /**
   * Mounts Motion Brew BackspaceText typewriter onto an element.
   * Types each word letter by letter (each letter rising slightly),
   * holds, deletes faster letter by letter, then cycles to next word.
   * Renders an sr-only full list and stays static under reduced motion.
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountBackspaceText(el, opts) {
    if (!el) return null;
    const config = opts || {};
    const before = config.before ? String(config.before) : '';
    const words = Array.isArray(config.words) && config.words.length > 0
      ? config.words.map(String)
      : ['people.', 'speed.', 'delight.'];
    const accentColor = config.accentColor || '#C1FBD4';
    const typeMs = Number(config.typeMs) || 68;
    const holdMs = Number(config.holdMs) || 1550;
    const deleteMs = Number(config.deleteMs) || 34;
    const reduced = prefersReducedMotion();

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    el.innerHTML =
      (before ? '<span>' + esc(before) + ' </span>' : '') +
      '<span class="vh-bs-wrap" style="color:' + esc(accentColor) + '">' +
        '<span class="vh-bs-text">' + esc(words[0]) + '</span>' +
        (reduced ? '' : '<span class="vh-bs-caret" aria-hidden="true"></span>') +
      '</span>' +
      '<span class="sr-only">' + esc(words.join(' ')) + '</span>';

    if (reduced) {
      return function() {};
    }

    const textEl = el.querySelector ? el.querySelector('.vh-bs-text') : null;
    if (!textEl) return function() {};

    let wordIdx = 0;
    let charIdx = words[0].length;
    let phase = 'hold'; // 'typing' | 'hold' | 'deleting'
    let timerId = null;
    let isDisposed = false;

    function renderChars(str, popLast) {
      const chars = str.split('').map(function(ch, idx) {
        const displayCh = ch === ' ' ? '&nbsp;' : esc(ch);
        const cls = (popLast && idx === str.length - 1) ? 'vh-bs-char is-pop' : 'vh-bs-char';
        return '<span class="' + cls + '">' + displayCh + '</span>';
      }).join('');
      textEl.innerHTML = chars;
    }

    renderChars(words[0], false);

    function step() {
      if (isDisposed) return;
      const currentWord = words[wordIdx];

      if (phase === 'hold') {
        timerId = setTimeout(function() {
          if (isDisposed) return;
          phase = 'deleting';
          step();
        }, holdMs);
        return;
      }

      if (phase === 'deleting') {
        if (charIdx > 0) {
          charIdx -= 1;
          renderChars(currentWord.slice(0, charIdx), false);
          timerId = setTimeout(step, deleteMs);
        } else {
          wordIdx = (wordIdx + 1) % words.length;
          phase = 'typing';
          timerId = setTimeout(step, Math.max(90, typeMs));
        }
        return;
      }

      if (phase === 'typing') {
        const nextWord = words[wordIdx];
        if (charIdx < nextWord.length) {
          charIdx += 1;
          renderChars(nextWord.slice(0, charIdx), true);
          timerId = setTimeout(step, typeMs);
        } else {
          phase = 'hold';
          step();
        }
      }
    }

    if (typeof setTimeout === 'function' && words.length > 0) {
      timerId = setTimeout(step, holdMs);
    }

    const cleanup = function() {
      isDisposed = true;
      if (timerId) clearTimeout(timerId);
    };
    activeCleanups.push(cleanup);
    return cleanup;
  }

  /**
   * Mounts Motion Brew TiltCarousel onto a container element.
   * Row of rounded photo cards inside a perspective stage driven by one
   * continuous position value with wrapped modular distance, drag velocity
   * throw + spring snap, click-left/right stepping, arrow key support,
   * autoplay with pointer-hover pause, and reduced-motion plain stepping.
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountTiltCarousel(el, opts) {
    if (!el) return null;
    const config = opts || {};
    const items = Array.isArray(config.items) ? config.items : [];
    if (items.length === 0) return null;

    const onActiveChange = typeof config.onActiveChange === 'function' ? config.onActiveChange : null;
    const onItemClick = typeof config.onItemClick === 'function' ? config.onItemClick : null;
    const autoplayDelayMs = Number(config.autoplayMs) || 3200;
    const reduced = prefersReducedMotion();
    const raf = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : function(fn) { return setTimeout(fn, 16); };
    const caf = typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame.bind(window)
      : clearTimeout;

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    el.innerHTML =
      '<div class="vh-tc-stage" tabindex="0" role="region" aria-roledescription="carousel" aria-label="' + esc(config.ariaLabel || 'Merchandise gallery') + '">' +
        '<div class="vh-tc-track">' +
          items.map(function(item, i) {
            const imgSrc = item.src || item.image || '';
            const title = item.title || item.name || ('Item ' + (i + 1));
            return (
              '<div class="vh-tc-card" data-tc-index="' + i + '" role="group" aria-label="' + esc(title) + '">' +
                '<img src="' + esc(imgSrc) + '" alt="' + esc(title) + '" class="vh-tc-img" draggable="false">' +
                '<div class="vh-tc-card-sheen" aria-hidden="true"></div>' +
              '</div>'
            );
          }).join('') +
        '</div>' +
      '</div>';

    const stage = el.querySelector ? el.querySelector('.vh-tc-stage') : null;
    const cardEls = el.querySelectorAll ? Array.from(el.querySelectorAll('.vh-tc-card')) : [];
    const n = items.length;

    let pos = 0;
    let targetPos = 0;
    let velocity = 0;
    let rafId = null;
    let autoplayTimer = null;
    let isHovered = false;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartPos = 0;
    let lastPointerX = 0;
    let lastPointerTime = 0;
    let dragVelocity = 0;
    let dragMoved = false;
    let isDisposed = false;
    let lastReportedIndex = -1;

    function wrapIdx(val) {
      return ((Math.round(val) % n) + n) % n;
    }

    function wrapDistance(idx, curPos) {
      let d = idx - curPos;
      const half = n / 2;
      while (d > half) d -= n;
      while (d < -half) d += n;
      return d;
    }

    function notifyActive() {
      const idx = wrapIdx(targetPos);
      if (idx !== lastReportedIndex) {
        lastReportedIndex = idx;
        if (onActiveChange) onActiveChange(items[idx], idx);
      }
    }

    function applyTransforms() {
      const stageW = stage && typeof stage.clientWidth === 'number' && stage.clientWidth > 0 ? stage.clientWidth : 860;
      const spread = Math.max(150, Math.min(235, stageW * 0.255));
      for (let i = 0; i < cardEls.length; i++) {
        const card = cardEls[i];
        const d = wrapDistance(i, pos);
        const absD = Math.abs(d);
        const x = d * spread;
        const rotY = Math.max(-46, Math.min(46, -d * 23));
        const z = -absD * 120;
        const scale = Math.max(0.66, 1 - absD * 0.13);
        const brightness = Math.max(0.45, 1 - absD * 0.19);
        const blurPx = absD < 0.25 ? 0 : Math.min(5, (absD - 0.15) * 1.65);
        const opacity = absD > (n / 2) - 0.15 && n > 4 ? 0.35 : Math.max(0.42, 1 - absD * 0.18);
        const zIdx = Math.round(50 - absD * 10);

        card.style.transform =
          'translate3d(' + x.toFixed(2) + 'px, 0px, ' + z.toFixed(2) + 'px) ' +
          'rotateY(' + rotY.toFixed(2) + 'deg) scale(' + scale.toFixed(3) + ')';
        card.style.filter = 'brightness(' + brightness.toFixed(3) + ') blur(' + blurPx.toFixed(2) + 'px)';
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(zIdx);
        card.setAttribute('data-tc-active', absD < 0.45 ? 'true' : 'false');
      }
    }

    function tick() {
      if (isDisposed) return;
      if (isDragging) {
        applyTransforms();
        rafId = raf(tick);
        return;
      }

      if (reduced) {
        pos = targetPos;
        velocity = 0;
        applyTransforms();
        rafId = null;
        return;
      }

      // Underdamped spring settling toward targetPos
      const stiffness = 0.13;
      const damping = 0.76;
      const force = (targetPos - pos) * stiffness;
      velocity = (velocity + force) * damping;
      pos += velocity;

      if (Math.abs(targetPos - pos) < 0.0012 && Math.abs(velocity) < 0.0012) {
        pos = targetPos;
        velocity = 0;
        applyTransforms();
        rafId = null;
        return;
      }

      applyTransforms();
      rafId = raf(tick);
    }

    function ensureTicking() {
      if (reduced) {
        pos = targetPos;
        applyTransforms();
        return;
      }
      if (!rafId && !isDisposed) {
        rafId = raf(tick);
      }
    }

    function stepBy(delta) {
      targetPos = Math.round(targetPos) + delta;
      notifyActive();
      ensureTicking();
    }

    function goTo(index) {
      const currentWrapped = wrapIdx(targetPos);
      let diff = ((index % n) + n) % n - currentWrapped;
      if (diff > n / 2) diff -= n;
      if (diff < -n / 2) diff += n;
      targetPos = Math.round(targetPos) + diff;
      notifyActive();
      ensureTicking();
    }

    function scheduleAutoplay() {
      if (autoplayTimer) clearInterval(autoplayTimer);
      if (reduced || n < 2 || typeof setInterval !== 'function') return;
      autoplayTimer = setInterval(function() {
        if (!isDisposed && !isHovered && !isDragging) {
          stepBy(1);
        }
      }, autoplayDelayMs);
    }

    function onPointerDown(e) {
      if (e.button !== undefined && e.button !== 0) return;
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX || 0;
      dragStartPos = pos;
      lastPointerX = dragStartX;
      lastPointerTime = Date.now();
      dragVelocity = 0;
      velocity = 0;
      if (stage && typeof stage.setPointerCapture === 'function' && e.pointerId !== undefined) {
        try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      }
      ensureTicking();
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      const clientX = e.clientX || 0;
      const dx = clientX - dragStartX;
      if (Math.abs(dx) > 6) dragMoved = true;

      const stageW = stage && typeof stage.clientWidth === 'number' && stage.clientWidth > 0 ? stage.clientWidth : 860;
      const spread = Math.max(150, Math.min(235, stageW * 0.255));
      pos = dragStartPos - dx / spread;

      const now = Date.now();
      const dt = Math.max(8, now - lastPointerTime);
      dragVelocity = ((lastPointerX - clientX) / spread) / dt; // cards per ms
      lastPointerX = clientX;
      lastPointerTime = now;
      applyTransforms();
    }

    function onPointerUp(e) {
      if (!isDragging) return;
      isDragging = false;
      if (stage && typeof stage.releasePointerCapture === 'function' && e.pointerId !== undefined) {
        try { stage.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      // Throw slightly with pointer velocity, then spring to nearest card
      const throwCards = Math.max(-1.6, Math.min(1.6, dragVelocity * 240));
      targetPos = Math.round(pos + throwCards);
      velocity = dragVelocity * 16;
      notifyActive();
      ensureTicking();
    }

    function onKeyDown(e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBy(1);
        scheduleAutoplay();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBy(-1);
        scheduleAutoplay();
      }
    }

    function onMouseEnter() { isHovered = true; }
    function onMouseLeave() { isHovered = false; }

    cardEls.forEach(function(card, i) {
      card.addEventListener('click', function() {
        if (dragMoved) {
          dragMoved = false;
          return;
        }
        const d = wrapDistance(i, pos);
        if (d < -0.35) {
          stepBy(-1);
          scheduleAutoplay();
        } else if (d > 0.35) {
          stepBy(1);
          scheduleAutoplay();
        } else if (onItemClick) {
          onItemClick(items[wrapIdx(targetPos)], wrapIdx(targetPos));
        }
      });
    });

    if (stage) {
      stage.addEventListener('pointerdown', onPointerDown);
      stage.addEventListener('pointermove', onPointerMove);
      stage.addEventListener('pointerup', onPointerUp);
      stage.addEventListener('pointercancel', onPointerUp);
      stage.addEventListener('keydown', onKeyDown);
      stage.addEventListener('mouseenter', onMouseEnter);
      stage.addEventListener('mouseleave', onMouseLeave);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', applyTransforms);

    applyTransforms();
    notifyActive();
    scheduleAutoplay();

    const cleanup = function() {
      isDisposed = true;
      if (rafId) caf(rafId);
      if (autoplayTimer) clearInterval(autoplayTimer);
      if (stage) {
        stage.removeEventListener('pointerdown', onPointerDown);
        stage.removeEventListener('pointermove', onPointerMove);
        stage.removeEventListener('pointerup', onPointerUp);
        stage.removeEventListener('pointercancel', onPointerUp);
        stage.removeEventListener('keydown', onKeyDown);
        stage.removeEventListener('mouseenter', onMouseEnter);
        stage.removeEventListener('mouseleave', onMouseLeave);
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', applyTransforms);
    };

    activeCleanups.push(cleanup);
    return {
      destroy: cleanup,
      stepBy: stepBy,
      goTo: goTo,
      getActiveIndex: function() { return wrapIdx(targetPos); }
    };
  }

  /**
   * Mounts Motion Brew ProjectIndex onto a container element.
   * Minimal 28px rounded white card with quiet numbered index, spring-gliding
   * pill, arrow turn, pointer-leaning 22px rounded photo panel, bottom scrim
   * caption + round open action, WebGL fragment shader transitions
   * (pixel | grain | gradient | mirror) with image cross-fade fallback,
   * autoplay line, and keyboard arrow support.
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountProjectIndex(el, opts) {
    if (!el) return null;
    const config = opts || {};
    const projects = Array.isArray(config.projects) ? config.projects : [];
    if (projects.length === 0) return null;

    const heading = config.heading || 'Selected venues';
    const counterLabel = config.counterLabel || 'Venue';
    const countNoun = config.countNoun || 'venues';
    const mode = config.mode === 'click' ? 'click' : 'hover';
    let transitionKind = config.transition || 'mirror'; // pixel | grain | gradient | mirror
    const intensity = config.intensity !== undefined ? Number(config.intensity) : 0.72;
    const autoplayMs = config.autoplayMs !== undefined ? Number(config.autoplayMs) : 4400;
    const imagePosition = config.imagePosition === 'left' ? 'left' : 'right';
    const onOpen = typeof config.onOpen === 'function' ? config.onOpen : null;

    const reduced = prefersReducedMotion();
    const raf = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : function(fn) { return setTimeout(fn, 16); };
    const caf = typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame.bind(window)
      : clearTimeout;

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function pad2(num) {
      return num < 10 ? '0' + num : String(num);
    }

    el.innerHTML =
      '<div class="vh-pi-shell">' +
        '<div class="vh-pi-card' + (imagePosition === 'left' ? ' is-img-left' : '') + '" tabindex="0" role="region" aria-label="' + esc(heading) + '">' +
          '<div class="vh-pi-list-col">' +
            '<div class="vh-pi-list-head">' +
              '<span class="vh-pi-heading">' + esc(heading) + '</span>' +
              '<span class="vh-pi-count">' + projects.length + ' ' + esc(countNoun) + '</span>' +
            '</div>' +
            '<div class="vh-pi-rows">' +
              '<div class="vh-pi-pill" aria-hidden="true"></div>' +
              projects.map(function(proj, i) {
                const meta = [proj.category || proj.type || '', proj.year || proj.capacity || ''].filter(Boolean).join(', ');
                return (
                  '<button type="button" class="vh-pi-row' + (i === 0 ? ' is-active' : '') + '" data-pi-index="' + i + '" data-pi-src="' + esc(proj.image || proj.src || '') + '">' +
                    '<span class="vh-pi-num">' + pad2(i + 1) + '</span>' +
                    '<span class="vh-pi-row-body">' +
                      '<span class="vh-pi-row-title">' + esc(proj.title || ('Venue ' + (i + 1))) + '</span>' +
                      '<span class="vh-pi-row-meta">' + esc(meta) + '</span>' +
                      '<span class="vh-pi-row-line" aria-hidden="true"><span class="vh-pi-row-fill"></span></span>' +
                    '</span>' +
                    '<span class="vh-pi-row-arrow" aria-hidden="true">' +
                      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
                    '</span>' +
                  '</button>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="vh-pi-media-col">' +
            '<div class="vh-pi-media-frame">' +
              '<div class="vh-pi-media-inner">' +
                '<img src="' + esc(projects[0].image || projects[0].src || '') + '" alt="' + esc(projects[0].title || '') + '" class="vh-pi-fallback-img is-visible" data-pi-layer="a">' +
                '<img src="' + esc(projects[0].image || projects[0].src || '') + '" alt="" class="vh-pi-fallback-img" data-pi-layer="b">' +
                '<canvas class="vh-pi-webgl-canvas" aria-hidden="true"></canvas>' +
              '</div>' +
              '<div class="vh-pi-scrim" aria-hidden="true"></div>' +
              '<div class="vh-pi-overlay">' +
                '<div class="vh-pi-caption">' +
                  '<div class="vh-pi-caption-idx">' + esc(counterLabel) + ' <span class="vh-pi-roll-num">01</span> / ' + pad2(projects.length) + '</div>' +
                  '<div class="vh-pi-caption-title">' + esc(projects[0].title || '') + '</div>' +
                '</div>' +
                '<button type="button" class="vh-pi-open-btn" aria-label="Open selected venue">' +
                  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    const cardEl = el.querySelector ? el.querySelector('.vh-pi-card') : null;
    const rowsWrap = el.querySelector ? el.querySelector('.vh-pi-rows') : null;
    const pillEl = el.querySelector ? el.querySelector('.vh-pi-pill') : null;
    const rowEls = el.querySelectorAll ? Array.from(el.querySelectorAll('.vh-pi-row')) : [];
    const mediaFrame = el.querySelector ? el.querySelector('.vh-pi-media-frame') : null;
    const mediaInner = el.querySelector ? el.querySelector('.vh-pi-media-inner') : null;
    const fallbackImgs = el.querySelectorAll ? Array.from(el.querySelectorAll('.vh-pi-fallback-img')) : [];
    const canvas = el.querySelector ? el.querySelector('.vh-pi-webgl-canvas') : null;
    const rollNumEl = el.querySelector ? el.querySelector('.vh-pi-roll-num') : null;
    const captionTitleEl = el.querySelector ? el.querySelector('.vh-pi-caption-title') : null;
    const openBtnEl = el.querySelector ? el.querySelector('.vh-pi-open-btn') : null;

    let activeIdx = 0;
    let isHovered = false;
    let isDisposed = false;
    let autoplayTimer = null;
    let tweenRaf = null;
    let activeLayer = 0;

    // WebGL setup for Pixel / Grain / Gradient / Mirror transitions
    let gl = null;
    let glReady = false;
    let program = null;
    let textures = [];
    let texSizes = [];
    let fromIdx = 0;
    let toIdx = 0;
    let tweenProgress = 1;

    function initWebGL() {
      if (reduced || !canvas || typeof canvas.getContext !== 'function') return;
      try {
        gl = canvas.getContext('webgl', { alpha: true, antialias: true }) ||
             canvas.getContext('experimental-webgl', { alpha: true, antialias: true });
      } catch (_) {
        gl = null;
      }
      if (!gl) return;

      const vsSrc =
        'attribute vec2 a_pos;' +
        'varying vec2 v_uv;' +
        'void main() { v_uv = a_pos * 0.5 + 0.5; v_uv.y = 1.0 - v_uv.y; gl_Position = vec4(a_pos, 0.0, 1.0); }';

      const fsSrc =
        'precision mediump float;' +
        'varying vec2 v_uv;' +
        'uniform sampler2D u_from;' +
        'uniform sampler2D u_to;' +
        'uniform float u_prog;' +
        'uniform float u_int;' +
        'uniform int u_mode;' +
        'uniform vec2 u_res;' +
        'uniform vec2 u_resFrom;' +
        'uniform vec2 u_resTo;' +
        'vec2 coverUv(vec2 uv, vec2 texRes, vec2 viewRes) {' +
          'float rs = viewRes.x / max(1.0, viewRes.y);' +
          'float rt = texRes.x / max(1.0, texRes.y);' +
          'vec2 s = rt > rs ? vec2(rs / rt, 1.0) : vec2(1.0, rt / rs);' +
          'return (uv - 0.5) * s + 0.5;' +
        '}' +
        'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }' +
        'void main() {' +
          'float p = clamp(u_prog, 0.0, 1.0);' +
          'float settleZoom = 1.0 + (1.0 - p) * 0.045;' +
          'vec2 uvFrom = coverUv(v_uv, u_resFrom, u_res);' +
          'vec2 uvTo = coverUv((v_uv - 0.5) / settleZoom + 0.5, u_resTo, u_res);' +
          'vec4 col = vec4(0.0);' +
          'if (u_mode == 0) {' + // pixel
            'float blocks = mix(140.0, 8.0 + (1.0 - u_int) * 14.0, sin(p * 3.14159));' +
            'vec2 puv = floor(v_uv * blocks) / blocks;' +
            'vec4 c0 = texture2D(u_from, coverUv(puv, u_resFrom, u_res));' +
            'vec4 c1 = texture2D(u_to, coverUv((puv - 0.5) / settleZoom + 0.5, u_resTo, u_res));' +
            'col = mix(c0, c1, smoothstep(0.42, 0.58, p));' +
          '} else if (u_mode == 1) {' + // grain
            'float n = hash(floor(v_uv * 220.0));' +
            'float m = smoothstep(p - 0.18, p + 0.18, n);' +
            'vec4 c0 = texture2D(u_from, uvFrom);' +
            'vec4 c1 = texture2D(u_to, uvTo);' +
            'float g = (hash(v_uv * 900.0 + p) - 0.5) * 0.14 * sin(p * 3.14159) * u_int;' +
            'col = mix(c1, c0, m) + vec4(g, g, g, 0.0);' +
          '} else if (u_mode == 2) {' + // gradient wipe
            'float diag = (v_uv.x * 0.65 + v_uv.y * 0.35);' +
            'float m = smoothstep(p * 1.3 - 0.25, p * 1.3, diag);' +
            'vec4 c0 = texture2D(u_from, uvFrom);' +
            'vec4 c1 = texture2D(u_to, uvTo);' +
            'float glow = exp(-abs(diag - p * 1.15) * 16.0) * 0.22 * u_int * sin(p * 3.14159);' +
            'col = mix(c1, c0, m) + vec4(glow);' +
          '} else {' + // mirror center split
            'float dist = abs(v_uv.x - 0.5) * 2.0;' +
            'float split = smoothstep(p - 0.08, p + 0.02, dist);' +
            'float shift = (1.0 - split) * (v_uv.x < 0.5 ? -p : p) * 0.08;' +
            'vec4 c0 = texture2D(u_from, coverUv(vec2(v_uv.x + shift, v_uv.y), u_resFrom, u_res));' +
            'vec4 c1 = texture2D(u_to, uvTo);' +
            'float seam = exp(-abs(dist - p) * 32.0) * 0.28 * u_int * sin(p * 3.14159);' +
            'col = mix(c1, c0, split) + vec4(seam);' +
          '}' +
          'gl_FragColor = vec4(col.rgb, 1.0);' +
        '}';

      function compile(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
        return s;
      }

      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return;
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      textures = projects.map(function(proj, idx) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([14, 24, 18, 255]));
        texSizes[idx] = [16, 9];

        if (typeof Image === 'function') {
          const im = new Image();
          im.crossOrigin = 'anonymous';
          im.onload = function() {
            if (isDisposed || !gl) return;
            texSizes[idx] = [im.naturalWidth || 1600, im.naturalHeight || 900];
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
            drawWebGL();
          };
          im.src = proj.image || proj.src || '';
        }
        return tex;
      });

      glReady = true;
      canvas.classList.add('is-ready');
      drawWebGL();
    }

    function modeCode(name) {
      if (name === 'pixel') return 0;
      if (name === 'grain') return 1;
      if (name === 'gradient') return 2;
      return 3; // mirror
    }

    function drawWebGL() {
      if (!glReady || !gl || !program || isDisposed) return;
      const w = Math.max(2, mediaFrame && mediaFrame.clientWidth ? mediaFrame.clientWidth : 520);
      const h = Math.max(2, mediaFrame && mediaFrame.clientHeight ? mediaFrame.clientHeight : 380);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.useProgram(program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures[fromIdx] || textures[0]);
      gl.uniform1i(gl.getUniformLocation(program, 'u_from'), 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures[toIdx] || textures[0]);
      gl.uniform1i(gl.getUniformLocation(program, 'u_to'), 1);

      gl.uniform1f(gl.getUniformLocation(program, 'u_prog'), tweenProgress);
      gl.uniform1f(gl.getUniformLocation(program, 'u_int'), intensity);
      gl.uniform1i(gl.getUniformLocation(program, 'u_mode'), modeCode(transitionKind));
      gl.uniform2f(gl.getUniformLocation(program, 'u_res'), w, h);
      const sf = texSizes[fromIdx] || [16, 9];
      const st = texSizes[toIdx] || [16, 9];
      gl.uniform2f(gl.getUniformLocation(program, 'u_resFrom'), sf[0], sf[1]);
      gl.uniform2f(gl.getUniformLocation(program, 'u_resTo'), st[0], st[1]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function positionPill(idx) {
      if (!pillEl || !rowEls[idx] || !rowsWrap) return;
      const row = rowEls[idx];
      const top = row.offsetTop || (idx * 68);
      const height = row.offsetHeight || 62;
      pillEl.style.height = height + 'px';
      pillEl.style.transform = 'translate3d(0px, ' + top + 'px, 0px)';
    }

    function updateCaption(idx) {
      const proj = projects[idx];
      if (rollNumEl) {
        rollNumEl.textContent = pad2(idx + 1);
        rollNumEl.classList.remove('is-roll');
        void rollNumEl.offsetWidth;
        rollNumEl.classList.add('is-roll');
      }
      if (captionTitleEl) {
        captionTitleEl.textContent = proj.title || '';
        captionTitleEl.classList.remove('is-roll');
        void captionTitleEl.offsetWidth;
        captionTitleEl.classList.add('is-roll');
      }
    }

    function animateMedia(prevIdx, nextIdx) {
      // Crossfade fallback imgs always stay in sync
      if (fallbackImgs.length === 2) {
        const nextLayer = 1 - activeLayer;
        fallbackImgs[nextLayer].src = projects[nextIdx].image || projects[nextIdx].src || '';
        fallbackImgs[nextLayer].alt = projects[nextIdx].title || '';
        fallbackImgs[nextLayer].classList.add('is-visible');
        fallbackImgs[activeLayer].classList.remove('is-visible');
        activeLayer = nextLayer;
      }

      if (!glReady || reduced) {
        fromIdx = nextIdx;
        toIdx = nextIdx;
        tweenProgress = 1;
        return;
      }

      if (tweenRaf) caf(tweenRaf);
      fromIdx = prevIdx;
      toIdx = nextIdx;
      tweenProgress = 0;
      const startTime = Date.now();
      const dur = 760;

      function stepTween() {
        if (isDisposed) return;
        const t = Math.min(1, (Date.now() - startTime) / dur);
        // easeInOutCubic
        tweenProgress = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        drawWebGL();
        if (t < 1) {
          tweenRaf = raf(stepTween);
        } else {
          tweenRaf = null;
          fromIdx = nextIdx;
          tweenProgress = 1;
          drawWebGL();
        }
      }

      tweenRaf = raf(stepTween);
    }

    function restartProgressLine(idx) {
      rowEls.forEach(function(r, i) {
        const fill = r.querySelector('.vh-pi-row-fill');
        if (!fill) return;
        fill.style.transition = 'none';
        fill.style.transform = 'scaleX(0)';
        if (i === idx && !reduced && autoplayMs > 0 && !isHovered) {
          void fill.offsetWidth;
          fill.style.transition = 'transform ' + autoplayMs + 'ms linear';
          fill.style.transform = 'scaleX(1)';
        }
      });
    }

    function setActive(idx, force) {
      const clamped = ((idx % projects.length) + projects.length) % projects.length;
      if (!force && clamped === activeIdx) return;
      const prev = activeIdx;
      activeIdx = clamped;

      rowEls.forEach(function(r, i) {
        r.classList.toggle('is-active', i === activeIdx);
      });
      positionPill(activeIdx);
      updateCaption(activeIdx);
      animateMedia(prev, activeIdx);
      restartProgressLine(activeIdx);
    }

    function scheduleAutoplay() {
      if (autoplayTimer) clearInterval(autoplayTimer);
      if (reduced || autoplayMs <= 0 || projects.length < 2 || typeof setInterval !== 'function') return;
      restartProgressLine(activeIdx);
      autoplayTimer = setInterval(function() {
        if (!isDisposed && !isHovered) {
          setActive(activeIdx + 1);
        }
      }, autoplayMs);
    }

    rowEls.forEach(function(row, i) {
      if (mode === 'hover') {
        row.addEventListener('mouseenter', function() {
          setActive(i);
          scheduleAutoplay();
        });
      }
      row.addEventListener('focus', function() {
        setActive(i);
      });
      row.addEventListener('click', function() {
        if (mode === 'click' && activeIdx !== i) {
          setActive(i);
          scheduleAutoplay();
        } else if (onOpen) {
          onOpen(projects[i], i);
        }
      });
    });

    if (openBtnEl) {
      openBtnEl.addEventListener('click', function() {
        if (onOpen) onOpen(projects[activeIdx], activeIdx);
      });
    }

    // Gentle pointer lean on the photo panel
    function onMediaMove(e) {
      if (reduced || !mediaInner || !mediaFrame || typeof mediaFrame.getBoundingClientRect !== 'function') return;
      const rect = mediaFrame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      const rx = -ny * 3.2;
      const ry = nx * 3.8;
      mediaInner.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(1.015)';
    }

    function onMediaLeave() {
      if (!mediaInner) return;
      mediaInner.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
    }

    function onCardEnter() {
      isHovered = true;
      restartProgressLine(-1);
    }

    function onCardLeave() {
      isHovered = false;
      restartProgressLine(activeIdx);
    }

    function onKeyDown(e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setActive(activeIdx + 1);
        scheduleAutoplay();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setActive(activeIdx - 1);
        scheduleAutoplay();
      } else if (e.key === 'Enter' && onOpen) {
        onOpen(projects[activeIdx], activeIdx);
      }
    }

    if (mediaFrame) {
      mediaFrame.addEventListener('mousemove', onMediaMove);
      mediaFrame.addEventListener('mouseleave', onMediaLeave);
    }
    if (cardEl) {
      cardEl.addEventListener('mouseenter', onCardEnter);
      cardEl.addEventListener('mouseleave', onCardLeave);
      cardEl.addEventListener('keydown', onKeyDown);
    }

    function onResize() {
      positionPill(activeIdx);
      drawWebGL();
    }
    window.addEventListener('resize', onResize);

    initWebGL();
    positionPill(0);
    scheduleAutoplay();

    const cleanup = function() {
      isDisposed = true;
      if (autoplayTimer) clearInterval(autoplayTimer);
      if (tweenRaf) caf(tweenRaf);
      if (mediaFrame) {
        mediaFrame.removeEventListener('mousemove', onMediaMove);
        mediaFrame.removeEventListener('mouseleave', onMediaLeave);
      }
      if (cardEl) {
        cardEl.removeEventListener('mouseenter', onCardEnter);
        cardEl.removeEventListener('mouseleave', onCardLeave);
        cardEl.removeEventListener('keydown', onKeyDown);
      }
      window.removeEventListener('resize', onResize);
    };

    activeCleanups.push(cleanup);
    return {
      destroy: cleanup,
      setActive: setActive,
      setTransition: function(kind) {
        transitionKind = kind || 'mirror';
        animateMedia(activeIdx === 0 ? (projects.length > 1 ? 1 : 0) : activeIdx - 1, activeIdx);
      },
      openCurrent: function() {
        if (onOpen) onOpen(projects[activeIdx], activeIdx);
      },
      getActiveIndex: function() { return activeIdx; }
    };
  }

  /**
   * Mounts Motion Brew PixelBlast interactive dithered-cloud canvas background.
   * Renders a full-size 2D canvas behind container children (z-index: 0), with
   * looping Lissajous cloud bodies torn by 2D value noise, 4x4 Bayer ordered
   * dithering into stepped square/circle/diamond dots, per-dot shimmer, optional
   * rolling perspective floor, eased pointer glow, press + idle ripples,
   * center-out intro burst ring, layout-only sizing, IntersectionObserver pause,
   * and static single-frame fallback under reduced motion.
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountPixelBlast(el, opts) {
    if (!el) return null;
    const config = opts || {};
    const cellSize = Math.max(6, Number(config.cellSize) || 12);
    const speed = config.speed !== undefined ? Number(config.speed) : 0.5;
    const coverage = config.coverage !== undefined ? Number(config.coverage) : 1.3;
    const density = config.density !== undefined ? Number(config.density) : 1.0;
    const shape = (config.shape === 'circle' || config.shape === 'diamond') ? config.shape : 'square';
    const colorRgb = config.colorRgb || [20, 83, 45]; // Varsity forest green ink for white/light UI
    const maxAlpha = config.maxAlpha !== undefined ? Number(config.maxAlpha) : 0.24;
    const perspectiveFloor = config.perspectiveFloor !== false;
    const reduced = prefersReducedMotion();
    const raf = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : function(fn) { return setTimeout(fn, 16); };
    const caf = typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame.bind(window)
      : clearTimeout;

    // Avoid duplicate canvas mount on same container
    if (el.children && Array.prototype.some.call(el.children, function(c) {
      return c && c.classList && typeof c.classList.contains === 'function' && c.classList.contains('vh-pb-canvas');
    })) {
      return function() {};
    }

    el.classList.add('vh-pb-host');
    const canvas = document.createElement('canvas');
    canvas.className = 'vh-pb-canvas';
    if (canvas.classList && typeof canvas.classList.add === 'function') {
      canvas.classList.add('vh-pb-canvas');
    }
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('data-pb-cell-size', String(cellSize));
    canvas.setAttribute('data-pb-speed', String(speed));
    canvas.setAttribute('data-pb-coverage', String(coverage));

    if (el.firstChild && typeof el.insertBefore === 'function') {
      el.insertBefore(canvas, el.firstChild);
    } else {
      el.appendChild(canvas);
    }

    let ctx = null;
    try {
      ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
    } catch (_) {
      ctx = null;
    }

    const BAYER_4X4 = [
      0 / 16,  8 / 16,  2 / 16, 10 / 16,
     12 / 16,  4 / 16, 14 / 16,  6 / 16,
      3 / 16, 11 / 16,  1 / 16,  9 / 16,
     15 / 16,  7 / 16, 13 / 16,  5 / 16
    ];

    function hash2(ix, iy) {
      let n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    }

    function valueNoise(x, y) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = x - ix;
      const fy = y - iy;
      const ux = fx * fx * (3 - 2 * fx);
      const uy = fy * fy * (3 - 2 * fy);
      const a = hash2(ix, iy);
      const b = hash2(ix + 1, iy);
      const c = hash2(ix, iy + 1);
      const d = hash2(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }

    let layoutW = 960;
    let layoutH = 480;
    let dpr = 1;

    function measureLayout() {
      const w = typeof el.clientWidth === 'number' && el.clientWidth > 0 ? el.clientWidth : 960;
      const h = typeof el.clientHeight === 'number' && el.clientHeight > 0 ? el.clientHeight : 480;
      layoutW = w;
      layoutH = h;
      dpr = Math.min(2, (typeof window.devicePixelRatio === 'number' && window.devicePixelRatio > 0) ? window.devicePixelRatio : 1);
      canvas.width = Math.max(2, Math.floor(layoutW * dpr));
      canvas.height = Math.max(2, Math.floor(layoutH * dpr));
    }

    let pointerInside = false;
    let targetPx = 0.5;
    let targetPy = 0.5;
    let smoothPx = 0.5;
    let smoothPy = 0.5;
    let pointerGlow = 0;

    const ripples = [];
    const startTime = Date.now();
    let lastAmbientRipple = startTime;
    let isVisible = true;
    let isDisposed = false;
    let rafId = null;

    function pushRipple(nx, ny, maxRadiusPx) {
      ripples.push({
        x: nx,
        y: ny,
        birth: Date.now(),
        maxR: maxRadiusPx || Math.max(layoutW, layoutH) * 0.65
      });
      if (ripples.length > 6) ripples.shift();
    }

    function drawDot(x, y, size, alpha) {
      if (alpha <= 0.004 || size <= 0.4) return;
      ctx.fillStyle = 'rgba(' + colorRgb[0] + ',' + colorRgb[1] + ',' + colorRgb[2] + ',' + alpha.toFixed(3) + ')';
      if (shape === 'circle') {
        ctx.beginPath();
        ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (shape === 'diamond') {
        const r = size * 0.54;
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        ctx.closePath();
        ctx.fill();
      } else {
        const half = size * 0.5;
        ctx.fillRect(x - half, y - half, size, size);
      }
    }

    function renderFrame(now) {
      if (!ctx || isDisposed) return;

      const elapsedSec = (now - startTime) * 0.001;
      const t = elapsedSec * speed;

      // Ease pointer glow
      smoothPx += (targetPx - smoothPx) * 0.14;
      smoothPy += (targetPy - smoothPy) * 0.14;
      pointerGlow += ((pointerInside ? 1 : 0) - pointerGlow) * 0.1;

      // Spawn autonomous ambient ripple while pointer is away
      if (!reduced && !pointerInside && (now - lastAmbientRipple) > 3600) {
        lastAmbientRipple = now;
        const rx = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.1));
        const ry = 0.28 + 0.44 * (0.5 + 0.5 * Math.cos(t * 0.87));
        pushRipple(rx, ry, Math.max(layoutW, layoutH) * 0.48);
      }

      // Prune finished ripples
      for (let r = ripples.length - 1; r >= 0; r--) {
        if ((now - ripples[r].birth) > 1600) ripples.splice(r, 1);
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, layoutW, layoutH);

      const cols = Math.ceil(layoutW / cellSize);
      const rows = Math.ceil(layoutH / cellSize);

      // 4 looping Lissajous clouds wandering the full layout area
      const clouds = [
        { cx: 0.5 + 0.34 * Math.sin(t * 0.42 + 0.4), cy: 0.48 + 0.28 * Math.sin(t * 0.63 + 1.1), rad: 0.26 * coverage },
        { cx: 0.5 + 0.38 * Math.sin(t * 0.31 + 2.3), cy: 0.50 + 0.30 * Math.cos(t * 0.51 + 0.2), rad: 0.24 * coverage },
        { cx: 0.5 + 0.29 * Math.cos(t * 0.48 + 4.1), cy: 0.45 + 0.26 * Math.sin(t * 0.37 + 3.0), rad: 0.21 * coverage },
        { cx: 0.5 + 0.32 * Math.sin(t * 0.27 + 5.2), cy: 0.55 + 0.24 * Math.cos(t * 0.44 + 2.7), rad: 0.23 * coverage }
      ];

      // Intro center-out burst ring (first 1.15s)
      const introProgress = reduced ? 1 : Math.min(1, elapsedSec / 1.15);
      const introRadius = introProgress * Math.hypot(layoutW * 0.5, layoutH * 0.5) * 1.1;

      const pxWorld = smoothPx * layoutW;
      const pyWorld = smoothPy * layoutH;
      const pointerRad = Math.max(120, Math.min(layoutW, layoutH) * 0.24);

      for (let gy = 0; gy < rows; gy++) {
        const y = gy * cellSize + cellSize * 0.5;
        const ny = y / Math.max(1, layoutH);

        for (let gx = 0; gx < cols; gx++) {
          const x = gx * cellSize + cellSize * 0.5;
          const nx = x / Math.max(1, layoutW);

          // Center-out intro burst clip + bright ring behind wavefront
          let introBoost = 0;
          if (introProgress < 1) {
            const distCenter = Math.hypot(x - layoutW * 0.5, y - layoutH * 0.5);
            if (distCenter > introRadius) continue;
            const ringDist = Math.abs(distCenter - introRadius);
            if (ringDist < 38) introBoost = (1 - ringDist / 38) * 0.32;
          }

          // Lissajous cloud intensity torn by value noise
          let cloudVal = 0;
          for (let c = 0; c < clouds.length; c++) {
            const dx = (nx - clouds[c].cx);
            const dy = (ny - clouds[c].cy) * (layoutH / Math.max(1, layoutW));
            const dist = Math.hypot(dx, dy);
            const fall = Math.max(0, 1 - dist / Math.max(0.08, clouds[c].rad));
            cloudVal = Math.max(cloudVal, fall * fall);
          }

          const tear = valueNoise(gx * 0.16 + t * 0.45, gy * 0.16 - t * 0.32);
          let field = Math.max(0, (cloudVal * 1.18 + (tear - 0.5) * 0.52) * density);

          // Pointer proximity glow
          let glowVal = 0;
          if (pointerGlow > 0.01) {
            const pDist = Math.hypot(x - pxWorld, y - pyWorld);
            if (pDist < pointerRad) {
              const g = 1 - pDist / pointerRad;
              glowVal = g * g * pointerGlow * 0.65;
              field += glowVal * 0.55;
            }
          }

          // Active ripples (press + idle ambient)
          let rippleBoost = 0;
          for (let r = 0; r < ripples.length; r++) {
            const rp = ripples[r];
            const age = (now - rp.birth) * 0.001;
            const curR = age * (rp.maxR * 0.72);
            const dRp = Math.hypot(x - rp.x * layoutW, y - rp.y * layoutH);
            const band = Math.abs(dRp - curR);
            if (band < 46) {
              const fade = Math.max(0, 1 - age / 1.55);
              rippleBoost = Math.max(rippleBoost, (1 - band / 46) * fade * 0.72);
            }
          }
          field += rippleBoost * 0.65;

          // Perspective rolling floor in lower band
          if (perspectiveFloor && ny > 0.72) {
            const floorDepth = (ny - 0.72) / 0.28;
            const horizonSpread = Math.abs(nx - 0.5) * (1.2 - floorDepth * 0.45);
            const scrollWave = Math.sin((1 / Math.max(0.12, floorDepth)) * 2.2 - t * 3.8);
            if (scrollWave > 0.25 && horizonSpread < 0.52) {
              field += floorDepth * 0.32 * scrollWave;
            }
          }

          // 4x4 Bayer ordered dithering + stepped size quantization
          const bayer = BAYER_4X4[(gy & 3) * 4 + (gx & 3)];
          const phase = hash2(gx * 1.37, gy * 2.11) * Math.PI * 2;
          const shimmer = 0.82 + 0.18 * Math.sin(t * 2.6 + phase);
          const lum = Math.min(1.0, field * shimmer + introBoost);

          if (lum > bayer) {
            const stepIdx = lum > 0.85 ? 4 : (lum > 0.62 ? 3 : (lum > 0.38 ? 2 : 1));
            const dotSize = (cellSize * 0.82) * (stepIdx / 4);
            const alpha = Math.min(0.42, maxAlpha * (0.45 + 0.55 * lum) + glowVal * 0.14 + rippleBoost * 0.18 + introBoost * 0.25);
            drawDot(x, y, dotSize, alpha);
          }
        }
      }

      ctx.restore();
    }

    function loop() {
      if (isDisposed || !isVisible || reduced) {
        rafId = null;
        return;
      }
      renderFrame(Date.now());
      rafId = raf(loop);
    }

    function startLoop() {
      if (reduced) {
        renderFrame(Date.now());
        return;
      }
      if (!rafId && isVisible && !isDisposed) {
        rafId = raf(loop);
      }
    }

    function onPointerMove(e) {
      if (typeof el.getBoundingClientRect !== 'function') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerInside = true;
      targetPx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      targetPy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    }

    function onPointerLeave() {
      pointerInside = false;
    }

    function onPointerDown(e) {
      if (typeof el.getBoundingClientRect !== 'function') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      pushRipple(nx, ny, Math.max(layoutW, layoutH) * 0.72);
    }

    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerleave', onPointerLeave);
    el.addEventListener('pointerdown', onPointerDown);

    let resizeObs = null;
    if (typeof window.ResizeObserver === 'function') {
      resizeObs = new window.ResizeObserver(function() {
        measureLayout();
        if (reduced) renderFrame(Date.now());
      });
      resizeObs.observe(el);
    }

    let ioObs = null;
    if (typeof window.IntersectionObserver === 'function') {
      ioObs = new window.IntersectionObserver(function(entries) {
        const entry = entries[0];
        if (!entry) return;
        isVisible = Boolean(entry.isIntersecting);
        if (isVisible) startLoop();
        else if (rafId) {
          caf(rafId);
          rafId = null;
        }
      }, { threshold: 0.02 });
      ioObs.observe(el);
    }

    function onResize() {
      measureLayout();
      if (reduced) renderFrame(Date.now());
    }
    window.addEventListener('resize', onResize);

    measureLayout();
    startLoop();

    const cleanup = function() {
      isDisposed = true;
      if (rafId) caf(rafId);
      if (resizeObs && typeof resizeObs.disconnect === 'function') resizeObs.disconnect();
      if (ioObs && typeof ioObs.disconnect === 'function') ioObs.disconnect();
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };

    activeCleanups.push(cleanup);
    return cleanup;
  }

  /**
   * Scans root for `[data-vh-pixel-blast]` white/light UI sections and
   * initializes PixelBlast canvas backgrounds on each.
   *
   * @param {HTMLElement|Document} root
   */
  function mountPixelBlasts(root) {
    const scope = root || document;
    if (!scope || typeof scope.querySelectorAll !== 'function') return;
    const nodes = scope.querySelectorAll('[data-vh-pixel-blast]');
    nodes.forEach(function(node) {
      if (!node) return;
      const cellSize = node.getAttribute ? Number(node.getAttribute('data-pb-cell-size')) || 12 : 12;
      const speed = node.getAttribute && node.getAttribute('data-pb-speed') !== null ? Number(node.getAttribute('data-pb-speed')) : 0.5;
      const coverage = node.getAttribute && node.getAttribute('data-pb-coverage') !== null ? Number(node.getAttribute('data-pb-coverage')) : 1.3;
      const density = node.getAttribute && node.getAttribute('data-pb-density') !== null ? Number(node.getAttribute('data-pb-density')) : 1.0;
      const shape = node.getAttribute ? (node.getAttribute('data-pb-shape') || 'square') : 'square';
      mountPixelBlast(node, {
        cellSize: cellSize,
        speed: speed,
        coverage: coverage,
        density: density,
        shape: shape
      });
    });
  }

  /**
   * Mounts Motion Brew VerifyFlow interactive step card onto a container.
   * Renders a white card with rolling subtitle, round lock/spinner/check status
   * icon with ring pulse, 3-segment pill progress bar + step caption + rolling
   * mm:ss timer, and adaptive-height body across 3 stages:
   *  - Stage 1 (connect / intake): provider + optional mock-problem row with shimmering pill CTA
   *  - Stage 2 (checking): soft checklist where a white highlight slides across rows (Queued -> Checking -> Passed)
   *  - Stage 3 (connected / submitted): scalloped seal spin + burst sparks + draining countdown Continue button
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountVerifyFlow(el, opts) {
    if (!el) return null;
    const config = opts || {};
    const title = config.title || 'Verify & Dispatch';
    const provider = config.provider || 'GitHub';
    const destination = config.destination || 'VarsityHub';
    const signInLabel = config.signInLabel || 'Verify & Send';
    const continueLabel = config.continueLabel || 'Continue';
    const checks = Array.isArray(config.checks) && config.checks.length > 0
      ? config.checks
      : [
          'Validating environment & snapshot',
          'Checking reproduction metadata',
          'Signing diagnostic payload',
          'Dispatching mock report'
        ];
    const showBugForm = Boolean(config.showBugForm);
    const onSignIn = typeof config.onSignIn === 'function' ? config.onSignIn : null;
    const onContinue = typeof config.onContinue === 'function' ? config.onContinue : null;
    const initialStage = (config.stage === 2 || config.stage === 'checking')
      ? 2
      : ((config.stage === 3 || config.stage === 'connected') ? 3 : 1);
    let stage = initialStage;
    let passedCount = typeof config.completed === 'number' ? Math.max(0, Math.min(checks.length, config.completed)) : 0;
    const reduced = prefersReducedMotion();

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function fmtTimer(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    let elapsedSec = 0;
    let timerInterval = null;
    let checkTimers = [];
    let autoContinueTimer = null;
    let isDisposed = false;

    const bugFormMarkup = showBugForm ? (
      '<div class="vh-vf-bug-form">' +
        '<div class="vh-vf-field-full">' +
          '<label class="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1" for="vh-vf-bug-summary">Mock Problem Summary</label>' +
          '<input id="vh-vf-bug-summary" type="text" class="vh-vf-input" value="Sample UI layout alignment check on Matchday Calendar card">' +
        '</div>' +
        '<div>' +
          '<label class="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1" for="vh-vf-bug-area">Affected Module</label>' +
          '<select id="vh-vf-bug-area" class="vh-vf-input">' +
            '<option value="Home / Schedules">Home &amp; Schedules</option>' +
            '<option value="Rosters & Coaches">Rosters &amp; Coaches</option>' +
            '<option value="Merch & Venues Modals">Merch &amp; Venues Modals</option>' +
            '<option value="Athlete / Coach Portal">Athlete / Coach Portal</option>' +
          '</select>' +
        '</div>' +
        '<div>' +
          '<label class="block text-[11px] font-bold uppercase tracking-wider text-[#52525B] mb-1" for="vh-vf-bug-severity">Severity</label>' +
          '<select id="vh-vf-bug-severity" class="vh-vf-input">' +
            '<option value="Low • Cosmetic">Low • Cosmetic</option>' +
            '<option value="Medium • Functional" selected>Medium • Functional</option>' +
            '<option value="High • Blocker">High • Blocker</option>' +
          '</select>' +
        '</div>' +
      '</div>'
    ) : '';

    const sparksMarkup = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(function(deg) {
      const rad = (deg * Math.PI) / 180;
      const dist = 36 + (deg % 60 === 0 ? 10 : 0);
      const sx = Math.round(Math.cos(rad) * dist);
      const sy = Math.round(Math.sin(rad) * dist);
      return '<span class="vh-vf-spark" style="--sx:' + sx + 'px; --sy:' + sy + 'px; animation-delay:' + ((deg % 90) * 1.5) + 'ms;"></span>';
    }).join('');

    el.innerHTML =
      '<div class="vh-vf-card">' +
        '<div class="vh-vf-header">' +
          '<div class="min-w-0">' +
            '<h3 class="text-lg sm:text-xl font-semibold text-[#0B1410] tracking-tight">' + esc(title) + '</h3>' +
            '<div class="vh-vf-subtitle" data-vf-subtitle>Step 1: Prepare diagnostic snapshot for ' + esc(destination) + '</div>' +
          '</div>' +
          '<div class="vh-vf-status-circle" data-vf-status-circle>' +
            '<span class="vh-vf-ring-pulse" aria-hidden="true"></span>' +
            '<span data-vf-status-icon>' +
              '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' +
            '</span>' +
          '</div>' +
        '</div>' +
        '<div class="vh-vf-progress-row">' +
          '<div class="vh-vf-segments">' +
            '<div class="vh-vf-seg is-active" data-vf-seg="1"><div class="vh-vf-seg-fill"></div></div>' +
            '<div class="vh-vf-seg" data-vf-seg="2"><div class="vh-vf-seg-fill"></div></div>' +
            '<div class="vh-vf-seg" data-vf-seg="3"><div class="vh-vf-seg-fill"></div></div>' +
          '</div>' +
          '<span class="vh-vf-step-caption" data-vf-caption>Step 1 of 3</span>' +
          '<span class="vh-vf-timer" data-vf-timer>00:00</span>' +
        '</div>' +
        '<div class="vh-vf-body-glide" data-vf-body>' +
          '<div data-vf-stage="1">' +
            bugFormMarkup +
            '<div class="vh-vf-provider-row">' +
              '<div class="flex items-center gap-3 min-w-0">' +
                '<div class="w-9 h-9 rounded-full bg-white border border-[#DCE4DF] flex items-center justify-center text-[#0B1410] flex-shrink-0">' +
                  '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/></svg>' +
                '</div>' +
                '<div class="min-w-0">' +
                  '<div class="text-xs font-semibold text-[#0B1410] truncate">' + esc(provider) + ' → ' + esc(destination) + '</div>' +
                  '<div class="text-[11px] text-[#71717A] truncate">Sandbox mock diagnostic • Zero live data modified</div>' +
                '</div>' +
              '</div>' +
              '<button type="button" class="vh-vf-signin-btn" data-vf-signin>' +
                '<span class="vh-vf-signin-shimmer" aria-hidden="true"></span>' +
                '<span class="relative z-10">' + esc(signInLabel) + '</span>' +
                '<svg class="relative z-10" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
          '<div data-vf-stage="2" style="display:none;">' +
            '<div class="vh-vf-checklist">' +
              '<div class="vh-vf-check-highlight" style="top:8px;" data-vf-highlight aria-hidden="true"></div>' +
              checks.map(function(label, idx) {
                return (
                  '<div class="vh-vf-check-row" data-vf-check-row="' + idx + '">' +
                    '<span class="text-xs font-medium text-[#0B1410] truncate">' + esc(label) + '</span>' +
                    '<span class="vh-vf-check-badge" data-vf-badge="' + idx + '">Queued</span>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
          '<div data-vf-stage="3" style="display:none;">' +
            '<div class="vh-vf-complete-stage">' +
              '<div class="vh-vf-seal-wrap">' +
                sparksMarkup +
                '<svg class="vh-vf-seal" viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
                  '<path d="M32 4l6.5 4.9 8.1-.5 3.1 7.6 7.6 3.1-.5 8.1L61 32l-4.2 6.8.5 8.1-7.6 3.1-3.1 7.6-8.1-.5L32 60l-6.5-4.9-8.1.5-3.1-7.6-7.6-3.1.5-8.1L3 32l4.2-6.8-.5-8.1 7.6-3.1 3.1-7.6 8.1.5L32 4z" fill="#D4F9E0" stroke="#0e8140" stroke-width="2.5"/>' +
                  '<path d="M22 33l6.5 6.5L43 25" stroke="#0e8140" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
                '</svg>' +
              '</div>' +
              '<h4 class="text-lg font-semibold text-[#0B1410]">Mock Issue Dispatched to ' + esc(destination) + '</h4>' +
              '<p class="text-xs text-[#52525B] mt-1 max-w-sm" data-vf-ticket-msg>Reference <strong class="text-[#0B1410]" data-vf-ticket-id>VH-MOCK-402</strong> verified and logged cleanly.</p>' +
              '<button type="button" class="vh-vf-continue-btn" data-vf-continue>' +
                '<span>' + esc(continueLabel) + '</span>' +
                '<svg class="vh-vf-countdown-ring" viewBox="0 0 18 18" aria-hidden="true">' +
                  '<circle cx="9" cy="9" r="7" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2.5"/>' +
                  '<circle class="vh-vf-countdown-arc" cx="9" cy="9" r="7"/>' +
                '</svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="sr-only" aria-live="polite" data-vf-live>Ready to verify and send mock problem.</div>' +
      '</div>';

    const subtitleEl = el.querySelector ? el.querySelector('[data-vf-subtitle]') : null;
    const statusCircleEl = el.querySelector ? el.querySelector('[data-vf-status-circle]') : null;
    const statusIconEl = el.querySelector ? el.querySelector('[data-vf-status-icon]') : null;
    const captionEl = el.querySelector ? el.querySelector('[data-vf-caption]') : null;
    const timerEl = el.querySelector ? el.querySelector('[data-vf-timer]') : null;
    const liveEl = el.querySelector ? el.querySelector('[data-vf-live]') : null;
    const segEls = el.querySelectorAll ? Array.from(el.querySelectorAll('[data-vf-seg]')) : [];
    const stagePanels = el.querySelectorAll ? Array.from(el.querySelectorAll('[data-vf-stage]')) : [];
    const highlightEl = el.querySelector ? el.querySelector('[data-vf-highlight]') : null;
    const badgeEls = el.querySelectorAll ? Array.from(el.querySelectorAll('[data-vf-badge]')) : [];
    const signInBtn = el.querySelector ? el.querySelector('[data-vf-signin]') : null;
    const continueBtn = el.querySelector ? el.querySelector('[data-vf-continue]') : null;
    const ticketIdEl = el.querySelector ? el.querySelector('[data-vf-ticket-id]') : null;

    function announce(msg) {
      if (liveEl) liveEl.textContent = msg;
    }

    function setSubtitle(text) {
      if (!subtitleEl) return;
      subtitleEl.textContent = text;
      if (!reduced) {
        subtitleEl.classList.remove('is-roll');
        void subtitleEl.offsetWidth;
        subtitleEl.classList.add('is-roll');
      }
    }

    function updateStatusIcon(st) {
      if (statusCircleEl) {
        statusCircleEl.classList.toggle('is-checking', st === 2);
        statusCircleEl.classList.toggle('is-done', st === 3);
      }
      if (!statusIconEl) return;
      if (st === 1) {
        statusIconEl.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
      } else if (st === 2) {
        statusIconEl.innerHTML = '<svg class="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="9" opacity="0.25"/><path d="M12 3a9 9 0 0 1 9 9" stroke-linecap="round"/></svg>';
      } else {
        statusIconEl.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      }
    }

    function updateChecklist(completedCount) {
      const runningIdx = Math.min(checks.length - 1, completedCount);
      if (highlightEl) {
        highlightEl.style.top = (8 + runningIdx * 54) + 'px';
        highlightEl.style.opacity = completedCount >= checks.length ? '0.45' : '1';
      }
      badgeEls.forEach(function(b, idx) {
        b.classList.remove('is-checking', 'is-passed');
        if (idx < completedCount) {
          b.textContent = 'Passed';
          b.classList.add('is-passed');
        } else if (idx === runningIdx && stage === 2) {
          b.textContent = 'Checking';
          b.classList.add('is-checking');
        } else {
          b.textContent = 'Queued';
        }
      });
    }

    function collectPayload() {
      const sumEl = el.querySelector ? el.querySelector('#vh-vf-bug-summary') : null;
      const areaEl = el.querySelector ? el.querySelector('#vh-vf-bug-area') : null;
      const sevEl = el.querySelector ? el.querySelector('#vh-vf-bug-severity') : null;
      return {
        ticketId: 'VH-MOCK-' + String(Math.floor(100 + Math.random() * 899)),
        summary: sumEl ? sumEl.value : 'Mock diagnostic problem',
        area: areaEl ? areaEl.value : 'General',
        severity: sevEl ? sevEl.value : 'Medium',
        provider: provider,
        destination: destination,
        timestamp: new Date().toISOString()
      };
    }

    let currentPayload = null;

    function setStage(nextStage, completedOverride) {
      stage = nextStage;
      if (typeof completedOverride === 'number') {
        passedCount = completedOverride;
      }
      stagePanels.forEach(function(p) {
        const idx = Number(p.getAttribute('data-vf-stage'));
        p.style.display = idx === stage ? 'block' : 'none';
      });
      segEls.forEach(function(seg) {
        const idx = Number(seg.getAttribute('data-vf-seg'));
        seg.classList.toggle('is-done', idx < stage || stage === 3);
        seg.classList.toggle('is-active', idx === stage);
      });
      if (captionEl) captionEl.textContent = 'Step ' + stage + ' of 3';
      updateStatusIcon(stage);

      if (stage === 1) {
        setSubtitle('Step 1: Prepare diagnostic snapshot for ' + destination);
        announce('Step 1 of 3. Ready to verify and submit.');
      } else if (stage === 2) {
        setSubtitle('Step 2: Running verification checks via ' + provider + '…');
        updateChecklist(passedCount);
        announce('Step 2 of 3. Running verification checks.');
      } else {
        setSubtitle('Step 3: Report verified and delivered to ' + destination);
        if (ticketIdEl && currentPayload && currentPayload.ticketId) {
          ticketIdEl.textContent = currentPayload.ticketId;
        }
        announce('Step 3 of 3. Mock issue report verified and sent.');
      }
    }

    function startCheckingSequence() {
      checkTimers.forEach(clearTimeout);
      checkTimers = [];
      if (autoContinueTimer) clearTimeout(autoContinueTimer);
      currentPayload = collectPayload();
      passedCount = 0;
      setStage(2, 0);

      if (reduced) {
        passedCount = checks.length;
        updateChecklist(passedCount);
        setStage(3, passedCount);
        return;
      }

      const stepDelay = 460;
      checks.forEach(function(label, idx) {
        const tid = setTimeout(function() {
          if (isDisposed) return;
          passedCount = idx + 1;
          updateChecklist(passedCount);
          announce(label + ' passed.');
          if (passedCount >= checks.length) {
            const doneTid = setTimeout(function() {
              if (isDisposed) return;
              setStage(3, checks.length);
              if (onContinue) {
                autoContinueTimer = setTimeout(function() {
                  if (!isDisposed) onContinue(currentPayload);
                }, 3600);
              }
            }, 340);
            checkTimers.push(doneTid);
          }
        }, (idx + 1) * stepDelay);
        checkTimers.push(tid);
      });
    }

    if (signInBtn) {
      signInBtn.addEventListener('click', function() {
        if (onSignIn) onSignIn(collectPayload());
        startCheckingSequence();
      });
    }

    if (continueBtn) {
      continueBtn.addEventListener('click', function() {
        if (autoContinueTimer) clearTimeout(autoContinueTimer);
        if (onContinue) onContinue(currentPayload || collectPayload());
      });
    }

    if (typeof setInterval === 'function' && !reduced) {
      timerInterval = setInterval(function() {
        if (isDisposed) return;
        elapsedSec += 1;
        if (timerEl) timerEl.textContent = fmtTimer(elapsedSec);
      }, 1000);
    }

    setStage(stage, passedCount);

    const cleanup = function() {
      isDisposed = true;
      if (timerInterval) clearInterval(timerInterval);
      if (autoContinueTimer) clearTimeout(autoContinueTimer);
      checkTimers.forEach(clearTimeout);
    };

    activeCleanups.push(cleanup);
    return {
      destroy: cleanup,
      setStage: setStage,
      startChecking: startCheckingSequence,
      getStage: function() { return stage; }
    };
  }

  /**
   * Mounts Motion Brew TeamMemberCard onto a container element.
   * White rounded card with square photo inset, white Bayer-dithered upward
   * pixel fire canvas (dims to 60% on hover), pointer 3D tilt & radial shine,
   * rest-state Name/Role/Connect pill, and spring-expanding drawer with animated
   * map pin, live rolling IANA clock, short bio, and round social icon buttons
   * with ink lift & tooltips.
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountTeamMemberCard(el, opts) {
    if (!el) return null;
    const config = opts || {};
    const name = config.name || 'Team Member';
    const role = config.role || 'Developer';
    const photo = config.photo || 'assets/hero-athletes.jpg';
    const city = config.city || 'Campus HQ';
    const timeZone = config.timeZone || 'UTC';
    const bio = config.bio || 'Building resilient collegiate sports software.';
    const socials = Array.isArray(config.socials) ? config.socials : [];
    const reduced = prefersReducedMotion();
    const raf = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : function(fn) { return setTimeout(fn, 16); };
    const caf = typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame.bind(window)
      : clearTimeout;

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function formatTzTime(tz) {
      try {
        return new Intl.DateTimeFormat('en-US', {
          timeZone: tz,
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        }).format(new Date());
      } catch (_) {
        const d = new Date();
        const hh = d.getHours() % 12 || 12;
        const mm = String(d.getMinutes()).padStart(2, '0');
        return hh + ':' + mm + (d.getHours() >= 12 ? ' PM' : ' AM');
      }
    }

    function getSocialSvg(kind) {
      const k = String(kind || '').toLowerCase();
      if (k === 'x' || k === 'twitter') {
        return '<svg class="vh-tmc-soc-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
      }
      if (k === 'linkedin') {
        return '<svg class="vh-tmc-soc-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>';
      }
      if (k === 'github') {
        return '<svg class="vh-tmc-soc-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>';
      }
      if (k === 'dribbble') {
        return '<svg class="vh-tmc-soc-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M19.13 5.09C15.22 9.14 10 10.44 2.25 10.94"/><path d="M21.75 12.84c-6.62-1.41-12.14 1-16.38 6.32"/><path d="M8.56 2.75c4.37 6 6 9.42 8 17.72"/></svg>';
      }
      return '<svg class="vh-tmc-soc-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>';
    }

    const initialTime = formatTzTime(timeZone);

    el.innerHTML =
      '<article class="vh-tmc-card" tabindex="0" aria-label="' + esc(name) + ', ' + esc(role) + '">' +
        '<div class="vh-tmc-photo-stage">' +
          '<div class="vh-tmc-photo-box">' +
            '<img src="' + esc(photo) + '" alt="' + esc(name) + '" class="vh-tmc-photo-img" onerror="this.onerror=null; this.src=\'assets/hero-athletes.jpg\'">' +
            '<canvas class="vh-tmc-fire-canvas" aria-hidden="true"></canvas>' +
            '<div class="vh-tmc-shine" aria-hidden="true"></div>' +
          '</div>' +
        '</div>' +
        '<div class="vh-tmc-head">' +
          '<div class="vh-tmc-meta">' +
            '<h3 class="vh-tmc-name">' + esc(name) + '</h3>' +
            '<p class="vh-tmc-role">' + esc(role) + '</p>' +
          '</div>' +
          '<button type="button" class="vh-tmc-connect-btn" data-tmc-connect aria-pressed="false">' +
            '<span class="vh-tmc-connect-icon" data-tmc-connect-icon>' +
              '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/></svg>' +
            '</span>' +
            '<span class="vh-tmc-connect-label" data-tmc-connect-label>Connect</span>' +
          '</button>' +
        '</div>' +
        '<div class="vh-tmc-drawer" data-tmc-drawer>' +
          '<div class="vh-tmc-drawer-inner">' +
            '<div class="vh-tmc-loc-row">' +
              '<span class="vh-tmc-pin" aria-hidden="true">' +
                '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>' +
              '</span>' +
              '<span>' + esc(city) + '</span>' +
              '<span aria-hidden="true">•</span>' +
              '<span class="vh-tmc-clock" data-tmc-clock>' + esc(initialTime) + '</span>' +
            '</div>' +
            '<p class="vh-tmc-bio">' + esc(bio) + '</p>' +
            '<div class="vh-tmc-socials">' +
              socials.map(function(soc) {
                const lbl = soc.label || soc.platform || 'Link';
                const href = soc.href || '#';
                return (
                  '<a href="' + esc(href) + '" ' + (href.indexOf('http') === 0 ? 'target="_blank" rel="noopener noreferrer"' : '') + ' class="vh-tmc-social-btn" aria-label="' + esc(lbl) + '">' +
                    '<span class="vh-tmc-social-tip">' + esc(lbl) + '</span>' +
                    getSocialSvg(soc.platform || lbl) +
                  '</a>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';

    const card = el.querySelector ? el.querySelector('.vh-tmc-card') : null;
    const photoBox = el.querySelector ? el.querySelector('.vh-tmc-photo-box') : null;
    const shineEl = el.querySelector ? el.querySelector('.vh-tmc-shine') : null;
    const fireCanvas = el.querySelector ? el.querySelector('.vh-tmc-fire-canvas') : null;
    const connectBtn = el.querySelector ? el.querySelector('[data-tmc-connect]') : null;
    const connectLabelEl = el.querySelector ? el.querySelector('[data-tmc-connect-label]') : null;
    const connectIconEl = el.querySelector ? el.querySelector('[data-tmc-connect-icon]') : null;
    const drawerEl = el.querySelector ? el.querySelector('[data-tmc-drawer]') : null;
    const drawerInnerEl = el.querySelector ? el.querySelector('.vh-tmc-drawer-inner') : null;
    const clockEl = el.querySelector ? el.querySelector('[data-tmc-clock]') : null;

    let isConnected = false;
    let isExpanded = false;
    let isDisposed = false;
    let heatFactor = 1.0;
    let targetHeat = 1.0;
    let fireRaf = null;
    let clockInterval = null;
    let ioObs = null;

    // White Bayer-dithered upward pixel fire canvas
    let fireCtx = null;
    try {
      fireCtx = fireCanvas && typeof fireCanvas.getContext === 'function' ? fireCanvas.getContext('2d') : null;
    } catch (_) {
      fireCtx = null;
    }

    const BAYER_4X4 = [
      0 / 16,  8 / 16,  2 / 16, 10 / 16,
     12 / 16,  4 / 16, 14 / 16,  6 / 16,
      3 / 16, 11 / 16,  1 / 16,  9 / 16,
     15 / 16,  7 / 16, 13 / 16,  5 / 16
    ];

    function hash2(ix, iy) {
      const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    }

    function valueNoise(x, y) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = x - ix;
      const fy = y - iy;
      const ux = fx * fx * (3 - 2 * fx);
      const uy = fy * fy * (3 - 2 * fy);
      const a = hash2(ix, iy);
      const b = hash2(ix + 1, iy);
      const c = hash2(ix, iy + 1);
      const d = hash2(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }

    const fireStart = Date.now();
    function renderFire() {
      if (!fireCtx || !fireCanvas || isDisposed) return;
      const w = Math.max(120, photoBox && photoBox.clientWidth ? photoBox.clientWidth : 240);
      const h = Math.max(120, photoBox && photoBox.clientHeight ? photoBox.clientHeight : 240);
      if (fireCanvas.width !== w || fireCanvas.height !== h) {
        fireCanvas.width = w;
        fireCanvas.height = h;
      }

      heatFactor += (targetHeat - heatFactor) * 0.1;
      const t = (Date.now() - fireStart) * 0.001;
      const cell = 6;
      const cols = Math.ceil(w / cell);
      const rows = Math.ceil(h / cell);

      fireCtx.clearRect(0, 0, w, h);

      for (let gx = 0; gx < cols; gx++) {
        // Wavering flame column height + upward turbulence
        const colWave = 0.24 + 0.18 * valueNoise(gx * 0.22 + t * 0.85, t * 0.55);
        const maxFlameH = colWave * heatFactor;

        for (let gy = 0; gy < rows; gy++) {
          const nyFromBottom = (rows - 1 - gy) / Math.max(1, rows);
          if (nyFromBottom > maxFlameH + 0.08) continue;

          const turb = valueNoise(gx * 0.34, gy * 0.34 + t * 3.1);
          const heightFade = Math.max(0, 1 - nyFromBottom / Math.max(0.05, maxFlameH));
          const intensity = Math.max(0, (heightFade * 1.15 + (turb - 0.5) * 0.55));
          const bayer = BAYER_4X4[(gy & 3) * 4 + (gx & 3)];
          const shimmer = 0.78 + 0.22 * Math.sin(t * 5.2 + hash2(gx, gy) * 6.283);

          if (intensity * shimmer > bayer) {
            const step = intensity > 0.78 ? 1 : (intensity > 0.48 ? 0.72 : 0.48);
            const dotSize = cell * 0.76 * step;
            const alpha = Math.min(0.92, heightFade * 0.88 * heatFactor);
            fireCtx.fillStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
            const cx = gx * cell + (cell - dotSize) * 0.5;
            const cy = gy * cell + (cell - dotSize) * 0.5;
            fireCtx.fillRect(cx, cy, dotSize, dotSize);
          }
        }
      }
    }

    function fireLoop() {
      if (isDisposed || reduced) {
        fireRaf = null;
        return;
      }
      renderFire();
      fireRaf = raf(fireLoop);
    }

    function setExpanded(next) {
      isExpanded = Boolean(next);
      targetHeat = isExpanded ? 0.6 : 1.0;
      if (card) card.classList.toggle('is-expanded', isExpanded);
      if (drawerEl && drawerInnerEl) {
        if (isExpanded) {
          const h = typeof drawerInnerEl.scrollHeight === 'number' && drawerInnerEl.scrollHeight > 0
            ? drawerInnerEl.scrollHeight
            : 180;
          drawerEl.style.maxHeight = h + 'px';
        } else {
          drawerEl.style.maxHeight = '0px';
        }
      }
    }

    function toggleConnect() {
      isConnected = !isConnected;
      if (connectBtn) {
        connectBtn.classList.toggle('is-connected', isConnected);
        connectBtn.setAttribute('aria-pressed', isConnected ? 'true' : 'false');
      }
      if (connectLabelEl) {
        connectLabelEl.textContent = isConnected ? 'Connected' : 'Connect';
        if (!reduced) {
          connectLabelEl.classList.remove('is-roll');
          void connectLabelEl.offsetWidth;
          connectLabelEl.classList.add('is-roll');
        }
      }
      if (connectIconEl) {
        connectIconEl.innerHTML = isConnected
          ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
          : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/></svg>';
      }
    }

    if (connectBtn) {
      connectBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleConnect();
      });
    }

    if (card) {
      card.addEventListener('mouseenter', function() { setExpanded(true); });
      card.addEventListener('mouseleave', function() { setExpanded(false); });
      card.addEventListener('focusin', function() { setExpanded(true); });
      card.addEventListener('focusout', function(e) {
        if (!e.relatedTarget || (typeof card.contains === 'function' && !card.contains(e.relatedTarget))) {
          setExpanded(false);
        }
      });
      card.addEventListener('click', function(e) {
        if (e.target && e.target.closest && e.target.closest('a, button')) return;
        setExpanded(!isExpanded);
      });
    }

    // Photo 3D pointer tilt & radial shine
    function onPhotoMove(e) {
      if (reduced || !photoBox || typeof photoBox.getBoundingClientRect !== 'function') return;
      const rect = photoBox.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      const rx = (0.5 - ny) * 10;
      const ry = (nx - 0.5) * 10;
      photoBox.style.transform = 'perspective(700px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) scale(1.028)';
      if (shineEl) {
        shineEl.style.opacity = '1';
        shineEl.style.background = 'radial-gradient(circle at ' + (nx * 100).toFixed(1) + '% ' + (ny * 100).toFixed(1) + '%, rgba(255,255,255,0.28) 0%, transparent 62%)';
      }
    }

    function onPhotoLeave() {
      if (photoBox) photoBox.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg) scale(1)';
      if (shineEl) shineEl.style.opacity = '0';
    }

    if (photoBox) {
      photoBox.addEventListener('mousemove', onPhotoMove);
      photoBox.addEventListener('mouseleave', onPhotoLeave);
    }

    // Live IANA clock tick (rolls when minute changes)
    let lastTimeStr = initialTime;
    if (typeof setInterval === 'function') {
      clockInterval = setInterval(function() {
        if (isDisposed || !clockEl) return;
        const nextStr = formatTzTime(timeZone);
        if (nextStr !== lastTimeStr) {
          lastTimeStr = nextStr;
          clockEl.textContent = nextStr;
          if (!reduced) {
            clockEl.classList.remove('is-roll');
            void clockEl.offsetWidth;
            clockEl.classList.add('is-roll');
          }
        }
      }, 10000);
    }

    // In-view reveal & fire activation
    if (card && typeof window.IntersectionObserver === 'function') {
      ioObs = new window.IntersectionObserver(function(entries) {
        if (entries[0] && entries[0].isIntersecting) {
          card.classList.add('is-inview');
          if (!reduced && !fireRaf) fireRaf = raf(fireLoop);
          ioObs.disconnect();
        }
      }, { threshold: 0.08 });
      ioObs.observe(card);
    } else {
      if (card) card.classList.add('is-inview');
    }

    if (reduced) {
      renderFire();
    } else if (!fireRaf && typeof window.IntersectionObserver !== 'function') {
      fireRaf = raf(fireLoop);
    }

    const cleanup = function() {
      isDisposed = true;
      if (fireRaf) caf(fireRaf);
      if (clockInterval) clearInterval(clockInterval);
      if (ioObs && typeof ioObs.disconnect === 'function') ioObs.disconnect();
      if (photoBox) {
        photoBox.removeEventListener('mousemove', onPhotoMove);
        photoBox.removeEventListener('mouseleave', onPhotoLeave);
      }
    };

    activeCleanups.push(cleanup);
    return {
      destroy: cleanup,
      setExpanded: setExpanded,
      toggleConnect: toggleConnect,
      isConnected: function() { return isConnected; },
      isExpanded: function() { return isExpanded; }
    };
  }

  /**
   * Mounts Motion Brew OrbitCard onto a container element.
   * White rounded feature card with grouped rolling-digit odometer count +
   * label, body line, gray ghost CTA whose arrow slides through on hover,
   * rising blur reveal in view, three faint concentric rings near the bottom
   * edge carrying photo avatars, colored icon chips, and dots driven by a single
   * requestAnimationFrame loop (each ring turning at its own speed/direction),
   * periodic sparks from center mark -> pop -> ripple -> count +1, pointer
   * proximity calm + pull, member hover pause + name pill, drag momentum,
   * off-screen pause, and reduced-motion static layout.
   *
   * @param {HTMLElement|null} el
   * @param {Object} opts
   */
  function mountOrbitCard(el, opts) {
    if (!el) return null;
    const config = opts || {};
    let countVal = typeof config.count === 'number' ? config.count : 8;
    const autoIncrement = Boolean(config.autoIncrement);
    const label = config.label || 'student developers';
    const body = config.body || 'Meet the student analysts, designers, engineers, QA testers, and technical writers behind VarsityHub.';
    const cta = config.cta || 'Explore Dev Team';
    const href = config.href || '#developers';
    const onAction = typeof config.onAction === 'function' ? config.onAction : null;
    const members = Array.isArray(config.members) && config.members.length > 0 ? config.members : [];
    const reduced = prefersReducedMotion();
    const raf = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : function(fn) { return setTimeout(fn, 16); };
    const caf = typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame.bind(window)
      : clearTimeout;

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function formatDigitsHtml(num) {
      const formatted = Number(num).toLocaleString('en-US');
      return formatted.split('').map(function(ch) {
        if (ch >= '0' && ch <= '9') {
          return '<span class="vh-oc-digit"><span class="vh-oc-digit-val">' + ch + '</span></span>';
        }
        return '<span class="vh-oc-comma">' + esc(ch) + '</span>';
      }).join('');
    }

    // Build orbital items distributed across 3 rings (avatars + colored chips + dots)
    const nodes = [];
    const chipPalette = [
      { bg: '#D4F9E0', fg: '#14532D', sym: 'UI' },
      { bg: '#E0F2FE', fg: '#0369A1', sym: 'JS' },
      { bg: '#FEF3C7', fg: '#92400E', sym: 'QA' },
      { bg: '#F3E8FF', fg: '#6B21A8', sym: 'DOC' }
    ];

    members.forEach(function(m, idx) {
      const ring = idx % 3; // spread 8 devs across rings 0, 1, 2
      nodes.push({
        type: 'member',
        ring: ring,
        baseAngle: (idx / Math.max(1, members.length)) * Math.PI * 2 + ring * 0.65,
        member: m
      });
    });

    chipPalette.forEach(function(ch, idx) {
      nodes.push({
        type: 'chip',
        ring: (idx + 1) % 3,
        baseAngle: 0.4 + idx * 1.55,
        chip: ch
      });
    });

    for (let d = 0; d < 6; d++) {
      nodes.push({
        type: 'dot',
        ring: d % 3,
        baseAngle: 0.9 + d * 1.05
      });
    }

    el.innerHTML =
      '<div class="vh-oc-card" data-vh-oc-card>' +
        '<div class="vh-oc-header">' +
          '<div class="vh-oc-title-row">' +
            '<span class="vh-oc-odometer" data-oc-odometer>' + formatDigitsHtml(countVal) + '</span>' +
            '<span class="vh-oc-label">' + esc(label) + '</span>' +
          '</div>' +
          '<p class="vh-oc-body">' + esc(body) + '</p>' +
          '<a href="' + esc(href) + '" class="vh-oc-cta-btn" data-oc-cta>' +
            '<span>' + esc(cta) + '</span>' +
            '<span class="vh-oc-cta-arrows" aria-hidden="true">' +
              '<svg class="vh-oc-arr vh-oc-arr--1" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
              '<svg class="vh-oc-arr vh-oc-arr--2" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>' +
            '</span>' +
          '</a>' +
        '</div>' +
        '<div class="vh-oc-orbit-stage" data-oc-stage>' +
          '<div class="vh-oc-ring vh-oc-ring--0" aria-hidden="true"></div>' +
          '<div class="vh-oc-ring vh-oc-ring--1" aria-hidden="true"></div>' +
          '<div class="vh-oc-ring vh-oc-ring--2" aria-hidden="true"></div>' +
          '<div class="vh-oc-ripple" data-oc-ripple aria-hidden="true"></div>' +
          '<div class="vh-oc-center-mark" aria-hidden="true"><img src="assets/apex-official-logo.jpg" alt="" class="vh-official-logo-img"></div>' +
          '<div class="vh-oc-spark" data-oc-spark aria-hidden="true"></div>' +
          nodes.map(function(n, idx) {
            if (n.type === 'member') {
              return (
                '<div class="vh-oc-node vh-oc-avatar" data-oc-node="' + idx + '" data-oc-member="' + esc(n.member.name) + '">' +
                  '<img src="' + esc(n.member.photo) + '" alt="' + esc(n.member.name) + '" class="vh-oc-avatar-img" draggable="false">' +
                  '<div class="vh-oc-name-pill">' +
                    '<strong>' + esc(n.member.name) + '</strong>' +
                    (n.member.role ? '<span>' + esc(n.member.role) + '</span>' : '') +
                  '</div>' +
                '</div>'
              );
            }
            if (n.type === 'chip') {
              return (
                '<div class="vh-oc-node vh-oc-chip" data-oc-node="' + idx + '" style="background:' + n.chip.bg + '; color:' + n.chip.fg + ';" aria-hidden="true">' +
                  esc(n.chip.sym) +
                '</div>'
              );
            }
            return '<div class="vh-oc-node vh-oc-dot" data-oc-node="' + idx + '" aria-hidden="true"></div>';
          }).join('') +
        '</div>' +
      '</div>';

    const card = el.querySelector ? el.querySelector('[data-vh-oc-card]') : null;
    const odometerEl = el.querySelector ? el.querySelector('[data-oc-odometer]') : null;
    const ctaEl = el.querySelector ? el.querySelector('[data-oc-cta]') : null;
    const stageEl = el.querySelector ? el.querySelector('[data-oc-stage]') : null;
    const rippleEl = el.querySelector ? el.querySelector('[data-oc-ripple]') : null;
    const sparkEl = el.querySelector ? el.querySelector('[data-oc-spark]') : null;
    const nodeEls = el.querySelectorAll ? Array.from(el.querySelectorAll('[data-oc-node]')) : [];

    let isVisible = true;
    let isDisposed = false;
    let pointerInStage = false;
    let isPersonHovered = false;
    let isDragging = false;
    let pointerX = 0;
    let pointerY = 0;
    let dragStartX = 0;
    let dragVel = 0;
    let lastDragX = 0;
    let lastDragT = 0;

    // 3 rings turning at independent speeds and directions (radians)
    const ringAngles = [0, 0.8, 1.9];
    const ringSpeeds = [0.24, -0.17, 0.12];
    let lastFrameTime = Date.now();
    let sparkTimer = null;
    let rafId = null;
    let ioObs = null;

    function getStageGeometry() {
      const w = stageEl && stageEl.clientWidth ? stageEl.clientWidth : 640;
      const h = stageEl && stageEl.clientHeight ? stageEl.clientHeight : 250;
      const cx = w * 0.5;
      const cy = h * 0.94;
      const minSide = Math.min(w * 0.44, h * 0.86);
      const radii = [minSide * 0.48, minSide * 0.78, minSide * 1.08];
      return { w: w, h: h, cx: cx, cy: cy, radii: radii };
    }

    function updatePositions(dtSec) {
      const geom = getStageGeometry();
      const speedMult = isPersonHovered ? 0 : (isDragging ? 0 : (pointerInStage ? 0.28 : 1));

      for (let r = 0; r < 3; r++) {
        ringAngles[r] += (ringSpeeds[r] * speedMult + dragVel * (r % 2 === 0 ? 1 : -0.7)) * dtSec;
      }
      if (!isDragging) {
        dragVel *= 0.92;
        if (Math.abs(dragVel) < 0.002) dragVel = 0;
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dom = nodeEls[i];
        if (!dom) continue;
        const radius = geom.radii[n.ring];
        const ang = n.baseAngle + ringAngles[n.ring];
        let nx = geom.cx + Math.cos(ang) * radius;
        let ny = geom.cy + Math.sin(ang) * radius;

        // Pull nearby items softly toward cursor while hovered
        if (pointerInStage && !reduced) {
          const dx = pointerX - nx;
          const dy = pointerY - ny;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 1) {
            const pull = (1 - dist / 130) * 14;
            nx += (dx / dist) * pull;
            ny += (dy / dist) * pull;
          }
        }

        n._x = nx;
        n._y = ny;
        dom.style.transform = 'translate3d(' + nx.toFixed(1) + 'px, ' + ny.toFixed(1) + 'px, 0px) translate(-50%, -50%)';
      }
    }

    function tick() {
      if (isDisposed || !isVisible || reduced) {
        rafId = null;
        return;
      }
      const now = Date.now();
      const dt = Math.min(0.05, (now - lastFrameTime) * 0.001);
      lastFrameTime = now;
      updatePositions(dt);
      rafId = raf(tick);
    }

    function bumpCount() {
      if (!autoIncrement) return;
      countVal += 1;
      if (odometerEl) {
        odometerEl.innerHTML = formatDigitsHtml(countVal);
        if (!reduced) {
          odometerEl.classList.remove('is-tick');
          void odometerEl.offsetWidth;
          odometerEl.classList.add('is-tick');
        }
      }
    }

    function fireSpark() {
      if (isDisposed || reduced || !isVisible || isPersonHovered || isDragging) return;
      const memberNodes = [];
      nodes.forEach(function(n, idx) {
        if (n.type === 'member' && n._y !== undefined && n._y > 10 && n._y < 245) {
          memberNodes.push({ n: n, idx: idx });
        }
      });
      const pool = memberNodes.length > 0 ? memberNodes : nodes.map(function(n, idx) { return { n: n, idx: idx }; }).filter(function(p) { return p.n.type === 'member'; });
      if (pool.length === 0) return;

      const pick = pool[Math.floor(Math.random() * pool.length)];
      const geom = getStageGeometry();
      const tx = pick.n._x !== undefined ? pick.n._x : geom.cx;
      const ty = pick.n._y !== undefined ? pick.n._y : geom.cy - 80;

      if (sparkEl) {
        sparkEl.style.left = geom.cx + 'px';
        sparkEl.style.top = geom.cy + 'px';
        sparkEl.style.setProperty('--tx', (tx - geom.cx).toFixed(1) + 'px');
        sparkEl.style.setProperty('--ty', (ty - geom.cy).toFixed(1) + 'px');
        sparkEl.classList.remove('is-flying');
        void sparkEl.offsetWidth;
        sparkEl.classList.add('is-flying');
      }

      setTimeout(function() {
        if (isDisposed) return;
        const targetEl = nodeEls[pick.idx];
        if (targetEl) {
          targetEl.classList.add('is-pop');
          setTimeout(function() {
            if (targetEl) targetEl.classList.remove('is-pop');
          }, 420);
        }
        if (rippleEl) {
          rippleEl.classList.remove('is-pulsing');
          void rippleEl.offsetWidth;
          rippleEl.classList.add('is-pulsing');
        }
        bumpCount();
      }, 360);
    }

    nodeEls.forEach(function(dom, i) {
      if (nodes[i] && nodes[i].type === 'member') {
        dom.addEventListener('mouseenter', function() { isPersonHovered = true; dom.classList.add('is-hovered'); });
        dom.addEventListener('mouseleave', function() { isPersonHovered = false; dom.classList.remove('is-hovered'); });
      }
    });

    function onStageMove(e) {
      if (!stageEl || typeof stageEl.getBoundingClientRect !== 'function') return;
      const rect = stageEl.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      pointerInStage = true;

      if (isDragging) {
        const dx = pointerX - lastDragX;
        const dt = Math.max(8, Date.now() - lastDragT);
        dragVel = (dx / 120) / (dt * 0.001);
        for (let r = 0; r < 3; r++) {
          ringAngles[r] += (dx / 150) * (r % 2 === 0 ? 1 : -0.7);
        }
        lastDragX = pointerX;
        lastDragT = Date.now();
        updatePositions(0);
      }
    }

    function onStageDown(e) {
      if (!stageEl || typeof stageEl.getBoundingClientRect !== 'function') return;
      const rect = stageEl.getBoundingClientRect();
      isDragging = true;
      dragStartX = e.clientX - rect.left;
      lastDragX = dragStartX;
      lastDragT = Date.now();
      dragVel = 0;
    }

    function onStageUp() {
      isDragging = false;
    }

    function onStageLeave() {
      pointerInStage = false;
      isDragging = false;
    }

    if (stageEl) {
      stageEl.addEventListener('pointermove', onStageMove);
      stageEl.addEventListener('pointerdown', onStageDown);
      stageEl.addEventListener('pointerup', onStageUp);
      stageEl.addEventListener('pointerleave', onStageLeave);
    }

    if (ctaEl && onAction) {
      ctaEl.addEventListener('click', function(e) {
        e.preventDefault();
        onAction();
      });
    }

    if (card && typeof window.IntersectionObserver === 'function') {
      ioObs = new window.IntersectionObserver(function(entries) {
        const entry = entries[0];
        if (!entry) return;
        isVisible = Boolean(entry.isIntersecting);
        if (isVisible) {
          card.classList.add('is-inview');
          lastFrameTime = Date.now();
          if (!reduced && !rafId) rafId = raf(tick);
        } else if (rafId) {
          caf(rafId);
          rafId = null;
        }
      }, { threshold: 0.05 });
      ioObs.observe(card);
    } else {
      if (card) card.classList.add('is-inview');
    }

    updatePositions(0);
    if (!reduced) {
      if (!rafId && typeof window.IntersectionObserver !== 'function') rafId = raf(tick);
      if (typeof setInterval === 'function') {
        sparkTimer = setInterval(fireSpark, 2800);
      }
    }

    const cleanup = function() {
      isDisposed = true;
      if (rafId) caf(rafId);
      if (sparkTimer) clearInterval(sparkTimer);
      if (ioObs && typeof ioObs.disconnect === 'function') ioObs.disconnect();
      if (stageEl) {
        stageEl.removeEventListener('pointermove', onStageMove);
        stageEl.removeEventListener('pointerdown', onStageDown);
        stageEl.removeEventListener('pointerup', onStageUp);
        stageEl.removeEventListener('pointerleave', onStageLeave);
      }
    };

    activeCleanups.push(cleanup);
    return {
      destroy: cleanup,
      bumpCount: bumpCount,
      fireSpark: fireSpark,
      getCount: function() { return countVal; }
    };
  }

  /**
   * Motion Brew DownloadButton (Vanilla JS + CSS + rAF timeline)
   * Ink pill with folded-corner page icon, liquid bottom-to-top clipped fill with rolling wave,
   * arrow sine bob on press, sweeping wavy pill background fill, rolling label with uneven percentage bursts,
   * corner flip + check draw + green completion state, promise holding near end, and reset on re-press.
   */
  function mountDownloadButton(containerEl, opts) {
    if (!containerEl) return null;
    const cfg = opts || {};
    const labelText = String(cfg.label || 'Download PDF');
    const downloadingText = String(cfg.downloadingLabel || 'Downloading');
    const downloadedText = String(cfg.downloadedLabel || 'Downloaded');
    const sizeText = String(cfg.size || '2.4 KB');
    const variantClass = cfg.variant === 'crimson' ? 'vh-dl-btn--crimson' : '';
    const onDownload = typeof cfg.onDownload === 'function' ? cfg.onDownload : function() {};
    const btnId = cfg.id || ('vh-dl-' + Math.random().toString(36).slice(2, 8));
    const clipId = btnId + '-page-clip';
    const reduced = prefersReducedMotion();

    const esc = function(s) {
      return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    };

    containerEl.innerHTML = `
      <span class="vh-dl-wrap">
        <button type="button" id="${esc(btnId)}" class="vh-dl-btn ${variantClass}" data-dl-state="idle">
          <span class="vh-dl-sweep" aria-hidden="true">
            <svg class="vh-dl-sweep-wave" viewBox="0 0 12 40" preserveAspectRatio="none">
              <path d="M0,0 Q9,10 2,20 T4,40 L0,40 Z"/>
            </svg>
          </span>
          <span class="vh-dl-inner">
            <svg class="vh-dl-icon" viewBox="0 0 24 24" aria-hidden="true">
              <defs>
                <clipPath id="${esc(clipId)}">
                  <path d="M5 3h9l5 5v13H5z"/>
                </clipPath>
              </defs>
              <g clip-path="url(#${esc(clipId)})">
                <g class="vh-dl-liquid-group" transform="translate(0, 22)">
                  <path class="vh-dl-liquid-wave" d="M-24,2 Q-18,-1 -12,2 T0,2 T12,2 T24,2 T36,2 T48,2 L48,26 L-24,26 Z"/>
                </g>
              </g>
              <path class="vh-dl-page-stroke" d="M5 3h9l5 5v13H5z"/>
              <path class="vh-dl-corner" d="M14 3v5h5"/>
              <g class="vh-dl-arrow">
                <path class="vh-dl-arrow-line" d="M12 8v8"/>
                <path class="vh-dl-arrow-head" d="M8.5 12.5L12 16l3.5-3.5"/>
              </g>
              <path class="vh-dl-check" d="M8.5 14l2.5 2.5 5-5.5"/>
            </svg>
            <span class="vh-dl-label-slot">
              <span class="vh-dl-label-track">
                <span class="vh-dl-label-row">
                  <span>${esc(labelText)}</span>
                  ${sizeText ? `<span class="vh-dl-size">${esc(sizeText)}</span>` : ''}
                </span>
                <span class="vh-dl-label-row">
                  <span>${esc(downloadingText)}</span>
                  <span class="vh-dl-pct">0%</span>
                </span>
                <span class="vh-dl-label-row">
                  <span>${esc(downloadedText)}</span>
                  ${sizeText ? `<span class="vh-dl-size">${esc(sizeText)}</span>` : ''}
                </span>
              </span>
            </span>
          </span>
        </button>
        <span class="vh-dl-live sr-only" aria-live="polite"></span>
      </span>
    `;

    const btn = containerEl.querySelector('.vh-dl-btn');
    const sweepEl = containerEl.querySelector('.vh-dl-sweep');
    const liquidGroup = containerEl.querySelector('.vh-dl-liquid-group');
    const liquidWave = containerEl.querySelector('.vh-dl-liquid-wave');
    const arrowGroup = containerEl.querySelector('.vh-dl-arrow');
    const trackEl = containerEl.querySelector('.vh-dl-label-track');
    const pctEl = containerEl.querySelector('.vh-dl-pct');
    const liveEl = containerEl.querySelector('.vh-dl-live');

    let state = 'idle'; // 'idle' | 'downloading' | 'done'
    let progress = 0;
    let rafId = null;
    let isDisposed = false;
    let wavePhase = 0;
    let promiseSettled = false;
    let startTime = 0;
    let lastTick = 0;

    const raf = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : function(fn) { return setTimeout(fn, 16); };
    const caf = typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame.bind(window)
      : function(id) { clearTimeout(id); };

    function setVisualProgress(pct, elapsed) {
      const clamped = Math.max(0, Math.min(100, pct));
      if (sweepEl) sweepEl.style.width = clamped.toFixed(1) + '%';
      if (pctEl) pctEl.textContent = Math.round(clamped) + '%';
      if (liquidGroup) {
        const y = 21 - (clamped / 100) * 20;
        liquidGroup.setAttribute('transform', 'translate(0,' + y.toFixed(2) + ')');
      }
      if (liquidWave && !reduced) {
        wavePhase = (elapsed * 0.025) % 24;
        liquidWave.setAttribute('transform', 'translate(' + (-wavePhase).toFixed(2) + ',0)');
      } else if (liquidWave) {
        liquidWave.setAttribute('transform', 'translate(0,0)');
      }
      if (arrowGroup && state === 'downloading' && !reduced) {
        const bob = Math.sin(elapsed * 0.0065) * 2.2;
        arrowGroup.setAttribute('transform', 'translate(0,' + bob.toFixed(2) + ')');
      } else if (arrowGroup) {
        arrowGroup.removeAttribute('transform');
      }
    }

    function applyStateClasses() {
      if (!btn) return;
      btn.setAttribute('data-dl-state', state);
      btn.classList.toggle('is-downloading', state === 'downloading');
      btn.classList.toggle('is-done', state === 'done');
      if (trackEl) {
        const idx = state === 'idle' ? 0 : (state === 'downloading' ? 1 : 2);
        trackEl.style.transform = 'translateY(' + (-idx * 22) + 'px)';
      }
    }

    function finishDownload() {
      if (isDisposed) return;
      if (rafId) { caf(rafId); rafId = null; }
      progress = 100;
      setVisualProgress(100, 0);
      state = 'done';
      applyStateClasses();
      if (liveEl) liveEl.textContent = downloadedText + ' ' + labelText + (sizeText ? ' (' + sizeText + ')' : '');
    }

    function reset() {
      if (rafId) { caf(rafId); rafId = null; }
      state = 'idle';
      progress = 0;
      promiseSettled = false;
      applyStateClasses();
      setVisualProgress(0, 0);
      if (liveEl) liveEl.textContent = '';
    }

    function trigger() {
      if (isDisposed) return;
      if (state === 'downloading') return;
      if (state === 'done') {
        reset();
        return;
      }

      state = 'downloading';
      progress = 0;
      promiseSettled = false;
      applyStateClasses();
      setVisualProgress(0, 0);
      if (liveEl) liveEl.textContent = downloadingText + ' ' + labelText;

      let result;
      try {
        result = onDownload();
      } catch (e) {
        promiseSettled = true;
      }

      const isPromise = result && typeof result.then === 'function';
      if (isPromise) {
        result.then(function() { promiseSettled = true; }, function() { promiseSettled = true; });
      } else {
        promiseSettled = true;
      }

      if (reduced) {
        progress = 92;
        setVisualProgress(92, 0);
        if (!isPromise) {
          finishDownload();
        } else {
          result.then(finishDownload, finishDownload);
        }
        return;
      }

      startTime = Date.now();
      lastTick = startTime;
      const bursts = [14, 9, 18, 7, 15, 11, 8];
      let burstIdx = 0;

      function step() {
        if (isDisposed || state !== 'downloading') return;
        const now = Date.now();
        const dt = Math.max(16, now - lastTick);
        const elapsed = now - startTime;
        lastTick = now;

        if (!promiseSettled) {
          const cap = 92;
          if (progress < cap) {
            const burst = bursts[burstIdx % bursts.length] * (dt / 180);
            if (Math.random() > 0.35 || dt > 45) burstIdx++;
            progress = Math.min(cap, progress + Math.max(0.4, burst));
          }
        } else {
          const remaining = 100 - progress;
          progress = Math.min(100, progress + Math.max(3.5, remaining * 0.24));
        }

        setVisualProgress(progress, elapsed);

        if (promiseSettled && progress >= 99.6 && elapsed >= 520) {
          finishDownload();
          return;
        }
        rafId = raf(step);
      }
      rafId = raf(step);
    }

    if (btn) {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        trigger();
      });
    }

    const cleanup = function() {
      isDisposed = true;
      if (rafId) caf(rafId);
    };
    activeCleanups.push(cleanup);

    return {
      element: btn,
      trigger: trigger,
      reset: reset,
      finish: finishDownload,
      getState: function() { return state; },
      destroy: cleanup
    };
  }

  window.VH.motion = {
    BlurText: mountBlurText,
    FlipWords: mountFlipWords,
    BackspaceText: mountBackspaceText,
    TiltCarousel: mountTiltCarousel,
    ProjectIndex: mountProjectIndex,
    PixelBlast: mountPixelBlast,
    mountPixelBlasts: mountPixelBlasts,
    VerifyFlow: mountVerifyFlow,
    TeamMemberCard: mountTeamMemberCard,
    OrbitCard: mountOrbitCard,
    DownloadButton: mountDownloadButton,
    HeroSceneReel: mountHeroSceneReel,
    HeroVideoPlaylist: mountHeroVideoPlaylist,
    mountScrollReveals: mountScrollReveals,
    destroyAll: clearAll
  };
})(window);
