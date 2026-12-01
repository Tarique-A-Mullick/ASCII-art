# PrismType — Animated ASCII Portrait Studio

A colourful, responsive, client-side ASCII portrait creator built with HTML, CSS and vanilla JavaScript Canvas.

## Features
- Upload JPG, PNG or WEBP images in portrait, landscape, square or panoramic ratios (or drag and drop onto the canvas); the full photo is shown without cropping
- Convert image brightness into text characters
- Sixteen colour modes: Original (uses sampled photo colours without palette tint), Prism, Neon, Sunset, Ocean, Mono, Aurora, Candy, Cyberpunk, Forest, Lavender, Fire, Arctic, Galaxy, Tropical and Gold
- Adjustable character density and contrast
- Motion, cursor interaction and glow toggles
- Download the current artwork as PNG
- Record a short 6-second WebM animation (Chrome/Edge recommended)
- Responsive layout
- Images are processed locally in the browser; there is no upload server

## Run on Windows
1. Extract `prismtype-portfolio.zip`.
2. Open the `animated-ascii-portfolio` folder.
3. Double-click `index.html` to open it in Chrome or Edge.

No Node.js, Python, package installation or API key is required.

### Optional: run with VS Code Live Server
1. Open the folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

## Project files
- `index.html` — page structure and controls
- `style.css` — responsive visual design
- `script.js` — image sampling, ASCII rendering, interaction and export

## How it works
1. The browser loads the selected image using a local object URL.
2. An offscreen canvas draws a scaled copy of the image.
3. JavaScript samples pixel brightness and maps it to a character from a glyph ramp.
4. The selected palette colours each glyph.
5. `requestAnimationFrame()` redraws the portrait for motion and pointer interaction.

## Portfolio description
**PrismType — Animated ASCII Portrait Studio:** Built a browser-based creative coding application that transforms uploaded portraits into colourful animated ASCII artwork using HTML Canvas and vanilla JavaScript. Implemented real-time pixel sampling, brightness-to-glyph mapping, interactive motion, configurable palettes, and PNG/WebM export.

## Notes
- Video export uses the browser's MediaRecorder API and WebM format. Browser support varies; use a recent Chrome or Edge.
- The Google Fonts import is optional. If offline, the app falls back to monospace/system fonts.
- Use photos you have permission to use, especially before publishing artwork online.
