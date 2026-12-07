// Persistent coral crisis button shown in the top bar (and landing header).
// Coral (#E57373) is strictly reserved for crisis actions.

import { LifeBuoy } from 'lucide-react';
import { useCrisis } from '../../context/CrisisContext';

export default function CrisisButton({ label = 'Need help now?' }) {
  const { openCrisis } = useCrisis();

  return (
    <button
      type="button"
      onClick={openCrisis}
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-crisis-coral text-[#410007] hover:bg-crisis-deep hover:text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
    >
      <LifeBuoy className="w-4 h-4 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
