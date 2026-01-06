# MJ Wood - POS & Inventory System

A comprehensive Point of Sale (POS) and Inventory Management System for lumber shops, specifically designed for mahogany lumber with support for regular pieces and SAHIG (flooring) bundles.

## Features

### 1. Item Management
- **Format**: Thickness-Width-Length (e.g., 0.5-3-3, 2-4-6, 1/2-4-5)
- **Unit Types**:
  - Regular lumber: Sold per piece
  - SAHIG (flooring): Sold per bundle (1 bundle = 10 pieces, configurable)
- **Auto-calculated Board Feet**: Formula: `(thickness × width × length) / 12`
- **Automatic Item Codes**: Generated from dimensions

### 2. Inventory Management
- **Stock IN**: Purchase from suppliers, manual adjustments
  - Records: date, quantity, unit type, cost (optional), reference
- **Stock OUT**: POS sales, returns to supplier, damage/waste
  - Records: date, quantity, unit type, reference
- **Real-time Balance**: Inventory updates automatically
- **Audit Trail**: All movements are logged with timestamps

### 3. Point of Sale (POS)
- Item selection by code search
- Real-time stock availability display
- Shopping cart with quantity management
- Automatic inventory deduction on checkout
- Board feet calculation per transaction
- Prevents negative inventory

### 4. Reporting System
- **Daily Report**:
  - Date-specific sales
  - Items sold (quantity, unit)
  - Total sales amount
  - Total board feet sold
  - Stock remaining per item

- **Weekly Report**:
  - Date range (Monday-Sunday)
  - Total IN vs OUT
  - Top selling items
  - Total revenue
  - Inventory movement summary

- **Monthly Report**:
  - Month & year summary
  - Total sales
  - Total board feet sold
  - Beginning vs ending inventory
  - Stock shrinkage tracking
  - Best & slow-moving items

### 5. Data Integrity
- Prevents negative inventory
- Validates stock before checkout
- Exact calculations (not estimates)
- Complete audit trail

## Setup Instructions

### Step 1: Firebase Setup

1. **Create a Firebase Project**:
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Click "Add Project"
   - Follow the setup wizard

2. **Enable Firestore Database**:
   - In your Firebase project, go to "Firestore Database"
   - Click "Create Database"
   - Choose "Start in test mode" (for development)
   - Select a location

3. **Get Firebase Configuration**:
   - Go to Project Settings (gear icon)
   - Scroll to "Your apps"
   - Click the web icon (`</>`)
   - Register your app
   - Copy the Firebase configuration object

4. **Update Configuration**:
   - Open `firebase-config.js`
   - Replace the placeholder values with your Firebase config:
   ```javascript
   const firebaseConfig = {
       apiKey: "YOUR_ACTUAL_API_KEY",
       authDomain: "YOUR_ACTUAL_AUTH_DOMAIN",
       projectId: "YOUR_ACTUAL_PROJECT_ID",
       storageBucket: "YOUR_ACTUAL_STORAGE_BUCKET",
       messagingSenderId: "YOUR_ACTUAL_MESSAGING_SENDER_ID",
       appId: "YOUR_ACTUAL_APP_ID"
   };
   ```

5. **Configure Firestore Security Rules** (for production):
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```

### Step 2: Firestore Indexes

Firestore may require composite indexes. Create them when prompted:

**Required Indexes**:
1. `inventoryMovements` collection:
   - Fields: `itemId` (Ascending), `date` (Ascending)

2. `transactions` collection:
   - Fields: `date` (Ascending)

3. `inventoryMovements` collection (for filtering):
   - Fields: `type` (Ascending), `date` (Descending)

### Step 3: Run the Application

1. **Option A: Simple Local Server**
   - Use a local web server (Python, Node.js, etc.)
   - Example with Python:
     ```bash
     python -m http.server 8000
     ```
   - Open `http://localhost:8000` in your browser

2. **Option B: VS Code Live Server**
   - Install "Live Server" extension
   - Right-click `index.html` → "Open with Live Server"

3. **Option C: Deploy to Firebase Hosting**
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase init hosting
   firebase deploy
   ```

## Database Schema

### Collections

#### `items`
```javascript
{
  id: "auto-generated",
  code: "2-4-6",              // Auto-generated from dimensions
  thickness: "2",             // Can be "2", "0.5", "1/2", etc.
  width: 4,                   // Inches
  length: 6,                  // Feet
  unitType: "piece" | "bundle",
  piecesPerBundle: 10,        // For bundles only
  price: 115.00,              // Selling price
  boardFeetPerPiece: 4.00,    // Auto-calculated
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

#### `inventoryMovements`
```javascript
{
  id: "auto-generated",
  itemId: "item-doc-id",
  type: "in" | "out",
  quantity: 10.0,
  unit: "piece" | "bundle",
  cost: 95.00,                // Optional, for IN movements
  reference: "Supplier XYZ / Receipt #123",
  date: Timestamp,
  createdAt: Timestamp
}
```

#### `transactions`
```javascript
{
  id: "auto-generated",
  transactionId: "TXN-1234567890",
  items: [
    {
      itemId: "item-doc-id",
      code: "2-4-6",
      quantity: 5,
      unit: "piece",
      price: 115.00,
      subtotal: 575.00,
      boardFeet: 20.00
    }
  ],
  totalAmount: 575.00,
  totalBoardFeet: 20.00,
  date: Timestamp,
  createdAt: Timestamp
}
```

## Usage Guide

### Adding Items

1. Click "Items" in navigation
2. Click "Add New Item"
3. Enter dimensions:
   - **Thickness**: Can be decimal (0.5) or fraction (1/2) for SAHIG
   - **Width**: In inches (e.g., 3, 4, 6)
   - **Length**: In feet (e.g., 3, 6, 8, 10)
4. Select unit type (Piece or Bundle)
5. Enter selling price
6. Item code and board feet are auto-calculated
7. Click "Save Item"

### Managing Inventory

1. Click "Inventory" in navigation
2. Click "Add Movement"
3. Select movement type:
   - **Stock IN**: For purchases or adjustments
   - **Stock OUT**: For returns, damage, or waste
4. Select item
5. Enter quantity and reference/reason
6. For IN movements, optionally enter cost
7. Click "Save Movement"

### Processing Sales (POS)

1. Click "POS" in navigation
2. Search for items by code (e.g., "2-4-6")
3. Click an item to add to cart
4. Enter quantity (validates stock availability)
5. Review cart and totals
6. Click "Checkout" to complete transaction
7. Inventory is automatically deducted

### Generating Reports

1. Click "Reports" in navigation
2. Select report type (Daily, Weekly, Monthly)
3. Select date/week/month
4. Click "Generate Report"
5. View results (Export options available with additional libraries)

## Board Feet Calculation

The system automatically calculates board feet using the formula:

```
Board Feet per Piece = (Thickness × Width × Length) / 12
```

For bundles:
```
Board Feet per Bundle = Board Feet per Piece × Pieces per Bundle
```

Where:
- **Thickness**: In inches (can be fraction like 1/2 = 0.5)
- **Width**: In inches
- **Length**: In feet

Example:
- Item: 2-4-6 (2" thick, 4" wide, 6' long)
- Board Feet = (2 × 4 × 6) / 12 = 4.00 bdft

## Export Functionality

The export buttons (PDF/Excel) are placeholders. To enable:

### PDF Export:
Install jsPDF:
```bash
npm install jspdf
```

### Excel Export:
Install SheetJS:
```bash
npm install xlsx
```

Then integrate the libraries in `app.js`.

## Troubleshooting

### "Error loading items" message
- Check Firebase configuration in `firebase-config.js`
- Verify Firestore is enabled in Firebase Console
- Check browser console for detailed errors

### Stock not updating
- Verify inventory movements are being saved
- Check Firestore console for data
- Ensure dates are correct

### Calculation errors
- Verify dimensions are entered correctly
- Check that fractions are formatted properly (1/2, not 1/ 2)

## Security Notes

- For production, implement Firebase Authentication
- Update Firestore security rules to restrict access
- Never expose Firebase config in public repositories
- Use environment variables for sensitive data

## Support

For issues or questions, please check:
- Firebase Console for database errors
- Browser console (F12) for JavaScript errors
- Firestore indexes if queries fail

## License

This system is designed specifically for MJ Wood lumber shop operations.

---

**Note**: This is a client-side application. For production use, consider adding server-side validation and authentication for enhanced security.

#   m j w o o d  
 