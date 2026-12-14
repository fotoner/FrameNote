'use strict';
async function start(DATA) {
  const $ = (id) => document.getElementById(id),
    video = $('film'),
    F = DATA?.fps,
    N = DATA?.frames,
    ctx = $('ink').getContext('2d');
  const bridge = window.webkit.messageHandlers.review;
  const native = (action, value = null) => bridge.postMessage({ action, value });
  const pad = (n, d = 2) => String(n).padStart(d, '0');
  const stamp = (f, fine = true, fps = F) => {
    let t = Math.round((f * 1000) / fps);
    return (
      (t >= 3600000 ? pad(Math.floor(t / 3600000)) + ':' : '') +
      pad(Math.floor(t / 60000) % 60) +
      ':' +
      pad(Math.floor(t / 1000) % 60) +
      (fine ? '.' + pad(t % 1000, 3) : '')
    );
  };
  const limit = (f) => Math.min(N - 1, Math.max(0, Math.round(f)));
  const cut = (f) => DATA.cuts.find((c) => f < c.end) || DATA.cuts.at(-1);
  const here = () => limit(Math.floor(video.currentTime * F + 0.0001));
  const el = (tag, cls = '', s = '') => {
    const it = document.createElement(tag);
    it.className = cls;
    it.textContent = s;
    return it;
  };
  const styles = {
    compare: 'M12 2v20M9 5H3v14h6M15 5h6v14h-6',
    folder: 'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10H3Z M3 10h18',
    tune: 'M3 7h5m4 0h9M3 17h10m4 0h4 M8 7a2 2 0 1 0 4 0 2 2 0 1 0 -4 0 M13 17a2 2 0 1 0 4 0 2 2 0 1 0 -4 0',
    play: 'M6 3.5L20 12 6 20.5Z',
    pause: 'M6 4h4v16H6z M14 4h4v16h-4z',
    prev: 'M5 5v14M19 5L9 12l10 7Z',
    next: 'M19 5v14M5 5l10 7-10 7Z',
    back: 'M15 6l-6 6 6 6',
    forward: 'M9 6l6 6-6 6',
    draw: 'M4 20l4.5-1 12-12-3.5-3.5-12 12z M14.5 6l3.5 3.5',
    undo: 'M9 5L3 11l6 6M4 11h10q7 0 7 8',
    heart: 'M12 20S3 15 3 8.5a4.7 4.7 0 0 1 9-1.8 4.7 4.7 0 0 1 9 1.8C21 15 12 20 12 20Z',
    flag: 'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
    beat: 'M2 12h4l3-9 5 18 3-9h5',
    long: 'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0 M12 7v5l4 2',
    minus: 'M4 12H20 M16 3v4M14 5h4M7 16v5M4.5 18.5h5',
    plus: 'M10 3c0 6 3 9 8 9-5 0-8 3-8 9 0-6-3-9-8-9 5 0 8-3 8-9ZM19 2v5m-2.5-2.5h5',
    sound: 'M3 9h4l5-4v14l-5-4H3Z M16 9q3 3 0 6M19 6q6 6 0 12',
    mute: 'M3 9h4l5-4v14l-5-4H3Z M16 10l5 5m0-5-5 5',
    chapters: 'M4 5h16v14H4Z M4 10h16M10 10v9M8 5l3 5M14 5l3 5',
    loop: 'M4 10V8q0-3 3-3h13l-3-3m3 3-3 3M20 14v2q0 3-3 3H4l3 3m-3-3 3-3',
    replay: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
    cut: 'M7 5H3v14h4m10 0h4V5h-4M8 12h8',
    down: 'M6 9l6 6 6-6',
    copy: 'M8 8h12v13H8Z M4 16H3V3h12v1',
    keys: 'M2 5h20v14H2Z M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
    ok: 'M4 12l5 5L20 6',
    trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
    x: 'M5 5l14 14M5 19L19 5',
    chat: 'M6 4h12q3 0 3 3v8q0 3-3 3h-8l-6 4v-5q-1-1-1-2V7q0-3 3-3ZM8 9h8M8 13h5',
  };
  function icon(id, size = 17) {
    let i = el('i');
    i.innerHTML =
      '<svg width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 24 24" fill="' +
      (['play', 'pause'].includes(id) ? 'currentColor' : 'none') +
      '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="' +
      styles[id] +
      '"/></svg>';
    return i;
  }
  for (const it of document.querySelectorAll('[data-i]')) {
    const pic = icon(it.dataset.i, it.matches('.central *') ? 19 : 17);
    if (it.tagName === 'I') it.replaceWith(pic);
    else {
      it.prepend(pic);
      if (it.title) it.setAttribute('aria-label', it.title);
    }
  }
  $('open').onclick = () => {
    video.pause();
    native('open');
  };
  $('choose').onclick = $('open').onclick;
  if (!DATA) {
    $('landing').hidden = false;
    for (const id of ['status', 'keys', 'copy', 'open']) $(id).hidden = true;
    return;
  }
  const thumbs = new Map();
  async function thumbnail(img, f) {
    img.dataset.f = String(f);
    if (!thumbs.has(f)) {
      if (thumbs.size > 320) thumbs.delete(thumbs.keys().next().value);
      thumbs.set(f, native('image', Math.min(DATA.duration, (f + 0.35) / F)));
    }
    const url = await thumbs.get(f);
    if (url && img.dataset.f === String(f)) img.src = url;
  }
  let hoverTimer;
  function hoverThumb(f) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => thumbnail($('hover').firstChild, f), 85);
  }
  const tags = [
    ['좋아요', 'heart', '#61dfba'],
    ['아쉬워요', 'flag', '#ff8077'],
    ['박자 어긋남', 'beat', '#ffc06c'],
    ['너무 길어요', 'long', '#eab67b'],
    ['효과 과다', 'minus', '#bf9dfd'],
    ['효과 부족', 'plus', '#a7b7fc'],
    ['메모', 'chat', '#d1d2d6'],
  ];
  const defaults = tags.slice(0, 6).map((t) => t[0]);
  if (DATA.labels) DATA.labels.forEach((name, i) => (tags[i][0] = name));
  const segment = DATA.timedCuts ? '컷' : '구간';
  const spacing = Math.max(1, Math.ceil(DATA.cuts.length / 120));
  const chapters = DATA.cuts
    .filter((c, i) => i % spacing === 0)
    .map((c) => [c.start, DATA.timedCuts ? '컷 ' + c.id : '구간 ' + c.id]);
  function labelsInput(names) {
    $('fields').replaceChildren();
    names.forEach((label, i) => {
      const row = el('label', 'row'),
        input = el('input');
      input.maxLength = 14;
      input.value = label;
      row.append(el('kbd', '', String(i + 1)), input);
      $('fields').append(row);
    });
  }
  $('tune').onclick = () => {
    pause();
    labelsInput(tags.slice(0, 6).map((t) => t[0]));
    $('prefs').showModal();
  };
  $('dismiss').onclick = () => $('prefs').close();
  $('restore').onclick = () => labelsInput(defaults);
  $('apply').onclick = async () => {
    const names = [...$('fields').querySelectorAll('input')].map((input) => input.value.trim());
    if (names.includes('') || names.includes('메모') || new Set(names).size !== 6) {
      $('fields').querySelector('input').setCustomValidity('빈칸, 메모, 중복 이름은 사용할 수 없습니다.');
      $('fields').querySelector('input').reportValidity();
      return;
    }
    try {
      await native('labels', names);
      names.forEach((name, i) => {
        tags[i][0] = name;
        $('quick').children[i].childNodes[1].textContent = name;
      });
      if (selected && storedCategory !== null) tag = tags.findIndex((t) => t[0] === storedCategory);
      $('prefs').close();
      refreshList();
      sync();
    } catch (e) {
      $('prefs').close();
      toast(e.message || String(e));
    }
  };
  if (DATA.timedCuts) {
    document.querySelector('[data-scope="cut"]').textContent = '이 컷';
    $('selectCut').lastChild.nodeValue = '현재 컷 선택';
  }
  chapters.forEach(([f, name]) => $('chapter').append(new Option(stamp(f, false) + '   ' + name, String(f))));
  for (let j = 0; j < 6; j++) {
    let b = el('button');
    b.style.setProperty('--tag', tags[j][2]);
    b.append(icon(tags[j][1]), el('span', '', tags[j][0]), el('kbd', '', String(j + 1)));
    b.onclick = () => quick(j);
    $('quick').append(b);
  }
  let notes = [],
    selected = null,
    anchor = null,
    scope = 'point',
    span = null,
    loop = null,
    tag = 6,
    pen = false,
    strokes = [],
    line = null;
  let storedCategory = null,
    inPoint = null,
    readingReference = false;
  const comparison = createComparison({
    $,
    native,
    video,
    data: DATA,
    validNotes,
    toast,
    onChange: () => {
      readingReference = false;
      if (comparison.source && starter) seek(0);
      refreshList();
      size();
    },
  });
  let ready = false,
    loading = true,
    revision = 0,
    updated = 0,
    saving = false,
    failed = false,
    undoOp = null,
    timer,
    dirty = false,
    starter = true,
    drag = null,
    oldFrame = -1;
  const current = () => anchor ?? here();
  function target() {
    const f = current(),
      c = cut(f);
    if (scope === 'all') return [0, N];
    if (scope === 'range' && span) return span;
    if (scope === 'cut') return [c.start, c.end];
    return [f, f + 1];
  }
  const interval = (a, b) => stamp(a) + ' – ' + stamp(b);
  function label(n) {
    return n.scope === 'all'
      ? '전체'
      : n.scope === 'point'
        ? stamp(n.frame)
        : interval(n.startFrame, n.endFrameExclusive);
  }
  const orderNotes = (sort = 'time', items = notes) =>
    items
      .slice()
      .sort((a, b) =>
        sort === 'time'
          ? (a.scope === 'all' ? -1 : a.startFrame) - (b.scope === 'all' ? -1 : b.startFrame) ||
            a.created.localeCompare(b.created)
          : b.modified.localeCompare(a.modified)
      );
  function toast(s, fn = null, explain = null) {
    $('explain').hidden = !explain;
    $('explain').onclick = () => {
      $('toast').hidden = true;
      if (explain) explain();
    };
    clearTimeout(timer);
    $('msg').textContent = s;
    $('undo').hidden = !fn;
    undoOp = fn;
    $('toast').hidden = false;
    timer = setTimeout(
      () => {
        $('toast').hidden = true;
        undoOp = null;
      },
      fn ? 6000 : 2400
    );
  }
  $('undo').onclick = () => {
    const op = undoOp;
    undoOp = null;
    $('toast').hidden = true;
    if (op) op();
  };
  function state(s, bad = false) {
    const status = $('status');
    status.textContent = s;
    status.disabled = loading;
    status.className = 'flat ' + (bad ? 'bad' : 'ok');
    if (!bad) status.prepend(icon('ok', 15));
    status.title = bad && ready ? '저장 다시 시도' : 'Finder에서 저장 위치 보기';
  }
  let lastBusy = false;
  function updateBusy() {
    const v = !!(dirty || failed || saving || revision !== updated);
    if (lastBusy !== v) {
      lastBusy = v;
      native('busy', v);
    }
  }
  async function flush() {
    if (saving || !ready) return;
    saving = true;
    updateBusy();
    try {
      while (updated < revision) {
        state('저장 중…');
        const seq = revision;
        await native('save', {
          format: 'framenote-1',
          video: DATA.file,
          width: DATA.width,
          height: DATA.height,
          coordinateSystem: 'top-left normalized xy',
          videoSHA256: DATA.sha,
          fps: F,
          frameCount: N,
          updatedAt: new Date().toISOString(),
          notes: orderNotes(),
        });
        updated = seq;
        failed = false;
      }
      state(notes.length ? '파일에 저장됨' : '로컬 저장');
    } catch (e) {
      failed = true;
      state('저장 실패 · 재시도', true);
      toast(String(e.message || e));
    } finally {
      saving = false;
      updateBusy();
    }
  }
  function persist() {
    revision++;
    refreshList();
    flush();
  }
  $('status').onclick = () => {
    if (failed && ready) flush();
    else native('reveal');
  };
  function mark() {
    const [a, b] = target(),
      f = scope === 'all' ? null : current(),
      stampISO = new Date().toISOString();
    const before = notes.find((n) => n.id === selected);
    const rangeCuts =
      scope === 'all' || !DATA.timedCuts ? [] : DATA.cuts.filter((c) => c.end > a && c.start < b);
    const near =
      f === null || !DATA.accents.length
        ? null
        : DATA.accents.reduce((x, y) => (Math.abs(x[0] - f) < Math.abs(y[0] - f) ? x : y));
    const referenceVideo = before ? before.referenceVideo : comparison.source?.file.normalize('NFC');
    return {
      ...(referenceVideo ? { referenceVideo } : {}),
      id: before?.id ?? crypto.randomUUID(),
      created: before?.created ?? stampISO,
      modified: stampISO,
      scope,
      frame: f,
      startFrame: a,
      endFrameExclusive: b,
      startSeconds: +(a / F).toFixed(6),
      endSecondsExclusive: +(b / F).toFixed(6),
      time: f === null ? '전체' : stamp(f),
      category: storedCategory ?? tags[tag][0],
      comment: $('note').value.trim(),
      strokes: structuredClone(strokes),
      cuts: rangeCuts.map((c) => c.id),
      materials: [...new Set(rangeCuts.flatMap((c) => c.assets.split(' / ')).filter(Boolean))],
      nearestAccent: near ? { frame: near[0], effect: near[1], offsetFrames: f - near[0] } : null,
    };
  }
  function commit() {
    if (!ready || (!strokes.length && !$('note').value.trim() && tag === 6)) return false;
    const n = mark(),
      idx = notes.findIndex((v) => v.id === n.id),
      old = notes[idx];
    if (idx >= 0) notes[idx] = n;
    else notes.push(n);
    readingReference = false;
    reset();
    persist();
    const explain =
      !old && !n.comment && !n.strokes.length
        ? () =>
            confirmMove(() => {
              startEdit(n);
              $('note').focus();
            })
        : null;
    toast(
      label(n) + '  ·  ' + n.category,
      () => {
        if (old) notes[notes.indexOf(n)] = old;
        else notes = notes.filter((v) => v !== n);
        if (n.id === selected) reset();
        persist();
      },
      explain
    );
    return true;
  }
  function quick(i) {
    if (!ready) return;
    if (!video.paused && selected && !dirty) reset();
    tag = i;
    storedCategory = null;
    if (selected || dirty) {
      if (!selected && scope !== 'all') anchor = current();
      dirty = true;
      sync();
      return;
    }
    commit();
  }
  function togglePen(on) {
    pen = on;
    $('ink').classList.toggle('drawing', on);
    $('pen').classList.toggle('on', on);
    if (on) {
      if (starter) seek(here());
      pause();
      if (scope === 'all') scope = 'point';
    }
    sync();
  }
  function reset() {
    inPoint = null;
    selected = null;
    anchor = null;
    scope = 'point';
    span = null;
    loop = null;
    storedCategory = null;
    strokes = [];
    line = null;
    tag = 6;
    dirty = false;
    $('note').value = '';
    $('note').blur();
    togglePen(false);
    paint();
    refreshList();
  }
  $('save').onclick = commit;
  $('cancel').onclick = () => {
    if (dirty) confirmMove(reset);
    else reset();
  };
  function startEdit(n) {
    reset();
    pause();
    selected = n.id;
    scope = n.scope;
    storedCategory = n.category;
    tag = tags.findIndex((t) => t[0] === n.category);
    anchor = n.frame;
    if (n.scope === 'range') span = [n.startFrame, n.endFrameExclusive];
    $('note').value = n.comment;
    strokes = structuredClone(n.strokes);
    if (anchor !== null) seek(anchor);
    sync();
    refreshList();
    paint();
  }
  function remove(n) {
    if (selected === n.id) reset();
    notes = notes.filter((v) => v.id !== n.id);
    persist();
    toast('의견을 삭제했습니다', () => {
      notes.push(n);
      persist();
    });
  }
  function confirmMove(fn) {
    if (!dirty) {
      fn();
      return;
    }
    $('ask').showModal();
    $('commit').disabled = $('save').disabled;
    $('stay').onclick = () => $('ask').close();
    $('discard').onclick = () => {
      $('ask').close();
      reset();
      fn();
    };
    $('commit').onclick = () => {
      $('ask').close();
      commit();
      fn();
    };
  }
  function openItem(n) {
    confirmMove(() => {
      readingReference = false;
      startEdit(notes.find((item) => item.id === n.id) ?? n);
    });
  }
  $('primaryNotes').onclick = () => {
    readingReference = false;
    refreshList();
  };
  $('referenceNotes').onclick = () => {
    readingReference = true;
    refreshList();
  };
  function referenceList(list, ref) {
    list.replaceChildren();
    for (const n of orderNotes($('order').value, ref.notes)) {
      const row = el('div', 'card prior');
      const body = el('div', 'body');
      body.append(el('div', 'name', n.category));
      if (n.frame !== null) {
        const seconds = Math.min(ref.duration, (n.frame + 0.5) / ref.fps);
        const img = el('img');
        img.alt = '';
        row.append(img);
        native('referenceImage', Math.min(ref.duration, (n.frame + 0.35) / ref.fps))
          .then((url) => {
            if (url) img.src = url;
          })
          .catch(() => {});
        const time = (f) => stamp(f, true, ref.fps);
        body.append(
          el(
            'time',
            '',
            n.scope === 'point' ? time(n.frame) : time(n.startFrame) + ' – ' + time(n.endFrameExclusive)
          )
        );
        row.tabIndex = 0;
        row.setAttribute('role', 'button');
        row.onclick = () => {
          if (seconds >= DATA.duration) {
            toast('현재 영상의 길이를 벗어난 의견입니다.');
            return;
          }
          pause();
          prepareSeek();
          seekTime(seconds);
          sync();
          for (const card of list.children) card.classList.toggle('selected', card === row);
        };
        row.onkeydown = (e) => {
          if (e.key === 'Enter') row.click();
        };
      } else row.append(el('div', 'whole', '전체'));
      if (n.comment) body.append(el('p', '', n.comment));
      if (n.strokes.length) body.append(el('p', 'tiny', n.strokes.map(describeDrawing).join(' / ')));
      row.append(body);
      list.append(row);
    }
  }
  function refreshList() {
    $('count').textContent = notes.length;
    $('copy').disabled = !notes.length;
    const ref = comparison.source;
    $('listTitle').hidden = !!ref?.notes.length;
    $('sources').hidden = !ref?.notes.length;
    $('primaryNotes').textContent = '현재 의견 ' + notes.length;
    $('referenceNotes').textContent = '비교본 의견 ' + (ref?.notes.length || 0);
    $('primaryNotes').classList.toggle('on', !readingReference);
    $('referenceNotes').classList.toggle('on', readingReference);
    $('copy').lastChild.nodeValue = ref ? '현재 의견 복사' : '피드백 복사';
    const list = $('items');
    list.replaceChildren();
    $('pins').replaceChildren();
    if (!notes.length) {
      let e = el('div', 'empty');
      e.append(icon('chat'), el('div', '', '보면서 숫자 키 1–6으로 표시해 보세요.'));
      list.append(e);
    }
    for (const n of orderNotes($('order').value)) {
      let t = tags.find((a) => a[0] === n.category) || tags[6];
      const row = el('div', 'card' + (n.id === selected ? ' selected' : ''));
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.style.setProperty('--tag', t[2]);
      const body = el('div', 'body'),
        name = el('div', 'name', n.category);
      if (n.strokes.length) name.append(icon('draw', 13));
      body.append(name, el('time', '', label(n)));
      if (n.comment) body.append(el('p', '', n.comment));
      if (n.frame !== null) {
        const img = el('img');
        thumbnail(img, n.frame);
        img.alt = '';
        row.append(img);
        const pin = el('button', 'pin');
        pin.style.left = (100 * n.frame) / N + '%';
        pin.style.setProperty('--mark', t[2]);
        pin.title = label(n) + ' · ' + n.category + ' ' + n.comment;
        pin.dataset.note = n.id;
        pin.onclick = (e) => {
          if (e.detail === 0) openItem(n);
        };
        $('pins').append(pin);
      } else row.append(el('div', 'whole', '전체'));
      const del = el('button', 'flat icon');
      del.append(icon('trash', 15));
      del.title = '삭제';
      del.onclick = (e) => {
        e.stopPropagation();
        if (selected === n.id && dirty) confirmMove(() => remove(n));
        else remove(n);
      };
      row.onclick = () => openItem(n);
      row.onkeydown = (e) => {
        if (e.target === row && e.key === 'Enter') {
          e.preventDefault();
          openItem(n);
        }
      };
      row.append(body, del);
      list.append(row);
    }
    if (readingReference && ref) referenceList(list, ref);
    else if (selected) list.querySelector('.selected')?.scrollIntoView({ block: 'nearest' });
    drawWave();
  }
  $('order').onchange = refreshList;
  $('copy').onclick = async () => {
    try {
      if (!(await native('copy', feedbackText(DATA, orderNotes(), label)))) throw Error();
      toast('현재 영상의 피드백을 복사했습니다');
    } catch {
      toast('복사할 수 없습니다');
    }
  };
  $('note').onfocus = () => {
    pause();
    if (scope !== 'all') {
      anchor = current();
      if (starter || anchor !== here()) seek(anchor);
    }
    sync();
  };
  $('note').oninput = () => {
    dirty = !!selected || !!$('note').value.trim() || !!strokes.length || tag !== 6;
    sync();
  };
  $('note').onblur = () => {
    if (!dirty && !selected && !span && scope === 'point' && !pen) anchor = null;
  };
  for (const b of document.querySelectorAll('[data-scope]'))
    b.onclick = () => {
      let type = b.dataset.scope;
      if (type === 'all' && strokes.length) {
        toast('화면 표시가 있는 의견은 특정 시점에 남겨 주세요.');
        return;
      }
      if (type !== 'all') {
        pause();
        if (type === 'range' && !strokes.length) anchor = span[0];
        else if (!strokes.length) anchor = here();
        else anchor = current();
        if (starter || anchor !== here()) seek(anchor);
      }
      if (type === 'all') {
        anchor = null;
        togglePen(false);
      }
      scope = type;
      if (type !== 'range') span = null;
      inPoint = null;
      if (selected) dirty = true;
      loop = null;
      sync();
    };
  function sync() {
    const [a, b] = target(),
      f = current();
    $('title').textContent = selected ? '의견 수정' : '의견 작성';
    $('cancel').hidden = !selected && !dirty;
    $('instant').textContent = selected || dirty ? '분류 선택' : '누르면 바로 저장';
    $('save').disabled = !ready || (!strokes.length && !$('note').value.trim() && tag === 6);
    $('save').firstChild.nodeValue = selected ? '수정 저장 ' : '의견 저장 ';
    for (let [j, btn] of [...$('quick').children].entries()) {
      btn.disabled = !ready;
      btn.classList.toggle('active', j === tag);
    }
    for (const btn of document.querySelectorAll('[data-scope]')) {
      btn.classList.toggle('on', btn.dataset.scope === scope);
      if (btn.dataset.scope === 'range') btn.hidden = !span;
    }
    $('target').textContent =
      scope === 'point'
        ? stamp(f)
        : scope === 'cut'
          ? '#' + cut(f).id
          : scope === 'range'
            ? ((b - a) / F).toFixed(2) + '초'
            : '';
    $('markCount').textContent = strokes.length ? '그림 ' + strokes.length + '개' : selected ? '수정 중' : '';
    $('erase').disabled = !strokes.length;
    $('reset').hidden = !(span || scope === 'cut' || loop || inPoint !== null);
    $('markIn').classList.toggle('on', inPoint !== null);
    $('markOut').disabled = inPoint === null && scope !== 'range';
    $('rangeHint').textContent =
      inPoint !== null
        ? '시작  ' + stamp(inPoint)
        : scope === 'range' || scope === 'cut'
          ? interval(a, b)
          : loop
            ? '반복  ' + interval(...loop)
            : '⇧ 드래그로 구간 선택';
    $('loop').classList.toggle('on', !!loop);
    updateBusy();
    drawWave();
  }
  function drawWave() {
    const box = $('waveBox'),
      canvas = $('wave'),
      g = canvas.getContext('2d'),
      w = box.clientWidth,
      h = box.clientHeight,
      d = window.devicePixelRatio;
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    const pos = (here() / N) * w,
      band = (a, b, color) => {
        g.fillStyle = color;
        g.fillRect((w * a) / N, 1, Math.max(2, (w * (b - a)) / N), h - 18);
      };
    for (const n of notes)
      if (n.scope === 'range' || n.scope === 'cut') band(n.startFrame, n.endFrameExclusive, '#a9b6f129');
    const region = drag?.region ?? (scope === 'cut' || scope === 'range' ? target() : loop);
    if (inPoint !== null) band(inPoint, inPoint + 1, '#ffbc65');
    if (region) band(...region, '#ff8c6d45');
    const center = (h - 2) / 2,
      amp = (h - 42) * 0.49;
    for (let x = 0; x < w; x += 2.7) {
      const i = Math.floor((x / w) * DATA.waves.length),
        level = Math.max(DATA.waves[i] || 0, DATA.waves[i + 1] || 0, DATA.waves[i + 2] || 0),
        l = Math.max(1, amp * (level / 100) ** 1.55);
      g.fillStyle = x < pos ? '#ff7465' : '#777b88';
      g.fillRect(x, center - l, 1.75, 2 * l);
    }
    g.font = '10px Menlo,monospace';
    g.fillStyle = '#a3a6b0';
    const delta =
      [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1200, 1800, 3600].find((t) => N / F / t < w / 80) ||
      Math.ceil(N / F / 7);
    for (let n = 0; n <= N; n += delta * F)
      if ((w * n) / N < w - 32) g.fillText(stamp(n, false), Math.max(6, (w * n) / N - 14), h - 6);
    for (const [f] of chapters) {
      g.fillStyle = '#fff4';
      g.fillRect((f / N) * w, 14, 1, 6);
    }
    g.fillStyle = '#fff';
    g.fillRect(Math.min(w - 2, pos), 3, 2, h - 23);
    g.beginPath();
    g.moveTo(pos - 4, 3);
    g.lineTo(pos + 6, 3);
    g.lineTo(pos + 1, 9);
    g.fill();
    if (region) {
      g.fillStyle = '#ff9a7f';
      for (const n of region) g.fillRect((n * w) / N - 1, 9, 2, h - 29);
    }
  }
  function size() {
    const b = $('stage').getBoundingClientRect(),
      ratio = (video.videoWidth || DATA.width) / (video.videoHeight || DATA.height),
      w = Math.min(b.width, b.height * ratio);
    $('screen').style.width = w + 'px';
    $('screen').style.height = w / ratio + 'px';
    drawWave();
  }
  new ResizeObserver(size).observe($('stage'));
  const pos = (e) => {
    const b = $('ink').getBoundingClientRect();
    return [e.clientX - b.x, e.clientY - b.y].map((q, k) =>
      Math.min(1, Math.max(0, Math.round((10000 * q) / (k ? b.height : b.width)) / 10000))
    );
  };
  function paint() {
    const w = $('ink').width,
      h = $('ink').height,
      ratio = Math.max(0.16, Math.min(w, h) / 1080);
    ctx.clearRect(0, 0, w, h);
    if (anchor !== null && Math.abs(here() - anchor) > 0) return;
    for (const points of line ? [...strokes, line] : strokes) {
      const [x0, y0] = points[0],
        x = x0 * w,
        y = y0 * h;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < 2; i++) {
        ctx.strokeStyle = i ? '#fff25b' : '#140e19d0';
        ctx.lineWidth = (i ? 7 : 13) * ratio;
        ctx.beginPath();
        if (points.length === 1) {
          ctx.arc(x, y, 38 * ratio, 0, 2 * Math.PI);
          ctx.moveTo(x - 1, y);
          ctx.lineTo(x + 1, y);
        } else {
          ctx.moveTo(x, y);
          for (let [u, v] of points.slice(1)) ctx.lineTo(u * w, v * h);
        }
        ctx.stroke();
      }
    }
  }
  $('pen').onclick = () => {
    if (!pen && anchor !== null) seek(anchor);
    togglePen(!pen);
  };
  $('ink').onpointerdown = (e) => {
    if (e.button !== 0) return;
    if (!pen) {
      toggle();
      return;
    }
    pause();
    starter = false;
    $('start').hidden = true;
    if (anchor === null) anchor = here();
    if (here() !== anchor) {
      seek(anchor);
      toast('의견 시점으로 돌아왔습니다. 이 화면에 그려 주세요.');
      return;
    }
    $('ink').setPointerCapture(e.pointerId);
    line = [pos(e)];
    paint();
  };
  $('ink').onpointermove = (e) => {
    if (!line) return;
    let q = pos(e),
      prev = line.at(-1);
    if (Math.hypot(q[0] - prev[0], q[1] - prev[1]) > 0.003) {
      line.push(q);
      paint();
    }
  };
  $('ink').onpointerup = () => {
    if (line) {
      strokes.push(line);
      line = null;
      dirty = true;
      sync();
      paint();
    }
  };
  $('ink').onpointercancel = () => {
    line = null;
    paint();
  };
  $('erase').onclick = () => {
    strokes.pop();
    dirty = !!selected || !!strokes.length || !!$('note').value.trim() || tag !== 6;
    sync();
    paint();
  };
  const waveFrame = (e) => {
    let r = $('waveBox').getBoundingClientRect();
    return limit(((e.clientX - r.left) * N) / r.width);
  };
  // Decide once on pointer down. Releasing Shift mid-drag must not turn a range into a seek.
  const waveBox = $('waveBox');
  let scrubRequest = 0;
  function scrub() {
    scrubRequest = 0;
    if (drag && drag.frame !== drag.last) {
      drag.last = drag.frame;
      seek(drag.frame);
      scrubRequest = requestAnimationFrame(scrub);
    }
  }
  function prepareSeek() {
    const pending = inPoint;
    if (!dirty && (selected || anchor !== null || pen || scope !== 'point')) reset();
    else {
      loop = null;
      if (pen) togglePen(false);
    }
    inPoint = pending;
  }
  function chooseRange(first, last) {
    const a = Math.min(first, last),
      b = Math.max(first, last) + 1;
    if (strokes.length && (anchor < a || anchor >= b)) {
      toast('그린 화면이 구간 밖에 있습니다. 그림을 포함해 선택해 주세요.');
      return;
    }
    pause();
    loop = null;
    inPoint = null;
    if (!strokes.length) anchor = a;
    span = [a, b];
    scope = 'range';
    if (selected) dirty = true;
    seek(anchor);
    sync();
  }
  $('markIn').onclick = () => {
    inPoint = here();
    loop = null;
    sync();
  };
  $('markOut').onclick = () => {
    const start = inPoint ?? span?.[0];
    if (start != null) chooseRange(start, here());
  };
  waveBox.onpointerdown = (e) => {
    if (e.button !== 0 || drag) return;
    e.preventDefault();
    const playing = !video.paused;
    $('note').blur();
    pause();
    waveBox.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      start: waveFrame(e),
      x: e.clientX,
      select: e.shiftKey,
      playing,
      active: false,
      region: null,
      pin: e.target.closest('.pin')?.dataset.note,
    };
  };
  waveBox.onpointermove = (e) => {
    if (drag && drag.id !== e.pointerId) return;
    const f = waveFrame(e),
      x = (waveBox.clientWidth * f) / N,
      popup = $('hover');
    popup.hidden = false;
    popup.style.left = Math.max(0, Math.min(waveBox.clientWidth - 152, x - 76)) + 'px';
    if (popup.firstChild.dataset.f !== String(f)) hoverThumb(f);
    popup.lastChild.textContent = stamp(f) + '   #' + cut(f).id;
    if (!drag || (!drag.active && Math.abs(drag.x - e.clientX) < 3)) return;
    if (!drag.active && !drag.select) {
      prepareSeek();
      sync();
    }
    drag.active = true;
    if (drag.select) {
      drag.region = [Math.min(drag.start, f), Math.max(drag.start, f) + 1];
      $('rangeHint').textContent = interval(...drag.region);
      drawWave();
    } else {
      drag.frame = f;
      if (!scrubRequest) scrub();
    }
  };
  function clearDrag() {
    cancelAnimationFrame(scrubRequest);
    scrubRequest = 0;
    clearTimeout(hoverTimer);
    drag = null;
    $('hover').hidden = true;
    sync();
  }
  waveBox.onpointerleave = () => ($('hover').hidden = true);
  waveBox.onpointercancel = waveBox.onlostpointercapture = (e) => {
    if (drag?.id !== e.pointerId) return;
    const resume = drag.playing;
    clearDrag();
    if (resume) play();
  };
  waveBox.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    const f = waveFrame(e),
      d = drag;
    clearDrag();
    const moved = d.active || Math.abs(e.clientX - d.x) >= 3;
    if (d.pin && !moved) {
      const n = notes.find((item) => item.id === d.pin);
      if (n) openItem(n);
      return;
    }
    if (d.select) {
      chooseRange(d.start, f);
      return;
    }
    if (!d.active) prepareSeek();
    seek(f);
    sync();
    if (d.playing && f < N - 1) play();
  };
  function seek(f) {
    seekTime((limit(f) + 0.5) / F);
  }
  function seekTime(seconds) {
    starter = false;
    $('start').hidden = true;
    $('frozen').hidden = true;
    video.currentTime = seconds;
    oldFrame = -1;
    tick();
  }
  function pause() {
    video.pause();
  }
  async function play() {
    starter = false;
    $('start').hidden = true;
    if (pen) togglePen(false);
    if (video.ended || here() >= N - 1) seek(loop?.[0] ?? 0);
    try {
      await video.play();
    } catch (e) {
      if (e.name !== 'AbortError') toast('재생하지 못했습니다. ' + e.message);
    }
  }
  function toggle() {
    if (!video.paused) {
      pause();
      return;
    }
    if (!dirty && scope === 'point' && !selected) anchor = null;
    play();
  }
  function step(n, byCut = false) {
    pause();
    const f = here(),
      c = cut(f);
    const next = byCut
      ? n > 0
        ? c.end < N
          ? c.end
          : c.start
        : cut(Math.max(0, c.start - 1)).start
      : f + n;
    prepareSeek();
    seek(next);
    sync();
  }
  function replay() {
    let f = anchor ?? here();
    if (scope === 'range' || scope === 'cut') f = target()[0];
    seek(loop ? loop[0] : Math.max(0, f - 3 * F));
    play();
  }
  function toggleLoop() {
    if (loop) {
      loop = null;
      sync();
      return;
    }
    let c = cut(here());
    loop = scope === 'range' || scope === 'cut' ? [...target()] : [c.start, c.end];
    seek(loop[0]);
    sync();
    play();
  }
  function pickCut() {
    const f = strokes.length ? current() : here();
    pause();
    anchor = f;
    scope = 'cut';
    if (selected) dirty = true;
    inPoint = null;
    span = null;
    loop = null;
    seek(f);
    sync();
  }
  function tick() {
    comparison.follow();
    if (loop && !video.paused && !video.seeking && video.currentTime * F >= loop[1] - 0.08) {
      seek(loop[0]);
      return;
    }
    const f = here();
    if (f === oldFrame) return;
    oldFrame = f;
    const c = cut(f);
    $('now').textContent = stamp(f);
    $('scene').textContent = segment + ' ' + pad(c.id, 3) + '  ·  ' + c.desc;
    $('chapter').value = String(chapters.filter(([n]) => n <= f).at(-1)[0]);
    if (scope === 'point') $('target').textContent = stamp(current());
    if (scope === 'cut') $('target').textContent = '#' + cut(current()).id;
    drawWave();
    paint();
  }
  function run() {
    tick();
    if (!video.paused) raf = requestAnimationFrame(run);
  }
  let raf;
  function onPlayback() {
    $('play').replaceChildren(icon(video.paused ? 'play' : 'pause', 20));
    cancelAnimationFrame(raf);
    if (!video.paused) run();
    else tick();
  }
  let stillTimer,
    stillSeq = 0;
  function refreshStill() {
    const img = $('frozen'),
      seq = ++stillSeq;
    clearTimeout(stillTimer);
    img.hidden = true;
    if (!video.paused || starter || video.seeking || video.readyState < 2) return;
    stillTimer = setTimeout(async () => {
      if (seq !== stillSeq || !video.paused) return;
      const f = here();
      const src = await native('still', Math.min(DATA.duration, (f + 0.5) / F));
      if (seq === stillSeq && src && video.paused && !video.seeking && here() === f) {
        img.onload = () => {
          if (seq === stillSeq && video.paused) img.hidden = false;
        };
        img.src = src;
      }
    }, 145);
  }
  video.onplay = () => {
    refreshStill();
    onPlayback();
  };
  video.onpause = () => {
    onPlayback();
    refreshStill();
  };
  video.onseeked = () => {
    tick();
    refreshStill();
  };
  video.onseeking = () => {
    starter = false;
    $('start').hidden = true;
    $('frozen').hidden = true;
  };
  video.ontimeupdate = tick;
  video.onended = () => {
    if (loop) {
      seek(loop[0]);
      play();
    } else onPlayback();
  };
  video.onloadedmetadata = () => {
    size();
    $('ink').width = video.videoWidth;
    $('ink').height = video.videoHeight;
    paint();
  };
  video.onerror = () => {
    $('videoError').hidden = false;
    ready = false;
    sync();
  };
  $('play').onclick = toggle;
  $('loop').onclick = toggleLoop;
  $('rewatch').onclick = replay;
  $('selectCut').onclick = pickCut;
  $('chapter').onchange = () => {
    let f = +$('chapter').value;
    const go = !video.paused;
    pause();
    oldFrame = -1;
    tick();
    prepareSeek();
    seek(f);
    sync();
    if (go) play();
  };
  $('prev').onclick = () => step(-1, true);
  $('next').onclick = () => step(1, true);
  $('back').onclick = () => step(-1);
  $('nextFrame').onclick = () => step(1);
  $('rate').onchange = () => (video.playbackRate = +$('rate').value);
  $('sound').onclick = () => {
    if (!video.volume) video.volume = 1;
    video.muted = !video.muted;
  };
  $('volume').oninput = () => {
    video.volume = +$('volume').value;
    video.muted = false;
  };
  video.onvolumechange = () => {
    const mute = video.muted || !video.volume;
    $('sound').replaceChildren(icon(mute ? 'mute' : 'sound'));
    $('sound').title = mute ? '소리 켜기' : '소리 끄기';
    $('volume').value = mute ? 0 : video.volume;
  };
  $('reset').onclick = () => {
    inPoint = null;
    scope = 'point';
    loop = null;
    span = null;
    if (!dirty && !selected) anchor = null;
    else dirty = true;
    sync();
  };
  $('keys').onclick = () => {
    pause();
    $('help').showModal();
  };
  $('close').onclick = () => $('help').close();
  for (const [s, k] of [
    ['재생 / 일시 정지', 'Space'],
    ['재생하면서 바로 표시', '1 – 6'],
    ['멈추고 메모 쓰기', 'M'],
    ['화면에 점 또는 선 그리기', 'D'],
    ['한 프레임 이동', '←   →'],
    ['이전 / 다음 ' + segment, '⇧ ←   ⇧ →'],
    ['현재 ' + segment + ' 선택', 'C'],
    ['구간 시작 / 끝 지정', 'I   O'],
    ['파형에서 재생 위치 이동', '드래그'],
    ['파형에서 구간 선택', '⇧ 드래그'],
    ['선택 구간 또는 현재 ' + segment + ' 반복', 'L'],
    ['3초 전부터 다시 보기', 'R'],
    ['메모 저장', '⌘ Enter'],
    ['저장 후 재생', '⌘ ⇧ Enter'],
    ['선택 해제', 'Esc'],
  ]) {
    const row = el('div', 'row');
    row.append(el('span', '', s), el('div', 'push'), el('kbd', '', k));
    $('keyList').append(row);
  }
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229 || document.querySelector('dialog[open]')) return;
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      if (commit() && e.shiftKey) play();
      return;
    }
    if (e.target === $('note')) {
      if (e.key === 'Escape') $('note').blur();
      return;
    }
    if (e.target.tagName === 'SELECT' || e.target.type === 'range' || e.metaKey || e.ctrlKey || e.altKey)
      return;
    const code = e.code;
    if (code === 'Space') {
      e.preventDefault();
      if (!e.repeat) toggle();
      return;
    }
    if (['ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
      step(code === 'ArrowLeft' ? -1 : 1, e.shiftKey);
      return;
    }
    if (e.repeat) return;
    if (/^Digit[1-6]$/.test(code)) quick(Number(code.at(-1)) - 1);
    else if (code === 'KeyM') $('note').focus();
    else if (code === 'KeyD') $('pen').click();
    else if (code === 'KeyL') toggleLoop();
    else if (code === 'KeyR') replay();
    else if (code === 'KeyC') pickCut();
    else if (code === 'KeyI') $('markIn').click();
    else if (code === 'KeyO') $('markOut').click();
    else if (code === 'Escape') {
      if (pen) togglePen(false);
      else confirmMove(reset);
    } else return;
    e.preventDefault();
  });
  for (const e of document.querySelectorAll('select,input')) e.addEventListener('change', () => e.blur());
  async function init() {
    $('filename').textContent = DATA.file;
    $('filename').title =
      DATA.file + ' · ' + DATA.width + ' × ' + DATA.height + ' · ' + Number(F.toFixed(3)) + ' fps';
    document.querySelector('main').hidden = false;
    DATA.waves = [];
    video.poster = DATA.poster;
    video.src = DATA.url;
    native('waves').then((w) => {
      DATA.waves = w;
      drawWave();
    });
    $('total').textContent = '/ ' + stamp(N, false);
    sync();
    tick();
    size();
    try {
      const db = await native('load');
      if (db && (db.videoSHA256 !== DATA.sha || !validNotes(db.notes, N)))
        throw Error('다른 영상의 의견이거나 손상된 파일입니다. 저장을 중지했습니다.');
      notes = db?.notes ?? [];
      ready = $('videoError').hidden;
      loading = false;
      state(notes.length ? '파일에 저장됨' : '로컬 저장');
      refreshList();
      sync();
    } catch (e) {
      loading = false;
      ready = false;
      state('파일 확인 필요', true);
      $('items').textContent = e.message || String(e);
    }
  }
  await init();
}
window.freezeForOpen = (active) => {
  document.getElementById('film').pause();
  document.getElementById('veil').hidden = !active;
};
window.webkit.messageHandlers.review
  .postMessage({ action: 'media' })
  .then(start)
  .catch((e) => {
    document.getElementById('veil').hidden = false;
    document.getElementById('veil').textContent = e.message || String(e);
  });
