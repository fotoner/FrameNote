const must = (cond, name) => {
  if (!cond) throw Error(name);
};
const get = (id) => document.getElementById(id),
  click = (id) => get(id).click(),
  v = get('film');
v.muted = true;
const log = (s) =>
  window.webkit.messageHandlers.review.postMessage({
    action: 'test',
    value: [s, v.currentTime, v.paused, v.seeking, get('status').innerText, get('count').innerText],
  });
const key = (code, shiftKey = false) =>
  document.dispatchEvent(
    new KeyboardEvent('keydown', { code, key: code, shiftKey, bubbles: true, cancelable: true })
  );
await until(() => v.readyState >= 2 && !get('quick').firstChild.disabled);
const loaded = Number(get('count').textContent);
if (loaded) {
  get('items').firstChild.click();
  await until(() => !v.seeking);
  return JSON.stringify({
    loaded,
    feedback: get('items').innerText.slice(0, 260),
    time: v.currentTime,
    drawing: get('markCount').textContent,
  });
}
await log(0);
key('Space');
await until(() => v.currentTime > 0.12);
key('Digit1');
await wait(100);
must(!v.paused, 'quick should play through');
key('Space');
await log(1);
must(v.paused && get('count').innerText === '1', 'quick');
const chapter = get('chapter');
chapter.selectedIndex = 1;
chapter.dispatchEvent(new Event('change'));
await log(1.2);
await wait(350);
await log(1.5);
await until(() => !v.seeking);
await log(2);
let t = v.currentTime;
key('ArrowRight');
await until(() => !v.seeking);
must(Math.abs(v.currentTime - t - 1 / 24) < 0.012, 'frame step ' + v.currentTime + ' ' + t);
await log(3);
key('ArrowRight', true);
await until(() => !v.seeking);
must(Math.abs(v.currentTime - 2.01) < 0.08, 'cut step ' + v.currentTime);
await log(4);
click('selectCut');
click('loop');
await until(() => !v.paused);
await wait(1900);
must(v.currentTime >= 2 && v.currentTime < 3, 'loop ' + v.currentTime);
click('play');
click('loop');
await log(5);
click('pen');
const ink = get('ink'),
  r = ink.getBoundingClientRect();
function fire(kind, x, y) {
  const ev = new PointerEvent(kind, {
    clientX: r.x + x * r.width,
    clientY: r.y + y * r.height,
    pointerId: 99,
    button: 0,
    bubbles: true,
  });
  ink.dispatchEvent(ev);
}
ink.setPointerCapture = () => {};
fire('pointerdown', 0.34, 0.28);
fire('pointermove', 0.53, 0.34);
fire('pointermove', 0.56, 0.52);
fire('pointerup', 0.56, 0.52);
must(get('markCount').textContent.includes('1'), 'stroke');
await log(6);
const memo = get('note');
memo.focus();
memo.value = '자막 올릴 때 조금 빠르게';
memo.dispatchEvent(new Event('input'));
await log(7);
click('save');
await until(() => get('status').innerText.includes('저장됨'));
await log(8);
const wave = get('waveBox'),
  wr = wave.getBoundingClientRect();
wave.setPointerCapture = () => {};
for (const [ev, x] of [
  ['pointerdown', 0.59],
  ['pointermove', 0.48],
  ['pointerup', 0.48],
])
  wave.dispatchEvent(
    new PointerEvent(ev, {
      shiftKey: true,
      pointerId: 5,
      clientX: wr.left + wr.width * x,
      clientY: wr.top + 22,
      bubbles: true,
    })
  );
await log(9);
must(get('rangeHint').innerText.includes('–'), 'range ' + get('rangeHint').innerText);
key('Digit4');
await until(() => Number(get('count').textContent) === 3 && get('status').innerText.includes('저장됨'));
get('items').children[1].click();
await until(() => !v.seeking);
must(memo.value.includes('올릴 때') && get('markCount').innerText.includes('1'), 'drawing round trip');
return JSON.stringify({
  notes: get('items').innerText,
  restored: v.currentTime,
  frame: get('now').innerText,
  save: get('status').textContent,
});
