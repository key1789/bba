import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return

          if (id.includes('react-hot-toast')) return 'vendor-toast'
          if (id.includes('bcryptjs')) return 'vendor-crypto'
          if (id.includes('lucide-react')) return 'vendor-icons'
          if (id.includes('@supabase/supabase-js')) return 'vendor-supabase'
          if (
            id.includes('react-router-dom') ||
            id.includes('react-dom') ||
            id.includes('/react/')
          ) {
            return 'vendor-react'
          }

          return 'vendor-misc'
        },
      },
    },
  },
})
