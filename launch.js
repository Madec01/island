import { networkInterfaces } from 'node:os'
import { spawn } from 'node:child_process'
import './server.js'

// Le lanceur de salon ouvre uniquement le plateau public sur le PC.
const addresses = Object.entries(networkInterfaces()).flatMap(([iface, list]) =>
  list
    .filter((item) => item.family === 'IPv4' && !item.internal)
    .map((item) => ({ iface, ip: item.address })),
)
const address =
  addresses.find((a) => /wi-?fi|wlan|^en0/i.test(a.iface)) ||
  addresses.find((a) => a.ip.startsWith('192.168.')) ||
  addresses.find((a) => !/docker|br-|veth|vpn/i.test(a.iface)) ||
  addresses[0]
if (address) {
  const url = 'http://' + address.ip + ':' + (Number(process.env.PORT) || 3000) + '/tv.html'
  const [cmd, ...args] =
    process.platform === 'win32'
      ? ['rundll32.exe', 'url.dll,FileProtocolHandler', url]
      : process.platform === 'darwin'
        ? ['open', url]
        : ['xdg-open', url]
  setTimeout(() => {
    let child = spawn(cmd, args, { stdio: 'ignore', detached: true })
    child.on('error', () => console.log('Ouvre le plateau dans ton navigateur : ' + url))
    child.unref()
  }, 500)
}
