<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/f24bb5d9-17db-4760-ae6d-a8e95aa4de98

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Живой логотип (point-cloud шейдер)

Логотип «Миссливуд» оживает как **облако точек**, которое полностью анимируется на
GPU. Конвейер состоит из двух частей:

1. **`src/lib/buildLogoPointCloud.ts`** — собирает композицию логотипа (Древо
   Жизни, змей-уроборос в форме знака бесконечности вокруг ствола, надпись
   «Миссливуд» и слоган) на offscreen-canvas, а затем превращает каждый «чернильный»
   пиксель в частицу. На выходе — простая типизированная структура `PointCloud`:

   ```ts
   interface PointCloud {
     count: number;          // количество частиц
     position: Float32Array; // attribute `position` — нормализованная HOME-позиция (xyz)
     aRandom:  Float32Array; // attribute `aRandom`  — seed [0..1] (разброс, дрейф, мерцание)
     aColor:   Float32Array; // attribute `aColor`   — оттенок чернил (золото → крем)
     aSize:    Float32Array; // attribute `aSize`    — множитель размера точки
     aspect:   number;       // ширина / высота композиции (для подгонки под экран)
   }
   ```

   Структура ничего не знает о three.js — это просто типизированные массивы, поэтому
   её можно подать в raw-WebGL/WebGPU так же легко.

2. **`src/components/LogoParticles.tsx`** — загружает эти буферы в `THREE.Points` и
   анимирует их в вершинном/фрагментном шейдере:
   - **сборка** — частицы слетаются из рассеянного облака-вихря и формируют логотип;
   - **покой** — мягкое flow-поле заставляет эмблему «дышать» и мерцать;
   - **курсор** — точки отталкиваются от указателя и пружинят обратно;
   - **зажатие** — удержание мыши/касания «взрывает» облако, отпускание собирает его.

   HOME-позиции хранятся нормализованными (высота логотипа = 1) и масштабируются под
   вьюпорт каждый кадр, поэтому логотип остаётся по центру и чётким на любом экране без
   пересборки геометрии.
