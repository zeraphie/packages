/**
 * ─ In a Lit element ─
 *
 * The cameras used the way an app's own element would: the view is in
 * the element's shadow root, and the element owns the cameras. Once it
 * has drawn it writes them to the worlds, listens to the view and looks
 * after it, with the knob panel above; it takes all of it down when it
 * leaves the page.
 */

import { LitElement, html, unsafeCSS } from "lit";
import { customElement, query } from "lit/decorators.js";
import { startDemo } from "../shared/demo.js";
import { markBare } from "../shared/knobs.js";
import pageCss from "../shared/page.css?inline";
import { depthScene, flatScene } from "../shared/scene.js";
// #region snippet
import {
  browserClock,
  Camera,
  DepthCamera,
  listenTo,
  lookAfter,
  writeToElement,
  writeToLayer,
  writeToSvg,
} from "../../src/index.js";

// #endregion

/**
 * A canvas in a Lit element, moved by the package's cameras, with the knob panel above it.
 *
 * @cssproperty --example-view - The view's ground.
 * @cssproperty --example-line - The view's edge.
 * @cssproperty --example-box - A box of the flat world.
 * @cssproperty --example-edge - A box's edge.
 * @cssproperty --example-mark - The edge of a box the buttons go to.
 */
// #region snippet
@customElement("zic-example-canvas")
export class ExampleCanvas extends LitElement {
  @query("#view") private view!: HTMLElement;
  private readonly clock = browserClock();
  private readonly camera = new Camera(this.clock);
  private readonly deepCamera = new DepthCamera(this.clock);
  private stops: (() => void)[] = [];

  // #endregion
  // The same canvas styles as the other examples, taken into the shadow root.
  static override styles = unsafeCSS(pageCss);

  @query(".knobs") private knobs!: HTMLElement;

  // #region snippet
  override firstUpdated(): void {
    this.start();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Put back on the page after it was taken off: started again.
    if (this.hasUpdated) {
      this.start();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    for (const stop of this.stops.splice(0).reverse()) {
      stop();
    }
  }

  private start(): void {
    const { view, camera, deepCamera } = this;
    // #endregion
    const flat = flatScene(view);
    const deep = depthScene(view);
    const size = () => ({ width: view.clientWidth, height: view.clientHeight });
    const demo = startDemo(view, this.knobs, camera, deepCamera);
    // #region snippet
    // Each camera is written to whatever holds its world, the view is listened to for the
    // camera on show, and each camera's view is looked after as it opens and changes size.
    let stopListening = listenTo(view, demo.shown(), demo.listening);
    this.stops = [
      writeToElement(camera, flat.world),
      writeToSvg(camera, flat.group),
      ...deep.layers.map(({ depth, element }) =>
        writeToLayer(deepCamera, element, { depth, view: size, nearest: 0.05 })
      ),
      lookAfter(view, camera, demo.looking),
      lookAfter(view, deepCamera),
      () => stopListening(),
      // #endregion
      demo.stop,
      flat.remove,
      deep.remove,
      // #region snippet
    ];
    // #endregion
    demo.onShown(() => {
      stopListening();
      stopListening = listenTo(view, demo.shown(), demo.listening);
    });
    // #region snippet
  }

  override render() {
    return html`<div class="demo">
      <div class="knobs"></div>
      <div class="view" id="view"></div>
    </div>`;
  }
}
// #endregion

markBare();
