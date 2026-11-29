param(
  [Parameter(Mandatory = $true)]
  [string]$OutputDirectory
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech

$resolvedDirectory = [System.IO.Path]::GetFullPath($OutputDirectory)
if (-not [System.IO.Directory]::Exists($resolvedDirectory)) {
  [System.IO.Directory]::CreateDirectory($resolvedDirectory) | Out-Null
}

$segments = @(
  "Can two very different rocket alloys be joined safely?",
  "Joining Inconel 718 directly to GRCop42 can create cracking, brittle phases, and separated copper-rich and copper-depleted regions.",
  "Inconel 718 supplies high-temperature strength, while GRCop42 moves heat away efficiently.",
  "The researchers used CALPHAD thermodynamic maps to design a graded route. The path moves from Inconel 718, through transition one and transition two, to GRCop42. Experiments checked this route for brittle phases and cracking before the joint was printed.",
  "A miscibility gap separated liquid in the direct joint. Copper-depleted islands solidified with brittle phases.",
  "Next, researchers need to measure strength, fatigue, heat flow, and thermal cycling, improve process quality, and validate full-scale components."
)

for ($index = 0; $index -lt $segments.Count; $index += 1) {
  $speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
  try {
    $speaker.SelectVoice("Microsoft Zira Desktop")
    $speaker.Rate = if ($index -eq 5) { 3 } else { 2 }
    $speaker.Volume = 100
    $outputPath = [System.IO.Path]::Combine($resolvedDirectory, ("{0:D2}-narration.wav" -f $index))
    $speaker.SetOutputToWaveFile($outputPath)
    # Explicit IPA avoids the voice interpreting the alloy name as an acronym
    # or reading 42 as forty-two. Cop uses the first syllable of copper.
    $escapedText = [System.Security.SecurityElement]::Escape($segments[$index])
    $spokenText = $escapedText.Replace('GRCop42', '<say-as interpret-as="characters">GR</say-as><break time="90ms"/><phoneme alphabet="ipa" ph="k&#x251;p">Cop</phoneme><break time="90ms"/>four<break time="70ms"/>two')
    $speaker.SpeakSsml('<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">' + $spokenText + '</speak>')
  }
  finally {
    $speaker.Dispose()
  }
}

$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $speaker.SelectVoice('Microsoft Zira Desktop')
  $speaker.Rate = 2
  $speaker.SetOutputToWaveFile([System.IO.Path]::Combine($resolvedDirectory, '04-graded.wav'))
  $speaker.Speak('The graded joint showed no islands in the examined microstructure, but lack-of-fusion pores remained in transition one.')
}
finally { $speaker.Dispose() }
