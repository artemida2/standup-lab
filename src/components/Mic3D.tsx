import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const BASE = import.meta.env.BASE_URL

/*
  Микрофон на сцене. Сначала показываем лёгкий рендер (webp, 40 КБ), затем,
  когда браузер свободен, подгружаем three.js отдельным чанком и модель из Blender.
  Рисуем только пока сцена на экране и вкладка активна.
*/
export function Mic3D({ light }: { light: RefObject<number> }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = box.current
    const cv = canvas.current
    if (!el || !cv) return
    let stop = () => {}
    let cancelled = false
    const run = () => {
      if (!cancelled) setup(el, cv, light).then((s) => (cancelled ? s() : (stop = s)))
    }
    const ric = 'requestIdleCallback' in window
    const handle = ric ? window.requestIdleCallback(run, { timeout: 1200 }) : window.setTimeout(run, 200)
    return () => {
      cancelled = true
      if (ric) window.cancelIdleCallback(handle)
      else window.clearTimeout(handle)
      stop()
    }
  }, [light])

  return (
    <div ref={box} className="st-mic">
      <img src={`${BASE}mic-poster-top.webp`} alt="" fetchPriority="high" decoding="async" />
      <canvas ref={canvas} aria-label="Микрофон на сцене. Его можно покрутить мышью" role="img" />
    </div>
  )
}

async function setup(box: HTMLDivElement, canvas: HTMLCanvasElement, light: RefObject<number>) {
  const [THREE, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
    import('three'),
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/environments/RoomEnvironment.js'),
  ])
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

  let renderer: InstanceType<typeof THREE.WebGLRenderer>
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  } catch {
    return () => {} // нет WebGL: остаётся картинка
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.toneMappingExposure = 1.35

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = env
  scene.environmentIntensity = 0.42

  const camera = new THREE.PerspectiveCamera(24, 1, 0.01, 100)
  // Свет как на сцене: тёплый прожектор сверху, красная контровая от неона, слабый холодный слева
  const key = new THREE.SpotLight(0xffd6a6, 1, 0, Math.PI / 9, 0.6, 1.6)
  const rim = new THREE.DirectionalLight(0xff0032, 3.2)
  const rim2 = new THREE.PointLight(0xff2050, 1, 0, 1.5)
  const fill = new THREE.DirectionalLight(0x8fa4ff, 0.35)
  const house = new THREE.HemisphereLight(0xffe6cc, 0x2a1a1c, 0)
  scene.add(key, key.target, rim, rim2, fill, house)

  const spin = new THREE.Group()
  scene.add(spin)

  const resize = () => {
    const r = box.getBoundingClientRect()
    if (!r.width) return
    renderer.setSize(r.width, r.height, false)
    camera.aspect = r.width / r.height
    camera.updateProjectionMatrix()
  }

  const gltf = await new GLTFLoader().loadAsync(`${BASE}mic.glb`)
  const model = gltf.scene
  // Низ стойки скрыт: основание, нижняя штанга, зажим и кабель. Остаётся микрофон с верхом штанги
  const HIDE = /^(Base|Cable|Clutch|Knob|PoleLower)/
  model.traverse((o) => {
    if (HIDE.test(o.name)) o.visible = false
    const m = (o as { material?: { anisotropy?: number; roughness?: number } }).material
    // Анизотропия хрома в браузере даёт белую полосу на штанге
    if (m?.anisotropy) {
      m.anisotropy = 0
      m.roughness = 0.16
    }
  })
  spin.add(model)
  model.updateMatrixWorld(true)

  // Ось вращения проходит по штанге (x = 0, z = 0 в модели), кадр по видимой части
  const b = new THREE.Box3()
  model.traverse((o) => {
    if ((o as { isMesh?: boolean }).isMesh && o.visible && o.parent?.visible !== false) b.expandByObject(o)
  })
  const h = b.max.y - b.min.y
  const cy = (b.min.y + b.max.y) / 2
  const dist = (h * 0.6) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  camera.position.set(0, cy - h * 0.05, dist)
  camera.lookAt(0, cy + h * 0.02, 0)
  key.position.set(h * 0.2, b.max.y + h * 2.2, h * 0.7)
  key.target.position.set(0, b.max.y - h * 0.2, 0)
  key.intensity = 60 * h * h
  rim.position.set(h * 1.2, cy + h * 0.4, -h * 1.4)
  rim2.position.set(h * 0.6, cy + h * 0.3, -h * 0.7)
  rim2.intensity = 4 * h * h
  fill.position.set(-h * 1.5, cy, h * 0.8)

  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(box)

  // Вращение: медленно само, мышью можно раскрутить, инерция затухает к автоповороту
  const AUTO = reduce ? 0 : 0.0035
  let yaw = -0.35
  let vel = AUTO
  let dragX: number | null = null
  const down = (e: PointerEvent) => {
    dragX = e.clientX
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  }
  const move = (e: PointerEvent) => {
    if (dragX === null) return
    const dx = e.clientX - dragX
    yaw += dx * 0.008
    vel = dx * 0.008
    dragX = e.clientX
  }
  const up = () => {
    dragX = null
    canvas.style.cursor = 'grab'
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)

  let onScreen = true
  const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting))
  io.observe(box)

  renderer.setAnimationLoop(() => {
    if (!onScreen || document.hidden) return
    if (dragX === null) {
      vel += (AUTO - vel) * 0.03
      yaw += vel
    }
    spin.rotation.y = yaw
    const p = light.current ?? 0
    house.intensity = p * 1.4
    rim.intensity = 3.2 * (1 - p * 0.5)
    renderer.render(scene, camera)
  })
  // первый кадр готов: плавно меняем картинку на 3D
  requestAnimationFrame(() => box.classList.add('is-ready'))

  return () => {
    renderer.setAnimationLoop(null)
    ro.disconnect()
    io.disconnect()
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', up)
    model.traverse((o) => {
      const mesh = o as { geometry?: { dispose(): void }; material?: { dispose(): void } }
      mesh.geometry?.dispose()
      mesh.material?.dispose()
    })
    env.dispose()
    pmrem.dispose()
    renderer.dispose()
    box.classList.remove('is-ready')
  }
}
