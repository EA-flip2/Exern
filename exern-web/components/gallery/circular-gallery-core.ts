import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform } from "ogl";
import type { GalleryFit } from "@/lib/gallery";

type GL = Renderer["gl"];

export type GalleryCard = { image: string; text: string };

export type GalleryCoreOptions = {
  items: GalleryCard[];
  realCount: number;
  bend?: number;
  textColor?: string;
  borderRadius?: number;
  font?: string;
  scrollSpeed?: number;
  scrollEase?: number;
  fit?: GalleryFit;
  cardScale?: number;
  onActiveChange?: (index: number) => void;
  onClick?: (index: number) => void;
  onFatal?: () => void;
};

function debounce<T extends (...args: never[]) => void>(func: T, wait: number) {
  let timeout = 0;
  return (...args: Parameters<T>) => {
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => func(...args), wait);
  };
}

function lerp(p1: number, p2: number, t: number) {
  return p1 + (p2 - p1) * t;
}

function getFontSize(font: string) {
  const match = font.match(/(\d+)px/);
  return match ? Number.parseInt(match[1], 10) : 26;
}

function createTextTexture(gl: GL, text: string, font: string, color: string) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not get 2d context");
  const label = text.trim();
  context.font = font;
  const metrics = context.measureText(label || " ");
  const textWidth = Math.ceil(metrics.width);
  const fontSize = getFontSize(font);
  const textHeight = Math.ceil(fontSize * 1.2);
  canvas.width = Math.max(textWidth + 20, 20);
  canvas.height = textHeight + 20;
  context.font = font;
  context.fillStyle = color;
  context.textBaseline = "middle";
  context.textAlign = "center";
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (label) context.fillText(label, canvas.width / 2, canvas.height / 2);
  const texture = new Texture(gl, { generateMipmaps: false });
  texture.image = canvas;
  return { texture, width: canvas.width, height: canvas.height };
}

class Title {
  mesh: Mesh;

  constructor(
    gl: GL,
    plane: Mesh,
    text: string,
    textColor: string,
    font: string,
  ) {
    const { texture, width, height } = createTextTexture(gl, text, font, textColor);
    const geometry = new Plane(gl);
    const program = new Program(gl, {
      vertex: `
        attribute vec3 position;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragment: `
        precision highp float;
        uniform sampler2D tMap;
        varying vec2 vUv;
        void main() {
          vec4 color = texture2D(tMap, vUv);
          if (color.a < 0.1) discard;
          gl_FragColor = color;
        }
      `,
      uniforms: { tMap: { value: texture } },
      transparent: true,
    });
    this.mesh = new Mesh(gl, { geometry, program });
    const aspect = width / Math.max(height, 1);
    const textHeightScaled = plane.scale.y * 0.15;
    this.mesh.scale.set(textHeightScaled * aspect, textHeightScaled, 1);
    this.mesh.position.y = -plane.scale.y * 0.5 - textHeightScaled * 0.5 - 0.05;
    this.mesh.setParent(plane);
  }

  destroy() {
    this.mesh.setParent(null);
    this.mesh.program.remove();
    this.mesh.geometry.remove();
  }
}

class Media {
  extra = 0;
  geometry: Plane;
  gl: GL;
  image: string;
  index: number;
  length: number;
  scene: Transform;
  screen: { width: number; height: number };
  text: string;
  viewport: { width: number; height: number };
  bend: number;
  textColor: string;
  borderRadius: number;
  font: string;
  fit: GalleryFit;
  cardScale: number;
  program: Program;
  plane: Mesh;
  title: Title | null = null;
  padding = 2;
  width = 0;
  widthTotal = 0;
  x = 0;
  speed = 0;
  isBefore = false;
  isAfter = false;
  texture: Texture;
  imageEl: HTMLImageElement | null = null;

  constructor(opts: {
    geometry: Plane;
    gl: GL;
    image: string;
    index: number;
    length: number;
    scene: Transform;
    screen: { width: number; height: number };
    text: string;
    viewport: { width: number; height: number };
    bend: number;
    textColor: string;
    borderRadius: number;
    font: string;
    fit: GalleryFit;
    cardScale: number;
  }) {
    this.geometry = opts.geometry;
    this.gl = opts.gl;
    this.image = opts.image;
    this.index = opts.index;
    this.length = opts.length;
    this.scene = opts.scene;
    this.screen = opts.screen;
    this.text = opts.text;
    this.viewport = opts.viewport;
    this.bend = opts.bend;
    this.textColor = opts.textColor;
    this.borderRadius = opts.borderRadius;
    this.font = opts.font;
    this.fit = opts.fit;
    this.cardScale = opts.cardScale;
    this.texture = new Texture(this.gl, { generateMipmaps: true });
    this.program = this.createProgram();
    this.plane = new Mesh(this.gl, { geometry: this.geometry, program: this.program });
    this.plane.setParent(this.scene);
    this.loadImage();
    this.onResize();
    this.title = new Title(this.gl, this.plane, this.text, this.textColor, this.font);
  }

  createProgram() {
    return new Program(this.gl, {
      depthTest: false,
      depthWrite: false,
      vertex: `
        precision highp float;
        attribute vec3 position;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        uniform float uTime;
        uniform float uSpeed;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z = (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5) * (0.1 + uSpeed * 0.5);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragment: `
        precision highp float;
        uniform vec2 uImageSizes;
        uniform vec2 uPlaneSizes;
        uniform sampler2D tMap;
        uniform float uBorderRadius;
        uniform float uFit;
        uniform float uReady;
        varying vec2 vUv;

        float roundedBoxSDF(vec2 p, vec2 b, float r) {
          vec2 d = abs(p) - b;
          return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
        }

        void main() {
          float d = roundedBoxSDF(vUv - 0.5, vec2(0.5 - uBorderRadius), uBorderRadius);
          float edgeSmooth = 0.002;
          float alpha = 1.0 - smoothstep(-edgeSmooth, edgeSmooth, d);
          vec3 placeholder = vec3(0.93, 0.95, 0.96);

          if (uReady < 0.5 || uImageSizes.x < 1.0) {
            gl_FragColor = vec4(placeholder, alpha);
            return;
          }

          vec4 color;
          if (uFit > 0.5) {
            float planeAspect = uPlaneSizes.x / max(uPlaneSizes.y, 0.0001);
            float imageAspect = uImageSizes.x / max(uImageSizes.y, 0.0001);
            vec2 uv;
            if (imageAspect > planeAspect) {
              float h = planeAspect / imageAspect;
              uv = vec2(vUv.x, (vUv.y - 0.5) / max(h, 0.0001) + 0.5);
            } else {
              float w = imageAspect / planeAspect;
              uv = vec2((vUv.x - 0.5) / max(w, 0.0001) + 0.5, vUv.y);
            }
            if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
              color = vec4(0.96, 0.97, 0.98, 1.0);
            } else {
              color = texture2D(tMap, uv);
            }
          } else {
            vec2 ratio = vec2(
              min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
              min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
            );
            vec2 uv = vec2(
              vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
              vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
            );
            color = texture2D(tMap, uv);
          }

          gl_FragColor = vec4(color.rgb, alpha);
        }
      `,
      uniforms: {
        tMap: { value: this.texture },
        uPlaneSizes: { value: [0, 0] },
        uImageSizes: { value: [0, 0] },
        uSpeed: { value: 0 },
        uTime: { value: 100 * Math.random() },
        uBorderRadius: { value: this.borderRadius },
        uFit: { value: this.fit === "whole" ? 1 : 0 },
        uReady: { value: 0 },
      },
      transparent: true,
    });
  }

  loadImage() {
    const img = new Image();
    img.crossOrigin = "anonymous";
    this.imageEl = img;
    img.onload = () => {
      this.texture.image = img;
      this.texture.needsUpdate = true;
      this.program.uniforms.uImageSizes.value = [img.naturalWidth, img.naturalHeight];
      this.program.uniforms.uReady.value = 1;
    };
    img.onerror = () => {
      if (this.image.includes("-1280.")) {
        const fallback = this.image.replace("-1280.", ".");
        this.image = fallback;
        img.src = fallback;
        return;
      }
      this.program.uniforms.uReady.value = 0;
    };
    img.src = this.image;
  }

  update(scroll: { current: number; last: number }, direction: "right" | "left") {
    this.plane.position.x = this.x - scroll.current - this.extra;
    const x = this.plane.position.x;
    const H = this.viewport.width / 2;
    if (this.bend === 0) {
      this.plane.position.y = 0;
      this.plane.rotation.z = 0;
    } else {
      const B_abs = Math.abs(this.bend);
      const R = (H * H + B_abs * B_abs) / (2 * B_abs);
      const effectiveX = Math.min(Math.abs(x), H);
      const arc = R - Math.sqrt(Math.max(R * R - effectiveX * effectiveX, 0));
      if (this.bend > 0) {
        this.plane.position.y = -arc;
        this.plane.rotation.z = -Math.sign(x) * Math.asin(Math.min(effectiveX / R, 1));
      } else {
        this.plane.position.y = arc;
        this.plane.rotation.z = Math.sign(x) * Math.asin(Math.min(effectiveX / R, 1));
      }
    }
    this.speed = scroll.current - scroll.last;
    this.program.uniforms.uTime.value = (this.program.uniforms.uTime.value as number) + 0.04;
    this.program.uniforms.uSpeed.value = this.speed;
    const planeOffset = this.plane.scale.x / 2;
    const viewportOffset = this.viewport.width / 2;
    this.isBefore = this.plane.position.x + planeOffset < -viewportOffset;
    this.isAfter = this.plane.position.x - planeOffset > viewportOffset;
    if (direction === "right" && this.isBefore) {
      this.extra -= this.widthTotal;
      this.isBefore = this.isAfter = false;
    }
    if (direction === "left" && this.isAfter) {
      this.extra += this.widthTotal;
      this.isBefore = this.isAfter = false;
    }
  }

  onResize({
    screen,
    viewport,
  }: {
    screen?: { width: number; height: number };
    viewport?: { width: number; height: number };
  } = {}) {
    if (screen) this.screen = screen;
    if (viewport) this.viewport = viewport;
    const auto = cardScaleForScreen(this.screen.width, this.screen.height);
    const scale = (this.screen.height / 1500) * this.cardScale * auto;
    this.plane.scale.y = (this.viewport.height * (900 * scale)) / Math.max(this.screen.height, 1);
    this.plane.scale.x = (this.viewport.width * (700 * scale)) / Math.max(this.screen.width, 1);
    this.program.uniforms.uPlaneSizes.value = [this.plane.scale.x, this.plane.scale.y];
    this.padding = 2;
    this.width = this.plane.scale.x + this.padding;
    this.widthTotal = this.width * this.length;
    this.x = this.width * this.index;
    if (this.title) {
      const aspect = this.title.mesh.scale.x / Math.max(this.title.mesh.scale.y, 0.0001);
      const textHeightScaled = this.plane.scale.y * 0.15;
      this.title.mesh.scale.set(textHeightScaled * aspect, textHeightScaled, 1);
      this.title.mesh.position.y = -this.plane.scale.y * 0.5 - textHeightScaled * 0.5 - 0.05;
    }
  }

  destroy() {
    this.imageEl = null;
    this.title?.destroy();
    this.plane.setParent(null);
    this.program.remove();
  }
}

function cardScaleForScreen(width: number, height: number) {
  const base = (700 * height) / 1500;
  const fraction = width <= 480 ? 0.7 : width <= 768 ? 0.42 : 0.3;
  if (base <= 0) return 1;
  return (fraction * width) / base;
}

export class GalleryCore {
  container: HTMLElement;
  scrollSpeed: number;
  scroll: { ease: number; current: number; target: number; last: number; position: number };
  onCheckDebounce: () => void;
  renderer: Renderer;
  gl: GL;
  camera: Camera;
  scene: Transform;
  planeGeometry: Plane;
  medias: Media[] = [];
  screen = { width: 1, height: 1 };
  viewport = { width: 1, height: 1 };
  raf = 0;
  realCount: number;
  staticMode: boolean;
  paused = false;
  visible = true;
  tabVisible = true;
  lastActive = 0;
  isDown = false;
  dragged = false;
  startX = 0;
  startY = 0;
  pointerId: number | null = null;
  options: GalleryCoreOptions;
  boundOnResize: () => void;
  boundOnPointerDown: (e: PointerEvent) => void;
  boundOnPointerMove: (e: PointerEvent) => void;
  boundOnPointerUp: (e: PointerEvent) => void;
  boundOnWheel: (e: WheelEvent) => void;
  boundOnContextLost: (e: Event) => void;
  boundOnVisibility: () => void;
  observer: IntersectionObserver | null = null;

  constructor(container: HTMLElement, options: GalleryCoreOptions) {
    this.container = container;
    this.options = options;
    this.scrollSpeed = options.scrollSpeed ?? 2;
    this.scroll = { ease: options.scrollEase ?? 0.05, current: 0, target: 0, last: 0, position: 0 };
    this.realCount = Math.max(options.realCount, 1);
    this.staticMode = this.realCount <= 1;
    this.onCheckDebounce = debounce(() => this.onCheck(), 200);
    this.boundOnResize = () => this.onResize();
    this.boundOnPointerDown = (e) => this.onPointerDown(e);
    this.boundOnPointerMove = (e) => this.onPointerMove(e);
    this.boundOnPointerUp = (e) => this.onPointerUp(e);
    this.boundOnWheel = (e) => this.onWheel(e);
    this.boundOnContextLost = (e) => this.onContextLost(e);
    this.boundOnVisibility = () => {
      this.tabVisible = document.visibilityState !== "hidden";
      this.syncLoop();
    };

    const mobile = window.matchMedia("(max-width: 768px)").matches;
    this.renderer = new Renderer({
      alpha: true,
      antialias: true,
      dpr: Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2),
    });
    this.gl = this.renderer.gl;
    this.gl.clearColor(0, 0, 0, 0);
    const canvas = this.renderer.gl.canvas as HTMLCanvasElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    this.container.appendChild(canvas);

    this.camera = new Camera(this.gl);
    this.camera.fov = 45;
    this.camera.position.z = 20;
    this.scene = new Transform();
    this.planeGeometry = new Plane(this.gl, { heightSegments: 50, widthSegments: 100 });

    this.onResize();
    this.createMedias();
    this.addEventListeners();
    this.syncLoop();
  }

  createMedias() {
    const items = this.options.items;
    const bend = this.options.bend ?? 3;
    const textColor = this.options.textColor ?? "#0B1B33";
    const borderRadius = this.options.borderRadius ?? 0.08;
    const font = this.options.font ?? "bold 26px Inter";
    const fit = this.options.fit ?? "fill";
    const cardScale = this.options.cardScale ?? 1;
    this.medias = items.map(
      (data, index) =>
        new Media({
          geometry: this.planeGeometry,
          gl: this.gl,
          image: data.image,
          index,
          length: items.length,
          scene: this.scene,
          screen: this.screen,
          text: data.text,
          viewport: this.viewport,
          bend,
          textColor,
          borderRadius,
          font,
          fit,
          cardScale,
        }),
    );
  }

  currentRealIndex() {
    if (!this.medias[0] || this.realCount <= 1) return 0;
    const width = this.medias[0].width || 1;
    const slot = Math.round(this.scroll.current / width);
    return ((slot % this.realCount) + this.realCount) % this.realCount;
  }

  next() {
    if (this.staticMode || !this.medias[0]) return;
    this.scroll.target += this.medias[0].width;
    this.onCheck();
  }

  prev() {
    if (this.staticMode || !this.medias[0]) return;
    this.scroll.target -= this.medias[0].width;
    this.onCheck();
  }

  goTo(index: number) {
    if (this.staticMode || !this.medias[0]) return;
    const width = this.medias[0].width;
    const currentSlot = Math.round(this.scroll.target / width);
    const currentReal = ((currentSlot % this.realCount) + this.realCount) % this.realCount;
    let delta = index - currentReal;
    if (delta > this.realCount / 2) delta -= this.realCount;
    if (delta < -this.realCount / 2) delta += this.realCount;
    this.scroll.target = (currentSlot + delta) * width;
    this.onCheck();
  }

  onPointerDown(event: PointerEvent) {
    if (this.staticMode) {
      this.isDown = true;
      this.dragged = false;
      this.startX = event.clientX;
      this.startY = event.clientY;
      return;
    }
    this.isDown = true;
    this.dragged = false;
    this.pointerId = event.pointerId;
    this.scroll.position = this.scroll.current;
    this.startX = event.clientX;
    this.startY = event.clientY;
  }

  onPointerMove(event: PointerEvent) {
    if (!this.isDown) return;
    const dx = this.startX - event.clientX;
    const dy = this.startY - event.clientY;
    if (!this.dragged) {
      if (Math.hypot(dx, dy) < 6) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        this.isDown = false;
        this.dragged = false;
        return;
      }
      this.dragged = true;
      try {
        this.container.setPointerCapture(event.pointerId);
      } catch {
        /* capture is optional */
      }
    }
    if (this.staticMode) return;
    this.scroll.target = this.scroll.position + dx * (this.scrollSpeed * 0.025);
  }

  onPointerUp(event: PointerEvent) {
    if (!this.isDown) return;
    const wasDrag = this.dragged;
    this.isDown = false;
    this.dragged = false;
    if (this.pointerId !== null) {
      try {
        this.container.releasePointerCapture(this.pointerId);
      } catch {
        /* ignore */
      }
    }
    this.pointerId = null;
    if (!wasDrag && Math.hypot(event.clientX - this.startX, event.clientY - this.startY) < 6) {
      this.options.onClick?.(this.currentRealIndex());
    }
    if (!this.staticMode) this.onCheck();
  }

  onWheel(event: WheelEvent) {
    if (this.staticMode) return;
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
    if (!horizontal) return;
    event.preventDefault();
    const delta = event.shiftKey ? event.deltaY : event.deltaX || event.deltaY;
    this.scroll.target += (delta > 0 ? this.scrollSpeed : -this.scrollSpeed) * 0.2;
    this.onCheckDebounce();
  }

  onCheck() {
    if (!this.medias[0] || this.staticMode) return;
    const width = this.medias[0].width;
    const itemIndex = Math.round(Math.abs(this.scroll.target) / width);
    const item = width * itemIndex;
    this.scroll.target = this.scroll.target < 0 ? -item : item;
  }

  onResize() {
    this.screen = {
      width: this.container.clientWidth || 1,
      height: this.container.clientHeight || 1,
    };
    this.renderer.setSize(this.screen.width, this.screen.height);
    this.camera.perspective({ aspect: this.screen.width / this.screen.height });
    const fov = (this.camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(fov / 2) * this.camera.position.z;
    const width = height * this.camera.aspect;
    this.viewport = { width, height };
    this.medias.forEach((media) => media.onResize({ screen: this.screen, viewport: this.viewport }));
  }

  update = () => {
    if (!this.visible || !this.tabVisible || this.paused) {
      this.raf = 0;
      return;
    }
    this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease);
    const direction = this.scroll.current > this.scroll.last ? "right" : "left";
    this.medias.forEach((media) => media.update(this.scroll, direction));
    this.renderer.render({ scene: this.scene, camera: this.camera });
    this.scroll.last = this.scroll.current;
    const active = this.currentRealIndex();
    if (active !== this.lastActive) {
      this.lastActive = active;
      this.options.onActiveChange?.(active);
    }
    this.raf = window.requestAnimationFrame(this.update);
  };

  syncLoop() {
    const shouldRun = this.visible && this.tabVisible && !this.paused;
    if (shouldRun) {
      if (!this.raf) this.raf = window.requestAnimationFrame(this.update);
      return;
    }
    if (this.raf) window.cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    this.syncLoop();
  }

  onContextLost(event: Event) {
    event.preventDefault();
    this.options.onFatal?.();
  }

  addEventListeners() {
    this.container.style.touchAction = "pan-y";
    this.container.addEventListener("pointerdown", this.boundOnPointerDown);
    this.container.addEventListener("pointermove", this.boundOnPointerMove);
    this.container.addEventListener("pointerup", this.boundOnPointerUp);
    this.container.addEventListener("pointercancel", this.boundOnPointerUp);
    this.container.addEventListener("wheel", this.boundOnWheel, { passive: false });
    window.addEventListener("resize", this.boundOnResize);
    document.addEventListener("visibilitychange", this.boundOnVisibility);
    const canvas = this.renderer.gl.canvas as HTMLCanvasElement;
    canvas.addEventListener("webglcontextlost", this.boundOnContextLost);
    this.observer = new IntersectionObserver(
      ([entry]) => this.setVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0 },
    );
    this.observer.observe(this.container);
  }

  destroy() {
    this.paused = true;
    if (this.raf) window.cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.observer?.disconnect();
    this.container.removeEventListener("pointerdown", this.boundOnPointerDown);
    this.container.removeEventListener("pointermove", this.boundOnPointerMove);
    this.container.removeEventListener("pointerup", this.boundOnPointerUp);
    this.container.removeEventListener("pointercancel", this.boundOnPointerUp);
    this.container.removeEventListener("wheel", this.boundOnWheel);
    window.removeEventListener("resize", this.boundOnResize);
    document.removeEventListener("visibilitychange", this.boundOnVisibility);
    const canvas = this.renderer.gl.canvas as HTMLCanvasElement;
    canvas.removeEventListener("webglcontextlost", this.boundOnContextLost);
    this.medias.forEach((media) => media.destroy());
    this.medias = [];
    this.planeGeometry.remove();
    canvas.remove();
  }
}

export function expandGalleryItems(items: GalleryCard[]) {
  if (items.length <= 1) return items;
  const expanded = [...items];
  while (expanded.length < 6) expanded.push(...items);
  return expanded.concat(expanded);
}

export function webglSupported() {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
