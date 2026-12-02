param([string]$Server = 'root@10.1.3.109', [string]$BackendPath)
$ErrorActionPreference = 'Stop'
if (-not $BackendPath) { $BackendPath = Join-Path (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)) 'semple-zhixiaoduo' }
$repo = (Resolve-Path $BackendPath).Path
$release = Join-Path $PSScriptRoot 'backend-release.sh'
$sshOptions = @('-o', 'ProxyCommand=none', '-o', 'ProxyJump=none')
if (-not (Get-Command mvn -ErrorAction SilentlyContinue)) { throw '未找到 mvn，请先将 Maven 加入 PATH' }
Push-Location $repo
try {
    mvn clean package
    if ($LASTEXITCODE -ne 0) { throw '后端构建失败' }
    if (-not (Test-Path 'target/zhixiaoduo.jar' -PathType Leaf) -or -not (Test-Path 'target/lib' -PathType Container)) { throw '后端产物缺少 JAR 或 lib' }
    $stage = ((& ssh @sshOptions $Server 'mktemp -d /tmp/zhixiaoduo-backend.XXXXXXXX') -join '').Trim()
    if ($LASTEXITCODE -ne 0 -or $stage -notmatch '^/tmp/zhixiaoduo-backend\.[A-Za-z0-9]+$') { throw '创建服务器上传目录失败' }
    & scp @sshOptions -r '.\target\zhixiaoduo.jar' '.\target\lib' $release "${Server}:$stage/"
    if ($LASTEXITCODE -ne 0) { throw '后端上传失败' }
    Write-Host "后端上传完成：bash '$stage/backend-release.sh' '$stage'"
} finally { Pop-Location }
