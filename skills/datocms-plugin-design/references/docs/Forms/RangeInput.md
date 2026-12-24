# RangeInput

`RangeInput` is a slider for a number between a minimum and a maximum: the
size of the logo of a project, or the lightness of its navigation bar. Use
it when the user looks at the result, not at the number. The slider shows no
number.

| Use | For |
| - | - |
| `RangeInput` | A number in a range, when the result shows while the user drags. |
| [`NumberInput`](https://react-ui.datocms.com/Forms/TextInputs.md) | A number that the user knows and types: a price, a count, a size in pixels. |
| [`DateTimeRangeInput`](https://react-ui.datocms.com/Forms/DateInputs.md) | A range of dates. |

`RangeInput` follows the contract of the other inputs: `value`, `onChange`,
`onBlur`, `id`, `name` and `disabled`. Keep the value in your state, and put
the input in a [`FieldWrapper`](https://react-ui.datocms.com/Forms/FieldWrapper.md). The props of that contract are not in the
table of this page.

## Value

The value is a number from `min` to `max`. With a `null` value, the thumb is
at `min`. `onChange` gets the new value on each move, so you can show the
result while the user drags. `onBlur` gets the value when the focus leaves
the slider.

Drag the thumb, or use the arrow keys.

```tsx
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import RangeInput from 'datocms-react-ui/RangeInput';
import React, { useState } from 'react';

export default function BasicExample() {
  const [quality, setQuality] = useState<number | null>(80);

  return (
    <FieldWrapper label="Image quality" hint={`The value is ${quality}.`}>
      <RangeInput value={quality} onChange={setQuality} />
    </FieldWrapper>
  );
}
```

## Range and step

Without props, the range is from 0 to 100, in steps of 1. `min` and `max`
give another range, and `step` gives the distance between two values. Give a
`step` that divides the range into whole steps, so the thumb can get to
`max`.

```tsx
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import RangeInput from 'datocms-react-ui/RangeInput';
import React, { useState } from 'react';

export default function StepExample() {
  const [scale, setScale] = useState<number | null>(1);

  return (
    <FieldWrapper label="Logo size" hint={`The value is ${scale}.`}>
      <RangeInput
        min={0.5}
        max={2}
        step={0.25}
        value={scale}
        onChange={setScale}
      />
    </FieldWrapper>
  );
}
```

## Disabled

A `disabled` slider shows its value, and the user cannot move it.

```tsx
import FieldWrapper from 'datocms-react-ui/FieldWrapper';
import RangeInput from 'datocms-react-ui/RangeInput';
import React from 'react';

export default function DisabledExample() {
  return (
    <FieldWrapper label="Image quality">
      <RangeInput value={80} disabled />
    </FieldWrapper>
  );
}
```

## Accessibility

- The label of the [`FieldWrapper`](https://react-ui.datocms.com/Forms/FieldWrapper.md) names the slider. Out of a field, give
  `ariaLabel`.
- The slider is a native range input. The arrow keys move the thumb by one
  step, and Home and End move it to `min` and to `max`.
- A screen reader reads the number, even though the slider does not show
  it. When the number says nothing to the user, show the result near the
  slider.

