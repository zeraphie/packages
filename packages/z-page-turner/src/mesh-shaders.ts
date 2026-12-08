/**
 * ─ The mesh's shaders ─
 *
 * One sheet of points, drawn either as a page lying flat or as the
 * turning leaf. A leaf is worked out in its own space, along it from
 * its hinge and across it, then laid in the book: along is across the
 * book from the spine with two pages open, and down the book from the
 * top edge with one. Lengths are CSS pixels; z rises toward the eye.
 */

/** Where each point of a sheet goes, and how it is lit. */
export const VERTEX = `
  attribute vec2 a_at;      // along the sheet and across it, 0 to 1
  uniform float u_kind;     // 0 a page lying flat, 1 the turning leaf
  uniform float u_axis;     // 0 hinged on the spine, 1 on the top edge
  uniform vec2 u_page;      // a page's width and height
  uniform float u_left;     // a flat page's left edge, in the book
  uniform vec2 u_canvas;    // the canvas's size
  uniform vec2 u_book;      // the book's top left, in the canvas
  uniform vec2 u_foot;      // the point of the book the eye is over
  uniform float u_eye;      // the eye's height over the book
  uniform float u_turn;     // how far through its bend the leaf is, 0 to 1
  uniform float u_behind;   // past the bend, its angle round behind the book; else 0
  uniform float u_clear;    // how far the leaf is held off what it lies on
  uniform float u_mirror, u_bend, u_twist, u_lead, u_shape;
  varying vec2 v_uv;
  varying float v_facing, v_light, v_along;
  const float PI = 3.14159265;

  // The whole leaf swings on its hinge as one arc: flat at the hinge, its free edge leading.
  vec3 arc(float at, float s, float v, vec2 size) {
    float t = clamp(at + u_twist * u_lead * (v - 0.5) * sin(PI * at) * 0.5, 0.0, 1.0);
    float phi = PI * t;
    float bend = u_bend * sin(phi);
    float a = clamp(phi - bend * (1.0 - t), 0.0, PI - bend);
    if (bend < 0.001) {
      return vec3(s * cos(a), v * size.y, s * sin(a));
    }
    float b = bend / size.x;
    return vec3((sin(a + b * s) - sin(a)) / b, v * size.y, (cos(a) - cos(a + b * s)) / b);
  }

  // The leaf rolls round a cylinder that crosses it, and lies back flat past it.
  vec3 peel(float t, float s, float v, vec2 size) {
    float tilt = u_twist * 1.4 * (1.0 - t);
    vec2 n = vec2(cos(tilt), u_lead * sin(tilt));
    vec2 on = vec2(size.x * (1.0 - t), u_lead > 0.0 ? size.y : 0.0);
    float r = size.x * 0.16 * u_bend * sqrt(max(0.0, 1.0 - t)) + 0.5;
    vec2 p = vec2(s, v * size.y);
    float d = dot(p - on, n);
    if (d <= 0.0) {
      return vec3(p, 0.0);
    }
    float q = d < PI * r ? r * sin(d / r) : PI * r - d;
    float z = d < PI * r ? r * (1.0 - cos(d / r)) : 2.0 * r;
    return vec3(p + n * (q - d), z);
  }

  vec3 shape(float t, float s, float v, vec2 size) {
    return u_shape < 0.5 ? arc(t, s, v, size) : peel(t, s, v, size);
  }

  // A turn back is a turn forward in a mirror, as far from the one side as this is from the
  // other; u_mirror passes between the two. Round behind the book the leaf is flat.
  vec3 leaf(float s, float v, vec2 size) {
    if (u_behind > 0.0) {
      return vec3(s * cos(u_behind), v * size.y, s * sin(u_behind));
    }
    vec3 forward = shape(u_turn, s, v, size);
    vec3 back = shape(1.0 - u_turn, s, v, size);
    back.x = -back.x;
    return mix(forward, back, u_mirror);
  }

  void main() {
    vec3 p;
    vec3 n = vec3(0.0, 0.0, 1.0);
    if (u_kind < 0.5) {
      p = vec3(u_left + a_at.x * u_page.x, a_at.y * u_page.y, 0.0);
      v_uv = a_at;
    } else {
      // The leaf's own size: its length from the hinge, and its width along the hinge.
      vec2 size = u_axis < 0.5 ? u_page : u_page.yx;
      float s = a_at.x * size.x;
      vec3 q = leaf(s, a_at.y, size);
      vec3 along = leaf(s + 1.5, a_at.y, size) - q;
      vec3 across = leaf(s, a_at.y + 0.004, size) - q;
      if (u_axis < 0.5) {
        p = vec3(u_page.x + q.x, q.y, q.z);
        n = normalize(cross(along, across));
        v_uv = a_at;
      } else {
        p = vec3(q.y, q.x, q.z);
        n = normalize(cross(across.yxz, along.yxz));
        v_uv = a_at.yx;
      }
      // Clear of the page it lifts from; and, round behind the book, of the page it goes under,
      // or it would show through that page as it comes to rest.
      p.z += u_behind > 0.0 ? -u_clear : u_clear;
    }
    v_along = u_axis < 0.5 ? p.x - u_page.x : p.y;
    vec3 eye = vec3(u_foot, u_eye);
    vec3 light = normalize(vec3(-0.35, -0.5, 1.0));
    v_facing = dot(n, eye - p);
    v_light = abs(dot(n, light)) / light.z;
    // The eye looks straight down at its foot, as CSS perspective does.
    float w = 1.0 - p.z / u_eye;
    vec2 middle = u_canvas * 0.5;
    vec2 foot = (u_book + u_foot - middle) / middle;
    vec2 from = (p.xy - u_foot) / middle;
    float reach = 2.5 * max(u_page.x, u_page.y);
    float depth = -clamp(p.z / reach, -1.0, 1.0) * 0.9;
    gl_Position = vec4((foot * w + from) * vec2(1.0, -1.0), depth * w, w);
  }
`;

/** What colour each point of a sheet is: its page, shaded, with the leaf's shadow on flat pages. */
export const FRAGMENT = `
  precision highp float;
  uniform sampler2D u_front, u_back;
  uniform float u_kind, u_axis, u_hasBack, u_shade, u_shadow, u_edge, u_lift;
  uniform vec2 u_page;
  uniform vec3 u_paper;
  varying vec2 v_uv;
  varying float v_facing, v_light, v_along;

  void main() {
    float lit = 1.0 - u_shade * (1.0 - clamp(v_light, 0.0, 1.0));
    vec4 colour;
    if (u_kind < 0.5) {
      colour = texture2D(u_front, v_uv);
      // The leaf's shadow: whole under the leaf, fading past its free edge.
      bool isUnder = v_along * u_edge >= 0.0 && abs(v_along) < abs(u_edge);
      float away = isUnder ? 0.0 : abs(v_along - u_edge);
      float span = u_axis < 0.5 ? u_page.x : u_page.y;
      float lift = clamp(u_lift / span, 0.0, 1.0);
      lit = 1.0 - u_shadow * lift * exp(-away / (24.0 + u_lift * 0.5));
    } else if (v_facing > 0.0) {
      colour = texture2D(u_front, v_uv);
    } else {
      colour = u_hasBack > 0.5 ? texture2D(u_back, vec2(1.0 - v_uv.x, v_uv.y)) : vec4(u_paper, 1.0);
      lit *= 0.94;
    }
    gl_FragColor = vec4(colour.rgb * lit, colour.a);
  }
`;
