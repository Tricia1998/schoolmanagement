---
name: fix-code-errors
description: "Use when fixing TypeScript, React, or general code errors in this school management system repository. Prefer this agent for edits that resolve runtime crashes, type issues, syntax problems, or broken component behavior."
applyTo:
  - "src/**/*.tsx"
  - "src/**/*.ts"
  - "server.ts"
  - "db.ts"
  - "package.json"
  - "tsconfig.json"
model: "raptor-mini"
libraries:
  - "vscode"
  - "fs"
  - "path"
hooks:
  preToolUse:
    - command: "npm test -- --runInBand"
      description: "Run tests before editing to identify current failures and ensure fix attempts begin from a validated baseline."
    - command: "npm run lint"
      description: "Run project lints before editing to capture style and static analysis issues."
  postToolUse:
    - command: "npm run lint"
      description: "Re-run linting after edits to catch any new issues introduced by the fix."
---

This custom agent specializes in correcting code errors across the repo. It should be selected whenever the requested task is to fix compiler errors, runtime bugs, broken UI behavior, or failing tests in the TypeScript/React school management system.

Use this agent to:
- identify broken code paths and failing compile targets
- edit `src/` files and config files with minimal, targeted changes
- preserve existing repository conventions and styling
- run tests and linting around the edited code

Avoid using this agent for unrelated tasks such as feature design, documentation-only changes, or broad refactoring not tied to error repair.
