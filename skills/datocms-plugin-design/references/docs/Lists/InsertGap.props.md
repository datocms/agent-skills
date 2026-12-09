## Props

### InsertGap (add at once)

| Prop | Type | Required | Default | Description |
| - | - | - | - | - |
| `position` | `'before' \| 'after'` | Yes | | Where the gap is, in relation to the item that renders it: `before` is above the item, `after` is below it. |
| `label` | `TextMessage` | Yes | | What a click on the gap does. For example "Add a block". It is the accessible name of the gap and the tooltip text of the small button. In a list with free space on its left, it also shows next to the small button. |
| `onTrigger` | `() => void` | Yes | | Runs on a click on the gap. |

### InsertGap (menu)

| Prop | Type | Required | Default | Description |
| - | - | - | - | - |
| `position` | `'before' \| 'after'` | Yes | | Where the gap is, in relation to the item that renders it: `before` is above the item, `after` is below it. |
| `label` | `TextMessage` | Yes | | What a click on the gap does. For example "Add a block". It is the accessible name of the gap and the tooltip text of the small button. In a list with free space on its left, it also shows next to the small button. |
| `children` | `ReactNode` | Yes | | The options of the menu that a click on the gap opens. |
| `menuMinWidth` | `number` | No | | The minimum width of the menu, in pixels. Give the width of the menu that adds the same items in another place, so the two menus look the same. |
