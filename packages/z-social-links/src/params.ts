/**
 * ─ What is shared ─
 *
 * The page a link shares, what it is called and says, and where to write
 * or ring; and how a link for one service is made from them.
 */

import type { SocialLinksService } from "./services.js";

/** What a user of the social links sets: what is shared, and where to write or ring. */
export interface SocialLinksOptions {
  /**
   * The address shared.
   *
   * @default window.location.href
   */
  readonly url?: string;
  /**
   * What the page is called, where a service asks for it.
   *
   * @default the page's first h1, or else its title, cut to 140 characters
   */
  readonly title?: string;
  /**
   * What the page says, where a service asks for it.
   *
   * @default the page's first paragraph, cut to 140 characters
   */
  readonly text?: string;
  /** The number the telephone link rings. */
  readonly telephone?: string | null;
  /** The address the email link writes to. */
  readonly email?: string | null;
}

/** What the links are made from, once the options' gaps are filled from the page. */
export interface SocialLinksParams {
  readonly url: string;
  readonly title: string;
  readonly text: string;
  readonly telephone: string | null;
  readonly email: string | null;
}

/** An object's entries as a query: `?` and each key and its encoded value, joined by `&`; empty for none. */
export function queryOf(params: Readonly<Record<string, string>>): string {
  const pairs = Object.entries(params).map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  return pairs.length === 0 ? "" : `?${pairs.join("&")}`;
}

/** Where a service's link goes: email and telephone take their address, every other its query. */
export function shareUrl(service: SocialLinksService, params: SocialLinksParams): string {
  switch (service.name) {
    case "email":
      return `${service.baseUrl}${params.email ?? ""}`;
    case "telephone":
      return `${service.baseUrl}${params.telephone ?? ""}`;
    default:
      return `${service.baseUrl}${queryOf(service.shareParams(params))}`;
  }
}

/** Whether a service's link opens in a popup: every one but print, email and telephone. */
export function opensInPopup(service: SocialLinksService): boolean {
  return !["print", "email", "telephone"].includes(service.name);
}
