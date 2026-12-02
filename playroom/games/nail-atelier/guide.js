'use strict';

(() => {
  const key = 'nail-atelier-first-guide-v1';
  const steps = ['station', 'brief', 'practice', 'service', 'receipt'];
  const states = [...steps, 'done', 'skipped', 'idle'];
  const panel = $('#first-guide');
  const button = $('#guide-action');
  const dialog = $('#dialog');
  let target = null;

  function read() {
    try {
      const value = localStorage.getItem(key);
      if (states.includes(value)) return value;
      return localStorage.getItem(KEY) ? 'idle' : 'station';
    } catch { return 'station'; }
  }
  let step = read();
  function remember() {
    try { localStorage.setItem(key, step); } catch { /* The guide still works for this visit. */ }
  }
  function highlight(element) {
    if (target === element) return;
    target?.classList.remove('guide-target');
    target = element;
    target?.classList.add('guide-target');
  }
  function setStep(next) {
    step = next;
    remember();
    render();
  }
  function practice() {
    if (state.lane !== 'nail') {
      const care = state.care[state.lane];
      if (!$('#next').disabled && care.stage < 2) {
        return ['这一步已完成', '点亮的「下一步」会带你进入下一项护理。', $('#next')];
      }
      if (care.stage === 2 && !$('#next').disabled) {
        return ['这单可以交付了', '点击结算，看顾客给了几颗星。', $('#next')];
      }
      const instructions = state.lane === 'foot'
        ? ['按顾客心愿选浴盐和水温，再按住盆中的虚线圈，划一个大圈。', '在足背标记处来回揉擦，把磨砂颗粒推开。', '按住亮圈，力度指针进入绿色区域时松手。']
        : ['按住手背上的虚线圈，来回擦一趟，看看净手进度。', '选好客人喜欢的手霜，在一个霜点上打小圈。', '按住手背上的亮圈，看到绿色时松手。'];
      return ['亲手试一次', instructions[care.stage], $('#spa-pad')];
    }
    const a = state.active;
    const unfinished = a.nails.map((n, i) => nailSurface.progress(n, a.stage, a.selected) < 1 ? i : -1);
    const i = [2, 1, 3, 0, 4].find(index => unfinished[index] >= 0);
    if (i === undefined && a.stage < 2) {
      if (canAdvance()) return ['这一步已完成', '点击「下一步」，试试接下来的工具。', $('#next')];
      return ['换一件护理工具', '选一件还没做完的工具，接着护理。', $('#tools')];
    }
    if ($('#detail').hidden) {
      const finger = i ?? 2;
      return ['先点开一枚指甲', '点亮的是' + NAILS[finger].name + '。点它进入特写，也可以选其他手指。', $('#targets').children[finger]];
    }
    const selected = [...$('#finger-picker').children].findIndex(b => b.getAttribute('aria-pressed') === 'true');
    if (a.stage < 2 && i !== undefined && unfinished[selected] === -1) {
      return ['这枚已经做好了', '点「' + NAILS[i].name + '」，在另一枚指甲上试一笔。', $('#finger-picker').children[i]];
    }
    const instructions = a.stage === 0
      ? ['按住指尖浅色边缘，左右来回锉。看见细屑飞出后就可以松手。', '按住刷子，扫过甲面上的浅色粉屑。', '在雾面上打小圈，磨出一块亮面。'][a.selected]
      : a.stage === 1 ? '从甲根往指尖刷一笔，颜色会留在刷过的地方。'
      : a.selected === -1 ? '点已有的饰品将它取下，也可以换一件饰品试贴。'
      : a.selected >= 5 ? '在甲面上按住预览款式，松手印好。' : '按住甲面，挪到喜欢的位置，松手贴好饰品。';
    return ['亲手试一次', instructions, $('#work-pad')];
  }
  function guideContent() {
    if (step === 'station') {
      return ['先选一个工位', '想做款式就点「美甲设计」，也可以从净手或泡脚开始。', $('#service-picker')];
    }
    if (step === 'brief') {
      const o = currentOrder();
      return ['看看' + CLIENTS[o.customer].name + '的心愿', requirements(o).join('，') + '。达成全部要求可拿 ' + o.tipMax + ' 金币小费。', $('.order'), '去试一笔'];
    }
    if (step === 'practice') return practice();
    const nail = state.lane === 'nail';
    const stage = nail ? state.active.stage : state.care[state.lane].stage;
    if (!$('#next').disabled) {
      return stage === 2
        ? ['满意就可以交付', '对照顾客心愿检查一次，点击结算查看评分和小费。', $('#next')]
        : ['这一项做好了', '点击「下一步」继续这单，服务流程会标出还剩哪些项目。', $('#next')];
    }
    const tasks = nail
      ? ['用每件工具做完五指，操作区下方可以换指；三项护理做完就能涂色。', '给五指刷满甲油。有跳色要求时，先在色卡里换色。', '选中饰品或模板，在相应指甲上放好。']
      : state.lane === 'foot'
        ? ['搅匀浴盐，泡脚进度满后进入足背磨砂。', '照顾每个标记点，覆盖越完整，磨砂得分越高。', '跟着亮圈完成剩下的按压，力度越准小费越高。']
        : ['继续用温巾擦拭，进度满后进入涂抹手霜。', '选好香型，逐处把手霜推匀。', '跟着亮圈按压，力度进入绿区时松手。'];
    return ['接着完成这单', tasks[stage], $('.flow')];
  }
  function renderReceipt() {
    if ($('#guide-receipt')) return;
    const goal = nextGoal(state.total);
    const note = document.createElement('p');
    note.id = 'guide-receipt';
    note.textContent = '新手指引 5 / 5 · 这单收好啦！再赚 ' + (goal.at - state.total) + ' 营业额就能达成「' + goal.name + '」。金币可在「我的小店」升级设备。';
    $('#dismiss')?.before(note);
  }
  function writeText(element, value) {
    if (element.textContent !== value) element.textContent = value;
  }
  function render() {
    const running = steps.includes(step);
    if (running && state.receipt && modalKind === 'settled' && dialog.open) {
      if (step !== 'receipt') { step = 'receipt'; remember(); }
      renderReceipt();
    } else if (step === 'receipt' && !state.receipt) {
      step = 'done'; remember();
    }
    if (!steps.includes(step)) $('#guide-receipt')?.remove();
    panel.hidden = !steps.includes(step) || view !== 'studio' || dialog.open || step === 'receipt';
    if (panel.hidden) { highlight(null); return; }
    const [title, text, element, action] = guideContent();
    panel.dataset.step = step;
    writeText($('#guide-step'), '新手指引 ' + (steps.indexOf(step) + 1) + ' / 5');
    writeText($('#guide-title'), title);
    writeText($('#guide-text'), text);
    button.hidden = !action;
    if (action) writeText(button, action);
    highlight(element);
  }
  function reveal(element) {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight) element.scrollIntoView({block:'center', behavior:'instant'});
  }
  $('#help-guide').addEventListener('click', () => {
    if (view !== 'studio') location.hash = 'studio';
    setStep('station');
    requestAnimationFrame(() => reveal(panel));
  });
  $('#guide-skip').addEventListener('click', () => { setStep('skipped'); message('需要时，点右上角的「?」可以重看指引。'); });
  button.addEventListener('click', () => {
    if (step !== 'brief') return;
    setStep('practice');
    reveal(target);
    if (target?.matches('button,canvas')) target.focus({preventScroll:true});
  });
  $('#service-picker').addEventListener('click', e => {
    if (!e.target.closest('[data-lane]') || !steps.includes(step)) return;
    if (step !== 'service') setStep('brief');
  });
  document.addEventListener('salon:worked', () => {
    if (step === 'practice' && view === 'studio') setStep('service');
  });
  document.addEventListener('salon:settled', render);
  dialog.addEventListener('close', render);
  document.addEventListener('click', () => { if (steps.includes(step)) render(); });
  window.addEventListener('hashchange', render);
  window.addEventListener('storage', e => {
    if (e.key === key) step = read();
    if (e.key === key || e.key === KEY) render();
  });
  const changes = new MutationObserver(() => { if (steps.includes(step)) render(); });
  changes.observe($('#detail'), {attributes:true, attributeFilter:['hidden']});
  changes.observe($('#next'), {attributes:true, attributeFilter:['disabled']});
  remember();
  render();
  // A link to #studio normally scrolls straight to the workspace, below
  // the first instruction. Keep the welcome and the station choices together.
  if (step === 'station' && location.hash === '#studio') {
    window.addEventListener('load', () => requestAnimationFrame(() => {
      if (step === 'station' && view === 'studio') window.scrollTo(0, 0);
    }), {once:true});
  }
})();
