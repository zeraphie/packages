import { expect, test } from "bun:test";

import { opensInPopup, queryOf, shareUrl, type SocialLinksParams } from "../src/params.js";
import { startingServices } from "../src/services.js";

const PARAMS: SocialLinksParams = {
  url: "https://example.com/a page?x=1",
  title: "A title & more",
  text: "Some text",
  telephone: "01234567890",
  email: "someone@example.com",
};

test("writes an object as a query, each value encoded", () => {
  expect(queryOf({ a: "1", b: "x y&z" })).toBe("?a=1&b=x%20y%26z");
});

test("writes no query for nothing", () => {
  expect(queryOf({})).toBe("");
});

test("shares to each site with what it asks for", () => {
  const services = startingServices();
  const url = encodeURIComponent(PARAMS.url);
  expect(shareUrl(services.facebook, PARAMS)).toBe(
    `https://facebook.com/sharer/sharer.php?u=${url}`
  );
  expect(shareUrl(services.twitter, PARAMS)).toBe(
    `https://twitter.com/intent/tweet/?text=Some%20text&url=${url}`
  );
  expect(shareUrl(services.linkedin, PARAMS)).toBe(
    `https://www.linkedin.com/shareArticle?mini=true&url=${url}&title=A%20title%20%26%20more`
  );
  expect(shareUrl(services.gplus, PARAMS)).toBe(`https://plus.google.com/share?url=${url}`);
});

test("writes to the email address and rings the number", () => {
  const services = startingServices();
  expect(shareUrl(services.email, PARAMS)).toBe("mailto:someone@example.com");
  expect(shareUrl(services.telephone, PARAMS)).toBe("tel:01234567890");
  expect(shareUrl(services.print, PARAMS)).toBe("#");
});

test("opens every service but print, email and telephone in a popup", () => {
  const services = startingServices();
  const popped = Object.values(services)
    .filter(opensInPopup)
    .map((service) => service.name);
  expect(popped).toEqual(["facebook", "twitter", "linkedin", "gplus"]);
});
