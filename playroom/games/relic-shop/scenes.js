// Only discoveries made during this visit belong to the player. The manuscript can
// change underneath an open archive without replaying the gestures that unlocked it.
const roomStories = window.roomStories = (() => {
  const discoveries = new Set();
  const earnedChapters = new Set();
  const finishedVolumes = new Set();
  const ordinals = new Intl.NumberFormat('zh-CN-u-nu-hanidec', { useGrouping: false });
  let stories = [];
  let host, currentRoom, archive, archiveId;

  function readManuscript() {
    const entries = Object.entries(window.storyBook);
    const chapters = new Map();
    const catalog = [];
    for (const [key, value] of entries) {
      const match = /^story\.([a-zA-Z][\w-]*)(?:\.(ch|note)([1-9]\d*))?$/.exec(key);
      if (!match) continue;
      const [, id, kind, sequence] = match;
      const [title, rule = '', ...body] = value.split('\n');
      if (!kind) {
        const room = /^房间[：:]\s*([0-3])\s*$/.exec(rule);
        if (room) catalog.push({ id, title, room: Number(room[1]), summary: body.join('\n').trim() });
      } else {
        const trigger = /^触发[：:]\s*(.+)$/.exec(rule);
        if (!trigger) continue;
        if (!chapters.has(id)) chapters.set(id, []);
        chapters.get(id).push({
          key, kind, sequence: Number(sequence), title, text: body.join('\n').trim(),
          needs: trigger[1].split('+').map(s => s.trim())
        });
      }
    }
    return catalog.map(story => {
      const pages = (chapters.get(story.id) || []).sort((a, b) => a.sequence - b.sequence);
      return { ...story, chapters: pages.filter(p => p.kind === 'ch'), notes: pages.filter(p => p.kind === 'note') };
    }).filter(story => story.chapters.length);
  }

  function progress() {
    const facts = new Set([...discoveries, ...finishedVolumes]);
    const lengths = new Map();
    // A finished volume can open a sequel, including one listed earlier in the manuscript.
    let changed;
    do {
      changed = false;
      for (const story of stories) {
        const locked = story.chapters.findIndex(page => !earnedChapters.has(page.key) && page.needs.some(key => !facts.has(key)));
        const count = locked < 0 ? story.chapters.length : locked;
        for (const page of story.chapters.slice(0, count)) earnedChapters.add(page.key);
        lengths.set(story.id, count);
        const end = 'story.' + story.id + '.done';
        if (locked < 0 && !facts.has(end)) { facts.add(end); finishedVolumes.add(end); changed = true; }
      }
    } while (changed);
    return { facts, lengths };
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  const chapterTitle = (page, index) => '第' + (index < 10 ? ordinals.format(index) : index) + '章 · ' + page.title;
  function eventLabel(key) {
    const label = window.storyBook['event.' + key];
    if (label) return label.split('\n')[0];
    const prerequisite = stories.find(s => 'story.' + s.id + '.done' === key);
    return prerequisite ? '读完《' + prerequisite.title + '》' : '';
  }

  function drawArchive({ facts, lengths }) {
    const story = stories.find(s => s.id === archiveId);
    const count = lengths.get(archiveId);
    if (!story || !count) { archive.close(); return; }
    const chapters = element('ol');
    for (const [index, page] of story.chapters.slice(0, count).entries()) {
      const row = element('li', index + 1 === count ? 'current' : '');
      row.append(element('b', '', chapterTitle(page, index + 1)), element('span', '', page.text));
      chapters.append(row);
    }
    const notes = story.notes.filter(page => page.needs.every(key => facts.has(key)));
    const close = element('button', 'story-close', '合上');
    close.type = 'button';
    close.onclick = () => archive.close();
    archive.replaceChildren(element('h2', '', story.title), element('p', 'story-logline', story.summary), chapters);
    if (notes.length) {
      archive.append(element('h3', 'story-notes-title', '随卷旁证'));
      for (const page of notes) archive.append(element('b', '', page.title), element('p', 'story-note', page.text));
    }
    archive.append(close);
  }

  function openArchive(id) {
    archiveId = id;
    if (!archive) {
      archive = element('dialog', 'story-archive');
      archive.setAttribute('aria-label', '故事收录');
      document.body.append(archive);
    }
    drawArchive(progress());
    if (!archive.open) archive.showModal();
  }

  function draw() {
    const state = progress();
    if (archive?.open) drawArchive(state);
    if (!host?.isConnected || !host.querySelector('nav')) return;
    // Never detach the clicked object, an active drag target or the workbench.
    host.querySelectorAll('.room-story,.story-index').forEach(node => node.remove());
    const opened = stories.filter(s => state.lengths.get(s.id));
    if (currentRoom === 0) {
      const index = element('section', 'story-index');
      index.setAttribute('aria-label', '夜航街异闻录 · 收录');
      index.append(element('h2', '', '夜航街异闻录 · 故事收录'));
      const list = element('ol');
      for (const story of opened) {
        const count = state.lengths.get(story.id);
        const button = element('button');
        button.type = 'button';
        button.dataset.story = story.id;
        button.append(element('span', 'story-name', story.title),
          element('span', 'story-state open', chapterTitle(story.chapters[count - 1], count)),
          element('span', 'story-chevron', '›'));
        button.onclick = () => openArchive(story.id);
        const row = element('li');
        row.append(button);
        list.append(row);
      }
      index.append(opened.length ? list : element('p', '', '找到第一条线索后，故事会收进这里。'));
      host.querySelector('h1').after(index);
    }
    for (const story of opened.filter(s => s.room === currentRoom)) {
      const count = state.lengths.get(story.id);
      const page = story.chapters[count - 1];
      const next = story.chapters[count];
      const panel = element('section', 'room-story' + (next ? '' : ' room-story-complete'));
      panel.setAttribute('aria-label', story.title);
      panel.append(element('h2', '', story.title), element('p', 'room-story-chapter', chapterTitle(page, count)),
        element('p', 'room-story-copy', page.text));
      if (next) {
        const hints = next.needs.filter(key => !state.facts.has(key)).map(eventLabel).filter(Boolean);
        if (hints.length) panel.append(element('p', 'room-story-next', '待查 · ' + hints.join('；')));
      }
      host.querySelector('nav').before(panel);
    }
  }

  function refresh() { stories = readManuscript(); draw(); }
  window.addEventListener('storybookchange', refresh);
  refresh();
  return {
    reset() {
      discoveries.clear();
      earnedChapters.clear();
      finishedVolumes.clear();
      archive?.remove();
      archive = archiveId = host = currentRoom = undefined;
    },
    mount(room, target) { currentRoom = room; host = target; discoveries.add('room.' + room); draw(); },
    focusObject(target) {
      const nav = target.querySelector('nav');
      if (nav) target.querySelectorAll('.room-story').forEach(panel => nav.before(panel));
    },
    reveal(key) {
      if (!discoveries.has(key)) { discoveries.add(key); draw(); }
      const entry = window.storyBook['event.' + key] || '';
      return entry.split('\n').slice(1).join('\n').trim();
    },
    list() {
      const { lengths } = progress();
      return stories.map(s => ({ id: s.id, title: s.title, room: s.room, opened: lengths.get(s.id) > 0,
        chapter: lengths.get(s.id) }));
    }
  };
})();
