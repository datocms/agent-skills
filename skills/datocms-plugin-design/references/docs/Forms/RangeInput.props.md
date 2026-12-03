## Props

### RangeInput

The contract of an input is at the top of this page.

| Prop | Type | Required | Default | Description |
| - | - | - | - | - |
| `aria-describedby` | `string` | No | | The `id` of the error and of the hint of the field |
| `aria-invalid` | `React.AriaAttributes['aria-invalid']` | No | | Set when the value has an error |
| `aria-labelledby` | `string` | No | | The `id` of the text of the label of the field |
| `aria-required` | `React.AriaAttributes['aria-required']` | No | | Set when the field is required |
| `min` | `number` | No | `0` | The lowest value, at the start of the track. |
| `max` | `number` | No | `100` | The highest value, at the end of the track. |
| `step` | `number` | No | `1` | The distance between two values that the user can pick. An arrow key moves the thumb by one step. |
| `ariaLabel` | `TextMessage` | No | | The accessible name of the slider. Give it when the input is not in a `FieldWrapper` with a `label`. |
