const os = require('node:os');
const qrcode = require('qrcode-terminal');

const port = process.env.PORT || 3000;
const interfaces = Object.entries(os.networkInterfaces());
const lanInterfaces = interfaces.filter(([name]) => /^(wi-?fi|wlan|wireless|ethernet|eth\d|en\d|enp|wlp)/i.test(name));
const addresses = [...lanInterfaces, ...interfaces].flatMap(([, addresses]) => addresses);
const localIp = addresses.find((address) => address.family === 'IPv4' && !address.internal)?.address;

if (localIp) {
  const url = `http://${localIp}:${port}`;
  console.log(`\nScan to open on mobile: ${url}\n`);
  qrcode.generate(url, { small: true });
} else {
  console.error('No LAN IPv4 address found. Connect to Wi-Fi or Ethernet and try again.');
  process.exitCode = 1;
}
