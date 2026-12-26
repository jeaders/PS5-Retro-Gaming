import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const SHIP_BOUND_X = 3.2
const SHIP_BOUND_Y = 1.8
const GATE_RADIUS = 3.2
const GATE_HIT = 2.5
const GATE_SPACING = 45
const TROPHY_SCORE = 20

interface Gate {
  mesh: THREE.Mesh
  prevZ: number
}
interface Asteroid {
  mesh: THREE.Mesh
  r: number
  prevZ: number
  consumed: boolean
}

/**
 * Astro Drift: arcade 3D in Three.js. Pilota la navicella attraverso i portali
 * neon evitando gli asteroidi. Punteggio = portali attraversati.
 */
export function AstroDrift({ paused, onTrophy }: GameProps) {
  const mountRef = useRef<HTMLDivElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const overRef = useRef(false)
  const trophyRef = useRef(false)

  const [runId, setRunId] = useState(0)
  const [hud, setHud] = useState({ gates: 0, shield: 100, speed: 42 })
  const [over, setOver] = useState(false)
  const [gatesPassed, setGatesPassed] = useState(0)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    overRef.current = false
    trophyRef.current = false
    setOver(false)
    setGatesPassed(0)
    setHud({ gates: 0, shield: 100, speed: 42 })

    let shield = 100
    let gates = 0

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x03040a, 0.011)

    const width = mount.clientWidth || 960
    const height = mount.clientHeight || 540
    const camera = new THREE.PerspectiveCamera(72, width / height, 0.1, 600)
    camera.position.set(0, 0.8, 7.5)

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setSize(width, height)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    mount.appendChild(renderer.domElement)

    scene.add(new THREE.AmbientLight(0x6b8cff, 0.7))
    const key = new THREE.PointLight(0x58c7ff, 60, 60)
    key.position.set(0, 2, 6)
    scene.add(key)

    // ---- navicella ----
    const ship = new THREE.Group()
    const bodyGeo = new THREE.ConeGeometry(0.5, 1.6, 4)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xcfe8ff,
      emissive: 0x2b8ff0,
      emissiveIntensity: 0.7,
      metalness: 0.7,
      roughness: 0.25,
      flatShading: true,
    })
    const body = new THREE.Mesh(bodyGeo, bodyMat)
    body.rotation.x = -Math.PI / 2
    ship.add(body)

    const glowGeo = new THREE.SphereGeometry(0.32, 12, 12)
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x58c7ff, transparent: true, opacity: 0.9 })
    const glow = new THREE.Mesh(glowGeo, glowMat)
    glow.position.z = 0.95
    ship.add(glow)
    scene.add(ship)

    // ---- stelle ----
    const STAR_COUNT = 1800
    const starGeo = new THREE.BufferGeometry()
    const starPos = new Float32Array(STAR_COUNT * 3)
    const starSpeeds = new Float32Array(STAR_COUNT)
    for (let i = 0; i < STAR_COUNT; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 120
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 80
      starPos[i * 3 + 2] = -Math.random() * 420
      starSpeeds[i] = 0.7 + Math.random() * 0.8
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
    const starMat = new THREE.PointsMaterial({
      color: 0x9fd8ff,
      size: 0.55,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const stars = new THREE.Points(starGeo, starMat)
    scene.add(stars)

    // ---- portali ----
    const gateGeo = new THREE.TorusGeometry(GATE_RADIUS, 0.16, 10, 40)
    const gateMaterials = [
      new THREE.MeshStandardMaterial({ color: 0x58c7ff, emissive: 0x1f7fe0, emissiveIntensity: 1.4, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0xff4fd8, emissive: 0xc01fa0, emissiveIntensity: 1.4, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color: 0xb95bff, emissive: 0x7a2fce, emissiveIntensity: 1.4, roughness: 0.35 }),
    ]
    const gatesList: Gate[] = []

    const spawnGate = (z: number) => {
      const mesh = new THREE.Mesh(gateGeo, gateMaterials[Math.floor(Math.random() * gateMaterials.length)])
      mesh.position.set((Math.random() - 0.5) * 3.6, (Math.random() - 0.5) * 2.2, z)
      scene.add(mesh)
      gatesList.push({ mesh, prevZ: z })
    }
    for (let i = 1; i <= 8; i++) spawnGate(-i * GATE_SPACING)

    // ---- asteroidi ----
    const astGeo = new THREE.IcosahedronGeometry(1, 0)
    const astMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, flatShading: true })
    const asteroids: Asteroid[] = []
    let astTimer = 0

    const spawnAsteroid = (z: number) => {
      const r = 0.55 + Math.random() * 0.7
      const mesh = new THREE.Mesh(astGeo, astMat)
      mesh.scale.setScalar(r)
      mesh.position.set((Math.random() - 0.5) * 7.5, (Math.random() - 0.5) * 4.2, z)
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3)
      scene.add(mesh)
      asteroids.push({ mesh, r, prevZ: z, consumed: false })
    }

    // ---- input ----
    const keys = new Set<string>()
    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.key.toLowerCase())
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(e.key.toLowerCase())) e.preventDefault()
    }
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase())
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let targetX = 0
    let targetY = 0
    let shipX = 0
    let shipY = 0

    const clock = new THREE.Clock()
    let raf = 0
    let hudTimer = 0

    const damage = (amount: number) => {
      shield -= amount
      if (flashRef.current) flashRef.current.style.opacity = '0.55'
      if (shield <= 0) {
        shield = 0
        overRef.current = true
        setOver(true)
      }
    }

    const animate = () => {
      const dt = Math.min(0.05, clock.getDelta())
      const active = !pausedRef.current && !overRef.current

      if (active) {
        // sterzo
        const speedMove = 4.6
        if (keys.has('arrowleft') || keys.has('a')) targetX -= speedMove * dt
        if (keys.has('arrowright') || keys.has('d')) targetX += speedMove * dt
        if (keys.has('arrowup') || keys.has('w')) targetY += speedMove * dt
        if (keys.has('arrowdown') || keys.has('s')) targetY -= speedMove * dt
        targetX = THREE.MathUtils.clamp(targetX, -SHIP_BOUND_X, SHIP_BOUND_X)
        targetY = THREE.MathUtils.clamp(targetY, -SHIP_BOUND_Y, SHIP_BOUND_Y)

        const smooth = 1 - Math.pow(0.0015, dt)
        shipX += (targetX - shipX) * smooth
        shipY += (targetY - shipY) * smooth
        ship.position.set(shipX, shipY, 0)
        ship.rotation.z = (targetX - shipX) * -0.4
        ship.rotation.x = (shipY - targetY) * -0.3
        glow.scale.setScalar(0.9 + Math.sin(clock.elapsedTime * 18) * 0.12)

        const worldSpeed = 42 + gates * 2

        // stelle
        const sp = starGeo.getAttribute('position') as THREE.BufferAttribute
        const spArr = sp.array as Float32Array
        for (let i = 0; i < STAR_COUNT; i++) {
          spArr[i * 3 + 2] += worldSpeed * dt * starSpeeds[i]
          if (spArr[i * 3 + 2] > 8) spArr[i * 3 + 2] -= 428
        }
        sp.needsUpdate = true

        // portali
        let minZ = 0
        for (const g of gatesList) {
          g.mesh.position.z += worldSpeed * dt
          g.mesh.rotation.z += dt * 0.6
          if (g.prevZ < 0 && g.mesh.position.z >= 0) {
            const d = Math.hypot(g.mesh.position.x - shipX, g.mesh.position.y - shipY)
            if (d > GATE_HIT) {
              damage(18)
            } else {
              gates += 1
              if (!trophyRef.current && gates >= TROPHY_SCORE) {
                trophyRef.current = true
                onTrophy()
              }
            }
          }
          g.prevZ = g.mesh.position.z
          minZ = Math.min(minZ, g.mesh.position.z)
        }
        for (const g of gatesList) {
          if (g.mesh.position.z > 12) {
            g.mesh.position.set(
              (Math.random() - 0.5) * 3.6,
              (Math.random() - 0.5) * 2.2,
              minZ - GATE_SPACING,
            )
            g.prevZ = g.mesh.position.z
          }
        }

        // asteroidi
        astTimer -= dt
        if (astTimer <= 0) {
          astTimer = Math.max(0.55, 1.5 - gates * 0.03)
          spawnAsteroid(-280)
        }
        for (let i = asteroids.length - 1; i >= 0; i--) {
          const a = asteroids[i]
          a.mesh.position.z += worldSpeed * dt
          a.mesh.rotation.x += dt * 1.2
          a.mesh.rotation.y += dt * 0.9
          if (!a.consumed && a.prevZ < 0 && a.mesh.position.z >= 0) {
            const d = Math.hypot(a.mesh.position.x - shipX, a.mesh.position.y - shipY)
            if (d < a.r + 0.6) {
              a.consumed = true
              damage(25)
            }
          }
          a.prevZ = a.mesh.position.z
          if (a.mesh.position.z > 14) {
            scene.remove(a.mesh)
            asteroids.splice(i, 1)
          }
        }

        // camera
        camera.position.x += (shipX * 0.4 - camera.position.x) * 0.08
        camera.position.y += (shipY * 0.4 + 0.8 - camera.position.y) * 0.08
        camera.lookAt(shipX * 0.6, shipY * 0.6, -14)
      }

      if (flashRef.current) {
        const o = Number(flashRef.current.style.opacity || '0')
        flashRef.current.style.opacity = String(o * 0.9)
      }

      hudTimer += dt
      if (hudTimer > 0.15) {
        hudTimer = 0
        setHud({ gates, shield: Math.round(shield), speed: Math.round(42 + gates * 2) })
      }

      renderer.render(scene, camera)
      raf = requestAnimationFrame(animate)
    }
    raf = requestAnimationFrame(animate)

    const onResize = () => {
      const w = mount.clientWidth
      const h = mount.clientHeight
      if (!w || !h) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const ro = new ResizeObserver(onResize)
    ro.observe(mount)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.geometry) mesh.geometry.dispose()
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose())
        else mat?.dispose()
      })
      renderer.dispose()
      if (renderer.domElement.parentElement === mount) mount.removeChild(renderer.domElement)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId])

  useEffect(() => {
    setGatesPassed(hud.gates)
  }, [hud.gates])

  return (
    <div className="neon-pulse" style={{ display: 'block' }}>
      <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />

      <div
        ref={flashRef}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 50%, transparent 40%, rgba(255,60,60,0.8))',
          opacity: 0,
          pointerEvents: 'none',
          zIndex: 4,
        }}
      />

      <div className="hud">
        <div>
          <div className="hud__label">Portali</div>
          <div className="hud__score">{hud.gates}</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="hud__chip">Velocità {hud.speed}</span>
          <span className="hud__chip" style={{ minWidth: 130 }}>
            Scudo
            <span
              style={{
                display: 'inline-block',
                verticalAlign: 'middle',
                marginLeft: 8,
                width: 66,
                height: 6,
                borderRadius: 99,
                background: 'rgba(255,255,255,0.18)',
                overflow: 'hidden',
              }}
            >
              <span
                style={{
                  display: 'block',
                  height: '100%',
                  width: `${hud.shield}%`,
                  background: hud.shield > 40 ? '#10b981' : '#ff5d5d',
                  transition: 'width 0.2s',
                }}
              />
            </span>
          </span>
        </div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Navicella distrutta</h2>
            <p>
              Portali attraversati: <strong>{gatesPassed}</strong>
              <br />
              Frecce o WASD per pilotare.
            </p>
            <div className="game-overlay__actions">
              <Focusable id="astro-restart" className="btn btn--primary" onActivate={() => setRunId((r) => r + 1)}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
