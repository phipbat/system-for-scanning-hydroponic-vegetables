import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        host: true, // ให้เครื่องอื่นในวงแลนเปิดได้
        proxy: {
            // ยิง /api และ /storage ไปที่ Node server ระหว่างพัฒนา
            '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
            '/storage': { target: 'http://127.0.0.1:8000', changeOrigin: true },
        },
    },
});
