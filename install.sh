#!/bin/bash
# Sets up OpenRecruit on your own Cloudflare account, or updates it if you already have it:
#
#   curl -fsSL https://raw.githubusercontent.com/marcomascr/openrecruit/main/install.sh | bash
#
# Works on a Mac or Linux. Everything it keeps on this computer goes in the OpenRecruit folder in your home folder.
# The Cloudflare steps are in scripts/setup.mjs.
set -euo pipefail

SOURCE="${OPENRECRUIT_SOURCE:-https://codeload.github.com/marcomascr/openrecruit/tar.gz/refs/heads/main}"
FOLDER="${OPENRECRUIT_FOLDER:-$HOME/OpenRecruit}"
NODE_RELEASE="v24.24.0"
work=""

say() { printf '\n%s\n' "$*"; }
stop() { printf '\n%s\n' "$*" >&2; exit 1; }
clean() { if [ -n "$work" ]; then rm -rf "$work"; fi; }

# Runs something slow without its output, which is only shown if it fails.
quietly() {
  if ! "$@" > "$work/log" 2>&1 < /dev/null; then
    tail -n 40 "$work/log" >&2
    stop "That didn't work. The lines above say why. Check your internet connection, then run the same command again."
  fi
}

# Uses the Node on this computer if it is new enough. Otherwise gets a copy that only OpenRecruit uses.
get_node() {
  if command -v node > /dev/null && command -v npm > /dev/null && node -e 'process.exit(parseInt(process.versions.node) >= 22 ? 0 : 1)' 2> /dev/null; then return; fi
  local system chip sum name
  case "$(uname -s)" in Darwin) system=darwin ;; *) system=linux ;; esac
  case "$(uname -m)" in arm64 | aarch64) chip=arm64 ;; x86_64) chip=x64 ;; *) stop "This kind of computer isn't supported." ;; esac
  # From https://nodejs.org/dist/v24.24.0/SHASUMS256.txt
  case "$system-$chip" in
    darwin-arm64) sum=a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14 ;;
    darwin-x64) sum=584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272 ;;
    linux-arm64) sum=b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8 ;;
    linux-x64) sum=dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937 ;;
  esac
  name="node-$NODE_RELEASE-$system-$chip"
  if [ ! -x "$FOLDER/.node/$name/bin/node" ]; then
    say "Getting Node, which OpenRecruit needs…"
    quietly curl -fsSL --retry 3 -o "$work/node.tar.gz" "https://nodejs.org/dist/$NODE_RELEASE/$name.tar.gz"
    if command -v shasum > /dev/null; then echo "$sum  $work/node.tar.gz" | shasum -a 256 -c - > /dev/null 2>&1 || stop "The Node download was damaged. Run the same command again."
    else echo "$sum  $work/node.tar.gz" | sha256sum -c - > /dev/null 2>&1 || stop "The Node download was damaged. Run the same command again."; fi
    mkdir -p "$FOLDER/.node" "$work/node"
    tar -xzf "$work/node.tar.gz" -C "$work/node"
    rm -rf "${FOLDER:?}/.node/$name"
    mv "$work/node/$name" "$FOLDER/.node/$name"
  fi
  export PATH="$FOLDER/.node/$name/bin:$PATH"
}

main() {
  case "$(uname -s)" in Darwin | Linux) ;; *) stop "This works on a Mac or Linux. On Windows, use the Deploy to Cloudflare button at https://github.com/marcomascr/openrecruit" ;; esac
  for tool in curl tar; do command -v "$tool" > /dev/null || stop "Install $tool, then run the same command again."; done
  # The script itself may be arriving through standard input, so answers come from the terminal.
  if ! { : < /dev/tty; } 2> /dev/null; then stop "Run this in a Terminal window, because it asks you a few questions."; fi

  mkdir -p "$FOLDER"
  work="$(mktemp -d "$FOLDER/.work-XXXXXX")"
  trap clean EXIT
  trap 'exit 130' INT TERM

  say "OpenRecruit setup. This takes a few minutes, and you can run it again if it stops."
  get_node

  say "Downloading OpenRecruit…"
  mkdir "$work/app"
  quietly curl -fsSL --retry 3 -o "$work/app.tar.gz" "$SOURCE"
  tar -xzf "$work/app.tar.gz" -C "$work/app" --strip-components 1
  cd "$work/app"
  quietly npm ci --include=dev --no-audit --no-fund

  OPENRECRUIT_FOLDER="$FOLDER" node scripts/setup.mjs < /dev/tty
}

# Last, so nothing runs if the download is cut short.
main
