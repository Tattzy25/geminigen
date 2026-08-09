const formData = new FormData();
const blob = new Blob([Buffer.from("hello")], { type: "text/plain" });
formData.append("file", blob, "hello.txt");
console.log("Blob and FormData exist!", formData);
