(() => {
  const FULL_REST_SECONDS = 180;
  const DEMO_BEST_WEIGHT = 62.5;
  // 標準のバー（20kg）と 1.25kg 以上のプレートで組める重さの刻み。
  const BAR_WEIGHT = 20;
  const LOAD_STEP = 2.5;
  const PREVIOUS = [
    { weight: 60, reps: 10 },
    { weight: 60, reps: 10 },
    { weight: 60, reps: 10 },
    { weight: 60, reps: 8 },
  ];

  // 画面の文言はページの言語（<html lang>）で切り替える。英語はアプリの英語表示に合わせる。
  const TEXT = {
    ja: {
      next: (weight, sets) => `次回 ${weight}kg × 8〜12 回 × ${sets} セット`,
      noLoad: '組める重さがありません',
      load: (up, label) => `組める重さで 1 段${up ? '重く' : '軽く'}（${label}）`,
      setNumber: (n) => `${n}セット目`,
      previous: (weight, reps) => `前回 ${weight} × ${reps}`,
      asPrevious: (count) => `前回と同じで ${count} セット完了`,
      toggle: (n, done) => `${n}セット目を${done ? '未実施に戻す' : '完了'}`,
      record: (weight) => `最大重量 ${weight} kg`,
    },
    en: {
      next: (weight, sets) => `Next time: ${weight} kg × 8–12 reps × ${sets} sets`,
      noLoad: 'No weight you can load',
      load: (up, label) => `One step ${up ? 'heavier' : 'lighter'} you can load (${label})`,
      setNumber: (n) => `Set ${n}`,
      previous: (weight, reps) => `Last ${weight} × ${reps}`,
      asPrevious: (count) => `Complete ${count} sets as last time`,
      toggle: (n, done) => `Set ${n}: ${done ? 'mark as not done' : 'mark as done'}`,
      record: (weight) => `Max weight ${weight} kg`,
    },
  };
  const t = document.documentElement.lang.startsWith('en') ? TEXT.en : TEXT.ja;

  const root = document.getElementById('demo');
  const bodyEl = document.getElementById('demo-body');
  const rowsEl = document.getElementById('demo-rows');
  const nextEl = document.getElementById('demo-next');
  const toastEl = document.getElementById('demo-toast');
  const toastTextEl = document.getElementById('demo-toast-text');
  const restEl = document.getElementById('demo-rest');
  const restTimeEl = document.getElementById('demo-rest-time');
  const restFillEl = document.getElementById('demo-rest-fill');
  const resetEl = document.getElementById('demo-reset');
  const activeTemplate = document.getElementById('tpl-active');
  const rowTemplate = document.getElementById('tpl-row');

  const createInitialState = () => ({
    sets: [
      { weight: 60, reps: 10, done: true, pb: false },
      { weight: 60, reps: 10, done: false, pb: false },
      { weight: 60, reps: 10, done: false, pb: false },
      { weight: 60, reps: 8, done: false, pb: false },
    ],
    rest: 143,
    best: DEMO_BEST_WEIGHT,
    toast: null,
    touched: false,
  });

  let state = createInitialState();
  let toastTimer = null;

  const formatWeight = (value) => String(Math.round(value * 100) / 100);
  const activeIndexOf = (sets) => sets.findIndex((set) => !set.done);

  const loadDown = (weight) => {
    const steps = Math.ceil((weight - BAR_WEIGHT) / LOAD_STEP - 1e-9) - 1;
    return steps < 0 ? null : BAR_WEIGHT + steps * LOAD_STEP;
  };
  const loadUp = (weight) => {
    const steps = Math.max(0, Math.floor((weight - BAR_WEIGHT) / LOAD_STEP + 1e-9) + 1);
    return BAR_WEIGHT + steps * LOAD_STEP;
  };

  // 前回と同じ値で続く未実施のセット（SPEC §18.9.4 と同じ数え方）。
  const asPreviousIndexes = (sets, from) => {
    const indexes = [];
    for (let i = from; i < sets.length; i += 1) {
      const set = sets[i];
      if (set.done) continue;
      const previous = PREVIOUS[i];
      if (!previous || previous.weight !== set.weight || previous.reps !== set.reps) break;
      indexes.push(i);
    }
    return indexes;
  };

  const nextGuidance = (sets) => {
    const done = sets.filter((set) => set.done);
    if (done.length === 0) return null;
    const weight = Math.max(...done.map((set) => set.weight));
    return t.next(formatWeight(weight), sets.length);
  };

  const fillLoadButton = (fragment, direction, value) => {
    const button = fragment.querySelector(`[data-direction="${direction}"]`);
    const label = value === null ? '—' : `${formatWeight(value)} kg`;
    button.querySelector(`[data-field="${direction}"]`).textContent = label;
    button.disabled = value === null;
    button.dataset.value = value === null ? '' : String(value);
    button.setAttribute(
      'aria-label',
      value === null ? t.noLoad : t.load(direction === 'up', label),
    );
  };

  const fillActive = (node, set, index) => {
    node.querySelector('[data-field="n"]').textContent = t.setNumber(index + 1);
    const previous = PREVIOUS[index];
    node.querySelector('[data-field="prev"]').textContent = previous
      ? t.previous(formatWeight(previous.weight), previous.reps)
      : '';
    node.querySelector('[data-input="w"]').value = formatWeight(set.weight);
    node.querySelector('[data-input="r"]').value = String(set.reps);
    updateActiveExtras(node, index);
  };

  // 入力のたびに作り直すと入力欄のフォーカスが外れるので、値で変わる部分だけを書き換える。
  const updateActiveExtras = (node, index) => {
    const set = state.sets[index];
    fillLoadButton(node, 'down', loadDown(set.weight));
    fillLoadButton(node, 'up', loadUp(set.weight));
    const count = asPreviousIndexes(state.sets, index).length;
    const asPrevious = node.querySelector('[data-action="as-previous"]');
    asPrevious.hidden = count < 2;
    asPrevious.querySelector('[data-field="as-previous"]').textContent = t.asPrevious(count);
  };

  const createRow = (set, index, activeIndex) => {
    if (index === activeIndex) {
      const fragment = activeTemplate.content.cloneNode(true);
      fillActive(fragment, set, index);
      return fragment;
    }
    const fragment = rowTemplate.content.cloneNode(true);
    const row = fragment.querySelector('.set-row');
    row.classList.toggle('set-row--planned', !set.done);
    fragment.querySelector('[data-field="n"]').textContent = String(index + 1);
    fragment.querySelector('[data-field="w"]').textContent = formatWeight(set.weight);
    fragment.querySelector('[data-field="r"]').textContent = String(set.reps);
    fragment.querySelector('[data-field="pb"]').hidden = !set.pb;
    const check = fragment.querySelector('.check');
    check.dataset.index = String(index);
    check.classList.toggle('check--done', set.done);
    check.setAttribute('aria-label', t.toggle(index + 1, set.done));
    return fragment;
  };

  const renderRest = () => {
    const { rest } = state;
    restEl.hidden = rest === null;
    if (rest === null) return;
    restTimeEl.textContent = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`;
    restFillEl.style.width = `${Math.min(100, (rest / FULL_REST_SECONDS) * 100)}%`;
  };

  const renderToast = () => {
    toastEl.hidden = state.toast === null;
    if (state.toast !== null) toastTextEl.textContent = state.toast;
  };

  // アプリと同じく、次に記録するセットの入力欄の下端を一覧の下端にそろえる（ページ自体は動かさない）。
  const revealActive = () => {
    const active = rowsEl.querySelector('.set-active');
    if (!active) {
      bodyEl.scrollTop = bodyEl.scrollHeight;
      return;
    }
    const bodyRect = bodyEl.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    const offset = rect.bottom - bodyRect.bottom + 8;
    if (offset > 0 || rect.top < bodyRect.top) bodyEl.scrollTop += offset;
  };

  // 再描画でボタンが作り直されてもキーボードの位置を失わないようにする。
  const focusSelector = () => {
    const el = document.activeElement;
    if (!el || !root.contains(el)) return null;
    const { dataset } = el;
    if (dataset.input) return `[data-input="${dataset.input}"]`;
    if (!dataset.action) return null;
    return ['action', 'index', 'target', 'delta', 'direction']
      .filter((key) => dataset[key] !== undefined)
      .map((key) => `[data-${key}="${dataset[key]}"]`)
      .join('');
  };

  const render = ({ reveal = false } = {}) => {
    const selector = focusSelector();
    const activeIndex = activeIndexOf(state.sets);
    rowsEl.replaceChildren(...state.sets.map((set, index) => createRow(set, index, activeIndex)));
    const guidance = nextGuidance(state.sets);
    nextEl.hidden = guidance === null;
    nextEl.textContent = guidance ?? '';
    resetEl.hidden = !state.touched;
    renderRest();
    renderToast();
    if (reveal) revealActive();
    if (selector) {
      const target = root.querySelector(selector) ?? root.querySelector('[data-action="complete"]');
      target?.focus({ preventScroll: true });
    }
  };

  const update = (changes, options) => {
    state = { ...state, ...changes };
    render(options);
  };

  const showToast = (text) => {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => update({ toast: null }), 3200);
    return text;
  };

  const setActiveValue = (target, value) => {
    const index = activeIndexOf(state.sets);
    if (index === -1) return;
    const sets = state.sets.map((set) => ({ ...set }));
    if (target === 'w') sets[index].weight = Math.min(999, Math.max(0, Math.round(value * 100) / 100));
    else sets[index].reps = Math.min(999, Math.max(1, Math.round(value)));
    update({ sets, touched: true });
  };

  const adjust = (target, delta) => {
    const index = activeIndexOf(state.sets);
    if (index === -1) return;
    const set = state.sets[index];
    setActiveValue(target, (target === 'w' ? set.weight : set.reps) + delta);
  };

  // 指定のセットを順に完了にし、最後のセットの分だけ休憩タイマーを動かす。
  const complete = (indexes) => {
    if (indexes.length === 0) return;
    const sets = state.sets.map((set) => ({ ...set }));
    let { best } = state;
    let record = null;
    indexes.forEach((index) => {
      const set = sets[index];
      set.done = true;
      set.pb = set.weight > best;
      if (set.pb) {
        best = set.weight;
        record = set.weight;
      }
    });
    const last = indexes[indexes.length - 1];
    const next = sets.slice(last + 1).find((candidate) => !candidate.done);
    if (next && indexes.length === 1) next.weight = sets[last].weight;
    update(
      {
        sets,
        best,
        rest: FULL_REST_SECONDS,
        touched: true,
        toast: record === null ? state.toast : showToast(t.record(formatWeight(record))),
      },
      { reveal: true },
    );
  };

  const undo = (index) => {
    const sets = state.sets.map((set) => ({ ...set }));
    sets[index].done = false;
    sets[index].pb = false;
    const best = Math.max(DEMO_BEST_WEIGHT, ...sets.filter((set) => set.pb).map((set) => set.weight));
    update({ sets, best, touched: true }, { reveal: true });
  };

  const actions = {
    adjust: (el) => adjust(el.dataset.target, Number(el.dataset.delta)),
    load: (el) => {
      if (el.dataset.value) setActiveValue('w', Number(el.dataset.value));
    },
    complete: () => {
      const index = activeIndexOf(state.sets);
      if (index !== -1) complete([index]);
    },
    'as-previous': () => {
      const index = activeIndexOf(state.sets);
      if (index !== -1) complete(asPreviousIndexes(state.sets, index));
    },
    toggle: (el) => {
      const index = Number(el.dataset.index);
      if (state.sets[index].done) undo(index);
      else complete([index]);
    },
    rest: (el) => {
      if (state.rest !== null) update({ rest: Math.max(1, state.rest + Number(el.dataset.delta)) });
    },
    'rest-close': () => update({ rest: null }),
    reset: () => {
      clearTimeout(toastTimer);
      resetEl.blur();
      state = createInitialState();
      render({ reveal: true });
    },
  };

  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (el && !el.disabled) actions[el.dataset.action](el);
  });

  // 直接入力: 打っている間は値だけを持ち、欄を離れたら（Enter でも）表示を整える。
  root.addEventListener('input', (event) => {
    const { input } = event.target.dataset;
    const index = activeIndexOf(state.sets);
    if (!input || index === -1) return;
    const value = Number(event.target.value.replace(',', '.'));
    if (!Number.isFinite(value) || event.target.value.trim() === '') return;
    if (input === 'w' && value < 0) return;
    if (input === 'r' && (value < 1 || !Number.isInteger(value))) return;
    state.sets[index] = { ...state.sets[index], [input === 'w' ? 'weight' : 'reps']: value };
    state.touched = true;
    resetEl.hidden = false;
    updateActiveExtras(rowsEl.querySelector('.set-active'), index);
  });

  // ここで描き直すと、欄から直接押したボタンが作り直されてクリックが失われるので、欄の表示だけ整える。
  root.addEventListener('change', (event) => {
    const { input } = event.target.dataset;
    const set = state.sets[activeIndexOf(state.sets)];
    if (!input || !set) return;
    event.target.value = input === 'w' ? formatWeight(set.weight) : String(set.reps);
  });

  root.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && event.target.dataset.input) event.target.blur();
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

  render({ reveal: true });
})();
