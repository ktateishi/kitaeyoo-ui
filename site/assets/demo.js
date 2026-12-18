(() => {
  const FULL_REST_SECONDS = 180;
  const DEMO_BEST_WEIGHT = 62.5;

  const root = document.getElementById('demo');
  const rowsEl = document.getElementById('demo-rows');
  const prEl = document.getElementById('demo-pr');
  const restEl = document.getElementById('demo-rest');
  const restTimeEl = document.getElementById('demo-rest-time');
  const restProgressEl = document.getElementById('demo-rest-progress');
  const resetEl = document.getElementById('demo-reset');
  const activeTemplate = document.getElementById('tpl-active');
  const rowTemplate = document.getElementById('tpl-row');

  const createInitialState = () => ({
    sets: [
      { weight: 60, reps: 10, done: true },
      { weight: 60, reps: 10, done: false },
      { weight: 60, reps: 10, done: false },
      { weight: 60, reps: 8, done: false },
    ],
    rest: 143,
    personalBest: false,
    touched: false,
  });

  let state = createInitialState();

  const fill = (node, set, index) => {
    node.querySelector('[data-field="n"]').textContent = String(index + 1);
    node.querySelector('[data-field="w"]').textContent = String(set.weight);
    node.querySelector('[data-field="r"]').textContent = String(set.reps);
    node.querySelector('[data-action="toggle"]').dataset.index = String(index);
  };

  const createRow = (set, index, activeIndex) => {
    const isActive = index === activeIndex;
    const fragment = (isActive ? activeTemplate : rowTemplate).content.cloneNode(true);
    fill(fragment, set, index);
    if (!isActive) {
      const check = fragment.querySelector('.check');
      check.classList.toggle('check--done', set.done);
      check.setAttribute('aria-label', set.done ? '完了を取り消す' : 'セットを完了');
    }
    return fragment;
  };

  const renderRest = () => {
    const { rest } = state;
    restEl.hidden = rest === null;
    if (rest === null) return;
    restTimeEl.textContent = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
    restProgressEl.style.width = `${Math.min(100, (rest / FULL_REST_SECONDS) * 100)}%`;
  };

  // 再描画でボタンが作り直されてもキーボードの位置を失わないようにする。
  const focusSelector = () => {
    const { dataset } = document.activeElement ?? {};
    if (!dataset?.action || !root.contains(document.activeElement)) return null;
    return ['action', 'index', 'target', 'delta']
      .filter((key) => dataset[key] !== undefined)
      .map((key) => `[data-${key}="${dataset[key]}"]`)
      .join('');
  };

  const render = () => {
    const selector = focusSelector();
    const activeIndex = state.sets.findIndex((set) => !set.done);
    rowsEl.replaceChildren(...state.sets.map((set, index) => createRow(set, index, activeIndex)));
    prEl.hidden = !state.personalBest;
    resetEl.hidden = !state.touched;
    renderRest();
    if (selector) root.querySelector(selector)?.focus();
  };

  const update = (changes) => {
    state = { ...state, ...changes };
    render();
  };

  const adjust = (target, delta) => {
    const index = state.sets.findIndex((set) => !set.done);
    if (index === -1) return;
    const sets = state.sets.map((set) => ({ ...set }));
    if (target === 'w') sets[index].weight = Math.max(0, sets[index].weight + delta);
    else sets[index].reps = Math.max(1, sets[index].reps + delta);
    update({ sets, touched: true });
  };

  const toggle = (index) => {
    const sets = state.sets.map((set) => ({ ...set }));
    const set = sets[index];
    if (set.done) {
      set.done = false;
      update({ sets, touched: true });
      return;
    }
    set.done = true;
    const next = sets.slice(index + 1).find((candidate) => !candidate.done);
    if (next) next.weight = set.weight;
    update({
      sets,
      rest: FULL_REST_SECONDS,
      touched: true,
      personalBest: state.personalBest || set.weight > DEMO_BEST_WEIGHT,
    });
  };

  const actions = {
    adjust: (el) => adjust(el.dataset.target, Number(el.dataset.delta)),
    toggle: (el) => toggle(Number(el.dataset.index)),
    rest: (el) => {
      if (state.rest !== null) update({ rest: Math.max(1, state.rest + Number(el.dataset.delta)) });
    },
    'rest-close': () => update({ rest: null }),
    reset: () => {
      resetEl.blur();
      state = createInitialState();
      render();
    },
  };

  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (el) actions[el.dataset.action](el);
  });

  // 画面に入るまでは休憩時間を減らさない（読み進めるあいだにタイマーが終わらないように）。
  let inView = false;
  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
    },
    { threshold: 0.5 },
  ).observe(root.querySelector('.phone'));

  setInterval(() => {
    if (!inView || state.rest === null) return;
    state = { ...state, rest: state.rest > 1 ? state.rest - 1 : null };
    renderRest();
  }, 1000);

  render();
})();
