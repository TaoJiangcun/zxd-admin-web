#!/usr/bin/env bash
set -euo pipefail
src=${1:?用法：frontend-release.sh /tmp/zhixiaoduo-pc.XXXXXXXX/dist}
site=/etc/nginx/html
[[ $EUID -eq 0 && -s $src/index.html && -d $src/assets ]] || { echo '前端产物或权限无效' >&2; exit 1; }
nginx -t
nginx_config=$(nginx -T 2>&1)
grep -Fq 'server_name 10.1.3.109;' <<< "$nginx_config" || { echo '未找到目标站点' >&2; exit 1; }
grep -Fq 'root /etc/nginx/html;' <<< "$nginx_config" || { echo '未确认站点目录' >&2; exit 1; }
[[ -s $site/index.html && -d $site/assets ]] || { echo '现有站点目录不完整' >&2; exit 1; }
backup=$(mktemp -d /var/backups/zhixiaoduo-pc.XXXXXXXX)
cp -a "$site/index.html" "$site/assets" "$backup/"
cp -a "$src/assets/." "$site/assets/"
next=$(mktemp "$site/.index.html.XXXXXXXX")
trap 'rm -f "$next"' EXIT
install -m 0644 "$src/index.html" "$next"
mv -fT "$next" "$site/index.html"
cmp "$src/index.html" "$site/index.html"
trap - EXIT
printf '前端发布完成，旧版备份：%s\n' "$backup"
