# AI Avatar Generator

A production-ready Node.js + Express application that generates AI-powered avatars using Google Gemini's Nano Banana model (`gemini-2.5-flash-image-preview`).

## Features

- 🎨 **Multiple Avatar Styles**: Cartoon, Anime, Realistic, Vector, Pixar, Disney
- 📸 **Photo Upload**: Drag & drop or click to upload images
- 🤖 **AI-Powered**: Uses Google Gemini API for high-quality avatar generation
- 📱 **Responsive Design**: Works perfectly on desktop and mobile
- 🔒 **Secure**: API key never exposed to frontend
- ⚡ **Fast**: Optimized image processing with Sharp
- 🎯 **Production Ready**: Error handling, validation, and monitoring

## Quick Start

### 1. Installation

```bash
# Clone or navigate to the project directory
cd avatar-generator

# Install dependencies
npm install
```

### 2. Configuration

```bash
# Copy the environment example file
cp env.example .env

# Edit the .env file with your API key
nano .env
```

Add your Gemini API key:
```
GEMINI_API_KEY=your_actual_api_key_here
```

### 3. Run the Application

```bash
# Start the server
npm start

# Or for development with auto-reload
npm run dev
```

### 4. Access the Application

Open your browser and go to: `http://localhost:3000`

## API Endpoints

### POST `/api/avatar`
Generate an avatar from an uploaded photo.

**Request:**
- `photo`: Image file (multipart/form-data)
- `style`: Avatar style (cartoon, anime, realistic, vector, pixar, disney)

**Response:**
```json
{
  "success": true,
  "style": "cartoon",
  "avatar": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "message": "Cartoon avatar generated successfully!"
}
```

### GET `/api/styles`
Get available avatar styles.

**Response:**
```json
{
  "styles": [
    {
      "key": "cartoon",
      "name": "Cartoon",
      "description": "Transform this photo into a cute cartoon character style, like Pixar or Disney animation."
    }
  ]
}
```

### GET `/api/health`
Health check endpoint.

## Avatar Styles

- **Cartoon**: Pixar/Disney-style animation with vibrant colors
- **Anime**: Japanese animation style with large eyes
- **Realistic**: Photorealistic avatar with professional lighting
- **Vector**: Clean vector-style with bold outlines and flat colors
- **Pixar**: 3D Pixar movie character style
- **Disney**: Classic Disney animation style

## Technical Details

### Backend Stack
- **Node.js + Express**: Web server framework
- **Multer**: File upload handling
- **Sharp**: Image processing and optimization
- **Axios**: HTTP client for API requests
- **CORS**: Cross-origin resource sharing

### Frontend Stack
- **Vanilla JavaScript**: No frameworks, pure JS
- **Fetch API**: Modern HTTP requests
- **CSS Grid/Flexbox**: Responsive layout
- **File API**: Drag & drop functionality

### Image Processing
- **Input**: Accepts JPG, PNG, GIF up to 10MB
- **Processing**: Resizes to 1024x1024 max while maintaining aspect ratio
- **Output**: 512x512 PNG with transparent background
- **Quality**: High-quality JPEG input, optimized PNG output

### Security Features
- **File Validation**: Only image files accepted
- **Size Limits**: 10MB maximum file size
- **API Key Protection**: Never exposed to frontend
- **CORS Configuration**: Configurable allowed origins
- **Error Handling**: Comprehensive error management

## Environment Variables

```bash
# Required
GEMINI_API_KEY=your_gemini_api_key_here

# Optional
PORT=3000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

## Deployment

### Using PM2 (Recommended)
```bash
# Install PM2 globally
npm install -g pm2

# Start the application
pm2 start server.js --name "avatar-generator"

# Save PM2 configuration
pm2 save
pm2 startup
```

### Using Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## Troubleshooting

### Common Issues

1. **"GEMINI_API_KEY not configured"**
   - Make sure your `.env` file exists and contains the API key
   - Verify the API key is valid and has proper permissions

2. **"File too large" error**
   - The maximum file size is 10MB
   - Compress your image or use a smaller file

3. **"Only image files are allowed"**
   - Make sure you're uploading JPG, PNG, or GIF files
   - Check the file extension and MIME type

4. **"Network Error: Unable to reach Gemini API"**
   - Check your internet connection
   - Verify the Gemini API is accessible from your server

### Performance Tips

- **Image Optimization**: The app automatically optimizes images before sending to the API
- **Caching**: Consider implementing Redis caching for frequently requested styles
- **CDN**: Use a CDN for serving static assets in production
- **Load Balancing**: Use multiple server instances for high traffic

## License

MIT License - feel free to use this code in your projects!

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review the console logs for error details
3. Open an issue with detailed information about your problem
