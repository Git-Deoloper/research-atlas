# Contributing

Use Node.js 22 or newer, run `npm ci --ignore-scripts`, then `npm run dev`.

Keep changes focused. Describe the user-visible problem and how you verified the fix. Run `npm run verify` before a pull request, and include browser/viewport details for interface bugs.

Prefer browser-native features and keep the runtime dependency-free. Treat every imported field as untrusted data. Use text nodes for user content, validate source URLs, preserve existing backups, and add a regression test when changing schema or export behavior.

Never use private research, personal contact information, credentials, or copyrighted papers as public test fixtures. Example evidence must be clearly fictional or linked to a properly attributed, reusable source.

For security concerns, see [SECURITY.md](SECURITY.md).
