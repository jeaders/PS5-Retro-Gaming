import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useSystem } from '../state/useSystem'

/**
 * Sfondo ambientale 3D (Three.js): campo di particelle in lento movimento.
 * L'animazione è calcolata interamente nella GPU (shader), quindi la CPU non
 * fa alcun lavoro per frame; il colore segue il gioco selezionato.
 *
 * `paused` ferma il rendering quando un gioco o una finestra-app coprono lo
 * sfondo, così non sottrae potenza grafica al contenuto in primo piano.
 */

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uSize;
  uniform float uScale;
  uniform float uYMin;
  uniform float uYMax;
  attribute float aRand;
  varying float vFade;

  void main() {
    vec3 p = position;
    float range = uYMax - uYMin;
    p.y = mod(p.y - uYMin + uTime * uSpeed, range) + uYMin;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    gl_PointSize = uSize * aRand * (uScale / max(0.001, -mv.z));
    vFade = 0.6 + 0.4 * sin(uTime * 1.1 + aRand * 24.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vFade;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, edge * uOpacity * vFade);
  }
`

interface Layer {
  points: THREE.Points
  material: THREE.ShaderMaterial
}

export function AmbientBackground({ accent, paused = false }: { accent: string; paused?: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null)
  const accentRef = useRef(accent)
  accentRef.current = accent
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const reduceMotion = useSystem((s) => s.prefs.reduceMotion)

  /** Comandi imperativi di avvio/arresto del loop, impostati dall'effetto di setup. */
  const startRef = useRef<(() => void) | null>(null)
  const stopRef = useRef<(() => void) | null>(null)

  // Spegne o riaccende lo sfondo quando si apre/chiude un gioco.
  useEffect(() => {
    if (paused) stopRef.current?.()
    else startRef.current?.()
  }, [paused])

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 200)
    camera.position.set(0, 4, 26)

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(dpr)
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.domElement.className = 'background-3d'
    mount.appendChild(renderer.domElement)

    const current = new THREE.Color(accentRef.current)
    const target = new THREE.Color(accentRef.current)
    const layers: Layer[] = []

    const buildLayer = (
      count: number,
      spread: number,
      size: number,
      opacity: number,
      speed: number,
      yMin: number,
      yMax: number,
    ) => {
      const geo = new THREE.BufferGeometry()
      const pos = new Float32Array(count * 3)
      const rand = new Float32Array(count)
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * spread
        pos[i * 3 + 1] = yMin + Math.random() * (yMax - yMin)
        pos[i * 3 + 2] = -12 - Math.random() * 24
        rand[i] = 0.55 + Math.random() * 0.85
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1))

      const material = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: speed },
          uSize: { value: size },
          uScale: { value: window.innerHeight * dpr * 0.5 },
          uYMin: { value: yMin },
          uYMax: { value: yMax },
          uColor: { value: current },
          uOpacity: { value: opacity },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })

      const points = new THREE.Points(geo, material)
      points.frustumCulled = false
      scene.add(points)
      layers.push({ points, material })
    }

    buildLayer(1100, 90, 0.34, 0.85, 0.11, -22, 22)
    buildLayer(320, 70, 0.72, 0.5, 0.07, -16, 16)

    let raf = 0
    let elapsed = 0
    const clock = new THREE.Clock()
    const motion = reduceMotion ? 0.25 : 1
    const scaleUniform = { get: () => window.innerHeight * dpr * 0.5 }

    const frame = () => {
      const dt = Math.min(0.05, clock.getDelta())
      elapsed += dt * motion
      for (const l of layers) l.material.uniforms.uTime.value = elapsed

      target.set(accentRef.current)
      current.lerp(target, 0.03)

      camera.position.x = Math.sin(elapsed * 0.08) * 3
      camera.position.y = 4 + Math.cos(elapsed * 0.1) * 1.4
      camera.lookAt(0, 0, 0)

      renderer.render(scene, camera)
    }

    const loop = () => {
      frame()
      raf = requestAnimationFrame(loop)
    }

    // Durante i giochi lo sfondo viene spento del tutto (loop + canvas nascosto):
    // così non sottrae né CPU né GPU all'emulatore.
    startRef.current = () => {
      if (raf) return
      renderer.domElement.style.display = ''
      clock.getDelta() // scarta il tempo trascorso in pausa
      loop()
    }
    stopRef.current = () => {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      renderer.domElement.style.display = 'none'
    }

    if (pausedRef.current) stopRef.current()
    else startRef.current()

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
      const s = scaleUniform.get()
      for (const l of layers) l.material.uniforms.uScale.value = s
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      layers.forEach((l) => {
        l.points.geometry.dispose()
        l.material.dispose()
      })
      renderer.dispose()
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement)
    }
  }, [reduceMotion])

  return <div ref={mountRef} aria-hidden="true" />
}
