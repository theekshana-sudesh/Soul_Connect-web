// Global Crisis Panel state so any screen (or high-risk escalation) can open it immediately.

import { createContext, useContext, useState } from 'react';

const CrisisContext = createContext(null);

export function CrisisProvider({ children }) {
  const [isCrisisOpen, setIsCrisisOpen] = useState(false);

  const openCrisis = () => setIsCrisisOpen(true);
  const closeCrisis = () => setIsCrisisOpen(false);

  return (
    <CrisisContext.Provider value={{ isCrisisOpen, openCrisis, closeCrisis }}>
      {children}
    </CrisisContext.Provider>
  );
}

export function useCrisis() {
  const ctx = useContext(CrisisContext);
  if (!ctx) throw new Error('useCrisis must be used inside CrisisProvider');
  return ctx;
}
