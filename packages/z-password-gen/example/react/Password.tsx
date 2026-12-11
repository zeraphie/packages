/**
 * ─ A password, in React ─
 *
 * The password generator used from React: the component makes a
 * generator once, and in an effect, once its output is on the page,
 * shows a password there and the knob panel above it, taking the panel
 * down in the cleanup.
 */

import { useLayoutEffect, useRef, useState, type ReactElement } from "react";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
// #region snippet
import PasswordGen from "../../src/index.js";

// #endregion

/** A password in a React component, with the knob panel above it. */
export function Password(): ReactElement {
  const knobs = useRef<HTMLDivElement>(null);
  const [isBare] = useState(markBare);
  // #region snippet
  const [generator] = useState(() => new PasswordGen().setLength(16).generateKeyspace("luns"));
  const output = useRef<HTMLOutputElement>(null);

  useLayoutEffect(() => {
    const element = output.current;
    if (element === null) {
      return undefined;
    }
    element.textContent = generator.password;
    // #endregion
    return startDemo(generator, element, knobs.current ?? document.body);
    // #region snippet
  }, [generator]);
  // #endregion

  return (
    <div className="demo" data-bare={isBare || undefined}>
      <div className="knobs" ref={knobs} />
      <output className="password" ref={output} aria-live="polite" />
    </div>
  );
}
