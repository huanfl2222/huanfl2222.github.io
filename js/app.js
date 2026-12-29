/**
 * 双栏卷轴个人主页交互与渲染引擎
 * - 完整双语切换（同步 html[lang]、title、meta description、aria-label 与全部内容）
 * - 左侧目录实时滚动联动（ScrollSpy）
 * - 邮箱静默复制轻提示（零布局抖动、不强制弹起邮件客户端）
 * - 论文摘要与 BibTeX 展开与一键复制
 */

(function () {
  'use strict';

  const DATA = window.SITE_CONTENT;
  if (!DATA) return;

  const STORAGE_KEY = 'editorial-homepage-lang';
  let currentLang = getInitialLang();
  let toastTimer = null;

  const els = {
    skipLink: document.getElementById('skip-link'),
    brandMark: document.getElementById('brand-mark'),
    brandText: document.getElementById('brand-text'),
    locationTag: document.getElementById('location-tag'),
    seasonToggle: document.getElementById('season-toggle'),
    seasonLabel: document.getElementById('season-label'),
    feedToggle: document.getElementById('feed-toggle'),
    feedLabel: document.getElementById('feed-label'),
    koiRestoreBtn: document.getElementById('koi-restore-btn'),
    langButtons: document.querySelectorAll('.lang-opt'),
    rail: document.getElementById('profile-rail'),
    avatar: document.getElementById('avatar-img'),
    heroName: document.getElementById('hero-name'),
    nameSeal: document.getElementById('name-seal'),
    heroSubname: document.getElementById('hero-subname'),
    heroRole: document.getElementById('hero-role'),
    interests: document.getElementById('interest-tags'),
    tocNav: document.getElementById('toc-nav'),
    tocLinks: document.querySelectorAll('.toc-link'),
    contactGrid: document.getElementById('contact-grid'),
    copyToast: document.getElementById('copy-toast'),
    headingAbout: document.getElementById('heading-about'),
    aboutContent: document.getElementById('about-content'),
    headingPubs: document.getElementById('heading-publications'),
    pubList: document.getElementById('pub-list'),
    headingEdu: document.getElementById('heading-education'),
    eduList: document.getElementById('edu-list'),
    headingHonors: document.getElementById('heading-honors'),
    honorsList: document.getElementById('honors-list'),
    footerNote: document.getElementById('footer-note'),
    backToTop: document.getElementById('back-to-top'),
    metaDesc: document.querySelector('meta[name="description"]')
  };

  function getInitialLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (_) {
      // 忽略存储受限环境
    }
    return 'zh';
  }

  function saveLang(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (_) {
      // 忽略
    }
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // 回退
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (_) {
      return false;
    }
  }

  function showToast(msg) {
    if (!els.copyToast) return;
    clearTimeout(toastTimer);
    els.copyToast.textContent = msg;
    els.copyToast.classList.add('is-visible');
    toastTimer = setTimeout(() => {
      els.copyToast.classList.remove('is-visible');
    }, 2800);
  }

  function renderContacts(t) {
    if (!els.contactGrid) return;
    els.contactGrid.innerHTML = '';

    t.contacts.forEach((item) => {
      const a = document.createElement('a');
      a.className = 'contact-item' + (item.type === 'email' ? ' email-link' : '');
      a.appendChild(el('span', 'contact-label', item.label));
      a.appendChild(el('span', 'contact-hint', item.hint));

      if (item.type === 'email') {
        a.href = 'mailto:' + DATA.email;
        a.setAttribute('data-email', DATA.email);
        a.addEventListener('click', async (e) => {
          e.preventDefault();
          const ok = await copyText(DATA.email);
          showToast((ok ? t.copiedPrefix : t.copyFailed) + DATA.email);
        });
      } else {
        a.href = item.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }

      els.contactGrid.appendChild(a);
    });
  }

  function renderAbout(t) {
    if (!els.aboutContent) return;
    els.aboutContent.innerHTML = '';

    els.aboutContent.appendChild(el('p', 'about-lead', t.about.lead));
    els.aboutContent.appendChild(el('p', 'about-body', t.about.body));

    const grid = el('div', 'focus-grid');
    t.about.focuses.forEach((f) => {
      const box = el('div', 'focus-item');
      box.appendChild(el('h3', null, f.title));
      box.appendChild(el('p', null, f.desc));
      grid.appendChild(box);
    });
    els.aboutContent.appendChild(grid);
  }

  function renderPublications(t) {
    if (!els.pubList) return;
    els.pubList.innerHTML = '';

    t.publications.forEach((pub) => {
      const card = el('article', 'pub-card paper-surface');

      const metaRow = el('div', 'pub-meta-row');
      metaRow.appendChild(el('span', 'mono-badge', pub.year));
      if (pub.venueShort) {
        metaRow.appendChild(el('span', 'venue-pill', pub.venueShort));
      }
      card.appendChild(metaRow);

      const h3 = el('h3', 'pub-title');
      const a = document.createElement('a');
      a.href = pub.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.appendChild(document.createTextNode(pub.title));
      const arrow = el('span', 'ext-arrow', '↗');
      arrow.setAttribute('aria-hidden', 'true');
      a.appendChild(arrow);
      h3.appendChild(a);
      card.appendChild(h3);

      const pAuthors = el('p', 'pub-authors');
      pub.authors.forEach((au, idx) => {
        if (idx > 0) pAuthors.appendChild(document.createTextNode(', '));
        pAuthors.appendChild(au.self ? el('strong', null, au.name) : document.createTextNode(au.name));
      });
      card.appendChild(pAuthors);

      const pVenue = el('p', 'pub-venue');
      pVenue.appendChild(el('em', null, pub.venueName));
      if (pub.venueRest) {
        pVenue.appendChild(document.createTextNode(pub.venueRest));
      }
      card.appendChild(pVenue);

      if (pub.abstract || pub.bibtex || (pub.links && pub.links.length)) {
        const footer = el('div', 'pub-footer');
        const details = el('details', 'pub-details');

        const summary = el('summary', 'pub-summary');
        summary.appendChild(el('span', 'summary-plus', '+'));
        summary.appendChild(el('span', null, t.detailsToggle));
        details.appendChild(summary);

        const body = el('div', 'details-body');
        if (pub.abstract) {
          body.appendChild(el('p', 'abstract-text', pub.abstract));
        }

        const actions = el('div', 'pub-actions');
        if (Array.isArray(pub.links)) {
          pub.links.forEach((lk) => {
            const link = el('a', 'pub-action-link', lk.label);
            link.href = lk.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            actions.appendChild(link);
          });
        }

        if (pub.bibtex) {
          const btn = el('button', 'bibtex-btn', t.bibtexCopy);
          btn.type = 'button';
          let timer = null;
          btn.addEventListener('click', async () => {
            const ok = await copyText(pub.bibtex);
            if (ok) {
              clearTimeout(timer);
              btn.textContent = t.bibtexCopied;
              timer = setTimeout(() => {
                btn.textContent = t.bibtexCopy;
              }, 2200);
            }
          });
          actions.appendChild(btn);
        }

        body.appendChild(actions);

        if (pub.bibtex) {
          body.appendChild(el('pre', 'bibtex-code', pub.bibtex));
        }

        details.appendChild(body);
        footer.appendChild(details);
        card.appendChild(footer);
      }

      els.pubList.appendChild(card);
    });
  }

  function renderEducation(t) {
    if (!els.eduList) return;
    els.eduList.innerHTML = '';

    t.education.forEach((edu) => {
      const li = el('li', 'timeline-item' + (edu.current ? ' is-current' : ''));
      const dot = el('span', 'timeline-dot');
      dot.setAttribute('aria-hidden', 'true');
      li.appendChild(dot);

      const card = el('div', 'timeline-card paper-surface');
      const top = el('div', 'timeline-top');
      top.appendChild(el('h3', null, edu.school));
      top.appendChild(el('span', 'mono-time', edu.time));
      card.appendChild(top);

      card.appendChild(el('p', 'timeline-degree', edu.degree));
      if (edu.note) {
        card.appendChild(el('p', 'timeline-note', edu.note));
      }

      li.appendChild(card);
      els.eduList.appendChild(li);
    });
  }

  function renderHonors(t) {
    if (!els.honorsList) return;
    els.honorsList.innerHTML = '';

    t.honors.forEach((h) => {
      const card = el('article', 'honor-card paper-surface');
      card.appendChild(el('span', 'mono-badge', h.year));
      card.appendChild(el('h3', null, h.title));
      card.appendChild(el('p', null, h.org));
      els.honorsList.appendChild(card);
    });
  }

  function render(lang) {
    const t = DATA[lang] || DATA.zh;
    currentLang = lang;

    document.documentElement.lang = t.langAttr;
    document.title = t.title;
    if (els.metaDesc) els.metaDesc.setAttribute('content', t.description);

    if (els.skipLink) els.skipLink.textContent = t.skipToContent;
    if (els.brandText) els.brandText.textContent = t.brandText;
    if (els.locationTag) els.locationTag.textContent = t.locationTag;
    if (els.rail) els.rail.setAttribute('aria-label', t.railAriaLabel);
    if (els.tocNav) els.tocNav.setAttribute('aria-label', t.tocAriaLabel);
    if (els.avatar) els.avatar.alt = t.avatarAlt;
    if (els.heroName) els.heroName.textContent = t.name;
    if (els.nameSeal) els.nameSeal.textContent = t.seal;
    if (els.heroSubname) els.heroSubname.textContent = t.subname;
    if (els.heroRole) els.heroRole.textContent = t.role;

    if (els.interests) {
      els.interests.setAttribute('aria-label', t.interestsAriaLabel);
      els.interests.innerHTML = '';
      t.interests.forEach((tag) => {
        els.interests.appendChild(el('li', null, tag));
      });
    }

    els.tocLinks.forEach((link) => {
      const key = link.getAttribute('data-section');
      const lbl = link.querySelector('.toc-label');
      if (key && lbl && t.chapters[key]) {
        lbl.textContent = t.chapters[key];
      }
    });

    els.langButtons.forEach((btn) => {
      const isActive = btn.getAttribute('data-lang') === lang;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    if (els.headingAbout) els.headingAbout.textContent = t.chapters.about;
    if (els.headingPubs) els.headingPubs.textContent = t.chapters.publications;
    if (els.headingEdu) els.headingEdu.textContent = t.chapters.education;
    if (els.headingHonors) els.headingHonors.textContent = t.chapters.honors;
    if (els.footerNote) els.footerNote.textContent = t.footerNote;
    if (els.backToTop) els.backToTop.textContent = t.backToTop;
    if (els.feedLabel && t.feedButton) els.feedLabel.textContent = t.feedButton;
    if (els.feedToggle && t.feedButtonTitle) els.feedToggle.title = t.feedButtonTitle;
    if (els.koiRestoreBtn && t.restoreText) els.koiRestoreBtn.textContent = t.restoreText;
    updateSeasonUI(t);

    if (els.copyToast) els.copyToast.classList.remove('is-visible');

    renderContacts(t);
    renderAbout(t);
    renderPublications(t);
    renderEducation(t);
    renderHonors(t);

    window.dispatchEvent(new CustomEvent('site:langchange', { detail: { lang } }));
  }

  /**
   * 左侧目录 ScrollSpy：随页面阅读位置自动高亮当前章节
   */
  function setupScrollSpy() {
    const ids = ['about', 'publications', 'education', 'honors'];
    const sections = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!sections.length) return;

    function setActive(id) {
      els.tocLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('data-section') === id);
      });
    }

    function onScroll() {
      const scrollPos = window.scrollY + 180;
      const atBottom = (window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 24);
      if (atBottom) {
        setActive(ids[ids.length - 1]);
        return;
      }

      let current = ids[0];
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= scrollPos) {
          current = sections[i].id;
        }
      }
      setActive(current);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  els.langButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-lang');
      if (next && next !== currentLang) {
        saveLang(next);
        render(next);
      }
    });
  });

  function scrollToPageTop(e) {
    e.preventDefault();
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  if (els.backToTop) {
    els.backToTop.addEventListener('click', scrollToPageTop);
  }
  if (els.brandMark) {
    els.brandMark.addEventListener('click', scrollToPageTop);
  }

  function updateSeasonUI(dict) {
    const t = dict || DATA[currentLang] || DATA.zh;
    if (!t.seasons || !els.seasonToggle || !els.seasonLabel) return;
    const sys = window.SeasonSystem;
    const season = sys ? sys.getSeason() : (document.documentElement.getAttribute('data-season') || 'winter');
    const auto = sys ? sys.isAuto() : true;
    const info = t.seasons[season] || t.seasons.winter;

    els.seasonLabel.textContent = info.label;
    if (els.locationTag && info.mood) {
      els.locationTag.textContent = info.mood;
    }
    const tipTpl = auto ? t.seasons.autoTip : t.seasons.manualTip;
    const tip = tipTpl.replace('{mood}', info.mood);
    els.seasonToggle.title = tip;
    els.seasonToggle.setAttribute('aria-label', tip);
  }

  window.addEventListener('site:seasonchange', () => {
    updateSeasonUI();
  });

  render(currentLang);
  setupScrollSpy();
})();
