/* ============================================================
   Dear Fika — Interactive Keepsake Letter Controller
   Classic, understated interactions & gentle curiosity reveals
   ============================================================ */

(() => {
  'use strict';

  const TOTAL_CHAPTERS = 7;

  // Gallery manifest matching the 8 real photos from Drive
  const GALLERY = [
    {
      id: 'lidm',
      src: 'assets/lidm.jpg',
      caption: 'Ngolah data LIDM — tempat semuanya bermula.'
    },
    {
      id: 'nov24',
      src: 'assets/nov24.jpg',
      caption: '24 November 2026 — hari pertama kita official.'
    },
    {
      id: 'gbk26',
      src: 'assets/gbk26.jpg',
      caption: '26 November 2026 — GBK dan city lights malam itu.'
    },
    {
      id: 'nov22',
      src: 'assets/nov22.jpg',
      caption: '22 November 2026 — senja di tepi air, di antara hal-hal sederhana.'
    },
    {
      id: 'sisi_lemah',
      src: 'assets/sisi_lemah.jpg',
      caption: 'Untuk seseorang yang melihat sisi lemahku tanpa memintaku selalu kuat.'
    },
    {
      id: 'potensi',
      src: 'assets/potensi.jpg',
      caption: 'Mawapres III FMIPA 2027 — dirimu yang penuh potensi.'
    },
    {
      id: 'senja',
      src: 'assets/senja.jpg',
      caption: 'Senja yang selalu mengingatkanku padamu.'
    },
    {
      id: 'cakrawala',
      src: 'assets/cakrawala.jpg',
      caption: 'Dirimu di bawah cakrawala — beyond the horizons.'
    }
  ];

  // State
  let unlockedChapter = 1;
  let allExpanded = false;
  let soundEnabled = false;
  let audioCtx = null;
  let currentLightboxIdx = 0;
  const openedDates = new Set();
  let starAnimId = null;

  // DOM References
  const envelopeStage = document.getElementById('envelopeStage');
  const envelopeEl = document.getElementById('envelopeEl');
  const sealBtn = document.getElementById('waxSealBtn');
  const skipBtn = document.getElementById('skipEnvelopeBtn');
  const topbar = document.getElementById('topbar');
  const progressFill = document.getElementById('progressFill');
  const topbarStep = document.getElementById('topbarStep');
  const letterShell = document.getElementById('letterShell');
  const soundToggle = document.getElementById('soundToggle');
  const readAllBtn = document.getElementById('readAllBtn');
  const openGalleryTopBtn = document.getElementById('openGalleryTopBtn');
  const timelineCount = document.getElementById('timelineCount');
  const secretNoteBtn = document.getElementById('secretNoteBtn');
  const secretNoteReveal = document.getElementById('secretNoteReveal');
  const hugBtn = document.getElementById('hugBtn');
  const hugResponse = document.getElementById('hugResponse');
  const openGalleryBtn = document.getElementById('openGalleryBtn');
  const replayBtn = document.getElementById('replayBtn');
  const pulseOverlay = document.getElementById('pulseOverlay');
  const starCanvas = document.getElementById('starfield');

  // Lightbox refs
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  /* ----------------------------------------------------------
     Subtle Web Audio tactile chime (zero external audio files)
     ---------------------------------------------------------- */
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function playSoftNote(freq = 392, duration = 0.9, gainPeak = 0.038) {
    if (!soundEnabled) return;
    ensureAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const oscHarm = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    oscHarm.type = 'triangle';
    oscHarm.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const harmGain = audioCtx.createGain();
    harmGain.gain.setValueAtTime(0.18, now);

    osc.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    oscHarm.start(now);
    osc.stop(now + duration + 0.05);
    oscHarm.stop(now + duration + 0.05);
  }

  function playSealChord() {
    if (!soundEnabled) return;
    [261.63, 329.63, 392.0, 493.88].forEach((f, idx) => {
      setTimeout(() => playSoftNote(f, 1.4, 0.025), idx * 95);
    });
  }

  /* ----------------------------------------------------------
     Envelope Opening
     ---------------------------------------------------------- */
  function openEnvelope(instant = false) {
    if (envelopeStage.classList.contains('is-hidden')) return;
    playSealChord();

    if (instant) {
      envelopeStage.classList.add('is-hidden');
      topbar.classList.add('is-visible');
      letterShell.classList.add('is-visible');
      updateProgress();
      return;
    }

    envelopeEl.classList.add('is-opening');

    setTimeout(() => {
      envelopeStage.classList.add('is-hidden');
      topbar.classList.add('is-visible');
      letterShell.classList.add('is-visible');
      window.scrollTo({ top: 0, behavior: 'auto' });
      updateProgress();
    }, 1050);
  }

  function replayEnvelope() {
    document.body.classList.remove('is-dusk');
    stopStarfield();
    envelopeEl.classList.remove('is-opening');
    topbar.classList.remove('is-visible');
    envelopeStage.classList.remove('is-hidden');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ----------------------------------------------------------
     Chapter Progression & Dusk Atmosphere
     ---------------------------------------------------------- */
  function formatStep(n) {
    return `${String(n).padStart(2, '0')} / ${String(TOTAL_CHAPTERS).padStart(2, '0')}`;
  }

  function updateProgress() {
    const pct = Math.min(100, (unlockedChapter / TOTAL_CHAPTERS) * 100);
    progressFill.style.width = `${pct}%`;
    topbarStep.textContent = formatStep(unlockedChapter);

    if (unlockedChapter >= 6) {
      document.body.classList.add('is-dusk');
      startStarfield();
    } else {
      document.body.classList.remove('is-dusk');
      stopStarfield();
    }
  }

  function revealChapter(chapterNum, shouldScroll = true) {
    const chapterEl = document.querySelector(`.chapter[data-chapter="${chapterNum}"]`);
    if (!chapterEl) return;

    const alreadyOpen = chapterEl.classList.contains('is-open');
    chapterEl.classList.add('is-open');

    // Mark previous continue wrapper used
    const prevWrap = document.querySelector(`.chapter[data-chapter="${chapterNum - 1}"] .chapter-next-wrap`);
    if (prevWrap) prevWrap.classList.add('is-used');

    if (chapterNum > unlockedChapter) {
      unlockedChapter = chapterNum;
    }

    // Play a subtle ascending note per chapter
    const notes = [293.66, 329.63, 349.23, 392.0, 440.0, 392.0, 523.25];
    if (!alreadyOpen) {
      playSoftNote(notes[(chapterNum - 1) % notes.length], 0.95, 0.03);
    }

    updateProgress();

    if (shouldScroll) {
      setTimeout(() => {
        const y = chapterEl.getBoundingClientRect().top + window.scrollY - 82;
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }, 90);
    }
  }

  function toggleReadAll() {
    if (!allExpanded) {
      allExpanded = true;
      for (let i = 1; i <= TOTAL_CHAPTERS; i++) {
        const el = document.querySelector(`.chapter[data-chapter="${i}"]`);
        if (el) el.classList.add('is-open');
        const wrap = el?.querySelector('.chapter-next-wrap');
        if (wrap) wrap.classList.add('is-used');
      }
      document.querySelectorAll('.date-card').forEach((card) => {
        card.classList.add('is-open');
        card.querySelector('.date-trigger')?.setAttribute('aria-expanded', 'true');
        openedDates.add(card.dataset.date);
      });
      if (timelineCount) timelineCount.textContent = `${openedDates.size} / 4`;
      unlockedChapter = TOTAL_CHAPTERS;
      updateProgress();
      readAllBtn.textContent = 'Mode Bertahap';
      playSoftNote(440, 0.85, 0.025);
    } else {
      allExpanded = false;
      for (let i = 2; i <= TOTAL_CHAPTERS; i++) {
        const el = document.querySelector(`.chapter[data-chapter="${i}"]`);
        if (el) el.classList.remove('is-open');
      }
      document.querySelectorAll('.chapter-next-wrap').forEach((wrap) => {
        wrap.classList.remove('is-used');
      });
      document.querySelectorAll('.date-card').forEach((card) => {
        card.classList.remove('is-open');
        card.querySelector('.date-trigger')?.setAttribute('aria-expanded', 'false');
      });
      openedDates.clear();
      if (timelineCount) timelineCount.textContent = '0 / 4';
      unlockedChapter = 1;
      updateProgress();
      readAllBtn.textContent = 'Baca Semua';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /* ----------------------------------------------------------
     Photo Keepsake Reveals & Lightbox
     ---------------------------------------------------------- */
  function revealKeepsake(box) {
    if (box.classList.contains('is-revealed')) return;
    box.classList.add('is-revealed');
    playSoftNote(523.25, 0.8, 0.024);
  }

  function openLightbox(photoIdOrIndex) {
    let idx = 0;
    if (typeof photoIdOrIndex === 'number') {
      idx = photoIdOrIndex;
    } else {
      idx = Math.max(0, GALLERY.findIndex((p) => p.id === photoIdOrIndex));
    }
    currentLightboxIdx = idx;
    renderLightbox();
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function renderLightbox() {
    const item = GALLERY[currentLightboxIdx];
    if (!item) return;
    lightboxImg.style.opacity = '0';
    setTimeout(() => {
      lightboxImg.src = item.src;
      lightboxImg.alt = item.caption;
      lightboxCaption.textContent = item.caption;
      lightboxCounter.textContent = `${String(currentLightboxIdx + 1).padStart(2, '0')} / ${String(GALLERY.length).padStart(2, '0')}`;
      lightboxImg.style.opacity = '1';
    }, 90);
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function stepLightbox(delta) {
    currentLightboxIdx = (currentLightboxIdx + delta + GALLERY.length) % GALLERY.length;
    renderLightbox();
    playSoftNote(delta > 0 ? 440 : 392, 0.45, 0.018);
  }

  /* ----------------------------------------------------------
     Refined Ambient Starfield (Dusk Chapters Only)
     ---------------------------------------------------------- */
  let stars = [];
  let ctx = null;

  function resizeStarCanvas() {
    if (!starCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    starCanvas.width = window.innerWidth * dpr;
    starCanvas.height = window.innerHeight * dpr;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initStars() {
    const count = window.innerWidth < 600 ? 28 : 48;
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight * 0.72,
      r: 0.6 + Math.random() * 1.15,
      baseAlpha: 0.14 + Math.random() * 0.32,
      speed: 0.4 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function drawStars(ts) {
    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    const t = ts * 0.001;
    for (const s of stars) {
      const alpha = s.baseAlpha + Math.sin(t * s.speed + s.phase) * 0.12;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 232, 214, ${Math.max(0.05, alpha).toFixed(3)})`;
      ctx.fill();
    }
    starAnimId = requestAnimationFrame(drawStars);
  }

  function startStarfield() {
    if (!starCanvas || starAnimId !== null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    ctx = starCanvas.getContext('2d');
    resizeStarCanvas();
    initStars();
    starAnimId = requestAnimationFrame(drawStars);
  }

  function stopStarfield() {
    if (starAnimId !== null) {
      cancelAnimationFrame(starAnimId);
      starAnimId = null;
    }
  }

  /* ----------------------------------------------------------
     Event Listeners
     ---------------------------------------------------------- */
  sealBtn?.addEventListener('click', () => openEnvelope(false));
  skipBtn?.addEventListener('click', () => openEnvelope(true));

  soundToggle?.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggle.textContent = soundEnabled ? 'Suara · Nyala' : 'Suara · Mati';
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    if (soundEnabled) playSoftNote(440, 0.7, 0.03);
  });

  readAllBtn?.addEventListener('click', toggleReadAll);
  openGalleryTopBtn?.addEventListener('click', () => openLightbox(0));
  openGalleryBtn?.addEventListener('click', () => openLightbox(0));
  replayBtn?.addEventListener('click', replayEnvelope);

  // Next chapter buttons
  document.querySelectorAll('[data-open-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-open-chapter'));
      revealChapter(target, true);
    });
  });

  // Timeline date accordion cards
  document.querySelectorAll('.date-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const card = trigger.closest('.date-card');
      if (!card) return;
      const willOpen = !card.classList.contains('is-open');
      card.classList.toggle('is-open', willOpen);
      trigger.setAttribute('aria-expanded', String(willOpen));

      if (willOpen) {
        openedDates.add(card.dataset.date);
        if (timelineCount) timelineCount.textContent = `${openedDates.size} / 4`;
        playSoftNote(392 + openedDates.size * 32, 0.65, 0.025);
      }
    });
  });

  // Playful 22 Desember note
  secretNoteBtn?.addEventListener('click', () => {
    const shown = secretNoteReveal.classList.toggle('is-shown');
    secretNoteBtn.textContent = shown ? 'Tutup catatan kecil' : 'PS: Ada foto bagian ini?';
    if (shown) playSoftNote(587.33, 0.55, 0.022);
  });

  // Archival photo reveal buttons & zoom click
  document.querySelectorAll('.keepsake-box').forEach((box) => {
    const revealBtn = box.querySelector('.reveal-photo-btn');
    const img = box.querySelector('.keepsake-img');
    const zoomBtn = box.querySelector('.caption-zoom');
    const photoId = box.dataset.photoId;

    revealBtn?.addEventListener('click', () => revealKeepsake(box));

    img?.addEventListener('click', () => {
      if (box.classList.contains('is-revealed') && photoId) {
        openLightbox(photoId);
      }
    });

    zoomBtn?.addEventListener('click', () => {
      if (box.classList.contains('is-revealed') && photoId) {
        openLightbox(photoId);
      }
    });
  });

  // Finale sweet acknowledgment button
  hugBtn?.addEventListener('click', () => {
    const ring = document.createElement('div');
    ring.className = 'pulse-ring';
    pulseOverlay.appendChild(ring);
    setTimeout(() => ring.remove(), 1700);

    hugResponse.classList.add('is-shown');
    hugBtn.textContent = 'Tersimpan untuk 2027';
    playSealChord();
  });

  // Lightbox controls
  lightboxClose?.addEventListener('click', closeLightbox);
  lightboxPrev?.addEventListener('click', () => stepLightbox(-1));
  lightboxNext?.addEventListener('click', () => stepLightbox(1));
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') stepLightbox(1);
    if (e.key === 'ArrowLeft') stepLightbox(-1);
  });

  window.addEventListener('resize', () => {
    if (starAnimId !== null) {
      resizeStarCanvas();
      initStars();
    }
  });
})();
