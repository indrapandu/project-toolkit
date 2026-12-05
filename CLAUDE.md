# project-toolkit — repo guide

Public repo of practical tools, templates, examples, and guides for project controls (planning, reporting, data analysis, automation). Owner: Indra Pandu Prasetyo. Content language: English (chat with the owner may be Indonesian).

## Structure

| Folder | Contents |
|---|---|
| `tools/<name>/` | Self-contained tools. Each has its own `README.md` (quick start, requirements, limits, verification), plus `sample` data and `media/` for previews. |
| `templates/<name>/` | Reusable files (Excel, P6, PowerPoint, reports). Each has a short `README.md`. |
| `guides/` | How-to notes and checklists. |
| `examples/` | Worked examples using fictional data only. |
| `assets/` | Repo-level images (wordmark etc.). |
| `PUBLICATIONS.md` | Record of what has been published (LinkedIn etc.), with source SHA-256 and status. |

Create a folder only when it has content; do not commit empty placeholders.

## Conventions

- Folder names: lowercase, hyphenated. Keep original filenames of tools that are linked from posts (e.g. `P6 XER Viewer.html`); renaming requires updating README links and `PUBLICATIONS.md`.
- Every new resource must be added to the table in the root `README.md`.
- Data in samples/examples must be fictional. Never commit real client schedules, names, or confidential data.
- State limits honestly in each README (what was tested, what was not). No unverified claims.
- Do not modify a published tool's file silently: if a tool changes, update its SHA-256 and revision in `PUBLICATIONS.md`.
- Keep READMEs short and user-facing: what it does, quick start, requirements and limits.

## Git

- Work on the assigned feature branch; `main` is the published branch. Open a PR only when asked.
- Small, descriptive commits (`docs:`, `feat:`, `fix:` prefixes are fine).
