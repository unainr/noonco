declare module 'three' {
  export const SRGBColorSpace: string;
  export const NoColorSpace: string;
  export const NoToneMapping: number;
  export const AdditiveBlending: number;
  export const NormalBlending: number;
  export const DoubleSide: number;
  export const FrontSide: number;
  export const BackSide: number;
  export const LinearFilter: number;
  export const ClampToEdgeWrapping: number;
  export const RepeatWrapping: number;

  export class Color {
    constructor(color?: string | number);
    set(color: string | number): this;
    copy(c: Color): this;
  }

  export class Vector2 {
    x: number;
    y: number;
    constructor(x?: number, y?: number);
    set(x: number, y: number): this;
  }

  export class Vector3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
    set(x: number, y: number, z: number): this;
  }

  export class Matrix4 {}

  export class Object3D {
    position: Vector3;
    rotation: { x: number; y: number; z: number; order: string; set(x: number, y: number, z: number, order?: string): void };
    scale: Vector3 & { setScalar(s: number): void };
    matrix: Matrix4;
    visible: boolean;
    renderOrder: number;
    frustumCulled: boolean;
    children: Object3D[];
    add(...objects: Object3D[]): this;
    remove(...objects: Object3D[]): this;
    updateMatrix(): void;
  }

  export class Group extends Object3D {}

  export class Scene extends Object3D {
    background: Color | null;
    environment: Texture | null;
  }

  export class PerspectiveCamera extends Object3D {
    fov: number;
    aspect: number;
    near: number;
    far: number;
    constructor(fov?: number, aspect?: number, near?: number, far?: number);
    updateProjectionMatrix(): void;
    lookAt(x: number, y: number, z: number): void;
  }

  export class WebGLRenderer {
    domElement: HTMLCanvasElement;
    capabilities: { getMaxAnisotropy(): number };
    outputColorSpace: string;
    toneMapping: number;
    constructor(parameters?: Record<string, unknown>);
    setPixelRatio(value: number): void;
    setSize(width: number, height: number, updateStyle?: boolean): void;
    setClearColor(color: string | number, alpha?: number): void;
    render(scene: Scene, camera: PerspectiveCamera): void;
    compile(scene: Scene, camera: PerspectiveCamera): void;
    getContext(): WebGL2RenderingContext;
    dispose(): void;
  }

  export class PMREMGenerator {
    constructor(renderer: WebGLRenderer);
    fromScene(scene: Scene, sigma?: number): { texture: Texture };
    dispose(): void;
  }

  export class AmbientLight extends Object3D {
    constructor(color?: string | number, intensity?: number);
  }

  export class DirectionalLight extends Object3D {
    constructor(color?: string | number, intensity?: number);
  }

  export class Texture {
    colorSpace: string;
    anisotropy: number;
    wrapS: number;
    wrapT: number;
    minFilter: number;
    magFilter: number;
    generateMipmaps: boolean;
    needsUpdate: boolean;
    image: HTMLImageElement | HTMLCanvasElement;
    constructor(image?: HTMLImageElement | HTMLCanvasElement);
    dispose(): void;
  }

  export class CanvasTexture extends Texture {
    constructor(canvas: HTMLCanvasElement);
  }

  export class BufferAttribute {
    array: Float32Array | Uint16Array | Uint32Array;
    needsUpdate: boolean;
    constructor(array: Float32Array | Uint16Array | Uint32Array, itemSize: number);
  }

  export class BufferGeometry {
    attributes: Record<string, BufferAttribute>;
    setAttribute(name: string, attribute: BufferAttribute): this;
    setIndex(index: number[] | BufferAttribute): this;
    computeVertexNormals(): void;
    rotateX(angle: number): this;
    dispose(): void;
  }

  export class Path {
    moveTo(x: number, y: number): this;
    lineTo(x: number, y: number): this;
    absarc(aX: number, aY: number, aRadius: number, aStartAngle: number, aEndAngle: number, aClockwise: boolean): this;
    closePath(): void;
  }

  export class Shape extends Path {
    holes: Path[];
  }

  export class ExtrudeGeometry extends BufferGeometry {
    constructor(shapes: Shape | Shape[], options?: Record<string, unknown>);
  }

  export class PlaneGeometry extends BufferGeometry {
    constructor(width?: number, height?: number, widthSegments?: number, heightSegments?: number);
  }

  export class CylinderGeometry extends BufferGeometry {
    constructor(
      radiusTop?: number,
      radiusBottom?: number,
      height?: number,
      radialSegments?: number,
      heightSegments?: number,
      openEnded?: boolean,
      thetaStart?: number,
      thetaLength?: number,
    );
  }

  export class SphereGeometry extends BufferGeometry {
    constructor(
      radius?: number,
      widthSegments?: number,
      heightSegments?: number,
    );
  }

  export class TorusGeometry extends BufferGeometry {
    constructor(
      radius?: number,
      tube?: number,
      radialSegments?: number,
      tubularSegments?: number,
    );
  }

  export class LatheGeometry extends BufferGeometry {
    constructor(points: Vector2[], segments?: number, phiStart?: number, phiLength?: number);
  }

  export class Material {
    transparent: boolean;
    opacity: number;
    depthWrite: boolean;
    depthTest: boolean;
    side: number;
    toneMapped: boolean;
    needsUpdate: boolean;
    dispose(): void;
  }

  export class MeshBasicMaterial extends Material {
    map: Texture | null;
    alphaTest: number;
    color: Color;
    constructor(parameters?: Record<string, unknown>);
  }

  export class MeshStandardMaterial extends Material {
    color: Color;
    map: Texture | null;
    alphaMap: Texture | null;
    roughnessMap: Texture | null;
    roughness: number;
    metalness: number;
    envMapIntensity: number;
    constructor(parameters?: Record<string, unknown>);
  }

  export class MeshPhysicalMaterial extends MeshStandardMaterial {
    transmission: number;
    ior: number;
    thickness: number;
    attenuationColor: Color;
    attenuationDistance: number;
    specularIntensity: number;
    emissive: Color;
    emissiveIntensity: number;
    clearcoat: number;
    clearcoatRoughness: number;
    anisotropy: number;
    sheen: number;
    sheenColor: Color;
    blending: number;
    onBeforeCompile: (shader: { vertexShader: string; fragmentShader: string }) => void;
    constructor(parameters?: Record<string, unknown>);
  }

  export class ShaderMaterial extends Material {
    uniforms: Record<string, { value: unknown }>;
    vertexShader: string;
    fragmentShader: string;
    constructor(parameters?: Record<string, unknown>);
  }

  export class Mesh extends Object3D {
    geometry: BufferGeometry;
    material: Material;
    constructor(geometry?: BufferGeometry, material?: Material);
  }

  export class InstancedMesh extends Mesh {
    instanceMatrix: BufferAttribute;
    constructor(geometry: BufferGeometry, material: Material, count: number);
    setMatrixAt(index: number, matrix: Matrix4): void;
  }
}

declare module 'three/addons/environments/RoomEnvironment.js' {
  import { Scene } from 'three';
  export class RoomEnvironment extends Scene {
    constructor();
    dispose(): void;
  }
}

interface LenisInstance {
  animatedScroll: number;
  scroll: number;
  raf(time: number): void;
  scrollTo(target: number | string | HTMLElement, options?: { immediate?: boolean; duration?: number }): void;
  resize(): void;
  destroy(): void;
}

interface Window {
  Lenis?: new (options?: {
    lerp?: number;
    wheelMultiplier?: number;
    smoothWheel?: boolean;
  }) => LenisInstance;
}
