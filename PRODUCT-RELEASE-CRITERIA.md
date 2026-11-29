# WortWeg 370 — Product release criteria

## Positioning

Independent German-learning platform for Myanmar-speaking learners, with English support, A1–C2 reference and practice, offline audio, and personal learning history. It is not affiliated with Goethe-Institut and does not issue CEFR certification.

## Release gates

| Gate | Required evidence | Owner / status |
|---|---|---|
| Functional learning modules | Latest Validate WortWeg and Browser UI/UX Audit succeed | Automated CI |
| Audio integrity | Every current German and Myanmar vocabulary audio clip downloaded, hash checked, decoded, non-silent | Exhaustive audio CI |
| Playback | Live browser navigation, full-window display, A1–C2 samples, known failure words and offline playback pass | Live Myanmar audio playback test |
| Learner continuity | Resume interrupted sessions, preserve quiz progress, isolate accounts and test recovery | Automated regression tests; real-device checks still required |
| Linguistic quality | Qualified German and Myanmar reviewers approve translations, pronunciation, examples, grammar and CEFR mapping | Pending human review; no automatic certification |
| Learning outcomes | Pilot users complete level-appropriate tasks; pre/post retention and usability measured with informed consent | Pending pilot |
| Privacy and security | Inventory data flows, verify authentication and account isolation, review retention/deletion/export, review privacy notices and dependency licenses | Pending complete review |
| Accessibility | Keyboard navigation, screen reader, contrast, zoom, touch targets, responsive layout and reduced motion tested; document remaining failures | Pending independent audit |
| Distribution | Actual signed Android build and OAuth verification, iOS device testing, versioned releases and rollback | Pending native release verification |
| Support and rights | Establish correction/feedback channel, verify third-party content/model/audio distribution permissions and commercial terms | Pending owner approval |

## Language review procedure

Run `python3 scripts/export-language-review.py` from repository root. CI also produces the `vocabulary-language-review-queue` artifact containing one CSV per CEFR level and a summary. Each record starts as pending. Reviewers must record their decision, correction, date and reviewer identity; automated flags are prompts only, not confirmed errors. Do not equate complete data fields or valid MP3 files with linguistic accuracy.

## Release rule

The current web app is an educational product preview. Do not advertise a fully validated commercial release, certified curriculum, or guaranteed exam success before all relevant gates have evidence. Keep learning history intact during updates. Test and publish only verified release artifacts. Native and commercial release approval remain separate from successful web deployment.
