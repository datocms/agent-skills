# InsertGap

A thin space between two items of a list (blocks, records, rows of a form),
where the user adds an item at that position. When the pointer is near the
gap, a small “+” button shows in the gutter on the left of the items, and a
thin line shows where the item goes. When the pointer is on the gap, an
accent line grows on the thin line, and a tooltip shows the label.

The whole gap is the button, so it is easy to click. It never changes its
height, so the content does not move.

Other components for other cases:

- A button that adds an item at the end of an empty list goes in an [`EmptySlot`](https://react-ui.datocms.com/Lists/EmptySlot.md).
- The button of a list that is not between items is a plain [`Button`](https://react-ui.datocms.com/Actions/Button.md).

The first sections of this page show what the user sees. The sections from
"Add gaps to a list" show how to add the gaps to your list.

## Which gaps show

A gap shows its “+” and its thin line when the pointer is in the zone of
the gap. The zone goes up to 100px above and below the gap, and it ends at
the far edge of the items next to the gap. So the pointer on an item shows
only the gap above that item and the gap below it. Only the height of the
pointer counts: the pointer can be anywhere across the width of the list.

The gap above the first item has no item above it, and the gap below the
last item has no item below it. On that side, their zone goes the full
100px. An item that holds a list changes the zone (see "Nested lists").

A gap also shows when:

- The pointer is on the gap.
- The gap has the focus.
- The menu of the gap is open.

The “+” shows after 0.1 seconds, so the buttons do not flash while the
pointer crosses the list. It hides at once. On a device with no hover, for
example a touch screen, all the gaps always show.

## Gap at the end

The gap below the last item of a list always shows its “+” and its thin
line, even when the pointer is far, so the user sees that the list can get
more items. At rest it shows no label. Only the outermost list does this
(see "Nested lists").

While the user drags an item to the end of the list, this gap hides (see
"Drag and drop"). When a button of your page already adds at the end, you
can turn this off (see "A button that adds at the end").

## Labels in the margin

A list with free space on its left shows a gap as a button with its label
and the “+”, instead of the “+” alone with a tooltip: for example a field
of a form in the center of a page with wide margins. You do not turn it on:
the list measures the space.

```tsx
import InsertGap, { insertGapListProps } from 'datocms-react-ui/InsertGap';
import React, { type ReactNode, useState } from 'react';

const GAP = 24;
const GUTTER = 24;
// The free space on the left of the list, where the labels go
const MARGIN = 160;

const itemStyle = {
  position: 'relative',
  marginBottom: GAP,
  padding: 'var(--spacing-m)',
  border: '1px solid var(--color--border)',
  borderRadius: 'var(--radius-m)',
  '--InsertGap-size': `${GAP}px`,
  '--InsertGap-gutter': `${GUTTER}px`,
} as React.CSSProperties;

function List({
  label,
  names,
  children,
}: {
  label: string;
  names: string[];
  children?: (name: string) => ReactNode;
}) {
  const [items, setItems] = useState(names);

  const gap = (position: 'before' | 'after', index: number) => (
    <InsertGap
      position={position}
      label={label}
      onTrigger={() =>
        setItems((current) => [
          ...current.slice(0, index),
          `New ${current.length + 1}`,
          ...current.slice(index),
        ])
      }
    />
  );

  return (
    // Each list gets the props: the nested list follows the column of the
    // outermost list
    <div
      {...insertGapListProps}
      style={{ paddingLeft: GUTTER, paddingTop: GAP }}
    >
      {items.map((name, index) => (
        <div key={name} style={itemStyle}>
          {name}
          {children?.(name)}
          {gap('before', index)}
          {index === items.length - 1 && gap('after', index + 1)}
        </div>
      ))}
    </div>
  );
}

export default function MarginLabels() {
  return (
    <div style={{ marginLeft: MARGIN }}>
      <List label="Add a section" names={['Hero', 'Features']}>
        {(name) =>
          name === 'Features' && (
            <List label="Add a feature" names={['Fast', 'Safe']} />
          )
        }
      </List>
    </div>
  );
}
```

What the user sees:

- The button is in the margin, with the label on the left of the “+”. The
  label can cover an element of the list in the gutter, for example a grip.
  It never covers an element around the list (see "When a label does not
  show").
- Only one label shows at a time, for the gap nearest to the pointer. A gap
  with the keyboard focus or with its menu open shows its label too.
- A long label ends with “…”.
- The “+” and the label have more space between them and the items than the
  “+” of a list with a narrow margin.

### When a label does not show

The list measures the free space when the pointer moves on it. A list with
a gap at its end also measures it when that gap shows, and when the list
changes its size. A gap shows its label only when the label fits. In these
cases the gap shows only the “+”, in the gutter of its own list, and the
label is in the tooltip:

- The space on the left is too narrow for the widest label of the list.
- The label would cover an element around the list, for example a column
  at the side of the list. A gap looks at its margin when it shows.
- The label would cover an element that you marked with
  `insertGapMarginObstacleProps`, in the margin or in the list (see "Props
  of the list").
- The list did not measure the space yet: it has no gap at its end, and the
  pointer did not move on it. For example, the user comes to the gap with
  the keyboard.
- The user has no mouse, for example on a touch screen. No gap is then near
  the pointer, so a label shows only on a gap with the keyboard focus or
  with its menu open.

The free space ends at the first element around the list that clips its
content or that is a surface (it has a background or a left border: a
dialog, a panel, a card), or at the edge of the window. So a label never
goes out of the surface of its list. `insertGapMarginBoundaryProps` ends
the free space at another element (see "Props of the list").

In this example the title on the left is an obstacle. The gaps next to the
title show only the “+”, and the gaps below it show their label.

```tsx
import InsertGap, {
  insertGapListProps,
  insertGapMarginObstacleProps,
} from 'datocms-react-ui/InsertGap';
import React, { useState } from 'react';

const GAP = 24;
const GUTTER = 24;
// The width of the column of the title, on the left of the list
const ASIDE = 180;

const itemStyle = {
  position: 'relative',
  marginBottom: GAP,
  padding: 'var(--spacing-m)',
  border: '1px solid var(--color--border)',
  borderRadius: 'var(--radius-m)',
  '--InsertGap-size': `${GAP}px`,
  '--InsertGap-gutter': `${GUTTER}px`,
} as React.CSSProperties;

export default function MarginObstacle() {
  const [items, setItems] = useState(['Hero', 'Features', 'Pricing', 'FAQ']);

  const gap = (position: 'before' | 'after', index: number) => (
    <InsertGap
      position={position}
      label="Add a section"
      onTrigger={() =>
        setItems((current) => [
          ...current.slice(0, index),
          `New ${current.length + 1}`,
          ...current.slice(index),
        ])
      }
    />
  );

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start' }}>
      {/* The title is in the free space of the list: a label does not
          cover it */}
      <div
        {...insertGapMarginObstacleProps}
        style={{
          boxSizing: 'border-box',
          width: ASIDE,
          paddingTop: GAP,
          fontWeight: 'var(--font-weight-strong)',
        }}
      >
        Sections of the page
      </div>
      <div
        {...insertGapListProps}
        style={{ flex: 1, paddingLeft: GUTTER, paddingTop: GAP }}
      >
        {items.map((name, index) => (
          <div key={name} style={itemStyle}>
            {name}
            {gap('before', index)}
            {index === items.length - 1 && gap('after', index + 1)}
          </div>
        ))}
      </div>
    </div>
  );
}
```

## Nested lists

A list can be in an item of another list: the blocks in a block, the fields
in a group. Give `insertGapListProps` to each list. A nested list changes
which gaps show, where the “+” goes and which gap shows at rest.

**Which gaps show.** When an item next to a gap holds a list with gaps, the
zone of the gap covers only one item of that list: the item at the edge
that touches the gap. That is the first item for the gap above, and the
last item for the gap below. The same rule goes on in the lists in that
item. So:

- The pointer on the last item of a nested list shows the gap below that
  item, and the gaps below the items that hold it: all the places where the
  user can add after it.
- The pointer on the first item of a nested list shows the gap above that
  item, and the gaps above the items that hold it.
- The pointer on another item of a nested list shows only the two gaps of
  that item.

The 100px limit stays. The gap at the end of a nested list has no item
below it, so its zone goes 100px below it, even out of its list.

**The column of the “+”.** When the labels fit in the margin, the “+”
buttons of all the levels go in one column, on the left of the outermost
list. The line of a gap shows the level where the new item goes:

- The accent line starts at the items of the list of the gap.
- A thin line with no accent goes from the “+” to the start of the accent
  line.

When the labels do not fit, each gap shows its “+” in the gutter of its own
list.

**The gap at the end.** Only the gap at the end of the outermost list shows
at rest (see "Gap at the end"). The gap at the end of a nested list shows
only near the pointer, so a page does not fill with “+” buttons.

The outermost element with `insertGapListProps` can have no gaps of its
own, for example a frame around one item that has a list in it. Then no gap
shows at rest. The items of that element start after its left padding, and
the column is the gutter before them.

```tsx
import InsertGap, { insertGapListProps } from 'datocms-react-ui/InsertGap';
import React, { useState } from 'react';

const GAP = 24;
const GUTTER = 24;
// The free space on the left of the frame, where the labels go
const MARGIN = 190;

const frameStyle = {
  padding: 'var(--spacing-m)',
  border: '1px solid var(--color--border)',
  borderRadius: 'var(--radius-m)',
} as React.CSSProperties;

const itemStyle = {
  ...frameStyle,
  position: 'relative',
  marginBottom: GAP,
  '--InsertGap-size': `${GAP}px`,
  '--InsertGap-gutter': `${GUTTER}px`,
} as React.CSSProperties;

export default function MarginFrame() {
  const [items, setItems] = useState(['Fast', 'Safe']);

  const gap = (position: 'before' | 'after', index: number) => (
    <InsertGap
      position={position}
      label="Add a feature"
      onTrigger={() =>
        setItems((current) => [
          ...current.slice(0, index),
          `New ${current.length + 1}`,
          ...current.slice(index),
        ])
      }
    />
  );

  return (
    // The outermost element has no gaps: it only holds the frame. The gaps
    // of the list in the frame go in the gutter on its left.
    <div {...insertGapListProps} style={{ marginLeft: MARGIN }}>
      <div style={frameStyle}>
        Features
        <div
          {...insertGapListProps}
          style={{ paddingLeft: GUTTER, paddingTop: GAP }}
        >
          {items.map((name, index) => (
            <div key={name} style={itemStyle}>
              {name}
              {gap('before', index)}
              {index === items.length - 1 && gap('after', index + 1)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

## Add gaps to a list

1. Give `insertGapListProps` to the element that holds the items.
2. In each item, render an `InsertGap` with `position="before"`. In the
   last item, render one more with `position="after"`: it adds at the end.
3. Put each gap as a direct child of its item, and the items as the
   children of the list element, one after the other. The zone of a gap
   reads its item and the item before it.
4. Give the item a CSS `position`, because the gap is absolute in it.
5. Set `--InsertGap-size` and `--InsertGap-gutter` (see "CSS values").
6. Keep a space of `--InsertGap-size` between two items, above the first
   item and below the last item, in the list element. Put the gutter in the
   list element too, as a left padding, so the pointer stays on the list
   when it goes to a “+”.

The new item of a `before` gap gets the index of its item. The new item of
the `after` gap gets the index after the last item.

```tsx
import InsertGap, { insertGapListProps } from 'datocms-react-ui/InsertGap';
import React, { useState } from 'react';

// Put these rules in the stylesheet of your plugin
const LIST_STYLES = `
  .StepList {
    display: grid;
    /* The space between two items: the gap fills it */
    gap: 16px;
    /* The space of the gaps above the first item and below the last item,
       and the column of the "+" buttons on the left of the items. The
       column is in the list, so the pointer stays on the list when it goes
       to a "+". */
    padding: 16px 0 16px 24px;
  }
  .StepList__item {
    /* The gaps are absolute in their item */
    position: relative;
    padding: var(--spacing-m);
    border: 1px solid var(--color--border);
    border-radius: var(--radius-m);
  }
  /* The child selector keeps these values out of the gaps of a list in an
     item */
  .StepList__item > .InsertGap {
    --InsertGap-size: 16px;
    --InsertGap-gutter: 24px;
  }
`;

type Step = { id: number; name: string };

export default function Setup() {
  const [steps, setSteps] = useState<Step[]>([
    { id: 1, name: 'Write the draft' },
    { id: 2, name: 'Review' },
    { id: 3, name: 'Publish' },
  ]);

  const add = (index: number) =>
    setSteps((current) => [
      ...current.slice(0, index),
      {
        id: Math.max(0, ...current.map(({ id }) => id)) + 1,
        name: 'New step',
      },
      ...current.slice(index),
    ]);

  return (
    <>
      <style>{LIST_STYLES}</style>
      <div className="StepList" {...insertGapListProps}>
        {steps.map(({ id, name }, index) => (
          <div key={id} className="StepList__item">
            {name}
            {/* Each item has the gap above it. The new item gets the index
                of this item. */}
            <InsertGap
              position="before"
              label="Add a step"
              onTrigger={() => add(index)}
            />
            {/* Only the last item has the gap below it: it adds at the end */}
            {index === steps.length - 1 && (
              <InsertGap
                position="after"
                label="Add a step"
                onTrigger={() => add(index + 1)}
              />
            )}
          </div>
        ))}
      </div>
    </>
  );
}
```

### Menu or add at once

- **Add at once:** when there is no choice to make (one model), give
  `onTrigger`, as in the example above. The click adds the item. Say it in
  the `label`, for example “Add a header”. The label is the tooltip and the
  accessible name.
- **Menu:** when the user has a choice to make (a block model, or paste),
  give the options as `children`. The menu opens under the start of the
  gap. When a button of the page opens a menu with the same options, give
  its width as `menuMinWidth`, so the two menus look the same.

```tsx
import { Dropdown } from 'datocms-react-ui/Dropdown';
import InsertGap, { insertGapListProps } from 'datocms-react-ui/InsertGap';
import React, { useState } from 'react';
import { AddIcon, FolderOpenIcon } from '@/icons';

const GAP = 24;
const GUTTER = 32;

export default function Blocks() {
  const [blocks, setBlocks] = useState([
    { id: 1, name: 'Hero' },
    { id: 2, name: 'Text' },
    { id: 3, name: 'Gallery' },
  ]);

  const add = (name: string, index: number) =>
    setBlocks((current) => [
      ...current.slice(0, index),
      { id: Date.now(), name },
      ...current.slice(index),
    ]);

  const gap = (position: 'before' | 'after', index: number) => (
    // A menu: the user picks a block model or pastes a block
    <InsertGap position={position} label="Add a block">
      <Dropdown.Option icon={<AddIcon />} onPick={() => add('Text', index)}>
        Text
      </Dropdown.Option>
      <Dropdown.Option icon={<AddIcon />} onPick={() => add('Gallery', index)}>
        Gallery
      </Dropdown.Option>
      <Dropdown.Option
        icon={<FolderOpenIcon />}
        onPick={() => add('Pasted block', index)}
      >
        Paste block
      </Dropdown.Option>
    </InsertGap>
  );

  return (
    // The pointer handlers show the buttons of the gaps near the pointer
    <div
      {...insertGapListProps}
      style={{ paddingLeft: GUTTER, paddingTop: GAP }}
    >
      {blocks.map(({ id, name }, index) => (
        <div
          key={id}
          // The item has a position, and it gives the size of the gap and
          // the width of the gutter on the left
          style={
            {
              position: 'relative',
              marginBottom: GAP,
              padding: 'var(--spacing-m)',
              border: '1px solid var(--color--border)',
              borderRadius: 'var(--radius-m)',
              '--InsertGap-size': `${GAP}px`,
              '--InsertGap-gutter': `${GUTTER}px`,
            } as React.CSSProperties
          }
        >
          {name}
          {/* A gap above each block, and a gap below the last block */}
          {gap('before', index)}
          {index === blocks.length - 1 && gap('after', index + 1)}
        </div>
      ))}
    </div>
  );
}
```

### CSS values

| Value | Set it on | Default | Effect |
| - | - | - | - |
| `--InsertGap-size` | The item or the gap | None: set it | The height of the gap. Make it the space between two items. |
| `--InsertGap-gutter` | The item or the gap | None: set it | The width of the column on the left of the items. The “+” is in the middle of it. In a sortable list, use the column of the grips (`--DragHandle-gutter`). |
| `--InsertGap-rest` | The gap | `1` for the gap at the end of the outermost list, `0` for the other gaps | `1`: the gap shows its “+” and its thin line even when the pointer is far. `0`: it shows them only as in "Which gaps show". |

Set the size and the gutter with a child selector (`.MyItem > .InsertGap`),
so the gaps of a nested list do not get them. Set `--InsertGap-rest` on the
gap itself: a value on the item does not reach it. A plain rule of your
stylesheet changes the default.

| Class | Element | Position |
| - | - | - |
| `.InsertGap` | Each gap | Absolute in its item, from the start of the gutter to the right edge of the item. |
| `.InsertGap--before` | A `before` gap | Its bottom edge is on the top edge of the item: `top: calc(-1 * var(--InsertGap-size))`. |
| `.InsertGap--after` | An `after` gap | Its top edge is on the bottom edge of the item: `top: 100%`. |

### Props of the list

Spread these props on an element: `<div className="MyList" {...insertGapListProps}>`.

| Props | Give them to | Effect |
| - | - | - |
| `insertGapListProps` | The element that holds the items of a list, at each level | The gaps near the pointer show, and the gap at the end shows at rest. The list measures its margin for the labels. |
| `insertGapMarginBoundaryProps` | An element that draws a frame around the list | The free space for the labels ends at the left edge of that element. |
| `insertGapMarginObstacleProps` | An element that a label must not cover: in the free space (a title at the side of the list), or in the list | A gap whose label would cover the element shows only its “+”. The other gaps show their label. |

`insertGapListProps` holds `onPointerMove` and `onPointerLeave`. When the
list element needs its own pointer handlers, call these two in them.

## When your list is different

This example has most of the cases of this section. The “SEO” card has a
border, and its rows touch each other. Drag a row by its grip to move it.

```tsx
import {
  DragHandle,
  reorder,
  type SortableDropResult,
  SortableItem,
  SortableList,
} from 'datocms-react-ui/dnd';
import InsertGap, { insertGapListProps } from 'datocms-react-ui/InsertGap';
import React, { useState } from 'react';

// Put these rules in the stylesheet of your plugin
const FORM_STYLES = `
  /* The list of cards has space between its items, as a simple list */
  .FormCards {
    display: grid;
    gap: 16px;
    padding: 16px 0 16px 24px;
  }
  .FormCards__item {
    position: relative;
  }
  .FormCards__item > .InsertGap {
    --InsertGap-size: 16px;
    --InsertGap-gutter: 24px;
  }
  /* A field draws its card on an element in the item */
  .FormCards__field {
    padding: var(--spacing-m);
    border: 1px solid var(--color--border);
    border-radius: var(--radius-m);
  }
  /* The group is the item itself, and it has a border. A gap is in
     relation to the box inside the border, so the margins move it out by
     the border. Its "+" is then in the column of the "+" of the fields. */
  .FormCards__group {
    border: 1px solid var(--color--border);
    border-radius: var(--radius-m);
  }
  .FormCards__group > .InsertGap {
    margin: -1px -1px 0;
  }
  .FormCards__group > .InsertGap--after {
    margin-top: 1px;
  }
  .FormCards__title {
    padding: var(--spacing-m);
    font-weight: var(--font-weight-strong);
    border-bottom: 1px solid var(--color--border);
  }

  /* The rows of the group touch each other. The list keeps half the size
     of a gap above the first row and below the last row, for the gaps at
     the two ends. The column of the grips is in the list too. */
  .GroupRows {
    padding: 8px 0 8px var(--DragHandle-gutter);
  }
  .GroupRows__row {
    position: relative;
    /* A gap covers the padding of the rows around it: keep at least half
       the size of a gap */
    padding: 8px var(--spacing-m) 8px 0;
  }
  .GroupRows__row + .GroupRows__row::before {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    content: "";
    border-top: 1px solid var(--color--border);
  }
  .GroupRows__row > .InsertGap {
    --InsertGap-size: 16px;
    --InsertGap-gutter: var(--DragHandle-gutter);
  }
  /* The middle of the gap is on the edge between two rows. The thin line
     is the pixel above the middle of the gap, so the gap goes down by one
     pixel to put its line on the separator. */
  .GroupRows__row > .InsertGap--before {
    top: calc(1px - 0.5 * var(--InsertGap-size));
  }
  .GroupRows__row > .InsertGap--after {
    top: calc(100% - 0.5 * var(--InsertGap-size));
  }
  /* The separator hides while the gap above the row shows its line, so the
     two lines do not make one darker line */
  .GroupRows__row:has(
      > .InsertGap--before:is(
          [data-near],
          :hover,
          :focus-within,
          :has(.Dropdown.is-open)
        )
    )::before {
    opacity: 0;
  }
  /* With no hover, all the gaps show */
  @media (hover: none) {
    .GroupRows__row:has(> .InsertGap--before)::before {
      opacity: 0;
    }
  }
`;

type Entry = { id: number; name: string };

const nextId = (entries: Entry[]) =>
  Math.max(0, ...entries.map(({ id }) => id)) + 1;

const insertAt = (entries: Entry[], index: number, name: string) => [
  ...entries.slice(0, index),
  { id: nextId(entries), name },
  ...entries.slice(index),
];

function GroupRows() {
  const [rows, setRows] = useState<Entry[]>([
    { id: 1, name: 'Meta title' },
    { id: 2, name: 'Meta description' },
    { id: 3, name: 'Share image' },
  ]);

  const gap = (position: 'before' | 'after', index: number) => (
    <InsertGap
      position={position}
      label="Add a field to SEO"
      onTrigger={() =>
        setRows((current) => insertAt(current, index, 'New field'))
      }
    />
  );

  return (
    <SortableList
      onDrop={(result: SortableDropResult) =>
        setRows((current) => reorder(current, result))
      }
    >
      {/* A nested list gets the props too */}
      <div className="GroupRows" {...insertGapListProps}>
        {rows.map(({ id, name }, index) => (
          <SortableItem key={id} id={String(id)} index={index} handle>
            {({ ref, handleRef, isDragging, dropIndicator }) => (
              <div
                ref={ref}
                className="GroupRows__row"
                style={{ opacity: isDragging ? 0.4 : 1 }}
              >
                <DragHandle ref={handleRef} gutter="normal" />
                {name}
                {/* The gaps and the drop line are children of the row */}
                {gap('before', index)}
                {index === rows.length - 1 && gap('after', index + 1)}
                {dropIndicator}
              </div>
            )}
          </SortableItem>
        ))}
      </div>
    </SortableList>
  );
}

export default function RowsInCard() {
  const [items, setItems] = useState<(Entry & { group?: boolean })[]>([
    { id: 1, name: 'Title' },
    { id: 2, name: 'Body' },
    { id: 3, name: 'SEO', group: true },
  ]);

  const gap = (position: 'before' | 'after', index: number) => (
    <InsertGap
      position={position}
      label="Add a field"
      onTrigger={() =>
        setItems((current) => insertAt(current, index, 'New field'))
      }
    />
  );

  return (
    <>
      <style>{FORM_STYLES}</style>
      <div className="FormCards" {...insertGapListProps}>
        {items.map(({ id, name, group }, index) => (
          <div
            key={id}
            className={
              group ? 'FormCards__item FormCards__group' : 'FormCards__item'
            }
          >
            {group ? (
              <>
                <div className="FormCards__title">{name}</div>
                <GroupRows />
              </>
            ) : (
              <div className="FormCards__field">{name}</div>
            )}
            {gap('before', index)}
            {index === items.length - 1 && gap('after', index + 1)}
          </div>
        ))}
      </div>
    </>
  );
}
```

### Rows that touch

When the items touch each other (the rows in a card), there is no space for
the gap. Keep a size for the gap, and put the middle of the gap on the edge
between two rows. The gap then covers the bottom padding of one row and the
top padding of the next row:

- Give each row a vertical padding of at least half the size of the gap,
  because the gap covers it.
- Give the list a padding of half the size above the first row and below
  the last row, for the gaps at the two ends.

```css
.MyRows {
  padding-block: 8px;
}
.MyRow > .InsertGap {
  --InsertGap-size: 16px;
  --InsertGap-gutter: var(--DragHandle-gutter);
}
.MyRow > .InsertGap--before {
  top: calc(-0.5 * var(--InsertGap-size));
}
.MyRow > .InsertGap--after {
  top: calc(100% - 0.5 * var(--InsertGap-size));
}
```

### Items with a border

The gap is absolute in its item, so its position starts inside the border
of the item. In an item with a border of 1px, the gap goes 1px into the
item at the top or at the bottom, and it starts and ends 1px inside the
left and right edges. When all the items of a list have the same border,
all the gaps move by the same amount, and you can keep them. When the items
differ (some draw their card on an inner element), or when you put the line
on an edge, move the gap out by the border:

```css
.MyCard > .InsertGap {
  margin: -1px -1px 0;
}
.MyCard > .InsertGap--after {
  margin-top: 1px;
}
```

### Your own separator

The line of a gap is in the vertical middle of the gap:

- The thin line is 1px high. It is the pixel just above the middle.
- The accent line is 2px high. It covers the thin line and the pixel below
  it.

To put the thin line on a separator of 1px at the top edge of a row (the
first pixel of the row), move the middle of the gap one pixel below the
edge:

```css
.MyRow > .InsertGap--before {
  top: calc(1px - 0.5 * var(--InsertGap-size));
}
```

Two lines on the same pixel look darker. To hide your separator while the
line of the gap shows, select the states in which the gap shows (see "Which
gaps show"):

- `[data-near]`: the pointer is in the zone of the gap.
- `:hover`, `:focus-within`: the pointer is on the gap, or the gap has the
  focus.
- `:has(.Dropdown.is-open)`: the menu of the gap is open.
- `@media (hover: none)`: all the gaps show.

```css
.MyRow:has(
    > .InsertGap--before:is(
        [data-near],
        :hover,
        :focus-within,
        :has(.Dropdown.is-open)
      )
  )::before {
  opacity: 0;
}
@media (hover: none) {
  .MyRow:has(> .InsertGap--before)::before {
    opacity: 0;
  }
}
```

These states do not include the line that the gap at the end shows at
rest (see "Gap at the end").

### A button that adds at the end

When a button of your page already adds an item at the end of the list (an
“Add” button in a toolbar), the gap at the end does not need to show at
rest. Set `--InsertGap-rest` to `0` on it. It then shows only near the
pointer, as the other gaps:

```css
.MyItem > .InsertGap--after {
  --InsertGap-rest: 0;
}
```

### Drag and drop

The gaps work in a sortable list ([`SortableList`](https://react-ui.datocms.com/Lists/Dnd.md)). Give the `ref` of the
[`SortableItem`](https://react-ui.datocms.com/Lists/Dnd.md) to the item element, and render the gaps and the
`dropIndicator` as its direct children.

While the drop line of a drag is at the bottom of an item, the `after` gap
of that item hides the “+” and the line that it shows at rest, so the user
sees only one line. You write no rule for this. When your drop line is not
a direct child of the item of the gap, set `--InsertGap-rest: 0` on the gap
yourself while the drop line is there.

## Accessibility

- The gap is one button. Its accessible name is the `label`.
- The gap shows its “+”, its line and its tooltip when it has the keyboard
  focus. Enter and Space add the item, or open the menu.
- The label in the margin is not read a second time: the name of the button
  already says it.

