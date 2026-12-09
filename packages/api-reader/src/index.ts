/**
 * ─ API reader ─
 *
 * Reads a package's API from its source and its JSDoc, for the explorer's
 * docs pages: what each exported name is and says, an object type's table,
 * a class's members and the events it sends.
 */

export { eventsOf, type ApiEvent } from "./events.js";
export { classMembers, type ClassMembers } from "./members.js";
export {
  ApiNameError,
  exportNamed,
  type ApiExport,
  type ApiExportKind,
  type ApiField,
  type ApiMember,
  type ApiMemberKind,
  type ApiModel,
  type ApiParam,
  type ApiSignature,
  type ApiTag,
} from "./model.js";
export { readApi } from "./read.js";
export { typeTable, type TableRow } from "./table.js";
