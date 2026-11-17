import { useFrame } from '@react-three/fiber';
import { useCallback, useMemo, useRef, useState, Suspense, useEffect, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { Html, Image as DreiImage } from '@react-three/drei';
import { aboutData, contentPoolData, requestTextDataArray, termsTextDataArray, reportTextDataArray, type GridItemData, type IllustrationItem } from '../data';
import { THEME } from '../theme';
import { PaperMaterial } from './PaperMaterial';
import { MetalMaterial } from './MetalMaterial';
import { SocialLinks } from './SocialLinks';

// --- Types & Constants ---
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  dataIndex: number;
  depthOffset: number;
  isContentEligible: boolean;
}

const TILE_W = THEME.layout.tileWidth;
const TILE_H = THEME.layout.tileHeight;
const MIN_BLOCK_SIZE = THEME.layout.minBlockSize;
const TILE_GRID_SIZE = THEME.layout.macroTileGridSize;
const TILE_GRID_OFFSET = Math.floor(TILE_GRID_SIZE / 2);
const TILE_COUNT = TILE_GRID_SIZE ** 2;

function intersects(r1: Pick<Rect, 'x' | 'y' | 'w' | 'h'>, r2: Pick<Rect, 'x' | 'y' | 'w' | 'h'>) {
  return !(r2.x >= r1.x + r1.w || r2.x + r2.w <= r1.x || r2.y >= r1.y + r1.h || r2.y + r2.h <= r1.y);
}

function getDataItem(dataIndex: number): GridItemData | null {
  if (dataIndex >= 80 && dataIndex < 80 + requestTextDataArray.length) {
    return requestTextDataArray[dataIndex - 80];
  }
  if (dataIndex === 90) return termsTextDataArray[0] ?? null;
  if (dataIndex === 91) return reportTextDataArray[0] ?? null;
  if (dataIndex < 10) return aboutData[dataIndex] ?? null;
  if (dataIndex >= 20 && dataIndex < 20 + contentPoolData.length) {
    return contentPoolData[dataIndex - 20].content;
  }
  if (dataIndex >= 50 && dataIndex < 50 + contentPoolData.length) {
    return contentPoolData[dataIndex - 50].desc ?? null;
  }
  return null;
}

function createSeededRandom(seed: number) {
  return () => {
    seed |= 0;
    seed = seed + 0x6d2b79f5 | 0;
    let value = Math.imul(seed ^ seed >>> 15, 1 | seed);
    value = value + Math.imul(value ^ value >>> 7, 61 | value) ^ value;
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

// --- Layout Logic ---
function generateMondrianLayout(width: number, height: number, isMobile: boolean): Rect[] {
  const rects: Rect[] = [];
  const prePlaced: Rect[] = [];
  const about = isMobile ? THEME.aboutMobile : THEME.aboutDesktop;
  const random = createSeededRandom(isMobile ? 0x4d4f4249 : 0x4445534b);

  // Indices mapping:
  // 0,1,2 = About
  // 20-49 = Content slots
  // 50-79 = Desc slots
  // 80-89 = Request Texts
  // 90-99 = Terms Texts
  // 100+ = Fillers

  prePlaced.push({ x: about.icon.x, y: about.icon.y, w: about.icon.w, h: about.icon.h, dataIndex: 1, depthOffset: about.icon.depth, isContentEligible: false });
  prePlaced.push({ x: about.name.x, y: about.name.y, w: about.name.w, h: about.name.h, dataIndex: 0, depthOffset: about.name.depth, isContentEligible: false });
  prePlaced.push({ x: about.text.x, y: about.text.y, w: about.text.w, h: about.text.h, dataIndex: 2, depthOffset: about.text.depth, isContentEligible: false });

  const akkeyRes = isMobile 
    ? { x: -2.0, y: -3.2, w: 4.0, h: 1.2 } 
    : { x: -2.3, y: -3.0, w: 4.6, h: 1.4 };

  if (!isMobile) {
    const desktopAbout = THEME.aboutDesktop;
    if (desktopAbout.filler) {
      prePlaced.push({ x: desktopAbout.filler.x, y: desktopAbout.filler.y, w: desktopAbout.filler.w, h: desktopAbout.filler.h, dataIndex: 3, depthOffset: desktopAbout.filler.depth, isContentEligible: false });
    }
    
    // Fixed placement for new trigger blocks
    const reqItem = requestTextDataArray[0];
    prePlaced.push({ 
      x: 4.5 + random() * 0.5,
      y: -1.0, 
      w: reqItem.width, 
      h: reqItem.height, 
      dataIndex: 80, 
      depthOffset: 0.2, 
      isContentEligible: false 
    });

    const termsItem = termsTextDataArray[0];
    prePlaced.push({ 
      x: -6.0 + random() * 0.5,
      y: -1.0, 
      w: termsItem.width, 
      h: termsItem.height, 
      dataIndex: 90, 
      depthOffset: 0.2, 
      isContentEligible: false 
    });

    const reportItem = reportTextDataArray[0];
    prePlaced.push({ 
      x: -6.0 + random() * 0.5 + 0.5,
      y: -1.0 - reportItem.height - 0.2, 
      w: reportItem.width, 
      h: reportItem.height, 
      dataIndex: 91, 
      depthOffset: 0.25, 
      isContentEligible: false 
    });

  } else {
    // Mobile placement
    const reqItem = requestTextDataArray[0];
    prePlaced.push({ 
      x: -reqItem.width / 2, 
      y: -5.0, 
      w: reqItem.width, 
      h: reqItem.height, 
      dataIndex: 80, 
      depthOffset: 0.2, 
      isContentEligible: false 
    });

    const termsItem = termsTextDataArray[0];
    prePlaced.push({ 
      x: -termsItem.width / 2, 
      y: -6.5, 
      w: termsItem.width, 
      h: termsItem.height, 
      dataIndex: 90, 
      depthOffset: 0.2, 
      isContentEligible: false 
    });

    const reportItem = reportTextDataArray[0];
    prePlaced.push({ 
      x: -reportItem.width / 2, 
      y: -6.5 - reportItem.height - 0.2, 
      w: reportItem.width, 
      h: reportItem.height, 
      dataIndex: 91, 
      depthOffset: 0.25, 
      isContentEligible: false 
    });
  }

  // 3. Content + Desc Pairs
  const scale = isMobile ? 1 : 1.3;
  const contentDefs = contentPoolData.map((d, i) => ({
    w: Math.max(1.0, d.content.width * scale), h: Math.max(1.0, d.content.height * scale),
    dw: d.desc ? Math.max(1.0, d.desc.width * scale) : 0, dh: d.desc ? Math.max(1.0, d.desc.height * scale) : 0,
    type: d.content.width >= d.content.height ? 'h' : 'v',
    dataIndex: 20 + i,
    descIndex: 50 + i
  }));

  const snap = (v: number) => Math.round(v / 0.2) * 0.2;

  for (let i = 0; i < contentDefs.length; i++) {
    const def = contentDefs[i];
    let placed = false;
    let attempts = 0;
    while (!placed && attempts < 2000) {
      attempts++;
      const cx = snap((random() - 0.5) * width);
      const cy = snap((random() - 0.5) * height);
      
      let dx = cx, dy = cy;
      if (def.dw > 0 && def.dh > 0) {
        if (def.type === 'h') {
          dy = snap(cy - def.dh - 0.2); // Below content
          dx = snap(cx + (def.w - def.dw) * random()); // Within content width
        } else {
          dx = snap(random() > 0.5 ? cx + def.w + 0.2 : cx - def.dw - 0.2); // Right or left
          dy = snap(cy + (def.h - def.dh) * random()); // Within content height
        }
      }

      const cRect = { x: cx, y: cy, w: def.w, h: def.h, dataIndex: def.dataIndex, depthOffset: random() * THEME.block.randomDepthRange, isContentEligible: false };
      const combined = [cRect];
      let dRect;
      if (def.dw > 0 && def.dh > 0) {
        dRect = { x: dx, y: dy, w: def.dw, h: def.dh, dataIndex: def.descIndex, depthOffset: random() * THEME.block.randomDepthRange, isContentEligible: false };
        combined.push(dRect);
      }

      let overlap = false;
      const groupPad = 0.2; 
      
      const checkWrap = (r: Rect, p: Rect) => {
        const rW = { x: r.x - groupPad, y: r.y - groupPad, w: r.w + groupPad * 2, h: r.h + groupPad * 2 };
        for (const ox of [-width, 0, width]) {
          for (const oy of [-height, 0, height]) {
            const rWrap = { ...rW, x: rW.x + ox, y: rW.y + oy };
            if (intersects(rWrap, p)) return true;
          }
        }
        return false;
      };

      for (const p of prePlaced) {
        if (combined.some(r => checkWrap(r, p))) {
          overlap = true;
          break;
        }
      }
      if (!overlap && combined.some(r => checkWrap(r, akkeyRes as Rect))) {
        overlap = true;
      }

      if (!overlap) {
        prePlaced.push(cRect);
        if (dRect) prePlaced.push(dRect);
        placed = true;
      }
    }
  }

  rects.push(...prePlaced);

  // 4. Grid Fill
  const allPlaced = prePlaced.flatMap(p => {
    const clones = [];
    for (const ox of [-width, 0, width]) {
      for (const oy of [-height, 0, height]) {
        if (p.x + ox < width/2 && p.x + ox + p.w > -width/2 &&
            p.y + oy < height/2 && p.y + oy + p.h > -height/2) {
          clones.push({ ...p, x: p.x + ox, y: p.y + oy });
        }
      }
    }
    return clones;
  });

  const rawXs = [-width / 2, width / 2];
  const rawYs = [-height / 2, height / 2];
  allPlaced.forEach(p => {
    rawXs.push(Math.max(-width / 2, Math.min(width / 2, p.x)));
    rawXs.push(Math.max(-width / 2, Math.min(width / 2, p.x + p.w)));
    rawYs.push(Math.max(-height / 2, Math.min(height / 2, p.y)));
    rawYs.push(Math.max(-height / 2, Math.min(height / 2, p.y + p.h)));
  });

  const EPS = 0.01;
  const xs = rawXs.sort((a, b) => a - b).filter((v, i, a) => i === 0 || Math.abs(v - a[i - 1]) > EPS);
  const ys = rawYs.sort((a, b) => a - b).filter((v, i, a) => i === 0 || Math.abs(v - a[i - 1]) > EPS);

  const gridW = xs.length - 1;
  const gridH = ys.length - 1;
  const occupied = Array.from({ length: gridW }, () => new Array(gridH).fill(false));

  for (let i = 0; i < gridW; i++) {
    for (let j = 0; j < gridH; j++) {
      const cx = xs[i] + (xs[i + 1] - xs[i]) / 2;
      const cy = ys[j] + (ys[j + 1] - ys[j]) / 2;
      for (const p of allPlaced) {
        if (cx >= p.x && cx <= p.x + p.w && cy >= p.y && cy <= p.y + p.h) {
          occupied[i][j] = true;
          break;
        }
      }
    }
  }

  let emptyIndex = 100;
  function splitEmpty(x: number, y: number, w: number, h: number) {
    if (w <= 0 || h <= 0) return;
    if (w <= MIN_BLOCK_SIZE * 1.5 && h <= MIN_BLOCK_SIZE * 1.5) {
      rects.push({ x, y, w, h, dataIndex: emptyIndex++, depthOffset: random() * THEME.block.randomDepthRange, isContentEligible: true });
      return;
    }
    // Force subdivision if block is too large to avoid huge voids
    const tooLarge = w > 4 || h > 4;
    if (!isMobile && w * h > 4 && !tooLarge && random() < 0.1) {
      rects.push({ x, y, w, h, dataIndex: emptyIndex++, depthOffset: random() * THEME.block.randomDepthRange, isContentEligible: true });
      return;
    }

    let splitHorizontally = random() > 0.5;
    if (w / h > 6) splitHorizontally = false;
    else if (h / w > 6) splitHorizontally = true;

    if (splitHorizontally) {
      const ratio = 0.2 + random() * 0.6;
      const sh = h * ratio;
      if (sh < MIN_BLOCK_SIZE || h - sh < MIN_BLOCK_SIZE) {
        rects.push({ x, y, w, h, dataIndex: emptyIndex++, depthOffset: random() * THEME.block.randomDepthRange, isContentEligible: true });
      } else {
        splitEmpty(x, y, w, sh);
        splitEmpty(x, y + sh, w, h - sh);
      }
    } else {
      const ratio = 0.2 + random() * 0.6;
      const sw = w * ratio;
      if (sw < MIN_BLOCK_SIZE || w - sw < MIN_BLOCK_SIZE) {
        rects.push({ x, y, w, h, dataIndex: emptyIndex++, depthOffset: random() * THEME.block.randomDepthRange, isContentEligible: true });
      } else {
        splitEmpty(x, y, sw, h);
        splitEmpty(x + sw, y, w - sw, h);
      }
    }
  }

  for (let j = 0; j < gridH; j++) {
    for (let i = 0; i < gridW; i++) {
      if (!occupied[i][j]) {
        let wCount = 1;
        while (i + wCount < gridW && !occupied[i + wCount][j]) wCount++;
        let hCount = 1;
        let canExpand = true;
        while (j + hCount < gridH && canExpand) {
          for (let k = 0; k < wCount; k++) if (occupied[i + k][j + hCount]) { canExpand = false; break; }
          if (canExpand) hCount++;
        }
        for (let dj = 0; dj < hCount; dj++) for (let di = 0; di < wCount; di++) occupied[i + di][j + dj] = true;
        splitEmpty(xs[i], ys[j], xs[i + wCount] - xs[i], ys[j + hCount] - ys[j]);
      }
    }
  }

  return rects;
}

// --- Constants for materials ---
const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);

// --- Deterministic Float Utility ---
function getBlockFloat(idx: number, clock: number) {
  const seed = (idx * 555.555) % 1;
  const speed = 0.4 + seed * 0.8;
  const phase = seed * Math.PI * 2;
  const offset = 0.1 + seed * 0.2;
  return {
    z: Math.sin(clock * speed + phase) * 0.1,
    offset
  };
}

// --- Hook: Engrave Texture Generator ---
function useEngraveTexture(text: string, font: string) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Background: High (Surface)
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Text: Low (Recessed)
    ctx.fillStyle = 'black';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // We assume a ~3:1 aspect ratio for the name block. 
    // To compensate for the stretching on the 3D mesh, we compress it on the canvas.
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(0.35, 1.0); // Compensate for ~2.9x width stretch 
    ctx.font = `900 350px ${font}`;
    ctx.fillText(text, 0, 0);
    ctx.restore();

    // Add a slight blur to make the engrave edges smoother
    ctx.filter = 'blur(4px)';
    ctx.drawImage(canvas, 0, 0);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 16;
    return tex;
  }, [text, font]);
}

function EmptyBlockBatch({ rects, color }: { rects: Rect[]; color: string }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const rotation = new THREE.Quaternion();

    rects.forEach((rect, index) => {
      position.set(
        rect.x + rect.w / 2,
        rect.y + rect.h / 2,
        -rect.depthOffset - (THEME.block.totalThickness / 2 - THEME.block.surfaceOffset),
      );
      scale.set(rect.w, rect.h, THEME.block.totalThickness);
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(index, matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
  }, [rects]);

  if (rects.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[BOX_GEO, undefined, rects.length]} castShadow receiveShadow>
      <PaperMaterial
        color={color}
        uGrainScale={THEME.materials.paper.grainScale}
        uGrainIntensity={THEME.materials.paper.grainIntensity}
        uRoughness={THEME.materials.paper.roughness}
      />
    </instancedMesh>
  );
}

function EmptyBlocks({ rects }: { rects: Rect[] }) {
  const [accentRects, defaultRects] = useMemo(() => {
    const accent: Rect[] = [];
    const standard: Rect[] = [];
    rects.forEach((rect) => (rect.dataIndex % 4 === 0 ? accent : standard).push(rect));
    return [accent, standard];
  }, [rects]);

  return (
    <>
      <EmptyBlockBatch rects={defaultRects} color={THEME.colors.blockEmpty} />
      <EmptyBlockBatch rects={accentRects} color={THEME.colors.blockEmptyAccent} />
    </>
  );
}

// --- Component: WallBlock ---
interface WallBlockProps {
  uid: string;
  rect: Rect;
  data: GridItemData;
  onClick: (uid: string) => void;
  illustrationItem?: IllustrationItem;
  onIllustrationClick: (item: IllustrationItem) => void;
  onTextClick?: (title: string, content: string) => void;
  onReportClick?: (url: string) => void;
  isModalOpen?: boolean;
  engraveTexture?: THREE.Texture | null;
  registerAnimation: (id: string, state: WallBlockAnimation) => () => void;
}

interface WallBlockAnimation {
  mesh: THREE.Mesh | null;
  rect: Rect;
  isContentHost: boolean;
  isProfileAbout: boolean;
  hovered: boolean;
  isModalOpen: boolean;
  targetScaleZ: number;
}

function animateWallBlock(state: WallBlockAnimation, elapsedTime: number) {
  const mesh = state.mesh;
  if (!mesh) return;

  const finalTargetScaleZ = THEME.block.totalThickness * state.targetScaleZ;
  mesh.scale.z = THREE.MathUtils.lerp(mesh.scale.z, finalTargetScaleZ, 0.15);

  let floatingZ = 0;
  const { z, offset } = getBlockFloat(state.rect.dataIndex, elapsedTime);
  if (state.isContentHost && !state.isProfileAbout && !state.hovered && !state.isModalOpen) {
    floatingZ = z;
  }
  const contentOffset = state.isContentHost && !state.isProfileAbout
    ? offset
    : state.hovered ? 0.2 : 0;
  const targetZ =
    -state.rect.depthOffset +
    contentOffset +
    floatingZ +
    THEME.block.surfaceOffset -
    mesh.scale.z / 2;

  mesh.position.z = THREE.MathUtils.lerp(mesh.position.z, targetZ, 0.1);
}

function WallBlock({ uid, rect, data, onClick, illustrationItem, onIllustrationClick, onTextClick, onReportClick, isModalOpen = false, engraveTexture, registerAnimation }: WallBlockProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const pointerDownPos = useRef<{ x: number, y: number } | null>(null);
  const [hovered, setHovered] = useState(false);

  const isProfileAbout = data.id?.startsWith('about-');
  const isContentHost = illustrationItem || data.type !== 'empty';
  const isInteractive = data.type !== 'empty' && data.type !== 'about_icon';
  const isLargeText = data.id?.startsWith('text-request') || data.id?.startsWith('text-terms') || data.id?.startsWith('text-report') || data.type === 'booth_item';

  let targetScaleZ = 1;

  if (isContentHost && !isProfileAbout) {
    targetScaleZ = THEME.block.contentHostScale;
    if (hovered && isInteractive && !isModalOpen) targetScaleZ += THEME.block.hoverScaleAdd;
  } else if (hovered && isInteractive && !isModalOpen) {
    targetScaleZ = THEME.block.interactiveHoverScale;
  }

  const isThemedAbout = isProfileAbout || isLargeText; 
  const showContent = isContentHost;
  const animation = useRef<WallBlockAnimation>({
    mesh: null,
    rect,
    isContentHost: Boolean(isContentHost),
    isProfileAbout: Boolean(isProfileAbout),
    hovered,
    isModalOpen,
    targetScaleZ,
  });

  useLayoutEffect(() => {
    Object.assign(animation.current, {
      rect,
      isContentHost: Boolean(isContentHost),
      isProfileAbout: Boolean(isProfileAbout),
      hovered,
      isModalOpen,
      targetScaleZ,
    });
  }, [hovered, isContentHost, isModalOpen, isProfileAbout, rect, targetScaleZ]);

  useEffect(() => registerAnimation(uid, animation.current), [registerAnimation, uid]);

  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;

  return (
    <mesh
      ref={(mesh) => {
        meshRef.current = mesh;
        animation.current.mesh = mesh;
      }}
      position={[cx, cy, 0]}
      scale={[rect.w, rect.h, THEME.block.surfaceOffset]} 
      geometry={BOX_GEO}
      castShadow
      receiveShadow
      onPointerDown={(e) => {
        if (!isInteractive || isModalOpen) return;
        pointerDownPos.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={(e) => {
        if (!isInteractive || isModalOpen) return;
        
        // Threshold check: prevent click if cursor moved significantly
        if (pointerDownPos.current) {
          const dx = e.clientX - pointerDownPos.current.x;
          const dy = e.clientY - pointerDownPos.current.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 10) return;
        }

        e.stopPropagation();

        if (illustrationItem && (illustrationItem.type === 'image' || !illustrationItem.type) && data.type !== 'booth_item') {
          onIllustrationClick(illustrationItem);
        } else if ((data.type === 'usage_report' || data.type === 'booth_item') && onReportClick && data.src) {
          onReportClick(data.src);
        } else if (isLargeText && onTextClick && data.title && data.description) {
          onTextClick(data.title, data.description);
        } else {
          onClick(uid);
        }
      }}
      onPointerOver={(e) => { 
        if (isInteractive && !isModalOpen) { 
          e.stopPropagation(); 
          setHovered(true); 
          document.body.classList.add('is-hovering-block'); 
        } 
      }}
      onPointerOut={() => { 
        setHovered(false); 
        document.body.classList.remove('is-hovering-block'); 
      }}
    >
      <MetalMaterial
        color={showContent ? (isThemedAbout ? THEME.colors.blockAbout : THEME.colors.blockDefault) : THEME.colors.blockEmpty}
        uGrainScale={showContent ? THEME.materials.metal.grainScale : THEME.materials.metalEmpty.grainScale}
        uGrainIntensity={showContent ? THEME.materials.metal.grainIntensity : THEME.materials.metalEmpty.grainIntensity}
        uRoughness={showContent ? THEME.materials.metal.roughness : THEME.materials.metalEmpty.roughness}
        uMetalness={showContent ? THEME.materials.metal.metalness : THEME.materials.metalEmpty.metalness}
        uHeightMap={data.type === 'about_name' ? engraveTexture : null}
        uEngraveIntensity={data.type === 'about_name' ? 1.0 : 0.0}
      />
      <group scale={[1/rect.w, 1/rect.h, 1]}>
        {/* Only render 3D Image (Texture-based) in tiles. Heavy Html removed. */}
        {illustrationItem && (illustrationItem.type === 'image' || !illustrationItem.type) && (
          <Suspense fallback={null}>
            <DreiImage 
              url={illustrationItem.src} 
              scale={[rect.w, rect.h]} 
              position={[0, 0, 0.505]} 
              transparent 
              opacity={1}
              toneMapped={false}
              zoom={data.type === 'about_icon' ? 1.333 : 1}
            />
          </Suspense>
        )}
      </group>
    </mesh>
  );
}

// --- Component: IndependentEmbed (Global Iframe Layer) ---
function IndependentEmbed({ rect, data, illustrationItem, isMobile }: { rect: Rect, data: GridItemData, illustrationItem?: IllustrationItem, isMobile: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const isProfileAbout = data.id?.startsWith('about-');
  const isLargeText = data.id?.startsWith('text-request') || data.id?.startsWith('text-terms') || data.id?.startsWith('text-report') || data.type === 'booth_item';

  useFrame(({ camera, clock }) => {
    if (!ref.current) return;
    
    // Calculate closest loop position relative to camera
    const nx = Math.round((camera.position.x - rect.x) / TILE_W);
    const ny = Math.round((camera.position.y - rect.y) / TILE_H);
    const targetWX = TILE_W * nx + (rect.x + rect.w/2);
    const targetWY = TILE_H * ny + (rect.y + rect.h/2);

    // Get floating Z (Syncing with deterministic brick float)
    const { z: fZ, offset: fOff } = getBlockFloat(rect.dataIndex, clock.elapsedTime);
    const zHost = (data.type !== 'empty' && !isProfileAbout) ? fOff : 0;
    
    // We match the Z of WallBlock (CENTER + zHost + fZ) and add the surface offset.
    // Ensure visibility even when block is at max thickness (hovered = 1.3 * 0.4 = 0.52 thk total, face at 0.26).
    const targetWZ = (-rect.depthOffset) + zHost + fZ + THEME.block.surfaceOffset + 0.051; 

    ref.current.position.x = targetWX;
    ref.current.position.y = targetWY;
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, targetWZ, 0.1);
  });

  return (
    <group ref={ref}>
      {illustrationItem?.type === 'youtube' && (
        <Html transform scale={0.2} className="wall-html-content" style={{ width: `${rect.w * 200}px`, height: `${rect.h * 200}px`, pointerEvents: 'auto' }}>
          <div style={{ width: '100%', height: '100%', overflow: 'hidden', background: '#000' }}>
            <iframe width="100%" height="100%" src={`https://www.youtube.com/embed/${illustrationItem.videoId}?controls=1&rel=0&modestbranding=1`} title={illustrationItem.title} frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" style={{ border: 'none', width: '100%', height: '100%' }} />
          </div>
        </Html>
      )}
      {illustrationItem?.type === 'soundcloud' && (
        <Html transform scale={0.267} className="wall-html-content" style={{ width: `${rect.w * 150}px`, height: `${rect.h * 150}px`, pointerEvents: 'auto' }}>
          <div style={{ width: '100%', height: '100%', overflow: 'hidden', background: '#000' }}>
            <iframe width="100%" height="100%" frameBorder="no" scrolling="no" allow="autoplay" src={`https://w.soundcloud.com/player/?url=https%3A//api.soundcloud.com/tracks/${illustrationItem.trackId}&color=%23ff5500&auto_play=false&hide_related=true&show_comments=false&visual=true`} style={{ border: 'none', width: '100%', height: '100%' }} />
          </div>
        </Html>
      )}
      {/* data.type === 'about_name' is now handled by EngraveMaterial in WallBlock */}

      {(data.type === 'about_text' || data.type === 'usage_report' || data.type === 'booth_item') && (
        <Html transform position={[0, 0, 0]} scale={isProfileAbout ? 1 : 0.2} distanceFactor={isProfileAbout ? 1.2 : undefined} pointerEvents="none" className="wall-html-content">
          <div style={{ 
            color: 'white', textAlign: (isProfileAbout || isLargeText) ? 'center' : 'left', fontWeight: isLargeText ? 700 : 400,
            fontSize: isProfileAbout ? (isMobile ? '40px' : '48px') : (data.type === 'usage_report' || data.type === 'booth_item' ? '22px' : (isLargeText ? '32px' : '26px')), 
            fontFamily: isProfileAbout ? 'inherit' : "'DotGothic16', sans-serif",
            width: isProfileAbout ? '1600px' : (`${rect.w * 200}px`), height: isProfileAbout ? 'auto' : `${rect.h * 200}px`,
            whiteSpace: 'pre-wrap', lineHeight: 1.4, overflowY: 'hidden', padding: isProfileAbout ? '0' : '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box'
          }}>
            {isLargeText ? data.title : data.description}
          </div>
        </Html>
      )}
    </group>
  );
}

// --- Main Component: InfiniteWall ---
export function InfiniteWall({ 
  onIllustrationClick, 
  onTextClick,
  onReportClick,
  isModalOpen 
}: { 
  onIllustrationClick: (item: IllustrationItem) => void, 
  onTextClick: (title: string, content: string) => void,
  onReportClick?: (url: string) => void,
  isModalOpen: boolean 
}) {
  const [isMobile, setIsMobile] = useState(window.innerWidth < THEME.layout.mobileThreshold);

  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth < THEME.layout.mobileThreshold);
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);

  const engraveTexture = useEngraveTexture("ミナモト", "'WDXL Lubrifont JP N'");
  const layout = useMemo(() => generateMondrianLayout(TILE_W, TILE_H, isMobile), [isMobile]);
  const emptyRects = useMemo(
    () => layout.filter((rect) => rect.dataIndex >= 100 || (rect.dataIndex < 10 && !getDataItem(rect.dataIndex))),
    [layout],
  );
  const tilesRef = useRef<THREE.Group[]>([]);
  const wallAnimationsRef = useRef(new Map<string, WallBlockAnimation>());

  const registerAnimation = useCallback((id: string, state: WallBlockAnimation) => {
    wallAnimationsRef.current.set(id, state);
    return () => wallAnimationsRef.current.delete(id);
  }, []);

  useFrame(({ camera, clock }) => {
    const cx = Math.round(camera.position.x / TILE_W) * TILE_W;
    const cy = Math.round(camera.position.y / TILE_H) * TILE_H;
    tilesRef.current.forEach((g, i) => {
      if (!g) return;
      const ox = (i % TILE_GRID_SIZE) - TILE_GRID_OFFSET;
      const oy = Math.floor(i / TILE_GRID_SIZE) - TILE_GRID_OFFSET;
      g.position.set(cx + ox * TILE_W, cy + oy * TILE_H, 0);
    });
    wallAnimationsRef.current.forEach((state) => animateWallBlock(state, clock.elapsedTime));
  });

  const handleBlockClick = () => {};

  const renderTile = (idx: number) => {
    return (
      <group key={idx} ref={(el) => (tilesRef.current[idx] = el as THREE.Group)}>
        <EmptyBlocks rects={emptyRects} />
        {layout.map((rect) => {
          const dataItem: GridItemData = getDataItem(rect.dataIndex) ?? {
            type: 'empty',
            id: rect.dataIndex >= 100 ? `fill-${rect.dataIndex}` : 'unknown',
            width: rect.w,
            height: rect.h,
            depthOffset: rect.depthOffset,
          };
          const illustItem = dataItem.illustrationItems?.[0];
          const uid = `tile-${idx}-rect-${rect.dataIndex}`;

          // Use lightweight EmptyBlock for filler rects (no useFrame overhead)
          if (rect.dataIndex >= 100 || (rect.dataIndex < 10 && dataItem.type === 'empty')) return null;

          return (
             <WallBlock
              key={uid} uid={uid} rect={rect} data={dataItem}
              onClick={handleBlockClick}
              illustrationItem={illustItem}
              onIllustrationClick={onIllustrationClick}
              onTextClick={onTextClick}
              onReportClick={onReportClick}
              isModalOpen={isModalOpen}
              engraveTexture={engraveTexture}
              registerAnimation={registerAnimation}
            />
          );
        })}
        <SocialLinks isMobile={isMobile} isModalOpen={isModalOpen} />
      </group>
    );

  };

  return (
    <group>
      {Array.from({ length: TILE_COUNT }).map((_, i) => renderTile(i))}
      {/* Global Embed Layer: each content block appears only ONCE globally */}
      {layout.map((rect) => {
        const dataItem = getDataItem(rect.dataIndex);
        if (!dataItem) return null;
        const illustItem = dataItem.illustrationItems?.[0];
        const needsHtml = illustItem?.type === 'youtube' || illustItem?.type === 'soundcloud' || dataItem.type === 'about_name' || dataItem.type === 'about_text' || dataItem.type === 'usage_report';
        if (!needsHtml) return null;

        return <IndependentEmbed key={`global-${rect.dataIndex}`} rect={rect} data={dataItem} illustrationItem={illustItem} isMobile={isMobile} />;
      })}
    </group>
  );
}
