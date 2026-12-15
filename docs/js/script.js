/* ===== The AI King — Main Script ===== */

(function () {
  'use strict';

  // 当前 Reasonix 编译器已安装的 Skill（对应 skills.json 的 id）
  const REASONIX_INSTALLED_IDS = new Set([5, 9, 11, 20, 21, 22, 23, 24, 36, 84, 100]);
  const INSTALLED_CAT = 'installed';
  const SKILLS_CAT = 'skills';   // 纯技能（不含插件）
  const PLUGINS_CAT = 'plugins'; // 插件（当前即 DeepSeek Harness 插件）
  const DSH_CAT = 'dsh';         // 插件对应的数据分类 id
  const LSP_CAT = 'lsp';

  // ---- i18n ----
  const CAT_EN = {
    basic: 'Skills & Meta',
    agent: 'Agent Intelligence',
    dev: 'Development',
    frontend: 'Frontend & Design',
    content: 'Content Creation',
    document: 'Documents',
    video: 'Video Production',
    business: 'Business & Finance',
    integration: 'Integrations',
    search: 'Search & Browsing',
    scrape: 'Scraping',
    automation: 'Terminal & Automation',
    life: 'Life & Media',
    dsh: 'DeepSeek Harness Plugins',
  };

  const I18N = {
    zh: {
      pageTitle: 'The AI King — AI Agent Skill / 插件 / LSP 索引',
      headline: '技能库',
      subtitle: '精选 AI Agent 技能、插件与语言服务器，一键生成安装指令。',
      meta: ['技能', '插件', 'LSP', '分类'],
      filterKicker: '资源分类',
      searchPlaceholder: '搜索技能名称、描述或作者…',
      searchLsp: '搜索语言服务器、语言或描述…',
      dark: '切换到深色模式',
      light: '切换到浅色模式',
      close: '关闭',
      filterAria: '技能分类筛选',
      skillsOnly: '技能',
      pluginsOnly: '插件',
      reasonix: 'Reasonix 推荐',
      lspFilter: '语言服务器 LSP',
      selectedLabel: '已选',
      itemUnit: '项',
      selectAll: '全选',
      deselectAll: '取消全选',
      generate: '生成安装指令',
      clear: '清除选择',
      outputTitle: '安装指令',
      outputHint: '将下方内容直接提供给 AI Agent：',
      copy: '复制到剪贴板',
      footer: '由 <a href="https://github.com/phoenixlucky/theAIKing" target="_blank">theAIKing</a> 项目维护 · 欢迎提交 Issue 和 PR',
      empty: '没有匹配的内容',
      loadError: '加载数据失败：{msg}。请确保通过本地服务器访问（如 Live Server）。',
      toastCopied: '已复制 {text}',
      toastCopyFail: '复制失败，请手动复制',
      toastPickFirst: '请先勾选至少一项',
      toastClipboard: '已复制到剪贴板',
      toastCleared: '已清除所有选择',
      updated: '更新于',
      copyPkg: '复制',
      pick: '精选',
      rating: '推荐程度 {n}/5',
      genIntro: '请依次阅读并安装以下内容。\n具体项目\n\n',
      genGroup: '【{cat}】\n',
      genRepo: '   地址：{url}',
      genSep: '，',
      genStars: '（{stars}）',
      genLspGroup: '【语言服务器（LSP）】\n',
      genOutro: '请根据上面每一项的「安装指令」完成安装，如果存在，则覆盖安装。\n',
    },
    en: {
      pageTitle: 'The AI King — AI Agent Skills, Plugins & LSP Index',
      headline: 'Library',
      subtitle: 'Choose skills, plugins and language servers to create an install prompt.',
      meta: ['Skills', 'Plugins', 'LSPs', 'Categories'],
      filterKicker: 'Categories',
      searchPlaceholder: 'Search skills and plugins…',
      searchLsp: 'Search language servers or languages…',
      dark: 'Use dark theme',
      light: 'Use light theme',
      close: 'Close',
      filterAria: 'Filter by category',
      skillsOnly: 'Skills',
      pluginsOnly: 'Plugins',
      reasonix: 'Reasonix picks',
      lspFilter: 'Language servers',
      selectedLabel: 'Selected',
      itemUnit: 'items',
      selectAll: 'Select all',
      deselectAll: 'Deselect all',
      generate: 'Generate prompt',
      clear: 'Clear',
      outputTitle: 'Install prompt',
      outputHint: 'Paste the text below into your AI agent:',
      copy: 'Copy to clipboard',
      footer: 'Maintained by <a href="https://github.com/phoenixlucky/theAIKing" target="_blank">theAIKing</a> · Issues and PRs welcome',
      empty: 'Nothing matches',
      loadError: 'Failed to load data: {msg}. Serve the site over HTTP (e.g. Live Server).',
      toastCopied: 'Copied {text}',
      toastCopyFail: 'Copy failed — copy the text manually.',
      toastPickFirst: 'Select at least one item first.',
      toastClipboard: 'Copied to clipboard',
      toastCleared: 'Selection cleared',
      updated: 'Updated',
      copyPkg: 'Copy',
      pick: 'Pick',
      rating: 'Recommendation {n}/5',
      genIntro: 'Please read and install the following items in order.\nItems\n\n',
      genGroup: '[{cat}]\n',
      genRepo: '   URL: {url}',
      genSep: ', ',
      genStars: ' ({stars})',
      genLspGroup: '[Language servers (LSP)]\n',
      genOutro: 'Follow the install instructions for each item above. If already installed, overwrite it.\n',
    },
  };

  let lang = 'zh';
  try {
    if (localStorage.getItem('aiking-lang') === 'en') lang = 'en';
  } catch {}

  const t = (key, vars) => {
    const s = (I18N[lang] && I18N[lang][key]) || I18N.zh[key] || key;
    return vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '')) : s;
  };

  const catLabel = (cat) => (lang === 'en' && cat && CAT_EN[cat.id]) ? CAT_EN[cat.id] : (cat ? cat.name : '');

  // ---- State ----
  let data = null;            // { total, categories, skills }
  let lspData = null;         // { total, items }
  const selected = new Set(); // 's<id>' / 'l<id>'
  let currentCat = SKILLS_CAT;

  const keyOf = (type, id) => `${type}${id}`;

  // ---- DOM refs ----
  const $ = (s) => document.querySelector(s);

  const filterBar    = $('#filterBar');
  const searchInput  = $('#searchInput');
  const skillsGrid   = $('#skillsGrid');
  const metaLine     = $('#metaLine');
  const subtitleEl   = $('#subtitle');
  const filterKicker = $('#filterKicker');
  const selectedLabel = $('#selectedLabel');
  const itemUnit     = $('#itemUnit');
  const selectedCount = $('#selectedCount');
  const generateBtn  = $('#generateBtn');
  const selectAllBtn = $('#selectAllBtn');
  const clearBtn     = $('#clearBtn');
  const outputSection = $('#outputSection');
  const outputTitle  = $('#outputTitle');
  const outputHint   = $('#outputHint');
  const outputText   = $('#outputText');
  const copyBtn      = $('#copyBtn');
  const footerText   = $('#footerText');
  const langToggle   = $('#langToggle');
  const toast        = $('#toast');

  let toastTimer = null;

  // ---- Toast ----
  function showToast(msg) {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
  }

  // ---- Copy text ----
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(t('toastCopied', { text }));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
      showToast(ok ? t('toastCopied', { text }) : t('toastCopyFail'));
    }
  }

  // ---- Load data ----
  async function loadData() {
    try {
      const [skillsResp, lspResp] = await Promise.all([
        fetch('data/skills.json?v=ccfc9aca'),
        fetch('data/lsp.json?v=1'),
      ]);
      if (!skillsResp.ok) throw new Error(`HTTP ${skillsResp.status}`);
      if (!lspResp.ok) throw new Error(`HTTP ${lspResp.status}`);
      data = await skillsResp.json();
      lspData = await lspResp.json();
    } catch (e) {
      skillsGrid.innerHTML = `<div class="empty-state"><div class="empty-icon">!</div><p>${t('loadError', { msg: e.message })}</p></div>`;
      throw e;
    }
  }

  const paths = {
    github: 'M12 .7a11.6 11.6 0 0 0-3.66 22.6c.58.1.79-.25.79-.56v-2.16c-3.22.7-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.73.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.72 1.27 3.38.97.1-.75.4-1.27.74-1.56-2.57-.29-5.28-1.29-5.28-5.73 0-1.26.45-2.3 1.19-3.11-.12-.3-.52-1.48.11-3.07 0 0 .97-.31 3.19 1.19a11 11 0 0 1 5.8 0c2.21-1.5 3.18-1.19 3.18-1.19.64 1.59.24 2.77.12 3.07a4.5 4.5 0 0 1 1.19 3.11c0 4.45-2.72 5.43-5.3 5.72.42.36.79 1.07.79 2.16v3.18c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z',
    arrow: 'M6 18 18 6M6 6h12v12',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
    moon: 'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
    sun: 'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
    categories: 'M3 6h18M3 12h18M3 18h18',
    terminal: 'm4 5 7 7-7 7m9-1h7',
    close: 'M6 6l12 12M6 18 18 6',
    copy: 'M9 9h12v12H9ZM15 6V3H3v12h3',
    down: 'm6 9 6 6 6-6',
    check: 'm5 12 5 5 9-10',
    crown: 'm2 6 5 5 5-8 5 8 5-5-2 12H4ZM4 20h16v2H4Z',
    star: 'm12 1 3.2 7 7.6 1-5.6 5.3 1.5 7.7-6.7-3.8L5.3 22l1.5-7.7L1.2 9l7.6-1Z',
    all: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
    installed: 'M14 2 3 14h8l-1 8 11-12h-8Z',
    lsp: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM6 9l3 3-3 3m6 0h5',
    basic: 'm12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5',
    agent: 'M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2ZM12 7V3m-1 0h2M8 12v3m8-3v3M1 12v3m22-3v3',
    dev: 'm7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
    frontend: 'M12 22A10 10 0 1 1 22 12q0 4-4 4h-3q-2 0-1 2t-2 4ZM6 12h.4M9 7h.4M15 7h.4M18 11h.4',
    content: 'M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM15 5l4 4',
    document: 'M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6m-6 5h6',
    video: 'M2 5h14v14H2Zm14 5 6-4v12l-6-4',
    business: 'M4 20V10h3v10ZM11 20V4h3v16ZM18 20v-7h3v7Z',
    integration: 'M8 14H7A5 5 0 0 1 7 4h3m4 16h3a5 5 0 1 0 0-10h-1M8 16l8-8',
    scrape: 'M3 6a9 4 0 1 1 18 0 9 4 0 1 1-18 0ZM3 6v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0',
    life: 'M12 21 3.5 12C-2 5 7 0 12 6c5-6 14-1 8.5 6Z',
    dsh: 'M3 4h6a3 3 0 1 1 6 0h5v6a3 3 0 1 0 0 6v5h-6a3 3 0 1 0-6 0H3v-6a3 3 0 1 0 0-6Z',
    chart: 'M4 20v-5m5 5V10m5 10v-7m5 7V6M3 10l6-6 5 4 6-6',
    scroll: 'M6 17V5a3 3 0 0 1 6 0v1h10V5q0-3-3-3H9m10 4v13a3 3 0 0 1-6 0v-2H2v2q0 3 3 3h11M10 10h5m-5 3h4',
    trend: 'M3 18 10 11l4 4 8-9M15 6h7v7',
  };
  paths.automation = paths.lsp;
  paths.skills = paths.basic;
  paths.plugins = paths.dsh;
  function icon(name) {
    const solid = ['github', 'crown', 'star'].includes(name);
    return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${solid ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${solid ? 0 : 1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] || paths.basic}"/></svg>`;
  }
  document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

  // A visual identity for each original pick, with category defaults for new entries.
  const picks = {
    9: ['installed', 'purple'], 10: ['chart', 'blue'], 11: ['scroll', 'orange'],
    12: ['moon', 'indigo'], 13: ['trend', 'green'], 86: ['life', 'pink'],
    144: ['frontend', 'pink'], 165: ['integration', 'blue'], 166: ['sun', 'orange'],
    172: ['agent', 'indigo'], 173: ['dsh', 'green'], 178: ['document', 'purple'],
    185: ['basic', 'green'],
  };

  const themeToggle = $('#themeToggle');
  const filterToggle = $('#filterToggle');
  function applyTheme(dark) {
    document.documentElement.classList.toggle('dark', dark);
    themeToggle.innerHTML = icon(dark ? 'sun' : 'moon');
    themeToggle.title = t(dark ? 'light' : 'dark');
    themeToggle.setAttribute('aria-label', themeToggle.title);
  }
  let dark = false;
  try { dark = localStorage.getItem('aiking-theme') === 'dark'; } catch {}
  themeToggle.addEventListener('click', () => {
    dark = !dark;
    applyTheme(dark);
    try { localStorage.setItem('aiking-theme', dark ? 'dark' : 'light'); } catch {}
  });

  function repoLabel(url) {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  }

  // ---- Static texts ----
  function applyStatic() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('pageTitle');
    subtitleEl.textContent = t('subtitle');
    filterKicker.textContent = t('filterKicker');
    $('#headline').textContent = t('headline');
    applyTheme(dark);
    for (const [button, key] of [[clearBtn, 'clear'], [$('#closeBtn'), 'close']]) {
      button.title = t(key);
      button.setAttribute('aria-label', t(key));
    }
    filterBar.setAttribute('aria-label', t('filterAria'));
    selectedLabel.textContent = t('selectedLabel');
    itemUnit.textContent = t('itemUnit');
    generateBtn.lastElementChild.textContent = t('generate');
    outputTitle.textContent = t('outputTitle');
    outputHint.textContent = t('outputHint');
    copyBtn.lastElementChild.textContent = t('copy');
    footerText.innerHTML = t('footer');
    langToggle.lastElementChild.textContent = lang === 'zh' ? 'EN' : '中文';
    langToggle.title = lang === 'zh' ? 'Switch to English' : '切换到中文';
    langToggle.setAttribute('aria-label', langToggle.title);
  }

  // ---- Render filters ----
  function renderFilters() {
    const counts = {};
    for (const s of data.skills) counts[s.cat] = (counts[s.cat] ?? 0) + 1;
    const installedCount = data.skills.filter(s => REASONIX_INSTALLED_IDS.has(s.id)).length;
    const cats = data.categories.filter(c => counts[c.id]);

    const pluginCount = data.skills.filter(s => s.cat === 'dsh').length;
    const skillCount = data.total - pluginCount;

    metaLine.innerHTML = ['basic', 'dsh', 'lsp', 'all'].map((name, i) =>
      `<span>${icon(name)}<b>${[skillCount, pluginCount, lspData.total, cats.length][i]}</b> ${t('meta')[i]}</span>`
    ).join('');

    function filter(id, label, count) {
      const active = currentCat === id;
      return `<button class="filter-btn${active ? ' active' : ''}" data-cat="${id}" aria-pressed="${active}">
        ${icon(id)}<span>${label}</span><span class="filter-count">${count}</span>
      </button>`;
    }
    filterBar.innerHTML = filter(SKILLS_CAT, t('skillsOnly'), skillCount)
      + filter(PLUGINS_CAT, t('pluginsOnly'), pluginCount)
      + filter(INSTALLED_CAT, t('reasonix'), installedCount)
      + filter(LSP_CAT, t('lspFilter'), lspData.total)
      + '<hr>'
      + cats.filter(c => c.id !== DSH_CAT).map(c => filter(c.id, catLabel(c), counts[c.id])).join('');
  }

  // ---- Visible items for the current filter + search ----
  function getVisible() {
    const keyword = searchInput.value.trim().toLowerCase();

    if (currentCat === LSP_CAT) {
      const items = lspData.items.filter(i =>
        !keyword ||
        i.lsp.toLowerCase().includes(keyword) ||
        i.lang.toLowerCase().includes(keyword) ||
        i.desc.toLowerCase().includes(keyword) ||
        i.category.toLowerCase().includes(keyword)
      );
      return { type: 'lsp', items };
    }

    let skills = data.skills;
    if (currentCat === INSTALLED_CAT) {
      skills = skills.filter(s => REASONIX_INSTALLED_IDS.has(s.id));
    } else if (currentCat === PLUGINS_CAT) {
      skills = skills.filter(s => s.cat === DSH_CAT);
    } else if (currentCat === SKILLS_CAT) {
      skills = skills.filter(s => s.cat !== DSH_CAT);
    } else {
      skills = skills.filter(s => s.cat === currentCat);
    }
    if (keyword) {
      skills = skills.filter(s =>
        s.name.toLowerCase().includes(keyword) ||
        (s.desc || '').toLowerCase().includes(keyword) ||
        (s.source || '').toLowerCase().includes(keyword)
      );
    }
    // 本站原创条目置顶，其余按 id
    const isOwnSkill = (s) => s.source === 'phoenixlucky';
    skills = [...skills].sort((a, b) => (isOwnSkill(b) - isOwnSkill(a)) || (a.id - b.id));
    return { type: 'skill', items: skills };
  }

  function visibleKeys(visible) {
    const prefix = visible.type === 'lsp' ? 'l' : 's';
    return visible.items.map(item => keyOf(prefix, item.id));
  }

  // ---- Render cards ----
  function renderGrid() {
    filterToggle.innerHTML = filterBar.querySelector('.active').innerHTML + icon('down');
    searchInput.placeholder = t(currentCat === LSP_CAT ? 'searchLsp' : 'searchPlaceholder');
    searchInput.setAttribute('aria-label', searchInput.placeholder);
    const visible = getVisible();
    const keys = visibleKeys(visible);

    if (visible.items.length === 0) {
      skillsGrid.innerHTML = `<div class="empty-state"><div class="empty-icon">${icon('search')}</div><p>${t('empty')}</p></div>`;
      updateSelectAllBtn(keys);
      updateStats();
      return;
    }

    skillsGrid.innerHTML = visible.type === 'lsp'
      ? renderLspCards(visible.items)
      : renderSkillCards(visible.items);

    updateSelectAllBtn(keys);
    updateStats();
  }


  function cardHeader(key, name, symbol, tone, badges) {
    return `<div class="skill-header">
      <span class="skill-icon ${tone}">${icon(symbol)}</span>
      ${badges}
      <button class="skill-check" aria-labelledby="name-${key}" aria-pressed="${selected.has(key)}">${icon('check')}</button>
    </div><h3 id="name-${key}">${name}</h3>`;
  }

  function sourceLink(url, source, updated = '') {
    const date = updated ? `${t('updated')} ${updated}` : '';
    if (!url || url.startsWith('搜索')) return `<span title="${date}">${source}</span>`;
    const github = repoLabel(url) === 'github.com';
    return `<a class="skill-repo" target="_blank" rel="noopener" href="${url}" title="${url} ${date}">
      ${github ? icon('github') : ''}<span>${source}</span>${icon('arrow')}
    </a>`;
  }

  function renderSkillCards(skills) {
    const catMap = Object.fromEntries(data.categories.map(c => [c.id, c]));
    return skills.map(s => {
      const key = keyOf('s', s.id);
      const isOwn = s.source === 'phoenixlucky';
      const [symbol, tone] = (isOwn && picks[s.id]) || [s.cat, ''];
      const pick = isOwn ? `<span class="skill-badge" title="${t('pick')} · The AI King">${icon('crown')}${t('pick')}</span>` : '';
      const stars = s.stars ? `<span class="skill-stars">${icon('star')}${s.stars.replace('⭐', '').trim()}</span>` : '';
      const version = s.ver ? `<span class="skill-ver" title="${s.verKind} · ${s.verDate || ''}">${s.ver}</span>` : '';
      const npm = s.npm ? `<div class="skill-npm"><code>${s.npm}</code><button data-npm="${s.npm}" title="${t('copyPkg')} npm" aria-label="${t('copyPkg')} npm">${icon('copy')}</button></div>` : '';
      return `<article class="skill-card${selected.has(key) ? ' selected' : ''}" data-key="${key}" style="--cat:${catMap[s.cat]?.color || '#6449dd'}">
        ${cardHeader(key, s.name, symbol, tone, pick + stars + version)}
        <p class="skill-desc">${s.desc}</p>
        ${npm}
        <div class="card-footer">
          <span class="skill-cat">${catLabel(catMap[s.cat])}</span>
          ${sourceLink(s.repo, s.source, s.updated)}
        </div>
      </article>`;
    }).join('');
  }

  function renderLspCards(items) {
    return items.map(item => {
      const key = keyOf('l', item.id);
      const rating = `<span class="skill-stars" title="${t('rating', { n: item.rating })}">${icon('star')}${item.rating}/5</span>`;
      return `<article class="skill-card${selected.has(key) ? ' selected' : ''}" data-key="${key}" style="--cat:#0e7490">
        ${cardHeader(key, item.lsp, 'lsp', 'blue', rating + item.category)}
        <p class="skill-desc">${item.desc}</p>
        <code class="lsp-install">$ ${item.install}</code>
        <div class="card-footer"><span class="skill-cat">${item.lang}</span>${sourceLink(item.repo, repoLabel(item.repo))}</div>
      </article>`;
    }).join('');
  }

  // ---- Toggle one card ----
  function toggleKey(key) {
    if (selected.has(key)) selected.delete(key);
    else selected.add(key);

    const card = skillsGrid.querySelector(`.skill-card[data-key="${key}"]`);
    if (card) {
      card.classList.toggle('selected');
      card.querySelector('.skill-check').setAttribute('aria-pressed', selected.has(key));
    }
    updateStats();
    updateSelectAllBtn(visibleKeys(getVisible()));
  }

  // ---- Stats ----
  function updateStats() {
    const n = selected.size;
    selectedCount.textContent = n;
    clearBtn.hidden = !n;
    itemUnit.textContent = lang === 'en' ? (n === 1 ? 'item' : 'items') : t('itemUnit');
  }

  function updateSelectAllBtn(keys) {
    const allSelected = keys.length > 0 && keys.every(k => selected.has(k));
    selectAllBtn.disabled = !keys.length;
    selectAllBtn.setAttribute('aria-pressed', allSelected);
    selectAllBtn.innerHTML = `<span>${icon('check')}</span>${t(allSelected ? 'deselectAll' : 'selectAll')}`;
  }

  // ---- Generate install instructions ----
  function generateInstructions() {
    if (selected.size === 0) {
      showToast(t('toastPickFirst'));
      return;
    }

    const skillIds = [...selected]
      .filter(k => k.startsWith('s'))
      .map(k => Number(k.slice(1)))
      .sort((a, b) => a - b);
    const lspIds = [...selected]
      .filter(k => k.startsWith('l'))
      .map(k => Number(k.slice(1)))
      .sort((a, b) => a - b);

    const skills = skillIds.map(id => data.skills.find(s => s.id === id)).filter(Boolean);
    const lspItems = lspIds.map(id => lspData.items.find(i => i.id === id)).filter(Boolean);

    let text = t('genIntro');

    if (skills.length) {
      const catMap = {};
      for (const c of data.categories) catMap[c.id] = c;

      const groups = {};
      for (const s of skills) {
        const cat = catMap[s.cat];
        const catName = cat ? catLabel(cat) : s.cat;
        if (!groups[catName]) groups[catName] = [];
        groups[catName].push(s);
      }

      for (const [catName, items] of Object.entries(groups)) {
        text += t('genGroup', { cat: catName });
        for (const s of items) {
          const star = s.stars ? t('genStars', { stars: s.stars }) : '';
          const repo = s.repo && !s.repo.startsWith('搜索') ? `\n${t('genRepo', { url: s.repo })}` : '';
          text += `${s.name} — ${s.source}${star}${t('genSep')}${s.desc}${repo}\n`;
        }
        text += '\n';
      }
    }

    if (lspItems.length) {
      text += t('genLspGroup');
      for (const i of lspItems) {
        text += `${i.lsp} — ${i.lang} (${t('rating', { n: i.rating })}${t('genSep')}${i.category})\n`;
        text += `   ${i.desc}\n   ${i.install}\n   ${i.repo}\n`;
      }
      text += '\n';
    }

    text += t('genOutro');

    outputText.value = text;
    $('#copyStatus').textContent = '';
    outputSection.showModal();
  }

  async function copyOutput() {
    let ok = false;
    try {
      await navigator.clipboard.writeText(outputText.value);
      ok = true;
    } catch {
      outputText.select();
      try { ok = document.execCommand('copy'); } catch {}
    }
    $('#copyStatus').textContent = t(ok ? 'toastClipboard' : 'toastCopyFail');
  }

  // ---- Select All / Deselect All ----
  function toggleSelectAll() {
    const keys = visibleKeys(getVisible());
    if (!keys.length) return;

    const allSelected = keys.every(k => selected.has(k));
    if (allSelected) {
      for (const k of keys) selected.delete(k);
    } else {
      for (const k of keys) selected.add(k);
    }

    renderGrid();
  }

  // ---- Clear selection ----
  function clearSelection() {
    selected.clear();
    renderGrid();
    showToast(t('toastCleared'));
  }

  // ---- Language switch ----
  function setLang(next) {
    lang = next === 'en' ? 'en' : 'zh';
    try { localStorage.setItem('aiking-lang', lang); } catch {}
    applyStatic();
    if (!data || !lspData) return;
    renderFilters();
    renderGrid();
  }

  function showResults() {
    const top = $('.catalog').getBoundingClientRect().top;
    if (top < 0) window.scrollBy(0, top - 12);
    renderGrid();
  }

  // ---- Events ----
  filterToggle.addEventListener('click', () => {
    filterToggle.setAttribute('aria-expanded', filterToggle.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.sidebar')) filterToggle.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && filterToggle.getAttribute('aria-expanded') === 'true') {
      filterToggle.setAttribute('aria-expanded', 'false');
      filterToggle.focus();
    }
  });
  filterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    filterBar.querySelectorAll('.filter-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');
    currentCat = btn.dataset.cat;
    filterToggle.setAttribute('aria-expanded', 'false');
    if (filterToggle.offsetWidth) filterToggle.focus({ preventScroll: true });
    showResults();
  });

  searchInput.addEventListener('input', () => {
    if (!data || !lspData) return;
    showResults();
  });

  // ---- Init ----
  async function init() {
    applyStatic();
    langToggle.addEventListener('click', () => setLang(lang === 'zh' ? 'en' : 'zh'));

    try {
      await loadData();
      renderFilters();
      renderGrid();

      generateBtn.addEventListener('click', generateInstructions);
      selectAllBtn.addEventListener('click', toggleSelectAll);
      copyBtn.addEventListener('click', copyOutput);
      clearBtn.addEventListener('click', clearSelection);

      // Click card to toggle selection
      skillsGrid.addEventListener('click', (e) => {
        const copyBtnEl = e.target.closest('[data-npm]');
        if (copyBtnEl) {
          e.preventDefault();
          e.stopPropagation();
          copyText(copyBtnEl.dataset.npm);
          return;
        }
        if (e.target.closest('a')) return;
        const card = e.target.closest('.skill-card');
        if (!card || !card.dataset.key) return;
        toggleKey(card.dataset.key);
      });

      // Keyboard shortcut: Ctrl+Enter to generate
      document.addEventListener('keydown', (e) => {
        if (outputSection.open) return;
        if (e.key === '/' && !e.ctrlKey && !e.metaKey && e.target !== searchInput) {
          e.preventDefault();
          searchInput.focus();
        }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          generateInstructions();
        }
      });
    } catch (e) {
      console.error('Init failed:', e);
    }
  }

  init();
})();
