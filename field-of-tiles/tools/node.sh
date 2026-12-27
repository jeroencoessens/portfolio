#!/bin/sh
# Runs a JavaScript file with Node, or with the Node inside VS Code if Node is not installed.
if command -v node >/dev/null 2>&1; then exec node "$@"; fi
CODE="/Applications/Visual Studio Code.app/Contents/MacOS/Code"
if [ -x "$CODE" ]; then ELECTRON_RUN_AS_NODE=1 exec "$CODE" "$@"; fi
echo "Node.js not found. Install it from https://nodejs.org, or open tests/index.html in the browser instead." >&2
exit 1
