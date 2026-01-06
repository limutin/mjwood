# Logo Setup Instructions

## Adding Your Logo

The system is set up to display your MJ WOOD logo in the navigation bar. To add your logo:

1. **Save your logo image** as `logo.png` in the same folder as `index.html`
   - The logo should be circular or square
   - Recommended size: 200x200 pixels or larger
   - File formats: PNG, JPG, or SVG

2. **If the logo file doesn't exist**, the system will automatically show a wood emoji (🪵) as a fallback.

3. **Logo requirements:**
   - Should work well on a white circular background
   - Make sure the logo is clear and visible
   - The circular container is 70px × 70px with padding

## Current Logo Source

The HTML is looking for: `logo.png` in the root directory.

If you have a different filename or format, update the `src` attribute in `index.html`:
```html
<img src="logo.png" alt="MJ WOOD Logo" id="logo-img" ...>
```

Change `logo.png` to your actual filename (e.g., `mj-wood-logo.jpg` or `logo.svg`).

