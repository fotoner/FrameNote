const g = (id) => document.getElementById(id),
  click = (id) => g(id).click(),
  check = (b, msg) => {
    if (!b) throw Error(msg);
  };
const filmEl = g('film');
filmEl.muted = true;
const boxes = () => Array.from(g('items').querySelectorAll('.card'));
const saved = async () => await until(() => g('status').innerText.includes('저장됨'));
await until(() => filmEl.readyState >= 2 && !g('quick').firstChild.disabled);
if (filmEl.videoWidth === 540) {
  await until(() => boxes().length === 3);
  boxes()[1].click();
  await until(() => !filmEl.seeking);
  check(g('markCount').innerText.includes('1') && g('note').value.includes('자막'), 'reload failed');
  click('cancel');
  click('tune');
  g('fields').querySelectorAll('input')[2].value = '자막 위치';
  click('apply');
  await until(() => !g('prefs').open);
  check(g('quick').innerText.includes('자막 위치'), 'saved shortcuts');
  const all = document.querySelector('[data-scope=all]');
  all.click();
  g('quick').children[2].click();
  await saved();
  check(
    boxes()[0].innerText.includes('전체') && boxes()[0].innerText.includes('자막 위치'),
    'custom feedback'
  );
  boxes()[0].querySelector('button').click();
  await saved();
  check(boxes().length === 3, 'delete');
  click('undo');
  await saved();
  check(boxes().length === 4, 'undo');
  boxes()[2].click();
  g('note').value = '두 번째 메모';
  g('note').dispatchEvent(new Event('input'));
  click('save');
  await saved();
  check(boxes()[2].innerText.includes('두 번째'), 'update stale');
  return ['vertical', g('items').innerText];
}
await until(() => filmEl.readyState >= 2);
check(boxes().length === 0 && g('quick').innerText.includes('자막 위치'), 'file separation / shared presets');
filmEl.currentTime = 5.1;
await until(() => !filmEl.seeking);
g('quick').children[2].click();
await saved();
check(g('scene').innerText.includes('컷 002'), 'edit sheet');
click('copy');
await until(() => g('msg').textContent.includes('복사했습니다'));
return ['silent', filmEl.duration, boxes()[0].innerText];
