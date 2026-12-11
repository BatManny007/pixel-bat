export type Trick = 'fly' | 'flip' | 'dance' | 'love' | 'screech'
// `run` counts up, so picking the same trick twice starts it again.
export type Show = { trick: Trick; run: number }

declare module 'claude-code' {
  interface PluginState {
    'pixel-bat': { isAsleep: boolean; isMenuOpen: boolean; show: Show | null }
  }
}
