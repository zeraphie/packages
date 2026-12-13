/**
 * ─ z-infinite-canvas ─
 *
 * One pan and zoom camera for a canvas without edges, whatever draws
 * it. This is the package's face: every name it offers is exported
 * from here.
 */

export { Camera, type CameraListener, type CameraOptions, type ScrollOptions } from "./camera.js";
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
  coasted,
  coastFrom,
  type Coast,
  type Coasted,
  type CoastOptions,
  type FrictionCoast,
  type SpringCoast,
} from "./coast.js";
export { damped, dampedToward, hasArrived, type Damped } from "./damp.js";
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
export { DepthCamera, type DepthCameraListener, type DepthCameraOptions } from "./depth-camera.js";
export {
  bringIntoView,
  centredOn,
  fitToRect,
  visibleRect,
  type FitLocation,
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
  type GlideInterpolation,
} from "./glide.js";
export { PointerTrail, type TrailOptions } from "./trail.js";
export { pinchAs, pinchStep, type PinchMode, type PinchStep } from "./pinch.js";
export { keyIntent, type KeyInput, type KeyIntent, type KeyOptions } from "./keys.js";
export {
  browserClock,
  listenTo,
  type ClaimedPress,
  type DragEnds,
  type ListenConfig,
  type PressDetail,
} from "./listen.js";
export {
  hasDragged,
  isDoubleTap,
  isTap,
  pansWith,
  takesPress,
  tapToHold,
  CONTROLS,
  type ControlPresses,
  type DragClick,
  type PanButtons,
  type PointerHold,
  type PressInput,
  type PressOptions,
  type Tap,
} from "./press.js";
export {
  wheelDeltaToPixels,
  wheelIntent,
  wheelZoomFactor,
  type WheelInput,
  type WheelIntent,
  type WheelMode,
  type WheelOptions,
} from "./wheel.js";
export type { CameraClock } from "./motion.js";
export { cssTransform, layerCamera, svgTransform } from "./transform.js";
export { cellOf, splitByCell, withinCell, type CellSplit } from "./cells.js";
export {
  writeTo,
  writeToElement,
  writeToLayer,
  writeToSvg,
  type LayerOptions,
  type TargetOptions,
} from "./targets.js";
export { isOutOfView, KeptViews, resized, type ResizeKeeps, type ViewStore } from "./views.js";
export { lookAfter, type LookAfterConfig } from "./look-after.js";
