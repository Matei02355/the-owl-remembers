import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../docs/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  try {
    let url = new URL(req.url, 'http://localhost')
    let path = resolve(root, '.' + decodeURIComponent(url.pathname))
    if (path + sep === root) path = resolve(root, 'index.html')
    if (!path.startsWith(root)) throw new Error('Invalid path')
    const body = await readFile(path)
    const headers = {
      'Content-Type': types[extname(path)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
      'Accept-Ranges': 'bytes',
    }
    const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
    if (match) {
      const start = Number(match[1]),
        end = match[2] ? Math.min(Number(match[2]), body.length - 1) : body.length - 1
      if (start > end) {
        res.writeHead(416, { 'Content-Range': 'bytes */' + body.length })
        return res.end()
      }
      res.writeHead(206, {
        ...headers,
        'Content-Range': 'bytes ' + start + '-' + end + '/' + body.length,
        'Content-Length': end - start + 1,
      })
      return res.end(body.subarray(start, end + 1))
    }
    res.writeHead(200, { ...headers, 'Content-Length': body.length })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('Unknown station.')
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
