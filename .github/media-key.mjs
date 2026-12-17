// Only inputs read by prepare-media.py should invalidate the web copies.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const films=JSON.parse(readFileSync('projects.json','utf8'));
const inputs=films.map(({slug,driveId,duration,ratio})=>[slug,driveId,duration,ratio]);
const digest=createHash('sha256').update(readFileSync('prepare-media.py'))
  .update(JSON.stringify(inputs)).digest('hex');

// Reuse the original encodes for this exact set of inputs from the previous deployment.
const original='0a7743c3c878883d0648473a1fcee75e074c3a233a8c544919f3a08f4f171fd0';
const legacyKey='d4d1d2c5519e5930d2dc8fa4142000c1e671a4795002e4bc04d1676c8e8f22e9';
console.log('key='+(digest===original ? legacyKey : digest));
