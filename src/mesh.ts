/**
 * ─ The mesh ─
 *
 * A book drawn by WebGL, where the browser can draw live elements into
 * textures (HTML-in-canvas). The pages are the canvas's own children,
 * so they are still the real pages: they take typing and presses where
 * they lie flat, and whatever changes on them is drawn again. A page
 * at rest is a flat sheet; a turning leaf is the same sheet bent, with
 * a page on its front and its back.
 */

import { place } from "./dom.js";
import {
  OVER_THE_TOP,
  endsOnBlank,
  leafAngle,
  leafCount,
  leafPages,
  leafPose,
  type PageTurnerPagesPerView,
} from "./leaves.js";
import { FRAGMENT, VERTEX } from "./mesh-shaders.js";
import type { BookView, Pose } from "./view.js";

/** What HTML-in-canvas adds to a canvas, which the DOM's types do not have yet. */
interface DrawingCanvas extends HTMLCanvasElement {
  getElementImageDefaultSize(element: Element): { width: number; height: number };
  updateElementGeometry(element: Element, options: { canvasTransform: DOMMatrix }): void;
  clearElementGeometry(element: Element): void;
  requestPaint(): void;
}

/** What it adds to a WebGL context. */
type DrawingContext = (WebGLRenderingContext | WebGL2RenderingContext) & {
  texElementSubImage2D(target: number, level: number, x: number, y: number, element: Element): void;
};

/** How finely a sheet is cut, along it and across: enough to bend smoothly. */
const ALONG = 56;
const ACROSS = 32;

/** The paper a leaf's blank back takes when the book names none. */
const PAPER: readonly [number, number, number] = [240 / 255, 234 / 255, 220 / 255];

/** Whether this browser can draw live elements into WebGL textures. */
export function canDrawPages(): boolean {
  if (typeof WebGLRenderingContext === "undefined") {
    return false;
  }
  const probe = document.createElement("canvas");
  probe.setAttribute("content", "drawable");
  const isDrawing =
    (probe as { content?: string }).content === "drawable" || "layoutSubtree" in probe;
  const inTwo =
    typeof WebGL2RenderingContext !== "undefined" &&
    "texElementSubImage2D" in WebGL2RenderingContext.prototype;
  return isDrawing && (inTwo || "texElementSubImage2D" in WebGLRenderingContext.prototype);
}

/** A CSS colour as red, green and blue from 0 to 1; undefined when it is none. */
function colourOf(css: string): [number, number, number] | undefined {
  const pen = document.createElement("canvas").getContext("2d");
  if (css.trim() === "" || pen === null) {
    return undefined;
  }
  pen.fillStyle = css;
  pen.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = pen.getImageData(0, 0, 1, 1).data;
  return [red / 255, green / 255, blue / 255];
}

/**
 * Builds a book as a mesh inside it, and moves its pages into the canvas. Throws, with the book
 * untouched, when the browser gives no WebGL context or refuses the shaders.
 */
export function buildMesh(
  book: HTMLElement,
  pages: readonly HTMLElement[],
  perView: PageTurnerPagesPerView
): BookView {
  const canvas = document.createElement("canvas") as DrawingCanvas;
  const isTwo =
    typeof WebGL2RenderingContext !== "undefined" &&
    "texElementSubImage2D" in WebGL2RenderingContext.prototype;
  const made = canvas.getContext(isTwo ? "webgl2" : "webgl", {
    antialias: true,
  }) as DrawingContext | null;
  if (made === null) {
    throw new Error("The browser gave no WebGL context.");
  }
  const gl = made;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (shader === null) {
      throw new Error("The browser gave no shader.");
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`The mesh's shaders did not link: ${gl.getProgramInfoLog(program) ?? ""}`);
  }
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, `u_${name}`);
  const set = (name: string, ...values: number[]) => {
    if (values.length === 1) {
      gl.uniform1f(at(name), values[0] ?? 0);
    } else if (values.length === 2) {
      gl.uniform2f(at(name), values[0] ?? 0, values[1] ?? 0);
    } else {
      gl.uniform3f(at(name), values[0] ?? 0, values[1] ?? 0, values[2] ?? 0);
    }
  };

  // One sheet of points, cut fine enough to bend.
  const points: number[] = [];
  const corners: number[] = [];
  for (let across = 0; across <= ACROSS; across++) {
    for (let along = 0; along <= ALONG; along++) {
      points.push(along / ALONG, across / ACROSS);
    }
  }
  for (let across = 0; across < ACROSS; across++) {
    for (let along = 0; along < ALONG; along++) {
      const first = across * (ALONG + 1) + along;
      const next = first + ALONG + 1;
      corners.push(first, first + 1, next, first + 1, next + 1, next);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(corners), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, "a_at");
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);

  // The pages become the canvas's children, each in a sheet the size of a page.
  canvas.className = "zpt-canvas";
  canvas.setAttribute("content", "drawable");
  // The attribute's name before Chrome 157.
  canvas.setAttribute("layoutsubtree", "");
  book.dataset["zptPages"] = String(perView);
  book.dataset["zptView"] = "mesh";
  book.append(canvas);
  const sheets = pages.map((page) => {
    const sheet = document.createElement("div");
    sheet.className = "zpt-sheet";
    sheet.setAttribute("drawable", "");
    canvas.append(sheet);
    place(sheet, page);
    return sheet;
  });
  const paper = colourOf(getComputedStyle(book).getPropertyValue("--zpt-paper")) ?? PAPER;

  /** A texture of blank paper: what a page's is until the page is drawn into it. */
  const paperTexture = () => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([paper[0] * 255, paper[1] * 255, paper[2] * 255, 255])
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      isTwo ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return { texture, width: 1, height: 1, isDrawn: false };
  };
  const textures = sheets.map(paperTexture);
  // A book of an odd number of pages ends on a blank one: paper, numbered as the page after the
  // last.
  const hasBlank = endsOnBlank(pages.length, perView);
  if (hasBlank) {
    textures.push(paperTexture());
  }

  /** Draws a page into its texture as it now looks. */
  function upload(page: number): void {
    const held = textures[page];
    const sheet = sheets[page];
    if (held === undefined || sheet === undefined) {
      return;
    }
    const size = canvas.getElementImageDefaultSize(sheet);
    gl.bindTexture(gl.TEXTURE_2D, held.texture);
    if (held.width !== size.width || held.height !== size.height) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        size.width,
        size.height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );
      held.width = size.width;
      held.height = size.height;
    }
    gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sheet);
    if (isTwo) {
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    held.isDrawn = true;
  }

  // ── Where everything is ──
  // The canvas reaches past the book, since a lifted leaf does: furthest above it on one page,
  // where the leaf lies flat over the top edge on its way round.
  let width = 0;
  let height = 0;
  let side = 0;
  let above = 0;
  let below = 0;
  let eye = 2400;

  function measure(): void {
    width = book.clientWidth / perView;
    height = book.clientHeight;
    side = Math.ceil(width * (perView === 1 ? 0.3 : 0.1));
    above = Math.ceil(height * (perView === 1 ? 1.25 : 0.25));
    below = Math.ceil(height * 0.25);
    eye = Number.parseFloat(getComputedStyle(book).perspective) || 2400;
    const across = book.clientWidth + 2 * side;
    const down = height + above + below;
    const ratio = Math.max(1, window.devicePixelRatio || 1);
    canvas.style.left = `${-side}px`;
    canvas.style.top = `${-above}px`;
    canvas.style.width = `${across}px`;
    canvas.style.height = `${down}px`;
    // A sheet is a whole number of device pixels each way. A page half a pixel wide of that, as
    // half an odd width is, has an image a pixel larger than the size the canvas gives for it,
    // and the image then does not fit the texture made for it.
    const whole = (length: number) => Math.floor(length * ratio) / ratio;
    canvas.style.setProperty("--zpt-page-width", `${whole(width)}px`);
    canvas.style.setProperty("--zpt-page-height", `${whole(height)}px`);
    canvas.width = Math.round(across * ratio);
    canvas.height = Math.round(down * ratio);
  }

  let last: Pose | undefined;
  /** Which pages lie where a press can reach them: the last pose's flat ones, by their left edge. */
  let reachable = "";

  function sheet(kind: 0 | 1, front: number, back: number | undefined, left: number): void {
    const shown = textures[front];
    if (shown === undefined) {
      return;
    }
    set("kind", kind);
    set("left", left);
    set("hasBack", back === undefined ? 0 : 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shown.texture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, (textures[back ?? front] ?? shown).texture);
    gl.drawElements(gl.TRIANGLES, corners.length, gl.UNSIGNED_SHORT, 0);
  }

  function draw(): void {
    if (last === undefined) {
      return;
    }
    const { spread, turn, mirror, lead, options } = last;
    const leaves = leafCount(pages.length, perView);
    const poses = Array.from({ length: leaves }, (_, leaf) => ({
      leaf,
      ...leafPose(leaf, leaves, spread, turn, perView),
    }));
    // On each side the flat leaf nearest the open pages shows: its back on the left, its front on
    // the right. On one page there is no left: what is turned is behind the book.
    const onLeft = poses.findLast((pose) => pose.turned === 1);
    const onRight = poses.find((pose) => pose.turned === 0);
    const flat: { page: number; left: number }[] = [];
    const leftPage =
      perView === 2 && onLeft !== undefined
        ? leafPages(onLeft.leaf, pages.length, perView).back
        : undefined;
    const rightPage =
      onRight === undefined ? undefined : leafPages(onRight.leaf, pages.length, perView).front;
    if (leftPage !== undefined) {
      flat.push({ page: leftPage, left: 0 });
    }
    if (rightPage !== undefined) {
      flat.push({ page: rightPage, left: perView === 2 ? width : 0 });
    }

    // Tell the browser where the flat pages are, so presses and keys reach them; the rest are
    // out of reach until they lie flat again.
    const reach = flat.map(({ page, left }) => `${page}@${left}`).join(" ");
    if (reach !== reachable) {
      reachable = reach;
      sheets.forEach((element, page) => {
        const lies = flat.find((entry) => entry.page === page);
        if (lies === undefined) {
          canvas.clearElementGeometry(element);
        } else {
          canvas.updateElementGeometry(element, {
            canvasTransform: new DOMMatrix().translate(side + lies.left, above),
          });
        }
      });
    }

    // The leaves in the air, the lowest in the pile first.
    const inAir = poses
      .filter((pose) => pose.turned > 0 && pose.turned < 1)
      .sort((a, b) => a.depth - b.depth);
    // Two pages: the bend lasts the whole turn. One page: the bend takes the leaf over the top,
    // and from there it goes round behind the book flat.
    const bendOf = (turned: number) =>
      perView === 2 ? turned : Math.min(1, turned / OVER_THE_TOP);
    const behindOf = (turned: number) =>
      perView === 1 && turned > OVER_THE_TOP ? (leafAngle(turned, perView) * Math.PI) / 180 : 0;
    // The shadow on the flat pages is the topmost leaf's that is not behind the book.
    const casting = inAir.findLast((pose) => behindOf(pose.turned) === 0);
    const cast = casting === undefined ? 0 : bendOf(casting.turned);
    const span = perView === 2 ? width : height;
    const isPeel = options.turnAnimation.shape === "peel";

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1i(at("front"), 0);
    gl.uniform1i(at("back"), 1);
    set("axis", perView === 2 ? 0 : 1);
    set("page", width, height);
    set("canvas", book.clientWidth + 2 * side, height + above + below);
    set("book", side, above);
    set("foot", book.clientWidth / 2, height / 2);
    set("eye", eye);
    set("mirror", mirror);
    set("bend", options.turnAnimation.bend);
    set("twist", options.turnAnimation.twist);
    set("lead", lead);
    set("shape", isPeel ? 1 : 0);
    set("shade", options.turnAnimation.shade);
    set("shadow", casting === undefined ? 0 : options.turnAnimation.shadow);
    set("edge", span * Math.cos(Math.PI * cast));
    set("lift", span * Math.sin(Math.PI * cast) * (isPeel ? 0.3 : 0.9));
    set("paper", ...paper);
    for (const { page, left } of flat) {
      sheet(0, page, undefined, left);
    }
    // The blank lies on the right once the last leaf is the nearest there.
    if (hasBlank && onRight?.leaf === leaves - 1) {
      sheet(0, pages.length, undefined, width);
    }
    inAir.forEach((pose, rank) => {
      const { front, back } = leafPages(pose.leaf, pages.length, perView);
      if (front === undefined) {
        return;
      }
      set("turn", bendOf(pose.turned));
      set("behind", behindOf(pose.turned));
      // Each clear of the one under it, by the same hair that clears a leaf of its page.
      set("clear", 0.6 * (rank + 1));
      sheet(1, front, back, 0);
    });
  }

  const paint = (event: Event): void => {
    const changed = new Set((event as Event & { changedElements?: Element[] }).changedElements);
    sheets.forEach((element, page) => {
      if (changed.has(element) || textures[page]?.isDrawn === false) {
        upload(page);
      }
    });
    draw();
  };
  canvas.addEventListener("paint", paint);

  const resize = new ResizeObserver(() => {
    measure();
    reachable = "";
    draw();
  });
  resize.observe(book);
  measure();
  canvas.requestPaint();

  return {
    kind: "mesh",
    pose(pose) {
      last = pose;
      draw();
    },
    destroy() {
      resize.disconnect();
      canvas.removeEventListener("paint", paint);
      for (const page of pages) {
        place(book, page);
      }
      canvas.remove();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      delete book.dataset["zptPages"];
      delete book.dataset["zptView"];
    },
  };
}
