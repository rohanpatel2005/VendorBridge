$files = Get-ChildItem -Path "c:/Users/ronny/Desktop/Vendor/backend/src/controllers/*.js"
foreach ($f in $files) {
    $content = [System.IO.File]::ReadAllText($f.FullName)
    $content = $content.Replace('      module:', '      entityType:')
    [System.IO.File]::WriteAllText($f.FullName, $content)
    Write-Host "Fixed: $($f.Name)"
}
