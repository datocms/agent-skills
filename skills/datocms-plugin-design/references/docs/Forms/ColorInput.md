# ColorInput

`ColorInput` is the input of a color: the color fields of a record, and the
colors of the theme of a project. The user types a hex value, or clicks the
swatch to open a picker with a color area, a hue slider and, where the
browser has one, an eye dropper that picks a color from the screen.

| Use | For |
| - | - |
| `ColorInput` | Any color that the user chooses: a brand color, a background, an overlay. |
| [`RadioGroupInput`](https://react-ui.datocms.com/Forms/ChoiceInputs.md) or [`SelectInput`](https://react-ui.datocms.com/Forms/SelectInput.md) | A choice among a few named colors ("Red", "Blue") that your code turns into values. |

`ColorInput` follows the contract of the other inputs: `value`, `onChange`,
`onBlur`, `id`, `name`, `disabled` and `readOnly`. Keep the value in your
state, and put the input in a [`FieldWrapper`](https://react-ui.datocms.com/Forms/FieldWrapper.md). The props of that contract are
not in the table of this page.

## Value

The value is an object with the four channels of the color, or `null` for
no color:

```ts
{ red: 255, green: 89, blue: 64, alpha: 255 }
```

Each channel is an integer from 0 to 255, and an `alpha` of 255 is an opaque
color. This is the shape of the value of a color field of a record, so you
can give it to the field as it is. The module exports its types,
`ColorValue` and `RgbaColor`.

The user types the hex value in the text, and the input reads it when they
leave the text or press Enter. The text accepts `#RGB`, `#RGBA`, `#RRGGBB`
and `#RRGGBBAA`, with or without the `#`. A text that is not a hex color
goes back to the value. In the picker, the value changes at the end of each
drag, not on each move.

Type a hex value, or open the picker.

```tsx
import ColorInput, { type ColorValue } from 'datocms-react-ui/ColorInput';
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import React, { useState } from 'react';

export default function BasicExample() {
  const [background, setBackground] = useState<ColorValue>({
    red: 255,
    green: 89,
    blue: 64,
    alpha: 255,
  });

  return (
    <FieldWrapper
      label="Background color"
      hint={`The value is ${JSON.stringify(background)}.`}
    >
      <ColorInput value={background} onChange={setBackground} />
    </FieldWrapper>
  );
}
```

## Alpha

`alpha` lets the user change the opacity of the color: the picker shows an
alpha slider, and the text of a color that is not opaque has two more hex
digits for the alpha. Without it, the value is always opaque.

A value that is not opaque always shows its alpha and its slider, even
without `alpha`. So the input never changes the alpha of a value that it
gets.

```tsx
import ColorInput, { type ColorValue } from 'datocms-react-ui/ColorInput';
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import React, { useState } from 'react';

export default function AlphaExample() {
  const [overlay, setOverlay] = useState<ColorValue>({
    red: 0,
    green: 0,
    blue: 0,
    alpha: 128,
  });

  return (
    <FieldWrapper
      label="Image overlay"
      hint={`The value is ${JSON.stringify(overlay)}.`}
    >
      <ColorInput alpha value={overlay} onChange={setOverlay} />
    </FieldWrapper>
  );
}
```

## Presets

`presetColors` adds a row of colors under the picker, for one-click picks:
for example the colors of your brand. Each one is a hex string, in one of
the four formats of the text. The picker leaves out a string that is not a
valid hex color. A preset that is the value shows as selected.

Open the picker, then click a preset.

```tsx
import ColorInput, { type ColorValue } from 'datocms-react-ui/ColorInput';
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import React, { useState } from 'react';

const brandColors = ['#FF5940', '#2F80ED', '#27AE60', '#F2C94C', '#9B51E0'];

export default function PresetsExample() {
  const [accent, setAccent] = useState<ColorValue>(null);

  return (
    <FieldWrapper
      label="Accent color"
      hint={`The value is ${JSON.stringify(accent)}.`}
    >
      <ColorInput
        presetColors={brandColors}
        value={accent}
        onChange={setAccent}
      />
    </FieldWrapper>
  );
}
```

## Clear button

The input shows a clear button when it has a value, and an empty text also
clears the value: the value becomes `null`. For a color that is required,
give `clearable={false}`. Then there is no clear button, and an empty text
goes back to the value.

```tsx
import ColorInput, { type ColorValue } from 'datocms-react-ui/ColorInput';
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import React, { useState } from 'react';

export default function RequiredExample() {
  const [textColor, setTextColor] = useState<ColorValue>({
    red: 31,
    green: 41,
    blue: 55,
    alpha: 255,
  });

  return (
    <FieldWrapper label="Text color" required>
      <ColorInput clearable={false} value={textColor} onChange={setTextColor} />
    </FieldWrapper>
  );
}
```

## Width

The input is as wide as its container, as the other inputs. `autosize`
gives it a fixed width that fits a hex value with alpha and the clear
button, for a color in a row of other fields, or in a narrow column.

```tsx
import ColorInput, { type ColorValue } from 'datocms-react-ui/ColorInput';
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import React, { useState } from 'react';

export default function WidthExample() {
  const [border, setBorder] = useState<ColorValue>({
    red: 47,
    green: 128,
    blue: 237,
    alpha: 255,
  });
  const [shadow, setShadow] = useState<ColorValue>({
    red: 0,
    green: 0,
    blue: 0,
    alpha: 64,
  });

  return (
    <>
      <FieldWrapper label="Border color">
        <ColorInput value={border} onChange={setBorder} />
      </FieldWrapper>
      <FieldWrapper label="Shadow color">
        <ColorInput autosize alpha value={shadow} onChange={setShadow} />
      </FieldWrapper>
    </>
  );
}
```

## States

A `readOnly` input shows its value, and the user can select and copy the
hex text. A `disabled` input keeps its value readable, on a neutral fill.
Neither opens the picker or shows the clear button.

```tsx
import ColorInput from 'datocms-react-ui/ColorInput';
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import React from 'react';

export default function StatesExample() {
  return (
    <>
      <FieldWrapper label="Brand color">
        <ColorInput
          value={{ red: 255, green: 89, blue: 64, alpha: 255 }}
          readOnly
        />
      </FieldWrapper>
      <FieldWrapper label="Old brand color">
        <ColorInput
          value={{ red: 155, green: 81, blue: 224, alpha: 255 }}
          disabled
        />
      </FieldWrapper>
    </>
  );
}
```

## Accessibility

- The label of the [`FieldWrapper`](https://react-ui.datocms.com/Forms/FieldWrapper.md) names the hex text. Out of a field, give
  `ariaLabel`.
- The swatch is a button with the name "Choose a color". It opens the
  picker in a dialog with the same name, and moves the focus into the
  dialog. Escape closes it, and the focus goes back to the swatch.
- The color area and the sliders are sliders with the names "Color", "Hue"
  and "Alpha". The arrow keys move them. A screen reader reads the
  saturation and the brightness of the color area, and the percentage of
  the alpha.
- Each preset is a button with its hex value as its name.
- The eye dropper and the clear button are buttons with the names "Pick a
  color from the screen" and "Clear".

