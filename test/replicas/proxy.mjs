// A TCP proxy standing in for the network between replicas, so the tests can cut it.
//
//   node proxy.mjs <control port> <listen>:<target> [<listen>:<target> ...]
//
// GET /partition  every connection is cut and new ones are refused (connection reset)
// GET /blackhole  new connections are accepted and never answered (a VPN gone quiet)
// GET /heal       connections pass again
// GET /status     the current mode
import net from 'node:net';
import http from 'node:http';

const [control, ...routes] = process.argv.slice(2);
let mode = 'open';
const live = new Set();

for (const route of routes) {
  const [listenPort, targetPort] = route.split(':').map(Number);
  net.createServer(client => {
    live.add(client);
    client.on('close', () => live.delete(client));
    client.on('error', () => {});
    if (mode === 'partition') return client.destroy();
    if (mode === 'blackhole') return; // held open, never forwarded
    const upstream = net.connect(targetPort, '127.0.0.1');
    live.add(upstream);
    upstream.on('close', () => live.delete(upstream));
    upstream.on('error', () => client.destroy());
    client.on('error', () => upstream.destroy());
    client.pipe(upstream).pipe(client);
  }).listen(listenPort, '127.0.0.1');
}

http.createServer((req, res) => {
  const wanted = req.url.slice(1);
  if (['partition', 'blackhole', 'heal'].includes(wanted)) {
    mode = wanted === 'heal' ? 'open' : wanted;
    for (const s of live) s.destroy();
    live.clear();
  }
  res.end(JSON.stringify({ mode }));
}).listen(Number(control), '127.0.0.1');

console.log(`proxy: control on ${control}, routes ${routes.join(' ')}`);
