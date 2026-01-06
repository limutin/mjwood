// Script to populate items from the pricing sheet
// Run this in the browser console after Firebase is configured

const itemsData = [
    // ============================================
    // REGULAR LUMBER - 1" THICKNESS
    // ============================================
    { thickness: "1", width: 2, length: 3, price: 22, unitType: "piece" },
    { thickness: "1", width: 2, length: 4, price: 30, unitType: "piece" },
    { thickness: "1", width: 2, length: 5, price: 40, unitType: "piece" },
    { thickness: "1", width: 2, length: 6, price: 53, unitType: "piece" },
    
    { thickness: "1", width: 3, length: 3, price: 34, unitType: "piece" },
    { thickness: "1", width: 3, length: 4, price: 45, unitType: "piece" },
    { thickness: "1", width: 3, length: 5, price: 64, unitType: "piece" },
    { thickness: "1", width: 3, length: 6, price: 83, unitType: "piece" },
    { thickness: "1", width: 3, length: 7, price: 101, unitType: "piece" },
    
    { thickness: "1", width: 4, length: 3, price: 45, unitType: "piece" },
    { thickness: "1", width: 4, length: 4, price: 60, unitType: "piece" },
    { thickness: "1", width: 4, length: 5, price: 90, unitType: "piece" },
    { thickness: "1", width: 4, length: 6, price: 110, unitType: "piece" },
    { thickness: "1", width: 4, length: 7, price: 128, unitType: "piece" },
    
    { thickness: "1", width: 5, length: 3, price: 54, unitType: "piece" },
    { thickness: "1", width: 5, length: 4, price: 75, unitType: "piece" },
    { thickness: "1", width: 5, length: 5, price: 115, unitType: "piece" },
    { thickness: "1", width: 5, length: 6, price: 145, unitType: "piece" },
    { thickness: "1", width: 5, length: 7, price: 170, unitType: "piece" },
    
    { thickness: "1", width: 6, length: 3, price: 65, unitType: "piece" },
    { thickness: "1", width: 6, length: 4, price: 90, unitType: "piece" },
    { thickness: "1", width: 6, length: 5, price: 145, unitType: "piece" },
    { thickness: "1", width: 6, length: 6, price: 175, unitType: "piece" },
    { thickness: "1", width: 6, length: 7, price: 205, unitType: "piece" },
    
    // ============================================
    // REGULAR LUMBER - 2" THICKNESS
    // ============================================
    { thickness: "2", width: 2, length: 3, price: 40, unitType: "piece" },
    { thickness: "2", width: 2, length: 4, price: 60, unitType: "piece" },
    { thickness: "2", width: 2, length: 5, price: 95, unitType: "piece" },
    { thickness: "2", width: 2, length: 6, price: 115, unitType: "piece" },
    { thickness: "2", width: 2, length: 7, price: 135, unitType: "piece" },
    
    { thickness: "2", width: 3, length: 3, price: 67, unitType: "piece" },
    { thickness: "2", width: 3, length: 4, price: 90, unitType: "piece" },
    { thickness: "2", width: 3, length: 5, price: 137, unitType: "piece" },
    { thickness: "2", width: 3, length: 6, price: 175, unitType: "piece" },
    
    { thickness: "2", width: 4, length: 3, price: 90, unitType: "piece" },
    { thickness: "2", width: 4, length: 4, price: 120, unitType: "piece" },
    { thickness: "2", width: 4, length: 5, price: 183, unitType: "piece" },
    { thickness: "2", width: 4, length: 6, price: 230, unitType: "piece" },
    { thickness: "2", width: 4, length: 7, price: 270, unitType: "piece" },
    
    { thickness: "2", width: 5, length: 3, price: 112, unitType: "piece" },
    { thickness: "2", width: 5, length: 4, price: 150, unitType: "piece" },
    { thickness: "2", width: 5, length: 5, price: 230, unitType: "piece" },
    { thickness: "2", width: 5, length: 6, price: 290, unitType: "piece" },
    { thickness: "2", width: 5, length: 7, price: 340, unitType: "piece" },
    
    { thickness: "2", width: 6, length: 3, price: 135, unitType: "piece" },
    { thickness: "2", width: 6, length: 4, price: 180, unitType: "piece" },
    { thickness: "2", width: 6, length: 5, price: 275, unitType: "piece" },
    { thickness: "2", width: 6, length: 6, price: 348, unitType: "piece" },
    { thickness: "2", width: 6, length: 7, price: 406, unitType: "piece" },
    { thickness: "2", width: 6, length: 8, price: 464, unitType: "piece" },
    
    { thickness: "2", width: 7, length: 6, price: 406, unitType: "piece" },
    { thickness: "2", width: 7, length: 7, price: 474, unitType: "piece" },
    { thickness: "2", width: 7, length: 8, price: 542, unitType: "piece" },
    { thickness: "2", width: 7, length: 10, price: 677, unitType: "piece" },
    
    { thickness: "2", width: 8, length: 6, price: 464, unitType: "piece" },
    { thickness: "2", width: 8, length: 7, price: 542, unitType: "piece" },
    { thickness: "2", width: 8, length: 8, price: 619, unitType: "piece" },
    { thickness: "2", width: 8, length: 10, price: 774, unitType: "piece" },
    
    { thickness: "2", width: 9, length: 6, price: 522, unitType: "piece" },
    { thickness: "2", width: 9, length: 7, price: 609, unitType: "piece" },
    { thickness: "2", width: 9, length: 8, price: 692, unitType: "piece" },
    { thickness: "2", width: 9, length: 10, price: 870, unitType: "piece" },
    
    { thickness: "2", width: 10, length: 6, price: 600, unitType: "piece" },
    { thickness: "2", width: 10, length: 7, price: 700, unitType: "piece" },
    { thickness: "2", width: 10, length: 8, price: 974, unitType: "piece" },
    { thickness: "2", width: 10, length: 10, price: 1000, unitType: "piece" },
    
    { thickness: "2", width: 11, length: 7, price: 770, unitType: "piece" },
    
    { thickness: "2", width: 12, length: 7, price: 987, unitType: "piece" },
    { thickness: "2", width: 12, length: 8, price: 1120, unitType: "piece" },
    { thickness: "2", width: 12, length: 10, price: 1400, unitType: "piece" },
    
    // ============================================
    // REGULAR LUMBER - 3" THICKNESS
    // ============================================
    { thickness: "3", width: 3, length: 3, price: 100, unitType: "piece" },
    { thickness: "3", width: 3, length: 4, price: 135, unitType: "piece" },
    { thickness: "3", width: 3, length: 5, price: 220, unitType: "piece" },
    { thickness: "3", width: 3, length: 6, price: 260, unitType: "piece" },
    { thickness: "3", width: 3, length: 7, price: 305, unitType: "piece" },
    
    // ============================================
    // REGULAR LUMBER - 4" THICKNESS
    // ============================================
    { thickness: "4", width: 4, length: 3, price: 180, unitType: "piece" },
    { thickness: "4", width: 4, length: 4, price: 240, unitType: "piece" },
    { thickness: "4", width: 4, length: 5, price: 350, unitType: "piece" },
    { thickness: "4", width: 4, length: 6, price: 446, unitType: "piece" },
    { thickness: "4", width: 4, length: 7, price: 540, unitType: "piece" },
    
    // ============================================
    // SAHIG (FLOORING) - 1/2" THICKNESS
    // Sold per bundle (1 bundle = 10 pieces)
    // ============================================
    { thickness: "1/2", width: 3, length: 3, price: 150, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 3, length: 4, price: 200, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 3, length: 5, price: 310, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 3, length: 6, price: 400, unitType: "bundle", piecesPerBundle: 10 },
    
    { thickness: "1/2", width: 4, length: 3, price: 200, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 4, length: 4, price: 260, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 4, length: 5, price: 350, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 4, length: 6, price: 550, unitType: "bundle", piecesPerBundle: 10 },
    
    { thickness: "1/2", width: 5, length: 3, price: 280, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 5, length: 4, price: 400, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 5, length: 5, price: 500, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 5, length: 6, price: 650, unitType: "bundle", piecesPerBundle: 10 },
    
    { thickness: "1/2", width: 6, length: 3, price: 300, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 6, length: 4, price: 450, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 6, length: 5, price: 600, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 6, length: 6, price: 700, unitType: "bundle", piecesPerBundle: 10 },
    { thickness: "1/2", width: 6, length: 7, price: 945, unitType: "bundle", piecesPerBundle: 10 }
];

// Function to populate items
async function populateItems() {
    if (!window.db) {
        console.error('Firebase not initialized. Please configure Firebase first.');
        return;
    }
    
    console.log('Starting to populate items...');
    let successCount = 0;
    let errorCount = 0;
    
    for (const itemData of itemsData) {
        try {
            // Calculate board feet
            const thicknessDecimal = itemData.thickness.includes('/') 
                ? (parseFloat(itemData.thickness.split('/')[0]) / parseFloat(itemData.thickness.split('/')[1]))
                : parseFloat(itemData.thickness);
            
            const boardFeetPerPiece = (thicknessDecimal * itemData.width * itemData.length) / 12;
            
            // Generate code
            const code = `${itemData.thickness}-${itemData.width}-${itemData.length}`;
            
            // Check if item already exists
            const existing = await db.collection('items')
                .where('code', '==', code)
                .get();
            
            if (!existing.empty) {
                console.log(`Item ${code} already exists, skipping...`);
                continue;
            }
            
            // Calculate board feet per unit (for bundles: per piece * 10)
            const piecesPerBundle = itemData.unitType === 'bundle' ? (itemData.piecesPerBundle || 10) : 1;
            const boardFeetPerUnit = itemData.unitType === 'bundle' 
                ? boardFeetPerPiece * piecesPerBundle 
                : boardFeetPerPiece;
            
            const item = {
                thickness: itemData.thickness.toString(),
                width: parseFloat(itemData.width),
                length: parseFloat(itemData.length),
                unitType: itemData.unitType,
                piecesPerBundle: piecesPerBundle,
                price: parseFloat(itemData.price),
                boardFeetPerPiece: parseFloat(boardFeetPerPiece.toFixed(2)),
                boardFeetPerUnit: parseFloat(boardFeetPerUnit.toFixed(2)),
                code: code,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            await db.collection('items').doc().set(item);
            console.log(`✓ Added: ${code}`);
            successCount++;
        } catch (error) {
            console.error(`✗ Error adding item ${itemData.thickness}-${itemData.width}-${itemData.length}:`, error);
            errorCount++;
        }
    }
    
    console.log(`\n✅ Population complete!`);
    console.log(`   Successfully added: ${successCount} items`);
    console.log(`   Errors: ${errorCount} items`);
    alert(`Items populated successfully!\nAdded: ${successCount} items\nErrors: ${errorCount}`);
}

// Make function available globally
window.populateItems = populateItems;

// Auto-run if executed directly
if (typeof window !== 'undefined' && window.db) {
    console.log('Ready to populate items. Run populateItems() in the console or use the button below.');
}


