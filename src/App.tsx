import { Canvas } from '@react-three/fiber';
import { Suspense, useCallback, useState } from 'react';
import type { IllustrationItem } from './data';
import { PortfolioModal, type ModalContent } from './components/PortfolioModal';
import { Scene } from './components/Scene';
import { THEME } from './theme';
import './index.css';

function App() {
  const [modalContent, setModalContent] = useState<ModalContent | null>(null);

  const closeModal = useCallback(() => setModalContent(null), []);
  const openIllustration = useCallback((item: IllustrationItem) => {
    setModalContent({ kind: 'illustration', item });
  }, []);
  const openText = useCallback((title: string, content: string) => {
    setModalContent({ kind: 'text', title, content });
  }, []);
  const openReport = useCallback((url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const isModalOpen = modalContent !== null;

  return (
    <main className={isModalOpen ? 'app modal-is-open' : 'app'}>
      <Canvas
        shadows
        gl={{ toneMappingExposure: 1.2, antialias: false }}
        camera={{ position: [0, 0, THEME.camera.initialZ], fov: THEME.camera.fov }}
        dpr={[1, 1.5]}
      >
        <Suspense fallback={null}>
          <Scene
            onIllustrationClick={openIllustration}
            onTextClick={openText}
            onReportClick={openReport}
            isModalOpen={isModalOpen}
          />
        </Suspense>
      </Canvas>

      <PortfolioModal content={modalContent} onClose={closeModal} />
    </main>
  );
}

export default App;
