import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
	plugins: [react()],
	server: { port: 5173 },
	build: {
		rollupOptions: {
			output: {
				manualChunks(id) {
					if (!id.includes('node_modules')) return undefined;
					if (id.includes('@azure/')) return 'auth-vendor';
					  if (id.includes('@ant-design/') || id.includes('/antd/')) return 'antd-vendor';
					if (id.includes('/recharts/') || id.includes('/d3-')) return 'charts-vendor';
					if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) return 'react-vendor';
					if (id.includes('/dayjs/')) return 'date-vendor';
					return undefined;
				},
			},
		},
	},
});
