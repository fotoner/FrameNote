// Keep the original framenote-1 coordinates and exclusive end frames on disk.
function validNotes(notes, count) {
  if (!Array.isArray(notes)) return false;
  const ids = new Set();
  const strings = (a) => Array.isArray(a) && a.every((x) => typeof x === 'string');
  return notes.every((n) => {
    if (!n || typeof n.id !== 'string' || !n.id || ids.has(n.id)) return false;
    ids.add(n.id);
    const { startFrame: a, endFrameExclusive: b, frame: f } = n;
    return (
      Number.isInteger(a) &&
      Number.isInteger(b) &&
      a >= 0 &&
      a < b &&
      b <= count &&
      (n.scope === 'all'
        ? f === null && a === 0 && b === count
        : ['cut', 'point', 'range'].includes(n.scope) && Number.isInteger(f) && f >= a && f < b) &&
      typeof n.category === 'string' &&
      typeof n.comment === 'string' &&
      (n.referenceVideo == null || typeof n.referenceVideo === 'string') &&
      typeof n.created === 'string' &&
      typeof n.modified === 'string' &&
      Array.isArray(n.cuts) &&
      n.cuts.every(Number.isInteger) &&
      strings(n.materials) &&
      Array.isArray(n.strokes) &&
      n.strokes.every(
        (stroke) =>
          Array.isArray(stroke) &&
          stroke.length > 0 &&
          stroke.every(
            (p) =>
              Array.isArray(p) && p.length === 2 && p.every((x) => Number.isFinite(x) && x >= 0 && x <= 1)
          )
      ) &&
      (n.scope !== 'all' || !n.strokes.length)
    );
  });
}

function describeDrawing(stroke) {
  let left = 1,
    top = 1,
    right = 0,
    bottom = 0;
  for (const [x, y] of stroke) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const percent = (x) => Math.round(x * 100) + '%';
  const span = (a, b) => (percent(a) === percent(b) ? percent(a) : percent(a) + '–' + percent(b));
  return '가로 ' + span(left, right) + ', 세로 ' + span(top, bottom);
}

function feedbackText(data, notes, label) {
  const lines = [
    data.file.normalize('NFC') +
      '  /  ' +
      notes.length +
      '개 의견  /  ' +
      Number(data.fps.toFixed(3)) +
      ' fps',
  ];
  for (const n of notes) {
    const where = [label(n)];
    if (n.cuts.length) where.push('컷 ' + n.cuts[0] + (n.cuts.length > 1 ? '–' + n.cuts.at(-1) : ''));
    if (n.frame !== null) where.push('F' + n.frame);
    const body = ['[' + where.join(' · ') + '] ' + n.category];
    if (n.comment) body.push(n.comment);
    if (n.materials.length) body.push('소재  ' + n.materials.map((x) => x.split(/[\\/]/).at(-1)).join(' / '));
    const beat = n.nearestAccent;
    if (beat && Number.isInteger(beat.offsetFrames) && typeof beat.effect === 'string') {
      const diff = beat.offsetFrames;
      body.push(
        '가까운 박자  ' +
          beat.effect +
          ' (' +
          (diff === 0 ? '일치' : (diff > 0 ? '+' : '') + diff + '프레임') +
          ')'
      );
    }
    if (n.strokes.length)
      body.push('화면 표시 (왼쪽 위 기준)  ' + n.strokes.map(describeDrawing).join(' / '));
    if (n.referenceVideo) body.push('비교 영상  ' + n.referenceVideo.split(/[\\/]/).at(-1));
    lines.push(body.join('\n'));
  }
  return lines.join('\n\n');
}
