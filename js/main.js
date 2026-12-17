/* ==========================================================================
   Lumen Theme — main.js
   No dependencies. Everything is progressive enhancement.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  if (!body) return;

  var STORAGE_KEY = 'lumen-theme';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var rootUrl = body.getAttribute('data-root') || '/';
  if (rootUrl.slice(-1) !== '/') rootUrl += '/';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escReg(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function debounce(fn, wait) {
    var timer;
    return function () {
      var args = arguments;
      var ctx = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  function rafThrottle(fn) {
    var ticking = false;
    return function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        fn();
      });
    };
  }

  /* ------------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------------ */
  var toastEl = $('#toast');
  var toastTimer = null;
  function showToast(message, duration) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, duration || 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* ------------------------------------------------------------------------
     Theme (dark / light)
     ------------------------------------------------------------------------ */
  var themeToggle = $('[data-theme-toggle]');

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function updateToggleLabel(theme) {
    if (!themeToggle) return;
    var label = theme === 'dark' ? '切换到浅色模式' : '切换到深色模式';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }

  function applyTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    updateToggleLabel(theme);
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
    }
  }

  updateToggleLabel(root.getAttribute('data-theme') || 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next, true);
    });
  }

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (e) {
      var saved = null;
      try { saved = localStorage.getItem(STORAGE_KEY); } catch (err) {}
      if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
    };
    if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }

  /* ------------------------------------------------------------------------
     Header scrolled state + reading progress + back to top
     ------------------------------------------------------------------------ */
  var header = $('#site-header');
  var progressBar = $('#reading-progress-bar');
  var backTop = $('#back-to-top');
  var backTopBar = $('#back-to-top-bar');
  var RING = 2 * Math.PI * 21;

  function getScrollY() {
    return window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  function onScrollFrame() {
    var y = getScrollY();
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    var pct = Math.min(1, Math.max(0, y / max));

    if (header) header.classList.toggle('is-scrolled', y > 8);

    if (progressBar) progressBar.style.width = (pct * 100).toFixed(2) + '%';

    if (backTop) {
      backTop.classList.toggle('is-visible', y > 480);
      if (backTopBar) backTopBar.style.strokeDashoffset = String(RING * (1 - pct));
    }

    updateTocActive();
  }
  var onScroll = rafThrottle(onScrollFrame);

  if (backTop) {
    backTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  $$('[data-to-top]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ------------------------------------------------------------------------
     Mobile navigation
     ------------------------------------------------------------------------ */
  var menuToggle = $('[data-menu-toggle]');
  var mobileNav = $('#mobile-nav');

  function openMenu() {
    if (!mobileNav) return;
    body.classList.add('menu-open');
    mobileNav.setAttribute('aria-hidden', 'false');
    if (menuToggle) {
      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', '关闭菜单');
    }
  }

  function closeMenu() {
    if (!mobileNav) return;
    body.classList.remove('menu-open');
    mobileNav.setAttribute('aria-hidden', 'true');
    if (menuToggle) {
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', '打开菜单');
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      if (body.classList.contains('menu-open')) closeMenu();
      else openMenu();
    });
  }

  $$('[data-menu-close]').forEach(function (el) { el.addEventListener('click', closeMenu); });
  if (mobileNav) {
    $$('a', mobileNav).forEach(function (a) { a.addEventListener('click', closeMenu); });
  }
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1024 && body.classList.contains('menu-open')) closeMenu();
  });

  /* ------------------------------------------------------------------------
     Local search
     ------------------------------------------------------------------------ */
  var searchModal = $('#search-modal');
  var searchInput = $('#search-input');
  var searchResults = $('#search-results');
  var searchStatus = $('#search-status');
  var searchData = null;
  var searchLoading = null;
  var searchError = false;
  var results = [];
  var activeIndex = -1;
  var lastFocused = null;
  var composing = false;
  var topTagsCache = null;

  var ICON_SEARCH = '<svg class="icon" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.6-3.6"></path></svg>';
  var ICON_ARROW = '<svg class="icon" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"></path></svg>';

  function postUrl(path) {
    return rootUrl + String(path || '').replace(/^\/+/, '');
  }

  function loadSearchData() {
    if (searchData) return Promise.resolve(searchData);
    if (searchLoading) return searchLoading;
    searchError = false;
    searchLoading = fetch(rootUrl + 'search.json')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        searchData = Array.isArray(data) ? data : [];
        searchLoading = null;
        return searchData;
      })
      .catch(function (err) {
        searchLoading = null;
        searchError = true;
        throw err;
      });
    return searchLoading;
  }

  function topTags() {
    if (topTagsCache) return topTagsCache;
    var counts = {};
    (searchData || []).forEach(function (post) {
      (post.tags || []).forEach(function (tag) { counts[tag] = (counts[tag] || 0) + 1; });
    });
    topTagsCache = Object.keys(counts)
      .sort(function (a, b) { return counts[b] - counts[a]; })
      .slice(0, 5);
    return topTagsCache;
  }

  function highlight(text, terms) {
    var safe = esc(text);
    if (!terms || !terms.length) return safe;
    var sorted = terms.slice().sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp('(' + sorted.map(function (t) { return escReg(esc(t)); }).join('|') + ')', 'gi');
    return safe.replace(re, '<mark>$1</mark>');
  }

  function makeSnippet(post, terms) {
    if (!terms || !terms.length) return esc(post.summary || '');
    var summary = String(post.summary || '');
    var content = String(post.content || '');
    var lowerTerms = terms.map(function (t) { return t.toLowerCase(); });
    function firstIndex(text) {
      var lower = text.toLowerCase();
      var best = -1;
      lowerTerms.forEach(function (t) {
        var i = lower.indexOf(t);
        if (i !== -1 && (best === -1 || i < best)) best = i;
      });
      return best;
    }
    var source = summary;
    var idx = firstIndex(source);
    if (idx === -1) {
      source = content;
      idx = firstIndex(source);
    }
    if (idx === -1) return highlight(summary.slice(0, 110), terms) + (summary.length > 110 ? '…' : '');
    var start = Math.max(0, idx - 34);
    var end = Math.min(source.length, start + 112);
    if (end - start < 112) start = Math.max(0, end - 112);
    var text = source.slice(start, end);
    return (start > 0 ? '…' : '') + highlight(text, terms) + (end < source.length ? '…' : '');
  }

  function scorePost(post, terms, query) {
    var title = String(post.title || '').toLowerCase();
    var tagStr = (post.tags || []).join(' ').toLowerCase();
    var catStr = (post.categories || []).join(' ').toLowerCase();
    var summary = String(post.summary || '').toLowerCase();
    var content = String(post.content || '').toLowerCase();
    var score = 0;

    for (var i = 0; i < terms.length; i += 1) {
      var t = terms[i];
      var s = 0;
      if (title.indexOf(t) !== -1) s += title.indexOf(t) === 0 ? 14 : 10;
      if (tagStr.indexOf(t) !== -1) s += 6;
      if (catStr.indexOf(t) !== -1) s += 5;
      if (summary.indexOf(t) !== -1) s += 3;
      if (content.indexOf(t) !== -1) s += 1;
      if (!s) return 0;
      score += s;
    }
    if (title.indexOf(query) !== -1) score += 5;
    if (title === query) score += 6;
    return score;
  }

  function setActive(index) {
    if (!results.length) { activeIndex = -1; return; }
    if (index < 0) index = results.length - 1;
    if (index >= results.length) index = 0;
    activeIndex = index;
    var nodes = $$('.search-result', searchResults);
    nodes.forEach(function (node, i) {
      var on = i === activeIndex;
      node.classList.toggle('is-active', on);
      node.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && node.scrollIntoView) node.scrollIntoView({ block: 'nearest' });
    });
  }

  function renderResults() {
    if (!searchResults) return;
    var query = (searchInput.value || '').trim();
    var lower = query.toLowerCase();
    var terms = lower.split(/\s+/).filter(Boolean);
    activeIndex = -1;
    results = [];

    if (searchError) {
      searchStatus.textContent = 'LOAD FAILED';
      searchResults.innerHTML = '<div class="search-empty">'
        + '<span class="search-empty__icon">' + ICON_SEARCH + '</span>'
        + '<p class="search-empty__title">搜索索引暂时走丢了</p>'
        + '<p class="search-empty__desc">请确认网站已执行 <code>hexo generate</code> 生成 search.json，刷新页面后再试一次。</p>'
        + '</div>';
      return;
    }

    if (!searchData && searchLoading) {
      searchStatus.textContent = '正在载入索引…';
      searchResults.innerHTML = '';
      return;
    }

    var data = searchData || [];
    if (!data.length) {
      searchStatus.textContent = '';
      searchResults.innerHTML = '<div class="search-empty">'
        + '<span class="search-empty__icon">' + ICON_SEARCH + '</span>'
        + '<p class="search-empty__title">还没有可以搜索的文章</p>'
        + '<p class="search-empty__desc">等写下第一篇之后，再来这里找找看。</p>'
        + '</div>';
      return;
    }

    if (!terms.length) {
      results = data.slice(0, 7);
      searchStatus.innerHTML = '<span>最近更新</span><span>共 ' + data.length + ' 篇</span>';
    } else {
      var scored = [];
      data.forEach(function (post) {
        var s = scorePost(post, terms, lower);
        if (s > 0) scored.push({ post: post, score: s });
      });
      scored.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return String(b.post.date || '').localeCompare(String(a.post.date || ''));
      });
      results = scored.slice(0, 20).map(function (item) { return item.post; });
      searchStatus.innerHTML = '<span>搜索 “' + esc(query) + '”</span><span>' + (results.length ? '找到 ' + results.length + ' 篇' : '无结果') + '</span>';
    }

    if (!results.length) {
      var chips = topTags();
      searchResults.innerHTML = '<div class="search-empty">'
        + '<span class="search-empty__icon">' + ICON_SEARCH + '</span>'
        + '<p class="search-empty__title">没有找到「' + esc(query) + '」</p>'
        + '<p class="search-empty__desc">换一个更短的关键词试试，或者从这些话题开始逛逛：</p>'
        + (chips.length ? '<div class="search-empty__chips">' + chips.map(function (t) {
          return '<button class="tag-pill" type="button" data-search-chip="' + esc(t) + '"># ' + esc(t) + '</button>';
        }).join('') + '</div>' : '')
        + '</div>';
      return;
    }

    searchResults.innerHTML = results.map(function (post, i) {
      var tags = (post.tags || []).slice(0, 2);
      var cats = (post.categories || []).slice(0, 2);
      var meta = '';
      tags.forEach(function (t) { meta += '<span class="search-result__tag">#' + highlight(t, terms) + '</span>'; });
      cats.forEach(function (c) { meta += '<span>' + esc(c) + '</span>'; });
      return '<a class="search-result" role="option" aria-selected="false" data-result-index="' + i + '" href="' + esc(postUrl(post.path)) + '">'
        + '<span class="search-result__head">'
        + '<span class="search-result__title">' + highlight(post.title || '无标题', terms) + '</span>'
        + '<time class="search-result__date">' + esc(post.date || '') + '</time>'
        + '</span>'
        + '<span class="search-result__snippet">' + makeSnippet(post, terms) + '</span>'
        + (meta ? '<span class="search-result__meta">' + meta + '</span>' : '')
        + '</a>';
    }).join('');
  }

  function openSearch() {
    if (!searchModal) return;
    if (body.classList.contains('menu-open')) closeMenu();
    lastFocused = document.activeElement;
    searchModal.classList.add('is-open');
    searchModal.setAttribute('aria-hidden', 'false');
    body.classList.add('search-open');
    setTimeout(function () {
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    }, 60);

    if (!searchData) {
      searchError = false;
      loadSearchData().then(function () {
        if (searchModal.classList.contains('is-open')) renderResults();
      }).catch(function () {
        if (searchModal.classList.contains('is-open')) renderResults();
      });
    }
    renderResults();
  }

  function closeSearch() {
    if (!searchModal || !searchModal.classList.contains('is-open')) return;
    searchModal.classList.remove('is-open');
    searchModal.setAttribute('aria-hidden', 'true');
    body.classList.remove('search-open');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      setTimeout(function () { lastFocused.focus(); }, 30);
    }
  }

  if (searchModal && searchInput && searchResults) {
    $$('[data-search-open]').forEach(function (btn) {
      btn.addEventListener('click', openSearch);
    });
    $$('[data-search-close]', searchModal).forEach(function (btn) {
      btn.addEventListener('click', closeSearch);
    });

    var runSearch = debounce(function () {
      if (searchData || searchError) renderResults();
    }, 110);

    searchInput.addEventListener('compositionstart', function () { composing = true; });
    searchInput.addEventListener('compositionend', function () {
      composing = false;
      runSearch();
    });
    searchInput.addEventListener('input', function () {
      if (composing) return;
      runSearch();
    });

    searchInput.addEventListener('keydown', function (e) {
      if (e.isComposing || composing) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (searchData || searchError) {
          if (!results.length) renderResults();
          setActive(activeIndex + 1);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive(activeIndex - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        var target = null;
        if (activeIndex >= 0) target = $$('.search-result', searchResults)[activeIndex];
        else target = $('.search-result', searchResults);
        if (target) {
          window.location.href = target.getAttribute('href');
        }
      }
    });

    searchResults.addEventListener('mousemove', function (e) {
      var link = e.target.closest ? e.target.closest('.search-result') : null;
      if (!link) return;
      var idx = Number(link.getAttribute('data-result-index'));
      if (!isNaN(idx) && idx !== activeIndex) setActive(idx);
    });

    searchResults.addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('[data-search-chip]') : null;
      if (chip) {
        searchInput.value = chip.getAttribute('data-search-chip') || '';
        renderResults();
        searchInput.focus();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Global keyboard shortcuts
     ------------------------------------------------------------------------ */
  document.addEventListener('keydown', function (e) {
    var key = e.key;
    var target = e.target || {};
    var tagName = (target.tagName || '').toLowerCase();
    var isTyping = tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target.isContentEditable;

    if ((e.ctrlKey || e.metaKey) && !e.altKey && (key === 'k' || key === 'K')) {
      if (!searchModal) return;
      e.preventDefault();
      if (searchModal.classList.contains('is-open')) closeSearch();
      else openSearch();
      return;
    }

    if (key === '/' && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (lightbox && lightbox.classList.contains('is-open')) return;
      if (!searchModal) return;
      e.preventDefault();
      openSearch();
      return;
    }

    if (key === 'Escape' || key === 'Esc') {
      if (lightbox && lightbox.classList.contains('is-open')) {
        closeLightbox();
      } else if (searchModal && searchModal.classList.contains('is-open')) {
        closeSearch();
      } else if (body.classList.contains('menu-open')) {
        closeMenu();
      }
      return;
    }

    if (lightbox && lightbox.classList.contains('is-open')) {
      if (key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      else if (key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    }
  });

  /* ------------------------------------------------------------------------
     Table of contents — scrollspy
     ------------------------------------------------------------------------ */
  var tocLinks = $$('.toc-link');
  var tocEntries = [];

  (function buildToc() {
    if (!tocLinks.length) return;
    var map = {};
    var order = [];
    tocLinks.forEach(function (link, i) {
      var id = link.getAttribute('data-toc-target');
      if (!id) {
        var href = link.getAttribute('href') || '';
        if (href.charAt(0) === '#') {
          try { id = decodeURIComponent(href.slice(1)); } catch (e) { id = href.slice(1); }
        }
      }
      if (!id) return;
      link.setAttribute('data-toc-index', String(i));
      var el = document.getElementById(id);
      if (!el) return;
      if (!map[id]) {
        map[id] = { id: id, el: el, links: [] };
        order.push(map[id]);
      }
      map[id].links.push(link);
    });
    tocEntries = order;
  })();

  var lastTocId = null;
  function updateTocActive() {
    if (!tocEntries.length) return;
    var headerEl = header || $('.site-header');
    var headerH = headerEl ? headerEl.offsetHeight : 72;
    var line = headerH + 110;
    var active = null;
    var doc = document.documentElement;
    var atBottom = getScrollY() + window.innerHeight >= doc.scrollHeight - 6;

    for (var i = 0; i < tocEntries.length; i += 1) {
      var entry = tocEntries[i];
      if (entry.el.getBoundingClientRect().top - line <= 0) active = entry;
      else break;
    }
    if (atBottom && tocEntries.length > 1) {
      active = tocEntries[tocEntries.length - 1];
    }
    if (!active) {
      if (lastTocId !== null) {
        tocEntries.forEach(function (en) { en.links.forEach(function (l) { l.classList.remove('is-active'); }); });
        lastTocId = null;
      }
      return;
    }
    if (active.id === lastTocId) return;
    lastTocId = active.id;
    tocEntries.forEach(function (en) {
      var on = en === active;
      en.links.forEach(function (l) {
        l.classList.toggle('is-active', on);
        if (on) l.setAttribute('aria-current', 'true');
        else l.removeAttribute('aria-current');
      });
    });
  }

  $$('.toc-mobile .toc-link').forEach(function (link) {
    link.addEventListener('click', function () {
      var details = link.closest('details');
      if (!details) return;
      setTimeout(function () { details.open = false; }, 360);
    });
  });

  /* ------------------------------------------------------------------------
     Article: tables, external links, images, code blocks
     ------------------------------------------------------------------------ */
  var articleBody = $('#article-content');

  function wrapTables() {
    if (!articleBody) return;
    $$('table', articleBody).forEach(function (table) {
      if (table.closest('figure.highlight') || table.closest('.highlight')) return;
      if (table.parentElement && table.parentElement.classList.contains('table-wrap')) return;
      var wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });
  }

  function markExternalLinks() {
    if (!articleBody) return;
    $$('a[href]', articleBody).forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(href)) return;
      if (a.classList.contains('headerlink')) return;
      try {
        var url = new URL(href, window.location.href);
        if (url.hostname !== window.location.hostname) {
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener noreferrer');
        }
      } catch (e) {}
    });
  }

  var COPY_ICON = '<svg class="icon code-copy__copy" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"></rect><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"></path></svg>';
  var CHECK_ICON = '<svg class="icon code-copy__check" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7"></path></svg>';

  function decorateCodeBlocks() {
    if (!articleBody) return;
    $$('figure.highlight', articleBody).forEach(function (figure) {
      if (figure.getAttribute('data-decorated') === 'true') return;
      figure.setAttribute('data-decorated', 'true');

      var lang = figure.getAttribute('data-language') || '';
      if (!lang) {
        var classes = Array.prototype.slice.call(figure.classList);
        for (var i = 0; i < classes.length; i += 1) {
          if (classes[i] !== 'highlight' && classes[i] !== 'js' && classes[i] !== 'hljs') {
            lang = classes[i];
            break;
          }
        }
      }
      lang = (lang || 'code').replace(/^language-/, '');
      if (lang === 'plaintext' || lang === 'plain') lang = 'text';

      var head = document.createElement('div');
      head.className = 'code-toolbar';
      head.innerHTML = '<span class="code-dots" aria-hidden="true"><i></i><i></i><i></i></span>'
        + '<span class="code-lang">' + esc(lang) + '</span>'
        + '<button class="code-copy" type="button" aria-label="复制代码" title="复制代码">'
        + COPY_ICON + CHECK_ICON + '<span class="code-copy__label">复制</span></button>';
      figure.insertBefore(head, figure.firstChild);

      var btn = $('.code-copy', head);
      var label = $('.code-copy__label', btn);
      var resetTimer = null;

      btn.addEventListener('click', function () {
        var pre = figure.querySelector('td.code pre') || figure.querySelector('pre');
        if (!pre) return;
        var code = pre.innerText || pre.textContent || '';
        code = code.replace(/\n$/, '');
        copyText(code).then(function (ok) {
          if (!ok) {
            showToast('复制失败，请手动选择代码复制');
            return;
          }
          btn.classList.add('is-copied');
          if (label) label.textContent = '已复制';
          showToast('代码已复制到剪贴板');
          clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            btn.classList.remove('is-copied');
            if (label) label.textContent = '复制';
          }, 2000);
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     Copy link buttons
     ------------------------------------------------------------------------ */
  function bindCopyLinks() {
    $$('[data-copy-link]').forEach(function (node) {
      node.addEventListener('click', function (e) {
        e.preventDefault();
        var href = node.tagName === 'A' ? node.getAttribute('href') : '';
        var url = href && /^https?:\/\//i.test(href) ? href : window.location.href;
        copyText(url).then(function (ok) {
          if (!ok) {
            showToast('复制失败，请手动复制地址栏链接');
            return;
          }
          showToast('链接已复制');
          if (node.classList.contains('pill-btn')) {
            var label = node.querySelector('span');
            node.classList.add('is-copied');
            if (label) label.textContent = '已复制';
            setTimeout(function () {
              node.classList.remove('is-copied');
              if (label) label.textContent = '复制链接';
            }, 1800);
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     Image lightbox
     ------------------------------------------------------------------------ */
  var lightbox = $('#lightbox');
  var lightboxImg = $('#lightbox-img');
  var lightboxCaption = $('#lightbox-caption');
  var lightboxPrev = $('[data-lightbox-prev]');
  var lightboxNext = $('[data-lightbox-next]');
  var lightboxClose = $('[data-lightbox-close]');
  var gallery = [];
  var galleryIndex = 0;
  var lightboxLastFocus = null;

  function collectGallery() {
    if (!articleBody) return;
    gallery = $$('img', articleBody).filter(function (img) {
      return !img.closest('a.headerlink') && !img.closest('.headerlink');
    });
    gallery.forEach(function (img, i) {
      img.setAttribute('data-lightbox-index', String(i));
      if (!img.hasAttribute('tabindex')) img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      if (!img.hasAttribute('aria-label')) {
        img.setAttribute('aria-label', '查看图片：' + (img.alt || '文章配图') + '（按回车预览）');
      }
    });
  }

  function lightboxCaptionText(img) {
    var fig = img.closest('figure');
    if (fig) {
      var cap = fig.querySelector('figcaption');
      if (cap && cap.textContent.trim()) return cap.textContent.trim();
    }
    var next = img.nextElementSibling;
    if (next && next.classList && next.classList.contains('image-caption')) return next.textContent.trim();
    return img.getAttribute('alt') || img.getAttribute('title') || '';
  }

  function showLightboxImage(index) {
    if (!gallery.length) return;
    galleryIndex = (index + gallery.length) % gallery.length;
    var img = gallery[galleryIndex];
    var src = img.currentSrc || img.src;
    lightboxImg.src = src;
    lightboxImg.alt = img.alt || '';
    var caption = lightboxCaptionText(img);
    lightboxCaption.textContent = caption;
    var many = gallery.length > 1;
    if (lightboxPrev) lightboxPrev.hidden = !many;
    if (lightboxNext) lightboxNext.hidden = !many;
  }

  function openLightbox(index) {
    if (!lightbox) return;
    lightboxLastFocus = document.activeElement;
    showLightboxImage(index);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    body.classList.add('lightbox-open');
    if (lightboxClose) setTimeout(function () { lightboxClose.focus(); }, 40);
  }

  function closeLightbox() {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    body.classList.remove('lightbox-open');
    if (lightboxLastFocus && typeof lightboxLastFocus.focus === 'function') {
      setTimeout(function () { lightboxLastFocus.focus(); }, 30);
    }
  }

  function stepLightbox(dir) {
    showLightboxImage(galleryIndex + dir);
  }

  function initLightbox() {
    if (!lightbox || !articleBody) return;
    collectGallery();
    if (!gallery.length) return;

    articleBody.addEventListener('click', function (e) {
      var img = e.target.closest ? e.target.closest('img[data-lightbox-index]') : null;
      if (!img) return;
      if (e.target.closest('a') && !e.target.closest('a.headerlink')) return;
      e.preventDefault();
      openLightbox(Number(img.getAttribute('data-lightbox-index')) || 0);
    });

    articleBody.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var img = e.target.closest ? e.target.closest('img[data-lightbox-index]') : null;
      if (!img) return;
      e.preventDefault();
      openLightbox(Number(img.getAttribute('data-lightbox-index')) || 0);
    });

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener('click', function () { stepLightbox(-1); });
    if (lightboxNext) lightboxNext.addEventListener('click', function () { stepLightbox(1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.classList.contains('lightbox__figure')) closeLightbox();
    });
  }

  /* ------------------------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------------------------ */
  function initReveal() {
    var nodes = $$('[data-reveal]');
    if (!nodes.length) return;
    if (root.getAttribute('data-reveal') !== 'true' || reduceMotion || !('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('is-visible'); });
      return;
    }
    root.classList.add('reveal-ready');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ------------------------------------------------------------------------
     Init
     ------------------------------------------------------------------------ */
  function init() {
    wrapTables();
    markExternalLinks();
    decorateCodeBlocks();
    bindCopyLinks();
    initLightbox();
    initReveal();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScrollFrame();

    // Give the browser a moment to settle fonts/layout before re-measuring.
    window.addEventListener('load', function () {
      updateTocActive();
      onScroll();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
