# Deploying

The app is a static build (`npm run build` → `build/`). Two manual options:

## Netlify (drag and drop)

1. `npm run build`
2. Go to https://app.netlify.com/drop and drag the `build/` folder in.
3. Netlify serves it over HTTPS immediately — required for Web MIDI.

## GitHub Pages

1. Create a GitHub repo for this project (ask before doing this — it's a
   public-visibility decision).
2. Build with the repo name as the base path, e.g. for
   `github.com/<user>/sp404-fx-controller`:
   ```bash
   BASE_PATH=/sp404-fx-controller npm run build
   ```
3. Push the contents of `build/` to the `gh-pages` branch (e.g. with the
   `gh-pages` npm package, or a manual `git subtree push`).
4. Enable GitHub Pages for that branch in the repo settings.

Either way: open the resulting HTTPS URL on the Android phone, then use
"Add to Home Screen" in Chrome so it installs as a PWA.
