import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

const PROXY_PREFIX = '/__hermes_proxy__'
const SKIPPED_REQUEST_HEADERS = new Set([
  'connection',
  'content-length',
  'expect',
  'host',
  'keep-alive',
  'origin',
  'proxy-connection',
  'referer',
  'sec-fetch-dest',
  'sec-fetch-mode',
  'sec-fetch-site',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'x-hermes-target',
])

function normalizeTarget(rawTarget: string): URL {
  const withProtocol = /^[a-z]+:\/\//i.test(rawTarget)
    ? rawTarget
    : `http://${rawTarget}`
  const url = new URL(withProtocol)

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only http and https endpoints are supported.')
  }

  url.pathname = url.pathname.replace(/\/+$/, '') || '/'
  url.search = ''
  url.hash = ''

  return url
}

async function readRequestBody(request: IncomingMessage): Promise<Buffer | undefined> {
  const method = (request.method || 'GET').toUpperCase()
  if (method === 'GET' || method === 'HEAD') {
    return undefined
  }

  const chunks: Buffer[] = []
  for await (const chunk of request) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }

  if (chunks.length === 0) {
    return undefined
  }

  return Buffer.concat(chunks)
}

function copyUpstreamHeaders(
  response: Response,
  serverResponse: ServerResponse,
): void {
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'transfer-encoding') {
      return
    }

    serverResponse.setHeader(key, value)
  })
}

async function proxyHermesRequest(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  const requestUrl = request.url || '/'
  const proxyPath = requestUrl.slice(PROXY_PREFIX.length) || '/'
  const targetHeader = request.headers['x-hermes-target']
  const targetValue = Array.isArray(targetHeader) ? targetHeader[0] : targetHeader

  if (!targetValue) {
    response.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
    response.end(JSON.stringify({ error: 'Missing x-hermes-target header.' }))
    return
  }

  let target: URL
  try {
    target = normalizeTarget(targetValue)
  } catch (error) {
    response.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' })
    response.end(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Invalid target URL.',
      }),
    )
    return
  }

  const upstreamUrl = new URL(
    proxyPath.startsWith('/') ? proxyPath : `/${proxyPath}`,
    target,
  )
  const body = await readRequestBody(request)
  const headers = new Headers()
  const requestId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

  for (const [key, value] of Object.entries(request.headers)) {
    if (!value || SKIPPED_REQUEST_HEADERS.has(key.toLowerCase())) {
      continue
    }

    headers.set(key, Array.isArray(value) ? value.join(', ') : value)
  }

  console.info(
    `[hermes-proxy:${requestId}] ${request.method || 'GET'} ${requestUrl} -> ${upstreamUrl.toString()}`,
  )

  const upstreamResponse = await fetch(upstreamUrl, {
    method: request.method || 'GET',
    headers,
    body: body ? new Uint8Array(body) : undefined,
  })

  console.info(
    `[hermes-proxy:${requestId}] upstream status ${upstreamResponse.status}`,
  )

  response.statusCode = upstreamResponse.status
  response.setHeader('x-hermes-proxy-id', requestId)
  copyUpstreamHeaders(upstreamResponse, response)

  if (!upstreamResponse.body) {
    response.end()
    return
  }

  const upstreamStream = Readable.fromWeb(upstreamResponse.body as never)
  upstreamStream.pipe(response)
}

function runtimeHermesProxy(): Plugin {
  const middleware = (
    request: IncomingMessage,
    response: ServerResponse,
    next: (error?: unknown) => void,
  ) => {
    if (!(request.url || '').startsWith(PROXY_PREFIX)) {
      next()
      return
    }

    proxyHermesRequest(request, response).catch((error) => {
      console.error(
        `[hermes-proxy] request failed: ${
          error instanceof Error ? error.stack || error.message : String(error)
        }`,
      )
      response.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' })
      response.end(
        JSON.stringify({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to proxy request to Hermes.',
        }),
      )
    })
  }

  return {
    name: 'runtime-hermes-proxy',
    configureServer(server) {
      server.middlewares.use(middleware as never)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware as never)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), runtimeHermesProxy()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/streamdown')) {
            return 'streamdown'
          }

          if (
            id.includes('node_modules/react') ||
            id.includes('node_modules/react-dom')
          ) {
            return 'react-vendor'
          }
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
})
