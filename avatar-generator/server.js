const express = require('express');
const multer = require('multer');
const axios = require('axios');
const cors = require('cors');
const sharp = require('sharp');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
    credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        // Accept only image files
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});

// Avatar style prompts
const AVATAR_STYLES = {
    cartoon: "Transform this photo into a cute cartoon character style, like Pixar or Disney animation. Make it colorful, friendly, and cartoon-like with smooth lines and vibrant colors. Remove any realistic textures and make it look like a 2D cartoon character.",
    anime: "Transform this photo into an anime-style character. Make it look like Japanese animation with large expressive eyes, stylized features, anime art style, and vibrant colors. Make it look like a character from an anime series.",
    realistic: "Transform this photo into a highly detailed, photorealistic avatar with professional lighting and composition. Enhance the features while maintaining realism and natural appearance.",
    vector: "Transform this photo into a clean vector-style avatar with bold outlines, flat colors, and minimalist design. Make it look like a professional logo or icon with geometric shapes and clean lines.",
    pixar: "Convert this photo to Pixar-style 3D cartoon character. Make it look like a character from a Pixar movie with smooth, rounded features, vibrant colors, and that distinctive Pixar 3D animation style.",
    disney: "Transform this photo into a Disney-style cartoon character. Make it look like a character from a Disney animated movie with classic animation style, smooth lines, and Disney's signature art style."
};

/**
 * Convert image to base64 data URL
 */
function imageToBase64(imageBuffer, mimeType = 'image/png') {
    const base64 = imageBuffer.toString('base64');
    return `data:${mimeType};base64,${base64}`;
}

/**
 * Process image with Sharp for optimization
 */
async function processImage(imageBuffer) {
    try {
        // Resize and optimize the image
        const processedBuffer = await sharp(imageBuffer)
            .resize(1024, 1024, {
                fit: 'inside',
                withoutEnlargement: true
            })
            .jpeg({ quality: 90 })
            .toBuffer();
        
        return processedBuffer;
    } catch (error) {
        console.error('Image processing error:', error);
        throw new Error('Failed to process image');
    }
}

/**
 * Generate avatar using Google Gemini API
 */
async function generateAvatar(imageBuffer, style = 'cartoon') {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY not configured');
        }

        // Convert image to base64
        const base64Image = imageBuffer.toString('base64');
        
        // Get the style prompt
        const prompt = AVATAR_STYLES[style] || AVATAR_STYLES.cartoon;
        
        // Prepare the request payload
        const payload = {
            contents: [
                {
                    parts: [
                        {
                            text: prompt
                        },
                        {
                            inline_data: {
                                mime_type: "image/jpeg",
                                data: base64Image
                            }
                        }
                    ]
                }
            ],
            generationConfig: {
                temperature: 0.7,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 4096
            }
        };

        // Make request to Gemini API
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent?key=${apiKey}`,
            payload,
            {
                headers: {
                    'Content-Type': 'application/json'
                },
                timeout: 60000 // 60 second timeout
            }
        );

        // Extract generated image from response
        if (response.data.candidates && response.data.candidates.length > 0) {
            const candidate = response.data.candidates[0];
            
            if (candidate.content && candidate.content.parts) {
                for (const part of candidate.content.parts) {
                    if (part.inline_data && part.inline_data.mime_type && part.inline_data.mime_type.startsWith('image/')) {
                        // Convert the generated image to the desired format
                        const generatedImageBuffer = Buffer.from(part.inline_data.data, 'base64');
                        
                        // Process with Sharp to get 512x512 PNG with transparent background
                        const finalImageBuffer = await sharp(generatedImageBuffer)
                            .resize(512, 512, {
                                fit: 'cover',
                                position: 'center'
                            })
                            .png({
                                quality: 95,
                                compressionLevel: 9,
                                adaptiveFiltering: true
                            })
                            .toBuffer();
                        
                        return imageToBase64(finalImageBuffer, 'image/png');
                    }
                }
            }
        }

        throw new Error('No image generated from API response');

    } catch (error) {
        console.error('Avatar generation error:', error);
        
        if (error.response) {
            console.error('API Error Response:', error.response.data);
            throw new Error(`API Error: ${error.response.status} - ${error.response.statusText}`);
        } else if (error.request) {
            throw new Error('Network Error: Unable to reach Gemini API');
        } else {
            throw new Error(`Generation Error: ${error.message}`);
        }
    }
}

/**
 * API Routes
 */

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        service: 'Avatar Generator API'
    });
});

// Avatar generation endpoint
app.post('/api/avatar', upload.single('photo'), async (req, res) => {
    try {
        // Validate request
        if (!req.file) {
            return res.status(400).json({ 
                error: 'No photo uploaded',
                message: 'Please select an image file to upload'
            });
        }

        const { style = 'cartoon' } = req.body;

        // Validate style
        if (!AVATAR_STYLES[style]) {
            return res.status(400).json({
                error: 'Invalid style',
                message: `Available styles: ${Object.keys(AVATAR_STYLES).join(', ')}`
            });
        }

        console.log(`Generating ${style} avatar for uploaded image...`);

        // Process the uploaded image
        const processedImageBuffer = await processImage(req.file.buffer);
        
        // Generate avatar using Gemini API
        const avatarDataUrl = await generateAvatar(processedImageBuffer, style);

        console.log(`Avatar generated successfully for style: ${style}`);

        // Return the generated avatar
        res.json({
            success: true,
            style: style,
            avatar: avatarDataUrl,
            message: `${style.charAt(0).toUpperCase() + style.slice(1)} avatar generated successfully!`
        });

    } catch (error) {
        console.error('Avatar generation failed:', error);
        
        res.status(500).json({
            error: 'Avatar generation failed',
            message: error.message || 'An unexpected error occurred while generating the avatar'
        });
    }
});

// Get available styles
app.get('/api/styles', (req, res) => {
    res.json({
        styles: Object.keys(AVATAR_STYLES).map(style => ({
            key: style,
            name: style.charAt(0).toUpperCase() + style.slice(1),
            description: AVATAR_STYLES[style].split('.')[0] + '.'
        }))
    });
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                error: 'File too large',
                message: 'File size must be less than 10MB'
            });
        }
    }
    
    console.error('Unhandled error:', error);
    res.status(500).json({
        error: 'Internal server error',
        message: 'An unexpected error occurred'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found',
        message: 'The requested resource was not found'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Avatar Generator Server running on port ${PORT}`);
    console.log(`📱 Frontend available at: http://localhost:${PORT}`);
    console.log(`🔧 API endpoint: http://localhost:${PORT}/api/avatar`);
    
    // Check if API key is configured
    if (!process.env.GEMINI_API_KEY) {
        console.warn('⚠️  WARNING: GEMINI_API_KEY not found in environment variables');
        console.warn('   Please add your Gemini API key to the .env file');
    } else {
        console.log('✅ Gemini API key configured');
    }
});

module.exports = app;
