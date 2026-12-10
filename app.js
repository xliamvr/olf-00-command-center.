/* ==========================================================================
   OLYMPUS FORGE AUTONOMOUS SYSTEMS (OLF-00)
   Tahap 1 — Realm Theme Engine, Navigation & Motion Controller
   ========================================================================== */

(function () {
  'use strict';

  const REALM_META = {
    gold: {
      label: 'GOLD KINGDOM OF ASGARD',
      desc: 'Mode terang \u2022 dominasi ivory/putih dengan aksen emas kerajaan.'
    },
    purple: {
      label: 'PURPLE KINGDOM OF ASGARD',
      desc: 'Mode ungu \u2022 royal purple dengan highlight lavender & violet.'
    },
    tartarus: {
      label: 'TARTARUS OBSIDIAN',
      desc: 'Mode gelap \u2022 dominasi obsidian/charcoal dengan rim light ungu.'
    }
  };

  const state = {
    realm: 'gold',
    screen: 'home',
    reducedMotion: false
  };

  const htmlEl = document.documentElement;
  const screenTitleEl = document.getElementById('screenTitle');
  const activeRealmLabelEl = document.getElementById('activeRealmLabel');
  const activeRealmDescEl = document.getElementById('activeRealmDesc');
  const realmBackdropEl = document.getElementById('realmBackdrop');
  const reducedMotionToggle = document.getElementById('reducedMotionToggle');

  const realmPills = Array.from(document.querySelectorAll('[data-realm-target]'));
  const screens = Array.from(document.querySelectorAll('[data-screen]'));
  const dockItems = Array.from(document.querySelectorAll('.dock-item[data-nav]'));
  const navTriggers = Array.from(document.querySelectorAll('[data-nav]'));

  function setRealm(realmKey) {
    if (!REALM_META[realmKey]) return;
    state.realm = realmKey;
    htmlEl.setAttribute('data-realm', realmKey);

    realmPills.forEach((pill) => {
      const isMatch = pill.getAttribute('data-realm-target') === realmKey;
      pill.classList.toggle('is-active', isMatch);
      if (pill.getAttribute('role') === 'tab') {
        pill.setAttribute('aria-selected', String(isMatch));
      }
    });

    const meta = REALM_META[realmKey];
    if (activeRealmLabelEl) activeRealmLabelEl.textContent = meta.label;
    if (activeRealmDescEl) activeRealmDescEl.textContent = meta.desc;
  }

  function setScreen(screenKey) {
    const targetScreen = screens.find((sec) => sec.getAttribute('data-screen') === screenKey);
    if (!targetScreen) return;

    state.screen = screenKey;

    screens.forEach((sec) => {
      sec.classList.toggle('is-active', sec === targetScreen);
    });

    const nextTitle = targetScreen.getAttribute('data-title') || 'OLYMPUS FORGE';
    if (screenTitleEl) {
      screenTitleEl.textContent = nextTitle;
    }

    dockItems.forEach((item) => {
      const isActiveDock = item.getAttribute('data-nav') === screenKey;
      item.classList.toggle('is-active', isActiveDock);
      if (isActiveDock) {
        item.setAttribute('aria-current', 'page');
      } else {
        item.removeAttribute('aria-current');
      }
    });

    window.scrollTo({ top: 0, behavior: state.reducedMotion ? 'auto' : 'smooth' });
  }

  function updateParallax() {
    if (!realmBackdropEl) return;

    const systemPrefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (state.reducedMotion || systemPrefersReduced) {
      realmBackdropEl.style.setProperty('--parallax-y', '0px');
      return;
    }

    // L0 Parallax dibatasi maksimal ±24px agar teks tetap nyaman dibaca
    const rawOffset = window.scrollY * 0.3;
    const clampedOffset = Math.max(-24, Math.min(24, rawOffset));
    realmBackdropEl.style.setProperty('--parallax-y', `${clampedOffset.toFixed(1)}px`);
  }

  // Event: Pergantian 3 Realm Theme (mempertahankan layar aktif)
  realmPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      const targetRealm = pill.getAttribute('data-realm-target');
      setRealm(targetRealm);
    });
  });

  // Event: Navigasi antar layar via Dock maupun tombol sub-screen
  navTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetNav = btn.getAttribute('data-nav');
      setScreen(targetNav);
    });
  });

  // Event: Toggle Reduced Motion di layar Profil
  if (reducedMotionToggle) {
    reducedMotionToggle.addEventListener('change', (e) => {
      state.reducedMotion = Boolean(e.target.checked);
      updateParallax();
    });
  }

  // Event: Scroll untuk Parallax ringan
  window.addEventListener('scroll', updateParallax, { passive: true });

  // Inisialisasi awal
  setRealm(state.realm);
  setScreen(state.screen);
  updateParallax();
})();
