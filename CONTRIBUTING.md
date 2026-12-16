# Contributing to Awesome Kling 4.5 Prompts

Thank you for helping grow this open catalog of real Kling 4.5 Preview prompt–video examples.

## Requirements

1. **Pure Kling 4.5 Preview outputs only** — do not submit Kling 4.0, Kling 3.0, Kling Image 4.0, or multi-model comparison splits.
2. **Original creator attribution** — link directly to the original author's post (`https://x.com/<handle>/status/<id>` or official Kling AI release page). Do not submit third-party aggregator links.
3. **Verbatim prompts** — preserve the creator's original prompt text (English, Chinese, Japanese, or other languages) without inventing or rewriting missing prompts.
4. **Playable video proof** — every entry pairs a complete prompt with its corresponding Kling 4.5 Preview output video.

## How to submit

Open a [Prompt submission issue](https://github.com/BeatAPI/awesome-kling-4-5-prompts/issues/new?template=prompt.yml)
or submit a pull request adding your JSON file under `prompts/` and running:

```bash
npm run build
npm run validate
```
