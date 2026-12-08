/**
 * ─ The React example's entry ─
 *
 * Draws the README book into the page, under StrictMode, whose double
 * mount checks that the page turner lets go of the book cleanly.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ReadmeBook } from "./ReadmeBook.js";

const root = document.querySelector("#root");
if (root === null) {
  throw new Error("The React example has no #root to draw into.");
}
createRoot(root).render(
  <StrictMode>
    <ReadmeBook />
  </StrictMode>
);
