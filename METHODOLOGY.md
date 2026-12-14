# Method and scope

## Changes from the original notebook

The original workflow thresholds an image, clusters neighboring pixels, ranks clusters by area and matches three-star triangle angles. The notebook uses an arbitrary cluster pixel as each star location, and its slope/atan angle calculation is singular for vertical edges and can replace obtuse angles with their supplements. Several stored reference triples do not sum to 180 degrees.

The demo preserves the threshold/cluster/three-star idea but uses centroids and computes true interior angles with `atan2(abs(cross(u,v)), dot(u,v))`. All three sorted angles are compared using mean absolute error in degrees. Nearly collinear and duplicate points return no prediction. The original hardcoded angle triples are not reused because they are incompatible with corrected geometry.

## Reference construction

`scripts/export_templates.py` uses the existing five JPEGs in `Constellations_test_images`. Pixels are converted to rounded luminance `0.2126 R + 0.7152 G + 0.0722 B`, thresholded at 80, and grouped into eight-connected components. Regions smaller than four pixels or larger than 2% of the image are excluded. Candidates are ranked by area, then centroid y/x for deterministic ties. The three largest define each template.

The exporter uses independent Python/SciPy component labeling. The browser implements the same selection with a local JavaScript worker. Source-image SHA-256 checksums, centroids, dimensions and template angles are recorded in `web/templates.json`. JPEG decoding may introduce small platform-dependent differences around a threshold.

The source images are copied without modification into `web/samples`. Photographer attribution and acquisition sources were not recorded in the original repository; they are not claimed as original photography. The existing MIT license is retained.

## Interpretation and failure modes

The sample images also build the references, so their self-matches do not establish out-of-sample accuracy. There are only five templates. No accuracy percentage or probability is reported. A 6-degree mean-error display cutoff and a 1-degree gap notice are uncalibrated UI heuristics, not scientifically validated confidence thresholds.

Area approximates apparent brightness in this algorithm; it does not measure stellar magnitude. Background glow, connected stars, noise and exposure can change area ranking. Three stars can match unrelated constellations by chance. The program does not perform astrometry, catalog-level star identification, image registration, coordinate estimation or recognition across all 88 constellations.

Triangle shape is invariant to rotation, reflection, translation and uniform scale if the same three stars are selected. Resampling, cropping and threshold changes may alter selection. Manual selection exposes this sensitivity. The image rotation control uses a right-angle canvas transform without interpolation; templates stay fixed.

## Local processing

Uploads accept PNG/JPEG/WebP under 15 MB, reject decoded images above 50 megapixels, and resize to at most 1,800 pixels per side. Files are decoded locally, and pixel buffers are transferred to a Web Worker. No image is uploaded or sent to an API. Loading and analysis have bounded timeouts and retry controls. The 200-marker display cap does not limit the candidate list used for selection.

The demo's optional Google Fonts use system-font fallbacks. No vision runtime, Python server or model download is required.
