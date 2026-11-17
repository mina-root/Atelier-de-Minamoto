import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

interface SocialLinkDefinition {
  id: string;
  desktopPosition: [number, number, number];
  mobilePosition: [number, number, number];
  iconPath: string;
  logoPath?: string;
  url: string;
  iconSize?: [number, number];
  timeOffset: number;
}

interface AcrylicKeyHolderProps {
  position: [number, number, number];
  iconUrl: string;
  logoUrl?: string;
  linkUrl: string;
  iconSize?: [number, number];
  timeOffset?: number;
  isModalOpen: boolean;
}

const BASE_URL = import.meta.env.BASE_URL;

const SOCIAL_LINKS: SocialLinkDefinition[] = [
  {
    id: 'x',
    desktopPosition: [-1.5, -1.8, 0.5],
    mobilePosition: [-1.3, -2.2, 0.5],
    iconPath: 'x_logo.png',
    url: 'https://x.com/mina_Root',
    timeOffset: 0,
  },
  {
    id: 'pixiv',
    desktopPosition: [-0.7, -1.8, 0.55],
    mobilePosition: [-0.6, -2.2, 0.55],
    iconPath: 'pixiv_icon.png',
    logoPath: 'pixiv_logo.png',
    url: 'https://www.pixiv.net/users/87371443',
    timeOffset: 0.5,
  },
  {
    id: 'skeb',
    desktopPosition: [0.3, -1.8, 0.45],
    mobilePosition: [0.3, -2.2, 0.45],
    iconPath: 'skeb.svg',
    url: 'https://skeb.jp/@mina_Root',
    iconSize: [2, 0.6],
    timeOffset: 1,
  },
  {
    id: 'soundcloud',
    desktopPosition: [1.3, -1.8, 0.58],
    mobilePosition: [-1, -3.2, 0.58],
    iconPath: 'soundcloud.png',
    url: 'https://soundcloud.com/mina_root',
    iconSize: [1.6, 0.8],
    timeOffset: 1.5,
  },
];

function resolvePublicAsset(path: string) {
  return `${BASE_URL}${path}`;
}

function AcrylicKeyHolder({
  position,
  iconUrl,
  logoUrl,
  linkUrl,
  iconSize = [0.8, 0.8],
  timeOffset = 0,
  isModalOpen,
}: AcrylicKeyHolderProps) {
  const groupRef = useRef<THREE.Group>(null);
  const logoGroupRef = useRef<THREE.Group>(null);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const [iconTexture, loadedLogoTexture] = useTexture([iconUrl, logoUrl ?? iconUrl]);
  const logoTexture = logoUrl ? loadedLogoTexture : null;

  useFrame(({ clock }) => {
    const time = clock.elapsedTime + timeOffset;
    if (groupRef.current) {
      groupRef.current.rotation.z = Math.sin(time * 1.5) * 0.15;
      groupRef.current.rotation.x = Math.sin(time * 0.8) * 0.12;
    }
    if (logoGroupRef.current) {
      logoGroupRef.current.rotation.z = Math.sin(time * 2.2) * 0.12;
      logoGroupRef.current.rotation.x = Math.sin(time * 1.2) * 0.08;
    }
  });

  const acrylicMaterial = (texture: THREE.Texture) => (
    <meshPhysicalMaterial
      map={texture}
      transparent
      alphaTest={0.1}
      side={THREE.DoubleSide}
      roughness={0.02}
      metalness={0.1}
      transmission={0.95}
      thickness={0.05}
      ior={1.49}
      clearcoat={1}
      clearcoatRoughness={0}
      envMapIntensity={2}
    />
  );

  return (
    <group
      position={position}
      onPointerOver={(event) => {
        event.stopPropagation();
        if (!isModalOpen) document.body.classList.add('is-hovering-block');
      }}
      onPointerOut={() => document.body.classList.remove('is-hovering-block')}
      onPointerDown={(event) => {
        pointerDownPos.current = { x: event.clientX, y: event.clientY };
      }}
      onClick={(event) => {
        if (pointerDownPos.current) {
          const deltaX = event.clientX - pointerDownPos.current.x;
          const deltaY = event.clientY - pointerDownPos.current.y;
          if (Math.hypot(deltaX, deltaY) > 10) return;
        }
        event.stopPropagation();
        window.open(linkUrl, '_blank', 'noopener,noreferrer');
      }}
    >
      <group scale={0.48}>
        <mesh position={[0, 0, -2]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.05, 0.05, 4, 16]} />
          <meshStandardMaterial color="#b3f0ff" metalness={0.8} roughness={0.2} />
        </mesh>

        <group ref={groupRef} position={[0, -0.1, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <torusGeometry args={[0.08, 0.015, 16, 32]} />
            <meshStandardMaterial color="#ccc" metalness={0.9} roughness={0.1} />
          </mesh>

          <mesh position={[0, -iconSize[1] / 2 - 0.1, 0]} castShadow receiveShadow>
            <planeGeometry args={iconSize} />
            {acrylicMaterial(iconTexture)}
          </mesh>

          {logoTexture && (
            <group position={[0, -iconSize[1] - 0.1, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
                <torusGeometry args={[0.06, 0.012, 16, 32]} />
                <meshStandardMaterial color="#ccc" metalness={0.9} roughness={0.1} />
              </mesh>
              <group ref={logoGroupRef} position={[0, -0.1, 0]}>
                <mesh position={[0, -0.4, 0]} castShadow receiveShadow>
                  <planeGeometry args={[1.2, 0.45]} />
                  {acrylicMaterial(logoTexture)}
                </mesh>
              </group>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

export function SocialLinks({ isMobile, isModalOpen }: { isMobile: boolean; isModalOpen: boolean }) {
  return SOCIAL_LINKS.map((link) => (
    <AcrylicKeyHolder
      key={link.id}
      position={isMobile ? link.mobilePosition : link.desktopPosition}
      iconUrl={resolvePublicAsset(link.iconPath)}
      logoUrl={link.logoPath ? resolvePublicAsset(link.logoPath) : undefined}
      linkUrl={link.url}
      iconSize={link.iconSize}
      timeOffset={link.timeOffset}
      isModalOpen={isModalOpen}
    />
  ));
}
