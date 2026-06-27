# Tools Reference

pi-plugin-docs exposes LLM-callable tools for documentation analysis.

## `docsReview`

Returns a JSON report with score, classifications, gaps, anti-patterns, and recommendations.

Example input:

```json
{
  "docsDir": "docs"
}
```

Example output:

```json
{
  "score": 85,
  "quadrants": { "tutorial": 2, "howto": 3, "reference": 1, "explanation": 1 },
  "gaps": []
}
```

## `docsReorganize`

Returns a plan with moves and new landing pages.

Example input:

```json
{
  "docsDir": "docs",
  "dryRun": true
}
```

## `docsUpdate`

Returns doc updates based on changed files.

Example input:

```json
{
  "branch": "main"
}
```

## Additional notes

Tool outputs are designed to be consumed by agents. They include enough detail for automated follow-up actions such as creating files or suggesting edits.

## Notes

The docsReview tool is the primary entry point for agents that want to evaluate documentation quality programmatically.
