/**
 * ─ The example helper ─
 *
 * What every example in the repo is run through: an example hands its start
 * to runExample, and a page that runs examples itself, as the explorer does,
 * offers a host for them. A start that throws is said on the page. An
 * example holds its settings in the store exampleStore hands it.
 */

export { KNOB_HOME } from "./home.js";
export { offerExampleHost, runExample, type ExampleHost, type ExampleStart } from "./run.js";
export { showFailure } from "./failure.js";
export {
  createExampleStore,
  exampleStore,
  offerExampleStore,
  type ExampleDraft,
  type ExampleSlice,
  type ExampleStore,
} from "./store.js";
