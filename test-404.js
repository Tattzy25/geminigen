import fs from 'fs';

const buf = fs.readFileSync('test.png');
const blob = new Blob([buf], { type: 'image/png' });
const fd = new FormData();
fd.append('file', blob, 'bnw.png');

fetch('https://convert.tattty.com', {
  method: 'POST',
  body: fd
}).then(async res => {
  console.log(res.status, await res.text());
}).catch(console.error);
