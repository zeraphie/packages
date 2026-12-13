# Catalogue: what exists, before you write

Written by `bun run catalogue` from the doc comments, never by hand.
Listed is what is shared: every name a file in another folder takes,
and every name in a folder that exists to be taken. Grouped by folder,
then file; a file's takers are the folders that take from it. Look
here first, then search the source, then write.

## src

**src/content.config.ts**
- Also: `collections`

## packages/api-reader

**packages/api-reader/example/shared/state/slices/api-reader.ts** (src/state)
- `ApiReaderSlice`: The reader example's slice of example state: the tags kept, and how one is kept or taken out.
- `createApiReaderSlice`: Makes the reader example's slice, starting with every kind of tag kept.

## packages/api-reader/src

**packages/api-reader/src/events.ts** (packages/api-reader)
- `ApiEvent`: One event a name sends.
- `eventsOf()`: The events an exported name sends, in the order its `@fires` tags list them.

**packages/api-reader/src/members.ts** (packages/api-reader)
- `ClassMembers`: A class's members, by what a docs page lists them under.
- `classMembers()`: The members of an exported class, statics apart; a setter goes with the getters.

**packages/api-reader/src/model.ts** (packages/api-reader)
- `ApiTag`: One tag of a doc comment: its name without the at sign, and its text.
- `ApiExportKind`: What kind of thing an exported name is.
- `ApiField`: One field of an object type, with the fields of its own object type when that is the package's.
- `ApiParam`: One parameter of a signature.
- `ApiSignature`: One way a function, method or constructor is called.
- `ApiMemberKind`: What kind of member of a class a member is; a field holding a function counts as a method.
- `ApiMember`: One member of a class, private ones included.
- `ApiExport`: One name a package's entry point exports.
- `ApiModel`: A package's API: every name its entry point exports.
- `ApiNameError`: Thrown when a page asks the model for a name it does not export, or for the wrong kind of name.
- `exportNamed()`: The export of that name, checked to be one of the kinds asked for.

**packages/api-reader/src/read.ts** (packages/api-reader)
- `readApi()`: Reads a package's API from its entry point: every name it exports, with its doc comment.

**packages/api-reader/src/table.ts** (packages/api-reader)
- `TableRow`: One row of a type's table.
- `typeTable()`: The table for an exported object type: a row per field, each group's own fields after it.

## packages/highlight/src

**packages/highlight/src/colour.ts** (packages/highlight)
- `CodeLanguage`: The languages code is coloured in: an example's entries and a docs page's code are TypeScript, with or without JSX, and data is JSON; any other code is shown as plain text.
- `codeLanguageOf()`: The language to colour a fenced code block in, from the name its fence gives: TypeScript for TypeScript or JavaScript, which its grammar reads too, TSX for TSX or JSX, and plain text for anything else.
- `ColouredCode`: A piece of code coloured for each of hexpunk's themes, as hp-code draws its lines.
- `colouredCode()`: Colours a piece of code in both of hexpunk's themes, as the lines hp-code draws: one line of HTML for each line of code, joined by newlines.

**packages/highlight/src/page.ts**
- `themedLines()`: The lines hp-code draws for a block, read from the block's own template for the theme it sits in; hand it to `HpCode.setHighlighter`.
- `colouredBlock()`: An hp-code block of code coloured ahead, built in the browser: its text, with a template of lines for each theme that `themedLines` reads.

## packages/knobs

**packages/knobs/example/shared/state/slices/knobs.ts** (src/state)
- `KnobsSlice`: The knobs example's slice of example state: the beacon's look, and how it is set.
- `createKnobsSlice`: Makes the knobs example's slice, at the look the beacon starts with.

## packages/knobs/src

**packages/knobs/src/applies.ts** (packages/knobs)
- `ShownKnob`: A knob as the panel shows it now: whether it is on show, and for a row of buttons, which of them are.
- `ShownGroup`: A group as the panel shows it now: whether it is on show, and each of its knobs.
- `appliesNow()`: Whether something has anything to do with the values held now; it has when it does not say.
- `heldBy()`: The values every knob of some groups holds: what is kept for it, or its first value where nothing is.
- `shownGroups()`: What a panel shows of its groups for the values held now: each group, knob and button that has something to do.

**packages/knobs/src/dom.ts**
- `make()`: Makes an element with a class, attributes and children: the one shape every part of the panel is built from.
- `chevron()`: A chevron drawn as a line, at a size and stroke; the panel turns it with CSS.

**packages/knobs/src/knob.ts** (packages/knobs)
- `KnobValue`: A value a knob holds and the panel keeps.
- `HeldValues`: The values a panel's knobs hold, by each knob's key.
- `Conditional`: What a group, a knob and a button each may say: when it has anything to do.
- `KnobAction`: One button of an action knob: its words, what it does, and whether it is the row's main one.
- `ActionKnob`: A row of up to four buttons; hidden while none of its buttons has anything to do.
- `KnobOption`: One option of a choice knob: its words, the value it stands for, and a picture to show in place of the words.
- `ChoiceKnob`: One of two to four options as a segmented row, or more as a select.
- `NumberKnob`: A number on a slider, with a field beside it to type it in.
- `ToggleKnob`: A switch, on or off.
- `ReadoutKnob`: A value the example reports, read again after every knob and every heard event.
- `LogKnob`: The events the panel listens for on the example, newest first, with Clear.
- `ValueKnob`: A knob that holds a value the panel keeps.
- `Knob`: Any of the six kinds of knob.
- `KnobGroup`: A titled group of knobs, which folds away and shows its values when shut; hidden while none of its knobs has anything to do.
- `knobNameSlot()`: The slot a value knob's name is drawn in.
- `holdsValue()`: Whether a knob holds a value the panel keeps.
- `checkGroups()`: Checks a panel's groups before it is drawn, so a mistake shows where the knobs are written.

**packages/knobs/src/number.ts** (packages/knobs)
- `NumberRange`: The range and step a number knob keeps its value to.
- `decimalsOf()`: How many decimals a step has: 0.02 has two, 20 has none.
- `withinRange()`: A number brought into a range and onto its step, counted from the range's least.
- `readNumber()`: The number typed in a knob's field, in its range and on its step; null when it holds no number, so the field goes back to the value it had.
- `numberText()`: A number as a knob shows it, with as many decimals as its step: 0.2 on a step of 0.02 is "0.20".
- `fillOf()`: How much of a range a value covers, as a percentage from 0 to 100, for the slider's fill.

**packages/knobs/src/panel.ts**
- `KnobPanelConfig`: What a knob panel is made with.
- `KnobPanel`: A panel of knobs for one package, drawn from its groups.

**packages/knobs/src/rows.ts**
- `ValueRow`: A knob's row as drawn, with how to show it a value again, and how to read again what it says beside its name.
- `SetValue`: What a row hands a new value to.
- `drawAction()`: A row of buttons, the main one filled.
- `drawChoice()`: A segmented row of options, or a select past four.
- `drawNumber()`: A slider and a field to type the number in, each showing what the other sets.
- `drawToggle()`: A switch, its name filling the row.
- `drawReadouts()`: Readouts side by side in one list, each one's own two elements, and how to read them again.
- `LogRow`: A drawn log: its element, how many lines it holds, and how to stop it listening.
- `drawLog()`: A log of the events heard on the example, newest first, with Clear.

**packages/knobs/src/store.ts** (packages/knobs)
- `KnobValues`: The values a package's knobs hold, by each knob's key.
- `KnobStorage`: The part of the browser's storage the panel uses, so a test can hand in its own.
- `storeKey()`: The storage key a package's values are kept under.
- `readValues()`: The values kept for a package; none when nothing is kept or what is kept cannot be read.
- `writeValues()`: Keeps a package's values, or clears them when there are none to keep.
- `startingValue()`: The value a knob starts at: the one kept for it if it still fits the knob, or else its first.
- `valuesToKeep()`: The values worth keeping: those that differ from their knob's first value.

**packages/knobs/src/styles.ts**
- `PANEL_CSS`: The panel's stylesheet, for its shadow root.

**packages/knobs/src/summary.ts** (packages/knobs)
- `HEARD_KEPT`: How many heard events the log keeps.
- `summaryOf()`: What a group shows beside its name: nothing while it is open; shut, its own wording if it gives one, or else its values in order, with a number's unit, a choice's option label and a toggle as on or off, and how many lines its log holds.
- `heardWith()`: A log's lines with a new one heard: newest first, and no more than it keeps.

## packages/z-astro-helpers/src

**packages/z-astro-helpers/src/navigate.ts** (packages/z-astro-helpers)
- `RouterNavigate`: A router's navigate: goes to an address in the same document.
- `SetNavigate`: What registers a navigation delegate, as hexpunk's setNavigate does.
- `navigateThroughRouter()`: Sends every element navigation through the router, once for the document.

**packages/z-astro-helpers/src/persist.ts** (packages/z-astro-helpers)
- `holdPersistedCopies()`: Swaps each persisted custom element of the incoming document that the current one already holds for an inert template with the same mark, so the copy never starts.
- `persistElementsOnce()`: Holds back the incoming copies of persisted custom elements on every swap the router makes.

**packages/z-astro-helpers/src/scroll.ts** (packages/z-astro-helpers)
- `ScrollPosition`: A scroll position, in pixels from the page's top left.
- `storedScroll()`: The scroll position the router keeps in a history entry's state, if it holds one.
- `restoreScrollAtOnce()`: Puts every swapped-in page at its history entry's scroll position at once.

**packages/z-astro-helpers/src/theme.ts** (packages/z-astro-helpers)
- `stampTheme()`: Gives the incoming document the theme the current one shows, or the fallback when it shows none.
- `keepThemeAcrossSwaps()`: Keeps the page's theme across every swap the router makes, the fallback where none is set.

**packages/z-astro-helpers/src/visit.ts** (packages/z-astro-helpers)
- `Teardown`: Releases what a visit took that its signal cannot.
- `VisitSetup`: Wires one visit of a page.
- `onPageVisit()`: Runs `setup` on every arrival at a page and its teardown on every departure.

## packages/z-browser-sniffer

**packages/z-browser-sniffer/example/shared/state/slices/browser-sniffer.ts** (src/state)
- `BrowserSnifferSlice`: The sniffer's slice of example state: the user agent picked, and how it is picked.
- `createBrowserSnifferSlice`: Makes the sniffer's slice, starting at the browser the example runs in.

## packages/z-infinite-canvas

**packages/z-infinite-canvas/example/shared/state/slices/infinite-canvas.ts** (src/state)
- `InfiniteCanvasSlice`: The canvas demo's slice of example state: its settings, and how they are changed.
- `createInfiniteCanvasSlice`: Makes the canvas demo's slice, at the settings the demo starts with.

## packages/z-infinite-canvas/src

**packages/z-infinite-canvas/src/camera-math.ts** (packages/z-infinite-canvas)
- `CameraState`: A flat camera: where the world's origin lands on screen, and how many screen pixels a world unit takes.
- `ZoomLimits`: The least and the most a camera may zoom, both included; the least no more than the most.
- `UNLIMITED_ZOOM`: Zoom limits that limit nothing: what a camera has when it is given none.
- `worldToScreen()`: Where a point of the world shows on screen.
- `screenToWorld()`: The point of the world that shows at a point on screen.
- `pan()`: The camera moved by a distance on screen, as a drag moves it: the world follows the pointer.
- `clampZoom()`: A zoom brought inside the limits.
- `zoomAbout()`: The camera zoomed by a factor, the world point under an anchor on screen staying where it is.

**packages/z-infinite-canvas/src/camera.ts** (packages/z-infinite-canvas)
- `ScrollOptions`: How a camera reads a scroll, and how long its zoom takes to arrive.
- `CameraOptions`: What a flat camera is set up with.
- `CameraListener`: What hears of each place a camera comes to.
- `Camera`: A camera over a flat world: where it looks, and every way of moving it.

**packages/z-infinite-canvas/src/cells.ts** (packages/z-infinite-canvas)
- `CellSplit`: A position in two parts: the cell of a grid it sits in, and where it sits inside that cell.
- `cellOf()`: Which cell of a grid `size` world units wide a coordinate falls in.
- `withinCell()`: Where a coordinate sits inside its cell, from 0 up to `size`.
- `splitByCell()`: A position split by a grid of square cells `size` world units wide.

**packages/z-infinite-canvas/src/coast.ts** (packages/z-infinite-canvas)
- `SpringCoast`: A coast that slows as a spring does.
- `FrictionCoast`: A coast that slows by friction.
- `CoastOptions`: How a canvas carries on after a drag is let go.
- `Coast`: A coast under way.
- `Coasted`: A coast a while later: what is left of it, none once it has stopped, and how far the canvas moved meanwhile.
- `coastFrom()`: The coast a drag let go at a speed starts, or none when it was let go too slowly to carry on.
- `coasted()`: A coast a while later.

**packages/z-infinite-canvas/src/damp.ts** (packages/z-infinite-canvas)
- `Damped`: A smoothed value, and how fast it is moving, in its units a millisecond.
- `damped()`: A value at rest.
- `dampedToward()`: A smoothed value a while later, nearer its target; once it has arrived it is exactly the target and at rest, so a settled value asks for no further frame.
- `hasArrived()`: Whether a smoothed value is at its target and no longer moving enough to see.

**packages/z-infinite-canvas/src/depth-camera.ts** (packages/z-infinite-canvas)
- `DepthCameraOptions`: What a depth camera is set up with.
- `DepthCameraListener`: What hears of each place a depth camera comes to.
- `DepthCamera`: A camera over a world with depth: where it looks, and every way of moving it.

**packages/z-infinite-canvas/src/depth-math.ts** (packages/z-infinite-canvas)
- `DepthState`: A depth camera: the world point at the middle of its view, and how far forward it has travelled, in world units.
- `scaleAt()`: How many screen pixels a world unit takes on a layer a distance ahead: one on the focal plane, a unit ahead.
- `layerToScreen()`: Where a point of a layer shows on screen.
- `screenToLayer()`: The point of a layer that shows at a point on screen.
- `panDepth()`: The camera moved by a distance on screen, as a drag moves it: the focal plane follows the pointer, nearer layers move more and farther ones less.
- `travelForZoom()`: How far forward a zoom by a factor asks the camera to travel: as far as grows the focal plane by that factor.
- `clampTravel()`: A travel brought inside a range either side of where the camera started.
- `travelToward()`: The camera travelled forward toward the point under an anchor on screen.

**packages/z-infinite-canvas/src/fit.ts** (packages/z-infinite-canvas)
- `FitLocation`: The part of a box that shows when it is too big to fit: its middle, or one of its corners.
- `FitOptions`: How a box of the world is fitted to a view.
- `IntoViewOptions`: What bringing a box into view keeps clear.
- `fitToRect()`: The camera that shows a box of the world in a view: as close as fits it, in the middle of the room the view has left.
- `centredOn()`: The camera that puts a point of the world at the middle of a view, at a zoom.
- `visibleRect()`: The part of the world a camera shows in a view.
- `bringIntoView()`: The camera moved the least that brings a box of the world into view, its zoom kept.

**packages/z-infinite-canvas/src/geometry.ts** (packages/z-infinite-canvas)
- `Point`: A position, in whichever space the caller names: the world's units or screen pixels.
- `ViewSize`: The size of the view a camera looks through, in screen pixels.
- `WorldRect`: A box in the world, by its edges: its left and top less than its right and bottom.
- `Insets`: How much of a view's edges is kept clear, in screen pixels: what a header, a footer or a panel covers.

**packages/z-infinite-canvas/src/glide.ts** (packages/z-infinite-canvas)
- `Ease`: How a glide moves through its time: slow at both ends, a cubic ease in and out; fast first and slowing, a cubic ease out; the exponential ease out, which covers most of the way at once and settles; or a function of the caller's own, which is handed how much of the time has gone, from 0 to 1, and says how far along the glide is, from 0 at its start to 1 at its end.
- `GlideInterpolation`: How a glide's zoom is interpolated when it changes on the way.
- `GlideOptions`: How a camera glides to a view.
- `Glidable`: A camera a glide can move: it says where it is, and takes where to be.
- `Frame`: What runs a callback at the next frame, with the time in milliseconds: a browser's `requestAnimationFrame`.
- `eased()`: How far along a glide is, from 0 to 1, once its ease has shaped its time.
- `between()`: The camera part of the way from one view to another, by an interpolation: geometric, the world point at the view's middle a share of the way along a straight line and the zoom the same share of the way by ratio; linear, each of its numbers a share of the way.
- `glideAt()`: Where a glide has the camera once so much of its time has gone; `to` itself once it is over, or when it takes no time.
- `glide()`: Glides a camera to a view, a frame at a time, and returns what stops the glide.

**packages/z-infinite-canvas/src/keys.ts** (packages/z-infinite-canvas)
- `KeyOptions`: How keys move a canvas.
- `KeyInput`: The parts of a key event a key is read from.
- `KeyIntent`: What a key asks of a camera: a pan by a distance on screen, a zoom by steps, in for more than 0, the whole of the content, or nothing.
- `keyIntent()`: What a key asks of a camera.

**packages/z-infinite-canvas/src/listen.ts**
- `PressDetail`: A press or a tap as a caller is told of it.
- `ClaimedPress`: A press a tool has taken before the camera: the tool hears the rest of it, and the camera none.
- `DragEnds`: What ends a drag besides letting go: nothing; or the Escape key and the window losing the focus, either of which stops the drag where it is, with no carrying on.
- `ListenConfig`: What the listening is set up with, read afresh at each use, so a change holds from then on.
- `browserClock()`: A clock from the browser: its animation frames, and whether it asks for less motion.
- `listenTo()`: Listens on an element and drives a camera of either kind by what it hears: presses pan and pinch, a scroll goes to the camera's own scroll options, keys move it while the element has the focus, and taps are told to the caller.

**packages/z-infinite-canvas/src/look-after.ts**
- `LookAfterConfig`: What a view is looked after by, read afresh at each use.
- `lookAfter()`: Looks after a camera's view in an element until stopped.

**packages/z-infinite-canvas/src/motion.ts** (packages/z-infinite-canvas)
- `CameraClock`: What a camera is handed to pace itself by, so it names no browser.
- `Moved`: What a motion moves: a camera that pans by screen pixels, and advances its zoom by an amount about a point.
- `Motion`: A camera's carrying on and its eased zoom, stepped by frames.

**packages/z-infinite-canvas/src/pinch.ts** (packages/z-infinite-canvas)
- `PinchStep`: One step of a pinch: how far to pan, then the point on screen to zoom about and by how much.
- `PinchMode`: What two fingers do: nothing; zoom about the point between them; or pan with that point as well.
- `pinchAs()`: A pinch's step as a mode takes it: none of it, its zoom alone, or all of it.
- `pinchStep()`: What two fingers ask for as they go from one pair of places to the next.

**packages/z-infinite-canvas/src/press.ts** (packages/z-infinite-canvas)
- `PanButtons`: The buttons that pan: the left one, the left and the middle, or any.
- `ControlPresses`: What a press on a link, a button or a field does: it is left to the control, or it pans as any other.
- `PointerHold`: When the canvas takes hold of a pointer: once its press is a drag, so a press that stays put is still a click on what is under it; or as it lands, so nothing under it hears of it.
- `DragClick`: What becomes of the click a browser sends when a drag is let go: it is kept, or swallowed.
- `PressOptions`: How presses are told apart.
- `Tap`: A tap: where, and when in milliseconds.
- `pansWith()`: Whether a press may pan: a finger's or a pen's always, a mouse's by its button.
- `PressInput`: A press as it lands: what made it, and whether it landed on a control inside the canvas.
- `CONTROLS`: The controls a press is left to, as a selector: links, buttons, fields and their labels.
- `takesPress()`: Whether the canvas takes a press: not one on a control it leaves alone, and only by a button that pans.
- `hasDragged()`: Whether a press has travelled far enough to be a drag.
- `isTap()`: Whether a press let go was a tap: it stayed within a few pixels of where it went down.
- `isDoubleTap()`: Whether a tap doubles the one before it: soon enough after it, and near enough to it.
- `tapToHold()`: The tap to keep for the next one to be held against: none after a double, so a third tap is a single.

**packages/z-infinite-canvas/src/targets.ts**
- `TargetOptions`: How a camera is written to an element.
- `LayerOptions`: How a layer of a deep world is written to an element.
- `writeTo()`: Writes a camera's every change to a function of the caller's own, starting with where it is now: for a canvas, pixi.js, WebGL or anything else the caller draws.
- `writeToElement()`: Writes a flat camera to an element's CSS transform, from the element's top left: the element holds the world, in the world's own pixels.
- `writeToSvg()`: Writes a flat camera to an SVG group's `transform` attribute: the group holds the world, in the world's own units.
- `writeToLayer()`: Writes a depth camera to one layer of its world: an element that holds what is at one depth, moved and scaled as that depth is seen, and hidden once the camera has reached it.

**packages/z-infinite-canvas/src/trail.ts** (packages/z-infinite-canvas)
- `TrailOptions`: How a trail measures a drag's speed at its release.
- `PointerTrail`: The last places of one drag, with their times.

**packages/z-infinite-canvas/src/transform.ts** (packages/z-infinite-canvas)
- `cssTransform()`: A flat camera as a CSS transform, for an element whose transform origin is its top left: the world's origin moved to its place on screen, then the world scaled.
- `svgTransform()`: A flat camera as an SVG `transform` attribute, for a group drawn in the world's own units.
- `layerCamera()`: The flat camera a layer of a deep world is seen through: where the layer's own origin lands on screen, and how many screen pixels one of its units takes.

**packages/z-infinite-canvas/src/views.ts** (packages/z-infinite-canvas)
- `ResizeKeeps`: The point of a view that stays where it is in the world when the view changes size.
- `resized()`: The camera for a view that has changed size: the same as it was to keep the top left, or moved by half the change to keep what was at the middle there.
- `isOutOfView()`: Whether none of the content is on show: its box and what the camera shows do not meet.
- `ViewStore`: What views are kept in: a `Map` does, or anything else that gets and sets by key.
- `KeptViews`: A view remembered for each key shown, so each is found again as it was left.

**packages/z-infinite-canvas/src/wheel.ts** (packages/z-infinite-canvas)
- `WheelInput`: The parts of a wheel event a scroll is read from.
- `WheelMode`: What a scroll does: nothing; zoom about the pointer; zoom only with Ctrl or the command key held, and nothing without; or zoom with one held and pan without.
- `WheelOptions`: How a scroll is read.
- `WheelIntent`: What a scroll asks of a camera: a zoom about the pointer, a pan, or nothing.
- `wheelDeltaToPixels()`: A scroll's delta in pixels, whatever it was reported in.
- `wheelZoomFactor()`: The zoom a scroll of so many pixels asks for: scrolling up, or pinching out, zooms in.
- `wheelIntent()`: What a scroll asks of a camera, by the mode.

## packages/z-packages-example-helper/src

**packages/z-packages-example-helper/src/failure.ts** (packages/z-packages-example-helper)
- `failureText()`: What went wrong, in the error's own words: an error's message, or anything else as text.
- `showFailure()`: Says on the page that an example did not start, in the page's knob home if it has one, or else at the end of the page.

**packages/z-packages-example-helper/src/home.ts**
- `KNOB_HOME`: The attribute of the element a page offers as the knob panel's home.

**packages/z-packages-example-helper/src/run.ts** (packages/z-packages-example-helper, src/utils)
- `ExampleStart`: What sets an example going, returning what stops it: every listener, panel and attachment gone.
- `ExampleHost`: What a page that runs examples offers them: it is handed each example's start, to call itself.
- `FailureReport`: What is told of a start that threw: it says so somewhere, and returns what takes that away.
- `guarded()`: A start that cannot throw: when the start does, the error is reported in its place, and what the report returns stands in for the example's stop.
- `runExample()`: Runs an example: at once on its own page, or through the host the page offers.
- `offerExampleHost()`: Offers a page's host to the examples it loads from now on; each example's start goes to it.

**packages/z-packages-example-helper/src/store.ts** (packages/z-packages-example-helper, src/state)
- `ExampleSlice`: How a package's slice of example state is made: its fields and its actions, under immer.
- `ExampleDraft`: A draft of a slice's state, as an action is handed it under immer: the same shape, written in place.
- `ExampleStore`: A store an example reads its slice from, writes it through and subscribes to by selector.
- `createExampleStore()`: A store of an example's own, made from its package's slice.
- `exampleStore()`: The store an example holds its settings in: the one the page offers, which holds the package's slice among the others, or else a store of the example's own, made from the slice.
- `offerExampleStore()`: Offers a page's store to the examples it starts from now on.

## packages/z-page-turner

**packages/z-page-turner/example/shared/state/slices/page-turner.ts** (src/state)
- `PageTurnerSlice`: The page turner's slice of example state: its settings, and how they are set.
- `createPageTurnerSlice`: Makes the page turner's slice, starting at the package's own defaults.

## packages/z-page-turner/src

**packages/z-page-turner/src/book.ts**
- `PageTurnerTurnDetail`: What `zpt-turn-start` and `zpt-turn-end` carry: the pages a turn leaves and the pages it goes to, each counted from 0 and two or one, so the two say which way it went.
- `PageTurnerLayoutDetail`: What `zpt-layout` carries: the pages lying open, and how many lie open at once, now that the book has gone between two pages and one.
- `Book`: An element as a book whose pages turn, from when it is made until it is destroyed.

**packages/z-page-turner/src/config.ts** (packages/z-page-turner)
- `PageTurnerConfig`: What a page turner is made with: which of the book's children are its pages, and any options.
- `PageTurnerSetting`: What `set` takes for a key of the config: its value, or for a group any of its values.
- `configWith()`: A config with one thing in it set.
- `optionsOf()`: The options a config comes to: the usual ones, with what the config holds over them.

**packages/z-page-turner/src/dom.ts**
- `place()`: Puts an element at the end of another.

**packages/z-page-turner/src/drag.ts** (packages/z-page-turner)
- `dirForCorner()`: Which way a corner turns: right or left of the spine on a spread, bottom or top of one page.
- `TurnGeometry`: One turn's fixed geometry, as the drag needs it.
- `dragProgress()`: How far a dragged leaf has turned, 0 to 1.
- `dragTurned()`: How far over a dragged leaf lies, 0 to 1, with the pointer riding its free edge.
- `Lean`: The shape a dragged leaf holds, and the furthest its drag has gone the way of that shape.
- `startLean()`: The lean a drag starts with: a turn forward from the right, its mirror from the left.
- `leanAt()`: The lean once a drag reaches a point of the turn, 0 to 1.
- `DragPoint`: A pointer's place on a drag, and when, in milliseconds.
- `FLICK_WINDOW`: How far back a drag's last moves are taken for its speed, in milliseconds.
- `speedOnward()`: How fast a drag was going the turn's way as it was let go, in pixels per millisecond: across to the spine on a spread, up from a bottom corner or down from a top one on one page.
- `fallsOn()`: Whether a leaf let go falls on rather than back: past halfway, or flicked on.

**packages/z-page-turner/src/hinge.ts**
- `buildHinge()`: Builds a book's leaves inside it, and moves its pages onto them.

**packages/z-page-turner/src/keys.ts** (packages/z-page-turner)
- `KeyIntent`: What a key asks of the book.
- `keyIntent()`: The turning keys as what they ask; null for every other key.
- `isForControl()`: Whether a key is meant for what it was pressed on: typing in a field, or Space on a button.

**packages/z-page-turner/src/leaves.ts** (packages/z-page-turner)
- `PageTurnerPagesPerView`: How many pages lie open at once.
- `pagesToShow()`: How many pages lie open at once in so much room: two when two of the least page width fit.
- `spreadCount()`: How many spreads a book of so many pages has; never fewer than one.
- `leafCount()`: How many leaves a book of so many pages has: one between each two spreads, and one at each end.
- `leafPages()`: The pages on a leaf, front and back; undefined where the book has no such page.
- `endsOnBlank()`: Whether a book ends on a blank page: two pages lie open and its pages are odd in number, so its last page has an empty side beside it.
- `spreadOf()`: The spread a page lies open at.
- `firstPageOf()`: The first page lying open at a spread.
- `pagesOpenAt()`: The pages lying open at a spread, from 0: two, or one where one lies open or the book ends.
- `leavesBetween()`: The leaves that turn between two spreads, in the order they lift: turning forward lifts the nearest leaf on the right first, turning back the nearest on the left.
- `OVER_THE_TOP`: The share of a one-page turn a leaf spends swinging up and over the top edge.
- `leafAngle()`: The angle a leaf stands at, in degrees, for how far over it lies, 0 to 1.
- `isBehind()`: Whether a leaf has gone over the top and behind the book, where the pages still open hide it.
- `uprightAt()`: How far over a leaf let go must lie to fall on rather than back: upright.
- `Turn`: A turn under way.
- `fannedProgress()`: How far one of several leaves turning together has gone its own way, 0 to 1, when the whole turn has gone `progress`.
- `fannedLength()`: How long a turn of several leaves lasts, in turns of one leaf.
- `LeafPose`: Where a leaf is at a moment.
- `leafPose()`: Where a leaf is, with the book open at a spread or a turn under way.

**packages/z-page-turner/src/mesh-shaders.ts**
- `VERTEX`: Where each point of a sheet goes, and how it is lit.
- `FRAGMENT`: What colour each point of a sheet is: its page, shaded, with the leaf's shadow on flat pages.

**packages/z-page-turner/src/mesh.ts**
- `canDrawPages()`: Whether this browser can draw live elements into WebGL textures.
- `buildMesh()`: Builds a book as a mesh inside it, and moves its pages into the canvas.

**packages/z-page-turner/src/motion.ts**
- `isMotionReduced()`: Whether this browser asks for less motion.

**packages/z-page-turner/src/options.ts** (packages/z-page-turner)
- `PageTurnerEase`: How a turn moves through its time: slow at both ends, or fast first and slowing.
- `PageTurnerShape`: How a leaf bends where the browser can bend one: an arc, the whole leaf swinging on its hinge as one bow, or a peel, the leaf rolling back over a crease from the corner held.
- `PageTurnerTurnAnimation`: How a leaf turns: its shape, its time, and how it is bent and lit on the way.
- `PageTurnerPageWidth`: How wide a page may be, in pixels.
- `PageTurnerOptions`: What a user of the page turner sets.
- `DEFAULT_OPTIONS`: The options a page turner starts with.

**packages/z-page-turner/src/page-turner.ts**
- `PageTurnerTurnTo`: Where a turn goes: on or back by turns, or to either end of the book.
- `PageTurner`: Turns the pages of a book like paper, each leaf the pages themselves.

**packages/z-page-turner/src/styles.ts**
- `adoptStyles()`: Gives a document or a shadow root the book's styles, once.

**packages/z-page-turner/src/timing.ts** (packages/z-page-turner)
- `turnDuration()`: How long a turn takes from partway, in milliseconds: its share of a whole turn, but no less than the least.
- `easeOutCubic()`: A cubic ease out, from 0 to 1.
- `easeInOutCubic()`: A cubic ease in and out, from 0 to 1.
- `EASES`: The ease each option names.

**packages/z-page-turner/src/view.ts**
- `Pose`: How a book stands at a moment, for whatever draws it.
- `PageTurnerView`: How a book is drawn: as a mesh that bends, or on flat leaves that hinge.
- `BookView`: A way of drawing a book: its pages are moved into it when it is built.

**packages/z-page-turner/src/wheel.ts**
- `WHEEL_REST`: A wheel turns once per notch: what comes within this many milliseconds is the same notch.
- `WHEEL_LEAST`: The least a wheel must move to count, so a resting trackpad turns nothing.
- `scrollsFurther()`: Whether something under a wheel event, inside an element, still scrolls the way the wheel is going: a page that scrolls inside itself, short of its end.

## packages/z-password-gen

**packages/z-password-gen/example/shared/state/slices/password-gen.ts** (src/state)
- `PasswordGenSlice`: The password generator's slice of example state: its settings, and how they are set.
- `createPasswordGenSlice`: Makes the password generator's slice, starting at the package's own defaults.

## packages/z-password-gen/src

**packages/z-password-gen/src/password-gen.ts**
- `PasswordGen`: Password generator class

## packages/z-pjax/src

**packages/z-pjax/src/pjax.ts**
- `PjaxAttribute`: An attribute carried over from the page loaded: each element the selector finds takes its match's.
- `PjaxReplace`: What is carried over from the page loaded, outside the container.
- `PJAX`: Handles PJAX for a site: it uses pushstate and history to load only a portion of the page, lowering the requests a page makes and so speeding up the user's experience.

## packages/z-social-links/src

**packages/z-social-links/src/excerpt.ts** (packages/z-social-links)
- `excerpt()`: Text cut to at most `length` characters, at the last space before then where it has one, with a stop at its end taken off; text that fits is kept whole.

**packages/z-social-links/src/icons.ts**
- `ICONS`: Each service's icon, as SVG markup.

**packages/z-social-links/src/params.ts** (packages/z-social-links)
- `SocialLinksOptions`: What a user of the social links sets: what is shared, and where to write or ring.
- `SocialLinksParams`: What the links are made from, once the options' gaps are filled from the page.
- `queryOf()`: An object's entries as a query: `?` and each key and its encoded value, joined by `&`; empty for none.
- `shareUrl()`: Where a service's link goes: email and telephone take their address, every other its query.
- `opensInPopup()`: Whether a service's link opens in a popup: every one but print, email and telephone.

**packages/z-social-links/src/popup.ts** (packages/z-social-links)
- `POPUP_SIZE`: The popup's size.
- `ScreenRoom`: The part of the screen the popup is placed by.
- `popupFeatures()`: The popup's features, as `window.open` takes them: its size and place, and no bars.

**packages/z-social-links/src/services.ts** (packages/z-social-links)
- `SocialLinksServiceName`: The services a page can be shared to, by the name each one's link is given as its class.
- `SocialLinksService`: One service: where its link goes, and whether and where it is drawn.
- `startingServices()`: The services, each as it starts: enabled and ordered as in 2.0.
- `servicesToDraw()`: The enabled services, in the order they are drawn: lowest `order` first, ties as listed.

**packages/z-social-links/src/social-links.ts**
- `SocialLinks`: Draws links that share a page to social sites, by email or telephone, or print it.

## src/utils

**src/utils/base-url.ts** (src/components, src/molecules, src/pages)
- `BASE_URL`: The site's base path without its trailing slash, for links built as `${BASE_URL}/path/`.

**src/utils/breadcrumbs.ts** (src/components)
- `Crumb`: One step of a page's breadcrumbs.
- `pageCrumbs()`: The breadcrumbs of a package's page: the package's group, which goes to the home page; the package and the section the page is in, which go nowhere, since neither has a page of its own; and the page, which goes to itself.

**src/utils/dependency.ts** (src/molecules)
- `packageDependencies()`: What a package needs once it is installed, from its manifest: its dependencies, then its peer dependencies, each in the manifest's order.

**src/utils/docs/blocks.ts** (src/molecules)
- `TableBlock`: An object type's table.
- `BlockThrow`: What a member or function throws: the error's type where the tag names one, and when.
- `BlockParam`: One parameter of a member, its words rendered.
- `EventsBlock`: The events a class sends.

**src/utils/docs/collection.ts** (src/components, src/pages)
- `docPagesOfSite()`: Every package's docs pages from the site's content, by its folder, each package's in their order.

**src/utils/docs/knob-links.ts** (src/molecules, src/pages)
- `optionLinks()`: Where each option path is documented: the first table row keyed by it, in the pages' order and each page's tables in theirs, as the row's page and anchor from the site's base.
- `KnobExampleLink`: A link from a docs row to an example whose panel holds the row's knob.
- `knobExamples()`: The examples that hold each knob key, by the key, in the examples' order.

**src/utils/docs/links.ts** (src/components, src/pages)
- `docLinks()`: Links to a package's docs pages, in the order given, the one a page shows marked current.

**src/utils/docs/loader.ts** (src, src/pages)
- `DocPageData`: A docs page as the site's content holds it.

**src/utils/docs/short-type.ts** (src/molecules)
- `shortTypeOf()`: A type as a closed row shows it: as written up to the short length, or else `union`, `function` or `object`, a generic's name with what it is given left out, or the start of it.

**src/utils/example-links.ts** (src/components, src/pages)
- `exampleLinks()`: Links to a package's examples, in the package's order, the one a page shows marked current.

**src/utils/example-page.ts** (src/pages)
- `readExamplePage()`: Takes an example page apart, its links resolved against the page's own path.

**src/utils/home/drawing.ts** (src/pages)
- `HOME_RADIUS`: The hexes' radius on the home page, in pixels: the design's.
- `hexKey()`: The key of a hex's element: its place at each level down to its own, such as `0-2-docs-1` for the second docs page of the first group's third package.
- `homeDrawing()`: The hexes and tethers on show for what is picked.
- `homeMiddle()`: The middle of the four levels, which the home page puts at its own middle: halfway across them, on the wheels' centre row.
- `placeOf()`: Where a cell's centre is from the home page's middle.

**src/utils/home/lattice.ts** (src/atoms)
- `Point`: A point in the home page's world, in pixels: right is +x, down is +y.

**src/utils/home/levels.ts** (src/pages)
- `Level`: A level of the home page, left to right: a group of packages, a package, its examples or its docs, a page.
- `LEVELS`: The levels, left to right.

**src/utils/home/picks.ts** (src/pages)
- `HomeGroup`: A group of packages as the home page holds it: Packages, or Internal.
- `startingPicks()`: The picks a page starts with: the first group, its first package, that package's first section and its first page.

**src/utils/home/sections.ts** (src/pages)
- `Section`: One of a package's two sections.

**src/utils/home/tether.ts** (src/atoms, src/pages)
- `Tether`: A tether as a cubic curve: where it starts and ends, and the handle that bends it at each end.
- `tetherBetween()`: The tether from one hex to another in a level to its right: from the first's right point to the second's left point, each handle reaching level toward the other end by half the gap.
- `tetherPath()`: A tether as SVG path data, its points counted from an origin.

**src/utils/knob-keys.ts** (src/pages)
- `knobKeysOfExample()`: The knob keys one of a package's examples declares, each once.

**src/utils/packages.ts** (src/components)
- `FoundPackage`: A package the explorer shows: its published name, its title and tagline, its version, its folder, and its examples by folder.

**src/utils/page-order.ts** (src/components)
- `Neighbours`: The pages either side of the one shown; none on a side where the order ends.
- `neighbours()`: The pages before and after the one shown, through a package's sections in order.

**src/utils/preview-css.ts** (src/components, src/pages)
- `PREVIEW`: The selector of the element that holds an example's page in the explorer.
- `scopedToPreview()`: An example's stylesheet scoped to the element that holds it, its rules for the page on that element.
- `stoppingAtPreview()`: A stylesheet for the whole site that stops at the preview, so an example shows without it.

**src/utils/repo.ts** (src/components, src/molecules, src/pages)
- `EXAMPLE_PAGES`: Each example's `index.html`, as text, by its path from the repo root.
- `EXAMPLE_SCRIPTS`: Each example's scripts, its shared ones too, as text, by its path from the repo root.
- `examplePagePath()`: The path of an example's `index.html` from the repo root, as EXAMPLE_PAGES holds it.
- `manifestOf()`: A package's manifest, its package.json as read, by the package's folder.
- `PACKAGES`: The repo's packages, each with its examples, in the order the explorer shows them.

**src/utils/search.ts** (src/components)
- `SearchEntry`: A page as the search knows it.
- `searchEntries()`: Every page the search can find, in the site's order: each package, which goes to its first page, then each of its pages.

**src/utils/sidebar-tree.ts** (src/components, src/pages)
- `EXAMPLES`: The label of the group that holds a package's examples.
- `DOCS`: The label of the group that holds a package's docs pages.
- `INTERNAL`: The label of the group that holds the internal packages.
- `SidebarPackage`: A package as the sidebar holds it: its name, whether it starts open, and its groups.
- `SidebarTree`: The sidebar's tree: the public packages, then the internal ones' group where there are any.
- `sidebarTree()`: The sidebar's tree for a page: the public packages, then the internal ones in a group of their own, each kept in the order given.

**src/utils/snippet.ts** (src/pages)
- `exampleSnippet()`: An example's snippet, from the files its entries lead to, with the package's own import as a user of the package writes it.
