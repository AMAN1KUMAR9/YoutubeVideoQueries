# Extension Icons

This folder should contain the following icon files:

- `icon16.png` - 16x16 pixels (toolbar icon)
- `icon48.png` - 48x48 pixels (extension management)
- `icon128.png` - 128x128 pixels (Chrome Web Store)

## Creating Icons

You can create these icons using any image editor. Here are some options:

### Option 1: Use an online icon generator
1. Visit https://www.favicon-generator.org/
2. Upload your logo/design
3. Generate and download all sizes

### Option 2: Use Figma/Canva
1. Create a 128x128 canvas
2. Design your icon (use the chat bubble/video theme)
3. Export as PNG in all three sizes

### Option 3: Use a placeholder generator
Run these commands to create simple colored placeholder icons:

```bash
# On macOS/Linux with ImageMagick:
convert -size 16x16 xc:#667eea extension/icons/icon16.png
convert -size 48x48 xc:#667eea extension/icons/icon48.png
convert -size 128x128 xc:#667eea extension/icons/icon128.png
```

### Temporary Workaround
For testing purposes, you can use any PNG images renamed to the correct sizes. The extension will still work even with placeholder icons.

## Design Suggestions
- Use a chat bubble or video play icon
- Primary color: #667eea (purple)
- Keep it simple and recognizable at 16x16
- Ensure good contrast with browser toolbar
