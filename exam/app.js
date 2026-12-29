(function () {
  'use strict';

  const BANK = window.QUESTION_BANK;
  const STORAGE_KEY_IDS = 'se_review_selected_ids_v1';
  const STORAGE_KEY_ORDER = 'se_review_order_v1';
  const STORAGE_KEY_OPTION_ORDER = 'se_review_option_order_v1';
  const STORAGE_KEY_HIDE_INSTALL = 'se_review_hide_install_modal_v1';

  const questionsById = new Map(BANK.questions.map((q) => [q.id, q]));
  const categoriesById = new Map(BANK.categories.map((c) => [c.id, c]));
  const categoryIndexById = new Map(BANK.categories.map((c, i) => [c.id, i]));
  const questionsByCat = new Map(
    BANK.categories.map((c) => [
      c.id,
      BANK.questions.filter((q) => q.categoryId === c.id)
    ])
  );

  // DOM 引用
  const els = {
    mainHeader: document.getElementById('main-header'),
    modeSwitch: document.getElementById('mode-switch'),
    modeThumb: document.getElementById('mode-thumb'),
    tabPreview: document.getElementById('tab-preview'),
    tabTest: document.getElementById('tab-test'),
    categoryNavWrap: document.getElementById('category-nav-wrap'),
    categoryNav: document.getElementById('category-nav'),

    viewPreview: document.getElementById('view-preview'),
    previewContainer: document.getElementById('preview-container'),
    btnBackTop: document.getElementById('btn-back-top'),

    viewTestSetup: document.getElementById('view-test-setup'),
    orderSwitch: document.getElementById('order-switch'),
    orderThumb: document.getElementById('order-thumb'),
    orderSequential: document.getElementById('order-sequential'),
    orderRandom: document.getElementById('order-random'),
    optionOrderSwitch: document.getElementById('option-order-switch'),
    optionOrderThumb: document.getElementById('option-order-thumb'),
    optionOrderSequential: document.getElementById('option-order-sequential'),
    optionOrderRandom: document.getElementById('option-order-random'),
    setupSummary: document.getElementById('setup-summary'),
    setupCategories: document.getElementById('setup-categories'),
    btnSelectAll: document.getElementById('btn-select-all'),
    btnClearAll: document.getElementById('btn-clear-all'),
    btnStartTest: document.getElementById('btn-start-test'),

    viewQuiz: document.getElementById('view-quiz'),
    btnExitQuiz: document.getElementById('btn-exit-quiz'),
    quizCategoryLabel: document.getElementById('quiz-category-label'),
    quizProgress: document.getElementById('quiz-progress'),
    quizStage: document.getElementById('quiz-stage'),
    quizContent: document.getElementById('quiz-content'),
    btnPrev: document.getElementById('btn-prev'),
    btnPrimaryAction: document.getElementById('btn-primary-action'),

    viewQuizDone: document.getElementById('view-quiz-done'),
    doneStats: document.getElementById('done-stats'),
    btnRestartQuiz: document.getElementById('btn-restart-quiz'),
    btnBackSetup: document.getElementById('btn-back-setup'),

    installModal: document.getElementById('install-modal'),
    installModalAsk: document.getElementById('install-modal-ask'),
    installModalGuide: document.getElementById('install-modal-guide'),
    installGuideText: document.getElementById('install-guide-text'),
    btnInstallNever: document.getElementById('btn-install-never'),
    btnInstallYes: document.getElementById('btn-install-yes'),
    btnInstallGuideOk: document.getElementById('btn-install-guide-ok')
  };

  // 应用状态
  const state = {
    mode: 'preview', // 'preview' | 'test-setup' | 'quiz' | 'quiz-done'
    selectedIds: loadSelectedIds(),
    quizOrder: loadQuizOrder(), // 'sequential' | 'random'
    optionOrder: loadOptionOrder(), // 'sequential' | 'random'
    expandedCats: new Set(),
    activePreviewCat: BANK.categories[0].id,
    scrollSpyLocked: false,
    scrollSpyTimer: null,
    setupRendered: false,
    deferredInstallPrompt: null,
    installModalCloseTimer: null,
    quiz: {
      total: 0,
      order: 'random',
      optionOrder: 'sequential',
      unseenIds: [],
      history: [], // [{ id, selectedOption: string|null, options, answerKey, revealed, revealedBlanks, everCompleted }]
      index: 0
    }
  };

  // =========================================================
  // 本地存储
  // =========================================================
  function loadSelectedIds() {
    const allIds = BANK.questions.map((q) => q.id);
    try {
      const raw = localStorage.getItem(STORAGE_KEY_IDS);
      if (!raw) return new Set(allIds);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return new Set(allIds);
      const valid = parsed.filter((id) => questionsById.has(id));
      return new Set(valid);
    } catch {
      return new Set(allIds);
    }
  }

  function saveSelectedIds() {
    try {
      localStorage.setItem(STORAGE_KEY_IDS, JSON.stringify(Array.from(state.selectedIds)));
    } catch {
      // 忽略存储限制
    }
  }

  function loadQuizOrder() {
    try {
      const val = localStorage.getItem(STORAGE_KEY_ORDER);
      if (val === 'sequential' || val === 'random') return val;
    } catch {
      // 忽略存储限制
    }
    return 'random';
  }

  function saveQuizOrder() {
    try {
      localStorage.setItem(STORAGE_KEY_ORDER, state.quizOrder);
    } catch {
      // 忽略存储限制
    }
  }

  function loadOptionOrder() {
    try {
      const val = localStorage.getItem(STORAGE_KEY_OPTION_ORDER);
      if (val === 'sequential' || val === 'random') return val;
    } catch {
      // 忽略存储限制
    }
    return 'sequential';
  }

  function saveOptionOrder() {
    try {
      localStorage.setItem(STORAGE_KEY_OPTION_ORDER, state.optionOrder);
    } catch {
      // 忽略存储限制
    }
  }

  function isInstallModalSuppressed() {
    try {
      return localStorage.getItem(STORAGE_KEY_HIDE_INSTALL) === '1';
    } catch {
      return false;
    }
  }

  function suppressInstallModalForever() {
    try {
      localStorage.setItem(STORAGE_KEY_HIDE_INSTALL, '1');
    } catch {
      // 忽略存储限制
    }
  }

  function isRunningStandalone() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function getInstallGuideCopy() {
    const ua = navigator.userAgent || '';
    const isWeChat = /MicroMessenger/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isAndroid = /Android/i.test(ua);

    if (isWeChat) {
      return '请先点击右上角「···」\n选择「在浏览器中打开」\n再使用浏览器的「添加到主屏幕」即可保存快捷图标。';
    }
    if (isIOS) {
      return '请点击 Safari 底部「分享」按钮\n下滑选择「添加到主屏幕」\n点击右上角「添加」即可在桌面快捷启动。';
    }
    if (isAndroid) {
      return '请点击浏览器右上角或底部的「菜单」按钮\n选择「添加到主屏幕」或「安装应用」\n即可在桌面生成快捷启动图标。';
    }
    return '请点击浏览器地址栏右侧的「安装」图标\n或在浏览器菜单中选择「安装应用 / 创建快捷方式」\n即可保存到桌面快捷启动。';
  }

  function openInstallModal() {
    if (isInstallModalSuppressed() || isRunningStandalone()) return;
    if (state.installModalCloseTimer) {
      window.clearTimeout(state.installModalCloseTimer);
      state.installModalCloseTimer = null;
    }
    els.installModalAsk.classList.remove('is-hidden');
    els.installModalGuide.classList.add('is-hidden');
    els.installModal.classList.remove('is-hidden');
    window.requestAnimationFrame(() => {
      els.installModal.classList.add('is-open');
    });
  }

  function closeInstallModal() {
    if (els.installModal.classList.contains('is-hidden')) return;
    els.installModal.classList.remove('is-open');
    if (state.installModalCloseTimer) {
      window.clearTimeout(state.installModalCloseTimer);
    }
    state.installModalCloseTimer = window.setTimeout(() => {
      els.installModal.classList.add('is-hidden');
      state.installModalCloseTimer = null;
    }, 240);
  }

  async function handleInstallConfirm() {
    if (state.deferredInstallPrompt) {
      const promptEvent = state.deferredInstallPrompt;
      state.deferredInstallPrompt = null;
      closeInstallModal();
      try {
        promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice && choice.outcome === 'accepted') {
          suppressInstallModalForever();
        }
      } catch {
        // 忽略取消或异常
      }
      return;
    }

    // 不支持脚本一键安装弹窗的浏览器（如 iOS Safari / 微信），原地切换为极简指引
    els.installGuideText.textContent = getInstallGuideCopy();
    els.installModalAsk.classList.add('is-hidden');
    els.installModalGuide.classList.remove('is-hidden');
  }

  function registerPwa() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
    });

    window.addEventListener('appinstalled', () => {
      state.deferredInstallPrompt = null;
      suppressInstallModalForever();
      closeInstallModal();
    });

    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // =========================================================
  // 工具函数
  // =========================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 按已有换行与序号排版多行答案（不增删任何文字）
  function renderFormattedAnswer(text) {
    const lines = String(text).split('\n');
    return lines
      .map((line) => {
        let cls = 'answer-line';
        if (/^[①②③④⑤⑥⑦⑧⑨⑩]/.test(line)) {
          cls += ' is-subnumbered';
        } else if (/^\(\d+\)/.test(line)) {
          cls += ' is-numbered';
        }
        return `<p class="${cls}">${escapeHtml(line)}</p>`;
      })
      .join('');
  }

  function playAnimation(el, className) {
    if (!el || !className) return;
    el.classList.remove(
      'anim-enter-right',
      'anim-enter-left',
      'anim-enter-zoom',
      'anim-q-next',
      'anim-q-prev'
    );
    window.requestAnimationFrame(() => {
      el.classList.add(className);
    });
  }

  function triggerDropletSquish(thumbEl) {
    if (!thumbEl) return;
    thumbEl.classList.remove('is-squishing');
    window.requestAnimationFrame(() => {
      thumbEl.classList.add('is-squishing');
    });
  }

  function renderChoiceStemWithAnswer(stem, answer) {
    const escaped = escapeHtml(stem);
    if (escaped.includes('()')) {
      return escaped.replace(
        '()',
        `(<span class="inline-choice-ans">${escapeHtml(answer)}</span>)`
      );
    }
    return `${escaped} <span class="inline-choice-ans">${escapeHtml(answer)}</span>`;
  }

  function renderFillStem(question, mode, revealedState) {
    const { segments, blanks } = question;
    let html = '';
    for (let i = 0; i < segments.length; i++) {
      html += escapeHtml(segments[i]);
      if (i < blanks.length) {
        const ans = escapeHtml(blanks[i]);
        if (mode === 'preview') {
          html += `<span class="inline-fill-ans">${ans}</span>`;
        } else {
          const isBlankRevealed = Array.isArray(revealedState)
            ? Boolean(revealedState[i])
            : Boolean(revealedState);
          const revClass = isBlankRevealed ? ' is-revealed' : '';
          html += `<span class="blur-blank${revClass}" data-action="toggle-blank" data-blank-index="${i}" title="点击显示此空"><span class="blur-blank-text">${ans}</span></span>`;
        }
      }
    }
    return html;
  }

  function getQuestionPlainSummary(question) {
    if (question.type === 'fill') {
      let out = '';
      for (let i = 0; i < question.segments.length; i++) {
        out += question.segments[i];
        if (i < question.blanks.length) out += '____';
      }
      return out;
    }
    return question.stem.replace(/\n+/g, ' ');
  }

  function drawNextId(pool, order) {
    if (order === 'sequential') {
      return pool.shift();
    }
    const idx = Math.floor(Math.random() * pool.length);
    const [picked] = pool.splice(idx, 1);
    return picked;
  }

  function shuffleArray(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  // =========================================================
  // 液态双段/多段焦点滑块同步
  // =========================================================
  function syncModeSwitch(targetTab, animate) {
    const prevTab = els.modeSwitch.dataset.active;
    const changed = prevTab !== targetTab;

    els.modeSwitch.dataset.active = targetTab;
    const isPreview = targetTab === 'preview';
    els.tabPreview.classList.toggle('is-active', isPreview);
    els.tabPreview.setAttribute('aria-selected', String(isPreview));
    els.tabTest.classList.toggle('is-active', !isPreview);
    els.tabTest.setAttribute('aria-selected', String(!isPreview));

    if (animate && changed) {
      triggerDropletSquish(els.modeThumb);
    }
  }

  function syncOrderSwitch(animate) {
    const prev = els.orderSwitch.dataset.active;
    const next = state.quizOrder;
    const changed = prev !== next;

    els.orderSwitch.dataset.active = next;
    const isSeq = next === 'sequential';
    els.orderSequential.classList.toggle('is-active', isSeq);
    els.orderSequential.setAttribute('aria-checked', String(isSeq));
    els.orderRandom.classList.toggle('is-active', !isSeq);
    els.orderRandom.setAttribute('aria-checked', String(!isSeq));

    if (animate && changed) {
      triggerDropletSquish(els.orderThumb);
    }
  }

  function syncOptionOrderSwitch(animate) {
    const prev = els.optionOrderSwitch.dataset.active;
    const next = state.optionOrder;
    const changed = prev !== next;

    els.optionOrderSwitch.dataset.active = next;
    const isSeq = next === 'sequential';
    els.optionOrderSequential.classList.toggle('is-active', isSeq);
    els.optionOrderSequential.setAttribute('aria-checked', String(isSeq));
    els.optionOrderRandom.classList.toggle('is-active', !isSeq);
    els.optionOrderRandom.setAttribute('aria-checked', String(!isSeq));

    if (animate && changed) {
      triggerDropletSquish(els.optionOrderThumb);
    }
  }

  function updateCategoryThumb(catId, animate) {
    const thumb = els.categoryNav.querySelector('.cat-thumb');
    if (!thumb) return;
    const idx = categoryIndexById.get(catId) ?? 0;
    const count = BANK.categories.length;
    thumb.style.width = `calc((100% - 8px) / ${count})`;
    thumb.style.transform = `translate3d(${idx * 100}%, 0, 0)`;

    if (animate) {
      triggerDropletSquish(thumb);
    }
  }

  // =========================================================
  // 页面切换（丝滑零卡顿）
  // =========================================================
  function setMode(nextMode, options = {}) {
    const prevMode = state.mode;
    const silent = Boolean(options.silent);
    state.mode = nextMode;

    const showTopHeader = nextMode === 'preview' || nextMode === 'test-setup';
    els.mainHeader.classList.toggle('is-hidden', !showTopHeader);
    els.categoryNavWrap.classList.toggle('is-collapsed', nextMode !== 'preview');

    // 先触发液态滑块过渡，确保无阻塞
    syncModeSwitch(nextMode === 'preview' ? 'preview' : 'test', !silent);

    els.viewPreview.classList.toggle('is-hidden', nextMode !== 'preview');
    els.viewTestSetup.classList.toggle('is-hidden', nextMode !== 'test-setup');
    els.viewQuiz.classList.toggle('is-hidden', nextMode !== 'quiz');
    els.viewQuizDone.classList.toggle('is-hidden', nextMode !== 'quiz-done');

    updateBackTopVisibility();

    if (nextMode === 'preview') {
      if (!silent && prevMode !== 'preview') {
        playAnimation(els.viewPreview, 'anim-enter-left');
        // 未点击“不再显示”时，每次回到首页再次弹出
        openInstallModal();
      }
    } else if (nextMode === 'test-setup') {
      closeInstallModal();
      if (!state.setupRendered) {
        renderTestSetup();
      } else {
        syncOrderSwitch(false);
        syncOptionOrderSwitch(false);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (!silent && prevMode !== 'test-setup') {
        const anim = prevMode === 'preview' ? 'anim-enter-right' : 'anim-enter-zoom';
        playAnimation(els.viewTestSetup, anim);
      }
    } else if (nextMode === 'quiz') {
      renderQuizQuestion(null);
      if (!silent) {
        playAnimation(els.viewQuiz, 'anim-enter-zoom');
      }
    } else if (nextMode === 'quiz-done') {
      renderQuizDone();
      if (!silent) {
        playAnimation(els.viewQuizDone, 'anim-enter-zoom');
      }
    }
  }

  // =========================================================
  // 预览模式渲染 & 液态分类定位（点击直接聚焦不跳回）
  // =========================================================
  function renderPreview() {
    const pillsHtml = BANK.categories
      .map((cat) => {
        const count = questionsByCat.get(cat.id).length;
        const activeClass = cat.id === state.activePreviewCat ? ' is-active' : '';
        return `
          <button type="button" class="segment-btn${activeClass}" data-cat-jump="${cat.id}">
            <span>${escapeHtml(cat.shortName)}</span>
            <span class="cat-count">${count}</span>
          </button>
        `;
      })
      .join('');

    els.categoryNav.innerHTML = `
      <span class="segment-thumb cat-thumb" aria-hidden="true">
        <span class="segment-thumb-glass"></span>
      </span>
      ${pillsHtml}
    `;
    updateCategoryThumb(state.activePreviewCat, false);

    const sectionsHtml = BANK.categories
      .map((cat) => {
        const items = questionsByCat.get(cat.id);
        const cardsHtml = items
          .map((q) => {
            if (q.type === 'choice') {
              const stemHtml = renderChoiceStemWithAnswer(q.stem, q.answer);
              const optsHtml = q.options
                .map((opt) => {
                  const isAns = opt.key === q.answer;
                  return `
                    <li class="preview-option${isAns ? ' is-correct-opt' : ''}">
                      <span class="preview-option-key">${escapeHtml(opt.key)}.</span>
                      <span>${escapeHtml(opt.text)}</span>
                    </li>
                  `;
                })
                .join('');
              return `
                <article class="preview-card">
                  <p class="preview-stem">${stemHtml}</p>
                  <ul class="preview-options">${optsHtml}</ul>
                </article>
              `;
            }

            if (q.type === 'fill') {
              const stemHtml = renderFillStem(q, 'preview', true);
              return `
                <article class="preview-card">
                  <p class="preview-stem">${stemHtml}</p>
                </article>
              `;
            }

            return `
              <article class="preview-card">
                <p class="preview-stem preview-stem-qa">${escapeHtml(q.stem)}</p>
                <div class="preview-qa-answer">${renderFormattedAnswer(q.answer)}</div>
              </article>
            `;
          })
          .join('');

        return `
          <section id="sec-${cat.id}" class="preview-section" data-cat-section="${cat.id}">
            <div class="section-heading">
              <h2>${escapeHtml(cat.name)}</h2>
              <span class="section-count">${items.length} 题</span>
            </div>
            <div class="preview-list">${cardsHtml}</div>
          </section>
        `;
      })
      .join('');

    els.previewContainer.innerHTML = sectionsHtml;
  }

  function setActiveCategoryPill(catId, animate) {
    if (state.activePreviewCat === catId) return;
    state.activePreviewCat = catId;
    const btns = els.categoryNav.querySelectorAll('[data-cat-jump]');
    btns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.catJump === catId);
    });
    updateCategoryThumb(catId, animate);
  }

  function lockScrollSpyBriefly() {
    state.scrollSpyLocked = true;
    if (state.scrollSpyTimer) {
      window.clearTimeout(state.scrollSpyTimer);
    }
    state.scrollSpyTimer = window.setTimeout(() => {
      state.scrollSpyLocked = false;
      state.scrollSpyTimer = null;
    }, 900);
  }

  function unlockScrollSpy() {
    if (!state.scrollSpyLocked) return;
    state.scrollSpyLocked = false;
    if (state.scrollSpyTimer) {
      window.clearTimeout(state.scrollSpyTimer);
      state.scrollSpyTimer = null;
    }
  }

  function syncPreviewScrollSpy() {
    if (state.mode !== 'preview' || state.scrollSpyLocked) return;
    const sections = els.previewContainer.querySelectorAll('.preview-section');
    const offset = 150;
    let current = BANK.categories[0].id;
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= offset) {
        current = sec.dataset.catSection;
      }
    });
    setActiveCategoryPill(current, true);
  }

  function updateBackTopVisibility() {
    const show = state.mode === 'preview' && window.scrollY > 360;
    els.btnBackTop.classList.toggle('is-hidden', !show);
  }

  // =========================================================
  // 测试模式 - 选题页
  // =========================================================
  function renderTestSetup() {
    state.setupRendered = true;
    syncOrderSwitch(false);
    syncOptionOrderSwitch(false);

    const selectedCount = state.selectedIds.size;
    const totalCount = BANK.questions.length;
    els.setupSummary.textContent = `已选 ${selectedCount} / ${totalCount} 题`;
    els.btnStartTest.disabled = selectedCount === 0;
    els.btnStartTest.textContent = selectedCount > 0 ? `开始测试（${selectedCount} 题）` : '请至少选择一道题';

    els.setupCategories.innerHTML = BANK.categories
      .map((cat) => {
        const items = questionsByCat.get(cat.id);
        const checkedInCat = items.filter((q) => state.selectedIds.has(q.id)).length;
        const allChecked = checkedInCat === items.length;
        const isOpen = state.expandedCats.has(cat.id);

        const itemsHtml = isOpen
          ? `<div class="setup-items">
              ${items
                .map((q) => {
                  const checked = state.selectedIds.has(q.id) ? 'checked' : '';
                  return `
                    <label class="setup-item-row">
                      <input type="checkbox" class="setup-checkbox" data-q-check="${q.id}" ${checked} />
                      <span class="setup-item-text">${escapeHtml(getQuestionPlainSummary(q))}</span>
                    </label>
                  `;
                })
                .join('')}
            </div>`
          : '';

        return `
          <div class="setup-cat-card">
            <div class="setup-cat-head">
              <label class="setup-check-label">
                <input
                  type="checkbox"
                  class="setup-checkbox"
                  data-cat-check="${cat.id}"
                  ${allChecked ? 'checked' : ''}
                />
                <span class="setup-cat-name">${escapeHtml(cat.name)}</span>
              </label>
              <div class="setup-cat-right">
                <span class="setup-cat-stat">${checkedInCat}/${items.length}</span>
                <button
                  type="button"
                  class="expand-btn${isOpen ? ' is-open' : ''}"
                  data-cat-expand="${cat.id}"
                  aria-label="展开或收起${escapeHtml(cat.shortName)}"
                  aria-expanded="${String(isOpen)}"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
              </div>
            </div>
            ${itemsHtml}
          </div>
        `;
      })
      .join('');

    BANK.categories.forEach((cat) => {
      const items = questionsByCat.get(cat.id);
      const checkedInCat = items.filter((q) => state.selectedIds.has(q.id)).length;
      const checkbox = els.setupCategories.querySelector(`[data-cat-check="${cat.id}"]`);
      if (checkbox) {
        checkbox.indeterminate = checkedInCat > 0 && checkedInCat < items.length;
      }
    });
  }

  // =========================================================
  // 测试模式 - 单题测试（顺序 / 乱序）
  // =========================================================
  function createHistoryEntry(qId, optionOrder) {
    const q = questionsById.get(qId);
    let displayOptions = null;
    let answerKey = null;

    if (q && q.type === 'choice') {
      const labels = q.options.map((opt) => opt.key);
      const arranged = optionOrder === 'random' ? shuffleArray(q.options) : q.options;
      displayOptions = arranged.map((opt, idx) => {
        const displayKey = labels[idx] || opt.key;
        if (opt.key === q.answer) {
          answerKey = displayKey;
        }
        return {
          key: displayKey,
          origKey: opt.key,
          text: opt.text
        };
      });
    }

    return {
      id: qId,
      selectedOption: null,
      options: displayOptions,
      answerKey: answerKey || (q ? q.answer : null),
      revealed: false,
      revealedBlanks: q && q.type === 'fill' ? new Array(q.blanks.length).fill(false) : null,
      everCompleted: false
    };
  }

  function startQuiz() {
    const selectedArr = BANK.questions
      .filter((q) => state.selectedIds.has(q.id))
      .map((q) => q.id);

    if (selectedArr.length === 0) return;

    const unseen = selectedArr.slice();
    const order = state.quizOrder;
    const optionOrder = state.optionOrder;
    const firstId = drawNextId(unseen, order);

    state.quiz = {
      total: selectedArr.length,
      order,
      optionOrder,
      unseenIds: unseen,
      history: [createHistoryEntry(firstId, optionOrder)],
      index: 0
    };

    setMode('quiz');
  }

  function getCurrentEntry() {
    return state.quiz.history[state.quiz.index];
  }

  function isEntryCompleted(entry) {
    if (!entry) return false;
    const q = questionsById.get(entry.id);
    if (q && q.type === 'fill') {
      return Boolean(entry.revealed);
    }
    return entry.everCompleted || entry.selectedOption !== null || entry.revealed;
  }

  function renderQuizQuestion(slideDir) {
    const entry = getCurrentEntry();
    if (!entry) return;

    const q = questionsById.get(entry.id);
    const cat = categoriesById.get(q.categoryId);

    els.quizCategoryLabel.textContent = cat.shortName;
    els.quizProgress.textContent = `${state.quiz.index + 1} / ${state.quiz.total}`;

    if (q.type === 'choice') {
      const answered = entry.selectedOption !== null;
      const showCorrect = answered || entry.revealed;
      const displayOptions = entry.options || q.options;
      const correctKey = entry.answerKey || q.answer;

      const optionsHtml = displayOptions
        .map((opt) => {
          let cls = 'quiz-option';
          if (showCorrect) {
            if (opt.key === correctKey) {
              cls += ' is-correct';
            } else if (answered && opt.key === entry.selectedOption) {
              cls += ' is-wrong';
            }
          }
          const disabledAttr = answered ? 'disabled' : '';
          return `
            <button type="button" class="${cls}" data-option-key="${opt.key}" ${disabledAttr}>
              <span class="quiz-option-key">${escapeHtml(opt.key)}</span>
              <span class="quiz-option-text">${escapeHtml(opt.text)}</span>
            </button>
          `;
        })
        .join('');

      els.quizContent.innerHTML = `
        <div class="quiz-question-head">
          <p class="quiz-stem">${escapeHtml(q.stem)}</p>
        </div>
        <div class="quiz-body">
          <div class="quiz-options">${optionsHtml}</div>
        </div>
      `;
    } else if (q.type === 'fill') {
      if (!Array.isArray(entry.revealedBlanks) || entry.revealedBlanks.length !== q.blanks.length) {
        entry.revealedBlanks = new Array(q.blanks.length).fill(Boolean(entry.revealed));
      }
      const stemHtml = renderFillStem(q, 'quiz', entry.revealedBlanks);
      els.quizContent.innerHTML = `
        <div class="quiz-question-head">
          <p class="quiz-stem">${stemHtml}</p>
        </div>
        <div class="quiz-body"></div>
      `;
    } else {
      const revClass = entry.revealed ? ' is-revealed' : '';
      els.quizContent.innerHTML = `
        <div class="quiz-question-head">
          <p class="quiz-stem quiz-stem-qa">${escapeHtml(q.stem)}</p>
        </div>
        <div class="quiz-body quiz-body-top">
          <div class="quiz-qa-answer-box${revClass}" data-action="toggle-reveal" title="点击切换答案显示">
            <div class="quiz-qa-answer-body">${renderFormattedAnswer(q.answer)}</div>
          </div>
        </div>
      `;
    }

    if (slideDir === 'next') {
      playAnimation(els.quizContent, 'anim-q-next');
    } else if (slideDir === 'prev') {
      playAnimation(els.quizContent, 'anim-q-prev');
    }

    updateQuizDock();
  }

  function updateQuizDock() {
    const entry = getCurrentEntry();
    const completed = isEntryCompleted(entry);
    const isLatest = state.quiz.index === state.quiz.history.length - 1;
    const isLastOverall = isLatest && state.quiz.unseenIds.length === 0;

    els.btnPrev.disabled = state.quiz.index === 0;

    const actionMode = completed ? (isLastOverall ? 'done' : 'next') : 'reveal';
    const prevActionMode = els.btnPrimaryAction.dataset.actionMode;

    els.btnPrimaryAction.dataset.actionMode = actionMode;
    els.btnPrimaryAction.classList.toggle('is-next', completed);

    if (prevActionMode !== actionMode) {
      if (actionMode === 'reveal') {
        els.btnPrimaryAction.setAttribute('aria-label', '显示答案');
        els.btnPrimaryAction.innerHTML = '<span class="dock-btn-label">显示</span>';
      } else if (actionMode === 'done') {
        els.btnPrimaryAction.setAttribute('aria-label', '完成测试');
        els.btnPrimaryAction.innerHTML = `
          <span class="dock-btn-label">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </span>
        `;
      } else {
        els.btnPrimaryAction.setAttribute('aria-label', '下一题');
        els.btnPrimaryAction.innerHTML = `
          <span class="dock-btn-label">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </span>
        `;
      }
    }
  }

  function syncChoiceOptionStates(entry, q) {
    const answered = entry.selectedOption !== null;
    const showCorrect = answered || entry.revealed;
    const correctKey = entry.answerKey || q.answer;
    const optionBtns = els.quizContent.querySelectorAll('[data-option-key]');

    optionBtns.forEach((btn) => {
      const key = btn.dataset.optionKey;
      btn.classList.toggle('is-correct', showCorrect && key === correctKey);
      btn.classList.toggle('is-wrong', answered && key === entry.selectedOption && key !== correctKey);
      btn.disabled = answered;
    });
  }

  function handleSelectOption(key) {
    const entry = getCurrentEntry();
    if (!entry || entry.selectedOption !== null) return;
    const q = questionsById.get(entry.id);
    entry.selectedOption = key;
    entry.everCompleted = true;
    // 原地更新选项类名，保留平滑边框与光晕过渡
    syncChoiceOptionStates(entry, q);
    updateQuizDock();
  }

  function handleToggleSingleBlank(blankEl) {
    const entry = getCurrentEntry();
    if (!entry || !blankEl) return;
    const q = questionsById.get(entry.id);
    if (!q || q.type !== 'fill') return;

    const idx = Number(blankEl.dataset.blankIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= q.blanks.length) return;

    if (!Array.isArray(entry.revealedBlanks) || entry.revealedBlanks.length !== q.blanks.length) {
      entry.revealedBlanks = new Array(q.blanks.length).fill(Boolean(entry.revealed));
    }

    // 仅切换当前点击的这一个空位，原地平滑过渡
    const nextState = !entry.revealedBlanks[idx];
    entry.revealedBlanks[idx] = nextState;
    blankEl.classList.toggle('is-revealed', nextState);

    const allRevealed = entry.revealedBlanks.every(Boolean);
    entry.revealed = allRevealed;
    if (allRevealed) {
      entry.everCompleted = true;
    }
    updateQuizDock();
  }

  function handleRevealAnswer() {
    const entry = getCurrentEntry();
    if (!entry) return;
    const q = questionsById.get(entry.id);

    if (q.type === 'choice') {
      if (entry.selectedOption !== null || entry.revealed) return;
      entry.revealed = true;
      entry.everCompleted = true;
      syncChoiceOptionStates(entry, q);
      updateQuizDock();
      return;
    }

    if (q.type === 'fill') {
      if (!Array.isArray(entry.revealedBlanks) || entry.revealedBlanks.length !== q.blanks.length) {
        entry.revealedBlanks = new Array(q.blanks.length).fill(Boolean(entry.revealed));
      }
      // 点击右下角“显示”按钮时，一并将所有未显示的空全部显示出来
      const nextAll = !entry.revealedBlanks.every(Boolean);
      entry.revealedBlanks.fill(nextAll);
      entry.revealed = nextAll;
      if (nextAll) {
        entry.everCompleted = true;
      }

      const blankEls = els.quizContent.querySelectorAll('.blur-blank');
      blankEls.forEach((el) => {
        el.classList.toggle('is-revealed', nextAll);
      });
      updateQuizDock();
      return;
    }

    entry.revealed = !entry.revealed;
    if (entry.revealed) {
      entry.everCompleted = true;
    }

    // 原地切换 .is-revealed，让模糊 -> 清晰的 CSS transition 丝滑生效
    const targets = els.quizContent.querySelectorAll('.quiz-qa-answer-box');
    targets.forEach((el) => {
      el.classList.toggle('is-revealed', entry.revealed);
    });
    updateQuizDock();
  }

  function handlePrevQuestion() {
    if (state.quiz.index <= 0) return;
    state.quiz.index -= 1;
    els.quizStage.scrollTop = 0;
    renderQuizQuestion('prev');
  }

  function handleNextQuestion(force = false) {
    const entry = getCurrentEntry();
    const isLatest = state.quiz.index === state.quiz.history.length - 1;

    if (!isLatest) {
      state.quiz.index += 1;
      els.quizStage.scrollTop = 0;
      renderQuizQuestion('next');
      return;
    }

    if (!force && !isEntryCompleted(entry)) return;

    if (state.quiz.unseenIds.length === 0) {
      setMode('quiz-done');
      return;
    }

    const nextId = drawNextId(state.quiz.unseenIds, state.quiz.order);
    state.quiz.history.push(createHistoryEntry(nextId, state.quiz.optionOrder));
    state.quiz.index = state.quiz.history.length - 1;
    els.quizStage.scrollTop = 0;
    renderQuizQuestion('next');
  }

  function handlePrimaryAction() {
    const entry = getCurrentEntry();
    if (!entry) return;
    if (!isEntryCompleted(entry)) {
      handleRevealAnswer();
    } else {
      handleNextQuestion();
    }
  }

  function renderQuizDone() {
    const choiceEntries = state.quiz.history.filter(
      (e) => questionsById.get(e.id).type === 'choice' && e.selectedOption !== null
    );
    const correctChoices = choiceEntries.filter(
      (e) => e.selectedOption === (e.answerKey || questionsById.get(e.id).answer)
    ).length;

    const orderLabel = state.quiz.order === 'sequential' ? '顺序' : '乱序';
    if (choiceEntries.length > 0) {
      els.doneStats.textContent = `已完成 ${state.quiz.total} 题（${orderLabel}），选择题答对 ${correctChoices} / ${choiceEntries.length} 题`;
    } else {
      els.doneStats.textContent = `已完成 ${state.quiz.total} 题（${orderLabel}）`;
    }
  }

  // =========================================================
  // 事件绑定
  // =========================================================
  function bindEvents() {
    // 主页 预览 / 测试 切换
    els.tabPreview.addEventListener('click', () => {
      if (state.mode !== 'preview') setMode('preview');
    });
    els.tabTest.addEventListener('click', () => {
      if (state.mode !== 'test-setup') setMode('test-setup');
    });

    // 预览快捷分类定位：点击后立即滑动聚焦到新选择按钮，并锁定滚动监听避免回跳
    els.categoryNav.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat-jump]');
      if (!btn) return;
      const catId = btn.dataset.catJump;
      const target = document.getElementById(`sec-${catId}`);
      setActiveCategoryPill(catId, true);
      if (target) {
        lockScrollSpyBriefly();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    // 用户手动滚轮/触摸时立即恢复实时滚动定位
    window.addEventListener('wheel', unlockScrollSpy, { passive: true });
    window.addEventListener('touchstart', unlockScrollSpy, { passive: true });
    if ('onscrollend' in window) {
      window.addEventListener('scrollend', unlockScrollSpy, { passive: true });
    }

    let scrollTicking = false;
    window.addEventListener(
      'scroll',
      () => {
        if (scrollTicking) return;
        scrollTicking = true;
        window.requestAnimationFrame(() => {
          syncPreviewScrollSpy();
          updateBackTopVisibility();
          scrollTicking = false;
        });
      },
      { passive: true }
    );

    els.btnBackTop.addEventListener('click', () => {
      setActiveCategoryPill(BANK.categories[0].id, true);
      lockScrollSpyBriefly();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // 出题顺序设置：顺序 / 乱序
    els.orderSequential.addEventListener('click', () => {
      if (state.quizOrder !== 'sequential') {
        state.quizOrder = 'sequential';
        saveQuizOrder();
        syncOrderSwitch(true);
      }
    });
    els.orderRandom.addEventListener('click', () => {
      if (state.quizOrder !== 'random') {
        state.quizOrder = 'random';
        saveQuizOrder();
        syncOrderSwitch(true);
      }
    });

    // 选项顺序设置：顺序 / 乱序
    els.optionOrderSequential.addEventListener('click', () => {
      if (state.optionOrder !== 'sequential') {
        state.optionOrder = 'sequential';
        saveOptionOrder();
        syncOptionOrderSwitch(true);
      }
    });
    els.optionOrderRandom.addEventListener('click', () => {
      if (state.optionOrder !== 'random') {
        state.optionOrder = 'random';
        saveOptionOrder();
        syncOptionOrderSwitch(true);
      }
    });

    // 选题页事件
    els.btnSelectAll.addEventListener('click', () => {
      state.selectedIds = new Set(BANK.questions.map((q) => q.id));
      saveSelectedIds();
      renderTestSetup();
    });

    els.btnClearAll.addEventListener('click', () => {
      state.selectedIds.clear();
      saveSelectedIds();
      renderTestSetup();
    });

    els.setupCategories.addEventListener('change', (e) => {
      const target = e.target;
      if (target.dataset.catCheck) {
        const catId = target.dataset.catCheck;
        const items = questionsByCat.get(catId);
        if (target.checked) {
          items.forEach((q) => state.selectedIds.add(q.id));
        } else {
          items.forEach((q) => state.selectedIds.delete(q.id));
        }
        saveSelectedIds();
        renderTestSetup();
      } else if (target.dataset.qCheck) {
        const qId = target.dataset.qCheck;
        if (target.checked) {
          state.selectedIds.add(qId);
        } else {
          state.selectedIds.delete(qId);
        }
        saveSelectedIds();
        renderTestSetup();
      }
    });

    els.setupCategories.addEventListener('click', (e) => {
      const expandBtn = e.target.closest('[data-cat-expand]');
      if (!expandBtn) return;
      const catId = expandBtn.dataset.catExpand;
      if (state.expandedCats.has(catId)) {
        state.expandedCats.delete(catId);
      } else {
        state.expandedCats.add(catId);
      }
      renderTestSetup();
    });

    els.btnStartTest.addEventListener('click', startQuiz);

    // 答题页交互
    els.btnExitQuiz.addEventListener('click', () => setMode('test-setup'));
    els.btnPrev.addEventListener('click', handlePrevQuestion);
    els.btnPrimaryAction.addEventListener('click', handlePrimaryAction);

    let lastHorizontalSwipeAt = 0;

    els.quizContent.addEventListener('click', (e) => {
      if (Date.now() - lastHorizontalSwipeAt < 260) return;

      const optBtn = e.target.closest('[data-option-key]');
      if (optBtn) {
        handleSelectOption(optBtn.dataset.optionKey);
        return;
      }

      const blankEl = e.target.closest('[data-action="toggle-blank"]');
      if (blankEl) {
        handleToggleSingleBlank(blankEl);
        return;
      }

      const revealEl = e.target.closest('[data-action="toggle-reveal"]');
      if (revealEl) {
        handleRevealAnswer();
      }
    });

    // 测试界面左右滑动手势切换上一题 / 下一题（不干扰纵向滚动与边缘返回）
    let swipeState = null;

    function resetSwipeTransform(animateBack) {
      if (!els.quizContent) return;
      if (animateBack) {
        els.quizContent.style.transition = 'transform 0.22s cubic-bezier(0.32, 0.72, 0, 1)';
        els.quizContent.style.transform = 'translate3d(0, 0, 0)';
        window.setTimeout(() => {
          if (els.quizContent) {
            els.quizContent.style.transition = '';
            els.quizContent.style.transform = '';
          }
        }, 230);
      } else {
        els.quizContent.style.transition = '';
        els.quizContent.style.transform = '';
      }
    }

    els.quizStage.addEventListener(
      'touchstart',
      (e) => {
        if (state.mode !== 'quiz' || e.touches.length !== 1) {
          swipeState = null;
          return;
        }
        const t = e.touches[0];
        // 避开屏幕最左右边缘，避免与系统侧滑返回手势冲突
        if (t.clientX < 16 || t.clientX > window.innerWidth - 16) {
          swipeState = null;
          return;
        }
        swipeState = {
          startX: t.clientX,
          startY: t.clientY,
          lastX: t.clientX,
          lastY: t.clientY,
          startTime: Date.now(),
          locked: null // 'h' | 'v'
        };
      },
      { passive: true }
    );

    els.quizStage.addEventListener(
      'touchmove',
      (e) => {
        if (!swipeState || state.mode !== 'quiz' || e.touches.length !== 1) return;
        const t = e.touches[0];
        const dx = t.clientX - swipeState.startX;
        const dy = t.clientY - swipeState.startY;
        swipeState.lastX = t.clientX;
        swipeState.lastY = t.clientY;

        if (!swipeState.locked) {
          if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
          if (Math.abs(dx) > Math.abs(dy) * 1.25) {
            swipeState.locked = 'h';
            // 清除旧的进场动画以便平滑跟随手指
            els.quizContent.classList.remove('anim-q-next', 'anim-q-prev');
          } else {
            swipeState.locked = 'v';
            return;
          }
        }

        if (swipeState.locked === 'h') {
          // 处于第一题还向右滑时增加更强阻尼
          const isBlockedRight = dx > 0 && state.quiz.index === 0;
          const damp = isBlockedRight ? 0.14 : 0.32;
          const offset = Math.max(-72, Math.min(72, dx * damp));
          els.quizContent.style.transition = 'none';
          els.quizContent.style.transform = `translate3d(${offset}px, 0, 0)`;
        }
      },
      { passive: true }
    );

    function finishQuizSwipe(cancelled) {
      if (!swipeState) return;
      const s = swipeState;
      swipeState = null;

      if (s.locked === 'h') {
        lastHorizontalSwipeAt = Date.now();
      }

      if (cancelled || s.locked !== 'h' || state.mode !== 'quiz') {
        resetSwipeTransform(true);
        return;
      }

      // 若用户正在选中文字，不触发切题
      const sel = window.getSelection ? window.getSelection().toString() : '';
      if (sel) {
        resetSwipeTransform(true);
        return;
      }

      const dx = s.lastX - s.startX;
      const dy = s.lastY - s.startY;
      const elapsed = Math.max(1, Date.now() - s.startTime);
      const velocity = Math.abs(dx) / elapsed;
      const passedThreshold =
        Math.abs(dx) >= 50 || (Math.abs(dx) >= 32 && velocity >= 0.35);

      if (passedThreshold && Math.abs(dx) > Math.abs(dy) * 1.25) {
        if (dx > 0) {
          // 向右滑 -> 上一题
          if (state.quiz.index > 0) {
            resetSwipeTransform(false);
            handlePrevQuestion();
            return;
          }
        } else {
          // 向左滑 -> 下一题
          resetSwipeTransform(false);
          handleNextQuestion(true);
          return;
        }
      }

      resetSwipeTransform(true);
    }

    els.quizStage.addEventListener('touchend', () => finishQuizSwipe(false), { passive: true });
    els.quizStage.addEventListener('touchcancel', () => finishQuizSwipe(true), { passive: true });

    // 完成页按钮
    els.btnRestartQuiz.addEventListener('click', startQuiz);
    els.btnBackSetup.addEventListener('click', () => setMode('test-setup'));

    // 首页保存到桌面弹窗交互
    els.btnInstallNever.addEventListener('click', () => {
      suppressInstallModalForever();
      closeInstallModal();
    });
    els.btnInstallYes.addEventListener('click', handleInstallConfirm);
    els.btnInstallGuideOk.addEventListener('click', closeInstallModal);
    els.installModal.addEventListener('click', (e) => {
      if (e.target === els.installModal) {
        closeInstallModal();
      }
    });

    // 键盘快捷支持
    document.addEventListener('keydown', (e) => {
      if (state.mode !== 'quiz') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const entry = getCurrentEntry();
      if (!entry) return;
      const q = questionsById.get(entry.id);

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevQuestion();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextQuestion();
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        e.preventDefault();
        handlePrimaryAction();
      } else if (q.type === 'choice' && entry.selectedOption === null) {
        const upper = e.key.toUpperCase();
        const keyMap = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', A: 'A', B: 'B', C: 'C', D: 'D' };
        if (keyMap[upper]) {
          handleSelectOption(keyMap[upper]);
        }
      }
    });
  }

  // 初始化：预渲染预览页与选题页，注册 PWA，并在进入首页时按规则弹窗
  registerPwa();
  renderPreview();
  renderTestSetup();
  bindEvents();
  setMode('preview', { silent: true });
  openInstallModal();
})();
