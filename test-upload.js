import fs from 'fs';

const buf = fs.readFileSync('test.png');
const blob = new Blob([buf], { type: 'image/png' });
const fd = new FormData();
fd.append('file', blob, 'test.png');

fetch('http://127.0.0.1:3000/api/convert-image', {
  method: 'POST',
  body: fd
}).then(async res => {
  console.log(res.status, await res.text());
}).catch(console.error);
