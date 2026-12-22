# Results and evaluation data

Trial reads one artifact per run from a results directory. The local gallery lets you compare builds for the same prompt, inspect the source, and review optional evaluation records. It does not generate implementations, start submitted projects, or automatically judge their correctness.

The public static export contains a smaller set: the gallery, public prompt text, standalone HTML builds, thumbnails, selected shared model setup fields, and small share pages with link-preview metadata. Raw run metadata, evaluator reports, notes, evidence, project source, and archives are excluded. These exclusions apply to the static website: files committed to a public Git repository are still public. See [Hosting](DEPLOYMENT.md) for the export and deployment commands.

## Add a video experiment

Video lab is a separate collection of recorded experiments. It does not add tasks, builds, or scores to the 24-prompt HTML benchmark. Keep the original prompt at `videos/<experiment-id>/prompt.md` and add an entry to `videos/catalog.json`:

```json
[
  {
    "id": "short-animation",
    "title": "A short animation",
    "description": "Recorded results for the same animation brief.",
    "look_for": "Watch timing, motion, and how clearly the sequence tells its story.",
    "format": "Recorded video",
    "videos": [
      {
        "youtube_id": "O8_O6q4zivw",
        "model_key": "gpt-6.1_sol",
        "title": "A recorded result",
        "setting": "Max",
        "duration": "7:01"
      }
    ]
  }
]
```

Use unique lowercase experiment slugs of at most 80 characters and exact 11-character YouTube IDs, unique within each experiment. IDs differing only in letter case are rejected because their export paths collide on Windows. Each video needs a model folder key; `title`, `setting`, and `duration` are optional. Only include settings and durations you actually know for that recording. An HTML run's harness or effort setting is not evidence of how a video was produced. Match `model_key` to the display settings in `gallery/static/appsettings.json`.

Titles and model keys are limited to 200 characters; description and Look for text to 4,000; format and setting to 100. Text must be non-empty and contain no control characters. Duration uses minutes and two-digit seconds, such as `7:00` or `123:45`. The catalog must be a UTF-8 JSON array no larger than 1 MiB. Missing catalogs produce an empty collection; invalid catalogs, missing prompts, links, and junctions stop the export with an error.

The website publishes only the selected catalog fields, unchanged prompt bytes, and share pages. `/videos/` opens Video lab, `/videos/<experiment-id>/` opens the experiment, and `/videos/<experiment-id>/<youtube-id>/` opens one recording. Link previews reference YouTube's thumbnail URL; no video or thumbnail is downloaded into the export. Unlisted files, research notes, local recordings, and raw catalog fields stay outside the website. The local server serves only declared experiment prompts from this tree; use hash links locally. Rebuild and redeploy after changing the catalog.

## Included results

The December 2026 snapshot contains 334 HTML builds across 17 models and 24 prompts. The [model index](https://trial-by-pyro.netlify.app/#models) shows the current coverage. The [release table](../README.md#customize-the-gallery) links to the announcements and lists each setup.

| Model | Folder | HTML builds | Prompts |
|---|---|---:|---|
| [Opus 5.6](https://trial-by-pyro.netlify.app/models/anthropic_opus56/) | `anthropic_opus56` | 13 | 01–10, 12–13, 16 |
| [Gemini Helium](https://trial-by-pyro.netlify.app/models/google_gemini_helium/) | `google_gemini_helium` | 24 | 01–24 |
| Mistral 5 Nano | `mistral_5_nano` | 13 | 01–13 |
| Astra 6.3 | `gpt-6.3_astra` | 24 | 01–24 |
| Gemini Neon | `google_gemini_neon` | 24 | 01–24 |
| Astra 6.2 | `gpt-6.2_astra` | 24 | 01–24 |
| Gemini Carbon | `google_gemini_carbon` | 17 | 01–17 |
| Fable 5.2 | `anthropic_fable52` | 16 | 01–16 |
| GPT-6.1 Sol | `gpt-6.1_sol` | 24 | 01–24 |
| Opus 5.5 | `anthropic_opus55` | 24 | 01–24 |
| SWE-2 | `devin_swe2` | 24 | 01–24 |
| GPT-6 Astra | `gpt-6_astra` | 24 | 01–24 |
| Gemini 3.8 Flash | `google_gemini3.8_flash` | 24 | 01–24 |
| GLM 5.3 Flash | `zai_glm5.3_flash` | 14 | 01–14 |
| Qwen 3.8 Flash | `alibaba_qwen3.8_flash` | 7 | 01–06, 09 |
| Grok 4.6 | `xai_grok4.6` | 24 | 01–24 |
| Opus 5 | `anthropic_opus5` | 14 | 01–14 |

The counts reflect submitted files. No evaluator reports or scores are included. Each of the 155 builds from the eight latest additions has its original HTML and a selected screenshot. The associated model folder holds the reported setup. Additional working files and raw evidence remain with the submissions.

The gallery uses each prompt's number, title and decorative icon from [catalog.json](../prompts/catalog.json) across views and link previews.

## Build notices

Maintain short observations in the `buildNotices` object in [appsettings.json](../gallery/static/appsettings.json), keyed by the exact `model-folder/run-folder` ID. Each entry has a `type` (`runtime-error`, `slow-start`, or `run-cancelled`) and a plain-text `message` of 1–500 characters, without control characters. Optional `scope: "public"` limits a notice to the public showcase; the default `"all"` shows it in both galleries. The existing entries demonstrate a slow shader startup, a JavaScript error, and a cancelled agent run.

Use `run-cancelled` for context about an interrupted generation or testing run. It does not classify the submitted app as broken or disable its preview. GLM's stealth entry records my observation: I cancelled the run after about an hour because the agent kept unsuccessfully attempting to finish its own game during playtesting. This is not a verdict that the game cannot be completed.

Cards show a short attention label. Build details show the explanation, and direct implementation links open it from the toolbar's **Notice** control. **Hide notice**, Escape, or clicking the app clears the entire overlay; only the toolbar control remains for reopening it. Dismissing or reopening keeps the app's dimensions and running state intact. Switching models displays that build's own notice. Refresh reloads the settings.

GLM's drone racer has a runtime-error notice for particle effects during flight: `ps is not defined` interrupts rendering and HUD updates while physics continues. The fault is in the submitted particle renderer and occurs after startup.

These are manually maintained observations: update or remove an entry when its build or observed behavior changes. Invalid entries are ignored individually. The entire settings file is published with the site, so these messages contain public descriptions. Submitted HTML, raw metadata, and evidence remain separate.

## Start the local gallery

Python 3.11+ is required. No third-party Python packages are needed for the gallery.

```sh
python gallery/server.py --open
```

The default gallery address is [127.0.0.1:8765](http://127.0.0.1:8765/); standalone artifacts are served at [127.0.0.1:8766](http://127.0.0.1:8766/). Use `--port`, `--artifact-port`, and `--results-dir` for other ports or an existing result directory. The two ports must differ. **Refresh** rescans the directory without a build step or generated local result manifest.

Windows launchers are `run-gallery.bat` and `run-gallery.ps1`; macOS and Linux can use `sh run-gallery.sh`, from the project root.

## Result layout

Example directory structure:

```text
results/
  model_name/
    model.toml
    01-fluid-simulation-001/
      index.html
      metadata.json
      screenshot.png
      report.json
      evidence/
        validation.md
    24-capstone-001/
      index.html
      metadata.json
      screenshot.png
      evidence/
        research.md
        validation.md
```

Current tasks deliver exactly one `index.html` per run. The local importer also retains `project/` and `project.zip` support for legacy or custom project submissions. `result.html` and `app.html` are accepted aliases for standalone HTML results. ZIP archives are retained and downloaded without extraction.

`metadata.json`, screenshots, `report.json`, `notes.md`, and `evidence/` are optional. Screenshots may be named `screenshot` or `preview`, with `.png`, `.webp`, `.jpg`, or `.jpeg` extensions. A metadata-only entry can document a failed or blocked run.

A task is identified by `metadata.json.task_id`, a project's `benchmark.json.task_id`, or the full task ID within the run folder name, in that order. If no model display name is supplied, the original model folder spelling is preserved.

## Import a build

Run the importer from the project root. These examples assume agent output in a sibling `work/` directory:

```sh
python tools/new_run.py --model "Model Name" --run 01-fluid-simulation-001 --task 01-fluid-simulation --html ../work/index.html
python tools/new_run.py --model "Model Name" --run 24-capstone-001 --task 24-capstone --html ../work/index.html
```

For compatibility, `--project` accepts a directory or ZIP; it is not the delivery format of a current task. Directory imports exclude known dependency, runtime, and secret-file patterns, plus symlinks. ZIP inputs are copied unchanged; inspect them before sharing or extracting.

Optional flags include `--score 85`, `--report ../work/report.json`, `--screenshot ../work/screenshot.png`, `--url http://127.0.0.1:8811/`, `--tag`, `--notes`, `--provider`, `--model-version`, `--results-dir`, `--model-folder`, and `--run-folder`. Supply scores only after evaluation.

Existing runs are not overwritten unless `--force` is explicit. Replacing a source clears its old scores, reports, screenshots, preview URL, and evidence before adding supplied replacements. Use a new run ID for another independent attempt.

## Shared model setup

Place an optional `model.toml` directly inside each model folder. It records the shared setup used for that model's current collection, separately from individual run records:

```toml
# results/gpt-6_astra/model.toml
provider = "OpenAI"
provider_url = "https://openai.com/"
harness = "Codex CLI"
harness_url = "https://developers.openai.com/codex/cli"
setting = "Max"
```

The supported text fields are `provider`, `harness`, `setting`, `runtime`, and `quantization`, with optional links in `provider_url`, `harness_url`, `runtime_url`, and `quantization_url`. All fields are optional strings. Keep setting labels as reported by the tool, such as `High Fast` or `xhigh`; the gallery does not translate them into comparable budgets. Use `runtime` for the inference runtime and `quantization` for the selected model variant, separately from provider and harness. For example:

```toml
runtime = "MTPLX (local)"
runtime_url = "https://mtplx.com"
quantization = "Optimized Speed (4-bit, 8-bit attention)"
quantization_url = "https://huggingface.co/Youssofal/Qwen3.8-Flash-Next-MTPLX-Optimized-Speed"
```

Labels are limited to 200 characters, except `setting` at 500; URLs are limited to 2,048 characters. Links require their corresponding label and an absolute HTTP(S) URL without credentials, whitespace, or control characters. Model names, colors, and sorting remain in [`appsettings.json`](../gallery/static/appsettings.json).

Cards show the harness and setting. The viewer's **Setup** panel and **Build details** also show the provider, runtime, and quantization when supplied, with their external links. Opening Setup leaves the live app running; switching models updates the profile. Local **Refresh** reloads these files. Rebuild and redeploy to update the public snapshot.

The local and public inventories expose these selected fields once per model in `model_profiles`. Unknown fields are ignored, and raw TOML files are not copied to the website. Missing, malformed, oversized, or linked files leave builds available without a profile. This is intentionally public configuration: do not put secrets or private notes here.

These profiles are collection-level context, not exact historical provenance for every run. Keep per-run versions, tool access, budgets, and differences in the run's own records. If future runs use different setups, do not relabel older builds by treating this shared profile as their execution record.

## Run metadata

Example metadata for a Capstone submission:

```json
{
  "task_id": "24-capstone",
  "model": "Model Name",
  "run_id": "24-capstone-001"
}
```

You can also record `provider`, `model_version`, `parameters`, `environment`, `metrics`, `tags`, and `notes`. Preserve exact model versions and record actual tool access and budgets when comparing runs.

`score` is optional: a number from 0 to 100, or an object containing `total` and rubric dimensions. A metadata score takes display precedence over `report.json.total`; keep them consistent. The gallery never invents a score or replaces missing scores with zero. Files in [schema/](../schema/) are illustrative contracts and examples, not automatically loaded results.

## Evaluator reports and source hashes

An evaluator-owned `report.json` may contain `total`, `rubric`, `evaluator`, `artifact_sha256`, and `checks`. Each check can have `id`, `label`, `status`, `evidence`, and `notes`.

| Status | Meaning |
|---|---|
| `pass` | The evaluator observed the required behavior |
| `fail` | The observed behavior did not meet the requirement |
| `blocked` | The check could not be completed because a required capability was unavailable |
| `not-run` | The check was not performed |

Freeze the source, evaluate it, and copy the gallery's exact artifact digest into `artifact_sha256`. A changed source marks a bound report stale and removes its score from summaries. A report without a digest is explicitly unbound. Agent-authored logs in `evidence/` remain separate from evaluator reports.

HTML and submitted ZIP hashes are ordinary SHA-256 hashes of file bytes. Directory projects use a deterministic authored-source digest, with dependency and runtime exclusions. The [archived project guide](https://github.com/pyros-projects/Trial/tree/experimental/real-apps/docs/REAL_APPS.md#source-hashing-and-download) defines that digest and its limits. The report structure is defined in [report.schema.json](../schema/report.schema.json).

## Use the local viewer

**Showcase** groups builds by prompt. Press `/` to search. On a narrow screen, open the filter button next to search to select a prompt, model, order or status. The track filter appears when multiple tracks are available. **Random build** opens a runnable submission from your current results.

Choose a screenshot or **Run** to start a build. Use the info icon to inspect its screenshot, source, prompt and SHA-256. The local gallery also exposes project manifests, evaluator checks, notes, metadata, model-score summaries and CSV export. **Prompts** lets you read and copy each full brief.

The live viewer opens on demand. Switch between submissions for the same prompt without changing viewport size. Use **Look for** to see what to try and **Setup** to inspect the model configuration. Leaving the preview unloads the frame.

For a legacy source-project submission, review the source and declared commands, start it manually, then set an explicit HTTP(S) loopback `preview_url` with a port. The gallery never installs or starts applications. Use a dedicated top-level browser context for authentication, offline state, concurrent-user tests, or an app whose embedding policy prevents iframe previews.

The local gallery, a separate port, and an iframe do not provide security isolation. HTML previews share the artifact server's origin, and cookies are not isolated by port. Run unfamiliar submissions in a disposable environment with dedicated browser profiles or contexts. Keep secrets and mutable application data outside the results tree. The source exclusion list is not a comprehensive secret scanner. Use the static export for public hosting rather than exposing the local gallery server.

## Compare results

Open **Models** to see one row per model, newest release first. A filled square opens the build for that prompt. Use the arrow keys to navigate, then press Enter. Select a model name for its complete collection or a prompt number for every submission to that prompt.

Pick two or more entries in **Compare models**. Keep the shared prompt option on to compare matching work, or turn it off to see every prompt attempted by at least one selection. **Share selection** copies the model keys and this option. It leaves out search terms and local filters. For example, try [five recent additions on shared prompts](https://trial-by-pyro.netlify.app/#compare-models/shared/gpt-6.3_astra/google_gemini_neon/gpt-6.2_astra/google_gemini_carbon/anthropic_fable52).

Select one model to browse its matching builds in a compact grid across prompts. It has three columns on desktop, two from 581–1100 pixels, and one on mobile. Each card identifies the prompt and offers its own **Look for** guidance, prompt text, source details, and implementation link. The model name and reported harness/setting appear once above the collection. Search, task, status, and sort controls continue to apply to this filtered grid.

Choose **Expand** in the model heading to open its complete collection, including builds outside the current search or task filter. **Copy link** shares the same complete collection. Public links use `/models/<model-key>/` and carry a model title, build/prompt counts, and a compact preview from up to three different prompts. The browser opens `/#model/<model-key>`; local links use that hash directly. Shared model collections ignore saved filters. Closing a build returns to the collection, even after switching models within the live viewer; closing the collection restores the underlying gallery filters and focus. The link follows the model folder key, so changing its display label does not break it.

![Expanded Opus collection with prompt titles, three cards per row, and sharing controls](model-collection-preview.png)

**Recorded only** is enabled by default. It hides empty model columns, including missing submissions and builds excluded by other filters. Turn it off to show the labeled placeholders. The control is available in the showcase filters and the expanded comparison bar; both share one preference saved in your browser. **Reset** restores the default. Shared comparison links honor this preference while showing all submitted models independently of search, model, and task filters.

Each prompt shows models in release order, with three columns above 1100 pixels, two from 581–1100 pixels, and one at 580 pixels or below. The arrows move one model at a time; the range label counts the visible lineup. Native horizontal scrolling and touch swipes work too. Focus the comparison row to use Left/Right or Home/End. Repeated attempts stay together in one model column.

Choose **Expand** to see every entry for one prompt in a full-screen grid. Models flow into as many rows as needed, with three columns on desktop, two from 581–1100 pixels, and one on mobile. Scroll vertically to reach later rows; the expanded view has no horizontal paging. Read the prompt, inspect builds, open live apps, or copy implementation links from there. Closing a nested viewer returns to the comparison; closing the comparison restores the main page's filters, position, and focus. Shared implementation URLs continue to open the selected app directly.

**Copy link** beside a prompt's model arrows shares the whole comparison. The same control is available inside the expanded view. Public links use `/compare/<task-id>/`, with an initial link-preview document and a compact image composed from up to three models' existing screenshots. Opening the link enters `/#compare/<task-id>` and includes all models for that prompt, independent of saved filters. Local links use the hash route directly. Closing the comparison clears that route; closing an app above it returns to the comparison.

The local score view groups by track, averages repeated runs within each task, then averages those task means per model. Repeated attempts therefore do not silently give one task more weight. Different task coverage or budgets still prevent a controlled ranking.

Use a matched task subset, comparable tools and budgets, and the same rubric. Publish sample counts and per-task results when sharing evaluated comparisons. Keep any legacy Real Apps rubric separate, and discuss Capstone runs separately because the agents choose different product briefs. See [Evaluation](../EVALUATION.md) for the complete scoring and independent-check guidance.

## Run contract

Give the tested agent only the selected `prompt.md` in a separate workspace. `acceptance.md` duplicates public checks for convenience; it is not a second task. Keep evaluator-owned material outside that workspace. The current 24 tasks require no external fixture package.

Every prompt permits planning, file creation, execution, inspection, testing, and improvement from the start, within the assigned tools and budget. The preferred browser workflow is the installed `agent-browser` skill; a documented real-browser fallback is allowed if it is unavailable. Record missing checks as blocked rather than passed.

Every current task delivers one self-contained `index.html` with no runtime network dependencies. Development tools and temporary local servers are allowed. Tasks 21–24 explicitly use in-memory session state and user-initiated downloads instead of required persistent browser storage. Their authored requirements still cover unavailable storage; current hosting runs the HTML apps on a separate origin without a sandbox. The original prompt requirements are unchanged.

Prompt 24 additionally requires actual live research with the harness's web tools, a distinct concept beyond the other 23 briefs, and a concise research record in `evidence/research.md`. Preserve that record for evaluation. The public website excludes the raw evidence; the app's embedded concept note and references remain part of its delivered HTML.

Keep agent-authored validation evidence beside the artifact. The final agent response summarizes the delivery, tests, and limitations; the implementation lives in the actual file. See the [execution protocol](AGENTIC_PROTOCOL.md).

## Archived project compatibility

The old Real Apps prompts, fixtures, and contracts are preserved on [`experimental/real-apps`](https://github.com/pyros-projects/Trial/tree/experimental/real-apps). Their full task IDs differ from the new 21–24 IDs. Use that branch to run the old experiment; do not relabel its outputs as results of the new prompts.

Generic local project inspection and static demo isolation remain supported for custom catalogs. A public demo is recognized only for a catalog task explicitly marked `real-apps`, at `project/gallery/index.html`; a project without it is omitted from public export. The current catalog contains no such tasks. See [legacy gallery demos](GALLERY_DEMOS.md) for that compatibility contract.
