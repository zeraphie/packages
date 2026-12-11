/**
 * ─ The user agents to sniff ─
 *
 * A user agent string from each browser the sniffer tells apart, so the
 * example can read them as well as the browser it runs in.
 */

/** The browsers the example can read, by their user agent string; "" is the browser it runs in. */
export const AGENTS = [
  { label: "This browser", value: "" },
  {
    label: "Chrome",
    value:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  },
  {
    label: "Firefox",
    value: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  },
  {
    label: "Safari",
    value:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  },
  {
    label: "Opera",
    value:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 OPR/115.0.0.0",
  },
  {
    label: "Edge (EdgeHTML)",
    value:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.102 Safari/537.36 Edge/18.19045",
  },
  {
    label: "Internet Explorer 11",
    value: "Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko",
  },
] as const;

/** The names the example tests the browser's name against with `matchName`. */
export const NAMES = ["Chrome", "Firefox", "Safari", "Opera", "Edge", "IE"] as const;
