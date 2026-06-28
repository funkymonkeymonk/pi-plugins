# Diátaxis Framework

This repository organizes documentation using Diátaxis, a framework that groups documentation into four content types based on what the user needs.

## The four quadrants

```
                    PRACTICAL                    THEORETICAL
            ┌─────────────────────┬─────────────────────┐
            │                     │                     │
  LEARNING  │     TUTORIALS       │    EXPLANATION      │
  (study)   │   learning-oriented │ understanding-oriented
            │                     │                     │
            ├─────────────────────┼─────────────────────┤
            │                     │                     │
   WORK     │   HOW-TO GUIDES     │    REFERENCE        │
  (apply)   │    goal-oriented    │  information-oriented
            │                     │                     │
            └─────────────────────┴─────────────────────┘
```

## How this repo uses Diátaxis

- **Tutorials** walk new contributors through real tasks, such as creating a plugin.
- **How-to guides** solve specific problems, such as running quality checks.
- **Reference** documents commands, configuration, and file structures.
- **Explanation** provides context for design decisions and philosophies.

## Each document serves one quadrant

Mixed content is split. For example, a README that explains, teaches, and lists commands is split into separate explanation, tutorial, and reference documents.

## Why Diátaxis fits this project

Other documentation strategies often organize by audience ("for users", "for administrators") or by product feature. These approaches work for static products, but they do not help agents decide which document to read when. Diátaxis organizes by intent: what does the reader want to do right now? That question is easier for both humans and agents to answer.

A README that explains, teaches, and lists commands violates this because it serves three intents at once. Splitting it keeps each document focused and makes it possible to score quality per quadrant.

## Validation

The `pi-plugin-docs` package includes `/docs-review`, which scans documentation and flags:

- Missing quadrants
- Documents that likely mix content types
- Anti-patterns such as tutorial-how-to conflation

Run it after reorganizing docs:

```bash
PI_DEV_PLUGINS=pi-plugin-docs pi-dev
/docs-review
```
