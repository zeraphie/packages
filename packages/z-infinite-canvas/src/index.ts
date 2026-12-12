/**
 * ─ z-infinite-canvas ─
 *
 * One pan and zoom camera for a canvas without edges, whatever draws
 * it. This is the package's face: every name it offers is exported
 * from here.
 */

export {
  clampZoom,
  pan,
  screenToWorld,
  UNLIMITED_ZOOM,
  worldToScreen,
  zoomAbout,
  type CameraState,
  type ZoomLimits,
} from "./camera-math.js";
export {
  clampTravel,
  layerToScreen,
  panDepth,
  scaleAt,
  screenToLayer,
  travelForZoom,
  travelToward,
  type DepthState,
} from "./depth-math.js";
export {
  bringIntoView,
  centredOn,
  fitToRect,
  visibleRect,
  type FitOptions,
  type IntoViewOptions,
} from "./fit.js";
export type { Insets, Point, ViewSize, WorldRect } from "./geometry.js";
export {
  between,
  eased,
  glide,
  glideAt,
  type Ease,
  type Frame,
  type Glidable,
  type GlideOptions,
  type GlidePath,
} from "./glide.js";
