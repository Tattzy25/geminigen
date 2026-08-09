const fd = new FormData();
fd.append('file', new Blob([Buffer.from('hello test')], { type: 'image/png' }), 'test.png');

fetch('http://127.0.0.1:3000/api/convert-image', {
  method: 'POST',
  body: fd,
}).then(async res => {
  console.log(res.status, await res.text());
}).catch(console.error);
