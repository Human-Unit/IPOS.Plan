# IPOS.Plan · Dushanbe design reference

See the [full-site reference](site/index.html) and its [page plan and captures](site/SITE-REFERENCE.md) for Admin, editorial, team, and reader screens.

This concept shows the Agent home for the media team of the Student Council at the Lomonosov Moscow State University branch in Dushanbe. It is a standalone design reference with sample plans and responses.

## Reference plan

| Region | What it shows |
| --- | --- |
| Header | The existing IPOS mark, the Student Council name, navigation between plans, Agent and team, and the light/dark switch. |
| Workspace | A Russian-language greeting that leads into selecting a plan and asking the Agent about its work. |
| Composer | A native plan selector, a labeled prompt field, and one cobalt send action. The selected plan remains visible while you type. |
| Quick actions | «Сводка», «Просрочено», «На проверке» and «Нагрузка» fill the prompt with a relevant question. The confirmation note explains how a future Agent would handle edits. |
| Campus | An architectural interpretation of the branch at blue hour. A caption identifies the branch and its Dushanbe address. |
| Mobile | Keep the composer and shortcuts early in the reading order, then use a wide campus crop below the workspace. |

## Visual direction

The supplied reference anchors the cobalt accent, dark campus imagery, and Agent workflow. This proposal puts the working surface beside the campus, giving the photograph and the controls independent contrast. Golos Text, already used by IPOS.Plan, carries both roles. The light view pairs paper and ink with cobalt `#233dc6`. The dark view uses a matching deep-blue surface and a brighter cobalt control. The campus image keeps its blue-hour grade in both themes.

## Deliverables and sources

- Open [the editable HTML reference](index.html) in a browser. The plan selector, theme switch, navigation, and prompt preview work with sample data in the browser. The Agent response demonstrates the interface state.
- Screen captures are available for [desktop light](desktop.png), [desktop dark](desktop-dark.png), and [mobile light](mobile.png).
- The Student Council identity and branch name come from the [university’s Student Council page](https://www.msu.tj/ru/studcouncil). The emblem is the existing IPOS.Plan asset at `public/brand/student-council-emblem.svg`.
- The [generated campus illustration](campus-dushanbe.webp) uses the branch exterior and address from MSU Walks. The [generation prompt](campus-dushanbe.webp.json) is included with the asset. [MSU Walks](https://mguprogulki.ru/map/200/)
- Golos Text is distributed under the SIL Open Font License. See [the bundled license](fonts/OFL.txt).

## Browser check

Chromium opened the reference from a local file and checked both themes at 320, 390, 760, 768, 1024, 1440, and 1672 px. The check covered horizontal overflow, font loading, the four shortcuts, both sample plans, empty input, and keyboard dismissal of the navigation panels.
