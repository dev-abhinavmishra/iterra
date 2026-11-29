import { useEffect, useRef } from 'react';
import { MotionConfig } from 'motion/react';
import { Settings } from '../../apps/gradestack/pages/Settings';
import { FirebaseProvider } from '../../apps/gradestack/components/FirebaseProvider';
import { onTerrainTheme } from '../../apps/theme';
import '../../apps/gradestack/index.css';

export default function GradeStackToolSettings() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => onTerrainTheme((t) => {
    rootRef.current?.classList.toggle('dark', t === 'graphite');
  }), []);

  return (
    <FirebaseProvider>
      <MotionConfig reducedMotion="always">
        <div ref={rootRef} className="it-place-gradestack w-full bg-paper relative">
          <Settings embedded />
        </div>
      </MotionConfig>
    </FirebaseProvider>
  );
}
