# That's a real page turner

`z-page-turner`

## What it is

The package is built to provide an easy to use page turning animation to web projects. It converts a wrapper and its direct children into a book, pages and leaves (a sheet of a book with a page on its front and back), utilising Chrome's HTML-in-Canvas in order to make a mesh that bends in a smooth animation (other browsers fall back on a hinge animation with stiff pages). It's library agnostic, attaching to an element and is freely controllable outside the book as well.

![A book lying open, one leaf part way through its turn and bending](./docs/turning.png)

## Using it

```html
<div id="book">
  <section class="page">One</section>
  <section class="page">Two</section>
  <section class="page">Three</section>
  <section class="page">Four</section>
</div>
```

```css
#book {
  height: 600px;
  margin-inline: auto;
}

.page {
  overflow: auto;
  background: white;
}
```

```ts
import { PageTurner } from "z-page-turner";

const turner = new PageTurner({
  pages: ".page",
  turnAnimation: {
    shape: "peel",
  },
});

const book = document.querySelector<HTMLElement>("#book");

if (book !== null) {
  turner.attach(book);
  turner.turn("next");
}
```

- The book: any element; its direct children are the pages, in order.
- The book's height: its own to set. A page is the book's height, and scrolls inside itself when it is longer.
- The book's width: from the element it sits in, up to two pages of `pageWidth.max`.
- `pages`: optional; every child is a page without it.

## Config

Given to `new PageTurner(config)`, and changed with `set` and `unset`.

| Key                      | Defaults    | Description                                                         |
| ------------------------ | ----------- | ------------------------------------------------------------------- |
| `pages`                  | every child | A selector for which of the book's children are pages               |
| `openAt`                 | `0`         | The page the book opens at, from 0; read once on `attach` only      |
| `turnAnimation.shape`    | `arc`       | `arc` or `peel`: how a leaf bends where the browser can bend one    |
| `turnAnimation.duration` | `760`       | A whole turn, in milliseconds                                       |
| `turnAnimation.ease`     | `in-out`    | `in-out` or `out`                                                   |
| `turnAnimation.bend`     | `0.9`       | How far the leaf bows, in radians at its most                       |
| `turnAnimation.twist`    | `0.24`      | How far the dragged corner leads the rest of the leaf               |
| `turnAnimation.shade`    | `0.45`      | How dark the leaf gets where it turns from the light, 0 to 1        |
| `turnAnimation.shadow`   | `0.4`       | How dark the leaf's shadow is on the pages under it, 0 to 1         |
| `turnAnimation.fanGap`   | `0.2`       | How long after one leaf the next lifts, as a share of a leaf's turn |
| `pageWidth.min`          | `360`       | The narrowest a page may be, in pixels; two lie open where two fit  |
| `pageWidth.max`          | `500`       | The widest a page may be, in pixels; the book stops widening there  |
| `turnOverPast`           | `0.5`       | How far a drag goes, 0 to 1, before coming back turns the leaf over |
| `flickSpeed`             | `0.4`       | How fast a leaf let go short of halfway must go on, in px per ms    |
| `cornerTint`             | `0.35`      | The tint over a corner that turns, 0 to 1                           |
| `wheel`                  | `false`     | Whether the wheel turns the book, after scrolling a page that can   |

## Static

| Static                         | Description                               |
| ------------------------------ | ----------------------------------------- |
| `PageTurner.defaults`          | The options a page turner starts with     |
| `PageTurner.canDrawPages()`    | Whether this browser can bend a leaf      |
| `PageTurner.isMotionReduced()` | Whether this browser asks for less motion |

## Methods

| Method                 | Description                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| `attach(book)`         | Makes an element the book, and its children the pages                                      |
| `detach()`             | Lets go of the book: its pages are its children again                                      |
| `set(key, value)`      | Sets one key of the config; a group takes only what is named; `null` puts back the default |
| `unset(key)`           | Puts one key of the config back to the default                                             |
| `turnOnKeydown(event)` | Triggers a turn from outside the book from a keydown event; nothing with no book attached  |

## With a book attached

Each of these throws before `attach`.

| Member            | Description                                                                   |
| ----------------- | ----------------------------------------------------------------------------- |
| `turn(to, count)` | Turns to `"next"`, `"previous"`, `"first"`, `"last"`, or a page by its number |
| `currentPage`     | The pages lying open, from 0: `[4, 5]`, or `[4]`                              |
| `totalPages`      | How many pages the book has                                                   |
| `pagesPerView`    | How many pages lie open at once: `2` or `1`                                   |
| `view`            | How this book is drawn: `"mesh"` or `"hinge"`                                 |

## Events

Sent from the book; each bubbles and crosses shadow roots.

| Event            | When                    | Carries                                     |
| ---------------- | ----------------------- | ------------------------------------------- |
| `zpt-turn-start` | A leaf begins to turn   | `{ from, to, totalPages, pagesPerView }`    |
| `zpt-turn-end`   | A leaf comes to rest    | `{ from, to, totalPages, pagesPerView }`    |
| `zpt-layout`     | The book changes layout | `{ currentPage, totalPages, pagesPerView }` |

- A corner let go that falls back: `zpt-turn-end` carries `to` equal to `from`.
- A turn dropped part way, by `zpt-layout` or `detach`: it ends where it began.
- Reduced motion: the start and the end are sent back to back.

## Keys

The following keys are used to turn pages when the book has focus, use `turnOnKeydown` to use the keys while the book doesn't have focus.

| Key                              | Turns             |
| -------------------------------- | ----------------- |
| Right arrow, Page Down, Space    | Forward           |
| Left arrow, Page Up, Shift+Space | Back              |
| Home                             | To the first page |
| End                              | To the last page  |

## Styling

| Custom property      | Defaults           | Description                                                       |
| -------------------- | ------------------ | ----------------------------------------------------------------- |
| `--zpt-perspective`  | `2400px`           | The eye's distance from the book                                  |
| `--zpt-shade-colour` | `rgb(40 25 10)`    | The shade on a turning leaf                                       |
| `--zpt-tint-colour`  | `rgb(122 74 34)`   | The tint over a corner that turns                                 |
| `--zpt-paper`        | `rgb(240 234 220)` | A side with no page: a leaf's back on one page, an odd book's end |

| Attribute on the book | Values            |
| --------------------- | ----------------- |
| `data-zpt-view`       | `mesh` or `hinge` |
| `data-zpt-pages`      | `1` or `2`        |

## What each browser gets

| Browser                                 | The book is                         | A leaf                                    | Config it reads                                                 |
| --------------------------------------- | ----------------------------------- | ----------------------------------------- | --------------------------------------------------------------- |
| Chrome 157 and later, by HTML-in-canvas | A WebGL mesh, its pages as textures | Bends as an arc or a peel, casts a shadow | All                                                             |
| Every other browser                     | Its pages on CSS 3D hinges          | Turns flat                                | All but `turnAnimation`'s `shape`, `bend`, `twist` and `shadow` |
| Any browser asking for reduced motion   | As above                            | Does not turn: the pages change           | `pages`, `openAt`, `pageWidth`, `wheel`                         |

- Which one a browser gets is tested by feature, not by version: `PageTurner.canDrawPages()`.
