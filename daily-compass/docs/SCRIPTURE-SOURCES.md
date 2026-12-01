# Scripture sources and verification

All scripture in My Daily Compass is the **King James Version**, 1769 Oxford standard text, which is in the public domain.

## Three independent digital editions

| ID | Source file | Notes |
|---|---|---|
| `farskipper` | `https://raw.githubusercontent.com/farskipper/kjv/master/json/verses-1769.json` | 1769 text with words added by the translators marked in `[brackets]` and paragraph marks `#`. **This is the display base.** |
| `thiago` | `https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json` | Gives the small-capitals rendering *LORD* / *GOD* |
| `scroll` | `https://raw.githubusercontent.com/scrollmapper/bible_databases/master/formats/json/KJV.json` | "KJV: King James Version (1769)" |

The SHA-256 of each file used for this build is recorded in `scripture-registry.json`.

## Rule

A passage is accepted only if **every verse** in it is identical in all three editions after lower-casing and removing punctuation (so `thine own` must equal `thine own` in all three). The build fails otherwise.

The displayed text is the `farskipper` text with:

- the italics brackets removed (the words stay, in plain type);
- paragraph marks removed;
- `LORD` and `GOD` taken from `thiago` where the word sequence aligns.

Passages are limited to six consecutive verses.

## What the rule caught

While the content was being written, several passages failed because the sources differ. For example, one edition includes a psalm's heading inside verse 1, and some editions differ on single words. Those passages were not used. The writers chose another passage or a shorter range. Known failures included Psalm 24:1, Psalm 127:1, Psalm 131:1 and Luke 19:8.

## Registry

`scripture-registry.json` lists every passage used: its reference, exact text, the underlying verses and every place it appears (`day:MM-DD`, `pillar:id`, `values:n` and so on). The data test `DATA-13` confirms the registry matches the text the app ships.

## Quotations inside devotional prose

Writers were told not to quote other verses in prose. Where they did, they copied the wording from the verifier output and put the reference in parentheses. Most context sections paraphrase rather than quote.

## Context and interpretation

Context, explanation and application are reflection on the text, not scripture. They were written under these rules:

- accurate historical and literary context;
- no verse taken out of context (for example, Matthew 6:33's "these things" refers to food and clothing, and 1 Corinthians 6:19–20 is first about sexual purity, applied to health only through the principle that the body belongs to God);
- no invented promises;
- no prosperity claims;
- no medical promises;
- forgiveness and patience never presented as tolerating mistreatment.

The automated tests cannot check interpretation, so the owner's acceptance tests include reading a sample.
