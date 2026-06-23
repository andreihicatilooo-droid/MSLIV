import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = `
  varying vec2 vUv;
  varying float vElevation;
  uniform vec2 uMouse;
  uniform float uTime;

  void main() {
    vUv = uv;

    vec4 modelPosition = modelMatrix * vec4(position, 1.0);

    // Эффект "выдавливания" по оси Z в зависимости от близости к центру
    float elevation = sin(modelPosition.x * 5.0 + uTime) * sin(modelPosition.y * 5.0 + uTime) * 0.02;
    
    // Добавляем влияние мыши: искажение больше там, где курсор
    float dist = distance(uv, uMouse);
    elevation += (1.0 - dist) * 0.05;

    modelPosition.z += elevation;
    vElevation = elevation;

    vec4 viewPosition = viewMatrix * modelPosition;
    vec4 projectedPosition = projectionMatrix * viewPosition;

    gl_Position = projectedPosition;
  }
`;

const fragmentShader = `
  uniform sampler2D uTexture;
  uniform vec2 uMouse;
  uniform float uTime;
  varying vec2 vUv;
  varying float vElevation;

  // Функция для создания псевдо-3D шума
  float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
  }

  void main() {
    // Базовый цвет из текстуры
    vec4 textureColor = texture2D(uTexture, vUv);

    // Эффект параллакса: смещаем текстуру в зависимости от положения мыши
    vec2 parallaxUv = vUv + (uMouse - 0.5) * 0.02;
    vec4 parallaxColor = texture2D(uTexture, parallaxUv);

    // Добавляем немного "глючного" искажения, зависящего от времени и возвышения
    float glitch = random(vUv + uTime * 0.1) * 0.05 * vElevation;

    // Смешиваем цвета
    vec3 finalColor = mix(textureColor.rgb, parallaxColor.rgb, 0.5);
    finalColor += glitch;

    // Усиливаем контраст
    finalColor = pow(finalColor, vec3(1.2));

    gl_FragColor = vec4(finalColor, textureColor.a);
  }
`;

export default function EtchingShader() {
  const meshRef = useRef<THREE.Mesh>(null);
  
  // Safe texture loading without Suspense crash
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  const fallbackTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Dark elegant background
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(0, 0, 1024, 1024);
      
      // Draw grid
      ctx.strokeStyle = '#3d3d3d';
      ctx.lineWidth = 2;
      for (let i = 0; i < 1024; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 1024);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(1024, i);
        ctx.stroke();
      }

      // Instruction text
      ctx.fillStyle = '#c5a059';
      ctx.textAlign = 'center';
      ctx.font = 'italic 40px Georgia, serif';
      ctx.fillText('Awaiting image_0.png', 512, 480);
      ctx.font = '24px Space Grotesk, sans-serif';
      ctx.fillText('Please upload the image via File Explorer', 512, 540);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    loader.load(
      'image_0.png',
      (loadedTexture) => {
        setTexture(loadedTexture);
      },
      undefined,
      (err) => {
        console.warn('image_0.png not loaded yet, using fallback.', err);
        setTexture(fallbackTexture);
      }
    );
  }, [fallbackTexture]);

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture || fallbackTexture },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uTime: { value: 0 },
    }),
    [texture, fallbackTexture]
  );

  useFrame((state) => {
    const { clock, pointer } = state;
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.ShaderMaterial;
      material.uniforms.uTime.value = clock.getElapsedTime();
      
      // Convert pointer coordinates (-1 to 1) to UV coordinates (0 to 1)
      material.uniforms.uMouse.value.x = (pointer.x + 1) / 2;
      material.uniforms.uMouse.value.y = (pointer.y + 1) / 2;
    }
  });

  return (
    <mesh ref={meshRef}>
      <planeGeometry args={[10, 10, 128, 128]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent={true}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
