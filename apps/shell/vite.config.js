import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import federation from '@originjs/vite-plugin-federation';

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: 'shell',
      remotes: {
        loginApp: 'http://localhost:5001/assets/remoteEntry.js',
        cardApp: 'http://localhost:5002/assets/remoteEntry.js',
        otpApp: 'http://localhost:5003/assets/remoteEntry.js',
        idApp: 'http://localhost:5004/assets/remoteEntry.js',
        dashboardApp: 'http://localhost:5005/assets/remoteEntry.js',
      },
      shared: ['react', 'react-dom'],
    }),
  ],
  server: {
    port: 5000,
    strictPort: true,
    cors: true,
  },
  build: {
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
  },
});
