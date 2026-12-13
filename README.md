# Shadow Samurai ASCII

## Install in Lively

Drag `Shadow-Samurai-ASCII.zip` into Lively Wallpaper, or use **Add Wallpaper** and select the zip. Select the wallpaper, then use **Customize** to change its settings. Keep the zip intact when importing it.

The wallpaper also opens directly from `index.html` in a modern browser, without a server or internet connection. Browser previews use the defaults; Lively's Customize panel controls the settings.

## Controls

- **Character size** controls the ASCII grid. Smaller is more detailed; larger is cheaper.
- **Samurai scale** changes the size of the composition.
- **Smoke density**, **speed**, and **intensity** control the blade and back trails. Set density or intensity to zero to hide the smoke; set speed to zero to freeze it.
- **Samurai shading** controls the added tonal lighting; zero restores a flat silhouette.
- **Maximum frames per second** limits animation updates. Lower the frame rate or smoke density to reduce work.
- The three color controls change the samurai, smoke, and background.

The original reference is embedded locally and sampled only to construct the static ASCII figure, mirrored and given a raised blade to echo the second reference. Because the original is a high-contrast silhouette, the softer grey lighting is an artistic addition rather than recovered image detail. The original image is never displayed; the background texture, figure and smoke are rendered using printable ASCII characters. The static layers are rebuilt only on resize or relevant setting changes. A small off-screen density map drives the smoke glyphs, and animation pauses while the page is hidden.
