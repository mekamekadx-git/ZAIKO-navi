const https = require('https');
const fs = require('fs');
const path = require('path');

// Disable SSL certificate verification
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// Download image
const downloadImage = () => {
  const url = 'https://images.prodia.xyz/af9b73f7-9204-4a25-a131-7b0f0a51cb60.png';
  const outputPath = path.join(__dirname, 'public', 'icon-original.png');
  
  const file = fs.createWriteStream(outputPath);
  
  https.get(url, (response) => {
    if (response.statusCode === 200) {
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        console.log('Image downloaded successfully to:', outputPath);
      });
    } else {
      console.error('Failed to download image. Status code:', response.statusCode);
      file.close();
      fs.unlink(outputPath, () => {});
    }
  }).on('error', (err) => {
    console.error('Error downloading image:', err.message);
    file.close();
    fs.unlink(outputPath, () => {});
  });
};

downloadImage();
