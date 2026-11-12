// The mod's named values in the session, as $.state keys them: the scene's frame count, which
// the pane and the band read while drawing, so a new frame draws them again and nothing else;
// and a draw count for each tab, and for the pane and the band together, which each reads as
// it draws, so what one tab shows changing draws that tab again and no other
export type PokemonFrame = number
export type TabDraws = number

declare module 'claude-code' {
  interface PluginState {
    'pokeclaude-mod': { frame: PokemonFrame; tab: StateFamily<TabDraws> }
  }
}
