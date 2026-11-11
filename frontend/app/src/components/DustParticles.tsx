import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const PARTICLE_COUNT = 80
const SPRITE_SIZE = 35

export function DustParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false })
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(
      -window.innerWidth / 2,
      window.innerWidth / 2,
      window.innerHeight / 2,
      -window.innerHeight / 2,
      1,
      1000
    )
    camera.position.z = 500

    // Create particle texture
    const textureSize = 64
    const textureData = new Uint8Array(textureSize * textureSize * 4)
    for (let i = 0; i < textureSize * textureSize; i++) {
      const x = (i % textureSize) / textureSize * 2 - 1
      const y = Math.floor(i / textureSize) / textureSize * 2 - 1
      const d = Math.sqrt(x * x + y * y)
      const idx = i * 4
      if (d > 1) {
        textureData[idx] = 0
        textureData[idx + 1] = 0
        textureData[idx + 2] = 0
        textureData[idx + 3] = 0
      } else {
        const v = Math.pow(1 - d, 2.0)
        const c = Math.floor(v * 255)
        textureData[idx] = c
        textureData[idx + 1] = c
        textureData[idx + 2] = c
        textureData[idx + 3] = c
      }
    }
    const texture = new THREE.DataTexture(textureData, textureSize, textureSize)
    texture.minFilter = THREE.LinearFilter
    texture.needsUpdate = true

    // Mouse state
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 }

    // Create particles
    interface ParticleData {
      vx: number
      vy: number
      baseX: number
      baseY: number
      phase: number
    }

    const particlesData: ParticleData[] = []
    const spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      color: new THREE.Color(0xC9A84C),
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const sprites: THREE.Sprite[] = []
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const sprite = new THREE.Sprite(spriteMaterial.clone())
      const baseX = (Math.random() - 0.5) * window.innerWidth
      const baseY = (Math.random() - 0.5) * window.innerHeight
      sprite.position.set(baseX, baseY, 0)
      sprite.scale.set(SPRITE_SIZE, SPRITE_SIZE, 1)
      sprite.material.opacity = Math.random() * 0.25 + 0.1
      scene.add(sprite)
      sprites.push(sprite)
      particlesData.push({
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        baseX,
        baseY,
        phase: Math.random() * Math.PI * 2,
      })
    }

    let time = 0
    let animationId: number

    const animate = () => {
      mouse.x += (mouse.targetX - mouse.x) * 0.08
      mouse.y += (mouse.targetY - mouse.y) * 0.08
      time += 0.008

      for (let i = 0; i < sprites.length; i++) {
        const sprite = sprites[i]
        const particle = particlesData[i]
        const dx = mouse.x - sprite.position.x
        const dy = mouse.y - sprite.position.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const influenceRadius = 200

        particle.phase += 0.01
        const noiseX = Math.sin(time + particle.phase) * 0.5
        const noiseY = Math.cos(time + particle.phase * 0.8) * 0.5
        const returnForce = 0.002

        if (dist < influenceRadius && dist > 0) {
          const force = (1 - dist / influenceRadius) * 0.15
          particle.vx += (dx / dist) * force
          particle.vy += (dy / dist) * force
        } else {
          particle.vx += (particle.baseX - sprite.position.x) * returnForce
          particle.vy += (particle.baseY - sprite.position.y) * returnForce
        }

        particle.vx += noiseX * 0.05
        particle.vy += noiseY * 0.05
        particle.vx *= 0.95
        particle.vy *= 0.95
        sprite.position.x += particle.vx
        sprite.position.y += particle.vy
      }

      renderer.render(scene, camera)
      animationId = requestAnimationFrame(animate)
    }

    animate()

    const handleResize = () => {
      camera.left = -window.innerWidth / 2
      camera.right = window.innerWidth / 2
      camera.top = window.innerHeight / 2
      camera.bottom = -window.innerHeight / 2
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX - window.innerWidth / 2
      mouse.targetY = -(e.clientY - window.innerHeight / 2)
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('mousemove', handleMouseMove)

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animationId)
      renderer.dispose()
      texture.dispose()
      spriteMaterial.dispose()
      sprites.forEach((s) => s.material.dispose())
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  )
}
