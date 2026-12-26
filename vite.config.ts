import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

/**
 * The Gemini key stays on the server. The browser calls /api/gemini and this
 * dev/preview middleware adds GEMINI_API_KEY before it calls Google.
 * Set GEMINI_API_KEY (and optionally GEMINI_MODEL) before starting Vite.
 */

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-3.8-flash';
const MAX_BODY_BYTES = 200_000;

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Request body is too large.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

async function handleGemini(req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void> {
  const pathName = (req.url ?? '').split('?')[0];
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  if (pathName === '/api/gemini/status') {
    sendJson(res, 200, { available: Boolean(apiKey), model });
    return;
  }
  if (pathName !== '/api/gemini') {
    next();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'method_not_allowed' });
    return;
  }
  if (!apiKey) {
    sendJson(res, 503, {
      error: 'missing_key',
      message: 'Set GEMINI_API_KEY before you start the dev or preview server.',
    });
    return;
  }

  try {
    const body = (await readJsonBody(req)) as {
      contents?: unknown;
      systemInstruction?: unknown;
      generationConfig?: Record<string, unknown>;
    };
    if (!body || !Array.isArray(body.contents)) {
      sendJson(res, 400, { error: 'bad_request', message: 'contents must be an array.' });
      return;
    }

    const payload: Record<string, unknown> = {
      contents: body.contents,
      generationConfig: body.generationConfig ?? {},
    };
    if (body.systemInstruction) payload.systemInstruction = body.systemInstruction;

    const upstream = await fetch(`${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30_000),
    });
    const text = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', 'application/json');
    res.end(text);
  } catch (error) {
    sendJson(res, 502, {
      error: 'upstream_failed',
      message: error instanceof Error ? error.message : 'Gemini request failed.',
    });
  }
}

function geminiProxy(): Plugin {
  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    void handleGemini(req, res, next);
  };
  return {
    name: 'shipfitter-gemini-proxy',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      geminiProxy(),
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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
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
