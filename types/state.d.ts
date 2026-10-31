// The mod's named values in the session, as $.state keeps them: the scene's frame count, which
// the pane and the band read while drawing, so a new frame draws them again and nothing else
export type PokemonFrame = number

declare module 'claude-code' {
  interface PluginState {
    'pokemon-mod': { frame: PokemonFrame }
  }
}
