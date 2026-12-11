/**
 * ─ In a React component ─
 *
 * The sniffer used the way an app's own component would: it reads the
 * user agent the knob picks and draws what it read, with the knob panel
 * above it, taken down when the component unmounts.
 */

import { useEffect, useRef, useState } from "react";
import { startDemo } from "../shared/demo.js";
import { readingOf } from "../shared/reading.js";
// #region snippet
import { BrowserSniffer } from "../../src/index.js";

// #endregion

/** What the sniffer reads, with the knob panel above it. */
export function SniffReading() {
  const knobs = useRef<HTMLDivElement>(null);
  // #region snippet
  const [sniffer, setSniffer] = useState(() => new BrowserSniffer());
  // #endregion

  useEffect(() => {
    if (knobs.current === null) {
      return undefined;
    }
    return startDemo(knobs.current, (userAgent) => {
      // #region snippet
      setSniffer(new BrowserSniffer(userAgent));
      // #endregion
    });
  }, []);

  const reading = readingOf(sniffer);
  return (
    <>
      <div className="knobs" ref={knobs} />
      <section className="reading">
        <dl>
          <dt>browser</dt>
          <dd>{reading.browser}</dd>
          <dt>name</dt>
          <dd>{reading.name}</dd>
          <dt>version</dt>
          <dd>{reading.version}</dd>
        </dl>
        <ul>
          {reading.names.map(({ name, isMatched }) => (
            <li key={name} data-matched={isMatched ? "" : undefined}>
              {name}
            </li>
          ))}
        </ul>
        <p className="agent">{reading.userAgent}</p>
      </section>
    </>
  );
}
