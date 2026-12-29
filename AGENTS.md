# Luma

Use Node 22 and the Setup and Preview Storybook tasks. Update the relevant story alongside each UI change. Keep Home Assistant state and service calls mocked. Use synthetic household data.

Verify covers TypeScript, story coverage, behavior and the card bundle. Use Build Storybook for the static site. Keep dist, storybook-static, tokens and real dashboard exports out of Git.

Preserve saved dashboard configuration and existing card identifiers. Verify the rendered states in Storybook before shipping UI changes. Pages and tagged card releases are separate workflows. Do not publish a release or install into Home Assistant during tests.

## Editor tasks

Open Zed’s task picker and run `Verify` for the standard check. The command source is [.zed/tasks.json](.zed/tasks.json). Agents should inspect the selected task and run its command from this directory. Keep command changes in that file. Do not start deployment or hardware tasks as part of verification.

Other tasks include `Setup`, `Check`, `Build`, `Build Storybook`, `Preview Storybook`.

Use Setup on a fresh checkout. Run Build Storybook and inspect the responsive preview after visual changes. Reuse an existing preview when available.

See the [architecture and verification decision](WORKFLOW.md). Use the Workflow tasks in [.zed/tasks.json](.zed/tasks.json) to review context and changes.
