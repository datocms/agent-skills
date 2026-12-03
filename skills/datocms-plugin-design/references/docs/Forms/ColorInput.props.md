## Props

### ColorInput

The contract of an input is at the top of this page.

| Prop | Type | Required | Default | Description |
| - | - | - | - | - |
| `aria-describedby` | `string` | No | | The `id` of the error and of the hint of the field |
| `aria-invalid` | `React.AriaAttributes['aria-invalid']` | No | | Set when the value has an error |
| `aria-labelledby` | `string` | No | | The `id` of the text of the label of the field |
| `aria-required` | `React.AriaAttributes['aria-required']` | No | | Set when the field is required |
| `alpha` | `boolean` | No | `false` | Lets the user change the alpha (the opacity) of the color: the picker shows an alpha slider, and the hex text of a color that is not opaque has 8 digits. A value that is not opaque always shows its alpha, even without this prop. |
| `clearable` | `boolean` | No | `true` | Shows a button that clears the value, when the input has a value. An empty hex text then also clears the value. |
| `autosize` | `boolean` | No | `false` | Gives the field a fixed width that fits a hex value, not the width of its container. |
| `presetColors` | `readonly string[]` | No | | The colors that the picker shows under the color area, for one-click picks. Each one is a hex color: `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA`. The picker leaves out a text that is not a valid hex color. |
| `ariaLabel` | `TextMessage` | No | | The accessible name of the hex text. Give it when the input is not in a `FieldWrapper` with a `label`. |

Example of `presetColors`:

```tsx
['#FF5940', '#2F80ED', '#27AE60']
```
