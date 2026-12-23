const { createCanvas, loadImage } = require('canvas');
const fs = require('fs');
const path = require('path');

// Resize image function
const resizeImage = async (inputPath, outputPath, width, height) => {
  try {
    const image = await loadImage(inputPath);
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    
    // Draw image resized
    ctx.drawImage(image, 0, 0, width, height);
    
    // Save as PNG
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(outputPath, buffer);
    
    console.log(`Created: ${outputPath} (${width}x${height})`);
  } catch (error) {
    console.error(`Error creating ${outputPath}:`, error.message);
  }
};

// Main function
const main = async () => {
  const inputPath = path.join(__dirname, 'public', 'image_19.png');
  const publicDir = path.join(__dirname, 'public');
  
  // Check if input file exists
  if (!fs.existsSync(inputPath)) {
    console.error('Input image not found:', inputPath);
    console.log('Please place the image at:', inputPath);
    return;
  }
  
  // Create three sizes
  await resizeImage(inputPath, path.join(publicDir, 'icon-96x96.png'), 96, 96);
  await resizeImage(inputPath, path.join(publicDir, 'icon-192x192.png'), 192, 192);
  await resizeImage(inputPath, path.join(publicDir, 'icon-512x512.png'), 512, 512);
  
  console.log('All icons created successfully!');
};

main();
