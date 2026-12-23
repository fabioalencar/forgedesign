---
type: Task Ledger
title: Todos
---
This record starts at the extraction (`DDR-001`). Work that predates it lives in the
private repository it came from and is deliberately not copied — that decision explains
why a record cannot be divided.

## Todo
- [ ] TASK-002 Move the review overlay in as its own package
  status: todo · opened: 2026-08-03
  genesis: DDR-001
  notes: The comment overlay a stakeholder sees on a frozen review is authored source and belongs in the open half, but it did not come across in the extraction. `DDR-001` records why: until the packages publish, the private service would still build its own copy, so moving it now would mean two copies of one source with no consumer for the second — which is how sources silently diverge. Sequence it with TASK-001. When it lands the private service consumes the published artifact instead of compiling the source itself, which also retires a build step there that reaches outside its own directory.
- [ ] TASK-003 A README that shows the loop rather than describing it
  status: todo · opened: 2026-08-03
  genesis: DDR-001
  notes: The README states what the packages are. What a first-time reader needs is the loop end to end — `forge init` on a repository that already has code, a decision written while building, `forge freeze` producing a portable static build, and a stakeholder's comment landing back in the record as a task with a `genesis`. That is a walkthrough against a real project rather than prose, and it is the difference between a spec someone skims and a tool someone tries.

## Doing

## Done

- [x] TASK-005 Release 0.2.0: the changelog, route captures, and the source since 0.1.0
  status: done · opened: 2026-11-08
  genesis: creator 2026-11-08; DDR-002
  notes: The first full resync since 0.1.0 (105 files; 0.1.1 and 0.1.2 were focused releases). Adds `forge changelog` and the `Change` record type, route captures at publish, and the hardening done in the source in October (locked ledger writes, atomic state files, safe hub links, faster doctor, uniform refusals). The source fixed the hub's whitespace-wrapped `javascript:` links first, since this is the first release to ship that hub; its concurrent stale-lock race ships as a known issue named in the CHANGELOG. All three packages move to 0.2.0 (DDR-002); the Design Record format stays 0.2. Before publishing: the full public checks, then the packed packages installed into an empty directory. After: a clean registry install, the `v0.2.0` tag and GitHub release. Publish with `pnpm publish -r`, never `npm publish`.
  progress: 2026-11-08 · Checked before publishing: `pnpm -r build`, then typecheck, lint, tests, knip, `check:versions` and doctor all pass. The three packed tarballs install into an empty directory together; `forge --version` prints 0.2.0, `forge init` then `forge doctor` is clean, `forge changelog draft` stages, and the moved library subpath `@forgedesign/cli/init` resolves. The CLI's `package.json` exports now match its build entries (the `commands/*` subpaths moved in the source; named as breaking in the CHANGELOG).
  closed: 2026-11-09 · **Done.** All three packages are npm latest at 0.2.0, published from the merge of #7 (`e8a766c`) with `pnpm publish -r`. A clean registry install into an empty directory resolves `@forgedesign/format` and `@forgedesign/scenarios` at 0.2.0 beside the CLI; `forge --version` prints 0.2.0, and `forge init`, `forge doctor` (clean) and `forge changelog` run. The signed `v0.2.0` tag is on `e8a766c` and the GitHub release is marked latest.
- [x] TASK-004 Release 0.1.1 so the published CLI reaches Cloud
  status: done · opened: 2026-10-15
  genesis: Cloud cutover 2026-10-15; DDR-002
  notes: npm 0.1.0 still calls the website's retired API. This focused release moves the default and saved website URL to `app.useforge.design`, preserves tokens and custom endpoints, and includes staged uploads because the new service refuses the old publish body. Existing library exports and intake behavior remain compatible. All three packages use 0.1.1 under DDR-002. Verify the full public checks, packed installs, fresh/saved/custom routing, staged upload and Cloud access, then check a clean registry install after publishing.
  closed: 2026-10-16 · **Done.** All three packages are npm latest at 0.1.1, with exact sibling dependencies. After npm's scan completed, a clean registry install passed all 11 routing/upload checks, and the installed CLI reached live identity and comments using the unchanged legacy saved config. The source tag is `v0.1.1` at `e17a799`; the GitHub release is published as latest. Public CI and 620 tests pass. Real HTML, CSS and Markdown staging uploads also pass against the Cloud app.

- [x] TASK-001 Publish the packages to npm under the @forgedesign scope
  status: done · opened: 2026-08-03
  genesis: DDR-001
  notes: All three manifests declare `private: true`, which is what stops an accidental publish; the scope itself is already held. What has to be decided first is the version story — these are `0.1.0` and have never been released, so the first tag is a promise about what breaks and when. Specifically: whether the three packages version together or independently. `format` is what every consumer parses through, so a breaking change there is a breaking change everywhere, while independent versions would let the CLI move quickly with the grammar standing still. Blocked on nothing technical; the gates pass in this repository alone.
  progress: 2026-10-02 · Versioning decided: one version for all three, starting at `0.1.0` (DDR-002), with `pnpm check:versions` in CI. Ready to publish. The packages are in step with source (the skills renamed `forge-*`, the record snapshot at publish, page manifests), `private` is gone and `publishConfig.access` is `public` in all three, each has a README for its npm page, and the stale `artifact-types` export is removed. Packed with `pnpm pack` (which rewrites `workspace:*` to the exact version, so publish with `pnpm publish -r`, never `npm publish`) and installed into an empty directory: `init`, `skills install` (project and `--home`), `doctor` and `status` work, and `dash` is hidden because there is no dashboard to start. The repository must be public at the same moment, or every `repository` link on npm answers 404.
  progress: 2026-10-02 · Published. `@forgedesign/cli`, `@forgedesign/format` and `@forgedesign/scenarios` are on npm at `0.1.0`, and the repository went public the same day, so the `repository` links resolve.
- [x] TASK-006 Sync and verify the task phase command for 0.3.0
  status: done · opened: 2026-12-23
  phase: 0.3.0 · CLI
  genesis: Release preparation 2026-12-23, DDR-002
  notes: Update task phases in one write, preserve their statuses and handle middle dots in phase names. Check all three packages together and verify the packed CLI.

## Deferred
