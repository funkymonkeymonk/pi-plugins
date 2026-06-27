---
"pi-plugin-docs": minor
---

Improved landing-page handling and agent-oriented documentation scoring.

- `index.md` and `README.md` files inside quadrant directories are now classified as landing pages.
- Landing pages are scored with their own criteria: clear purpose, document list, cross-references, and agent maintenance notes.
- Added agent-focused checks across all quadrants: vague-language detection, concrete steps for how-to guides, examples for reference, and observational cues for tutorials.
- Updated `generateLandingTemplate` to produce richer landing pages with Diátaxis context, related sections, and agent guidance.
- Landing pages are no longer flagged by quadrant-specific completeness checks (e.g., word count, required code examples).
