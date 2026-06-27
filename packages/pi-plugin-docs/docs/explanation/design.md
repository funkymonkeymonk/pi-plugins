# Design of pi-plugin-docs

pi-plugin-docs implements the Diátaxis documentation framework inside pi. It treats documentation as a structured artifact that can be scanned, scored, and improved automatically.

## Why Diátaxis?

The Diátaxis framework splits documentation along two axes: action versus cognition, and acquisition versus application. This separation is similar to how a code base separates tests, source code, and configuration. Without these boundaries, docs drift into mixed forms: tutorials turn into reference manuals, and how-to guides accumulate background theory. Diátaxis makes each document accountable to a single purpose.

## Landing pages

The plugin recognizes `index.md` and `README.md` files inside quadrant directories as landing pages. Landing pages are scored separately from quadrant content because their job is navigation, not instruction. They must still be useful: they need a clear title, a purpose statement, a document list, cross-references, and an agent maintenance note.

## Agent-oriented scoring

The scanner applies rules that matter for automated agents as much as for humans. It warns against open-ended lists and imprecise quantifiers because an agent cannot act on ambiguity. It checks that how-to guides have numbered steps and that reference documents include concrete examples. These rules keep the documentation precise enough to be consumed programmatically.
