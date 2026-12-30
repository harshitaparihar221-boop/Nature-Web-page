/**
 * Nature Explorers — Shared client-side enhancements
 * - Navbar search routing & live filtering
 * - Category filter chips on explore.html and blog.html
 * - Blog article reader modal
 * - Accessible form validation (:user-invalid ARIA sync + fallback)
 * - Newsletter & Contact form confirmation feedback
 */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     0. Navbar scroll state polish
     ------------------------------------------------------------------------ */
  const navbar = document.querySelector('.ne-navbar');
  if (navbar) {
    const updateNavbarScroll = () => {
      navbar.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    updateNavbarScroll();
    window.addEventListener('scroll', updateNavbarScroll, { passive: true });
  }

  /* ------------------------------------------------------------------------
     1. Accessible live region announcer (one per page)
     ------------------------------------------------------------------------ */
  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.setAttribute('aria-atomic', 'true');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);

  let announceTimer;
  const announce = (message, delay = 0) => {
    clearTimeout(announceTimer);
    announcer.textContent = '';
    if (!message) return;
    announceTimer = setTimeout(() => {
      announcer.textContent = message;
    }, delay);
  };

  /* ------------------------------------------------------------------------
     2. Navbar Search — routes to explore.html?q=... or filters locally
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-nav-search]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = form.querySelector('input[type="search"]');
      const query = (input?.value || '').trim();
      const localTarget = document.querySelector('[data-filter-grid]');
      if (localTarget && document.body.dataset.page === 'explore') {
        applyFilterAndSearch(localTarget, 'all', query);
        const heading = document.querySelector('#explore-list-heading');
        if (heading) heading.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      if (localTarget && document.body.dataset.page === 'blog') {
        applyFilterAndSearch(localTarget, 'all', query);
        const heading = document.querySelector('#blog-list-heading');
        if (heading) heading.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const targetUrl = query
        ? `explore.html?q=${encodeURIComponent(query)}`
        : 'explore.html';
      window.location.href = targetUrl;
    });
  });

  /* ------------------------------------------------------------------------
     3. Category Filtering + Query Filtering (Explore & Blog pages)
     ------------------------------------------------------------------------ */
  const applyFilterAndSearch = (grid, category, rawQuery) => {
    const items = [...grid.querySelectorAll('[data-category]')];
    const query = (rawQuery || '').trim().toLowerCase();
    let visibleCount = 0;

    items.forEach((item) => {
      const itemCategory = (item.dataset.category || '').toLowerCase();
      const text = item.textContent.toLowerCase();
      const matchesCategory = category === 'all' || itemCategory === category;
      const matchesQuery = !query || text.includes(query);
      const show = matchesCategory && matchesQuery;
      item.hidden = !show;
      if (show) visibleCount += 1;
    });

    const buttons = document.querySelectorAll('[data-filter-btn]');
    buttons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.filterBtn === category ? 'true' : 'false');
    });

    const status = document.querySelector('[data-filter-status]');
    if (status) {
      const label = category === 'all' ? 'all categories' : category;
      const queryNote = query ? ` matching "${rawQuery.trim()}"` : '';
      status.textContent =
        visibleCount === 0
          ? `No items found in ${label}${queryNote}. Try clearing your search or choosing "All".`
          : `Showing ${visibleCount} ${visibleCount === 1 ? 'result' : 'results'} in ${label}${queryNote}.`;
    }

    const emptyState = document.querySelector('[data-empty-state]');
    if (emptyState) emptyState.hidden = visibleCount !== 0;

    const searchInput = document.querySelector('[data-page-search]');
    if (searchInput && searchInput.value !== rawQuery) {
      searchInput.value = rawQuery;
    }
  };

  const filterGrid = document.querySelector('[data-filter-grid]');
  if (filterGrid) {
    let activeCategory = 'all';
    let activeQuery = '';

    const params = new URLSearchParams(window.location.search);
    if (params.get('q')) {
      activeQuery = params.get('q');
    }
    if (params.get('category')) {
      activeCategory = params.get('category').toLowerCase();
    }

    document.querySelectorAll('[data-filter-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.filterBtn || 'all';
        applyFilterAndSearch(filterGrid, activeCategory, activeQuery);
      });
    });

    const pageSearch = document.querySelector('[data-page-search]');
    if (pageSearch) {
      pageSearch.addEventListener('input', () => {
        activeQuery = pageSearch.value;
        applyFilterAndSearch(filterGrid, activeCategory, activeQuery);
      });
    }

    document.querySelectorAll('[data-reset-filters]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = 'all';
        activeQuery = '';
        if (pageSearch) pageSearch.value = '';
        applyFilterAndSearch(filterGrid, activeCategory, activeQuery);
      });
    });

    applyFilterAndSearch(filterGrid, activeCategory, activeQuery);
  }

  /* ------------------------------------------------------------------------
     4. Blog Article Reader Modal
     ------------------------------------------------------------------------ */
  const articleModalEl = document.getElementById('articleModal');
  if (articleModalEl) {
    const modalTitle = articleModalEl.querySelector('#articleModalLabel');
    const modalImg = articleModalEl.querySelector('[data-modal-img]');
    const modalMeta = articleModalEl.querySelector('[data-modal-meta]');
    const modalCategory = articleModalEl.querySelector('[data-modal-category]');
    const modalBody = articleModalEl.querySelector('[data-modal-body]');

    articleModalEl.addEventListener('show.bs.modal', (event) => {
      const trigger = event.relatedTarget;
      if (!trigger) return;
      const articleId = trigger.dataset.articleId;
      const template = articleId ? document.getElementById(articleId) : null;
      if (!template) return;

      if (modalTitle) modalTitle.textContent = trigger.dataset.articleTitle || 'Nature Story';
      if (modalCategory) modalCategory.textContent = trigger.dataset.articleCategory || 'Story';
      if (modalMeta) modalMeta.textContent = trigger.dataset.articleMeta || '';
      if (modalImg) {
        modalImg.src = trigger.dataset.articleImg || '';
        modalImg.alt = trigger.dataset.articleAlt || '';
      }
      if (modalBody) {
        modalBody.innerHTML = '';
        modalBody.appendChild(template.content.cloneNode(true));
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. Accessible Form Validation (:user-invalid ARIA sync + fallback)
     ------------------------------------------------------------------------ */
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) =>
      n.replaceWith(`${n.getAttribute('aria-label')}: `)
    );
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const announceFieldError = (el) => {
    const error = el.dataset.error ? document.getElementById(el.dataset.error) : null;
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    announce(label + spokenText(error), 500);
  };

  const syncAria = (el, shouldAnnounce = false) => {
    if (!el.matches?.('input, select, textarea')) return;
    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (shouldAnnounce && !announced.has(el)) {
        announceFieldError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
    }
  };

  document.querySelectorAll('.ne-form').forEach((form) => {
    form.querySelectorAll('input, select, textarea').forEach((el) => {
      if (!el.hasAttribute('aria-invalid')) el.setAttribute('aria-invalid', 'false');
    });

    if (!supportsUserInvalid) {
      const updateFallback = (input) => {
        const isValid = input.validity.valid;
        input.classList.toggle('user-invalid-fallback', !isValid);
        input.classList.toggle('user-valid-fallback', isValid);
      };

      form.addEventListener(
        'blur',
        (event) => {
          const input = event.target;
          if (!input.checkValidity) return;
          const state = dirtyState.get(input) || { interacted: false, blurred: false };
          state.blurred = true;
          dirtyState.set(input, state);
          if (state.interacted) updateFallback(input);
          syncAria(input, true);
        },
        true
      );

      form.addEventListener('input', (event) => {
        const input = event.target;
        if (!input.checkValidity) return;
        const state = dirtyState.get(input) || { interacted: false, blurred: false };
        state.interacted = true;
        dirtyState.set(input, state);
        if (state.blurred) updateFallback(input);
        syncAria(input);
      });

      form.addEventListener('change', (event) => {
        const input = event.target;
        if (!input.checkValidity) return;
        dirtyState.set(input, { interacted: true, blurred: true });
        updateFallback(input);
        syncAria(input, true);
      });

      form.addEventListener(
        'invalid',
        (event) => {
          const input = event.target;
          dirtyState.set(input, { interacted: true, blurred: true });
          updateFallback(input);
          announced.add(input);
          syncAria(input);
        },
        true
      );
    } else {
      form.addEventListener('blur', (event) => syncAria(event.target, true), true);
      form.addEventListener('input', (event) => {
        if (event.target.hasAttribute('aria-invalid')) syncAria(event.target);
      });
      form.addEventListener('change', (event) => syncAria(event.target, true), true);
      form.addEventListener(
        'invalid',
        (event) => {
          announced.add(event.target);
          syncAria(event.target);
        },
        true
      );
    }

    form.addEventListener('reset', () => {
      setTimeout(() => {
        form.querySelectorAll('input, select, textarea').forEach((el) => {
          dirtyState.delete(el);
          el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncAria(el);
        });
      });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const statusBox = form.querySelector('[data-form-status]');
      const successText =
        form.dataset.successMessage ||
        'Thank you! Your message has been received. We will reply shortly.';
      if (statusBox) {
        statusBox.textContent = successText;
        statusBox.hidden = false;
        statusBox.focus?.();
      }
      announce(successText);
      form.reset();
    });
  });

  /* ------------------------------------------------------------------------
     6. Newsletter Signup Feedback
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-newsletter-form]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const input = form.querySelector('input[type="email"]');
      if (!input || !input.checkValidity()) {
        input?.reportValidity();
        return;
      }
      const feedback = form.parentElement?.querySelector('[data-newsletter-status]');
      const msg = `Welcome! We saved ${input.value.trim()} for monthly Nature Explorers updates.`;
      if (feedback) {
        feedback.textContent = msg;
        feedback.hidden = false;
      }
      announce(msg);
      form.reset();
    });
  });
})();
