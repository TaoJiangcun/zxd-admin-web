#!/usr/bin/env bash
set -euo pipefail

stage=${1:?用法：backend-release.sh /tmp/zhixiaoduo-backend.XXXXXXXX}
app=/usr/local/service/zhixiaoduo
java=/usr/local/jdk21/bin/java
port=8011
[[ $EUID -eq 0 && -s $stage/zhixiaoduo.jar && -d $stage/lib ]] || { echo '后端产物或权限无效' >&2; exit 1; }
[[ -x $java && -d $app/logs && -s $app/zhixiaoduo.jar && -d $app/lib ]] || { echo '线上后端目录不完整' >&2; exit 1; }
for cmd in ss curl python3 flock; do
    command -v "$cmd" >/dev/null || { echo "缺少命令：$cmd" >&2; exit 1; }
done
exec 9>"$app/.release.lock"
flock -n 9 || { echo '已有后端发布进行中' >&2; exit 1; }
pid=$(ss -H -lntp "sport = :$port" | sed -n 's/.*pid=\([0-9][0-9]*\).*/\1/p' | sort -u)
[[ $pid =~ ^[0-9]+$ && -d /proc/$pid ]] || { echo '无法确认 8011 监听进程' >&2; exit 1; }
[[ $(readlink -f /proc/$pid/cwd) == "$app" ]] || { echo '监听进程目录不匹配' >&2; exit 1; }
[[ $(readlink -f /proc/$pid/exe) == $(readlink -f "$java") ]] || { echo '监听进程 JDK 不匹配' >&2; exit 1; }
mapfile -d '' -t old_args < /proc/$pid/cmdline
jar_arg=$(printf '%s\n' "${old_args[@]}" | awk 'want {print; exit} $0 == "-jar" {want=1}')
[[ $jar_arg == zhixiaoduo.jar || $jar_arg == "$app/zhixiaoduo.jar" ]] || { echo '监听进程不是预期 JAR' >&2; exit 1; }
stamp=$(date +%Y%m%d-%H%M%S)
backup=$(mktemp -d "$app/.release-backup.XXXXXXXX")
envfile=$(mktemp /root/.zhixiaoduo-env.XXXXXXXX)
newjar="$app/.zhixiaoduo.jar.$stamp"
newlib="$app/.lib.$stamp"
log="$app/logs/manual-release-$stamp.log"
keep_env=1
cleanup() { [[ $keep_env -eq 0 ]] || printf '请保留环境文件：%s\n' "$envfile" >&2; }
trap cleanup EXIT
cat /proc/$pid/environ > "$envfile"
chmod 600 "$envfile"
install -m 0644 "$stage/zhixiaoduo.jar" "$newjar"
cp -a "$stage/lib" "$newlib"
compgen -G "$newlib/*.jar" >/dev/null || { echo 'lib 目录没有 JAR' >&2; exit 1; }
cp -a "$app/zhixiaoduo.jar" "$backup/"
kill -TERM "$pid"
for _ in {1..30}; do
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
done
if kill -0 "$pid" 2>/dev/null; then
    echo '旧进程未退出，未替换线上文件' >&2
    exit 1
fi
mv -T "$app/lib" "$backup/lib"
mv -T "$newlib" "$app/lib"
mv -fT "$newjar" "$app/zhixiaoduo.jar"
cd "$app"
nohup python3 -c 'import os,sys; e={x.split(b"=",1)[0]:x.split(b"=",1)[1] for x in open(sys.argv[1],"rb").read().split(b"\0") if b"=" in x}; os.execve(sys.argv[2],sys.argv[2:],e)' "$envfile" "$java" "${old_args[@]:1}" >> "$log" 2>&1 </dev/null &
new_pid=$!
for _ in {1..30}; do
    if kill -0 "$new_pid" 2>/dev/null && curl -fsS --max-time 2 "http://127.0.0.1:$port/service/api/system/ping" | grep -F 'UP' >/dev/null; then
        keep_env=0
        rm -f "$envfile"
        printf '后端发布完成，旧版备份：%s\n' "$backup"
        exit 0
    fi
    sleep 2
done
echo "后端健康检查失败。备份：$backup；日志：$log" >&2
exit 1
