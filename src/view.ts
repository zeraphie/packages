import type { Turn } from "./leaves.js";
import type { PageTurnerOptions } from "./options.js";

/** How a book stands at a moment, for whatever draws it. */
export interface Pose {
  /** The spread lying open, or the one a turn under way left from. */
  readonly spread: number;
  readonly turn: Turn | undefined;
  /** The shape a bending leaf holds, 0 a turn forward's to 1 its mirror, a turn back's. */
  readonly mirror: number;
  /** Which end of the leaf's free edge leads: 1 the bottom, or the right on one page; -1 the other. */
  readonly lead: 1 | -1;
  readonly options: PageTurnerOptions;
}

/** How a book is drawn: as a mesh that bends, or on flat leaves that hinge. */
export type PageTurnerView = "mesh" | "hinge";

/** A way of drawing a book: its pages are moved into it when it is built. */
export interface BookView {
  /** Which way of drawing this is. */
  readonly kind: PageTurnerView;
  /** Draws the book as it stands. */
  pose(pose: Pose): void;
  /** Takes itself away and hands the pages back to the book, in order. */
  destroy(): void;
}
