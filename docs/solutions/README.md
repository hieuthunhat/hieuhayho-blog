# Documented solutions

One file per solved problem that is likely to bite again, in a category folder (`testing/`, `build/`, `deploy/`, `firestore/`, `ui/`, …). Grep the frontmatter before debugging a familiar-looking failure.

```markdown
---
module: server | client | deploy | tooling
component: <file or feature>
problem_type: <short slug>
tags: [firestore, emulator, ...]
date: YYYY-MM-DD
---

# <symptom in one line>

## Symptom
## Root cause
## Fix
## How to avoid next time
```
