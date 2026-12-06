param(
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$backend = Join-Path $root "exam-system-backend"
$jar = Join-Path $backend "target\exam-system.jar"

if (-not (Test-Path $jar)) {
    throw "尚未构建项目，请先运行 .\build.ps1"
}

function Find-Java {
    if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
        return Join-Path $env:JAVA_HOME "bin\java.exe"
    }
    $command = Get-Command java.exe -ErrorAction SilentlyContinue
    if ($command) {
        return $command.Source
    }
    $patterns = @(
        "D:\IntelliJ IDEA*\jbr\bin\java.exe",
        "$env:LOCALAPPDATA\Programs\IntelliJ IDEA*\jbr\bin\java.exe",
        "C:\Program Files\JetBrains\IntelliJ IDEA*\jbr\bin\java.exe",
        "C:\Program Files\Eclipse Adoptium\jdk*\bin\java.exe",
        "C:\Program Files\Java\jdk*\bin\java.exe"
    )
    foreach ($pattern in $patterns) {
        $candidate = Get-ChildItem $pattern -File -ErrorAction SilentlyContinue | Select-Object -Last 1
        if ($candidate) {
            return $candidate.FullName
        }
    }
    throw "未找到 Java。请安装 JDK 25/26，或设置 JAVA_HOME。"
}

$java = Find-Java
$port = if ($env:PORT) { $env:PORT } else { "8080" }

Write-Host "大学生计算机基础网上考试系统" -ForegroundColor Cyan
Write-Host "访问地址：http://localhost:$port"
Write-Host "按 Ctrl+C 停止服务。"

if (-not $NoBrowser) {
    Start-Process "http://localhost:$port"
}

Push-Location $backend
try {
    & $java -jar $jar
} finally {
    Pop-Location
}
