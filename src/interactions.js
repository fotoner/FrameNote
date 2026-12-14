const id = (s) => document.getElementById(s),
  click = (s) => id(s).click();
const check = (value, label) => {
  if (!value) throw Error(label);
};
const filmEl = id('film'),
  wave = id('waveBox'),
  note = id('note'),
  ref = id('reference');
const settled = () => until(() => !filmEl.seeking);
const saved = () => until(() => id('status').innerText.includes('저장됨'));
const point = () => document.querySelector('[data-scope=point]').classList.contains('on');
const range = () => document.querySelector('[data-scope=range]').classList.contains('on');
const type = (text) => {
  note.focus();
  note.value = text;
  note.dispatchEvent(new Event('input'));
};
const key = (code) =>
  document.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: true, cancelable: true }));
wave.setPointerCapture = () => {};
function pointer(kind, x, shiftKey = false, target = wave) {
  const r = wave.getBoundingClientRect();
  target.dispatchEvent(
    new PointerEvent('pointer' + kind, {
      pointerId: 42,
      clientX: r.left + x * r.width,
      clientY: r.top + 24,
      button: 0,
      shiftKey,
      bubbles: true,
      cancelable: true,
    })
  );
}
async function scrub(from, to, select = false) {
  pointer('down', from, select);
  pointer('move', to, !select);
  if (!select) await until(() => Math.abs(filmEl.currentTime - 9 * to) < 0.11);
  else await wait(50);
  pointer('up', to, false);
  await settled();
}
await until(() => filmEl.readyState >= 2 && id('count').textContent === '1');
filmEl.muted = true;
await scrub(0.2, 0.72);
check(point() && filmEl.paused, 'plain forward drag');
pointer('down', 0.72);
pointer('move', 0.35);
pointer('move', 0.69);
pointer('move', 0.54);
await until(() => Math.abs(filmEl.currentTime - 9 * 0.54) < 0.1);
pointer('up', 0.8);
await settled();
check(Math.abs(filmEl.currentTime - 7.2) < 0.06, 'final position after rapid seek');
await scrub(0.8, 0.15);
check(point() && filmEl.paused, 'plain reverse drag');
click('play');
await until(() => !filmEl.paused);
await scrub(0.1, 0.4);
await until(() => !filmEl.paused);
click('play');
await settled();
check(point(), 'playing seek created range');
pointer('down', 0.57, false, id('pins').firstChild);
pointer('move', 0.21);
pointer('up', 0.24);
await settled();
check(
  point() && Math.abs(filmEl.currentTime - 2.16) < 0.06 && id('title').innerText === '의견 작성',
  'drag from pin'
);
pointer('down', 0.3);
pointer('move', 0.6);
pointer('cancel', 0.6);
await wait(60);
check(point() && filmEl.paused, 'pointer cancellation');
await scrub(0.62, 0.2, true);
check(range() && Math.abs(filmEl.currentTime - 1.8) < 0.05, 'Shift reverse drag');
await scrub(0.2, 0.5);
check(point(), 'drag did not clear old range');
key('KeyI');
await scrub(0.5, 0.55);
key('ArrowRight');
await settled();
key('KeyO');
await settled();
check(range() && Math.abs(filmEl.currentTime - 4.5) < 0.05, 'range keys');
click('reset');
await scrub(0.25, 0.33);
const anchor = id('target').innerText;
type('작성 중 이동');
await scrub(0.33, 0.67);
check(
  note.value === '작성 중 이동' && id('target').innerText === anchor && !id('ask').open,
  'draft moved or lost'
);
click('save');
await saved();
check(id('count').textContent === '2', 'draft save');
key('Digit3');
await saved();
check(!id('explain').hidden, 'missing follow-up');
click('explain');
type('타이밍 검토');
click('save');
await saved();
check(id('count').textContent === '3', 'duplicate quick note');
await scrub(0.7, 0.32);
click('compare');
await until(() => !id('referencePane').hidden && ref.readyState >= 2 && !ref.seeking);
check(ref.muted && Math.abs(filmEl.currentTime - ref.currentTime) < 0.045, 'initial reference sync');
click('play');
await until(() => !ref.paused);
await wait(450);
check(Math.abs(filmEl.currentTime - ref.currentTime) < 0.2, 'playing sync');
click('play');
await scrub(0.38, 0.8);
await until(() => !id('pastEnd').hidden);
await scrub(0.8, 0.24);
await until(() => id('pastEnd').hidden && !ref.seeking);
check(Math.abs(filmEl.currentTime - ref.currentTime) < 0.045, 'sync after end');
click('referenceNotes');
check(
  id('items').children.length === 4 && !id('items').querySelector('button'),
  'reference must be read-only'
);
id('items').children[2].click();
await settled();
await until(() => !ref.seeking);
check(
  Math.abs(filmEl.currentTime - ref.currentTime) < 0.05 && Math.floor(ref.currentTime * 24) === 48,
  'reference note location'
);
type('이전 영상의 전환 유지');
click('save');
await saved();
check(
  id('count').textContent === '4' && id('primaryNotes').classList.contains('on'),
  'comparison note saved to wrong list'
);
click('copy');
await until(() => id('msg').textContent.includes('복사했습니다'));
click('referenceNotes');
return 'scrubbing, memo, comparison and copy OK';
