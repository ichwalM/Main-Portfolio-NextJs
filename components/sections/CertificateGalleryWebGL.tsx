'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  MoveHorizontal,
  ShieldCheck,
} from 'lucide-react';
import type { Certificate } from '@/types/certificate';
import { useThemeColor } from '@/lib/hooks/useThemeColor';
import { ensureGsapRegistered, gsap } from '@/lib/animations/gsap';

interface CertificateGalleryWebGLProps {
  certificates: Certificate[];
  onSelectCert: (cert: Certificate) => void;
  isModalOpen: boolean;
}

interface TextureEntry {
  texture: THREE.Texture;
  aspect: number;
}

// Tracked per page session so the introductory sweep plays only once per visit
let showcaseTriggeredThisPage = false;

const VERTEX_SHADER = /* glsl */ `
  uniform float uVelocity;
  uniform float uNormalizedX;
  uniform float uFocus;
  uniform float uHover;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Reduce distortion smoothly to near-zero when the certificate is active in center focus
    float distortionMask = 1.0 - uFocus * 0.96;

    // Panoramic cylindrical arc along gallery X
    float arcInput = uNormalizedX * 2.3 + pos.x * 0.28;
    float arcZ = -pow(abs(arcInput), 1.62) * 0.32 * distortionMask;

    // Gentle edge tilt/ribbon curve matching curved visual gallery
    float ribbonCurveY = (uv.x - 0.5) * uNormalizedX * sin(uv.y * 3.14159265) * 0.08 * distortionMask;
    pos.y += ribbonCurveY;

    // Inertial wave bend driven by horizontal velocity
    float velWave = sin(uv.y * 3.14159265) * clamp(uVelocity, -1.6, 1.6) * 0.22 * distortionMask;
    pos.z += arcZ - abs(velWave) * 0.11;
    pos.x += velWave;

    // Crisp focal elevation for active & hovered certificates
    float lift = 1.0 + uFocus * 0.095 + uHover * 0.03;
    pos.xy *= lift;
    pos.z += uFocus * 0.46 + uHover * 0.14;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHasTexture;
  uniform float uTexAspect;
  uniform float uPlaneAspect;
  uniform float uFocus;
  uniform float uHover;
  uniform vec3 uCardBg;
  uniform vec3 uSurfaceBg;
  uniform vec3 uBorderColor;
  uniform vec3 uPrimaryColor;

  varying vec2 vUv;

  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = sdRoundedBox(centered, vec2(0.495, 0.495), 0.042);

    // Smooth anti-aliased corner mask
    float alpha = 1.0 - smoothstep(-0.004, 0.004, dist);
    if (alpha < 0.01) discard;

    // Outer border band
    float borderMask = smoothstep(-0.012, -0.005, dist) * (1.0 - smoothstep(-0.003, 0.004, dist));

    // Matte card background with subtle technical grid
    vec2 gridUv = fract(vUv * vec2(18.0, 13.0));
    float gridLine = step(0.965, gridUv.x) + step(0.965, gridUv.y);
    vec3 matteColor = mix(uCardBg, uSurfaceBg, 0.35) + clamp(gridLine, 0.0, 1.0) * 0.025;

    vec3 finalColor = matteColor;

    // Inner padded frame for uncropped aspect-preserved certificate image
    float padX = 0.055;
    float padY = 0.065;
    vec2 innerUv = (vUv - vec2(padX, padY)) / vec2(1.0 - 2.0 * padX, 1.0 - 2.0 * padY);

    if (innerUv.x >= 0.0 && innerUv.x <= 1.0 && innerUv.y >= 0.0 && innerUv.y <= 1.0) {
      if (uHasTexture > 0.5) {
        float innerAspect = uPlaneAspect * ((1.0 - 2.0 * padX) / (1.0 - 2.0 * padY));
        vec2 containUv = innerUv - 0.5;

        if (uTexAspect > innerAspect) {
          containUv.y *= uTexAspect / innerAspect;
        } else {
          containUv.x *= innerAspect / uTexAspect;
        }
        containUv += 0.5;

        if (containUv.x >= 0.0 && containUv.x <= 1.0 && containUv.y >= 0.0 && containUv.y <= 1.0) {
          vec4 tex = texture2D(uTexture, containUv);
          finalColor = mix(matteColor, tex.rgb, tex.a);
        }
      } else {
        float shimmer = 0.04 * sin(vUv.x * 6.0 + vUv.y * 4.0);
        finalColor = matteColor + shimmer;
      }
    }

    // Subtle specular sheen on hover / active focus
    float sheen = smoothstep(0.3, 0.9, vUv.x + vUv.y * 0.4) * (uHover * 0.08 + uFocus * 0.03);
    finalColor += uPrimaryColor * sheen;

    // Peripheral focus contrast attenuation (active certificate shines at 100% clarity)
    float peripheralDim = mix(0.84, 1.0, uFocus);
    finalColor *= peripheralDim;

    // Apply crisp border highlight (emerald glow when focused or hovered)
    vec3 activeBorder = mix(uBorderColor, uPrimaryColor, clamp(uFocus * 0.85 + uHover * 0.75, 0.0, 1.0));
    finalColor = mix(finalColor, activeBorder, borderMask);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

function getProxyImageUrl(src: string | null): string | null {
  if (!src) return null;
  if (src.startsWith('/')) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=1080&q=75`;
}

interface CardMeshProps {
  cert: Certificate;
  index: number;
  cardWidth: number;
  cardHeight: number;
  cardStep: number;
  currentIndexRef: MutableRefObject<number>;
  velocityRef: MutableRefObject<number>;
  hoveredIndexRef: MutableRefObject<number | null>;
  textureEntry: TextureEntry | undefined;
  colors: {
    card: THREE.Color;
    surface: THREE.Color;
    border: THREE.Color;
    primary: THREE.Color;
  };
  onCardClick: (index: number) => void;
  wasDragRef: MutableRefObject<boolean>;
}

function CertificateCardMesh({
  index,
  cardWidth,
  cardHeight,
  cardStep,
  currentIndexRef,
  velocityRef,
  hoveredIndexRef,
  textureEntry,
  colors,
  onCardClick,
  wasDragRef,
}: CardMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const hoverSmoothRef = useRef(0);

  const uniforms = useMemo(
    () => ({
      uTexture: { value: null as THREE.Texture | null },
      uHasTexture: { value: 0 },
      uTexAspect: { value: 4 / 3 },
      uPlaneAspect: { value: cardWidth / cardHeight },
      uVelocity: { value: 0 },
      uNormalizedX: { value: 0 },
      uFocus: { value: 0 },
      uHover: { value: 0 },
      uCardBg: { value: colors.card.clone() },
      uSurfaceBg: { value: colors.surface.clone() },
      uBorderColor: { value: colors.border.clone() },
      uPrimaryColor: { value: colors.primary.clone() },
    }),
    // Only allocate initial shader uniforms template once per card mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Sync dynamic theme colors, aspect ratio, and loaded texture onto the live ShaderMaterial uniforms
  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uCardBg.value.copy(colors.card);
    mat.uniforms.uSurfaceBg.value.copy(colors.surface);
    mat.uniforms.uBorderColor.value.copy(colors.border);
    mat.uniforms.uPrimaryColor.value.copy(colors.primary);
  }, [colors]);

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uPlaneAspect.value = cardWidth / cardHeight;
  }, [cardWidth, cardHeight]);

  useEffect(() => {
    const mat = materialRef.current;
    if (!mat) return;
    if (textureEntry) {
      mat.uniforms.uTexture.value = textureEntry.texture;
      mat.uniforms.uTexAspect.value = textureEntry.aspect;
      mat.uniforms.uHasTexture.value = 1;
    } else {
      mat.uniforms.uTexture.value = null;
      mat.uniforms.uHasTexture.value = 0;
    }
  }, [textureEntry]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    const mat = materialRef.current;
    if (!mesh || !mat) return;

    const relIndex = index - currentIndexRef.current;
    const isNear = Math.abs(relIndex) <= 5.5;
    mesh.visible = isNear;
    if (!isNear) return;

    const worldX = relIndex * cardStep;
    const normX = THREE.MathUtils.clamp(relIndex / 2.6, -1.5, 1.5);

    // Focus peaks at 1.0 when centered (relIndex == 0), drops cleanly for flanking cards
    const distNorm = Math.min(Math.abs(relIndex) / 1.15, 1);
    const focus = 1 - distNorm * distNorm * (3 - 2 * distNorm);

    // Panoramic arched fan: flanking cards curve in Z, drop slightly in Y, and tilt gently
    const rotY = -relIndex * 0.16 * (1 - focus * 0.92);
    const rotZ = -relIndex * 0.042 * (1 - focus * 0.9);
    const arcZ = -Math.pow(Math.abs(relIndex), 1.45) * 0.16 * (1 - focus * 0.85);
    const arcY = focus * 0.05 - Math.pow(Math.abs(relIndex), 1.45) * 0.095 * (1 - focus * 0.88);

    mesh.position.set(worldX, arcY, arcZ);
    mesh.rotation.set(0, rotY, rotZ);

    const isHovered = hoveredIndexRef.current === index ? 1 : 0;
    hoverSmoothRef.current = THREE.MathUtils.damp(hoverSmoothRef.current, isHovered, 10, delta);

    const u = mat.uniforms;
    u.uVelocity.value = velocityRef.current;
    u.uNormalizedX.value = normX;
    u.uFocus.value = focus;
    u.uHover.value = hoverSmoothRef.current;
  });

  return (
    <mesh
      ref={meshRef}
      onPointerOver={(e) => {
        e.stopPropagation();
        hoveredIndexRef.current = index;
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        if (hoveredIndexRef.current === index) {
          hoveredIndexRef.current = null;
        }
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (wasDragRef.current) return;
        onCardClick(index);
      }}
    >
      <planeGeometry args={[cardWidth, cardHeight, 32, 24]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  );
}

interface GallerySceneProps {
  certificates: Certificate[];
  targetIndexRef: MutableRefObject<number>;
  currentIndexRef: MutableRefObject<number>;
  velocityRef: MutableRefObject<number>;
  isDraggingRef: MutableRefObject<boolean>;
  isShowcasingRef: MutableRefObject<boolean>;
  wasDragRef: MutableRefObject<boolean>;
  onActiveChange: (index: number) => void;
  onShowcaseStateChange: (active: boolean) => void;
  onCardClick: (index: number) => void;
}

function GalleryScene({
  certificates,
  targetIndexRef,
  currentIndexRef,
  velocityRef,
  isDraggingRef,
  isShowcasingRef,
  wasDragRef,
  onActiveChange,
  onShowcaseStateChange,
  onCardClick,
}: GallerySceneProps) {
  const { viewport, gl } = useThree();
  const hoveredIndexRef = useRef<number | null>(null);
  const lastReportedIndexRef = useRef(-1);
  const lastReportedShowcaseRef = useRef(false);
  const textureCacheRef = useRef<Map<string, TextureEntry>>(new Map());
  const loadingUrlsRef = useRef<Set<string>>(new Set());
  const [texturesByUrl, setTexturesByUrl] = useState<Record<string, TextureEntry>>({});

  const primary = useThemeColor('--primary', '#10b981');
  const card = useThemeColor('--card', '#ffffff');
  const surface = useThemeColor('--muted', '#f1f5f9');
  const border = useThemeColor('--border', '#cbd5e1');

  const colors = useMemo(
    () => ({ card, surface, border, primary }),
    [card, surface, border, primary]
  );

  // Responsive card sizing based on R3F viewport width
  const isCompact = viewport.width < 6.4;
  const cardWidth = isCompact ? Math.min(viewport.width * 0.68, 3.2) : Math.min(viewport.width * 0.3, 3.4);
  const cardHeight = cardWidth * 0.72;
  const cardStep = cardWidth * (isCompact ? 1.06 : 1.12);

  // Clean up GPU textures only when gallery unmounts
  useEffect(() => {
    const cache = textureCacheRef.current;
    return () => {
      cache.forEach((entry) => entry.texture.dispose());
      cache.clear();
      document.body.style.cursor = '';
    };
  }, []);

  const loadTextureForIndex = useCallback(
    (idx: number, loader: THREE.TextureLoader, maxAniso: number) => {
      const proxyUrl = getProxyImageUrl(certificates[idx]?.image ?? null);
      if (!proxyUrl) return;
      if (textureCacheRef.current.has(proxyUrl) || loadingUrlsRef.current.has(proxyUrl)) return;

      loadingUrlsRef.current.add(proxyUrl);
      loader.load(
        proxyUrl,
        (tex) => {
          loadingUrlsRef.current.delete(proxyUrl);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.anisotropy = maxAniso;
          tex.needsUpdate = true;

          const img = tex.image as { width?: number; height?: number } | undefined;
          const aspect =
            img && img.width && img.height && img.height > 0
              ? img.width / img.height
              : 4 / 3;

          textureCacheRef.current.set(proxyUrl, { texture: tex, aspect });
          setTexturesByUrl((prev) => ({
            ...prev,
            [proxyUrl]: { texture: tex, aspect },
          }));
        },
        undefined,
        () => {
          loadingUrlsRef.current.delete(proxyUrl);
        }
      );
    },
    [certificates]
  );

  // Lazy-load textures around active index
  const ensureWindowTextures = useCallback(
    (centerIdx: number) => {
      if (!certificates.length) return;
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');

      const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 4);
      const start = Math.max(0, centerIdx - 7);
      const end = Math.min(certificates.length - 1, centerIdx + 7);

      for (let i = start; i <= end; i++) {
        loadTextureForIndex(i, loader, maxAniso);
      }
    },
    [certificates.length, gl.capabilities, loadTextureForIndex]
  );

  // Preload initial window immediately, then progressively warm remaining certificates for smooth showcase sweep
  useEffect(() => {
    lastReportedIndexRef.current = -1;
    ensureWindowTextures(Math.round(targetIndexRef.current));

    if (certificates.length <= 8) return;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 4);

    let cursor = 8;
    const batchSize = 5;
    let timerId: number | null = null;

    const loadNextBatch = () => {
      const end = Math.min(certificates.length, cursor + batchSize);
      for (let i = cursor; i < end; i++) {
        loadTextureForIndex(i, loader, maxAniso);
      }
      cursor = end;
      if (cursor < certificates.length) {
        timerId = window.setTimeout(loadNextBatch, 140);
      }
    };

    timerId = window.setTimeout(loadNextBatch, 180);
    return () => {
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [certificates, ensureWindowTextures, gl.capabilities, loadTextureForIndex, targetIndexRef]);

  useFrame((_, delta) => {
    const maxIdx = Math.max(0, certificates.length - 1);
    const clampedTarget = THREE.MathUtils.clamp(targetIndexRef.current, 0, maxIdx);

    // Magnetic snap to nearest card only during idle manual state (never during showcase or active drag)
    if (!isDraggingRef.current && !isShowcasingRef.current) {
      const snapped = Math.round(clampedTarget);
      if (Math.abs(clampedTarget - snapped) < 0.28) {
        targetIndexRef.current = THREE.MathUtils.damp(clampedTarget, snapped, 6, delta);
      } else {
        targetIndexRef.current = clampedTarget;
      }
    }

    const prev = currentIndexRef.current;
    const dampSpeed = isShowcasingRef.current ? 18 : isDraggingRef.current ? 16 : 8.5;
    const next = THREE.MathUtils.damp(prev, targetIndexRef.current, dampSpeed, delta);
    currentIndexRef.current = next;

    const rawVel = (next - prev) / Math.max(delta, 0.008);
    const velScale = isShowcasingRef.current ? 0.14 : 0.25;
    velocityRef.current = THREE.MathUtils.damp(velocityRef.current, rawVel * velScale, 10, delta);

    const activeIdx = THREE.MathUtils.clamp(Math.round(next), 0, maxIdx);
    if (activeIdx !== lastReportedIndexRef.current) {
      lastReportedIndexRef.current = activeIdx;
      onActiveChange(activeIdx);
      ensureWindowTextures(activeIdx);
    }

    if (lastReportedShowcaseRef.current !== isShowcasingRef.current) {
      lastReportedShowcaseRef.current = isShowcasingRef.current;
      onShowcaseStateChange(isShowcasingRef.current);
    }
  });

  return (
    <group>
      {certificates.map((cert, idx) => {
        const proxyUrl = getProxyImageUrl(cert.image);
        const textureEntry = proxyUrl ? texturesByUrl[proxyUrl] : undefined;
        return (
          <CertificateCardMesh
            key={cert.id}
            cert={cert}
            index={idx}
            cardWidth={cardWidth}
            cardHeight={cardHeight}
            cardStep={cardStep}
            currentIndexRef={currentIndexRef}
            velocityRef={velocityRef}
            hoveredIndexRef={hoveredIndexRef}
            textureEntry={textureEntry}
            colors={colors}
            onCardClick={onCardClick}
            wasDragRef={wasDragRef}
          />
        );
      })}
    </group>
  );
}

export default function CertificateGalleryWebGL({
  certificates,
  onSelectCert,
  isModalOpen,
}: CertificateGalleryWebGLProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isShowcasing, setIsShowcasing] = useState(false);

  const targetIndexRef = useRef(0);
  const currentIndexRef = useRef(0);
  const velocityRef = useRef(0);
  const isDraggingRef = useRef(false);
  const isShowcasingRef = useRef(false);
  const wasDragRef = useRef(false);
  const isStageEngagedRef = useRef(false);
  const showcaseTimelineRef = useRef<gsap.core.Timeline | null>(null);

  const stopShowcaseRefs = useCallback((preservePosition = true) => {
    if (showcaseTimelineRef.current) {
      showcaseTimelineRef.current.kill();
      showcaseTimelineRef.current = null;
    }

    isShowcasingRef.current = false;

    if (preservePosition) {
      targetIndexRef.current = currentIndexRef.current;
    }
  }, []);

  const interruptShowcase = useCallback(
    (preservePosition = true) => {
      if (!isShowcasingRef.current && !showcaseTimelineRef.current) return;
      stopShowcaseRefs(preservePosition);
      setIsShowcasing(false);
    },
    [stopShowcaseRefs]
  );

  // Reset gallery index cleanly when category filter changes
  useEffect(() => {
    stopShowcaseRefs(false);
    targetIndexRef.current = 0;
    currentIndexRef.current = 0;
    velocityRef.current = 0;
  }, [certificates, stopShowcaseRefs]);

  // Interrupt showcase if lightbox opens
  useEffect(() => {
    if (isModalOpen) {
      stopShowcaseRefs(true);
    }
  }, [isModalOpen, stopShowcaseRefs]);

  // Pause WebGL render loop outside viewport to save GPU/battery
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { rootMargin: '140px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // First-visit automatic showcase: sweeps right-to-left across all certificates,
  // then glides smoothly back to certificate #1 — once per page session
  useEffect(() => {
    const el = stageRef.current;
    if (!el || certificates.length <= 1 || showcaseTriggeredThisPage) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    ensureGsapRegistered();

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || showcaseTriggeredThisPage) return;

        showcaseTriggeredThisPage = true;
        observer.disconnect();

        const maxIdx = Math.max(0, certificates.length - 1);
        const sweepDuration = THREE.MathUtils.clamp(certificates.length * 0.115, 2.2, 3.6);
        const returnDuration = THREE.MathUtils.clamp(certificates.length * 0.036, 0.85, 1.25);

        const proxy = { index: 0 };
        isShowcasingRef.current = true;
        setIsShowcasing(true);

        const tl = gsap.timeline({
          delay: 0.25,
          onComplete: () => {
            showcaseTimelineRef.current = null;
            isShowcasingRef.current = false;
            setIsShowcasing(false);
            targetIndexRef.current = 0;
          },
        });

        tl.to(proxy, {
          index: maxIdx,
          duration: sweepDuration,
          ease: 'power2.inOut',
          onUpdate: () => {
            targetIndexRef.current = proxy.index;
          },
        }).to(proxy, {
          index: 0,
          duration: returnDuration,
          delay: 0.22,
          ease: 'expo.inOut',
          onUpdate: () => {
            targetIndexRef.current = proxy.index;
          },
        });

        showcaseTimelineRef.current = tl;
      },
      { threshold: 0.35 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (showcaseTimelineRef.current) {
        showcaseTimelineRef.current.kill();
        showcaseTimelineRef.current = null;
        isShowcasingRef.current = false;
      }
    };
  }, [certificates.length]);

  // Pointer drag + inertial throw (mouse & touch swipe)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let startX = 0;
    let lastX = 0;
    let lastTime = 0;
    let throwVelocity = 0;
    let pointerDown = false;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      interruptShowcase(true);
      isStageEngagedRef.current = true;

      pointerDown = true;
      isDraggingRef.current = true;
      wasDragRef.current = false;
      setIsDragging(true);

      startX = e.clientX;
      lastX = e.clientX;
      lastTime = performance.now();
      throwVelocity = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDown) return;
      const now = performance.now();
      const dt = Math.max(now - lastTime, 8);
      const dx = e.clientX - lastX;
      const totalDx = Math.abs(e.clientX - startX);

      if (totalDx > 6) {
        wasDragRef.current = true;
      }

      const pxPerCard = window.innerWidth < 640 ? 220 : 340;
      const indexDelta = -dx / pxPerCard;
      const maxIdx = Math.max(0, certificates.length - 1);

      targetIndexRef.current = THREE.MathUtils.clamp(
        targetIndexRef.current + indexDelta,
        -0.25,
        maxIdx + 0.25
      );

      throwVelocity = (indexDelta / dt) * 16;
      lastX = e.clientX;
      lastTime = now;
    };

    const onPointerUp = () => {
      if (!pointerDown) return;
      pointerDown = false;
      isDraggingRef.current = false;
      setIsDragging(false);

      const maxIdx = Math.max(0, certificates.length - 1);
      const projected = targetIndexRef.current + throwVelocity * 6.5;
      targetIndexRef.current = THREE.MathUtils.clamp(Math.round(projected), 0, maxIdx);

      // Clear drag flag after click event bubble completes
      window.setTimeout(() => {
        wasDragRef.current = false;
      }, 60);
    };

    const onPointerLeaveStage = () => {
      isStageEngagedRef.current = false;
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointerleave', onPointerLeaveStage);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointerleave', onPointerLeaveStage);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [certificates.length, interruptShowcase]);

  // Trackpad horizontal swipe, Shift+Wheel, and boundary-safe engaged mouse wheel
  // (never locks normal vertical page scrolling)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (isModalOpen) return;

      const isHorizontalIntent = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      const isEngagedVertical =
        isStageEngagedRef.current && el.contains(document.activeElement);

      if (!isHorizontalIntent && !isEngagedVertical) return;

      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const maxIdx = Math.max(0, certificates.length - 1);

      // Release vertical scroll smoothly when engaged wheel reaches either gallery boundary
      if (!isHorizontalIntent && isEngagedVertical) {
        const atStart = targetIndexRef.current <= 0.02 && delta < 0;
        const atEnd = targetIndexRef.current >= maxIdx - 0.02 && delta > 0;
        if (atStart || atEnd) {
          return;
        }
      }

      e.preventDefault();
      interruptShowcase(true);

      targetIndexRef.current = THREE.MathUtils.clamp(
        targetIndexRef.current + delta * 0.0032,
        0,
        maxIdx
      );
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [certificates.length, interruptShowcase, isModalOpen]);

  const goToIndex = useCallback(
    (idx: number) => {
      interruptShowcase(false);
      const maxIdx = Math.max(0, certificates.length - 1);
      const clamped = THREE.MathUtils.clamp(idx, 0, maxIdx);
      targetIndexRef.current = clamped;
      setActiveIndex(clamped);
    },
    [certificates.length, interruptShowcase]
  );

  const handleCardClick = useCallback(
    (idx: number) => {
      if (isShowcasingRef.current) {
        interruptShowcase(true);
        goToIndex(idx);
        return;
      }

      const current = Math.round(currentIndexRef.current);
      if (Math.abs(idx - current) === 0 && Math.abs(idx - currentIndexRef.current) < 0.35) {
        const cert = certificates[idx];
        if (cert) onSelectCert(cert);
      } else {
        goToIndex(idx);
      }
    },
    [certificates, goToIndex, interruptShowcase, onSelectCert]
  );

  const activeCert = certificates[activeIndex] ?? certificates[0];
  if (!activeCert) return null;

  const safeActiveIndex = Math.min(activeIndex, certificates.length - 1);
  const total = certificates.length;
  const progressPct = total > 1 ? (safeActiveIndex / (total - 1)) * 100 : 100;

  return (
    <div className="relative select-none">
      {/* Curved 3D WebGL Gallery Stage */}
      <div
        ref={stageRef}
        role="region"
        aria-label="Interactive curved certificate gallery"
        tabIndex={0}
        onBlur={() => {
          isStageEngagedRef.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goToIndex(safeActiveIndex - 1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            goToIndex(safeActiveIndex + 1);
          } else if (e.key === 'Home') {
            e.preventDefault();
            goToIndex(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            goToIndex(total - 1);
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            interruptShowcase(true);
            onSelectCert(activeCert);
          }
        }}
        className={`relative w-full h-[300px] sm:h-[360px] md:h-[400px] overflow-hidden border border-border/80 bg-background/50 touch-pan-y focus-visible:outline-2 focus-visible:outline-primary ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* Subtle studio radial highlight behind active center card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,hsl(var(--primary)/0.08),transparent_65%)]"
        />

        <Canvas
          frameloop={isInView && !isModalOpen ? 'always' : 'never'}
          dpr={[1, 2]}
          camera={{ position: [0, 0, 5.2], fov: 40 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          className="!absolute inset-0"
        >
          <GalleryScene
            certificates={certificates}
            targetIndexRef={targetIndexRef}
            currentIndexRef={currentIndexRef}
            velocityRef={velocityRef}
            isDraggingRef={isDraggingRef}
            isShowcasingRef={isShowcasingRef}
            wasDragRef={wasDragRef}
            onActiveChange={setActiveIndex}
            onShowcaseStateChange={setIsShowcasing}
            onCardClick={handleCardClick}
          />
        </Canvas>

        {/* Edge Vignette Fades for Panoramic Depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 bg-gradient-to-r from-background/85 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 bg-gradient-to-l from-background/85 to-transparent"
        />

        {/* Drag / Swipe / Showcase Pill */}
        <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap flex items-center gap-1.5 px-3 py-1 bg-card/85 backdrop-blur-xs border border-border text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
          <MoveHorizontal className="w-3 h-3 text-primary shrink-0" />
          <span>
            {isShowcasing
              ? 'Showcasing collection · Interact anytime'
              : 'Drag, swipe or tap center card to inspect'}
          </span>
        </div>

        {/* Left / Right Floating Stage Arrows */}
        <button
          type="button"
          onClick={() => goToIndex(safeActiveIndex - 1)}
          disabled={!isShowcasing && safeActiveIndex <= 0}
          aria-label="Previous certificate"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 bg-card/90 backdrop-blur-xs border border-border hover:border-primary text-foreground flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => goToIndex(safeActiveIndex + 1)}
          disabled={!isShowcasing && safeActiveIndex >= total - 1}
          aria-label="Next certificate"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 bg-card/90 backdrop-blur-xs border border-border hover:border-primary text-foreground flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Active Certificate Focus Caption & Scrubber HUD */}
      <div className="mt-4 border-2 border-border bg-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold uppercase tracking-wider text-primary">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{activeCert.issuer}</span>
            </span>
            <span className="text-border">·</span>
            <span className="text-[11px] font-mono font-bold text-muted-foreground tabular-nums">
              {String(safeActiveIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
            {activeCert.credential_id && (
              <>
                <span className="text-border hidden sm:inline">·</span>
                <span className="hidden sm:inline text-[11px] font-mono text-muted-foreground truncate max-w-[220px]">
                  ID: {activeCert.credential_id}
                </span>
              </>
            )}
          </div>
          <h3 className="text-base sm:text-xl font-black tracking-tight text-foreground truncate">
            {activeCert.title}
          </h3>
        </div>

        {/* Scrubber + Inspect & Verify Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {total > 1 && (
            <div className="flex items-center gap-2 mr-1">
              <input
                type="range"
                min={0}
                max={total - 1}
                step={1}
                value={safeActiveIndex}
                onChange={(e) => goToIndex(Number(e.target.value))}
                aria-label="Browse certificate index"
                className="w-24 sm:w-32 accent-[hsl(var(--primary))] cursor-pointer"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              interruptShowcase(true);
              onSelectCert(activeCert);
            }}
            className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 hover:bg-primary/90 transition-colors cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Inspect</span>
          </button>

          {activeCert.credential_url && (
            <a
              href={activeCert.credential_url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 border border-border bg-background hover:border-primary text-foreground hover:text-primary text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
            >
              <span>Verify</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Thin Animated Progress Hairline */}
      <div className="h-[2px] w-full bg-border overflow-hidden">
        <div
          className="h-full bg-primary transition-[width] duration-200 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
}
