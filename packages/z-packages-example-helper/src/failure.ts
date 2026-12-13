/**
 * ─ An example that did not start ─
 *
 * When an example's start throws, its panel never appears, and a page
 * with nothing on it says nothing of why. So the page says so where the
 * panel would be: a short notice with the error's own words.
 */

import { KNOB_HOME } from "./home.js";

const NOTICE_CSS = `
  .failed {
    margin: 0;
    padding: 12px 14px;
    border: 1px solid #c2553f;
    background: #1b1f21;
    color: #eef3f6;
    font: 13px/1.5 system-ui, sans-serif;
  }
  .failed strong { display: block; color: #ff8a70; }
  .failed code { font: 12px/1.5 ui-monospace, monospace; overflow-wrap: anywhere; }
`;

/** What went wrong, in the error's own words: an error's message, or anything else as text. */
export function failureText(error: unknown): string {
  if (error instanceof Error) {
    return error.message === "" ? error.name : error.message;
  }
  return String(error);
}

/**
 * Says on the page that an example did not start, in the page's knob home if it has one, or
 * else at the end of the page.
 *
 * @returns What takes the notice away.
 */
export function showFailure(error: unknown): () => void {
  const element = document.createElement("div");
  element.setAttribute("data-knobs-failed", "");
  element.setAttribute("role", "alert");
  const style = document.createElement("style");
  style.textContent = NOTICE_CSS;
  const title = document.createElement("strong");
  title.textContent = "The example did not start";
  const words = document.createElement("code");
  words.textContent = failureText(error);
  const notice = document.createElement("p");
  notice.className = "failed";
  notice.append(title, words);
  element.attachShadow({ mode: "open" }).append(style, notice);
  (document.querySelector(`[${KNOB_HOME}]`) ?? document.body).append(element);
  return () => element.remove();
}
