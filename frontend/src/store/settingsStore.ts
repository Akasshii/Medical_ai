import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SettingsState {
  gradcamOpacity: number       // 0.1 - 0.9, default 0.4
  showLowSeverity: boolean     // default true

  setGradcamOpacity: (v: number) => void
  toggleShowLowSeverity: () => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      gradcamOpacity: 0.4,
      showLowSeverity: true,

      setGradcamOpacity: (v) => set({ gradcamOpacity: v }),
      toggleShowLowSeverity: () => set((s) => ({ showLowSeverity: !s.showLowSeverity })),
    }),
    {
      name: 'settings-storage',
    }
  )
)
