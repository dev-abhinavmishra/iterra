import { useWorkbench } from '../../apps/proof/store';
import { SettingsView } from '../../apps/proof/views/SettingsView';
import '../../apps/proof/index.css';

export default function ProofToolSettings() {
  const motion = useWorkbench((s) => s.settings.motion);

  return (
    <div className="it-place-proof" data-motion={motion}>
      <SettingsView />
    </div>
  );
}
