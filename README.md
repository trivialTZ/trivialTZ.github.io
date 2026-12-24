# Xianzhe TZ Tang

Static site for GitHub Pages. Serve this directory locally with `python3 -m http.server 8467 --bind 127.0.0.1`. Open the site at http://127.0.0.1:8467/ or open `index.html` directly. The opening 3D animation works in both modes. Only the separate nearby-universe image loses parallax on file URLs. No build, account, API keys, external font service or package installation is needed.

## Updating the site

- Edit the introduction, expansion timeline, three research studies, nearby-universe questions and featured tools in `index.html`. Keep the links and section IDs intact.
- Edit the full paper list in `research.html`. Preserve the article IDs when updating a publication so the homepage links stay valid.
- Keep the short, printable selection in `cv.html` in sync with the first-author papers. Article titles there link directly to arXiv.
- Edit the software list in `code.html`. Shared navigation and footer markup is present in each HTML file.
- Keep image attributions in `credits.html` and the font license files in `fonts/`. The supernova marker in `styles.css` is positioned relative to the 2003 Hubble composite.
- The header and favicon use the same monogram in `images/logo.svg` and `favicon.svg`. CSS displays the logo in black on the white header. Its strokes are 32 units wide. The diagonal crossing divides the 274-unit distance between the horizontal centerlines at 38.2%.
- Shared styling is in `styles.css`. `site.js` handles the mobile menu, image viewer and print button.
- Keep `sitemap.xml` and its plain-text fallback `sitemap.txt` in sync when adding or moving a page. List each canonical URL once. Use the root URL for Home and omit fragment links and the Google verification file.

The original paths `index.html`, `research.html`, `code.html` and `cv.html` are preserved. The root of this folder is the publishing root. All local asset links are relative.

## Expansion and structure

The opening animation follows one comoving region of space from redshift 3 to today. Drag the sphere or press the arrow keys to orbit. Home resets the camera when the sphere has focus. The time slider uses elapsed cosmic time. On the slider, Home and End select the first and last epochs and Space toggles playback. The gold marker jumps to the onset of acceleration. Autoplay pauses when the section is offscreen or the tab is hidden. Reduced-motion visitors start at the present with playback stopped.

- `#big-question` leads to the expansion timeline. `#research` opens the research chapters at the first study. `#energy` compares the simulated and observed probes from Tang et al. (2025, ApJL). `#lenses` covers time delays and lens selection. `#supernovae` uses SN 1994D to illustrate supernova distances and `#distances` explores twilight follow-up. `#nearby` returns to structure growth and the calibration of nearby distances.
- `background.js` integrates the homogeneous expansion, elapsed time and linear growth of matter perturbations. It uses flat matter plus smooth dark energy and neglects radiation. `universe.js` specifies the two background models, computes their acceleration transitions and connects the controls. Both models use the illustrative assumptions Ωb,0 = 0.049 and σ8,0 = 0.80. Read `credits.html#expansion` for the equations and publication sources. The camera distance follows a^(2/3) while the physical radius scales as a.
- `field.js` projects periodic particle tracks with WebGL and falls back to a simpler Canvas 2D projection. The primary data script `images/evolving.js` is loaded on startup. `images/constant.js` loads on demand. Each stores 13 snapshots of 57,344 particle tracks, with three wrapped position bytes and a logarithmic density byte per sample. The two simulations share an idealized initial density field. The plotted particle field illustrates clustering and is independent of the quantitative calculation of fσ₈. `images/universe.webp` is the poster shown while the simulation starts or if scripts are unavailable.
- The two simulation choices are shared with the ApJL chart. The Observations selection belongs solely to the chart. The three mock and observed rows use separate flat ΛCDM fits. The simulated universe in the animation uses the input parameters of the paper, while the plotted estimates and uncertainties come from Table 2.
- The three cumulative redshift cuts and the three separate flat ΛCDM fits in `history.js` are tabulated values. The matter density diagram retains the asymmetric BAO interval. The dashed input line is present only for simulations. Update the non-JavaScript defaults in `index.html` and the source notes in `credits.html` whenever changing the tables.
- `lens.js` renders the spherical thin lens by inverse mapping each image pixel back to the source plane. `history.js` varies the external convergence and source offset. The singular isothermal sphere is an illustrative model. At alignment, the source nucleus forms a ring and the readout reports its diameter. The static image `images/double.webp` gives the initial view without scripting.
- `structure.js` loads `images/structure.bin` only near the visible region. The 113,762 samples contain four unsigned 16-bit integers each. They encode the x, y and z positions of a simulated particle and a log density for rendering. The camera rotates around the center of the volume. Colors, point sizes and brightness are illustrative. A WebP still is used when the browser is offline on file URLs, has reduced motion or data saving enabled, or lacks WebGL support.
- The nearby-universe section contains research questions only. A future paper on supernova distance calibration can link back to `#standardization`. Work on peculiar velocities can link to `#growth`.

## SN 1994D playback

The homepage runs a local, time-compressed simulation. Hover over the supernova or focus it with Tab to reveal the SN 1994D label. Click, tap or press Enter on the star to open the B-band light curve and playback controls. Both star views and the graph share one clock in `lightcurve.js`. Dragging the curve pauses it. Closing the viewer keeps the chosen phase and playback state. Arrow keys change phase by 0.1 d, Home and End jump to the endpoints, and Space on the slider toggles playback. The animation pauses when neither view is on screen or the tab is hidden. Reduced-motion visitors start at peak with autoplay off.

The daily B-band fit is based on Richmond et al. (1995), Tables 5–8. See `credits.html#photometry` for data provenance. The light curve shows relative flux and the readout shows magnitude. The source intensity scales as 10^(-0.4 ΔB) before a nonlinear display stretch. The colors and apparent glow are illustrative. The two HST epochs do not form a time series.

## Hubble images

The homepage uses three public Hubble Legacy Archive products linked in `credits.html#ngc4526`.

- `images/ngc4526.webp` combines the 2003 ACS/WFC products `hst_9401_08_acs_wfc_f475w` and `hst_9401_08_acs_wfc_f850lp` in a contrast-enhanced two-band rendering. The full square spans 36 arcseconds (720 native pixels at 0.05 arcsec per pixel), rotated and resampled to 1440 pixels. The page crops the edges and keeps the supernova registered to the full square.
- The 144 × 144 array in `lightcurve.js` comes from the 1994 WFPC2/PC product `hst_05375_05_wfpc2_f555w_pc_drz.fits`. It encodes a background-subtracted, tapered and log-compressed cutout centered on the supernova. Using the profile at 20% of the galaxy width preserves its angular scale.
- Matching 111 local peaks near the nucleus placed the supernova at (+183.43, +145.79) native pixels from the galaxy center in the ACS FITS array. The display transform places the center at (28.84634%, 74.73082%). Keep `--sn-x`, `--sn-y` and the canvas scale in sync if changing the crop or orientation.
- The dialog links to the separate 1994 Hubble release image `images/sn1994d.jpg`. All image assets are local. No archive calls are made during playback.

## Separate ΛCDM fits

The homepage’s #ensemble plot uses the [revised Figure 3 calculation](https://github.com/trivialTZ/DM_DE_Signals_in_SNe_BAO_CMB/tree/c2d40fedef5beaf1379f9e325b9cd03159db8d97/refit). The DES24 posterior weights enter once, at the sampling stage. The 11,000 draws contain 5,808 distinct parameter sets. Each draw contributes to all three matter density curves and both H₀ curves. The sample order has no physical time interpretation. The separate comparison under #energy retains the paper’s Table 2 estimates.

To regenerate the display, follow the linked instructions in the analysis repository. Copy the generated `refit-output/fits-data.js` to `images/fits-data.js` here and update the script version in index.html. The file contains the projected draws, sample counts, example fits, curve domains and display curves. The canvas in `fits.js` defers autoplay until visible, stops on the last frame and honors reduced motion. See credits.html#ensemble for the source and normalization.
