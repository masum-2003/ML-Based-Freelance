import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Decorative WebGL "talent globe" for the home page hero:
 * a sphere of glowing dots (freelancers and clients), arcs of light flying
 * between hubs (bids and payments), an atmosphere glow and an orbit ring.
 * It follows the mouse a little and pauses when it is off screen.
 */

const TEAL = new THREE.Color("#2bd2b9");
const BLUE = new THREE.Color("#60b2fa");
const CORAL = new THREE.Color("#ff8a6b");

const RADIUS = 2;

function fibonacciSphere(count: number, radius: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const offset = 2 / count;
  const increment = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = i * offset - 1 + offset / 2;
    const r = Math.sqrt(1 - y * y);
    const phi = i * increment;
    points.push(new THREE.Vector3(Math.cos(phi) * r * radius, y * radius, Math.sin(phi) * r * radius));
  }
  return points;
}

// Round, soft points whose size pulses over time
const pointVertex = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vFade;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float pulse = 0.75 + 0.25 * sin(uTime * 2.0 + aPhase);
    gl_PointSize = aSize * pulse * uPixelRatio * (6.0 / -mv.z);
    vColor = aColor;
    // dots on the far side of the globe are dimmer
    // camera is ~7.6 away: front of the globe is at z ≈ -5.6, back at z ≈ -9.6
    vFade = smoothstep(-9.6, -5.6, mv.z);
  }
`;
const pointFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor, alpha * (0.25 + 0.75 * vFade));
  }
`;

// Fresnel glow around the globe
const atmosphereVertex = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const atmosphereFragment = /* glsl */ `
  varying vec3 vNormal;
  uniform vec3 uColor;
  void main() {
    float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
    gl_FragColor = vec4(uColor, 1.0) * intensity;
  }
`;

interface Arc {
  line: THREE.Line;
  packet: THREE.Mesh;
  curve: THREE.QuadraticBezierCurve3;
  start: number;
  duration: number;
}

export default function HeroGlobe({ className = "" }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return; // WebGL unavailable: the hero still works without the globe
    }
    const pixelRatio = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 7.6);

    const globe = new THREE.Group();
    globe.rotation.x = 0.35;
    scene.add(globe);

    // Inner dark sphere hides the dots on the back side a little
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 0.985, 48, 48),
      new THREE.MeshBasicMaterial({ color: "#062b2e", transparent: true, opacity: 0.55 })
    );
    globe.add(core);

    // Dots
    const dots = fibonacciSphere(1400, RADIUS);
    const hubIndexes = new Set<number>();
    while (hubIndexes.size < 26) hubIndexes.add(Math.floor(Math.random() * dots.length));
    const positions = new Float32Array(dots.length * 3);
    const colors = new Float32Array(dots.length * 3);
    const sizes = new Float32Array(dots.length);
    const phases = new Float32Array(dots.length);
    dots.forEach((p, i) => {
      positions.set([p.x, p.y, p.z], i * 3);
      const hub = hubIndexes.has(i);
      const color = hub ? CORAL : TEAL.clone().lerp(BLUE, Math.random() * 0.7);
      colors.set([color.r, color.g, color.b], i * 3);
      sizes[i] = hub ? 9 : 3.2;
      phases[i] = Math.random() * Math.PI * 2;
    });
    const pointsGeometry = new THREE.BufferGeometry();
    pointsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pointsGeometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    pointsGeometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    pointsGeometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    const pointsMaterial = new THREE.ShaderMaterial({
      vertexShader: pointVertex,
      fragmentShader: pointFragment,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    globe.add(new THREE.Points(pointsGeometry, pointsMaterial));

    // Atmosphere
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.18, 48, 48),
      new THREE.ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        uniforms: { uColor: { value: new THREE.Color("#2bd2b9") } },
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      })
    );
    scene.add(atmosphere);

    // Orbit ring with two satellites
    const orbit = new THREE.Group();
    orbit.rotation.set(1.15, 0.2, 0.35);
    scene.add(orbit);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(RADIUS * 1.45, 0.006, 8, 160),
      new THREE.MeshBasicMaterial({ color: "#60b2fa", transparent: true, opacity: 0.45 })
    );
    orbit.add(ring);
    const satellites = [CORAL, TEAL].map((color, i) => {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 16, 16),
        new THREE.MeshBasicMaterial({ color })
      );
      s.userData.offset = i * Math.PI;
      orbit.add(s);
      return s;
    });

    // Arcs of light between hubs (bids and payments travelling)
    const hubs = [...hubIndexes].map((i) => dots[i]);
    const arcs: Arc[] = [];
    const arcMaterial = () =>
      new THREE.LineBasicMaterial({ color: Math.random() < 0.5 ? "#ff8a6b" : "#5ce8cf", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
    const spawnArc = (now: number) => {
      const a = hubs[Math.floor(Math.random() * hubs.length)];
      let b = hubs[Math.floor(Math.random() * hubs.length)];
      if (a === b) b = hubs[(hubs.indexOf(a) + 3) % hubs.length];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const lift = 1 + a.distanceTo(b) * 0.35;
      mid.normalize().multiplyScalar(RADIUS * lift);
      const curve = new THREE.QuadraticBezierCurve3(a.clone(), mid, b.clone());
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(60));
      geometry.setDrawRange(0, 0);
      const material = arcMaterial();
      const line = new THREE.Line(geometry, material);
      const packet = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 10, 10),
        new THREE.MeshBasicMaterial({ color: material.color })
      );
      globe.add(line, packet);
      arcs.push({ line, packet, curve, start: now, duration: 2200 + Math.random() * 1200 });
    };
    const removeArc = (arc: Arc) => {
      globe.remove(arc.line, arc.packet);
      arc.line.geometry.dispose();
      (arc.line.material as THREE.Material).dispose();
      arc.packet.geometry.dispose();
      (arc.packet.material as THREE.Material).dispose();
    };

    // Size
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    // Mouse parallax
    const target = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth - 0.5) * 0.6;
      target.y = (e.clientY / window.innerHeight - 0.5) * 0.4;
    };
    window.addEventListener("pointermove", onPointerMove);

    // Pause when off screen
    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(mount);

    let frame = 0;
    let lastSpawn = 0;
    const startTime = performance.now();
    const render = (now: number) => {
      frame = requestAnimationFrame(render);
      if (!visible) return;
      const t = (now - startTime) / 1000;
      pointsMaterial.uniforms.uTime.value = t;
      globe.rotation.y = t * 0.12 + target.x;
      globe.rotation.x += (0.35 + target.y - globe.rotation.x) * 0.05;
      orbit.rotation.z = t * 0.15;
      satellites.forEach((s) => {
        const angle = t * 0.6 + s.userData.offset;
        s.position.set(Math.cos(angle) * RADIUS * 1.45, Math.sin(angle) * RADIUS * 1.45, 0);
      });

      if (now - lastSpawn > 450 && arcs.length < 9) {
        spawnArc(now);
        lastSpawn = now;
      }
      for (let i = arcs.length - 1; i >= 0; i--) {
        const arc = arcs[i];
        const p = (now - arc.start) / arc.duration;
        if (p >= 1.6) {
          removeArc(arc);
          arcs.splice(i, 1);
          continue;
        }
        // grow the line, then let its tail catch up
        const head = Math.min(1, p);
        const tail = Math.max(0, p - 0.6);
        arc.line.geometry.setDrawRange(Math.floor(tail * 61), Math.max(0, Math.floor((head - tail) * 61)));
        arc.packet.position.copy(arc.curve.getPoint(head));
        arc.packet.visible = p < 1;
        (arc.line.material as THREE.LineBasicMaterial).opacity = p > 1 ? Math.max(0, 1 - (p - 1) / 0.6) : 0.9;
      }
      renderer.render(scene, camera);
    };

    if (reduceMotion) {
      renderer.render(scene, camera);
    } else {
      frame = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      resizeObserver.disconnect();
      io.disconnect();
      arcs.forEach(removeArc);
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose?.();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} className={className} aria-hidden="true" />;
}
