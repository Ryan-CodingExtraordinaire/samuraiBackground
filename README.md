# Shadow Samurai ASCII

## Install in Lively

Drag `Shadow-Samurai-ASCII.zip` into Lively Wallpaper, or use **Add Wallpaper** and select the zip. Select the wallpaper, then use **Customize** to change its settings. Keep the zip intact when importing it.

The wallpaper also opens directly from `index.html` in a modern browser, without a server or internet connection. Browser previews use the defaults; Lively's Customize panel controls the settings.

## Controls

- **Character size** controls the ASCII grid. Smaller is more detailed; larger is cheaper.
- **Samurai scale** changes the size of the composition.
- **Smoke density**, **speed**, and **brightness** control the blade and back trails. Set density or brightness to zero to hide the smoke; set speed to zero to freeze it.
- **Maximum frames per second** limits animation updates. Lower the frame rate or smoke density to reduce work.
- The three color controls change the samurai, smoke, and background.

The provided reference is embedded locally and sampled only to construct the static ASCII layer. The source image is never displayed; both the figure and smoke are rendered using printable ASCII characters. The static layers are rebuilt only on resize or relevant setting changes. Smoke is drawn separately and animation pauses while the page is hidden.
