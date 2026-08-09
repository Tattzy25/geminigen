import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { Search } from '@upstash/search';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Main Proxy Worker Endpoint - Acting as a simple dumb mailman
  app.post('/api/worker-proxy', async (req, res) => {
    const { targetUrl, customHeaders, payload } = req.body;
    const activeUrl = targetUrl || 'https://api.tattty.com/mcp';

    try {
      // Forward the exact payload without any modifications
      const response = await fetch(activeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
          ...(customHeaders || {}),
        },
        body: JSON.stringify(payload),
      });

      // Stream the raw response directly back to the client
      const contentType = response.headers.get('content-type') || 'application/json';
      res.setHeader('Content-Type', contentType);
      res.status(response.status);
      
      const buffer = await response.arrayBuffer();
      return res.send(Buffer.from(buffer));
    } catch (err: any) {
      console.error('Proxy Error:', err);
      return res.status(500).json({
        error: `Failed to reach API endpoint: ${err.message}`
      });
    }
  });

  // Upstash Search Endpoint for My Ink Gallery
  app.post('/api/upstash-search', async (req, res) => {
    try {
      const { query } = req.body;
      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({ error: 'Missing search query', data: [] });
      }

      const url = process.env.UPSTASH_SEARCH_REST_URL;
      const token = process.env.UPSTASH_SEARCH_REST_TOKEN;

      if (url && token) {
        const searchClient = new Search({ url, token });
        const docs: any[] = await searchClient.index('78552369825').search({
          query,
          limit: 50,
        });

        const data = (docs || [])
          .map((doc: any) => ({
            id: String(doc.id),
            url: String(doc.content?.image_url ?? doc.url ?? ''),
            style: doc.content?.style ? String(doc.content.style) : undefined,
          }))
          .filter((d: any) => d.url.trim().length > 0);

        return res.json({ data });
      } else {
        return res.json({
          data: [],
          notice: 'UPSTASH_SEARCH_REST_URL or UPSTASH_SEARCH_REST_TOKEN environment variables are required for live Upstash Index search.',
        });
      }
    } catch (err: any) {
      console.error('Upstash search error:', err);
      return res.status(500).json({ error: err.message || 'Failed to search Upstash', data: [] });
    }
  });

  // Reliable Image Download Endpoint (bypasses CORS & forces attachment download)
  app.get('/api/download-image', async (req, res) => {
    try {
      const imageUrl = req.query.url as string;
      const filename = (req.query.filename as string) || 'image.png';

      if (!imageUrl) {
        return res.status(400).send('Missing image url');
      }

      const response = await fetch(imageUrl);
      if (!response.ok) {
        return res.status(response.status).send(`Failed to fetch image: ${response.statusText}`);
      }

      const contentType = response.headers.get('content-type') || 'image/png';
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(buffer);
    } catch (err: any) {
      console.error('Download proxy error:', err);
      return res.status(500).send(`Failed to download image: ${err.message}`);
    }
  });

  // Serve Vite in development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
