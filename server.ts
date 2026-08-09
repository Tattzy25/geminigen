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

  // Increase payload limit to handle base64 image uploads
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Test worker connection endpoint
  app.post('/api/test-worker', async (req, res) => {
    const { targetUrl, headers } = req.body;
    if (!targetUrl || targetUrl === 'demo') {
      return res.json({
        ok: true,
        message: 'Demo Worker endpoint is active and ready.',
        latency_ms: 12,
        status: 200,
      });
    }

    const startTime = Date.now();
    try {
      const response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(headers || {}),
        },
        body: JSON.stringify({ ping: true, action: 'health_check' }),
      });

      const latency = Date.now() - startTime;
      const text = await response.text();
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }

      return res.json({
        ok: response.ok,
        status: response.status,
        latency_ms: latency,
        message: response.ok
          ? `Worker connected successfully (${latency}ms)`
          : `Worker returned status ${response.status}`,
        response_preview: parsed,
      });
    } catch (err: any) {
      return res.status(500).json({
        ok: false,
        message: `Failed to reach worker at ${targetUrl}: ${err.message || err}`,
        latency_ms: Date.now() - startTime,
      });
    }
  });

  // Main Proxy Worker Endpoint
  app.post('/api/worker-proxy', async (req, res) => {
    const { targetUrl, customHeaders, payload } = req.body;
    const startTime = Date.now();

    // Handle explicit Demo Mode
    if (targetUrl === 'demo') {
      const count = Math.min(Math.max(Number(payload?.num_outputs || payload?.output || 1), 1), 4);
      const DEMO_SAMPLES = [
        'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=1024&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1024&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1562962230-16e4623d36e6?q=80&w=1024&auto=format&fit=crop',
        'https://images.unsplash.com/photo-1598371839696-5c5bb00bdc28?q=80&w=1024&auto=format&fit=crop',
      ];

      const demoImages = Array.from({ length: count }).map((_, i) => ({
        id: `img_demo_${Date.now()}_${i + 1}`,
        url: payload?.upload_1 || DEMO_SAMPLES[i % DEMO_SAMPLES.length],
        caption: payload?.prompt ? `Demo Output: ${payload.prompt}` : 'Demo Generated Output',
        width: 1024,
        height: 1024,
        format: 'png',
      }));

      return res.json({
        status: 'success',
        request_id: `wrk_demo_${Math.random().toString(36).substring(2, 9)}`,
        execution_time_ms: 450,
        prompt: payload?.prompt || 'Demo Prompt',
        images: demoImages,
        notice: 'Rendered in Demo Mode (Local Fallback Simulator)',
      });
    }

    const activeUrl = targetUrl || 'https://api.tattty.com';

    try {
      // Forward the standard request payload to the target API URL
      const response = await fetch(activeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'NL-Image-Editor-Shell/1.0',
          ...(customHeaders || {}),
        },
        body: JSON.stringify(payload),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok) {
        const errText = await response.text();
        let cleanError = errText;

        // Clean up raw HTML Cloudflare worker errors
        if (errText.includes('<!DOCTYPE html>') || errText.includes('<html') || errText.includes('Cloudflare') || errText.includes('1101')) {
          if (errText.includes('Worker threw exception') || errText.includes('1101')) {
            cleanError = `Cloudflare Worker Exception (Error 1101): The server at ${activeUrl} encountered an unhandled exception in its Cloudflare Worker script.`;
          } else {
            const titleMatch = errText.match(/<title>(.*?)<\/title>/i);
            const titleText = titleMatch ? titleMatch[1] : 'Remote Server Error';
            cleanError = `Remote Server Error (${response.status}): ${titleText}. Please check the worker deployment at ${activeUrl}.`;
          }
        } else {
          try {
            const errJson = JSON.parse(errText);
            cleanError = errJson.error || errJson.message || errText;
          } catch {
            cleanError = errText.slice(0, 300);
          }
        }

        return res.status(response.status).json({
          status: 'error',
          error: cleanError,
          execution_time_ms: Date.now() - startTime,
          images: [],
        });
      }

      let json: any = null;

      if (contentType.includes('application/json')) {
        json = await response.json();
      } else if (contentType.includes('image/')) {
        // Direct raw image output returned by worker
        const buffer = await response.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        const dataUrl = `data:${contentType};base64,${base64}`;

        return res.json({
          status: 'success',
          request_id: `wrk_raw_${Math.random().toString(36).substring(2, 9)}`,
          execution_time_ms: Date.now() - startTime,
          prompt: payload?.prompt || 'Edited Image',
          images: [
            {
              id: `img_1`,
              url: dataUrl,
              caption: payload?.prompt || 'Result image',
              width: 1024,
              height: 1024,
              format: contentType.split('/')[1] || 'png',
            },
          ],
        });
      } else {
        const rawText = await response.text();
        try {
          json = JSON.parse(rawText);
        } catch {
          return res.json({
            status: 'error',
            error: `API endpoint returned non-JSON response: ${rawText.slice(0, 300)}`,
            execution_time_ms: Date.now() - startTime,
            images: [],
          });
        }
      }

      if (!json) {
        return res.json({
          status: 'error',
          error: 'Empty response received from API',
          execution_time_ms: Date.now() - startTime,
          images: [],
        });
      }

      if (!json.execution_time_ms) {
        json.execution_time_ms = Date.now() - startTime;
      }

      // Extract image URLs from any candidate property in response
      let rawImagesList: any[] = [];

      if (Array.isArray(json.images) && json.images.length > 0) {
        rawImagesList = json.images;
      } else if (Array.isArray(json.output) && json.output.length > 0) {
        rawImagesList = json.output;
      } else if (Array.isArray(json.result) && json.result.length > 0) {
        rawImagesList = json.result;
      } else if (Array.isArray(json.data) && json.data.length > 0) {
        rawImagesList = json.data;
      } else {
        // Check individual key candidates
        const candidates = [
          json.image_url_1,
          json.image_url_2,
          json.image_url_3,
          json.image_url_4,
          json.image_url,
          json.url,
          json.image,
          json.result,
          json.output,
          json.data,
        ].filter((val) => typeof val === 'string' && val.trim().length > 0);

        if (candidates.length > 0) {
          rawImagesList = candidates;
        }
      }

      json.images = rawImagesList
        .map((item: any, idx: number) => {
          if (typeof item === 'string') {
            return {
              id: `img_${Date.now()}_${idx + 1}`,
              url: item,
              caption: payload?.prompt || 'Generated Output',
              width: 1024,
              height: 1024,
              format: 'png',
            };
          } else if (item && typeof item === 'object') {
            const finalUrl = item.url || item.image_url || item.src || item.link || '';
            if (!finalUrl) return null;
            return {
              id: item.id || `img_${Date.now()}_${idx + 1}`,
              url: finalUrl,
              caption: item.caption || payload?.prompt || 'Generated Output',
              width: item.width || 1024,
              height: item.height || 1024,
              format: item.format || 'png',
            };
          }
          return null;
        })
        .filter((item: any) => item && item.url);

      if (json.images.length === 0 && !json.error) {
        if (json.status === 'error' || json.message) {
          json.error = json.message || json.error || 'No image output returned from API';
        }
      }

      if (!json.status) {
        json.status = json.images.length > 0 ? 'success' : 'error';
      }

      return res.json(json);
    } catch (err: any) {
      console.error('Worker proxy error:', err);
      return res.status(500).json({
        status: 'error',
        error: `Failed to reach API endpoint (${activeUrl}): ${err.message || 'Connection refused'}`,
        execution_time_ms: Date.now() - startTime,
        images: [],
      });
    }
  });

  // Convert Image Endpoint (converts Base64 data URLs to hosted URLs on convert.tattty.com)
  app.post('/api/convert-image', async (req, res) => {
    try {
      const { image } = req.body;
      if (!image) {
        return res.status(400).json({ error: 'Missing image parameter' });
      }

      // If already a hosted URL on convert.tattty.com, return as is
      if (typeof image === 'string' && (image.startsWith('https://convert.tattty.com') || image.startsWith('http://convert.tattty.com'))) {
        return res.json({ url: image });
      }

      console.log('Converting image via https://convert.tattty.com...');
      const response = await fetch('https://convert.tattty.com', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ image }),
      });

      if (response.ok) {
        const textUrl = (await response.text()).trim();
        console.log('Successfully converted image to URL:', textUrl);
        return res.json({ url: textUrl });
      } else {
        const errText = await response.text();
        console.error('convert.tattty.com error:', response.status, errText);
        return res.status(response.status).json({ error: errText || 'Failed to convert image' });
      }
    } catch (err: any) {
      console.error('Image conversion proxy exception:', err);
      return res.status(500).json({ error: err.message || 'Failed to convert image' });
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

      if (imageUrl.startsWith('data:')) {
        const matches = imageUrl.match(/^data:(image\/[a-zA-Z0-9+\-+.]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const contentType = matches[1];
          const buffer = Buffer.from(matches[2], 'base64');
          res.setHeader('Content-Type', contentType);
          res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
          return res.send(buffer);
        }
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

  // Sample Cloudflare Worker code endpoint to copy directly
  app.get('/api/sample-worker-code', (req, res) => {
    const code = `/**
 * Sample Cloudflare Worker / Hono / Node.js standard Image Editor Worker
 * Paste this into your Worker script!
 */
export default {
  async fetch(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
        },
      });
    }

    try {
      const body = await request.json();
      const { prompt, image, aspect_ratio = "1:1", num_outputs = 1 } = body;

      // YOUR CUSTOM AI GENERATION / EDITING LOGIC HERE
      // e.g., call Replicate, Fal.ai, Stability, HuggingFace, Cloudflare Workers AI:
      // const aiResult = await env.AI.run('@cf/bytedance/stable-diffusion-xl-lightning', { prompt });

      // RETURN STANDARDIZED JSON FORMAT expected by the shell:
      const responseData = {
        status: "success",
        request_id: "wrk_" + Math.random().toString(36).substring(2, 10),
        execution_time_ms: 1420,
        worker_info: {
          name: "My Custom Image Worker",
          version: "1.0.0",
          region: "us-east-1"
        },
        prompt: prompt,
        images: [
          {
            id: "img_out_1",
            url: image || "data:image/png;base64,...",
            caption: "Processed: " + prompt,
            width: 1024,
            height: 1024,
            format: "png"
          }
        ],
        metadata: {
          aspect_ratio: aspect_ratio,
          mode: image ? "img2img_edit" : "txt2img_gen"
        }
      };

      return new Response(JSON.stringify(responseData), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ status: "error", error: err.message }),
        {
          status: 500,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
        }
      );
    }
  },
};`;
    res.type('text/plain').send(code);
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
