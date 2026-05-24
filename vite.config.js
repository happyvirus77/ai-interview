import { defineConfig } from 'vite'
// Vite 설정 함수를 가져옵니다.

import react from '@vitejs/plugin-react'
// React 플러그인을 가져옵니다.

export default defineConfig({
  // Vite 설정을 내보냅니다.

  plugins: [react()],
  // React 플러그인을 적용합니다.

  base: '/ai-interview/',
  // GitHub Pages에서 assets 경로 앞에 ai-interview를 붙입니다.
})