# That's a real page turner

`z-page-turner`

<!-- The prose is Izzy's. The headings are a proposal; the tables are facts. -->

## What it is

## Using it

## Options

| Option           | Starts at | What it is                                                          |
| ---------------- | --------- | ------------------------------------------------------------------- |
| `shape`          | `arc`     | `arc` or `peel`: how a leaf bends where the browser can bend one    |
| `duration`       | `760`     | A whole turn, in milliseconds                                       |
| `ease`           | `in-out`  | `in-out` or `out`                                                   |
| `bend`           | `0.9`     | How far the leaf bows, in radians at its most                       |
| `twist`          | `0.24`    | How far the dragged corner leads the rest of the leaf               |
| `turnOverPast`   | `0.5`     | How far a drag goes, 0 to 1, before coming back turns the leaf over |
| `cornerTint`     | `0.35`    | The tint over a corner that turns, 0 to 1                           |
| `shade`          | `0.45`    | How dark the leaf gets where it turns from the light, 0 to 1        |
| `shadow`         | `0.4`     | How dark the leaf's shadow is on the pages under it, 0 to 1         |
| `fanGap`         | `0.2`     | How long after one leaf the next lifts, as a share of a leaf's turn |
| `wheel`          | `false`   | Whether the wheel turns the book, after scrolling a page that can   |
| `leastPageWidth` | `360`     | The narrowest a page may be, in pixels; two lie open where two fit  |
| `mostPageWidth`  | `500`     | The widest a page may be, in pixels; the book stops widening there  |

## What each browser gets

| Browser                                 | The book is                         | A leaf                                    | Options it reads                           |
| --------------------------------------- | ----------------------------------- | ----------------------------------------- | ------------------------------------------ |
| Chrome 157 and later, by HTML-in-canvas | A WebGL mesh, its pages as textures | Bends as an arc or a peel, casts a shadow | All                                        |
| Every other browser                     | Its pages on CSS 3D hinges          | Turns flat                                | All but `shape`, `bend`, `twist`, `shadow` |
| Any browser asking for reduced motion   | As above                            | Does not turn: the pages change           | `wheel`, `leastPageWidth`, `mostPageWidth` |

- Which one a browser gets is tested by feature, not by version: `canDrawPages()`.
- A book says which it got: `data-zpt-view="mesh"` or `"hinge"`, and `data-zpt-pages="1"` or `"2"`.
