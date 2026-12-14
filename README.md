# Constellation Recognizer

**[Open the live demo](https://constellation-recognizer.vercel.app/)**

Computer vision project from the Physics and Astronomy Club, IIT Roorkee. The browser demo thresholds a star image, groups connected bright regions, selects three candidate stars and compares their triangle geometry with five references: **Orion, Gemini, Scorpius, Ursa Major and Ursa Minor**.

## Interactive demo

- Five original reference images and local PNG/JPEG/WebP uploads.
- Adjustable brightness threshold, binary-mask view and candidate-region markers.
- Automatic area-based selection or manual selection of three detected candidates.
- True triangle angles and a ranked list of mean angular errors for all references.
- Exact 90-degree image rotation to inspect geometric invariance.
- Entirely in-browser processing, with no backend, model API or build step.

This is a limited geometric matching experiment, not a general sky-identification tool. The five displayed reference images also generate the templates. Their self-matches are demonstrations, not independent validation or a measured accuracy score. The original ambition of covering all 88 constellations remains future work.

## Run locally

```sh
python -m http.server 8080 --directory web
```

Open http://localhost:8080. Serve over HTTP so the local worker and reference JSON can load.

## Rebuild references and check

```sh
python -m pip install -r requirements-demo.txt
python scripts/export_templates.py
node --test tests/engine.test.cjs
node --check web/app.js
```

The original notebook and research PDF are retained. See [METHODOLOGY.md](METHODOLOGY.md) for changes to the original angle calculation, template provenance, region selection and limitations.

## Free deployment

Import the repository into Vercel, select **Other**, and retain the repository root as Root Directory. `vercel.json` publishes `web` with no build command or environment variables. Connected GitHub pushes redeploy automatically. Cloudflare Pages can also serve `web` without a build step.
