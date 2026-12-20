import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type TouchEvent,
} from 'react'

const CHAR_WIDTH_RATIO = 0.6
const ATLAS_CELL_W = 32
const ATLAS_CELL_H = 56
const OUTPUT_DPR_LIMIT = 2.5
const MOBILE_DPR_LIMIT = 1.5
const CONTRAST_BOOST = 1.14
const MAX_TRAIL_LENGTH = 16
const MAX_RIPPLES = 6
const EDGE_GLYPHS = ['─', '│', '/', '\\', '_'] as const

function isCrossOriginSrc(src: string): boolean {
  if (typeof window === 'undefined') return false
  if (!/^https?:\/\//i.test(src)) return false
  try {
    return new URL(src, window.location.href).origin !== window.location.origin
  } catch {
    return false
  }
}

export const ASCII_CHARSETS = {
  cinematic: { name: 'Cinematic', chars: ' .·:;-=+*xX#$%@' },
  braille: { name: 'Braille', chars: ' ⠁⠃⠇⠏⠟⠿⡿⣿' },
  standard: { name: 'Standard', chars: ' .:-=+*#%@' },
  blocks: { name: 'Blocks', chars: ' ░▒▓█' },
  minimal: { name: 'Minimal', chars: ' .·:oO@' },
  binary: { name: 'Binary', chars: ' █' },
  detailed: {
    name: 'Detailed',
    chars: ` .'` + String.raw`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@`,
  },
  dots: { name: 'Dots', chars: ' ·•●' },
  arrows: { name: 'Arrows', chars: ' ←↙↓↘→↗↑↖' },
  emoji: { name: 'Emoji', chars: '  ░▒▓🌑🌒🌓🌔🌕' },
} as const

export type CharsetKey = keyof typeof ASCII_CHARSETS

export type VideoToAsciiProps = {
  src: string
  poster?: string
  numColumns?: number
  colored?: boolean
  blend?: number
  highlight?: number
  brightness?: number
  saturation?: number
  bloom?: number
  edgeAware?: boolean
  lensing?: number
  charset?: CharsetKey
  enableMouse?: boolean
  listenWindowPointer?: boolean
  trailLength?: number
  enableRipple?: boolean
  rippleSpeed?: number
  audioEffect?: number
  audioRange?: number
  isPlaying?: boolean
  autoPlay?: boolean
  enableSpacebarToggle?: boolean
  showStats?: boolean
  className?: string
  priority?: boolean
  playOnlyWhenVisible?: boolean
  loopStart?: number
  loopEnd?: number
  playSegments?: Array<{
    start: number
    end: number
  }>
  fitMode?: 'cover' | 'ambient'
  focalY?: number
  posterTime?: number
  portalActive?: boolean
  portalDurationMs?: number
  portalCenter?: [number, number]
}

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;
in vec2 a_texCoord;
out vec2 v_texCoord;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_texCoord = a_texCoord;
}
`

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D u_video;
uniform sampler2D u_asciiAtlas;

uniform vec2 u_gridSize;
uniform float u_numChars;
uniform float u_totalAtlasChars;
uniform vec2 u_uvOffset;
uniform vec2 u_uvScale;
uniform float u_featherY;

uniform int u_colored;
uniform float u_blend;
uniform float u_highlight;
uniform float u_brightness;
uniform float u_contrast;
uniform float u_saturation;
uniform float u_bloom;
uniform float u_edgeAware;
uniform float u_lensing;

uniform vec2 u_mouse;
uniform vec2 u_trail[16];
uniform int u_trailLength;

uniform vec4 u_ripples[6];
uniform float u_time;
uniform float u_rippleEnabled;
uniform float u_rippleSpeed;
uniform float u_portal;
uniform vec2 u_portalCenter;
uniform float u_aspect;

in vec2 v_texCoord;
out vec4 fragColor;

vec3 sampleVideo(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    return vec3(0.0);
  }
  vec3 c = texture(u_video, clamp(uv, 0.001, 0.999)).rgb;
  if (u_featherY > 0.0) {
    float fadeTop = smoothstep(0.0, u_featherY, uv.y);
    float fadeBottom = smoothstep(0.0, u_featherY, 1.0 - uv.y);
    float fadeSide = smoothstep(0.0, 0.045, uv.x) * smoothstep(0.0, 0.045, 1.0 - uv.x);
    c *= fadeTop * fadeBottom * fadeSide;
  }
  return c;
}

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

// ACES filmic tone curve preserves rich obsidian blacks & luminous highlight roll-off
vec3 acesFilm(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 cellCoord = floor(v_texCoord * u_gridSize);
  vec2 cellCenter = (cellCoord + 0.5) / u_gridSize;

  // Interactive gravitational lensing & harmonic trail/ripple warp
  vec2 warpedCenter = cellCenter;
  float cursorGlow = 0.0;
  float cursorRadius = 6.2;
  if (u_mouse.x >= 0.0) {
    vec2 mouseCell = floor(u_mouse * u_gridSize);
    vec2 delta = cellCoord - mouseCell;
    float dist = length(delta);
    if (dist <= cursorRadius * 1.45 && u_lensing > 0.001) {
      float falloff = exp(-dist * dist / (cursorRadius * cursorRadius * 0.65));
      vec2 dir = dist > 0.001 ? delta / dist : vec2(0.0);
      // Subtle Einstein-ring deflection + gentle tangent swirl
      vec2 swirl = vec2(-dir.y, dir.x);
      warpedCenter -= (dir * 0.011 + swirl * 0.0045) * falloff * u_lensing;
    }
    if (dist <= cursorRadius) {
      cursorGlow += pow(1.0 - dist / cursorRadius, 1.35) * 0.72;
    }
  }

  for (int i = 0; i < 16; i++) {
    if (i >= u_trailLength) break;
    vec2 tp = u_trail[i];
    if (tp.x < 0.0) continue;
    vec2 tCell = floor(tp * u_gridSize);
    float tDist = length(cellCoord - tCell);
    float tRadius = cursorRadius * 0.8;
    if (tDist <= tRadius) {
      float fade = 1.0 - float(i) / float(max(u_trailLength, 1));
      cursorGlow += (1.0 - tDist / tRadius) * 0.36 * fade;
    }
  }
  cursorGlow = min(cursorGlow, 0.92);

  // Expanding click / tap harmonic ripples with subtle UV displacement
  float rippleGlow = 0.0;
  if (u_rippleEnabled > 0.5) {
    for (int i = 0; i < 6; i++) {
      vec4 rp = u_ripples[i];
      if (rp.w < 0.5) continue;
      float age = u_time - rp.z;
      if (age < 0.0) continue;
      vec2 rCell = floor(rp.xy * u_gridSize);
      vec2 rDelta = cellCoord - rCell;
      float dist = length(rDelta);
      float ringPos = age * u_rippleSpeed;
      float ringWidth = 3.6;
      float band = 1.0 - clamp(abs(dist - ringPos) / ringWidth, 0.0, 1.0);
      float lifeFade = clamp(1.0 - age / 1.45, 0.0, 1.0);
      float strength = band * band * lifeFade;
      rippleGlow += strength * 0.65;
      if (u_lensing > 0.001 && dist > 0.01) {
        warpedCenter += (rDelta / dist) * (strength * 0.0065 * u_lensing);
      }
    }
    rippleGlow = min(rippleGlow, 0.95);
  }

  // Relativistic Kerr blackhole portal: directly warps the actual ASCII video into the singularity
  float portalHorizonMask = 1.0;
  float portalRingBoost = 0.0;
  float portalVoidFade = 1.0;
  if (u_portal > 0.001) {
    float infall = smoothstep(0.0, 0.88, u_portal);
    float infall2 = infall * infall;
    float plunge = smoothstep(0.44, 1.0, u_portal);
    float plunge2 = plunge * plunge;

    vec2 delta = (warpedCenter - u_portalCenter) * vec2(u_aspect, 1.0);
    float r = length(delta);
    float ang = atan(delta.y, delta.x);

    // Differential Kerr frame-dragging + gravitational zoom-infall into the actual accretion core
    float twist = infall2 * (2.35 / (r + 0.14));
    float rPull = r * mix(1.0, 0.16, infall2);
    vec2 warpedDelta = vec2(cos(ang + twist), sin(ang + twist)) * rPull;
    warpedCenter = u_portalCenter + warpedDelta / vec2(u_aspect, 1.0);

    // Photon-ring compression along the plunging event horizon shadow
    float horizonR = mix(0.06, 1.18, plunge2);
    float ringDist = (r - horizonR) / max(0.048, 0.095 * (1.0 - plunge * 0.45));
    portalRingBoost = exp(-ringDist * ringDist) * smoothstep(0.04, 0.36, u_portal) * (1.0 - smoothstep(0.84, 1.0, u_portal));
    portalHorizonMask = smoothstep(horizonR - 0.035, horizonR + 0.06, r);
    portalVoidFade = 1.0 - smoothstep(0.86, 1.0, u_portal);
  }

  vec2 videoUV = u_uvOffset + warpedCenter * u_uvScale;
  bool inBounds = videoUV.x >= 0.0 && videoUV.x <= 1.0 && videoUV.y >= 0.0 && videoUV.y <= 1.0;

  // Fast 5-tap cross integration (2.6x faster on mobile GPUs while computing
  // anti-aliased luminance, directional edge gradient, AND soft phosphor bloom)
  vec2 cellStep = u_uvScale / u_gridSize;
  vec3 cCenter = sampleVideo(videoUV);
  vec3 nL = sampleVideo(videoUV + vec2(-cellStep.x, 0.0));
  vec3 nR = sampleVideo(videoUV + vec2( cellStep.x, 0.0));
  vec3 nU = sampleVideo(videoUV + vec2(0.0, -cellStep.y));
  vec3 nD = sampleVideo(videoUV + vec2(0.0,  cellStep.y));

  vec3 videoRgb = cCenter * 0.56 + (nL + nR + nU + nD) * 0.11;

  float lL = luma(nL);
  float lR = luma(nR);
  float lU = luma(nU);
  float lD = luma(nD);

  float gx = (lR - lL) * 2.2;
  float gy = (lD - lU) * 2.2;
  float edgeMag = length(vec2(gx, gy));

  // Soft phosphor bloom from luminous neighbor filaments
  vec3 bloomCol = vec3(0.0);
  if (u_bloom > 0.001) {
    vec3 bRing = (nL + nR + nU + nD) * 0.25;
    float bMask = smoothstep(0.28, 0.90, luma(bRing));
    bloomCol = bRing * bMask * u_bloom;
  }

  // Perceptual saturation lift + subtle unsharp micro-contrast
  float baseLuma = luma(videoRgb);
  vec3 vividRgb = mix(vec3(baseLuma), videoRgb, u_saturation);
  float rawLum = baseLuma * u_brightness;
  float edgeBoost = u_edgeAware > 0.5 ? min(edgeMag * 0.22, 0.20) : 0.0;
  float tonedLum = (rawLum / (1.0 + 0.18 * rawLum)) * 1.18 + edgeBoost;
  float contrasted = (tonedLum - 0.5) * u_contrast + 0.5;
  float interactiveLift = (cursorGlow * 0.24 + rippleGlow * 0.30 + portalRingBoost * 0.58) * step(0.004, rawLum + 0.05 + portalRingBoost);
  float lum = clamp(contrasted + interactiveLift, 0.0, 1.0) * portalHorizonMask * portalVoidFade;

  // Select luminance glyph OR directional edge glyph on crisp high-gradient contours
  float charIndex = inBounds ? floor(lum * (u_numChars - 0.001)) : 0.0;
  bool useDirectionalEdge =
    inBounds &&
    u_edgeAware > 0.5 &&
    edgeMag > 0.36 &&
    lum > 0.18 &&
    lum < 0.86 &&
    u_totalAtlasChars >= (u_numChars + 5.0);

  if (useDirectionalEdge) {
    float angle = atan(gy, gx) + 1.5707963;
    float normAng = mod(angle + 3.1415926, 3.1415926) / 3.1415926;
    float dirIdx = 0.0;
    if (normAng < 0.125 || normAng >= 0.875) {
      // Distinguish top contour (─) vs underside shadow contour (_) using screen-space +Y-down gy
      dirIdx = (gy < -0.18 && lum < 0.62) ? 4.0 : 0.0;
    } else if (normAng < 0.375) {
      dirIdx = 3.0; // \
    } else if (normAng < 0.625) {
      dirIdx = 1.0; // │
    } else {
      dirIdx = 2.0; // /
    }
    charIndex = u_numChars + dirIdx;
  }

  vec2 cellPos = fract(v_texCoord * u_gridSize);
  // Generous 1.5px horizontal gutter inset eliminates adjacent-glyph bleed at any mobile zoom
  float safeX = clamp(cellPos.x, 1.5 / ${ATLAS_CELL_W}.0, 1.0 - 1.5 / ${ATLAS_CELL_W}.0);
  float safeY = clamp(cellPos.y, 1.0 / ${ATLAS_CELL_H}.0, 1.0 - 1.0 / ${ATLAS_CELL_H}.0);
  vec2 atlasUV = vec2((charIndex + safeX) / u_totalAtlasChars, safeY);
  float glyphAlpha = texture(u_asciiAtlas, atlasUV).r;

  // Filmic color grade with warm obsidian-gold interactive resonance
  vec3 graded = acesFilm(vividRgb * (0.95 + 0.28 * u_brightness) + bloomCol * 0.45);
  vec3 tintColor = u_colored == 1 ? graded : vec3(0.875, 0.816, 0.698) * max(lum, 0.12);
  vec3 accentBoost = mix(
    tintColor,
    max(tintColor * 1.25, vec3(0.875, 0.816, 0.698)),
    (cursorGlow * 0.52 + rippleGlow * 0.62)
  );

  // Obsidian ground + subtle ambient blend + luminous glyph + soft phosphor halo
  vec3 obsidian = vec3(0.024, 0.027, 0.031);
  vec3 baseBg = mix(obsidian, graded, u_blend) + bloomCol * 0.36;
  float highlightAlpha = u_highlight * 0.45;
  vec3 cellBg = mix(baseBg, graded, highlightAlpha);
  vec3 finalRgb = mix(cellBg, accentBoost, glyphAlpha);
  float rimMask = u_edgeAware > 0.5 ? smoothstep(0.32, 0.92, edgeMag) * smoothstep(0.08, 0.42, lum) : 0.0;
  vec3 rimTint = mix(accentBoost, vec3(0.92, 0.84, 0.68), 0.38);
  finalRgb += rimTint * rimMask * 0.16 * (0.35 + 0.65 * glyphAlpha);
  finalRgb += (cursorGlow * 0.16 + rippleGlow * 0.24) * accentBoost + bloomCol * (0.28 * glyphAlpha);
  if (u_portal > 0.001) {
    vec3 photonTint = mix(accentBoost, vec3(0.95, 0.89, 0.75), 0.45);
    finalRgb += photonTint * portalRingBoost * (0.42 + 0.65 * glyphAlpha);
    finalRgb = mix(obsidian, finalRgb, portalHorizonMask * portalVoidFade);
  }

  fragColor = vec4(clamp(finalRgb, 0.0, 1.0), 1.0);
}
`

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function resolveColumns(width: number, numColumns?: number) {
  const densityScale = numColumns ? clamp(numColumns / 120, 0.72, 1.48) : 1
  if (width >= 1100 && numColumns) {
    return clamp(numColumns, 32, Math.floor(width / 3.8))
  }
  // Keep every individual ASCII glyph unmistakably crisp & legible on portrait phones (58-78 cols)
  const baseCellPx = width <= 480 ? 5.65 : width <= 640 ? 5.35 : 5.05
  const targetCellPx = clamp(baseCellPx / Math.sqrt(densityScale), 4.6, 6.2)
  const idealCols = Math.round(width / targetCellPx)
  const mobileCap = width <= 520 ? 80 : width <= 768 ? 112 : 164
  const maxCols = numColumns ? Math.min(Math.max(numColumns, 64), mobileCap) : mobileCap
  return clamp(idealCols, 44, maxCols)
}

function computeUvTransform(
  containerWidth: number,
  containerHeight: number,
  sourceWidth: number,
  sourceHeight: number,
  fitMode: 'cover' | 'ambient',
  focalY: number,
) {
  const containerAspect = containerWidth / containerHeight
  const sourceAspect = sourceWidth / sourceHeight

  // On tall portrait viewports, fill the frame cleanly (never squash into a thin horizontal ribbon!)
  if (fitMode === 'ambient' && containerAspect < sourceAspect * 0.72) {
    // Full-bleed vertical fill with balanced horizontal framing centered on the subject
    const coverScaleX = containerAspect / sourceAspect
    // Slightly widen horizontal view vs raw cover (max 1.18x) so the accretion ring sits grandly in portrait
    const scaleX = clamp(coverScaleX * 1.16, coverScaleX, 0.88)
    const scaleY = scaleX * (sourceAspect / containerAspect)
    const offsetX = (1 - scaleX) * 0.5
    // Anchor subject smoothly in upper-center above mobile hero headline
    const offsetY = clamp(0.5 - focalY * scaleY, -(scaleY - 1) * 0.35, 0.04)
    return {
      offsetX,
      offsetY,
      scaleX,
      scaleY,
      featherY: scaleY > 1.02 ? 0.08 : 0,
    }
  }

  if (sourceAspect > containerAspect) {
    const scaleX = containerAspect / sourceAspect
    return {
      offsetX: (1 - scaleX) * 0.5,
      offsetY: 0,
      scaleX,
      scaleY: 1,
      featherY: 0,
    }
  }

  const scaleY = sourceAspect / containerAspect
  return {
    offsetX: 0,
    offsetY: (1 - scaleY) * focalY,
    scaleX: 1,
    scaleY,
    featherY: 0,
  }
}

function normalizeSegments(
  playSegments: VideoToAsciiProps['playSegments'],
  loopStart: number,
  loopEnd?: number,
) {
  if (playSegments && playSegments.length > 0) {
    return playSegments
      .filter((segment) => segment.end > segment.start)
      .sort((left, right) => left.start - right.start)
  }

  if (loopEnd !== undefined && loopEnd > loopStart) {
    return [{ start: loopStart, end: loopEnd }]
  }

  return []
}

type GlResources = {
  gl: WebGL2RenderingContext
  program: WebGLProgram
  vao: WebGLVertexArrayObject | null
  posBuffer: WebGLBuffer | null
  texBuffer: WebGLBuffer | null
  videoTex: WebGLTexture
  atlasTex: WebGLTexture
  atlasCharsetKey: string
  totalAtlasChars: number
  uniforms: {
    u_video: WebGLUniformLocation | null
    u_asciiAtlas: WebGLUniformLocation | null
    u_gridSize: WebGLUniformLocation | null
    u_numChars: WebGLUniformLocation | null
    u_totalAtlasChars: WebGLUniformLocation | null
    u_uvOffset: WebGLUniformLocation | null
    u_uvScale: WebGLUniformLocation | null
    u_featherY: WebGLUniformLocation | null
    u_colored: WebGLUniformLocation | null
    u_blend: WebGLUniformLocation | null
    u_highlight: WebGLUniformLocation | null
    u_brightness: WebGLUniformLocation | null
    u_contrast: WebGLUniformLocation | null
    u_saturation: WebGLUniformLocation | null
    u_bloom: WebGLUniformLocation | null
    u_edgeAware: WebGLUniformLocation | null
    u_lensing: WebGLUniformLocation | null
    u_mouse: WebGLUniformLocation | null
    u_trailLength: WebGLUniformLocation | null
    u_trail: Array<WebGLUniformLocation | null>
    u_ripples: Array<WebGLUniformLocation | null>
    u_time: WebGLUniformLocation | null
    u_rippleEnabled: WebGLUniformLocation | null
    u_rippleSpeed: WebGLUniformLocation | null
    u_portal: WebGLUniformLocation | null
    u_portalCenter: WebGLUniformLocation | null
    u_aspect: WebGLUniformLocation | null
  }
}

function compileGlShader(gl: WebGL2RenderingContext, source: string, type: number) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function buildAtlasTexture(gl: WebGL2RenderingContext, chars: string[]) {
  const allChars = [...chars, ...EDGE_GLYPHS]
  const maxTexSize = (gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) || 4096
  const cellW = Math.min(ATLAS_CELL_W, Math.max(16, Math.floor(maxTexSize / allChars.length)))
  const cellH = Math.round((cellW / ATLAS_CELL_W) * ATLAS_CELL_H)

  const atlasCanvas = document.createElement('canvas')
  atlasCanvas.width = cellW * allChars.length
  atlasCanvas.height = cellH
  const ctx = atlasCanvas.getContext('2d')
  if (!ctx) return null

  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, atlasCanvas.width, atlasCanvas.height)
  ctx.fillStyle = '#fff'
  ctx.font = `500 ${Math.round(cellH * 0.82)}px "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  for (let i = 0; i < allChars.length; i += 1) {
    const ch = allChars[i] ?? ' '
    if (ch !== ' ') {
      ctx.fillText(ch, i * cellW + cellW * 0.5, cellH * 0.52)
    }
  }

  const tex = gl.createTexture()
  if (!tex) return null
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas)
  // LINEAR without mipmaps prevents cross-glyph horizontal bleeding on small mobile cells
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return { tex, totalChars: allChars.length }
}

function createGlResources(
  canvas: HTMLCanvasElement,
  chars: string[],
  charsetKey: string,
): GlResources | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'default',
    preserveDrawingBuffer: false,
  })
  if (!gl) return null

  const vs = compileGlShader(gl, VERTEX_SHADER, gl.VERTEX_SHADER)
  const fs = compileGlShader(gl, FRAGMENT_SHADER, gl.FRAGMENT_SHADER)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }

  const program = gl.createProgram()
  if (!program) {
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    return null
  }

  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }

  gl.useProgram(program)

  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)

  const positions = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1])
  const texCoords = new Float32Array([0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0])

  const posBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW)
  const posLoc = gl.getAttribLocation(program, 'a_position')
  gl.enableVertexAttribArray(posLoc)
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

  const texBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, texBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, texCoords, gl.STATIC_DRAW)
  const texLoc = gl.getAttribLocation(program, 'a_texCoord')
  gl.enableVertexAttribArray(texLoc)
  gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 0, 0)

  const videoTex = gl.createTexture()
  const atlasResult = buildAtlasTexture(gl, chars)
  if (!videoTex || !atlasResult) {
    if (videoTex) gl.deleteTexture(videoTex)
    if (atlasResult) gl.deleteTexture(atlasResult.tex)
    gl.deleteProgram(program)
    return null
  }
  const { tex: atlasTex, totalChars: totalAtlasChars } = atlasResult

  gl.bindTexture(gl.TEXTURE_2D, videoTex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const get = (name: string) => gl.getUniformLocation(program, name)

  const uniforms: GlResources['uniforms'] = {
    u_video: get('u_video'),
    u_asciiAtlas: get('u_asciiAtlas'),
    u_gridSize: get('u_gridSize'),
    u_numChars: get('u_numChars'),
    u_totalAtlasChars: get('u_totalAtlasChars'),
    u_uvOffset: get('u_uvOffset'),
    u_uvScale: get('u_uvScale'),
    u_featherY: get('u_featherY'),
    u_colored: get('u_colored'),
    u_blend: get('u_blend'),
    u_highlight: get('u_highlight'),
    u_brightness: get('u_brightness'),
    u_contrast: get('u_contrast'),
    u_saturation: get('u_saturation'),
    u_bloom: get('u_bloom'),
    u_edgeAware: get('u_edgeAware'),
    u_lensing: get('u_lensing'),
    u_mouse: get('u_mouse'),
    u_trailLength: get('u_trailLength'),
    u_trail: Array.from({ length: MAX_TRAIL_LENGTH }, (_, i) => get(`u_trail[${i}]`)),
    u_ripples: Array.from({ length: MAX_RIPPLES }, (_, i) => get(`u_ripples[${i}]`)),
    u_time: get('u_time'),
    u_rippleEnabled: get('u_rippleEnabled'),
    u_rippleSpeed: get('u_rippleSpeed'),
    u_portal: get('u_portal'),
    u_portalCenter: get('u_portalCenter'),
    u_aspect: get('u_aspect'),
  }

  gl.uniform1i(uniforms.u_video, 0)
  gl.uniform1i(uniforms.u_asciiAtlas, 1)

  return {
    gl,
    program,
    vao,
    posBuffer,
    texBuffer,
    videoTex,
    atlasTex,
    atlasCharsetKey: charsetKey,
    totalAtlasChars,
    uniforms,
  }
}

function disposeGlResources(res: GlResources | null) {
  if (!res) return
  const { gl } = res
  if (gl.isContextLost()) return
  gl.deleteTexture(res.videoTex)
  gl.deleteTexture(res.atlasTex)
  if (res.posBuffer) gl.deleteBuffer(res.posBuffer)
  if (res.texBuffer) gl.deleteBuffer(res.texBuffer)
  if (res.vao) gl.deleteVertexArray(res.vao)
  gl.deleteProgram(res.program)
}

export default function LocalVideo2Ascii({
  src,
  poster,
  numColumns,
  colored = true,
  blend = 0,
  highlight = 0,
  brightness = 1,
  saturation = 1.18,
  bloom = 0.28,
  edgeAware = true,
  lensing = 0,
  charset = 'standard',
  enableMouse = false,
  listenWindowPointer = false,
  trailLength = 10,
  enableRipple = false,
  rippleSpeed = 36,
  isPlaying = true,
  autoPlay = true,
  enableSpacebarToggle = false,
  showStats = false,
  className = '',
  priority = false,
  playOnlyWhenVisible = true,
  loopStart = 0,
  loopEnd,
  playSegments,
  fitMode = 'cover',
  focalY = 0.5,
  posterTime = 0.2,
  portalActive = false,
  portalDurationMs = 920,
  portalCenter = [0.5, 0.36],
}: VideoToAsciiProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const posterImgRef = useRef<HTMLImageElement | null>(null)
  const posterUploadedRef = useRef(false)
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const glResRef = useRef<GlResources | null>(null)
  const fallback2dRef = useRef(false)

  const animationFrameRef = useRef<number | null>(null)
  const lastUploadedVideoTimeRef = useRef(-1)
  const lastUploadTimestampRef = useRef(0)
  const uploadFailCountRef = useRef(0)
  const hasUploadedTextureRef = useRef(false)
  const forceRedrawRef = useRef(true)
  const hasRenderedFrameRef = useRef(false)
  const loadedSrcRef = useRef<string | null>(null)
  const inFlightPlayRef = useRef(false)
  const pauseRecoveryCountRef = useRef(0)
  const fpsWindowRef = useRef({ lastTimestamp: 0, frames: 0 })

  const mousePosRef = useRef<{ x: number; y: number }>({ x: -1, y: -1 })
  const trailRef = useRef<Array<{ x: number; y: number }>>([])
  const ripplesRef = useRef<Array<{ x: number; y: number; start: number; active: number }>>([])
  const interactionActiveUntilRef = useRef(0)
  const portalStartRef = useRef<number | null>(null)
  const portalActiveRef = useRef(portalActive)
  const portalDurationRef = useRef(portalDurationMs)
  const portalCenterRef = useRef(portalCenter)

  const [prevSrc, setPrevSrc] = useState(src)
  const [prevIsPlaying, setPrevIsPlaying] = useState(isPlaying)
  const [fps, setFps] = useState(0)
  const [localPlaying, setLocalPlaying] = useState(isPlaying)
  const [isVisible, setIsVisible] = useState(
    () => priority || !playOnlyWhenVisible || typeof IntersectionObserver === 'undefined',
  )
  const [shouldLoadVideo, setShouldLoadVideo] = useState(
    () => priority || !playOnlyWhenVisible || typeof IntersectionObserver === 'undefined',
  )
  const [hasRenderedFrame, setHasRenderedFrame] = useState(false)

  if (prevIsPlaying !== isPlaying) {
    setPrevIsPlaying(isPlaying)
    setLocalPlaying(isPlaying)
  }

  if (prevSrc !== src) {
    setPrevSrc(src)
    setFps(0)
    setIsVisible(priority)
    setShouldLoadVideo(priority)
    setHasRenderedFrame(false)
  }

  const chars = useMemo(() => [...ASCII_CHARSETS[charset].chars], [charset])
  const shouldPlay = localPlaying && (!playOnlyWhenVisible || isVisible)
  const segments = useMemo(
    () => normalizeSegments(playSegments, loopStart, loopEnd),
    [loopEnd, loopStart, playSegments],
  )
  const usesLoopWindow = segments.length > 0

  const setVideoNode = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node
    if (node) {
      // Set DOM properties + attributes synchronously at element creation before autoplay evaluation
      node.muted = true
      node.defaultMuted = true
      node.playsInline = true
      node.setAttribute('muted', '')
      node.setAttribute('playsinline', '')
      node.setAttribute('webkit-playsinline', 'true')
    }
  }, [])

  useEffect(() => {
    lastUploadedVideoTimeRef.current = -1
    lastUploadTimestampRef.current = 0
    uploadFailCountRef.current = 0
    hasUploadedTextureRef.current = false
    posterUploadedRef.current = false
    forceRedrawRef.current = true
    hasRenderedFrameRef.current = false
    inFlightPlayRef.current = false
    pauseRecoveryCountRef.current = 0
    fpsWindowRef.current = { lastTimestamp: 0, frames: 0 }
  }, [src])

  // Load lightweight WebP poster immediately so frame 0 renders crisp GPU ASCII before video buffers
  useEffect(() => {
    posterImgRef.current = null
    posterUploadedRef.current = false
    if (!poster) return
    let cancelled = false
    const img = new Image()
    if (isCrossOriginSrc(poster)) {
      img.crossOrigin = 'anonymous'
    }
    img.decoding = 'async'
    img.onload = () => {
      if (cancelled || img.naturalWidth === 0 || img.naturalHeight === 0) return
      posterImgRef.current = img
      forceRedrawRef.current = true
      window.requestAnimationFrame((ts) => {
        if (!cancelled) drawFrameRef.current(ts)
      })
    }
    img.src = poster
    return () => {
      cancelled = true
    }
  }, [poster])

  useEffect(() => {
    return () => {
      disposeGlResources(glResRef.current)
      glResRef.current = null
    }
  }, [])

  // Handle WebGL context loss/restoration on mobile browsers
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const onContextLost = (event: Event) => {
      event.preventDefault()
      glResRef.current = null
      hasUploadedTextureRef.current = false
      forceRedrawRef.current = true
    }

    const onContextRestored = () => {
      glResRef.current = null
      hasUploadedTextureRef.current = false
      forceRedrawRef.current = true
    }

    canvas.addEventListener('webglcontextlost', onContextLost)
    canvas.addEventListener('webglcontextrestored', onContextRestored)
    return () => {
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)
    }
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    if (!playOnlyWhenVisible || typeof IntersectionObserver === 'undefined') {
      return
    }

    const loadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShouldLoadVideo(true)
        }
      },
      {
        rootMargin: '55% 0px',
        threshold: 0.01,
      },
    )

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry && entry.isIntersecting)
        setIsVisible(visible)
        if (visible) {
          setShouldLoadVideo(true)
          forceRedrawRef.current = true
        }
      },
      {
        rootMargin: '40px 0px',
        threshold: 0.01,
      },
    )

    loadObserver.observe(container)
    visibilityObserver.observe(container)

    return () => {
      loadObserver.disconnect()
      visibilityObserver.disconnect()
    }
  }, [playOnlyWhenVisible, priority])

  const syncToSegment = useCallback(
    (video: HTMLVideoElement) => {
      if (!usesLoopWindow) return
      const firstSegment = segments[0]
      if (!firstSegment) return

      const currentTime = video.currentTime
      for (let index = 0; index < segments.length; index += 1) {
        const segment = segments[index]
        if (!segment) continue
        if (currentTime < segment.start) {
          video.currentTime = segment.start
          return
        }
        if (currentTime >= segment.start && currentTime < segment.end - 0.02) {
          return
        }
        const nextSegment = segments[index + 1]
        if (currentTime >= segment.end - 0.02 && currentTime < (nextSegment?.start ?? Infinity)) {
          video.currentTime = nextSegment?.start ?? firstSegment.start
          return
        }
      }
      video.currentTime = firstSegment.start
    },
    [segments, usesLoopWindow],
  )

  const drawCanvas2DFallback = useCallback(
    (
      canvas: HTMLCanvasElement,
      source: HTMLVideoElement | HTMLImageElement,
      sourceWidth: number,
      sourceHeight: number,
      width: number,
      height: number,
      dpr: number,
      cols: number,
      rows: number,
    ) => {
      const ctx = canvas.getContext('2d')
      if (!ctx) return false

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = '#060708'
      ctx.fillRect(0, 0, width, height)

      const uv = computeUvTransform(
        width,
        height,
        sourceWidth,
        sourceHeight,
        fitMode,
        focalY,
      )

      if (!sampleCanvasRef.current) {
        sampleCanvasRef.current = document.createElement('canvas')
      }
      const sampleCanvas = sampleCanvasRef.current
      sampleCanvas.width = cols
      sampleCanvas.height = rows
      const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })
      if (!sampleCtx) return false

      sampleCtx.fillStyle = '#060708'
      sampleCtx.fillRect(0, 0, cols, rows)

      const sx = clamp(uv.offsetX, 0, 1) * sourceWidth
      const sy = clamp(uv.offsetY, 0, 1) * sourceHeight
      const sw = clamp(uv.scaleX, 0.01, 1) * sourceWidth
      const sh = clamp(uv.scaleY, 0.01, 1) * sourceHeight
      const dy = uv.offsetY < 0 ? (-uv.offsetY / uv.scaleY) * rows : 0
      const dh = Math.min(rows - dy, rows / Math.max(uv.scaleY, 1))

      sampleCtx.drawImage(source, sx, sy, sw, sh, 0, dy, cols, dh)
      const imageData = sampleCtx.getImageData(0, 0, cols, rows).data

      const charWidth = width / cols
      const cellHeight = height / rows
      ctx.font = `500 ${cellHeight * 0.94}px "SFMono-Regular", ui-monospace, Menlo, Monaco, monospace`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'left'

      const highlightStrength = clamp(highlight / 100, 0, 1)

      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const idx = (y * cols + x) * 4
          const r = imageData[idx] ?? 0
          const g = imageData[idx + 1] ?? 0
          const b = imageData[idx + 2] ?? 0

          const rawLuminance = ((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255) * brightness
          const contrasted = (rawLuminance - 0.5) * CONTRAST_BOOST + 0.5
          const luminance = clamp(contrasted, 0, 1)

          const charIndex = Math.min(chars.length - 1, Math.floor(luminance * (chars.length - 1)))
          const char = chars[charIndex] || ' '
          const drawX = x * charWidth
          const drawY = y * cellHeight

          if (highlightStrength > 0) {
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${highlightStrength * 0.45})`
            ctx.fillRect(drawX, drawY, charWidth + 0.4, cellHeight + 0.4)
          }

          if (char !== ' ') {
            ctx.fillStyle = colored ? `rgb(${r}, ${g}, ${b})` : 'rgb(163, 255, 163)'
            ctx.fillText(char, drawX, drawY)
          }
        }
      }

      return true
    },
    [brightness, chars, colored, fitMode, focalY, highlight],
  )

  const drawFrame = useCallback(
    (timestamp = performance.now()) => {
      const container = containerRef.current
      const canvas = canvasRef.current
      const video = videoRef.current
      if (!container || !canvas || !video) {
        return false
      }

      const videoReady =
        video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0
      const posterImg = posterImgRef.current
      const posterReady =
        !videoReady &&
        posterImg !== null &&
        posterImg.complete &&
        posterImg.naturalWidth > 0 &&
        posterImg.naturalHeight > 0

      if (!videoReady && !posterReady) {
        return false
      }

      if (videoReady && usesLoopWindow && !video.paused) {
        syncToSegment(video)
      }

      const sourceWidth = videoReady ? video.videoWidth : posterImg!.naturalWidth
      const sourceHeight = videoReady ? video.videoHeight : posterImg!.naturalHeight

      const width = Math.max(1, container.clientWidth)
      const height = Math.max(1, container.clientHeight)
      const dprLimit = width <= 640 ? MOBILE_DPR_LIMIT : OUTPUT_DPR_LIMIT
      const dpr = Math.min(window.devicePixelRatio || 1, dprLimit)
      const targetPixelW = Math.max(1, Math.floor(width * dpr))
      const targetPixelH = Math.max(1, Math.floor(height * dpr))

      const sizeChanged = canvas.width !== targetPixelW || canvas.height !== targetPixelH
      if (sizeChanged) {
        canvas.width = targetPixelW
        canvas.height = targetPixelH
        canvas.style.width = `${width}px`
        canvas.style.height = `${height}px`
        forceRedrawRef.current = true
      }

      const hasActiveInteraction = timestamp < interactionActiveUntilRef.current || portalActiveRef.current
      // On iOS Safari, video.currentTime ticks coarsely (~250ms) even while frames decode at 24-30fps;
      // refresh playing videos at smooth 30fps cadence on mobile / 60fps on desktop regardless.
      const minFrameInterval = width <= 640 ? 32 : 16
      const playingTickReady =
        videoReady &&
        !video.paused &&
        !video.ended &&
        timestamp - lastUploadTimestampRef.current >= minFrameInterval
      const videoAdvanced =
        videoReady &&
        (video.currentTime !== lastUploadedVideoTimeRef.current || playingTickReady)
      const needsPosterUpload = posterReady && !posterUploadedRef.current

      if (
        !videoAdvanced &&
        !needsPosterUpload &&
        !forceRedrawRef.current &&
        !hasActiveInteraction &&
        hasRenderedFrameRef.current
      ) {
        return false
      }

      const cols = resolveColumns(width, numColumns)
      const estimatedFontSize = width / (cols * CHAR_WIDTH_RATIO)
      const rows = Math.max(1, Math.ceil(height / estimatedFontSize))

      let drew = false

      if (!fallback2dRef.current) {
        let res = glResRef.current
        if (!res || res.gl.isContextLost()) {
          res = createGlResources(canvas, chars, charset)
          glResRef.current = res
          hasUploadedTextureRef.current = false
          posterUploadedRef.current = false
        } else if (res.atlasCharsetKey !== charset) {
          const nextAtlas = buildAtlasTexture(res.gl, chars)
          if (nextAtlas) {
            res.gl.deleteTexture(res.atlasTex)
            res.atlasTex = nextAtlas.tex
            res.totalAtlasChars = nextAtlas.totalChars
            res.atlasCharsetKey = charset
          }
        }

        if (!res) {
          fallback2dRef.current = true
        } else {
          const { gl, uniforms } = res
          gl.useProgram(res.program)
          gl.bindVertexArray(res.vao)
          gl.viewport(0, 0, targetPixelW, targetPixelH)

          gl.activeTexture(gl.TEXTURE0)
          gl.bindTexture(gl.TEXTURE_2D, res.videoTex)
          if (videoReady && (videoAdvanced || !hasUploadedTextureRef.current)) {
            try {
              gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video)
              lastUploadedVideoTimeRef.current = video.currentTime
              lastUploadTimestampRef.current = timestamp
              uploadFailCountRef.current = 0
              hasUploadedTextureRef.current = true
              posterUploadedRef.current = true
            } catch {
              uploadFailCountRef.current += 1
              if (uploadFailCountRef.current >= 2) {
                fallback2dRef.current = true
                forceRedrawRef.current = true
              }
              return false
            }
          } else if (posterReady && !posterUploadedRef.current) {
            try {
              gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, posterImg!)
              posterUploadedRef.current = true
            } catch {
              return false
            }
          }

          gl.activeTexture(gl.TEXTURE1)
          gl.bindTexture(gl.TEXTURE_2D, res.atlasTex)

          const uv = computeUvTransform(
            width,
            height,
            sourceWidth,
            sourceHeight,
            fitMode,
            focalY,
          )

          gl.uniform2f(uniforms.u_gridSize, cols, rows)
          gl.uniform1f(uniforms.u_numChars, chars.length)
          gl.uniform1f(uniforms.u_totalAtlasChars, res.totalAtlasChars)
          gl.uniform2f(uniforms.u_uvOffset, uv.offsetX, uv.offsetY)
          gl.uniform2f(uniforms.u_uvScale, uv.scaleX, uv.scaleY)
          gl.uniform1f(uniforms.u_featherY, uv.featherY)

          gl.uniform1i(uniforms.u_colored, colored ? 1 : 0)
          gl.uniform1f(uniforms.u_blend, clamp(blend / 100, 0, 1))
          gl.uniform1f(uniforms.u_highlight, clamp(highlight / 100, 0, 1))
          gl.uniform1f(uniforms.u_brightness, brightness)
          gl.uniform1f(uniforms.u_contrast, CONTRAST_BOOST)
          gl.uniform1f(uniforms.u_saturation, saturation)
          gl.uniform1f(uniforms.u_bloom, bloom)
          gl.uniform1f(uniforms.u_edgeAware, edgeAware ? 1 : 0)
          gl.uniform1f(uniforms.u_lensing, lensing)

          const mp = enableMouse ? mousePosRef.current : { x: -1, y: -1 }
          gl.uniform2f(uniforms.u_mouse, mp.x, mp.y)

          const activeTrail = enableMouse
            ? Math.min(trailRef.current.length, clamp(trailLength, 0, MAX_TRAIL_LENGTH))
            : 0
          gl.uniform1i(uniforms.u_trailLength, activeTrail)
          for (let i = 0; i < activeTrail; i += 1) {
            const pt = trailRef.current[i]
            const loc = uniforms.u_trail[i]
            if (pt && loc) {
              gl.uniform2f(loc, pt.x, pt.y)
            }
          }

          const nowSec = timestamp / 1000
          gl.uniform1f(uniforms.u_time, nowSec)
          gl.uniform1f(uniforms.u_rippleEnabled, enableRipple ? 1 : 0)
          gl.uniform1f(uniforms.u_rippleSpeed, rippleSpeed)

          let portalProgress = 0
          if (portalActiveRef.current) {
            if (portalStartRef.current === null) {
              portalStartRef.current = timestamp
            }
            const dur = Math.max(120, portalDurationRef.current)
            portalProgress = clamp((timestamp - portalStartRef.current) / dur, 0, 1)
          } else {
            portalStartRef.current = null
          }
          gl.uniform1f(uniforms.u_portal, portalProgress)
          gl.uniform2f(uniforms.u_portalCenter, portalCenterRef.current[0], portalCenterRef.current[1])
          gl.uniform1f(uniforms.u_aspect, width / Math.max(1, height))

          if (enableRipple) {
            for (let i = 0; i < MAX_RIPPLES; i += 1) {
              const rp = ripplesRef.current[i]
              const loc = uniforms.u_ripples[i]
              if (!loc) continue
              if (rp && rp.active > 0.5 && nowSec - rp.start < 1.5) {
                gl.uniform4f(loc, rp.x, rp.y, rp.start, 1)
              } else {
                if (rp) rp.active = 0
                gl.uniform4f(loc, 0, 0, 0, 0)
              }
            }
          }

          gl.drawArrays(gl.TRIANGLES, 0, 6)
          drew = true
        }
      }

      if (fallback2dRef.current) {
        if (videoReady) {
          lastUploadedVideoTimeRef.current = video.currentTime
          lastUploadTimestampRef.current = timestamp
        }
        posterUploadedRef.current = true
        drew = drawCanvas2DFallback(
          canvas,
          videoReady ? video : posterImg!,
          sourceWidth,
          sourceHeight,
          width,
          height,
          dpr,
          cols,
          rows,
        )
      }

      if (drew) {
        forceRedrawRef.current = false
        if (!hasRenderedFrameRef.current) {
          hasRenderedFrameRef.current = true
          setHasRenderedFrame(true)
        }
      }

      return drew
    },
    [
      blend,
      bloom,
      brightness,
      chars,
      charset,
      colored,
      drawCanvas2DFallback,
      edgeAware,
      enableMouse,
      enableRipple,
      fitMode,
      focalY,
      highlight,
      lensing,
      numColumns,
      rippleSpeed,
      saturation,
      syncToSegment,
      trailLength,
      usesLoopWindow,
    ],
  )

  const drawFrameRef = useRef(drawFrame)
  useEffect(() => {
    drawFrameRef.current = drawFrame
  }, [drawFrame])

  const shouldPlayRef = useRef(shouldPlay)
  useEffect(() => {
    shouldPlayRef.current = shouldPlay
  }, [shouldPlay])

  const [portalCenterX, portalCenterY] = portalCenter
  useEffect(() => {
    portalActiveRef.current = portalActive
    portalDurationRef.current = portalDurationMs
    portalCenterRef.current = [portalCenterX, portalCenterY]
    if (portalActive) {
      portalStartRef.current = null
      forceRedrawRef.current = true
      const video = videoRef.current
      if (video && video.paused) {
        void video.play().catch(() => {})
      }
    } else {
      portalStartRef.current = null
      forceRedrawRef.current = true
    }
  }, [portalActive, portalCenterX, portalCenterY, portalDurationMs])

  useEffect(() => {
    forceRedrawRef.current = true
    if (!shouldPlay) {
      const id = window.requestAnimationFrame((ts) => {
        drawFrameRef.current(ts)
      })
      return () => window.cancelAnimationFrame(id)
    }
  }, [drawFrame, shouldPlay])

  // Main render loop (always rAF when visible/interactive: avoids iOS Safari rVFC stalls on loop/resume)
  useEffect(() => {
    if (!shouldLoadVideo) return
    const hasInteractiveFeatures = enableMouse || enableRipple || portalActive
    if (!shouldPlay && !hasInteractiveFeatures) return

    let cancelled = false

    const updateFps = (timestamp: number) => {
      if (!showStats) return
      const state = fpsWindowRef.current
      if (state.lastTimestamp === 0) {
        state.lastTimestamp = timestamp
      }
      state.frames += 1
      const elapsed = timestamp - state.lastTimestamp
      if (elapsed >= 500) {
        setFps(Math.round((state.frames * 1000) / elapsed))
        state.lastTimestamp = timestamp
        state.frames = 0
      }
    }

    const tick = (timestamp: number) => {
      if (cancelled) return
      if (
        shouldPlay ||
        portalActiveRef.current ||
        timestamp < interactionActiveUntilRef.current ||
        forceRedrawRef.current
      ) {
        if (drawFrameRef.current(timestamp)) {
          updateFps(timestamp)
        }
      }
      animationFrameRef.current = window.requestAnimationFrame(tick)
    }

    animationFrameRef.current = window.requestAnimationFrame(tick)

    return () => {
      cancelled = true
      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }
    }
  }, [enableMouse, enableRipple, portalActive, shouldLoadVideo, shouldPlay, showStats])

  // Unified video loading, playback, looping, and iOS Safari / Low Power Mode recovery
  useEffect(() => {
    const video = videoRef.current
    if (!video || !shouldLoadVideo) return

    let cancelled = false
    let pauseRecoveryTimer: number | null = null
    let removeGestureFallback: (() => void) | null = null

    const clearGestureFallback = () => {
      removeGestureFallback?.()
      removeGestureFallback = null
    }

    const configureInlineMuted = () => {
      video.muted = true
      video.defaultMuted = true
      video.playsInline = true
      video.setAttribute('muted', '')
      video.setAttribute('playsinline', '')
      video.setAttribute('webkit-playsinline', 'true')
    }

    const seekForStaticFrame = () => {
      const target = segments[0]?.start ?? posterTime
      if (video.duration && Number.isFinite(video.duration)) {
        const clampedTarget = clamp(target, 0, Math.max(0, video.duration - 0.05))
        if (Math.abs(video.currentTime - clampedTarget) > 0.05) {
          try {
            video.currentTime = clampedTarget
          } catch {
            /* ignore seek before ready */
          }
        }
      }
      lastUploadedVideoTimeRef.current = -1
      forceRedrawRef.current = true
      window.requestAnimationFrame((ts) => {
        if (!cancelled) drawFrameRef.current(ts)
      })
    }

    const attachGestureFallback = () => {
      if (removeGestureFallback) return
      const onGesture = () => {
        if (cancelled) {
          clearGestureFallback()
          return
        }
        if (!shouldPlayRef.current) return
        configureInlineMuted()
        const p = video.play()
        if (p !== undefined) {
          p.then(() => {
            clearGestureFallback()
          }).catch(() => {
            /* keep listener until a user gesture actually unlocks playback */
          })
        } else {
          clearGestureFallback()
        }
      }
      // touchend / pointerup / click satisfy iOS Safari user-activation rules (touchstart alone does not)
      window.addEventListener('touchend', onGesture, { passive: true })
      window.addEventListener('pointerup', onGesture, { passive: true })
      window.addEventListener('click', onGesture, { passive: true })
      window.addEventListener('keydown', onGesture, { passive: true })
      removeGestureFallback = () => {
        window.removeEventListener('touchend', onGesture)
        window.removeEventListener('pointerup', onGesture)
        window.removeEventListener('click', onGesture)
        window.removeEventListener('keydown', onGesture)
      }
    }

    const attemptPlay = () => {
      if (cancelled) return

      if (!autoPlay && !shouldPlayRef.current) {
        video.pause()
        seekForStaticFrame()
        return
      }

      if (!shouldPlayRef.current) return

      configureInlineMuted()

      if (!video.paused && !video.ended) {
        return
      }

      if (inFlightPlayRef.current) return
      inFlightPlayRef.current = true

      const playPromise = video.play()
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            inFlightPlayRef.current = false
            pauseRecoveryCountRef.current = 0
            clearGestureFallback()
          })
          .catch((error: unknown) => {
            inFlightPlayRef.current = false
            const name = error instanceof Error ? error.name : ''
            if (name === 'AbortError') return
            // iOS Low Power Mode or strict autoplay gate: show poster/frame and unlock on first tap
            if (!hasRenderedFrameRef.current) {
              seekForStaticFrame()
            }
            attachGestureFallback()
          })
      } else {
        inFlightPlayRef.current = false
      }
    }

    configureInlineMuted()
    // Only call video.load() when src dynamically switches after a prior src was already loaded;
    // calling load() on first mount/lazy-enable aborts the browser's native autoplay fetch on iOS.
    if (loadedSrcRef.current === null) {
      loadedSrcRef.current = src
    } else if (loadedSrcRef.current !== src) {
      loadedSrcRef.current = src
      video.load()
    }

    const handleLoadedMetadata = () => {
      if (usesLoopWindow) {
        syncToSegment(video)
      }
    }

    const handleReady = () => {
      lastUploadedVideoTimeRef.current = -1
      forceRedrawRef.current = true
      window.requestAnimationFrame((ts) => {
        if (!cancelled) drawFrameRef.current(ts)
      })
      attemptPlay()
    }

    const handlePlaying = () => {
      pauseRecoveryCountRef.current = 0
      clearGestureFallback()
      lastUploadedVideoTimeRef.current = -1
      forceRedrawRef.current = true
      window.requestAnimationFrame((ts) => {
        if (!cancelled) drawFrameRef.current(ts)
      })
    }

    const handleTimeUpdate = () => {
      if (!hasRenderedFrameRef.current) {
        forceRedrawRef.current = true
        window.requestAnimationFrame((ts) => {
          if (!cancelled) drawFrameRef.current(ts)
        })
      }
    }

    const handleSeeked = () => {
      lastUploadedVideoTimeRef.current = -1
      forceRedrawRef.current = true
      window.requestAnimationFrame((ts) => {
        if (!cancelled) drawFrameRef.current(ts)
      })
    }

    const handleEnded = () => {
      if (!shouldPlayRef.current) return
      try {
        video.currentTime = usesLoopWindow ? (segments[0]?.start ?? 0) : 0
      } catch {
        /* ignore */
      }
      lastUploadedVideoTimeRef.current = -1
      forceRedrawRef.current = true
      attemptPlay()
    }

    const handleStalledOrSuspend = () => {
      if (shouldPlayRef.current && video.paused && video.readyState >= 2) {
        attemptPlay()
      }
    }

    const handlePause = () => {
      if (
        cancelled ||
        !shouldPlayRef.current ||
        document.visibilityState !== 'visible' ||
        video.ended ||
        video.readyState < 2
      ) {
        return
      }
      // Recover from unexpected mobile Safari background/scroll pauses (bounded)
      if (pauseRecoveryCountRef.current >= 4) return
      pauseRecoveryCountRef.current += 1
      if (pauseRecoveryTimer !== null) {
        window.clearTimeout(pauseRecoveryTimer)
      }
      pauseRecoveryTimer = window.setTimeout(() => {
        pauseRecoveryTimer = null
        if (!cancelled && shouldPlayRef.current && video.paused) {
          attemptPlay()
        }
      }, 220)
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        pauseRecoveryCountRef.current = 0
        lastUploadedVideoTimeRef.current = -1
        forceRedrawRef.current = true
        attemptPlay()
      }
    }

    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('loadeddata', handleReady)
    video.addEventListener('canplay', handleReady)
    video.addEventListener('playing', handlePlaying)
    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('seeked', handleSeeked)
    video.addEventListener('ended', handleEnded)
    video.addEventListener('stalled', handleStalledOrSuspend)
    video.addEventListener('suspend', handleStalledOrSuspend)
    video.addEventListener('pause', handlePause)
    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('pageshow', handleVisibility)

    if (video.readyState >= 2) {
      handleReady()
    } else if (shouldPlayRef.current) {
      attemptPlay()
    }

    return () => {
      cancelled = true
      if (pauseRecoveryTimer !== null) {
        window.clearTimeout(pauseRecoveryTimer)
      }
      clearGestureFallback()
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('loadeddata', handleReady)
      video.removeEventListener('canplay', handleReady)
      video.removeEventListener('playing', handlePlaying)
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('seeked', handleSeeked)
      video.removeEventListener('ended', handleEnded)
      video.removeEventListener('stalled', handleStalledOrSuspend)
      video.removeEventListener('suspend', handleStalledOrSuspend)
      video.removeEventListener('pause', handlePause)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pageshow', handleVisibility)
    }
  }, [
    autoPlay,
    posterTime,
    segments,
    shouldLoadVideo,
    src,
    syncToSegment,
    usesLoopWindow,
  ])

  // Play / pause sync on visibility or reduced-motion toggle
  useEffect(() => {
    const video = videoRef.current
    if (!video || !shouldLoadVideo) return

    if (shouldPlay) {
      if (video.paused && !inFlightPlayRef.current) {
        inFlightPlayRef.current = true
        const p = video.play()
        if (p !== undefined) {
          p.then(() => {
            inFlightPlayRef.current = false
          }).catch(() => {
            inFlightPlayRef.current = false
          })
        } else {
          inFlightPlayRef.current = false
        }
      }
    } else if (!video.paused) {
      video.pause()
    }
  }, [shouldLoadVideo, shouldPlay])

  // Container resize observer
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const triggerResizeRedraw = () => {
      forceRedrawRef.current = true
      window.requestAnimationFrame((ts) => drawFrame(ts))
    }

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', triggerResizeRedraw)
      return () => window.removeEventListener('resize', triggerResizeRedraw)
    }

    const observer = new ResizeObserver(triggerResizeRedraw)
    observer.observe(container)
    return () => observer.disconnect()
  }, [drawFrame])

  const updatePointerNorm = useCallback(
    (clientX: number, clientY: number) => {
      const container = containerRef.current
      if (!container) return null
      const rect = container.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return null
      const nx = clamp((clientX - rect.left) / rect.width, 0, 1)
      const ny = clamp((clientY - rect.top) / rect.height, 0, 1)

      if (enableMouse) {
        const prev = mousePosRef.current
        mousePosRef.current = { x: nx, y: ny }
        if (Math.hypot(nx - prev.x, ny - prev.y) > 0.012) {
          trailRef.current = [{ x: nx, y: ny }, ...trailRef.current.slice(0, MAX_TRAIL_LENGTH - 1)]
        }
        interactionActiveUntilRef.current = performance.now() + 450
      }

      return { x: nx, y: ny }
    },
    [enableMouse],
  )

  const spawnRipple = useCallback(
    (nx: number, ny: number) => {
      if (!enableRipple) return
      const nowSec = performance.now() / 1000
      const list = ripplesRef.current
      const next = { x: nx, y: ny, start: nowSec, active: 1 }
      const freeIdx = list.findIndex((item) => item.active < 0.5 || nowSec - item.start >= 1.5)
      if (freeIdx >= 0) {
        list[freeIdx] = next
      } else if (list.length < MAX_RIPPLES) {
        list.push(next)
      } else {
        list[0] = next
      }
      interactionActiveUntilRef.current = performance.now() + 1550
    },
    [enableRipple],
  )

  const handleMouseMove = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!enableMouse) return
      updatePointerNorm(event.clientX, event.clientY)
    },
    [enableMouse, updatePointerNorm],
  )

  const handleMouseLeave = useCallback(() => {
    if (!enableMouse) return
    mousePosRef.current = { x: -1, y: -1 }
    trailRef.current = []
    forceRedrawRef.current = true
  }, [enableMouse])

  const handleClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (!enableRipple) return
      const pt = updatePointerNorm(event.clientX, event.clientY)
      if (pt) spawnRipple(pt.x, pt.y)
    },
    [enableRipple, spawnRipple, updatePointerNorm],
  )

  const handleTouchStart = useCallback(
    (event: TouchEvent<HTMLDivElement>) => {
      if (!enableMouse && !enableRipple) return
      const touch = event.touches[0]
      if (!touch) return
      const pt = updatePointerNorm(touch.clientX, touch.clientY)
      if (pt && enableRipple) {
        spawnRipple(pt.x, pt.y)
      }
    },
    [enableMouse, enableRipple, spawnRipple, updatePointerNorm],
  )

  const handleTouchMove = useCallback(
    (event: TouchEvent<HTMLDivElement>) => {
      if (!enableMouse) return
      const touch = event.touches[0]
      if (!touch) return
      updatePointerNorm(touch.clientX, touch.clientY)
    },
    [enableMouse, updatePointerNorm],
  )

  const handleTouchEnd = useCallback(() => {
    if (!enableMouse) return
    mousePosRef.current = { x: -1, y: -1 }
    trailRef.current = []
    interactionActiveUntilRef.current = Math.max(
      interactionActiveUntilRef.current,
      performance.now() + 200,
    )
  }, [enableMouse])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (!enableSpacebarToggle) return
      if (event.code !== 'Space') return
      event.preventDefault()
      setLocalPlaying((current) => !current)
    },
    [enableSpacebarToggle],
  )

  // Non-blocking window pointer bridge for full-bleed background stages (e.g. Hero)
  useEffect(() => {
    if (!listenWindowPointer || (!enableMouse && !enableRipple)) return

    const pointInside = (clientX: number, clientY: number) => {
      const container = containerRef.current
      if (!container) return null
      const rect = container.getBoundingClientRect()
      if (
        rect.width <= 0 ||
        rect.height <= 0 ||
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return null
      }
      return updatePointerNorm(clientX, clientY)
    }

    const onMove = (event: globalThis.PointerEvent) => {
      if (!enableMouse || event.pointerType !== 'mouse') return
      const pt = pointInside(event.clientX, event.clientY)
      if (!pt && mousePosRef.current.x >= 0) {
        mousePosRef.current = { x: -1, y: -1 }
        trailRef.current = []
        forceRedrawRef.current = true
      }
    }

    const onDown = (event: globalThis.PointerEvent) => {
      if (!enableRipple) return
      const pt = pointInside(event.clientX, event.clientY)
      if (pt) spawnRipple(pt.x, pt.y)
    }

    const onLeave = () => {
      mousePosRef.current = { x: -1, y: -1 }
      trailRef.current = []
      forceRedrawRef.current = true
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('blur', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('blur', onLeave)
    }
  }, [enableMouse, enableRipple, listenWindowPointer, spawnRipple, updatePointerNorm])

  return (
    <div
      className={`video-to-ascii ${className}`.trim()}
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
      }}
    >
      <div
        ref={containerRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          minHeight: 0,
          overflow: 'hidden',
          background: '#08090a',
          userSelect: 'none',
          cursor: enableSpacebarToggle || enableRipple ? 'pointer' : 'default',
        }}
        tabIndex={enableSpacebarToggle ? 0 : -1}
        onKeyDown={handleKeyDown}
        onMouseMove={enableMouse ? handleMouseMove : undefined}
        onMouseLeave={enableMouse ? handleMouseLeave : undefined}
        onClick={enableRipple ? handleClick : undefined}
        onTouchStart={enableMouse || enableRipple ? handleTouchStart : undefined}
        onTouchMove={enableMouse ? handleTouchMove : undefined}
        onTouchEnd={enableMouse ? handleTouchEnd : undefined}
      >
        <video
          ref={setVideoNode}
          src={shouldLoadVideo ? src : undefined}
          autoPlay={autoPlay || shouldPlay}
          muted
          loop={!usesLoopWindow}
          preload={priority ? 'auto' : shouldLoadVideo ? 'auto' : 'none'}
          playsInline
          crossOrigin={isCrossOriginSrc(src) ? 'anonymous' : undefined}
          disablePictureInPicture
          aria-hidden="true"
          tabIndex={-1}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            // Keep >= 0.02 so iOS WebKit compositor never culls layer as invisible;
            // opaque WebGL canvas at zIndex 1 covers it completely.
            opacity: 0.02,
            zIndex: 0,
            pointerEvents: 'none',
          }}
        />
        <canvas
          ref={canvasRef}
          style={{
            position: 'relative',
            zIndex: 1,
            width: '100%',
            height: '100%',
            display: 'block',
            opacity: hasRenderedFrame ? 1 : 0,
            transition: 'opacity 260ms ease',
          }}
        />
        {showStats ? (
          <div
            style={{
              position: 'absolute',
              zIndex: 2,
              top: 8,
              left: 8,
              padding: '4px 6px',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, monospace',
              fontSize: 12,
              background: 'rgba(0,0,0,0.72)',
              color: '#9cff9c',
            }}
          >
            {fps} FPS
          </div>
        ) : null}
      </div>
    </div>
  )
}
