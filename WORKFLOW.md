# Dashboard components

## Architecture

UI components render Home Assistant state. Stories supply synthetic states and interactions. The Vite build produces the browser artifact.

- [src](src)
- [stories](stories)
- [storybook](storybook)
- [scripts](scripts)
- [vite.config.ts](vite.config.ts)

## Decision 001 · Verification boundary

Treat states and service calls as a mocked interface in Storybook. Update the matching story when changing rendering. The automated build cannot establish visual correctness.

## Developer checks

Run **Verify** in [Zed tasks](.zed/tasks.json) from this directory. The catalog is the command source. Review the [project constraints](AGENTS.md) before edits. Review changes and context through the Workflow tasks.
