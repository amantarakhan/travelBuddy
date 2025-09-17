# TravelBuddy 3D Human Avatar System Documentation

## Overview
The TravelBuddy 3D avatar system provides real-time, live customization of a realistic human 3D character model using `<model-viewer>`. Users can customize gender, skin tone, hair style/color, cultural outfits, and accessories with instant visual feedback and sRGB-correct color rendering.

## File Structure
```
/static/travelbuddy/models/avatars/
├── human_base.glb (current human model - Neil Armstrong)
├── human/ (future custom human models)
└── [Additional outfit/texture assets]
```

## Current Implementation

### Model Viewer Setup
- **Element ID**: `buddyViewer`
- **Source**: `/static/travelbuddy/models/avatars/human_base.glb`
- **Features**: Auto-rotate, camera controls, touch support, sRGB color correction
- **Loading States**: Loading overlay, error handling, fallback material mapping

### Material and Node Mapping
The system expects the GLB model to contain specific named materials and nodes:

#### Materials (Human Model)
- `Skin` - For skin tone changes (face, hands, neck)
- `Hair` - For hair color changes
- `Brows` - For eyebrow color (matches hair)
- `Lips` - For lip color (slightly redder than skin)
- `EyesWhite` - For eye whites
- `Iris` - For eye color
- `Outfit` - For outfit color changes

#### Gender Nodes
- `Body_Male` - Male body mesh
- `Body_Female` - Female body mesh

#### Hair Style Nodes
- `Hair_Short` - Short hair style
- `Hair_Medium` - Medium length hair style
- `Hair_Long` - Long hair style
- `Hair_Curly` - Curly hair style
- `Hair_Ponytail` - Ponytail style
- `Hair_Buzz` - Buzz cut style
- `Hair_Hijab` - Hijab style
- `Hair_Turban` - Turban style

#### Cultural Outfit Nodes
- `Outfit_Casual` - Default casual outfit
- `Outfit_Sari` - Indian sari
- `Outfit_Kimono` - Japanese kimono
- `Outfit_Thobe` - Gulf thobe
- `Outfit_Dirndl` - German/Austrian dirndl
- `Outfit_Hanbok` - Korean hanbok
- `Outfit_Kilt` - Scottish kilt
- `Outfit_Abaya` - Gulf abaya

#### Accessory Nodes
- `Cap` - Cap accessory
- `Sunglasses` - Sunglasses accessory
- `Backpack` - Backpack accessory

## Color Mappings

### Skin Tones
- `light`: #fdbcb4
- `medium-light`: #e8a598
- `medium`: #d08b5b
- `medium-dark`: #ae5d29
- `dark`: #8b4513
- `very-dark`: #654321

### Hair Colors (sRGB Corrected)
- `black`: #2c1810 (Natural black)
- `brown`: #8b4513 (Natural brown)
- `blonde`: #f4e4bc (Natural blonde)
- `red`: #a0522d (Natural red)
- `gray`: #808080 (Natural gray)
- `white`: #f5f5f5 (Natural white)

### sRGB Color Correction
The system automatically converts hex colors to sRGB linear space to prevent washed-out appearance in 3D rendering. This ensures realistic skin tones and hair colors that look natural in the 3D viewer.

## Live Update System

### Real-time Updates
All controls trigger `updateAvatarLive()` which:
1. Updates gender nodes (show/hide body meshes)
2. Updates skin tone (material color)
3. Updates hair style (show/hide hair nodes)
4. Updates hair color (material color)
5. Updates cultural outfit (show/hide outfit nodes)
6. Updates accessories (show/hide accessory nodes)

### Performance Optimizations
- Auto-rotate pauses during user interaction
- Mobile-optimized rendering
- Efficient node visibility toggling
- Error handling for missing nodes/materials

## User Interactions

### Controls
- **Gender**: Radio buttons (Male/Female)
- **Skin Tone**: Color swatch buttons (6 options)
- **Hair Style**: Dropdown selection (7 options)
- **Hair Color**: Color swatch buttons (6 options)
- **Cultural Outfit**: Dropdown selection (8 options)
- **Accessories**: Toggle chips (Cap, Sunglasses, Backpack)

### Actions
- **Randomize**: Randomly selects all options
- **Reset**: Returns to default configuration
- **Create My Travel Buddy**: Applies settings, shows success toast, saves to localStorage
- **Download PNG**: Captures current viewport as PNG

## Data Persistence
- Configuration saved to `localStorage` key: `travelbuddy_avatar_config`
- Automatically loads saved configuration on page refresh
- JSON format: `{gender, skinTone, hairStyle, hairColor, culturalOutfit, accessories[]}`

## Error Handling
- Model load errors show friendly error message
- Missing nodes/materials are handled gracefully
- Console logging for debugging
- Fallback download method if viewport capture fails

## Future Model Requirements

### To Replace Current Placeholder
1. Create a GLB model with the exact material and node names listed above
2. Ensure materials support PBR color changes
3. Optimize for web (compress textures, reduce polygon count)
4. Test with different skin tones and hair colors
5. Verify all cultural outfits and accessories are properly named

### Recommended Model Specifications
- **Format**: GLB (binary glTF)
- **Polygon Count**: < 50,000 triangles for web performance
- **Textures**: 512x512 or 1024x1024 max resolution
- **Materials**: PBR metallic-roughness workflow
- **Animation**: Optional (not currently used)

## Browser Support
- Modern browsers with WebGL support
- Mobile Safari, Chrome, Firefox, Edge
- Requires `<model-viewer>` web component support

## Development Notes
- All avatar logic is in `planner/static/planner/homepage.js`
- HTML structure in `planner/templates/planner/home.html`
- Uses GSAP for smooth animations
- Responsive design with Tailwind CSS
