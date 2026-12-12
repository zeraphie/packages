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
export type { Point, ViewSize } from "./geometry.js";
