$events = Import-Csv (Join-Path $PSScriptRoot 'events.csv')
$timeline = $events | Where-Object Host -eq 'LAB01' | Sort-Object EventUTC
$timeline | Format-Table EventUTC,ReceivedUTC,Source,Event,Detail -AutoSize
$failure = $timeline | Where-Object Event -eq 'HTTP503' | Select-Object -First 1
$recovery = $timeline | Where-Object { $_.Event -eq 'HTTP200' -and $_.EventUTC -gt $failure.EventUTC } | Select-Object -First 1
if ($failure -and $recovery) {
  $gap = [TimeSpan]::Parse($recovery.EventUTC) - [TimeSpan]::Parse($failure.EventUTC)
  "Seconds between failed and healthy checks: $($gap.TotalSeconds)"
}
