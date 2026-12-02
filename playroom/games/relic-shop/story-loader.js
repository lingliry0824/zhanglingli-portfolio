// STORY.md is the authoring source. This parser also runs in the release builder.
(function () {
  function parseStoryMarkdown(markdown) {
    const book = Object.create(null);
    let key = null;
    let lines = [];
    let fence = '';
    function finish() {
      if (!key) return;
      const value = lines.join('\n').trim();
      if (!value) throw new Error('剧情条目缺少正文：' + key);
      book[key] = value;
      lines = [];
      key = null;
    }
    for (const line of markdown.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')) {
      const marker = line.match(/^\s*(`{3,}|~{3,})/);
      if (marker) {
        if (!fence) fence = marker[1];
        else if (marker[1][0] === fence[0] && marker[1].length >= fence.length) fence = '';
        continue;
      }
      if (fence) continue;
      if (/^#{1,6}\s/.test(line)) {
        finish();
        const heading = line.match(/^####\s+.+?\s*·\s*`([A-Za-z][A-Za-z0-9._-]*)`\s*$/) ||
          line.match(/^###\s+([A-Za-z][A-Za-z0-9._-]*)\s*$/);
        if (heading) {
          key = heading[1];
          if (Object.hasOwn(book, key)) throw new Error('重复的剧情条目：' + key);
        }
      } else if (key) {
        lines.push(line);
      }
    }
    finish();
    if (!Object.keys(book).length) throw new Error('STORY.md 中没有可读取的剧情条目');
    return Object.freeze(book);
  }

  function validateCatalog(book) {
    const chapters = new Map();
    const pages = [];
    for (const [key, value] of Object.entries(book)) {
      if (!key.startsWith('story.')) continue;
      const match = /^story\.([A-Za-z][\w-]*)(?:\.(ch|note)([1-9]\d*))?$/.exec(key);
      if (!match) throw Error('故事或章节编号有误：' + key);
      const [title, rule = '', ...body] = value.split('\n');
      if (!title.trim() || !body.join('\n').trim()) throw Error('请补全标题和正文：' + key);
      const [, id, kind] = match;
      if (!kind) {
        if (!/^房间[：:]\s*[0-3]\s*$/.test(rule)) throw Error('卷的第二行应填写所在房间：' + key);
        chapters.set(id, []);
      } else {
        const trigger = /^触发[：:]\s*(.+)$/.exec(rule);
        if (!trigger) throw Error('章节的第二行应填写触发条件：' + key);
        pages.push({key, id, kind, needs: trigger[1].split('+').map(word => word.trim())});
      }
    }
    if (!chapters.size) throw Error('没有找到故事卷');
    const finished = new Set();
    for (const page of pages) {
      if (!chapters.has(page.id)) throw Error('找不到章节所属的卷：' + page.key);
      if (page.kind === 'ch') chapters.get(page.id).push(page);
      for (const need of page.needs) {
        const prior = /^story\.([\w-]+)\.done$/.exec(need);
        if (prior ? chapters.has(prior[1]) : /^room\.[0-3]$/.test(need) || Object.hasOwn(book, 'event.' + need)) continue;
        throw Error(page.key + ' 使用了未知触发：' + need);
      }
    }
    for (const [id, list] of chapters) if (!list.length) throw Error('故事缺少章节：story.' + id);
    // Check story-completion dependencies as a set so sequels may precede earlier volumes in the file.
    let previousSize;
    do {
      previousSize = finished.size;
      for (const [id, list] of chapters) {
        if (list.every(page => page.needs.every(need => !need.startsWith('story.') || finished.has(need)))) {
          finished.add('story.' + id + '.done');
        }
      }
    } while (previousSize !== finished.size);
    if (finished.size !== chapters.size) throw Error('章节之间存在无法开启的完卷依赖');
    return book;
  }

  if (typeof window === 'undefined' && typeof module === 'object' && module.exports) {
    module.exports = { parseStoryMarkdown, validateCatalog };
    return;
  }

  const fallback = Object.freeze(Object.assign(Object.create(null), window.bundledStoryBook));
  window.storyBook = fallback;
  window.storyText = key => window.storyBook[key] ?? fallback[key] ?? '〔缺少文案：' + key + '〕';
  const localPreview = /^https?:$/.test(location.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  let lastSource = '';
  let pending;

  async function refresh() {
    if (!localPreview) return window.storyBook;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch('STORY.md', { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const source = await response.text();
      if (source !== lastSource) {
        const next = validateCatalog(parseStoryMarkdown(source));
        window.storyBook = next;
        lastSource = source;
        window.dispatchEvent(new Event('storybookchange'));
      }
    } catch (error) {
      // An incomplete editor save, offline visit or failed request keeps the last good edition.
      console.warn('未载入新版 STORY.md，沿用当前剧情。', error.message);
    } finally {
      clearTimeout(timeout);
    }
    return window.storyBook;
  }
  window.refreshStoryBook = () => {
    if (!pending) pending = refresh().finally(() => { pending = null; });
    return pending;
  };
  window.storyBookReady = window.refreshStoryBook();

  async function startGame() {
    await window.storyBookReady;
    const sources = document.getElementById('game-scripts').content.querySelectorAll('script[src]');
    for (const source of sources) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.async = false;
        script.onload = resolve;
        script.onerror = () => reject(new Error(source.getAttribute('src')));
        script.src = source.getAttribute('src');
        document.body.append(script);
      });
    }
    if (localPreview) {
      const check = () => { if (!document.hidden) window.refreshStoryBook(); };
      setInterval(check, 3000);
      document.addEventListener('visibilitychange', check);
    }
  }
  startGame().catch(error => {
    const status = document.createElement('p');
    status.textContent = '游戏脚本未能加载：' + error.message + '。请刷新后重试。';
    document.body.prepend(status);
  });
})();
