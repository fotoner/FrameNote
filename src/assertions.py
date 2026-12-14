"""Check the isolated app's persisted data, including read-only reference handling."""
import hashlib
import json
from pathlib import Path
import sys

root = Path(sys.argv[1])
reviews = root / "Reviews"
files = list(reviews.glob("*--*.json"))
assert len(files) == 2
before = {}
for line in (root / "before.sha").read_text().splitlines():
    digest, path = line.split(maxsplit=1)
    before[Path(path)] = digest

for path in files:
    doc = json.loads(path.read_bytes())
    assert doc["format"] == "framenote-1"
    if doc["frameCount"] == 144:
        assert hashlib.sha256(path.read_bytes()).hexdigest() == before[path]
        assert any(n["strokes"] for n in doc["notes"])
        assert any(n["scope"] == "range" for n in doc["notes"])
        continue
    assert doc["frameCount"] == 270 and len(doc["notes"]) == 4
    notes = {n["comment"]: n for n in doc["notes"]}
    assert notes["작성 중 이동"]["frame"] == 89
    assert notes["타이밍 검토"]["category"] == "자막 위치"
    assert notes["이전 영상의 전환 유지"]["referenceVideo"] == "샘플.mov"

text = (reviews / "clipboard.txt").read_text()
for word in ("4개 의견", "이전 영상의 전환 유지", "비교 영상", "scene-A", "scene-B", "첫 박", "F89"):
    assert word in text, word
assert "두 번째 메모" not in text
assert str(root) not in text
print("saved data OK")
