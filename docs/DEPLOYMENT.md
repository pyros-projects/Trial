# Deploy Trial to Netlify

The deployment scripts export the gallery to `dist/site` and runnable HTML to `dist/artifacts`. They upload the apps first, then the gallery. The default is a draft. Pass `--prod` on POSIX or `-Production` in PowerShell to publish.

| Project | Host | Netlify project ID |
|---|---|---|
| Gallery | [trial-by-pyro.netlify.app](https://trial-by-pyro.netlify.app/) | `80ef3988-ce08-4df7-b6ea-713e2f9ac354` |
| Apps and downloads | `trial-by-pyro-builds.netlify.app` | `9e359830-9595-4d0c-abbf-5144832797c8` |

Pass the **gallery** project ID to the wrapper. It resolves the companion project from the active Netlify account.

## Requirements

- Python 3.11 or newer.
- Netlify CLI installed with `npm install -g netlify-cli` and authenticated with `netlify login`, or an existing `NETLIFY_AUTH_TOKEN` environment variable.
- Optional Pillow for optimized screenshots: `python -m pip install Pillow`. Install it into the Python interpreter used for the build.

No Node packages or Python packages are required by the exporter itself. Without Pillow, it copies only the selected top-level screenshot for each run unchanged, retaining its original extension. Previews remain available, and the build prints the size plus the Pillow installation command. Install Pillow when a smaller upload is preferred.

Generated comparison and model preview images also reuse the catalog's prompt icons. The renderer uses an available symbol font and omits only the decorative glyph if it cannot render it. No font download is required; titles, screenshots, and share metadata remain available. The gallery itself renders icons using browser fonts.

## Name runs for public grouping

**Include the full task ID in the run-folder name.** The public exporter intentionally ignores `metadata.json`, so it can associate a result with its prompt only from a catalog ID such as `01-fluid-simulation` in that name.

```sh
python tools/new_run.py --model my-model --run 01-fluid-simulation-001 --task 01-fluid-simulation
```

This creates `results/my-model/01-fluid-simulation-001/`. A name such as `fluid-001` remains valid in the local gallery when its metadata declares the task, but the public export displays it without an assigned prompt or prompt comparison group.

## Build and inspect locally

From the package root, run:

```powershell
.\scripts\build-site.ps1
netlify dev --offline --dir dist/site --port 8888 --no-open
```

On macOS or Linux:

```sh
sh scripts/build-site.sh
netlify dev --offline --dir dist/site --port 8888 --no-open
```

Open `http://localhost:8888`. Apps load from the configured `artifactOrigin`. For local app interaction checks, build with `--artifact-origin http://localhost:8889` (PowerShell: `-ArtifactOrigin http://localhost:8889`) and run `python -m http.server 8889 --directory dist/artifacts` in another terminal. This serves the original apps from a separate local origin. The plain app server does not apply source-download redirects or response headers; verify those on a Netlify draft. Netlify Dev handles the gallery's API routes.

The build prints the file count, total byte size, and screenshot size reduction. For a machine-readable report, use `python tools/build_site.py --json`. The public data is saved at `dist/site/api/data.json`.

PowerShell accepts `-Python 'C:\path\to\python.exe'`, `-Screenshots none`, and `-Json`. POSIX accepts `PYTHON=/path/to/python sh scripts/build-site.sh --screenshots none --json`. The Python CLI also accepts `--screenshots none`.

Only the owned `dist/site` and `dist/artifacts` outputs are replaced by a rebuild. The exporter refuses to overwrite unrelated files or follow symlinks and Windows junctions. Retain their ownership markers in `dist` when rebuilding an existing export.

## Deploy to an existing site

Pass the existing Netlify project ID:

```powershell
.\scripts\deploy-netlify.ps1 -SiteId 'YOUR_SITE_ID'
```

```sh
sh scripts/deploy-netlify.sh --site-id YOUR_SITE_ID
```

Alternatively, set `NETLIFY_SITE_ID` or link this directory once with `netlify link`, then run the deployment script without a site argument. Explicit site IDs take precedence over the environment and the local link. If no target is selected, the script stops before deployment.

Set `artifactOrigin` in `gallery/static/appsettings.json` to `https://YOUR_SITE_NAME-builds.netlify.app`. Both projects must be visible to the authenticated CLI. The scripts check the selected gallery project and resolve the exact companion name before building. An unknown target stops the upload.

| Mode | App destination | Gallery destination |
|---|---|---|
| Draft | `builds-preview--YOUR_SITE_NAME-builds.netlify.app` | Unique draft URL |
| Production | `YOUR_SITE_NAME-builds.netlify.app` | `YOUR_SITE_NAME.netlify.app` |

Drafts share the same app preview alias. A later draft replaces that alias. Production stays unchanged. For installations using one Netlify project, the wrappers still support the older `https://builds--YOUR_SITE_NAME.netlify.app` configuration. In that case the production app upload uses the `builds` alias on the gallery project. Reserve these alias names when naming Git branches.

The scripts copy the exact artifact export into a temporary CLI directory so the gallery headers cannot leak into app responses. They clean up that directory after deployment. If the artifact upload fails, the gallery upload stops. Both returned JSON records contain the deploy URLs. The scripts set `CI=true` to surface missing configuration as an error. Uploading only `dist/site` leaves the apps unchanged.

## Create a site explicitly

The split export requires an existing project. For a new two-project installation, create the gallery project and its companion ending in `-builds`, then configure `siteUrl` and `artifactOrigin` with their full origins. The legacy single-origin mode, with `artifactOrigin` omitted, also supports explicit creation through the wrappers:

```powershell
.\scripts\deploy-netlify.ps1 -SiteName 'trial-by-pyro'
```

```sh
sh scripts/deploy-netlify.sh --site-name trial-by-pyro
```

If the account belongs to multiple teams, also pass `-Team 'YOUR_TEAM_SLUG'` or `--team YOUR_TEAM_SLUG`. No team or account is hardcoded. Netlify may choose a suffixed name if the requested name is unavailable; use the project ID returned by the CLI for subsequent deployments.

An existing local link to a different name is rejected. Use its intended project ID, or explicitly run `netlify unlink` before creating another site. Supplying a new site name is the action that requests site creation; building the package never creates or links a site.

## Publish to production

After inspecting the draft URL, deploy the same current source with production enabled:

```powershell
.\scripts\deploy-netlify.ps1 -SiteId 'YOUR_SITE_ID' -Production
```

```sh
sh scripts/deploy-netlify.sh --site-id YOUR_SITE_ID --prod
```

The deployment scripts also accept the Python and screenshot options described above. They rebuild each time, so the uploaded data reflects the files present when the script runs.

## What the public export contains

| Included | Excluded |
| --- | --- |
| Gallery HTML, CSS, JavaScript, model settings, local Geist fonts, SVG icons, licenses, favicon, logo and supplied Deep-SWE reference snapshot | Source code for the gallery server and build scripts |
| Public prompt catalog, prompt and acceptance Markdown | Prompt fixtures, private evaluator material and extra documents |
| One top-level HTML result per run; legacy custom catalog demos only at `project/gallery/index.html` | The rest of each project, project archives, dependencies and extra HTML variants |
| A small share page per implementation, reusing its existing screenshot | Duplicate HTML builds or screenshot copies for link previews |
| A share page per submitted prompt, plus one compact JPEG comparison preview when Pillow and thumbnails are available | Raw evidence images or additional copies of submitted applications |
| A share page per model, plus one compact JPEG using existing thumbnails from different prompts | Duplicate submitted builds or raw evidence for model previews |
| One screenshot per run: metadata-free WebP up to 1280 pixels with Pillow, or the original selected screenshot otherwise | Extra screenshots, recordings, logs, audio and `evidence/` |
| Minimal public JSON and CSV | Run `metadata.json`, `report.json`, notes, environments, metrics, manifests and check details |
| Selected provider, harness, setting, runtime, quantization, and homepage fields from model-level `model.toml`, in public JSON | Raw TOML files and unrecognized profile fields |

Model keys and run labels come from folder names. Public model display labels, release dates and colors are supplied by `/appsettings.json`, which is copied byte-for-byte from `gallery/static/appsettings.json`, including with `--screenshots none`. Unlisted configuration files remain excluded. Tasks are inferred from catalog IDs in run-folder names. All current catalog tasks use `index.html`, `result.html`, or `app.html`, in that precedence. Compatibility support for an explicitly declared `real-apps` task in a custom catalog uses only `project/gallery/index.html`, with no top-level HTML fallback. The current catalog has no such entries. HTML bytes are copied unchanged; the public SHA-256 identifies the exact published bytes.

The supplied reference image is explicitly included as `/deep-swe-snapshot.png` with its original bytes. It is independent of run screenshots and remains included when `--screenshots none` is selected.

Optional `results/<model>/model.toml` profiles are an explicit public input. Only `provider`, `provider_url`, `harness`, `harness_url`, `setting`, `runtime`, `runtime_url`, `quantization`, and `quantization_url` are read into the `model_profiles` mapping, once per model present in the export. They supply the setup shown on cards and in the viewer; they do not pull data from run `metadata.json`. See [shared model setup](results.md#shared-model-setup) for the format and scope.

The current export includes all 24 prompt/acceptance pairs. The old Real Apps prompts and fixtures are retained on [`experimental/real-apps`](https://github.com/pyros-projects/Trial/tree/experimental/real-apps) and are not published by a main-branch build. Prompt 24 requires live research during development; its finished artifact remains offline, and `evidence/research.md` stays excluded like other raw evidence.

Public catalog entries include `look_for` when present. These short hints power the guidance beside each showcase prompt and the expandable overlay in the maximized viewer; private catalog fields are still excluded.

These exclusions apply to the static deployment, not GitHub. Evidence and other files committed to a public repository remain publicly accessible there. Inspect submissions before committing them; the exporter does not scan HTML for secrets or remove personal information visible in screenshot pixels.

Turn off **Project configuration > General > Powered by Netlify badge** for this showcase. Netlify can inject that badge into HTML responses at its edge, including submitted builds, which changes their downloaded hashes. The setting is already off for `trial-by-pyro.netlify.app`; check it when creating a different site. [Netlify documents the per-project setting and edge injection](https://docs.netlify.com/manage/projects/powered-by-netlify-badge/).

Netlify may also add hosting comments and metadata to HTML preview responses. The **Source** button uses `/sources/*` on the app origin, an internal rewrite to the same stored artifact with `application/octet-stream` and attachment headers. This preserves original download bytes without publishing another copy. Older gallery-origin HTML and source routes redirect to the app origin; they do not proxy executable HTML onto the gallery origin. The SHA-256 in the public inventory identifies the original bytes. Verify source downloads on a real Netlify draft or production deploy; Netlify Dev may apply rewrite headers differently.

The public data declares `mode: "public"` and a generation timestamp. Scores are `null`, check lists are empty, and check counts are zero because evaluation data is omitted. This does not turn missing evidence into a passing result. The local gallery continues to read full results with its existing behavior.

## Public routes and previews

The home page includes the current inventory totals in its social metadata. It reuses the first available prompt comparison JPEG. If the export has no comparison images, it uses a summary card.

**Share selection** uses `/#compare-models/shared/<key>/<key>` or `/#compare-models/all/<key>/<key>` with two or more URL-encoded model keys. These links open the gallery with a specific comparison. They share the home page's link preview and require no extra generated pages.

Legacy custom-catalog demos use `/demos/<model>/<run>/index.html`, with attachment downloads under `/demo-sources/`. Their response CSP applies both inside the viewer and to direct visits: opaque-origin sandbox, no scripted network connections, external resources, nested frames, or form submissions. Scripts/styles must be inline and assets embedded. The viewer adds **Reset demo**, which replaces the entire frame; in-memory work is discarded. See [Gallery demos](GALLERY_DEMOS.md) for the complete contract. A static demonstration does not establish full-app backend acceptance results.

The exporter rejects `netlify` and `data-netlify` attributes in **all** submitted HTML, because those could provision a Forms endpoint at deploy time. It never uploads application servers, functions, database files, or submitted deployment configuration. Keep Netlify form detection disabled as well; the current showcase has `processing_settings.ignore_html_forms: true` and no registered forms. This is a static publication boundary, not a general-purpose malware or secret scanner.

`/api/data` rewrites to `/api/data.json`; `/api/export.csv` downloads the public inventory. Prompt documents use `/prompts/<task-id>/prompt.md` and `/prompts/<task-id>/acceptance.md`.

Public app URLs live below `/artifacts/` on `https://trial-by-pyro-builds.netlify.app`. These HTML apps have no iframe or HTTP CSP sandbox. Forms, browser storage, import/export, popups, and other normal browser capabilities are available subject to the browser's own permissions. The browser's same-origin policy keeps app scripts from accessing the gallery's document or storage. Apps share their own origin with each other; this is not per-app storage isolation. Saved data remains in the visitor's browser, with no application server or database deployed. **Open app** opens a separate tab if a browser restricts an embedded feature.

Only the app HTML and its serving rules go into `dist/artifacts`; thumbnails stay in `dist/site`. If `artifactOrigin` is omitted, the exporter retains the older single-origin layout and its opaque sandbox, now allowing form submission. The viewer also keeps this safe fallback for same-origin runtime URLs. Legacy custom-catalog demos retain their existing disposable-demo policy.

**Copy link** creates a URL such as `https://trial-by-pyro.netlify.app/share/gpt-6_astra/04-deformable-physics/`. The exported `index.html` at that path contains the model label, prompt title, description, canonical URL, and Open Graph / Twitter card metadata. Its image points to the run's existing published screenshot. With screenshots disabled or absent, the page omits image metadata and uses a summary card. Link-preview appearance and refresh timing depend on the receiving platform.

Set the top-level `siteUrl` in `gallery/static/appsettings.json` to the site's public origin, for example `https://trial-by-pyro.netlify.app`. It supplies absolute canonical and image URLs in share-page metadata. It must be an HTTP(S) origin without credentials, a path, a query, or a fragment. A trailing slash is accepted. If omitted, it defaults to the existing Trial production origin. Draft deploys use that configured production origin in preview metadata; set a different origin before building if the draft itself should be canonical.

A real browser runs a tiny `location.replace` into the existing `/#play/<model>/<run>` viewer. Crawlers receive metadata in the initial HTML without executing JavaScript; there is no HTTP or meta-refresh redirect. A plain link remains available when JavaScript is disabled. The local Python gallery continues to copy `#play` links, and older public `#play` links still work.

**Copy link** beside a prompt shares `/compare/<task-id>/`. Each populated catalog prompt gets its own page with the prompt title, model and build counts, canonical URL, and Open Graph / Twitter metadata. The public data exposes these paths in `comparison_urls`. With Pillow and published screenshots available, the exporter creates one 1200 × 630 JPEG from up to three distinct models' thumbnails in release order. Without Pillow, it reuses the first available published screenshot; without screenshots, it emits a text-only summary card.

Comparison pages use the same crawler-friendly HTML pattern and send browsers to `/#compare/<task-id>`. That route opens the expanded category with every model, regardless of saved gallery filters. The local gallery copies this hash route directly. Closing the comparison clears its hash; opening and then closing an app returns to the comparison beneath it. Task IDs keep category links stable when titles or model order change.

**Copy link** in a selected model's heading shares `/models/<model-key>/`. Every model with exported builds gets a page with its configured display name, build and prompt counts, canonical URL, and Open Graph / Twitter metadata. The public data exposes these paths in `model_urls`. Browsers open `/#model/<model-key>`, a full-screen grid of that model's builds in prompt order, independently of saved gallery filters. The local gallery copies that hash directly. Individual build and prompt-comparison links retain their existing behavior.

With Pillow, each model page has one 1200 × 630 JPEG at `/models/<model-key>/preview.jpg`, built from up to three existing thumbnails for different prompts in catalog order. Repeated attempts for the same prompt do not consume additional panels; unassigned builds follow known prompts. Without Pillow, the page reuses an available published thumbnail; without screenshots, it uses a text-only summary card. These additions publish no new evidence or duplicate app source. Renaming a model's display label preserves the link; renaming its folder changes the key and URL.

Links identify model and run folders, so they survive display-name and sorting changes; renaming or removing those folders invalidates existing links. Shared links omit temporary query parameters and open at full viewport size. The viewer's model picker offers available builds for that same prompt, in the configured model order, independently of gallery filters. Multiple runs from one model include their run labels. Switching replaces the current iframe, updates the link and color, and keeps the selected viewport size. **Look for** overlays the running app without restarting or resizing it.

No source HTML is rewritten, executed, installed, or bundled by the exporter. Netlify serves the generated files and the explicitly generated `_headers` and `_redirects`. Submitted artifacts cannot supply their own deployment configuration.

References: [Netlify CLI deploy](https://docs.netlify.com/cli/get-started/), [custom headers](https://docs.netlify.com/manage/routing/headers/), and [rewrites](https://docs.netlify.com/manage/routing/redirects/rewrites-proxies/).
