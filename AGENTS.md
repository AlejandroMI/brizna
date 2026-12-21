# Working on Brizna

Read [the decisions](docs/decisions.md) and [contribution guide](CONTRIBUTING.md) before changing behavior. Start with the narrowest regression test. Run npm test before handoff. State which flows were simulated and which ran on a phone.

- Edit src/ and rebuild with npm run build. assets/app.js and ios/Web are generated. Keep Android and iOS on the same guide and renderer.
- Preserve group IDs, species indices, observation stamps and chat history. Changes to persisted data need a legacy fixture and a recovery plan.
- A missing pack or model must leave a usable card. Keep recognition local, allow abstention and never infer edibility. Test both supported languages.
- Keep the scanner separate from chat. Never send photos or history without online consent. Treat even obfuscated provider access in a client as exposed.
- Use licensed public fixtures only. Do not copy real albums, machine paths, signing files or environment secrets into commits or issue reports.
- A change to the version on main triggers a public release. Only bump it for a requested release. Follow docs/publishing.md.
