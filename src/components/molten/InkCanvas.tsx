import { useEffect, useRef } from 'react'

interface InkCanvasProps {
  color?: [number, number, number]
  mode?: 'hero' | 'works' | 'footer'
  reducedMotion?: boolean
  className?: string
}

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec3 uCol;
uniform int uCount;
uniform vec3 uPts[24];
void main(){
  vec2 q = gl_FragCoord.xy;
  float f = 0.0;
  for(int i = 0; i < 24; i++){
    if(i >= uCount) break;
    vec3 b = uPts[i];
    vec2 d = q - b.xy;
    f += (b.z * b.z) / max(dot(d, d), 1.0);
  }
  float a = smoothstep(0.92, 1.08, f);
  gl_FragColor = vec4(uCol * a, a);
}
`

export function InkCanvas({
  color = [0.05, 0.05, 0.05],
  mode = 'hero',
  reducedMotion = false,
  className = '',
}: InkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (reducedMotion) return
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    })
    if (!gl) return

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    if (!vs || !fs) return

    const prog = gl.createProgram()
    if (!prog) return
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    )
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(prog, 'uRes')
    const uCol = gl.getUniformLocation(prog, 'uCol')
    const uCount = gl.getUniformLocation(prog, 'uCount')
    const uPts = gl.getUniformLocation(prog, 'uPts')

    let visible = true
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true
      },
      { threshold: 0.01 }
    )
    observer.observe(canvas)

    const ptr = { x: 0.5, y: 0.5, active: false }
    const trail: { x: number; y: number; r: number; life: number }[] = []

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        ptr.x = (e.clientX - rect.left) / Math.max(1, rect.width)
        ptr.y = 1 - (e.clientY - rect.top) / Math.max(1, rect.height)
        ptr.active = true
        trail.push({
          x: ptr.x * canvas.width,
          y: ptr.y * canvas.height,
          r: Math.min(canvas.width, canvas.height) * (mode === 'works' ? 0.12 : 0.08),
          life: 1.0,
        })
        if (trail.length > 16) trail.shift()
      }
    }

    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('pointerdown', onPointer, { passive: true })

    let raf = 0
    const start = performance.now()

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (!visible) return

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }

      const t = (now - start) / 1000
      const pts = new Float32Array(24 * 3)
      let count = 0

      // Ambient wandering blobs
      const ambientCount = mode === 'works' ? 4 : 5
      for (let i = 0; i < ambientCount; i++) {
        const ax =
          (0.5 + 0.32 * Math.sin(t * (0.45 + i * 0.11) + i * 1.7)) * w
        const ay =
          (0.5 + 0.28 * Math.cos(t * (0.38 + i * 0.13) + i * 2.1)) * h
        const ar = Math.min(w, h) * (mode === 'works' ? 0.13 : 0.095)
        pts[count * 3] = ax
        pts[count * 3 + 1] = ay
        pts[count * 3 + 2] = ar
        count++
      }

      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].life -= 0.018
        if (trail[i].life <= 0) {
          trail.splice(i, 1)
          continue
        }
        if (count < 24) {
          pts[count * 3] = trail[i].x
          pts[count * 3 + 1] = trail[i].y
          pts[count * 3 + 2] = trail[i].r * trail[i].life
          count++
        }
      }

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(uRes, w, h)
      gl.uniform3f(uCol, color[0], color[1], color[2])
      gl.uniform1i(uCount, count)
      gl.uniform3fv(uPts, pts)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    }

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [color, mode, reducedMotion])

  if (reducedMotion) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  )
}
