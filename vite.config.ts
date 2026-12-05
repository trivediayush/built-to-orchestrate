import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const ADSENSE_CLIENT_REGEX = /^ca-pub-\d{16}$/;

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const rawAdSenseClient = (env.VITE_ADSENSE_CLIENT_ID ?? process.env.VITE_ADSENSE_CLIENT_ID ?? '').trim();
  const validAdSenseClient = ADSENSE_CLIENT_REGEX.test(rawAdSenseClient)
    ? rawAdSenseClient
    : null;

  return {
    plugins: [
      react(),
      tailwindcss(),
      // Injects official Google AdSense verification meta + async script into <head>
      // ONLY when VITE_ADSENSE_CLIENT_ID matches the exact `ca-pub-XXXXXXXXXXXXXXXX` format.
      {
        name: 'inject-google-adsense-head',
        transformIndexHtml() {
          if (!validAdSenseClient) return [];
          return [
            {
              tag: 'meta',
              attrs: {
                name: 'google-adsense-account',
                content: validAdSenseClient,
              },
              injectTo: 'head',
            },
            {
              tag: 'script',
              attrs: {
                async: true,
                src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(validAdSenseClient)}`,
                crossorigin: 'anonymous',
                'data-bto-adsense': 'true',
              },
              injectTo: 'head',
            },
          ];
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              },
              {
                name: 'vendor-ui',
                test: /node_modules[\\/](lucide-react|motion|framer-motion)[\\/]/,
              },
              {
                name: 'curriculum-linux-net',
                test: /src[\\/]data[\\/](lessonsLinux|lessonsLoadBalancing)\.ts/,
              },
              {
                name: 'curriculum-k8s-core',
                test: /src[\\/]data[\\/](lessonsMod01_02|lessonsMod03_04|lessonsMod05_06)\.ts/,
              },
              {
                name: 'curriculum-k8s-adv',
                test: /src[\\/]data[\\/](lessonsMod07_08|lessonsMod09_10|lessonsProdSre|lessonsProdComplete)\.ts/,
              },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
