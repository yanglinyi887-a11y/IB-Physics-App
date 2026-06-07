import { useEffect, useRef } from "react"

export default function PhysicsBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    let animId
    const mouse = { x: -9999, y: -9999, influence: 0 }

    function resize() {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener("resize", resize)

    function onMove(e) {
      mouse.x = e.clientX
      mouse.y = e.clientY
      mouse.influence = Math.min(mouse.influence + 0.015, 1)
    }
    function onLeave() {
      // Don't snap to zero — gently fade out
    }
    window.addEventListener("mousemove", onMove, { passive: true })
    document.addEventListener("mouseleave", onLeave)

    const particles = []
    const count = 60
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.03,
        vy: (Math.random() - 0.5) * 0.03,
        r: Math.random() * 1.5 + 0.6,
        charge: Math.random() > 0.5 ? 1 : -1,
        // Unique drift angle for each particle
        drift: Math.random() * Math.PI * 2,
        driftSpeed: 0.00006 + Math.random() * 0.0001,
      })
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Fade mouse influence when not moving
      mouse.influence *= 0.995
      if (mouse.influence < 0.001) mouse.influence = 0

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x
          const dy = particles[i].y - particles[j].y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 120) {
            const alpha = (1 - dist / 120) * 0.06
            ctx.strokeStyle = "rgba(96, 165, 250, " + alpha + ")"
            ctx.lineWidth = 0.3
            ctx.beginPath()
            ctx.moveTo(particles[i].x, particles[i].y)
            ctx.lineTo(particles[j].x, particles[j].y)
            ctx.stroke()
          }
        }
      }

      for (const p of particles) {
        // Very gentle inter-particle forces
        for (const other of particles) {
          if (other === p) continue
          const dx = p.x - other.x
          const dy = p.y - other.y
          const dist = Math.sqrt(dx * dx + dy * dy) + 25
          const force = (p.charge * other.charge) / (dist * dist) * 20
          p.vx += (dx / dist) * force * 0.005
          p.vy += (dy / dist) * force * 0.005
        }

        // Subtle drift (like Brownian motion)
        p.drift += p.driftSpeed
        p.vx += Math.cos(p.drift) * 0.0006
        p.vy += Math.sin(p.drift) * 0.0006

        const card = document.getElementById("auth-card")
        const overCard = card && mouse.x > 0 && mouse.y > 0 && (function () {
          const r = card.getBoundingClientRect()
          return mouse.x >= r.left && mouse.x <= r.right && mouse.y >= r.top && mouse.y <= r.bottom
        })()
        // Very gentle mouse pull — like a breeze, not a magnet
        if (mouse.influence > 0.005 && !overCard) {
          const dx = mouse.x - p.x
          const dy = mouse.y - p.y
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < 250) {
            const strength = (1 - dist / 250) * mouse.influence * 0.00025
            p.vx += dx * strength
            p.vy += dy * strength
          }
        }

        // Heavy damping for floaty feel
        p.vx *= 0.998
        p.vy *= 0.998

        p.x += p.vx
        p.y += p.vy

        // Wrap
        if (p.x < -20) p.x = canvas.width + 20
        if (p.x > canvas.width + 20) p.x = -20
        if (p.y < -20) p.y = canvas.height + 20
        if (p.y > canvas.height + 20) p.y = -20

        // Soft glow
        const color = p.charge > 0 ? "59, 130, 246" : "99, 102, 241"
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3)
        grad.addColorStop(0, "rgba(" + color + ", 0.35)")
        grad.addColorStop(0.5, "rgba(" + color + ", 0.05)")
        grad.addColorStop(1, "rgba(" + color + ", 0)")
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2)
        ctx.fill()

        // Tiny core
        ctx.fillStyle = "rgba(" + color + ", 0.6)"
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }

      animId = requestAnimationFrame(draw)
    }

    draw()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener("resize", resize)
      window.removeEventListener("mousemove", onMove)
      document.removeEventListener("mouseleave", onLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0"
      style={{ pointerEvents: "none" }}
    />
  )
}
