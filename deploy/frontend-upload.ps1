param([string]$Server = 'root@10.1.3.109')
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$release = Join-Path $PSScriptRoot 'frontend-release.sh'
$sshOptions = @('-o', 'ProxyCommand=none', '-o', 'ProxyJump=none')
Push-Location $repo
try {
    if (-not (Test-Path 'node_modules/vite/bin/vite.js' -PathType Leaf)) { throw '缺少本地 Vite，请先运行 npm ci' }
    node node_modules/vite/bin/vite.js build
    if ($LASTEXITCODE -ne 0) { throw '前端构建失败' }
    if (-not (Test-Path 'dist/index.html' -PathType Leaf) -or -not (Test-Path 'dist/assets' -PathType Container)) { throw 'dist 缺少 index.html 或 assets' }
    $stage = ((& ssh @sshOptions $Server 'mktemp -d /tmp/zhixiaoduo-pc.XXXXXXXX') -join '').Trim()
    if ($LASTEXITCODE -ne 0 -or $stage -notmatch '^/tmp/zhixiaoduo-pc\.[A-Za-z0-9]+$') { throw '创建服务器上传目录失败' }
    & scp @sshOptions -r '.\dist' $release "${Server}:$stage/"
    if ($LASTEXITCODE -ne 0) { throw '前端上传失败' }
    Write-Host "前端上传完成：bash '$stage/frontend-release.sh' '$stage/dist'"
} finally { Pop-Location }
