import fs from 'fs';
import FormData from 'form-data';
import fetch from 'node-fetch';

const fd = new FormData();
fd.append('file', fs.createReadStream('package.json'));

fetch('http://127.0.0.1:3000/api/convert-image', {
  method: 'POST',
  body: fd,
}).then(async res => {
  console.log(res.status, await res.text());
}).catch(console.error);
