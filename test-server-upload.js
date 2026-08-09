import fetch from 'node-fetch';
import FormData from 'form-data';

const fd = new FormData();
fd.append('file', Buffer.from('hello test'), {
  filename: 'test.png',
  contentType: 'image/png',
});

fetch('http://127.0.0.1:3000/api/convert-image', {
  method: 'POST',
  body: fd,
}).then(async res => {
  console.log(res.status, await res.text());
}).catch(console.error);
