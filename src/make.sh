#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
app=build/FrameNote.app
swift src/icon.swift build/Review.iconset
iconutil -c icns build/Review.iconset -o build/Review.icns
python3 src/build.py
swiftc -parse-as-library -swift-version 5 -O -target "$(uname -m)-apple-macosx14.0" src/Host.swift src/Stream.swift src/Media.swift -o "$app/Contents/MacOS/FrameNote"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
