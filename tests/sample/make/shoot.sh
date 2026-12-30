#!/bin/bash
# Writes both sample audits, draws their screens and photographs them: one browser, closed right after.
# Needs playwright-cli and pngquant. Works in a temporary folder, and deletes it.
HERE="$(cd "$(dirname "$0")" && pwd)"; WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT; cd "$WORK" || exit 1
node "$HERE/audit.mjs"; node "$HERE/screens.mjs"; mkdir -p shots/he shots/en
node -e "const h=require('http'),f=require('fs');h.createServer((q,a)=>{let b;try{b=f.readFileSync('screens'+decodeURIComponent(q.url))}catch{return a.writeHead(404).end()}a.writeHead(200,{'content-type':'text/html;charset=utf-8'}).end(b)}).listen(48231,'127.0.0.1')" & SERVER=$!
sleep 0.6
node -e "
const all=[];for(const L of ['he','en'])for(const [n,w,h] of JSON.parse(require('fs').readFileSync('screens/'+L+'/list.json')))all.push([L,n,w,h]);
require('fs').writeFileSync('shoot.js','async page => { for (const [L,n,w,h] of '+JSON.stringify(all)+') { await page.setViewportSize({width:w,height:h}); await page.goto(\`http://127.0.0.1:48231/\${L}/\${n}.html\`); await page.waitForTimeout(200); await page.screenshot({path:\`shots/\${L}/\${n}.png\`}); } }')"
playwright-cli -s=ux-b1 open http://127.0.0.1:48231/he/S1-05.html >/dev/null; playwright-cli -s=ux-b1 run-code --filename=shoot.js | head -5; playwright-cli -s=ux-b1 close; kill $SERVER
for L in he en; do D="$HERE/../$L/runs/2026-12-28-1020-full/shots"; mkdir -p "$D"; for f in shots/$L/*.png; do pngquant --force --speed 1 --strip 32 --output "$D/$(basename $f)" $f; done; du -sh "$D"; done
