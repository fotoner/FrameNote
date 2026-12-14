// Both players use elapsed time. The primary player owns audio and the review timeline.
function createComparison({ $, native, video, data, validNotes, onChange, toast }) {
  const player = $('reference'),
    button = $('compare');
  let source = null,
    starting = false;
  button.hidden = false;

  function follow(force = false) {
    if (!source || player.readyState < 1) return;
    const time = video.currentTime;
    const past = time >= Math.min(source.duration, player.duration);
    $('pastEnd').hidden = !past;
    player.hidden = past;
    if (past) {
      player.pause();
      return;
    }
    if (video.paused || video.seeking) player.pause();
    if (player.playbackRate !== video.playbackRate) player.playbackRate = video.playbackRate;
    const drift = Math.abs(time - player.currentTime);
    if ((force && drift > 0.0001) || (!player.seeking && drift > 0.09)) player.currentTime = time;
    if (!video.paused && !video.seeking && player.paused && !starting) {
      starting = true;
      player
        .play()
        .catch((e) => {
          if (source && e.name !== 'AbortError') {
            close();
            toast('비교 영상을 재생할 수 없습니다.');
          }
        })
        .finally(() => {
          starting = false;
        });
    }
  }
  function close() {
    source = null;
    player.pause();
    player.removeAttribute('src');
    player.load();
    $('referencePane').hidden = $('primaryTitle').hidden = true;
    button.lastChild.nodeValue = '영상 비교';
    button.classList.remove('on');
    native('endCompare');
    onChange();
  }
  player.onloadedmetadata = () => follow(true);
  player.onerror = () => {
    if (source) {
      close();
      toast('비교 영상을 열 수 없습니다.');
    }
  };
  for (const name of ['play', 'pause', 'seeked', 'ratechange', 'ended', 'seeking']) {
    video.addEventListener(name, () => follow(true));
  }
  button.onclick = async () => {
    if (source) {
      close();
      return;
    }
    video.pause();
    button.disabled = true;
    try {
      const ref = await native('compare');
      if (!ref) return;
      if (ref.notesError || !validNotes(ref.notes, ref.frames)) {
        ref.notes = [];
        toast('비교 영상의 의견을 읽지 못했습니다. 영상만 표시합니다.');
      }
      source = ref;
      $('primaryTitle').textContent = '현재  ·  ' + data.file;
      $('referenceTitle').textContent = '비교  ·  ' + ref.file;
      $('referencePane').hidden = $('primaryTitle').hidden = false;
      button.lastChild.nodeValue = '비교 종료';
      button.classList.add('on');
      player.hidden = false;
      $('pastEnd').hidden = true;
      player.muted = true;
      player.src = ref.url;
      onChange();
    } catch (e) {
      toast(e.message || String(e));
    } finally {
      button.disabled = false;
    }
  };
  return {
    get source() {
      return source;
    },
    follow,
  };
}
