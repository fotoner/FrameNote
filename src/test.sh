#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
d=$(mktemp -d "$PWD/build/check.XXXXXXXX")
echo "QA $d"
mkdir -p "$d/media" "$d/new"
export RUN=Reviews

# Different content under the same filename must produce independent reviews.
a="$d/media/샘플.mov"
b="$d/new/샘플.mov"
ffmpeg -v error -nostdin -f lavfi -i 'testsrc2=size=540x960:rate=24:duration=6' -f lavfi -i 'sine=frequency=350:duration=6' -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac "$a"
ffmpeg -v error -nostdin -f lavfi -i 'testsrc2=size=960x540:rate=30000/1001:duration=9' -an -c:v libx264 -preset ultrafast -pix_fmt yuv420p "$b"
cat >"$d/new/샘플-편집표.csv" <<'CSV'
번호,시작,끝,시작 프레임,끝 프레임(미포함),길이,장면,소재
1,,,0,100,,도입,scene-A
2,,,100,270,,전환,scene-B
CSV
printf '번호,프레임,구간,시각,박자\n1,150,,,첫 박\n' > "$d/new/샘플-박자.csv"

app="$d/Check.app"
python3 src/build.py "$app"
swiftc -parse-as-library -swift-version 5 -D CHECK -target "$(uname -m)-apple-macosx14.0" src/Host.swift src/Stream.swift src/Media.swift src/Check.swift -o "$app/Contents/MacOS/FrameNote"
codesign --force --sign - "$app"

run_check(){
  export SCENARIO="$1"
  cp "src/$2.js" "$d/checks.js"
  shift 2
  "$app/Contents/MacOS/FrameNote" "$@" > "$d/$SCENARIO.log" 2>&1 || { tail -c 2400 "$d/$SCENARIO.log"; exit 1; }
  grep -q '^WK_OK' "$d/$SCENARIO.log"
  echo "$SCENARIO OK"
}
run_check playback checks "$a"
NEXT="$a" run_check reopen reopen
run_check silent reopen "$b"
grep -q 'scene-B' "$d/Reviews/clipboard.txt"
grep -q '첫 박' "$d/Reviews/clipboard.txt"
shasum -a 256 "$d"/Reviews/*--*.json > "$d/before.sha"
REFERENCE="$a" run_check compare interactions "$b"
python3 src/assertions.py "$d"
