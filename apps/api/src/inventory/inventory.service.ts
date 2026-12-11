import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { TenantContext } from '../common/guards/tenant-rbac.guard';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listWarehouses(tenant: TenantContext) {
    return this.prisma.warehouse.findMany({ where: { organizationId: tenant.organizationId } });
  }

  async createWarehouse(tenant: TenantContext, dto: { name: string; code: string; location?: string }) {
    return this.prisma.warehouse.create({
      data: { organizationId: tenant.organizationId, name: dto.name, code: dto.code.toUpperCase(), location: dto.location },
    });
  }

  async listProducts(tenant: TenantContext) {
    const items = await this.prisma.inventoryProduct.findMany({
      where: { organizationId: tenant.organizationId },
      include: { warehouse: true },
      orderBy: { name: 'asc' },
    });
    return items.map((p) => ({ ...p, lowStock: p.stockQuantity <= p.reorderLevel }));
  }

  async createProduct(
    tenant: TenantContext,
    dto: { sku: string; name: string; category?: string; warehouseId?: string; unitPrice: number; costPrice?: number; stockQuantity?: number; reorderLevel?: number },
  ) {
    return this.prisma.inventoryProduct.create({
      data: {
        organizationId: tenant.organizationId,
        warehouseId: dto.warehouseId || null,
        sku: dto.sku,
        name: dto.name,
        category: dto.category || 'General',
        unitPrice: dto.unitPrice,
        costPrice: dto.costPrice || 0,
        stockQuantity: dto.stockQuantity || 0,
        reorderLevel: dto.reorderLevel || 10,
      },
    });
  }

  async adjustStock(
    tenant: TenantContext,
    productId: string,
    dto: { movementType: 'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT'; quantityDelta: number; reason?: string },
  ) {
    return this.prisma.withTenantContext(tenant.organizationId, async (tx) => {
      const prod = await tx.inventoryProduct.findFirst({
        where: { id: productId, organizationId: tenant.organizationId },
      });
      if (!prod) throw new NotFoundException('Inventory product not found');

      const signedDelta = dto.movementType === 'OUTBOUND' ? -Math.abs(dto.quantityDelta) : dto.quantityDelta;
      const nextQty = prod.stockQuantity + signedDelta;
      if (nextQty < 0) throw new BadRequestException('Insufficient warehouse stock for outbound movement');

      await tx.stockMovement.create({
        data: {
          organizationId: tenant.organizationId,
          inventoryProductId: prod.id,
          warehouseId: prod.warehouseId,
          movementType: dto.movementType,
          quantityDelta: signedDelta,
          reason: dto.reason,
          actorUserId: tenant.userId,
        },
      });

      return tx.inventoryProduct.update({
        where: { id: prod.id },
        data: { stockQuantity: nextQty },
      });
    });
  }

  async listOrders(tenant: TenantContext) {
    const [purchaseOrders, salesOrders, suppliers] = await Promise.all([
      this.prisma.purchaseOrder.findMany({
        where: { organizationId: tenant.organizationId },
        include: { supplier: true, items: { include: { inventoryProduct: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.salesOrder.findMany({
        where: { organizationId: tenant.organizationId },
        include: { customer: { select: { id: true, name: true } }, items: { include: { inventoryProduct: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.supplier.findMany({ where: { organizationId: tenant.organizationId } }),
    ]);
    return { purchaseOrders, salesOrders, suppliers };
  }

  async createSalesOrder(
    tenant: TenantContext,
    dto: { customerId: string; partnerUserId?: string; items: Array<{ inventoryProductId: string; quantity: number; unitPrice: number }> },
  ) {
    const totalAmount = dto.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    const orderNumber = `SO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    return this.prisma.salesOrder.create({
      data: {
        organizationId: tenant.organizationId,
        customerId: dto.customerId,
        partnerUserId: dto.partnerUserId || null,
        orderNumber,
        status: 'CONFIRMED',
        totalAmount,
        items: { create: dto.items },
      },
      include: { items: true, customer: true },
    });
  }

  async createSupplier(tenant: TenantContext, dto: { name: string; email?: string; phone?: string }) {
    return this.prisma.supplier.create({
      data: { organizationId: tenant.organizationId, name: dto.name, email: dto.email, phone: dto.phone },
    });
  }
}

