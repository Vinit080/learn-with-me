import { lookup } from 'node:dns';
import { Agent } from 'node:https';
import { isIPv4 } from 'node:net';
import type { ProxyOptions } from 'vite';

// Some local resolvers return ENOTFOUND for Neon's regional hosts.
// Only resolve the configured public hostname. TLS still verifies the original hostname.
export function neonProxy(url: string, prefix: string): ProxyOptions {
  const target = new URL(url);
  if (target.protocol !== 'https:' || !target.hostname.endsWith('.neon.tech')) throw new Error('Invalid Neon host');
  const agent = new Agent({
    keepAlive: true,
    lookup(host, options, callback) {
      lookup(host, options, (error, address, family) => {
        if (error?.code !== 'ENOTFOUND' || host !== target.hostname) return callback(error, address, family);
        fetch('https://dns.google/resolve?type=A&name=' + encodeURIComponent(host), { signal: AbortSignal.timeout(5000) })
          .then(response => response.json() as Promise<{ Answer?: { type: number; data: string }[] }>)
          .then(data => {
            const ip = data.Answer?.find(row => row.type === 1 && isIPv4(row.data))?.data;
            if (!ip) return callback(error, address, family);
            callback(null, options.all ? [{ address: ip, family: 4 }] : ip, 4);
          }, () => callback(error, address, family));
      });
    },
  });
  return {
    target: target.origin, agent, changeOrigin: true,
    rewrite: path => target.pathname.replace(/\/$/, '') + path.slice(prefix.length),
    cookieDomainRewrite: '',
  };
}
