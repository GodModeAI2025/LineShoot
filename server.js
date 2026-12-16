import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'

const mime = {html:'text/html; charset=utf-8', js:'text/javascript', css:'text/css', png:'image/png', txt:'text/plain'}
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const name = path === '/' ? 'index.html' : path.slice(1)
  const type = mime[name.split('.').pop()]
  if (type && /^[a-z0-9.-]+\.[a-z]+$/i.test(name) && ['GET', 'HEAD'].includes(req.method)) {
    try {
      const file = await readFile(new URL('./docs/' + name, import.meta.url))
      res.writeHead(200, {'Content-Type':type, 'X-Content-Type-Options':'nosniff'})
      return res.end(file)
    } catch { /* Missing assets return 404. */ }
  }
  res.writeHead(404).end()
})
const open = process.argv.includes('--open')
server.listen(open ? 0 : 4177, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port
  console.log('Hellwave   ' + url + '\nZum Beenden Strg+C drücken.')
  if (open && process.platform === 'darwin') execFile('open', [url])
})
