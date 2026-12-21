<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset=".github/logo-light.svg">
    <img alt="Trial" src=".github/logo-light.svg" width="80" height="80">
  </picture>
  <h1>Trial - <em>a Vibe Benchmark</em></h1>
  <p><sub>by Pyro</sub></p>
  <p>Show me what it built. Then let me try it.</p>
</div>

<div align="center">

[![24 complete prompts][prompts-shield]][prompts-url]
[![Single HTML][format-shield]][format-url]
[![Python 3.11+][python-shield]][python-url]

</div>

<div align="center">
  <a href="https://trial-by-pyro.netlify.app/">Live Showcase</a> &middot;
  <a href="https://trial-by-pyro.netlify.app/videos/">Video Lab</a> &middot;
  <a href="videos/comparisons/">Comparison Clips</a> &middot;
  <a href="#quick-start">Quick Start</a> &middot;
  <a href="prompts/README.md">Prompts</a> &middot;
  <a href="docs/results.md">Results Guide</a> &middot;
  <a href="docs/DEPLOYMENT.md">Hosting</a>
</div>

---

<picture>
  <source media="(max-width: 580px)" srcset="docs/gallery-results-mobile.png">
  <img alt="Trial gallery comparing submitted builds for the same prompt" src="docs/gallery-results-preview.png">
</picture>

## Why this project?

Let's be clear: **this is not scientific.** Trial is a Vibe Benchmark: a personal collection of hand-picked challenges and the builds that came back. Small sample, human judgment, plenty of taste. It cannot establish a reliable model ranking or prove which model is universally better. It can give you something to try, question, and form your own opinion about. That's the point.

Numerical benchmarks matter. Research and training need guardrails, and a score is useful evidence. I use them. But equal scores do not mean equal experiences with the models behind them.

Look at the Deep-SWE snapshot below. GPT-6 Astra [xhigh] and Gemini 3.8 Flash [high] both display **74%**, with different costs, token usage, and step counts. In my hands, these models don't even feel like they're playing the same game. One percentage compresses a lot of very different work.

![Deep-SWE snapshot showing GPT-6 Astra at xhigh and Gemini 3.8 Flash at high both displaying 74%](gallery/static/deep-swe-snapshot.png)

*Deep-SWE snapshot. Different effort settings; captured values, not a live ranking.*

What I keep missing in benchmark tables is the chance to try what the model built. Open the app. Push the controls. Follow a workflow until something breaks. You start to recognize a model's style, its strengths, and the things it consistently neglects. That's what I wanted to make easier with Trial.

I like a good voxel world. Those Twitter fly-throughs can show real visual flair. I prefer demos that let me disturb the physics, make decisions in a playable game, play an instrument, or push an interface until it breaks. That exposes cause and effect, strengths, and failure modes. Voxel apps can do all of that too. A pretty camera orbit just hasn't demonstrated it yet.

I chose tasks with enough complexity to make the agent work for it. A couple of model generations ago, I would have budgeted multiple hours for these jobs. In my own Astra runs so far, each has delivered a build in under an hour. That's what I observed in those runs; correctness still has to earn its own evidence.

The tasks also give you an approachable way to judge the result. Does the physics look plausible? Is the game fun? Does the interface hold together? You can form a useful first impression without being a domain expert. Then use the formal checks to see whether that impression survives the requirements. Both kinds of judgment matter.

Keep the benchmarks. Get your hands on the work.

## What you can do

- **Compare models on one brief.** Pick two or more models in **Compare models**. Start with the prompts they share, or include every prompt they attempted. Use the arrows, swipe through the results or expand a prompt to see the full grid. **Share selection** copies a link to those models and your choice of prompts. [Compare Gemini Helium, Astra 6.3, Gemini Neon and Astra 6.2 on all 24 prompts](https://trial-by-pyro.netlify.app/#compare-models/shared/google_gemini_helium/gpt-6.3_astra/google_gemini_neon/gpt-6.2_astra).
- **See what each model built.** The [model index](https://trial-by-pyro.netlify.app/#models) maps models to prompts. Select a model to open its collection, a prompt number to compare entries, or a colored square to launch an app.
- **Try a build.** Select a screenshot or **Run**. Switch models while keeping the same prompt and viewport. **Look for** suggests what to try. The info button opens the screenshot, source download and build details.
- **Share a build, comparison, or model collection.** Choose **Copy link** on a card to share its maximized app, beside a prompt to share the expanded comparison, or in a model heading to share all of its builds. Each has its own title and screenshot preview.
- **Run any of the 24 prompts.** Read and copy the complete task, including validation checks and delivery requirements, from the prompt library.
- **Watch the whole production.** The [Video lab](https://trial-by-pyro.netlify.app/videos/) gives filmmaking experiments their own space: the same brief, different models, finished films. Compare research, storytelling, motion design, narration, and sound. Open the original prompt, switch films in the player, or share an experiment or a single film.
- **Give the agent the last word.** The Capstone asks it to research, choose a concept the other 23 tasks do not cover, and build a complete experience. In [Gemini Helium’s HEDDLE](https://trial-by-pyro.netlify.app/share/google_gemini_helium/24-capstone/), edit a weaving pattern and watch the loom turn it into cloth.
- **Keep evaluation honest.** The local gallery shows evaluator checks, source hashes, stale reports, score summaries, and CSV export. Missing scores stay missing.
- **Share a focused showcase.** Export the gallery, public prompts, HTML builds, thumbnails, and small share pages for static hosting. Evaluation records and project archives are excluded from that export.

## When to use it

Use Trial when you want to inspect what a coding model can build, choose challenges for a comparison, or try the same prompt with your own agent. The gallery displays submitted work; an independent evaluator determines whether it meets the brief.

| Tasks | What you can try | Delivery |
|---|---|---|
| 01–20 | Simulations, games, instruments, logic and graphics studios | One self-contained `index.html` |
| 21–23 | A spreadsheet, vector editor, and project planner | The same single-file format, with disposable session state |
| 24 | A researched, self-chosen idea beyond the other 23 briefs | An original offline experience plus a research trail |

The three new apps keep the interesting part in reach: edit a formula, move a shape, delay a task, and see whether the system holds together. The Capstone hands the choice of subject to the agent. It must use live web research, explain what its idea adds, and deliver something you can actually explore.

The previous multi-file Real Apps track is preserved on [`experimental/real-apps`](https://github.com/pyros-projects/Trial/tree/experimental/real-apps), including its fixtures and backend checks. The current collection needs no application database or write service. Tasks 21–24 explicitly keep changes in memory; saving means choosing to download a file.

### Video lab

What happens when the output has a timeline instead of a toolbar? I wanted to see an agent handle the entire production: research, script, visuals, voice, music, edit, and its own quality checks. A polished opening is easy to like. Keeping an argument clear for a whole film is a different test.

The first experiment, [**What follows if the curve keeps going?**](https://trial-by-pyro.netlify.app/videos/accelerate/), asks for an original documentary about a deliberately conditional scenario: AI progress keeps compounding. Look at the research, the pacing, and whether the visuals actually explain the argument. Listen to the mix. Notice where evidence ends and extrapolation begins. A convincing film is not proof of its predictions.

| Model | Watch in Trial | Runtime |
|---|---|---:|
| Astra 6.3 | [Two Minutes](https://trial-by-pyro.netlify.app/videos/accelerate/NEmHNaUnmnM/) | 6:59 |
| GPT-6.1 Sol | [If the Curve Keeps Going](https://trial-by-pyro.netlify.app/videos/accelerate/O8_O6q4zivw/) | 7:01 |
| Opus 5.5 | [If the Curve Holds](https://trial-by-pyro.netlify.app/videos/accelerate/3PY9Zk8pYJI/) | 8:11 |
| GPT-6 Astra | [If the Curve Keeps Going](https://trial-by-pyro.netlify.app/videos/accelerate/724PehuxQtI/) | 7:01 |

Video experiments sit alongside the 24 HTML challenges and keep their own briefs and outputs. YouTube streams the films. Trial hosts the original prompt and a small public catalog. To add another experiment, edit [`videos/catalog.json`](videos/catalog.json) using the [results guide](docs/results.md#add-a-video-experiment).

## Quick Start

From the project root, with Python 3.11 or newer:

```sh
python gallery/server.py --open
```

The gallery opens at [127.0.0.1:8765](http://127.0.0.1:8765/). Choose a prompt, compare its builds, and open a result. **Refresh** rescans the results directory.

## Install

The local gallery requires **Python 3.11+** and a modern browser. It uses the Python standard library; there is no package-install or frontend-build step.

On Windows, you can also double-click [`run-gallery.bat`](run-gallery.bat) or run `./run-gallery.ps1`. On macOS or Linux, run `sh run-gallery.sh`. All current challenge artifacts run from one HTML file without a runtime installation.

## Usage

### Run a challenge

1. Choose a task from the [prompt library](prompts/README.md) or [task selection guide](prompts/SELECTION_GUIDE.md).
2. Give your agent the entire `prompt.md` in a separate workspace. Keep `evaluator/` outside it. No external fixtures are needed for the current prompts.
3. Let the agent build, run, inspect, and test within your chosen budget. Keep the delivered artifact and its sibling `evidence/` directory for independent evaluation.

Each prompt contains the full workflow. Use comparable tool access and budgets across models; record checks that could not run. The [execution protocol](docs/AGENTIC_PROTOCOL.md) explains the common contract. For the Capstone, enable live web research and retain `evidence/research.md`; runtime delivery stays offline.

### Add a result

For example, to import an HTML build saved in a sibling `work/` directory:

```sh
python tools/new_run.py --model "Model Name" --run 01-fluid-simulation-001 --task 01-fluid-simulation --html ../work/index.html
```

Then choose **Refresh** in the gallery. The [results guide](docs/results.md) covers folder layout, screenshots, model metadata, reports, source hashes, and replacement behavior.

### Customize the gallery

Set display names, colors and release dates in [`gallery/static/appsettings.json`](gallery/static/appsettings.json). A minimal split deployment looks like this.

```json
{
  "siteUrl": "https://trial-by-pyro.netlify.app",
  "artifactOrigin": "https://trial-by-pyro-builds.netlify.app",
  "models": [
    {"key": "anthropic_opus56", "label": "Opus 5.6", "color": "#FF926E", "releaseDate": "2026-12-21"},
    {"key": "google_gemini_helium", "label": "Gemini Helium", "color": "#F39EC9", "releaseDate": "2026-12-18"},
    {"key": "mistral_5_nano", "label": "Mistral 5 Nano", "color": "#B7E37A", "releaseDate": "2026-12-17"}
  ]
}
```

`key` matches a folder under `results/`. Use a six-digit hex value for `color`. The gallery and share previews show the newest releases first. Equal dates keep their array order. Entries without a valid `YYYY-MM-DD` date follow in array order, then unlisted models in alphabetical order. The score view ranks by score and uses release order for ties.

`siteUrl` supplies the public origin for link previews and canonical URLs. `artifactOrigin` hosts the runnable HTML. Set both for your own [deployment](docs/DEPLOYMENT.md). This file is public. Choose **Refresh** to reload local settings and redeploy to update the public site.

Record the shared harness and setting in `results/<model>/model.toml`. Cards show the setup beneath the model name. **Setup** in the live viewer adds provider, harness and optional runtime and quantization links. Release dates below refer to the first announced rollout. Each date links to the corresponding release.

| Model | Release | Harness | Setting |
|---|---|---|---|
| Opus 5.6 | [2026-12-21](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) | [Claude Code CLI](https://claude.com/product/claude-code) | xhigh |
| Gemini Helium | [2026-12-18](https://aistudio.google.com/docs/changelog#12-18-2026) | [Antigravity CLI](https://antigravity.google/) | xhigh |
| Mistral 5 Nano | [2026-12-17](https://mistral.ai/news/mistral-5/) | [Pi](https://pi.dev/) | max |
| Astra 6.3 | [2026-12-11](https://openai.com/index/introducing-gpt-6-3-astra/) | [Codex CLI](https://developers.openai.com/codex/cli) | persistent |
| Gemini Neon | [2026-11-18](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/) | [Antigravity CLI](https://antigravity.google/) | xhigh |
| Astra 6.2 | [2026-11-17](https://openai.com/index/introducing-gpt-6-2-astra-sol/) | [Codex CLI](https://developers.openai.com/codex/cli) | xhigh |
| Gemini Carbon | [2026-11-10](https://blog.google/innovation-and-ai/technology/developers-tools/gemini-4-carbon-developers/) | [Antigravity CLI](https://antigravity.google/) | high |
| Fable 5.2 | [2026-11-09](https://www.anthropic.com/claude-fable-and-mythos-5-2) | [Claude Code CLI](https://claude.com/product/claude-code) | xhigh |
| GPT-6.1 Sol | [2026-09-29](https://openai.com/index/introducing-gpt-6-1-sol/) | [Codex](https://openai.com/codex/) | Max |
| Opus 5.5 | [2026-09-22](https://www.anthropic.com/claude-opus-5-5) | [Claude Code](https://claude.com/product/claude-code) | xhigh |
| SWE-2 | [2026-09-10](https://cognition.com/blog/swe-2) | [Devin CLI](https://devin.ai/cli) | High |
| GPT-6 Astra | [2026-09-03](https://openai.com/index/gpt-6-astra/) | [Codex CLI](https://developers.openai.com/codex/cli) | Max |
| Gemini 3.8 Flash | [2026-09-02](https://blog.google/innovation-and-ai/models-and-research/gemini-models/3-8-flash-and-3-8-flash-cyber/) | [Antigravity CLI](https://antigravity.google/) | High |
| GLM 5.3 Flash | [2026-08-26](https://docs.z.ai/release-notes/new-released) | [Pi](https://pi.dev/) | High |
| Qwen 3.8 Flash | [2026-08-26](https://github.com/QwenLM/Qwen4/blob/main/README.md) | [Pi](https://pi.dev/) | xhigh |
| Grok 4.6 | [2026-08-12](https://cursor.com/blog/grok-4-6) | [Cursor Desktop](https://cursor.com/) | High Fast |
| Opus 5 | [2026-07-24](https://www.anthropic.com/news/claude-opus-5) | [Claude Code](https://claude.com/product/claude-code) | Max |

Qwen runs locally through [MTPLX](https://mtplx.com/) using [Youssofal's Optimized Speed quant](https://huggingface.co/Youssofal/Qwen3.8-Flash-Next-MTPLX-Optimized-Speed). The model card describes dynamic 4-bit quantization with 8-bit attention; this setup is recorded separately from the harness and effort setting.

Mistral 5 Nano is the public preview release. It runs locally with the expert weights in MXFP4 and the dense weights in Q8_0.

These are the settings I used, with their original labels. They describe this collection; they aren't equivalent budgets or a complete record of each run. See the [model setup format](docs/results.md#shared-model-setup) to edit them. Selected setup fields are public; raw run metadata and evidence stay out of the website export.

### Build a public showcase

```powershell
# Windows
./scripts/build-site.ps1
```

```sh
# macOS / Linux
sh scripts/build-site.sh
```

The gallery is written to `dist/site/`, with app HTML in `dist/artifacts/`. The configured `artifactOrigin` gives apps normal browser capabilities on a separate origin. The [hosting guide](docs/DEPLOYMENT.md) explains the Netlify scripts that publish both outputs, optional thumbnails, and draft versus production deployment.

## Read the evidence

The current tasks use the HTML quality rubric. Compare matching tasks and budgets before drawing conclusions from scores; a screenshot alone does not establish correctness. Treat the Capstone separately: different agents choose different products, so it reveals research, taste, and execution without providing a controlled comparison of the same app brief. [Evaluation](EVALUATION.md) defines the checks and scoring, while the [verification record](docs/VERIFICATION.md) separates tests of this gallery from tests of submitted applications.

The Netlify export omits raw evidence, but GitHub visibility is separate. Files committed to a public repository are public. Review logs, absolute paths, screenshots, and generated source before publishing a submission.

## Contributing

Keep published task requirements stable; give materially different tasks their own full IDs. For gallery or importer changes, include a reproducible example and run the checks in the [verification guide](docs/VERIFICATION.md). For new results, retain the original source and record the model, tools, budget, and observed limitations.

## License

A project license has not been specified.

---

Crafted with [Readme Craft](https://github.com/motiful/readme-craft)

[prompts-shield]: https://img.shields.io/badge/prompts-24-F26B38?style=flat-square
[prompts-url]: prompts/README.md
[format-shield]: https://img.shields.io/badge/format-single_HTML-30343B?style=flat-square
[format-url]: #when-to-use-it
[python-shield]: https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square&logo=python&logoColor=white
[python-url]: #install
