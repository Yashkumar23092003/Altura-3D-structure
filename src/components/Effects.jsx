import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

/** Contact shadows (AO), glow for lights/sun, filmic tone mapping, soft vignette. */
export default function Effects() {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={6} distanceFalloff={1.2} intensity={2.4} quality="medium" halfRes />
      <Bloom mipmapBlur intensity={0.35} luminanceThreshold={1.2} luminanceSmoothing={0.1} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.3} darkness={0.5} />
      <SMAA />
    </EffectComposer>
  )
}
