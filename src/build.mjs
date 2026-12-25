// src/ から index.html を 組み立てる： node src/build.mjs [出力先]
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const d=path.dirname(fileURLToPath(import.meta.url)), rd=f=>fs.readFileSync(path.join(d,f),'utf8');
const js=['cfg.js','fig.js','body.js','sound.js','cam.js','tasks.js','game.js','draw.js','sim.js','scenes.js','ui.js'].map(rd).join('\n');
const out=rd('index.src.html').replace('/*CSS*/',()=>rd('style.css')).replace('/*JS*/',()=>js+'').replace("'use strict';",()=>"'use strict';\nconst VOICE="+rd('voice.json')+';');
fs.writeFileSync(process.argv[2]||path.join(d,'../index.html'),out); console.log((out.length/1024).toFixed(0)+' KB');
