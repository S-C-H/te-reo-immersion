# Te reo immersion

Personal iPhone Safari learning userscript. Version 2.1 uses Māori-only reading, tap-to-reveal English, automatic familiarity estimates and tier progression, plus daily verified vocabulary refreshes from GitHub with an offline fallback.

## Corpus
- `sources/vocabulary.json`: 200 original provisional vocabulary concepts, in seed order rather than measured frequency order. The original 100/200 levels are preserved.
- `sources/phrases.json`: 21 provisional conversation phrases. Exact whole-sentence matching is the default; incomplete patterns are manual-only.
- `data/`: generated versioned JSON, with a manifest, counts, SHA-256 hashes and supported vocabulary tiers.
- Sources carry stable IDs, English forms, Māori terms, contextual exclusions, form overrides and review status. Macrons are preserved. Frequency ranks are null until measured.
- Mixed-language substitutions are mnemonic aids, not grammatical Māori translations. All entries require language review, and no machine candidate should be promoted automatically.

## Install / upgrade on iPhone
Open [the raw userscript](https://raw.githubusercontent.com/S-C-H/te-reo-immersion/main/te-reo-immersion.user.js) in Safari, then open the Userscripts extension popup and install/update it. Alternatively save it to the selected scripts folder, replacing the v1 file (do not keep both active). Grant Userscripts access to your reading sites and raw.githubusercontent.com when required.

Open Te reo settings and choose Hide Te reo button for this page to hide the floating control without stopping translations; reload to restore it. Use the Te reo button to set vocabulary size, automatic leveling and complete-phrase matching. Every substituted word appears in Māori only; tap it to temporarily replace it with English in the same position. Tap it again or tap another translated word to restore Māori. This does not open settings. Words seen on three completed distinct days without a reveal are estimated familiar; a reveal resets that evidence. At the next page load, the vocabulary moves to the next available tier when at least 60% of the current tier's new words have been encountered and at least 80% of those are familiar or mastered. Manually selecting a tier disables automatic leveling until re-enabled. Exposure is a proxy, not proof of recall. Phrase substitution is limited to complete sentences within intact paragraphs. The corpus and progress are cached through Userscripts' private storage, and no article text or progress is sent to GitHub. If the refresh fails, the last valid cache or bundled vocabulary continues to work. Context-sensitive matching remains heuristic, and the phrases are provisional.

## Updating
Edit the source entries, maintaining stable IDs and ranks. Run:
```sh
python3 scripts/build_corpus.py
python3 scripts/validate_corpus.py
python3 scripts/build_userscript.py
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
