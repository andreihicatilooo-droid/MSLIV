/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Canvas } from '@react-three/fiber';
import EtchingShader from './components/EtchingShader';

export default function App() {
  return (
    <div 
      className="relative w-full h-screen overflow-hidden bg-[#1a1a1a] text-[#d4c5b0] font-sans border-[12px] md:border-[20px] border-[#1a1a1a]"
      style={{ backgroundImage: 'radial-gradient(circle at center, #2a2a2a 0%, #1a1a1a 100%)' }}
    >
      {/* Visual noise texture */}
      <div className="absolute inset-0 opacity-20 pointer-events-none z-10">
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <filter id="noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="4" stitchTiles="stitch"/>
          </filter>
          <rect width="100%" height="100%" filter="url(#noise)"/>
        </svg>
      </div>

      <div className="absolute inset-2 md:inset-4 border border-[#3d3d3d] pointer-events-none z-10"></div>
      <div className="absolute inset-3 md:inset-6 border-[0.5px] border-[#d4c5b022] pointer-events-none z-10"></div>

      {/* Top Nav */}
      <nav className="absolute top-0 left-0 w-full flex justify-between items-center px-6 md:px-16 py-8 md:py-12 z-20 pointer-events-none">
        <div className="text-[8px] md:text-[10px] uppercase tracking-[0.4em] font-sans opacity-60 hidden sm:block">The Bestiary Archive</div>
        <div className="flex gap-4 md:gap-8 text-[9px] md:text-[11px] uppercase tracking-[0.2em] font-sans pointer-events-auto">
          <a href="#" className="hover:text-white transition-colors">Essence</a>
          <a href="#" className="hover:text-white transition-colors">The Ritual</a>
          <a href="#" className="hover:text-white transition-colors">Apothecary</a>
        </div>
        <div className="text-[8px] md:text-[10px] uppercase tracking-[0.4em] font-sans opacity-60 text-right hidden sm:block">Established MMXIV</div>
      </nav>

      {/* Left Text Block */}
      <div className="absolute left-6 md:left-16 top-1/2 -translate-y-1/2 w-[200px] md:w-[300px] text-left space-y-4 md:space-y-8 z-20 hidden lg:block pointer-events-none">
        <div className="space-y-2 animate-fade-in opacity-0" style={{ animationDelay: '1.2s' }}>
          <span className="text-[8px] md:text-[10px] uppercase tracking-[0.3em] font-sans text-[#c5a059]">Code 01: Etching</span>
          <h3 className="text-lg md:text-xl font-serif italic font-light leading-relaxed">Linear precision meets manual expertise.</h3>
        </div>
        <div className="w-8 md:w-12 h-[1px] bg-[#c5a059] opacity-0 animate-fade-in" style={{ animationDelay: '1.4s' }}></div>
      </div>

      {/* Right Text Block */}
      <div className="absolute right-6 md:right-16 top-1/2 -translate-y-1/2 w-[200px] md:w-[300px] text-right space-y-4 md:space-y-8 z-20 hidden lg:block pointer-events-none">
        <div className="space-y-2 animate-fade-in opacity-0" style={{ animationDelay: '1.2s' }}>
          <span className="text-[8px] md:text-[10px] uppercase tracking-[0.3em] font-sans text-[#c5a059]">Code 02: Mythos</span>
          <h3 className="text-lg md:text-xl font-serif italic font-light leading-relaxed">Strength bound to nature.</h3>
        </div>
        <div className="w-8 md:w-12 h-[1px] bg-[#c5a059] ml-auto opacity-0 animate-fade-in" style={{ animationDelay: '1.4s' }}></div>
      </div>

      {/* 3D WebGL Background Canvas */}
      <div className="absolute inset-0 z-0 opacity-80 mix-blend-screen">
        <Canvas camera={{ position: [0, 0, 4], fov: 50 }} dpr={[1, 2]}>
          <ambientLight intensity={0.1} />
          <EtchingShader />
        </Canvas>
      </div>

      {/* Typography Overlay CENTER */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none z-20">
        <div className="relative flex flex-col items-center text-center opacity-0 animate-fade-in w-full translate-y-16 lg:translate-y-0">
          <h1 className="font-serif italic text-6xl md:text-7xl lg:text-[100px] leading-none text-[#d4c5b0] mb-2 drop-shadow-sm">
            Миссливуд
          </h1>
          <div className="h-[1px] w-32 md:w-48 bg-[#c5a059] mb-4"></div>
          <p className="font-sans text-[10px] md:text-[14px] uppercase tracking-[0.4em] md:tracking-[0.8em] font-bold text-[#c5a059] px-4 max-w-sm md:max-w-lg text-center">
            ваша красота для нас превыше всего
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="absolute bottom-0 left-0 w-full px-6 md:px-16 py-8 md:py-12 flex justify-between items-end z-20 pointer-events-none">
        <div className="space-y-1 hidden sm:block">
          <p className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] font-sans opacity-40">Collection</p>
          <p className="text-base md:text-lg font-serif italic">Vellum & Ink Edition</p>
        </div>
        
        <div className="flex flex-col items-center gap-4 mx-auto sm:mx-0 pointer-events-auto">
          <div className="w-10 h-10 md:w-12 h-12 rounded-full border border-[#c5a059] flex items-center justify-center cursor-pointer group transition-colors hover:bg-[#c5a05911]">
            <div className="w-1.5 h-1.5 bg-[#c5a059] rounded-full group-hover:scale-150 transition-transform"></div>
          </div>
          <p className="text-[8px] md:text-[9px] uppercase tracking-[0.4em] font-sans opacity-60">Begin Ritual</p>
        </div>

        <div className="text-right space-y-1 hidden sm:block">
          <p className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] font-sans opacity-40">Design Protocol</p>
          <p className="text-base md:text-lg font-serif">Modern Heraldry</p>
        </div>
      </footer>

      <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#c5a05933] to-transparent z-20"></div>
    </div>
  );
}

