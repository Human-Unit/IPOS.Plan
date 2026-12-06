# Dushanbe Editorial integration

Port the campus-oriented welcome design onto the deployed manager agent and plan library, not the obsolete design branch's runtime. Base: `22ec486`. Reference: `design/ipos-dushanbe-dashboard` at `d50c04e`. The existing campus asset is a generated architectural illustration, not a verified photograph; it is labelled accordingly. Existing official brand assets and theme tokens are unchanged.

- The agent uses an asymmetric welcome composition, compact navigation, Council Blue, and the campus illustration. After a command, it switches to a neutral workspace with the original result/proposal controls. Help remains expandable. No changes to command parsing, access controls, AI configuration, storage, publication or confirmation semantics.
- The existing dashboard receives the campus hero treatment without replacing its search, backup, filters, editor, cloud import or task navigation.
- The old full overview and other route redesigns are not ported wholesale. They require a separate integration review.
- The previous agent CI failed before reaching the selector because the link navigation had not settled and the substring label matched dashboard elements. The regression now waits for the agent URL and uses the exact combobox role/name. All existing assertions remain.

Release gate: green CI for this exact commit and READY Vercel Preview. No claim of rendered acceptance until the browser checks and visual review have been performed.
