import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const firebasePackage = id.split('/node_modules/@firebase/')[1]?.split('/')[0];
          if (firebasePackage) return `firebase-${firebasePackage}`;
        },
      },
    },
  },
})
