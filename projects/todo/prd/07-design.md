# Design

`Assumption:` the user asked us to pick the look.

## Idea
In this app a todo cannot be finished until its parts are. The interface makes that rule visible; everything else stays quiet.

**Memorable element: the completion ring.** Each todo starts with a ring split into one segment per subtask. Ticking a subtask fills its segment. When the last one fills, the ring closes and becomes the button that marks the todo done. A todo without subtasks has a plain, ready ring. Above 12 subtasks the ring becomes one continuous arc.

## Colour
| Name | Light | Dark | Use |
|---|---|---|---|
| Page | `#FFFFFF` | `#10211E` | background |
| Mist | `#E8F1EE` | `#1A312C` | detail panel, selected row |
| Ink | `#17302B` | `#E6F0ED` | text |
| Moss | `#4C655F` | `#9DB5AE` | secondary text |
| Spruce | `#12544A` | `#6CC7B2` | main button, filled ring, focus |
| Marigold | `#F2B33D` | `#F2B33D` | in-progress fill, always under dark text |
| Brick | `#B02A1D` | `#FF9A8B` | errors, delete, overdue dates |
| Edge | `#6F8A83` | `#64827A` | input and ring outlines |

Text on main buttons is `#FFFFFF` in light and `#10211E` in dark. Text on marigold is `#17302B` in light and `#10211E` in dark. These text pairs measure at least 5.4:1, and Edge at least 3.7:1 on the page. The theme follows the system setting.

Status and priority are always written as words, never shown by colour alone.

## Type
Schibsted Grotesk for everything, bundled with the app so a build needs no font service. Numbers in dates and counts use tabular figures.

| Role | Size / line | Weight |
|---|---|---|
| Page title | 28 / 34 | 700 |
| Todo title in detail | 22 / 28 | 650 |
| Row title, body, inputs | 16 / 24 | 500 for row titles, 400 otherwise |
| Secondary text | 14 / 20 | 400 |

## Space and shape
- 4px base; steps of 4, 8, 12, 16, 24, 40.
- Radius: 6px on inputs and buttons, 12px on dialogs, none on rows. The ring is the only circle.
- Rows are separated by space, not boxed in cards. Shadow only on dialogs and menus.

## Layout
Left-aligned. The list is the page; the selected todo opens beside it.

```
Desktop
+-----------------------------------+---------------------------+
| Todos                  Categories | (ring) Prepare demo       |
| [ Add a todo              ] [Add] | Status  Priority          |
|                                   | Due     Category          |
| (ring) Prepare demo               | Description               |
|        High, due 31 Dec           |                           |
| (ring) Book venue                 | Subtasks, 1 left          |
|        In progress, 2 of 3 done   | [x] Draft slides          |
|                                   | [ ] Rehearse              |
+-----------------------------------+---------------------------+

Phone: the list fills the screen; a todo opens over it with a Back button.
```

## Motion
- A ring segment fills in 180ms when a subtask is ticked; the ring closes in 240ms when the last one is.
- Dialogs and the phone detail view open in 200ms.
- Nothing moves on page load. With reduced motion, changes are instant.

## Words
Plain verbs in sentence case. A button keeps its name through the flow: "Add todo", "Delete todo".
- Empty list: "No todos yet. Add your first one above."
- Open subtasks: "Finish 2 more subtasks to mark this done."
- Done todo: "Move this out of done to add or reopen subtasks."
- Load failure: "Couldn't load your todos. Check that the app is running, then try again."
