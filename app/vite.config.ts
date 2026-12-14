import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, type Plugin } from 'vite'

const pageFetchPlugin = (): Plugin => {
  const handlePageFetch = async (
    req: IncomingMessage,
    res: ServerResponse,
  ) => {
    if (!req.url?.startsWith('/api/fetch-page')) {
      return false
    }

    const requestUrl = new URL(req.url, 'http://localhost')
    const target = requestUrl.searchParams.get('url')

    if (!target) {
      res.statusCode = 400
      res.end('Missing url parameter')
      return true
    }

    try {
      const url = new URL(target)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        res.statusCode = 400
        res.end('Only HTTP and HTTPS URLs are supported')
        return true
      }

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 12_000)

      try {
        const response = await fetch(url, {
          signal: controller.signal,
          headers: {
            Accept: 'text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8',
          },
        })

        res.statusCode = response.status
        res.setHeader('Content-Type', response.headers.get('content-type') ?? 'text/html')
        res.end(Buffer.from(await response.arrayBuffer()))
      } finally {
        clearTimeout(timeout)
      }
    } catch (error) {
      res.statusCode = 502
      res.end(error instanceof Error ? error.message : 'Page fetch failed')
    }

    return true
  }

  return {
    name: 'page-fetch-proxy',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/fetch-page')) {
          next()
          return
        }
        await handlePageFetch(req, res)
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/fetch-page')) {
          next()
          return
        }
        await handlePageFetch(req, res)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    pageFetchPlugin(),
  ],
  base: '/scrappy_investigation/',
})
