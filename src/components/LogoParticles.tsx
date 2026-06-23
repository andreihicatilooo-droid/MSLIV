/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * LogoParticles
 * -------------
 * Renders the «Миссливуд» logo as a living point cloud.
 *
 * The `PointCloud` structure produced by `buildLogoPointCloud` is uploaded once
 * as buffer attributes (`position`, `aRandom`, `aColor`, `aSize`) and animated
 * entirely on the GPU:
 *   • intro    — particles fly in from a scattered cloud and assemble the logo
 *   • idle     — a soft flow-field makes the whole emblem breathe and shimmer
 *   • cursor   — particles are pushed away from the pointer and spring back
 *   • press    — holding the mouse / touch "explodes" the cloud, release reforms
 *
 * The component is renderer-agnostic about coordinates: home positions are stored
 * normalized (logo height = 1 unit) and scaled to the viewport every frame, so it
 * stays centred and crisp on any screen size without rebuilding the geometry.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { buildLogoPointCloud, type PointCloud } from '../lib/buildLogoPointCloud';

const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uProgress;      // 0..1 assembly
uniform vec2  uMouse;         // pointer position, world units
uniform float uMouseRadius;   // influence radius, world units
uniform float uMouseStrength; // repulsion strength, world units
uniform float uWorldScale;    // logo height in world units (viewport fit)
uniform float uPointWorld;    // base point size, world units
uniform float uPointPx;       // world -> px factor (device pixel ratio aware)
uniform float uScatter;       // 0..1 extra dispersion (press interaction)

attribute vec3  aRandom;      // per-point seed [0,1]
attribute float aSize;        // size multiplier
attribute vec3  aColor;       // ink tint

varying vec3  vColor;
varying float vAlpha;
varying float vRnd;

// cheap divergence-y flow field for organic drift
vec2 flow(vec2 p, float t) {
  float a = sin(p.x * 1.7 + t) * cos(p.y * 1.3 - t * 0.8);
  float b = cos(p.x * 1.1 - t * 0.9) * sin(p.y * 1.9 + t);
  return vec2(a, b);
}

void main() {
  vColor = aColor;
  vRnd = aRandom.z;

  float prog = clamp(uProgress, 0.0, 1.0);

  // normalized HOME position -> world units
  vec3 home = vec3(position.xy * uWorldScale, position.z * uWorldScale);

  // idle breathing drift (only once mostly assembled)
  vec2 d = flow(position.xy * 6.0 + aRandom.xy * 12.0, uTime * 0.4 + aRandom.z * 6.2831);
  home.xy += d * uWorldScale * 0.013 * (0.4 + aRandom.z) * prog;

  // cursor repulsion + spring-back
  vec2 toMouse = home.xy - uMouse;
  float dist = length(toMouse);
  float infl = smoothstep(uMouseRadius, 0.0, dist);
  home.xy += normalize(toMouse + 0.0001) * infl * uMouseStrength;

  // scattered origin used for the intro and for the "explode" interaction
  vec3 dir = normalize(aRandom * 2.0 - 1.0 + 0.0001);
  float sLen = uWorldScale * 1.5 * (0.35 + aRandom.x);
  // swirl the scatter around the centre so it gathers like a vortex
  float ang = aRandom.y * 6.2831 + uTime * 0.2;
  vec3 scatterPos = home + dir * sLen;
  scatterPos.xy += vec2(cos(ang), sin(ang)) * uWorldScale * 0.4 * (1.0 - prog);

  vec3 pos = mix(scatterPos, home, prog);
  pos = mix(pos, scatterPos, uScatter);

  vAlpha = smoothstep(0.0, 0.22, prog) * (1.0 - uScatter * 0.55);

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  gl_PointSize = aSize * uPointWorld * uPointPx * (0.55 + 0.45 * prog);
}
`;

const fragmentShader = /* glsl */ `
precision mediump float;

uniform float uTime;

varying vec3  vColor;
varying float vAlpha;
varying float vRnd;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float r = length(uv);
  if (r > 0.5) discard;

  float core = smoothstep(0.5, 0.0, r);
  float glow = pow(core, 1.7);

  // subtle individual twinkle so the cloud feels alive
  float tw = 0.82 + 0.18 * sin(uTime * 2.2 + vRnd * 40.0);

  vec3 col = vColor * (0.65 + 0.7 * glow) * tw;
  float alpha = glow * vAlpha;

  gl_FragColor = vec4(col, alpha);
}
`;

export default function LogoParticles() {
  const pointsRef = useRef<THREE.Points>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport, size, gl } = useThree();

  const [cloud, setCloud] = useState<PointCloud | null>(null);

  // pointer state (kept in a ref so it never triggers React re-renders)
  const pointer = useRef({ x: 0, y: 0, active: false, pressed: false });
  const progress = useRef(0);
  const scatter = useRef(0);

  // build the point-cloud structure once, on mount
  useEffect(() => {
    let alive = true;
    buildLogoPointCloud({ maxPoints: 18000 }).then((pc) => {
      if (alive) setCloud(pc);
    });
    return () => {
      alive = false;
    };
  }, []);

  // global pointer listeners drive the interactivity
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
      pointer.current.active = true;
    };
    const onLeave = () => (pointer.current.active = false);
    const onDown = () => (pointer.current.pressed = true);
    const onUp = () => (pointer.current.pressed = false);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', onLeave);
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  const geometry = useMemo(() => {
    if (!cloud) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(cloud.position, 3));
    g.setAttribute('aRandom', new THREE.BufferAttribute(cloud.aRandom, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(cloud.aColor, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(cloud.aSize, 1));
    g.computeBoundingSphere();
    return g;
  }, [cloud]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uMouse: { value: new THREE.Vector2(1e6, 1e6) },
      uMouseRadius: { value: 0 },
      uMouseStrength: { value: 0 },
      uWorldScale: { value: 1 },
      uPointWorld: { value: 1 },
      uPointPx: { value: 1 },
      uScatter: { value: 0 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const u = matRef.current?.uniforms;
    if (!u || !cloud) return;

    const dt = Math.min(delta, 0.05);

    // intro assembly
    progress.current = Math.min(1, progress.current + dt / 2.6);

    // press to "explode", release to reform
    const target = pointer.current.pressed ? 1 : 0;
    scatter.current += (target - scatter.current) * Math.min(1, dt * 4);

    // fit the logo to the viewport (respect both width and height)
    const worldScale = Math.min(
      viewport.height * 0.9,
      (viewport.width * 0.92) / cloud.aspect,
    );

    const dpr = gl.getPixelRatio();

    u.uTime.value = state.clock.elapsedTime;
    u.uProgress.value = progress.current;
    u.uScatter.value = scatter.current;
    u.uWorldScale.value = worldScale;
    u.uMouseRadius.value = worldScale * 0.22;
    u.uMouseStrength.value = worldScale * 0.14;
    u.uPointWorld.value = worldScale * 0.004;
    // world -> device-pixel factor (robust to whatever the ortho zoom is)
    u.uPointPx.value = (size.height * dpr) / viewport.height;

    if (pointer.current.active) {
      u.uMouse.value.set(
        (pointer.current.x * viewport.width) / 2,
        (pointer.current.y * viewport.height) / 2,
      );
    } else {
      u.uMouse.value.set(1e6, 1e6); // park the cursor far away
    }
  });

  // dispose GPU resources when the cloud is rebuilt / unmounted
  useEffect(() => () => geometry?.dispose(), [geometry]);

  if (!geometry) return null;

  return (
    <points ref={pointsRef} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
