#!/usr/bin/env bash
# Claude Code の PostToolUse フック（Edit・Write の後）。
# 書き換えたファイルを oxfmt で整形し、oxlint の指摘があれば終了コード 2 で Claude に返す。
set -u

file=$(jq -r '.tool_response.filePath // .tool_input.file_path // empty')
[ -n "$file" ] || exit 0

root=${CLAUDE_PROJECT_DIR:-$(pwd)}
case "$file" in
  "$root"/*) ;;
  *) exit 0 ;; # リポジトリの外のファイルは触らない
esac
cd "$root" || exit 0

case "$file" in
  *.ts | *.mts | *.cts | *.js | *.mjs | *.cjs | *.json | *.jsonc | *.md) ;;
  *) exit 0 ;;
esac
# .oxfmtrc.json の ignorePatterns に当たるファイルは整形されない
pnpm exec oxfmt --no-error-on-unmatched-pattern "$file" > /dev/null 2>&1

case "$file" in
  *.ts | *.mts | *.cts | *.js | *.mjs | *.cjs) ;;
  *) exit 0 ;;
esac
if ! out=$(pnpm exec oxlint --deny-warnings "$file" 2>&1); then
  printf 'oxlint の指摘があります。直してください。\n%s\n' "$out" >&2
  exit 2
fi
