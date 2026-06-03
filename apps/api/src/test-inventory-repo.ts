import { InventoryRepository } from './repositories/InventoryRepository.js';
import { runWithTenantContext } from './lib/tenantContext.js';

// Mock tenant context for testing
const mockTenantContext = {
  businessId: '11111111-1111-1111-1111-111111111111',
  businessCode: 'test-business'
};

async function testInventoryRepository(): Promise<void> {
  console.log('[TEST] Testing InventoryRepository...');

  const inventoryRepo = new InventoryRepository();

  // Test 1: Without tenant context - should fail with businessId error
  console.log('\n--- Testing without tenant context ---');
  try {
    await inventoryRepo.getStockForProduct('11111111-1111-1111-1111-111111111111');
    console.log('[UNEXPECTED] getStockForProduct succeeded without tenant context');
    process.exit(1);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('businessId is required')) {
      console.log('[SUCCESS] Correctly threw businessId error without tenant context');
    } else {
      console.log('[UNEXPECTED] Error message:', message);
      process.exit(1);
    }
  }

  // Test 2: With tenant context - getStockForProduct should not throw businessId error
  console.log('\n--- Testing with tenant context: getStockForProduct ---');
  try {
    await runWithTenantContext(mockTenantContext, async () => {
      const result = await inventoryRepo.getStockForProduct('11111111-1111-1111-1111-111111111111');
      console.log('[SUCCESS] getStockForProduct executed with tenant context');
      console.log(`   Result: ${result}`); // Expected null or undefined since no data
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('businessId is required')) {
      console.log('[UNEXPECTED] Still got businessId error with tenant context:', message);
      process.exit(1);
    } else {
      // Other errors (e.g., database) are expected since we don't have test data
      console.log('[INFO] Got non-businessId error (expected if DB connection issues or no data):', message);
    }
  }

  // Test 3: With tenant context - create should fail with foreign key error (not businessId)
  console.log('\n--- Testing with tenant context: create (expect foreign key error) ---');
  try {
    await runWithTenantContext(mockTenantContext, async () => {
      // We'll try to create an inventory record with random product_id and warehouse_id
      // This should fail due to foreign key constraints, not businessId
      const randomId = '22222222-2222-2222-2222-222222222222';
      const result = await inventoryRepo.create({
        product_id: randomId,
        warehouse_id: randomId,
        quantity: 10
      });
      console.log('[UNEXPECTED] Create succeeded (should have failed due to foreign keys):', result);
      process.exit(1);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('businessId is required')) {
      console.log('[UNEXPECTED] Got businessId error when creating with tenant context:', message);
      process.exit(1);
    } else {
      // Expect a foreign key error or similar - this is GOOD, means tenant context is working
      console.log('[SUCCESS] Create failed with non-businessId error (as expected - tenant context is working):');
      console.log(`   Error type: ${message.includes('violates foreign key constraint') ? 'Foreign key error (expected)' : 'Other error'}`);
      console.log(`   Error: ${message.substring(0, 100)}${message.length > 100 ? '...' : ''}`);
    }
  }

  console.log('\n[TEST] InventoryRepository test completed successfully');
}

// Run the test
testInventoryRepository().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error('[ERROR] Test failed:', message);
  process.exit(1);
});