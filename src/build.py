"""Bundle the local review page and macOS application metadata."""
from pathlib import Path
import plistlib
import sys

here = Path(__file__).resolve().parent
build = here.parent / "build"
testing = len(sys.argv) == 2
app = Path(sys.argv[1]) if testing else build / "FrameNote.app"
resources = app / "Contents" / "Resources"
resources.mkdir(exist_ok=True, parents=True)
(app / "Contents" / "MacOS").mkdir(exist_ok=True, parents=True)


def source(name):
    return (here / name).read_text(encoding="utf-8")


scripts = "\n".join(source(name) for name in ("comparison.js", "feedback.js", "review.js"))
html = source("index.html").replace("/*STYLE*/", source("style.css")).replace("/*SCRIPT*/", scripts)
(resources / "index.html").write_text(html, encoding="utf-8")

info = dict(
    CFBundleName="FrameNote",
    CFBundleDisplayName="FrameNote",
    CFBundleExecutable="FrameNote",
    CFBundleIdentifier="local.fotone.FrameNoteTest" if testing else "local.fotone.FrameNote",
    CFBundleVersion="2",
    CFBundleShortVersionString="1.1",
    CFBundlePackageType="APPL",
    LSMinimumSystemVersion="14.0",
    NSHighResolutionCapable=True,
    NSPrincipalClass="NSApplication",
    NSDocumentsFolderUsageDescription="영상 피드백과 빠른 버튼 설정을 문서의 FrameNote 폴더에 저장합니다.",
)
if not testing:
    info["CFBundleDocumentTypes"] = [
        dict(
            CFBundleTypeName="Video",
            CFBundleTypeRole="Viewer",
            LSHandlerRank="Alternate",
            LSItemContentTypes=["public.movie", "public.video"],
        )
    ]
    if (build / "Review.icns").exists():
        (resources / "Review.icns").write_bytes((build / "Review.icns").read_bytes())
        info["CFBundleIconFile"] = "Review"

(app / "Contents" / "Info.plist").write_bytes(plistlib.dumps(info))
