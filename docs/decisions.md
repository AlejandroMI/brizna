# Field notes from building Brizna

## The first frog

A frog is a useful discovery even when the photo cannot distinguish *Hyla meridionalis* from a lookalike. We separate a **group** (frog), a **species** (Mediterranean tree frog) and a **sighting** (your photo on Tuesday). The first unlocks the card. The second can stay unknown. The third belongs to your collection. A nickname belongs to that sighting.

The guide uses silhouettes, clues and 3D. The collection leads with your photos. Making both grids show the same 3D figure made it hard to tell them apart.

## Why the first cats looked stuffed

<img src="media/cat-study.png" alt="Early cat and later prototype viewed in the same light" width="100%">

These are two development renders. Adding fur alone left the head too large, the gaze fixed and the paws hovering. We changed proportions, anchored the paws, moved the eyes before the head and gave the ears and eyelids their own timing. The bee taught us how much a tiny movement can do.

A single photograph cannot reveal the far side of a coat. The black patch that looked like a bib was on the flank. We made the markings adjustable and kept the original photo. The green eyes on the black-and-white preset are an artistic choice.

**Next experiment:** film the same idle cycle from the front and side on a phone. Compare posture, eye focus and foot contact before increasing the fibre count. Measure frame time and memory after opening several cards in a row.

## The phone sets the budget

An early experiment with many models made development machines struggle. The APK ships nine GLBs, procedural figures, card art and small local classifiers. Optional models and the larger SigLIP 2 encoder have a pinned size and hash in [packs.txt](../assets/packs.txt). A failed download should leave the still image available.

A cropped pet can be a better input than a whole living room. A close score between frog and toad still calls for alternatives. A device without the optional pack should keep a manual path. See [matching tests](../tools/matching-test.cjs).

## Vera needs a way back

A general question can turn into a question about two saved photos. Vera can look up collection records and compare selected photos. Scope lookups to known IDs, track which records were used, and invalidate stale context when the user edits a record. Leave the user where they started when they go back.

The offline guide retrieves curated information. Online mode can use a model. The first send explains what leaves the phone. A shared client credential is a temporary beta trade-off.

## Test the boundary

The browser language switch passed while an installed Android beta could still be difficult to switch. Android now owns the language preference on recent phones. Keep a real-device checklist for app updates, camera permission, opening Settings, changing languages, offline use and resuming a scan. A simulated bridge cannot establish camera accuracy or native lifecycle behavior.
