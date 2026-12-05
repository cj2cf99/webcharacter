#!/bin/bash
# 安装位置为 ~/.local/agy-default/bin/agy，由此定位原有的 ~/.local/bin/agy。
set -o pipefail

agy_native="$(dirname -- "${BASH_SOURCE[0]}")/../../bin/agy"
if [[ ! -x "$agy_native" ]]; then
  printf '%s\n' '找不到原有的 AGY CLI，请检查 ~/.local/bin/agy。' >&2
  exit 69
fi

# 管理子命令、明确的模型或思考档参数，以及继续旧会话，沿用 CLI 原有入口。
agy_next_is_value=false
for agy_arg in "$@"; do
  if "$agy_next_is_value"; then
    agy_next_is_value=false
    continue
  fi
  case "$agy_arg" in
    -h|--help|-help|--help=*|-help=*|--version|-version|--version=*|-version=*|\
    --model|-model|--model=*|-model=*|--effort|-effort|--effort=*|-effort=*|\
    -c|--continue|-continue|--continue=*|-continue=*|-r|--resume|-resume|--resume=*|-resume=*|\
    --conversation|-conversation|--conversation=*|-conversation=*)
      exec "$agy_native" "$@"
      ;;
    -p|--print|-print|--prompt|-prompt|-i|--prompt-interactive|-prompt-interactive|\
    --agent|-agent|--add-dir|-add-dir|--input-format|-input-format|--output-format|-output-format|\
    --json-schema|-json-schema|--print-timeout|-print-timeout|--settings|-settings|\
    --project|-project|--mode|-mode|--log-file|-log-file)
      agy_next_is_value=true
      ;;
    --) break ;;
    -*) ;;
    *) exec "$agy_native" "$@" ;;
  esac
done

if ! agy_catalog=$(timeout 15 "$agy_native" models </dev/null 2>/dev/null); then
  printf '%s\n' 'AGY 可用模型清单读取失败，本次无法启动轻量中度会话。' >&2
  exit 69
fi

# 当前清单只有型号 ID 和名称。识别轻量档名称，再比较 Gemini 版本。
if ! agy_choice=$(printf '%s\n' "$agy_catalog" | LC_ALL=C awk '
  NF >= 2 {
    id = tolower($1)
    label = tolower($0)
    if (id !~ /^[a-z0-9][a-z0-9._-]+$/ || (id !~ /-medium$/ && label !~ /\(medium\)[[:space:]]*$/)) next
    if (label !~ /(^|[^a-z0-9_])(hydrogen|flash|lite|lightweight|light|fast|compact|small|mini|nano)([^a-z0-9_]|$)/) next
    if (label ~ /(^|[^a-z0-9_])(neon|carbon|argon|orchestrator|opus|pro|ultra)([^a-z0-9_]|$)/) next
    print (id ~ /^gemini-/ ? 1 : 0) "\t" $1
  }
' | LC_ALL=C sort -k1,1n -k2,2V | tail -n 1 | cut -f 2) || [[ -z "$agy_choice" ]]; then
  printf '%s\n' 'AGY 可用清单里没有可识别的轻量 Medium 型号，本次已停止启动。' >&2
  exit 69
fi

exec "$agy_native" --model "$agy_choice" "$@"
