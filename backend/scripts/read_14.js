const Tesseract = require('tesseract.js');

Tesseract.recognize(
  'c:\\Users\\srira\\Downloads\\Final Yr\\Dataset\\Prescriptions\\14.jpg',
  'eng',
  { logger: m => console.log(m.status, m.progress) }
).then(({ data: { text } }) => {
  console.log("--- REAL TEXT ---");
  console.log(text);
  const fs = require('fs');
  fs.writeFileSync('c:\\Users\\srira\\Downloads\\Final Yr\\backend\\scripts\\out_node.txt', text);
});
