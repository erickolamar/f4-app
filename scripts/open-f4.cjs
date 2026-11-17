const { spawn } = require('node:child_process');
if (!process.argv[2] && !process.env.PORT) process.argv[2] = '18085';
const server = require('./serve-web.cjs');
const port = Number(process.argv[2] || process.env.PORT || 18085);
server.on('listening', () => { spawn('explorer.exe', ['http://127.0.0.1:'+port+'/'], { windowsHide: true, stdio: 'ignore' }).unref(); });
server.on('error', error => { if(error.code==='EADDRINUSE') { console.log('Ce port est déjà utilisé. Fermez le serveur précédent ou choisissez un autre port.'); } else console.error(error.message); process.exitCode=1; });
