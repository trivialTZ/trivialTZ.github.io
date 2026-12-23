# Xianzhe TZ Tang

Static site for GitHub Pages. Open `index.html` directly or serve this directory locally. No build, account, API keys, external font service or package installation is needed.

## Updating the site

- Edit the introduction, three research highlights and featured tools in `index.html`.
- Edit the full paper list in `research.html`. Preserve the article IDs when updating a publication so the homepage links stay valid.
- Keep the short, printable selection in `cv.html` in sync with the first-author papers. Article titles there link directly to arXiv.
- Edit the software list in `code.html`. Shared navigation and footer markup is present in each HTML file.
- Keep image attributions in `credits.html` and the font license files in `fonts/`. The supernova marker in `styles.css` is positioned relative to the 2003 Hubble composite.
- The header and favicon share the same white monogram in `images/logo.svg` and `favicon.svg`. Its strokes are 32 units wide. The diagonal crossing divides the 274-unit distance between the horizontal centerlines at 38.2%.
- Shared styling is in `styles.css`. `site.js` handles the mobile menu, image viewer, decorative stars and print button.

The original paths `index.html`, `research.html`, `code.html` and `cv.html` are preserved. The root of this folder is the publishing root. All local asset links are relative.

## SN 1994D playback

The homepage runs a local, time-compressed simulation. Hover over the supernova or focus it with Tab to reveal the SN 1994D label. Click, tap or press Enter on the star to open the B-band light curve and playback controls. Both star views and the graph share one clock in `lightcurve.js`. Dragging the curve pauses it. Closing the viewer keeps the chosen phase and playback state. Arrow keys change phase by 0.1 d, Home and End jump to the endpoints, and Space on the slider toggles playback. The animation pauses when neither view is on screen or the tab is hidden. Reduced-motion visitors start at peak with autoplay off.

The daily B-band fit is based on Richmond et al. (1995), Tables 5–8. See `credits.html#photometry` for data provenance. The light curve shows relative flux and the readout shows magnitude. The source intensity scales as 10^(-0.4 ΔB) before a nonlinear display stretch. The colors and apparent glow are illustrative. The two HST epochs do not form a time series.

## Hubble images

The homepage uses three public Hubble Legacy Archive products linked in `credits.html#ngc4526`.

- `images/ngc4526.webp` combines the 2003 ACS/WFC products `hst_9401_08_acs_wfc_f475w` and `hst_9401_08_acs_wfc_f850lp` in a contrast-enhanced two-band rendering. The full square spans 36 arcseconds (720 native pixels at 0.05 arcsec per pixel), rotated and resampled to 1440 pixels. The page crops and fades its edges.
- The 144 × 144 array in `lightcurve.js` comes from the 1994 WFPC2/PC product `hst_05375_05_wfpc2_f555w_pc_drz.fits`. It encodes a background-subtracted, tapered and log-compressed cutout centered on the supernova. Using the profile at 20% of the galaxy width preserves its angular scale.
- Matching 111 local peaks near the nucleus placed the supernova at (+183.43, +145.79) native pixels from the galaxy center in the ACS FITS array. The display transform places the center at (28.84634%, 74.73082%). Keep `--sn-x`, `--sn-y` and the canvas scale in sync if changing the crop or orientation.
- The dialog links to the separate 1994 Hubble release image `images/sn1994d.jpg`. All image assets are local. No archive calls are made during playback.
