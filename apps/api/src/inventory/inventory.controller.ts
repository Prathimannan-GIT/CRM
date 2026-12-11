import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS } from '@zara/shared-types';
import { CurrentTenant, RequirePermissions, TenantContext } from '../common/decorators/auth.decorators';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory & Orders')
@ApiBearerAuth()
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('warehouses')
  @RequirePermissions(PERMISSIONS.INVENTORY_VIEW)
  async warehouses(@CurrentTenant() tenant: TenantContext) {
    const data = await this.inventoryService.listWarehouses(tenant);
    return { message: 'Warehouses retrieved', data };
  }

  @Post('warehouses')
  @RequirePermissions(PERMISSIONS.INVENTORY_MANAGE)
  async createWarehouse(@CurrentTenant() tenant: TenantContext, @Body() body: { name: string; code: string; location?: string }) {
    const data = await this.inventoryService.createWarehouse(tenant, body);
    return { message: 'Warehouse created', data };
  }

  @Get('products')
  @RequirePermissions(PERMISSIONS.INVENTORY_VIEW)
  async products(@CurrentTenant() tenant: TenantContext) {
    const data = await this.inventoryService.listProducts(tenant);
    return { message: 'Inventory products retrieved', data };
  }

  @Post('products')
  @RequirePermissions(PERMISSIONS.INVENTORY_MANAGE)
  async createProduct(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { sku: string; name: string; category?: string; warehouseId?: string; unitPrice: number; costPrice?: number; stockQuantity?: number; reorderLevel?: number },
  ) {
    const data = await this.inventoryService.createProduct(tenant, body);
    return { message: 'Inventory product created', data };
  }

  @Post('products/:id/movements')
  @RequirePermissions(PERMISSIONS.INVENTORY_MANAGE)
  async moveStock(
    @CurrentTenant() tenant: TenantContext,
    @Param('id') id: string,
    @Body() body: { movementType: 'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT'; quantityDelta: number; reason?: string },
  ) {
    const data = await this.inventoryService.adjustStock(tenant, id, body);
    return { message: 'Stock movement recorded', data };
  }

  @Get('orders')
  @RequirePermissions(PERMISSIONS.INVENTORY_VIEW)
  async orders(@CurrentTenant() tenant: TenantContext) {
    const data = await this.inventoryService.listOrders(tenant);
    return { message: 'Orders retrieved', data };
  }

  @Post('sales-orders')
  @RequirePermissions(PERMISSIONS.INVENTORY_MANAGE)
  async createSalesOrder(
    @CurrentTenant() tenant: TenantContext,
    @Body() body: { customerId: string; partnerUserId?: string; items: Array<{ inventoryProductId: string; quantity: number; unitPrice: number }> },
  ) {
    const data = await this.inventoryService.createSalesOrder(tenant, body);
    return { message: 'Sales order created', data };
  }

  @Post('suppliers')
  @RequirePermissions(PERMISSIONS.INVENTORY_MANAGE)
  async createSupplier(@CurrentTenant() tenant: TenantContext, @Body() body: { name: string; email?: string; phone?: string }) {
    const data = await this.inventoryService.createSupplier(tenant, body);
    return { message: 'Supplier created', data };
  }
}

