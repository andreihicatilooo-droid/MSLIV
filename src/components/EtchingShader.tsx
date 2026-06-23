import { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
}
`;

const fragmentShader = `
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

// Random noise function
float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

// 2D Value Noise
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

// Fractal Brownian Motion
float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.866, -0.5, 0.5, 0.866); // 30 deg rotation
    for (int i = 0; i < 5; i++) {
        v += a * noise(p);
        p = p * 2.0 * rot;
        a *= 0.5;
    }
    return v;
}

// Domain Warping for mystical fluid swirls
float pattern(vec2 p, out vec2 q, out vec2 r, float time) {
    q.x = fbm(p + vec2(0.0, time * 0.1));
    q.y = fbm(p + vec2(5.2, 1.3 + time * 0.05));
    
    r.x = fbm(p + 4.0 * q + vec2(1.7, 9.2));
    r.y = fbm(p + 4.0 * q + vec2(8.3, 2.8) + time * 0.1);
    
    return fbm(p + 4.0 * r);
}

// Hatching logic based on darkness value (v)
float getHatch(vec2 p, float intensity, vec2 res) {
    float c = 1.0;
    float freq = 120.0;
    float width = 0.4;
    
    // Anti-aliasing factor based on resolution
    float aa = 200.0 / res.y; 
    
    if (intensity > 0.2) c *= smoothstep(width - aa, width + aa, fract((p.x + p.y) * freq));
    if (intensity > 0.4) c *= smoothstep(width - aa, width + aa, fract((p.x - p.y) * freq));
    if (intensity > 0.6) c *= smoothstep(width - aa, width + aa, fract((p.x + p.y) * freq * 1.5));
    if (intensity > 0.8) c *= smoothstep(width - aa, width + aa, fract((p.x - p.y) * freq * 1.5));
    
    return c;
}

void main() {
    // 1. Setup coordinates
    vec2 st = gl_FragCoord.xy / uResolution.xy;
    vec2 p = st * 2.0 - 1.0;
    p.x *= uResolution.x / uResolution.y; // correct aspect ratio

    
    // 2. Base Paper Texture (Elegant Dark)
    vec3 paperLight = vec3(0.165, 0.165, 0.165); // #2a2a2a
    vec3 paperDark = vec3(0.102, 0.102, 0.102); // #1a1a1a
    float paperNoise = noise(st * 100.0);
    vec3 baseColor = mix(paperDark, paperLight, paperNoise * 0.5 + 0.5);
    vec3 paperColor = baseColor;
    
    // Vignette
    float dist = length(p);
    float vignette = smoothstep(2.5, 0.2, dist);
    paperColor *= vignette;

    // Add tiny fine grain
    paperColor -= hash(st * 500.0) * 0.03;
    
    // 3. Generating the Mythological Tree / Dragon hybrid
    vec2 q, r;
    // Scale shape to fit screen well
    float shapeNoise = pattern(p * 1.5, q, r, uTime);
    
    // Form a tree/crest mask
    float trunk = exp(-abs(p.x * 3.0));
    float branches = exp(-length(p - vec2(0.0, 0.6)) * 2.0);
    float roots = exp(-length(p - vec2(0.0, -0.6)) * 2.5);
    float treeMask = max(trunk * 0.6, max(branches, roots)) * smoothstep(1.5, 0.2, length(p));
    
    // Morphing dragon spiral around the trunk
    float angle = atan(p.y, p.x);
    float radius = length(p);
    float spiralRaw = sin(angle * 2.0 + radius * 8.0 - uTime * 1.5);
    float dragonBody = smoothstep(0.5, 1.0, spiralRaw) * exp(-abs(radius - 0.7) * 3.0);
    
    // Combine noise with masks
    float baseIntensity = shapeNoise * treeMask + dragonBody * shapeNoise;
    
    // Sharpen edges to look like a solid illustration rather than soft smoke
    float intensity = smoothstep(0.3, 0.5, baseIntensity);
    
    // 4. Etching / Cross-hatching Filter
    float hatch = getHatch(p, intensity, uResolution);
    
    // 5. Final Compositing
    vec3 inkColor = vec3(0.773, 0.627, 0.349); // #c5a059 golden accent
    vec3 finalColor = mix(paperColor, inkColor, 1.0 - hatch);
    
    // Fade out edges entirely so it blends to paper
    finalColor = mix(paperColor, finalColor, smoothstep(1.8, 1.0, length(p)));
    
    gl_FragColor = vec4(finalColor, 1.0);
}
`;

export default function EtchingShader() {
  const meshRef = useRef<THREE.Mesh>(null);
  const { size } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
    }),
    []
  );

  useFrame((state) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.ShaderMaterial;
      material.uniforms.uTime.value = state.clock.elapsedTime;
      material.uniforms.uResolution.value.set(size.width, size.height);
    }
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}
