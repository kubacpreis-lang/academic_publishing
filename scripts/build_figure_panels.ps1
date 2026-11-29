param(
  [string]$RepositoryRoot = (Split-Path -Parent $PSScriptRoot)
)

Add-Type -AssemblyName System.Drawing

$figureDirectory = Join-Path $RepositoryRoot "public\figures"
$panelDirectory = Join-Path $figureDirectory "panels"
New-Item -ItemType Directory -Force -Path $panelDirectory | Out-Null

function Export-FigurePanel {
  param(
    [string]$Source,
    [string]$Destination,
    [System.Drawing.Rectangle]$Crop,
    [System.Drawing.Rectangle[]]$WhiteMasks = @()
  )

  $sourceImage = [System.Drawing.Bitmap]::FromFile($Source)
  try {
    $panel = New-Object System.Drawing.Bitmap($Crop.Width, $Crop.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $graphics = [System.Drawing.Graphics]::FromImage($panel)
      try {
        $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
        $graphics.DrawImage($sourceImage, (New-Object System.Drawing.Rectangle(0, 0, $Crop.Width, $Crop.Height)), $Crop, [System.Drawing.GraphicsUnit]::Pixel)
        foreach ($mask in $WhiteMasks) {
          $graphics.FillRectangle([System.Drawing.Brushes]::White, $mask)
        }
      } finally {
        $graphics.Dispose()
      }
      $panel.Save($Destination, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $panel.Dispose()
    }
  } finally {
    $sourceImage.Dispose()
  }
}

$figure1 = Join-Path $figureDirectory "figure-1.png"
$figure2 = Join-Path $figureDirectory "figure-2.png"

# Figure 1 uses a shared horizontal canvas. White masks remove only fragments
# belonging to adjacent panels where the published panel bounds overlap.
Export-FigurePanel $figure1 (Join-Path $panelDirectory "figure-1a.png") `
  (New-Object System.Drawing.Rectangle(10, 6, 735, 721)) `
  @((New-Object System.Drawing.Rectangle(680, 0, 55, 130)))
Export-FigurePanel $figure1 (Join-Path $panelDirectory "figure-1b.png") `
  (New-Object System.Drawing.Rectangle(690, 5, 715, 690)) `
  @(
    (New-Object System.Drawing.Rectangle(635, 0, 80, 218)),
    (New-Object System.Drawing.Rectangle(0, 575, 45, 115))
  )
Export-FigurePanel $figure1 (Join-Path $panelDirectory "figure-1c.png") `
  (New-Object System.Drawing.Rectangle(1320, 5, 571, 690)) `
  @((New-Object System.Drawing.Rectangle(0, 200, 85, 390)))

# Figure 2 panels have explicit horizontal borders in the source composite.
Export-FigurePanel $figure2 (Join-Path $panelDirectory "figure-2a.png") `
  (New-Object System.Drawing.Rectangle(0, 0, 1019, 361))
Export-FigurePanel $figure2 (Join-Path $panelDirectory "figure-2b.png") `
  (New-Object System.Drawing.Rectangle(0, 381, 1019, 568))
Export-FigurePanel $figure2 (Join-Path $panelDirectory "figure-2c.png") `
  (New-Object System.Drawing.Rectangle(42, 969, 934, 570))

Write-Output "Generated Figure 1 and Figure 2 panel assets in $panelDirectory"
