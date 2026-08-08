/* app.js — Portfolio Application Logic */

(function () {
  'use strict';

  // Application State
  const state = {
    projects: [],
    filteredProjects: [],
    currentSector: 'All',
    currentModalProject: null,
    currentLightboxIndex: 0,
    currentLightboxGallery: [],
  };

  // DOM Selectors
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);

  // Initialize App
  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    setupHeaderScroll();
    setupMobileMenu();
    setupBackToTop();
    setupKeyboardListeners();

    await loadProjectData();

    renderSectorsFilter();
    renderWorkGrid();
    renderSectorsSection();
    handleInitialHash();

    window.addEventListener('hashchange', handleHashChange);
  }

  /* ==========================================================================
     DATA LOADING
     ========================================================================== */

  async function loadProjectData() {
    try {
      const response = await fetch('data/projects.json');
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      state.projects = await response.json();
      state.filteredProjects = [...state.projects];

      // Update counters
      const totalCount = state.projects.length;
      const projectsNumEl = $('#stat-projects-num');
      const workTotalCountEl = $('#work-total-count');

      if (projectsNumEl) projectsNumEl.textContent = totalCount;
      if (workTotalCountEl) workTotalCountEl.textContent = `[ ${totalCount} PROJECTS ]`;
    } catch (error) {
      console.error('Error loading projects.json:', error);
    }
  }

  /* ==========================================================================
     FILTERS & RENDERING
     ========================================================================== */

  function renderSectorsFilter() {
    const filterBar = $('#filter-bar');
    if (!filterBar) return;

    // Collect unique sectors
    const sectorsSet = new Set();
    state.projects.forEach((p) => {
      (p.sectors || []).forEach((s) => sectorsSet.add(s));
    });

    const sectorsList = ['All', ...Array.from(sectorsSet).sort()];

    filterBar.innerHTML = '';

    sectorsList.forEach((sector) => {
      const count =
        sector === 'All'
          ? state.projects.length
          : state.projects.filter((p) => (p.sectors || []).includes(sector)).length;

      const pill = document.createElement('button');
      pill.className = `filter-pill ${sector === state.currentSector ? 'is-active' : ''}`;
      pill.setAttribute('role', 'tab');
      pill.setAttribute('aria-selected', sector === state.currentSector ? 'true' : 'false');
      pill.innerHTML = `${sector} <span class="pill-count">(${count})</span>`;

      pill.addEventListener('click', () => {
        setFilter(sector);
      });

      filterBar.appendChild(pill);
    });
  }

  function setFilter(sector) {
    state.currentSector = sector;

    // Update active tab buttons
    $$('.filter-pill').forEach((pill) => {
      const isActive = pill.textContent.startsWith(sector);
      pill.classList.toggle('is-active', isActive);
      pill.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    // Filter projects
    if (sector === 'All') {
      state.filteredProjects = [...state.projects];
    } else {
      state.filteredProjects = state.projects.filter((p) =>
        (p.sectors || []).includes(sector)
      );
    }

    renderWorkGrid();
  }

  function renderWorkGrid() {
    const workGrid = $('#work-grid');
    const emptyMsg = $('#work-empty-msg');
    if (!workGrid) return;

    workGrid.innerHTML = '';

    if (state.filteredProjects.length === 0) {
      if (emptyMsg) emptyMsg.hidden = false;
      return;
    }

    if (emptyMsg) emptyMsg.hidden = true;

    state.filteredProjects.forEach((project, index) => {
      const card = document.createElement('article');
      card.className = 'project-card';
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `View details for ${project.title}`);

      const client = project.client || 'CLIENT';
      const sectorTag = (project.sectors && project.sectors[0]) || 'SPATIAL';
      const galleryCount = project.gallery ? project.gallery.length : 0;
      const thumb = project.thumbnail || (project.gallery && project.gallery[0]) || '';

      card.innerHTML = `
        <div class="card-media">
          <img
            src="${thumb}"
            alt="${project.title} by ${client}"
            class="card-img"
            width="800"
            height="500"
            loading="lazy"
          />
          <span class="card-badge-count">[ ${galleryCount} VISUALS ]</span>
        </div>
        <div class="card-content">
          <div class="card-meta">
            <span class="card-client">${client}</span>
            <span class="card-sector-tag">${sectorTag}</span>
          </div>
          <h3 class="card-title">${project.title}</h3>
          <div class="card-action">
            <span>VIEW CASE STUDY</span>
            <span aria-hidden="true">&rarr;</span>
          </div>
        </div>
      `;

      card.addEventListener('click', () => {
        openProjectModal(project.slug);
      });

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openProjectModal(project.slug);
        }
      });

      workGrid.appendChild(card);
    });
  }

  function renderSectorsSection() {
    const container = $('#sectors-list-wrapper');
    if (!container) return;

    const sectorCounts = {};
    state.projects.forEach((p) => {
      (p.sectors || []).forEach((s) => {
        sectorCounts[s] = (sectorCounts[s] || 0) + 1;
      });
    });

    const ul = document.createElement('ul');
    ul.className = 'sectors-list';

    Object.entries(sectorCounts).sort().forEach(([sector, count]) => {
      const li = document.createElement('li');
      li.className = 'sector-item';
      li.innerHTML = `
        <span class="sector-name">${sector}</span>
        <span class="sector-badge">[ ${count} PROJECTS ]</span>
      `;

      li.addEventListener('click', () => {
        setFilter(sector);
        const workSection = $('#work');
        if (workSection) {
          workSection.scrollIntoView({ behavior: 'smooth' });
        }
      });

      ul.appendChild(li);
    });

    container.innerHTML = '';
    container.appendChild(ul);

    // Update sector count stat
    const sectorNumEl = $('#stat-sectors-num');
    if (sectorNumEl) {
      sectorNumEl.textContent = Object.keys(sectorCounts).length;
    }
  }

  /* ==========================================================================
     PROJECT DETAIL MODAL & ROUTING
     ========================================================================== */

  function openProjectModal(slug) {
    const project = state.projects.find((p) => p.slug === slug);
    if (!project) return;

    state.currentModalProject = project;

    // Update URL hash without jumping if opened via click
    if (window.location.hash !== `#project/${slug}`) {
      history.pushState(null, '', `#project/${slug}`);
    }

    const modal = $('#project-modal');
    if (!modal) return;

    // Populate modal content
    const projectIndex = state.projects.findIndex((p) => p.slug === slug) + 1;
    const totalProjects = state.projects.length;

    $('#modal-pager-index').textContent = `PROJECT ${String(projectIndex).padStart(2, '0')} / ${totalProjects}`;
    $('#modal-client-badge').textContent = project.client || 'CLIENT';
    $('#modal-sector-badge').textContent = (project.sectors || []).join(' • ') || 'SPATIAL';
    $('#modal-year').textContent = project.year || 'EXPERTIAL';
    $('#modal-project-title').textContent = project.title;
    $('#modal-project-desc').textContent = project.description || '';

    // Render gallery images
    const galleryGrid = $('#modal-gallery-grid');
    galleryGrid.innerHTML = '';

    const gallery = project.gallery || [];
    state.currentLightboxGallery = gallery;

    gallery.forEach((imgSrc, idx) => {
      const item = document.createElement('div');
      item.className = 'gallery-item';
      item.setAttribute('tabindex', '0');
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', `View image ${idx + 1} of ${gallery.length}`);

      item.innerHTML = `
        <img
          src="${imgSrc}"
          alt="${project.title} gallery image ${idx + 1}"
          class="gallery-img"
          width="1200"
          height="750"
          loading="lazy"
        />
        <span class="gallery-item-index">${String(idx + 1).padStart(2, '0')} / ${String(gallery.length).padStart(2, '0')}</span>
      `;

      item.addEventListener('click', () => {
        openLightbox(idx);
      });

      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(idx);
        }
      });

      galleryGrid.appendChild(item);
    });

    // Setup Pager Nav Buttons
    const prevBtn = $('#modal-prev-btn');
    const nextBtn = $('#modal-next-btn');

    prevBtn.onclick = () => {
      const prevIdx = (projectIndex - 2 + totalProjects) % totalProjects;
      openProjectModal(state.projects[prevIdx].slug);
    };

    nextBtn.onclick = () => {
      const nextIdx = projectIndex % totalProjects;
      openProjectModal(state.projects[nextIdx].slug);
    };

    // Back button
    $('#modal-back-btn').onclick = closeProjectModal;

    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    // Focus top back button for accessibility
    $('#modal-back-btn').focus();
  }

  function closeProjectModal() {
    const modal = $('#project-modal');
    if (!modal) return;

    modal.hidden = true;
    document.body.style.overflow = '';
    state.currentModalProject = null;

    if (window.location.hash.startsWith('#project/')) {
      history.pushState(null, '', window.location.pathname + window.location.search);
    }
  }

  function handleInitialHash() {
    const hash = window.location.hash;
    if (hash.startsWith('#project/')) {
      const slug = hash.replace('#project/', '');
      openProjectModal(slug);
    }
  }

  function handleHashChange() {
    const hash = window.location.hash;
    if (hash.startsWith('#project/')) {
      const slug = hash.replace('#project/', '');
      openProjectModal(slug);
    } else if (state.currentModalProject) {
      closeProjectModal();
    }
  }

  /* ==========================================================================
     LIGHTBOX VIEWER
     ========================================================================== */

  function openLightbox(index) {
    state.currentLightboxIndex = index;
    const lightbox = $('#lightbox');
    if (!lightbox) return;

    updateLightboxImage();

    lightbox.hidden = false;

    // Lightbox Controls
    $('#lightbox-close-btn').onclick = closeLightbox;
    $('#lightbox-prev-btn').onclick = () => navigateLightbox(-1);
    $('#lightbox-next-btn').onclick = () => navigateLightbox(1);
  }

  function updateLightboxImage() {
    const gallery = state.currentLightboxGallery;
    if (!gallery || gallery.length === 0) return;

    const imgSrc = gallery[state.currentLightboxIndex];
    const lightboxImg = $('#lightbox-img');
    const counter = $('#lightbox-counter');

    if (lightboxImg) {
      lightboxImg.src = imgSrc;
      lightboxImg.alt = `Project view ${state.currentLightboxIndex + 1}`;
    }

    if (counter) {
      counter.textContent = `IMAGE ${String(state.currentLightboxIndex + 1).padStart(2, '0')} / ${String(gallery.length).padStart(2, '0')}`;
    }
  }

  function navigateLightbox(dir) {
    const total = state.currentLightboxGallery.length;
    if (total === 0) return;

    state.currentLightboxIndex = (state.currentLightboxIndex + dir + total) % total;
    updateLightboxImage();
  }

  function closeLightbox() {
    const lightbox = $('#lightbox');
    if (lightbox) {
      lightbox.hidden = true;
    }
  }

  /* ==========================================================================
     GLOBAL EVENT LISTENERS & UI HELPERS
     ========================================================================== */

  function setupHeaderScroll() {
    const header = $('#site-header');
    if (!header) return;

    window.addEventListener('scroll', () => {
      if (window.scrollY > 40) {
        header.style.backgroundColor = 'rgba(8, 9, 10, 0.95)';
      } else {
        header.style.backgroundColor = 'rgba(17, 19, 23, 0.75)';
      }
    });
  }

  function setupMobileMenu() {
    const toggle = $('#menu-toggle');
    const nav = $('#main-nav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    // Close mobile nav on click
    $$('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function setupBackToTop() {
    const btn = $('#back-to-top-btn');
    const logoHome = $('#logo-home');

    if (btn) {
      btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    if (logoHome) {
      logoHome.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        history.pushState(null, '', window.location.pathname);
      });
    }
  }

  function setupKeyboardListeners() {
    document.addEventListener('keydown', (e) => {
      const lightbox = $('#lightbox');
      const modal = $('#project-modal');

      if (lightbox && !lightbox.hidden) {
        if (e.key === 'Escape') {
          closeLightbox();
        } else if (e.key === 'ArrowLeft') {
          navigateLightbox(-1);
        } else if (e.key === 'ArrowRight') {
          navigateLightbox(1);
        }
      } else if (modal && !modal.hidden) {
        if (e.key === 'Escape') {
          closeProjectModal();
        }
      }
    });
  }
})();
