import { Environment } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { IllustrationItem } from '../data';
import { THEME } from '../theme';
import { CameraController } from './CameraController';
import { InfiniteWall } from './InfiniteWall';

interface SceneProps {
  onIllustrationClick: (item: IllustrationItem) => void;
  onTextClick: (title: string, content: string) => void;
  onReportClick: (url: string) => void;
  isModalOpen: boolean;
}

function ResponsiveCamera() {
  const camera = useThree((state) => state.camera);
  const height = useThree((state) => state.size.height);

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;

    const referenceHeight = 800;
    const baselineFov = THREE.MathUtils.degToRad(THEME.camera.fov);
    const visibleHeight = 2 * THEME.camera.initialZ * Math.tan(baselineFov / 2);
    const pixelsPerUnit = referenceHeight / visibleHeight;
    const currentHeight = height / pixelsPerUnit;

    // Three.js camera instances are intentionally mutable.
    // eslint-disable-next-line react-hooks/immutability
    camera.fov = THREE.MathUtils.radToDeg(
      2 * Math.atan(currentHeight / (2 * THEME.camera.initialZ)),
    );
    camera.updateProjectionMatrix();
  }, [camera, height]);

  return null;
}

function SceneLighting() {
  const camera = useThree((state) => state.camera);
  const viewport = useThree((state) => state.viewport);
  const directionalRef = useRef<THREE.DirectionalLight>(null);
  const pointRef = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const directional = directionalRef.current;
    const point = pointRef.current;

    if (directional) {
      directional.position.set(
        camera.position.x + THEME.colors.directLightPos[0],
        camera.position.y + THEME.colors.directLightPos[1],
        THEME.colors.directLightPos[2],
      );
      directional.target.position.set(camera.position.x, camera.position.y, 0);
      directional.target.updateMatrixWorld();

      const halfWidth = viewport.width / 2 + 2;
      const halfHeight = viewport.height / 2 + 2;
      const shadowCamera = directional.shadow.camera;
      if (
        shadowCamera.left !== -halfWidth ||
        shadowCamera.right !== halfWidth ||
        shadowCamera.top !== halfHeight ||
        shadowCamera.bottom !== -halfHeight
      ) {
        shadowCamera.left = -halfWidth;
        shadowCamera.right = halfWidth;
        shadowCamera.top = halfHeight;
        shadowCamera.bottom = -halfHeight;
        shadowCamera.updateProjectionMatrix();
      }
    }

    point?.position.set(
      camera.position.x + THEME.colors.cameraPointLightOffset[0],
      camera.position.y + THEME.colors.cameraPointLightOffset[1],
      camera.position.z + THEME.colors.cameraPointLightOffset[2],
    );
  });

  return (
    <>
      <ambientLight intensity={THEME.colors.ambientLight} />
      <directionalLight
        ref={directionalRef}
        castShadow
        position={THEME.colors.directLightPos}
        intensity={THEME.colors.directLight}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={0.1}
        shadow-camera-far={100}
        shadow-bias={-0.00005}
        shadow-normalBias={0.05}
      />
      <pointLight
        ref={pointRef}
        intensity={THEME.colors.cameraPointLightIntensity}
        color={THEME.colors.cameraPointLight}
        distance={30}
        decay={1}
      />
      <Environment preset="sunset" environmentIntensity={THEME.colors.environmentIntensity} />
    </>
  );
}

export function Scene({
  onIllustrationClick,
  onTextClick,
  onReportClick,
  isModalOpen,
}: SceneProps) {
  return (
    <>
      <ResponsiveCamera />
      <CameraController />
      <SceneLighting />
      <color attach="background" args={[THEME.colors.background]} />

      <mesh position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color={THEME.colors.scenePlane} roughness={1} />
      </mesh>

      <InfiniteWall
        onIllustrationClick={onIllustrationClick}
        onTextClick={onTextClick}
        onReportClick={onReportClick}
        isModalOpen={isModalOpen}
      />
    </>
  );
}
