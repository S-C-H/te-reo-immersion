# Te reo immersion

Personal iPhone Safari learning userscript. Version 1 is the working local script; remote data consumption and adaptive display are intentionally the next milestone.

## Corpus
- `sources/vocabulary.json`: 200 original provisional vocabulary concepts, in seed order rather than measured frequency order. The original 100/200 levels are preserved.
- `sources/phrases.json`: 20 provisional conversation phrases. Exact whole-sentence matching is the default; incomplete patterns are manual-only.
- `data/`: generated versioned JSON, with a manifest, counts, SHA-256 hashes and supported vocabulary tiers.
- Sources carry stable IDs, English forms, Māori terms, contextual exclusions, form overrides and review status. Macrons are preserved. Frequency ranks are null until measured.
- Mixed-language substitutions are mnemonic aids, not grammatical Māori translations. All entries require language review, and no machine candidate should be promoted automatically.

## Updating
Edit the source entries, maintaining stable IDs and ranks. Run:
```sh
python3 scripts/build_corpus.py
python3 scripts/validate_corpus.py
node --test tests/matching.test.cjs
```
Commit both source and generated data. CI validates deterministic output, hashes, IDs, counts, tiers and current matching behavior on pushes and PRs. A weekly/manual job attempts to fetch candidate entries from the Māori-specific Kaikki dictionary, storing a review artifact rather than committing unverified translations. The Kaikki per-language JSONL download is deprecated upstream; the job fails explicitly if it disappears and needs a new source. There are no credentials or external LLM calls.

## Source policy
The seed entries are independently authored, not scraped dictionary definitions. References for review:
- Te Aka Māori Dictionary: https://maoridictionary.co.nz/ (copyright; reference only unless permission granted)
- Learn Māori frequency list: https://word-lists.learn.maori.nz/all.php (check terms before importing)
- NZ Ministry of Education frequency list: https://kauwhatareo.education.govt.nz/ (check copying restrictions before importing)
- Kaikki/Wiktionary candidates: https://kaikki.org/dictionary/M%C4%81ori/index.html (Wiktionary contributors; CC BY-SA/GFDL source terms; Wiktextract attribution). Keep attribution and applicable share-alike terms for any reused material.

No browsing history, credentials or learning progress should be added to the repository.
