/**
 * ─ A class's members ─
 *
 * A class's members sorted the way a docs page lists them, private ones
 * kept and flagged, each group in the order the source writes it.
 */

import { exportNamed, type ApiMember, type ApiModel } from "./model.js";

/** A class's members, by what a docs page lists them under. */
export interface ClassMembers {
  readonly statics: readonly ApiMember[];
  readonly constructors: readonly ApiMember[];
  readonly getters: readonly ApiMember[];
  readonly methods: readonly ApiMember[];
  readonly properties: readonly ApiMember[];
}

/**
 * The members of an exported class, statics apart; a setter goes with the getters.
 *
 * @throws {ApiNameError} When the entry point exports no such name, or it is not a class.
 */
export function classMembers(model: ApiModel, name: string): ClassMembers {
  const { members } = exportNamed(model, name, ["class"]);
  const instance = members.filter((member) => !member.isStatic);
  const of = (...kinds: readonly ApiMember["kind"][]): ApiMember[] =>
    instance.filter((member) => kinds.includes(member.kind));
  return {
    statics: members.filter((member) => member.isStatic),
    constructors: of("constructor"),
    getters: of("getter", "setter"),
    methods: of("method"),
    properties: of("property"),
  };
}
