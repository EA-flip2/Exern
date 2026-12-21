declare module "ogl" {
  export class Renderer {
    gl: WebGLRenderingContext & {
      canvas: HTMLCanvasElement;
      clearColor(r: number, g: number, b: number, a: number): void;
      getExtension(name: string): unknown;
    };
    constructor(options?: {
      alpha?: boolean;
      antialias?: boolean;
      dpr?: number;
      canvas?: HTMLCanvasElement;
    });
    setSize(width: number, height: number): void;
    render(options: { scene: Transform; camera: Camera }): void;
  }

  export class Camera {
    fov: number;
    aspect: number;
    position: { x: number; y: number; z: number };
    constructor(gl: Renderer["gl"]);
    perspective(options: { aspect: number }): void;
  }

  export class Transform {
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
    scale: { x: number; y: number; z: number; set(x: number, y: number, z: number): void };
    setParent(parent: Transform | null): void;
  }

  export class Geometry {
    remove(): void;
  }

  export class Plane extends Geometry {
    constructor(gl: Renderer["gl"], options?: { heightSegments?: number; widthSegments?: number });
  }

  export class Program {
    uniforms: Record<string, { value: unknown }>;
    constructor(
      gl: Renderer["gl"],
      options: {
        vertex: string;
        fragment: string;
        uniforms?: Record<string, { value: unknown }>;
        transparent?: boolean;
        depthTest?: boolean;
        depthWrite?: boolean;
      },
    );
    remove(): void;
  }

  export class Texture {
    image: TexImageSource | null;
    needsUpdate: boolean;
    constructor(gl: Renderer["gl"], options?: { generateMipmaps?: boolean });
  }

  export class Mesh extends Transform {
    program: Program;
    geometry: Geometry;
    constructor(gl: Renderer["gl"], options: { geometry: Geometry; program: Program });
  }
}
