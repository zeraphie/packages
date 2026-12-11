/**
 * ─ The services ─
 *
 * The places a page can be shared to, each with where its link goes, what
 * it asks to be told, and whether it is drawn at first and where.
 */

import type { SocialLinksParams } from "./params.js";

/** The services a page can be shared to, by the name each one's link is given as its class. */
export type SocialLinksServiceName =
  | "facebook"
  | "twitter"
  | "linkedin"
  | "gplus"
  | "print"
  | "email"
  | "telephone";

/** One service: where its link goes, and whether and where it is drawn. */
export interface SocialLinksService {
  /** The service's name, given to its link as its class. */
  readonly name: SocialLinksServiceName;
  /** Whether the service's link is drawn. Set it before `renderLinks`. */
  enabled: boolean;
  /** Where the service's link is drawn among the others: lowest first. Set it before `renderLinks`. */
  order: number;
  /** Where the link goes, before what it asks is added. */
  readonly baseUrl: string;
  /** What the link asks the service, as its query, from what is being shared. */
  readonly shareParams: (params: SocialLinksParams) => Readonly<Record<string, string>>;
}

/** The services, each as it starts: enabled and ordered as in 2.0. */
export function startingServices(): Record<SocialLinksServiceName, SocialLinksService> {
  return {
    facebook: {
      name: "facebook",
      enabled: true,
      order: 0,
      baseUrl: "https://facebook.com/sharer/sharer.php",
      shareParams: (params) => ({ u: params.url }),
    },
    twitter: {
      name: "twitter",
      enabled: true,
      order: 10,
      baseUrl: "https://twitter.com/intent/tweet/",
      shareParams: (params) => ({ text: params.text, url: params.url }),
    },
    linkedin: {
      name: "linkedin",
      enabled: true,
      order: 20,
      baseUrl: "https://www.linkedin.com/shareArticle",
      shareParams: (params) => ({ mini: "true", url: params.url, title: params.title }),
    },
    gplus: {
      name: "gplus",
      enabled: true,
      order: 30,
      baseUrl: "https://plus.google.com/share",
      shareParams: (params) => ({ url: params.url }),
    },
    print: {
      name: "print",
      enabled: false,
      order: 50,
      baseUrl: "#",
      shareParams: () => ({}),
    },
    email: {
      name: "email",
      enabled: false,
      order: 60,
      baseUrl: "mailto:",
      shareParams: () => ({}),
    },
    telephone: {
      name: "telephone",
      enabled: false,
      order: 70,
      baseUrl: "tel:",
      shareParams: () => ({}),
    },
  };
}

/** The enabled services, in the order they are drawn: lowest `order` first, ties as listed. */
export function servicesToDraw(
  services: Readonly<Record<SocialLinksServiceName, SocialLinksService>>
): SocialLinksService[] {
  return Object.values(services)
    .filter((service) => service.enabled)
    .sort((a, b) => a.order - b.order);
}
