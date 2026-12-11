import { expect, test } from "bun:test";

import { servicesToDraw, startingServices } from "../src/services.js";

const names = (services: ReturnType<typeof servicesToDraw>): string[] =>
  services.map((service) => service.name);

test("draws the four sites at first, in their order", () => {
  expect(names(servicesToDraw(startingServices()))).toEqual([
    "facebook",
    "twitter",
    "linkedin",
    "gplus",
  ]);
});

test("draws what is enabled, lowest order first", () => {
  const services = startingServices();
  services.email.enabled = true;
  services.gplus.enabled = false;
  services.facebook.order = 65;
  expect(names(servicesToDraw(services))).toEqual(["twitter", "linkedin", "email", "facebook"]);
});

test("gives each set of links services of its own", () => {
  const first = startingServices();
  first.twitter.enabled = false;
  expect(startingServices().twitter.enabled).toBe(true);
});
