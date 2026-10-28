# Repository organization rules

All contributors and coding agents must follow the source organization standard in
`docs/application/source-organization.md`.

Mandatory rules:

- Use plural role folders such as `controllers/`, `services/`, `repositories/`,
  `use-cases/`, `types/`, `utils/`, `helpers/`, and `constants/`.
- When a module contains two or more files with the same role, every file of that
  role belongs in the matching plural folder; do not leave them at the module root.
- Put every `*.spec.*`, `*.test.*`, and test-only fixture in the nearest `tests/`
  folder. Tests must never be colocated with production source files.
- Keep module entry files (`*.module.ts`), public barrel files, and process entry
  points at the module root unless a documented framework convention requires
  otherwise.
- Before finishing a structural change, search the entire monorepo for stale import
  paths and run the affected build, typecheck, lint, and test commands.
