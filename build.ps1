$ErrorActionPreference = "Stop"

$root = $PSScriptRoot
$backend = Join-Path $root "exam-system-backend"
$frontend = Join-Path $root "exam-system-frontend"

function Find-JavaHome {
    if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
        return $env:JAVA_HOME
    }

    $javaCommand = Get-Command java.exe -ErrorAction SilentlyContinue
    if ($javaCommand) {
        return Split-Path (Split-Path $javaCommand.Source -Parent) -Parent
    }

    $patterns = @(
        "D:\IntelliJ IDEA*\jbr",
        "$env:LOCALAPPDATA\Programs\IntelliJ IDEA*\jbr",
        "C:\Program Files\JetBrains\IntelliJ IDEA*\jbr",
        "C:\Program Files\Eclipse Adoptium\jdk*",
        "C:\Program Files\Java\jdk*"
    )
    foreach ($pattern in $patterns) {
        $candidate = Get-ChildItem $pattern -Directory -ErrorAction SilentlyContinue |
            Where-Object { Test-Path (Join-Path $_.FullName "bin\java.exe") } |
            Select-Object -Last 1
        if ($candidate) {
            return $candidate.FullName
        }
    }
    throw "未找到 JDK。请安装 JDK 25/26，或设置 JAVA_HOME。"
}

function Find-Maven {
    $command = Get-Command mvn.cmd -ErrorAction SilentlyContinue
    if ($command) {
        return $command.Source
    }
    $patterns = @(
        "D:\IntelliJ IDEA*\plugins\maven\lib\maven3\bin\mvn.cmd",
        "$env:LOCALAPPDATA\Programs\IntelliJ IDEA*\plugins\maven\lib\maven3\bin\mvn.cmd",
        "C:\Program Files\JetBrains\IntelliJ IDEA*\plugins\maven\lib\maven3\bin\mvn.cmd"
    )
    foreach ($pattern in $patterns) {
        $candidate = Get-ChildItem $pattern -File -ErrorAction SilentlyContinue | Select-Object -Last 1
        if ($candidate) {
            return $candidate.FullName
        }
    }
    throw "未找到 Maven。请安装 Maven 3.9+，或使用包含内置 Maven 的 IntelliJ IDEA。"
}

$javaHome = Find-JavaHome
$maven = Find-Maven
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$env:JAVA_HOME = $javaHome
$env:Path = "$(Join-Path $javaHome 'bin');$env:Path"
$env:npm_config_cache = Join-Path $root ".npm-cache"
$env:npm_config_registry = "https://registry.npmjs.org"

Write-Host "使用 JDK: $javaHome"
Write-Host "构建前端..."
Push-Location $frontend
try {
    if (-not (Test-Path "node_modules")) {
        & $npm install
    }
    & $npm run build
} finally {
    Pop-Location
}

$static = Join-Path $backend "src\main\resources\static"
$resolvedBackend = [System.IO.Path]::GetFullPath($backend)
$resolvedStatic = [System.IO.Path]::GetFullPath($static)
if (-not $resolvedStatic.StartsWith($resolvedBackend, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "静态资源目标路径不在后端工程内，已停止构建。"
}
if (Test-Path $static) {
    Remove-Item -LiteralPath $static -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $static | Out-Null
Copy-Item (Join-Path $frontend "dist\*") $static -Recurse -Force

Write-Host "构建后端..."
Push-Location $backend
try {
    & $maven test package
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "构建完成：$(Join-Path $backend 'target\exam-system.jar')" -ForegroundColor Green
Write-Host "运行 .\start.ps1 启动应用。"
