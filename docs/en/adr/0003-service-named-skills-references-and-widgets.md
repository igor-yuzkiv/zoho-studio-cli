# 0003. What belongs to one Zoho service carries its name — in skills, references and the widgets folder — inside one plugin

- **Status:** Accepted; the widgets folder is superseded by [0005](0005-src-for-development-data-for-pulls.md)
- **Date:** 2026-12-05

## Decision

The plugin stays one plugin, and everything in it and in a project that belongs to one Zoho service is named after that service; what has no service name is shared.

- **Skills.** A skill of one service has the service's prefix (`crm-pull`, `crm-widget-add`); a shared skill has none (`basics`, `sources`, `findings`, `setup`, `scripts`).
- **Knowledge has three homes.** The studio — its commands, file formats and project layout — is in `zoho-studio instructions`. What every Zoho service shares is in the plugin's `references/zoho/`. What belongs to one service is in `references/<service>/` (`references/crm/`).
- **The dependency runs one way.** The references about Zoho never mention the studio — its commands, skills, emulator or project layout. Skills may point at the references. An agent learns about the studio from the project's `CLAUDE.md` and from the `basics` and `sources` skills.
- **Widgets of a project** live in `widgets/<service>/<name>/` (`widgets/zoho-crm/<name>/`), like `data/`, `src/` and `migrations/`. `widget.json` has no field for the service: the folder says it.

## Context

- The skills and their references were added one at a time. References two skills read sat inside one of them, so a skill reached into its neighbour's folder; CRM-only skills had general names (`pull`, `widget-add`); and `widgets/<name>/` was the only project folder without a service in its path.
- The studio supports only Zoho CRM, and not all of it, but it is meant as a base for work with other Zoho services and for a team's own processes. The typical task crosses services: a CRM widget that calls WorkDrive through a connection.
- The plugin is meant to become more than a helper for the studio: knowledge about Zoho that is useful without it. Whether and when that happens is not known.
- A plugin reads only its own files, so two plugins cannot share a reference file — only call each other's skills.
- Two projects use the studio, so a breaking change of names and layout is cheap now and grows dearer with every project.

## Alternatives

- **Several plugins now** — one for knowledge about Zoho and one for the studio, or one per service. Rejected: knowledge without the studio is one skill and eight small references, with no dependencies of its own and no separate release rhythm; and a plugin per service would cut across the tasks that cross services.
- **Prefixes only when the plugin is split.** Rejected: the split may never come, and a general name on a CRM-only skill misleads today.
- **A `service` field in `widget.json` instead of a folder, or both.** Rejected: two records of one fact can disagree, and every other project folder already names the service in its path.
- **Letting the references name `zoho-studio docs:api`.** Rejected: it blurs the one line a later split would follow, and the order of sources already lives in the `sources` skill.
- **A `references/studio/` folder.** Rejected: it would repeat `zoho-studio instructions` and drift from the CLI between versions.

## Consequences

- Adding a service is a recipe: a folder of references, a section in `sources`, and a skill with the service's prefix once there is a process of working with the person that `instructions` does not carry.
- Knowledge about Zoho lives in the plugin's `references/`, however many skills read it; a skill's own `references/` holds only material of its process that no other skill reads.
- `tests/plugins/plugin-structure.spec.ts` keeps the structure: skill names, links to references, the references free of the studio, and the Ukrainian mirror.
- The change breaks existing projects: the skills have new names, and widgets move to `widgets/zoho-crm/`. The CLI does not look for widgets in the old place.
- The rules live in `.claude/rules/skills.md`.

## Limits

Split the plugin when a group gets dependencies of its own, when its skills get in the way in sessions that do not need them, or when it is used without the studio. The line to split along is knowledge about Zoho against the studio as a tool, not the services. Revisit the widgets folder when a second service gets widgets whose emulator or SDK does not fit under the same layout.
