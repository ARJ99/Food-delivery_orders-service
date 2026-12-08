import { Inject, Injectable } from '@nestjs/common';
import { CreateOrderDto } from './app.controller';
import { ClientProxy } from '@nestjs/microservices';
import { db } from './db/db';
import { orders } from './db/schema';

@Injectable()
export class AppService {

  constructor(
    @Inject("KITCHEN-SERVICE")
    private readonly kitchenClient: ClientProxy
  ) { }

  async createOrder(dto: CreateOrderDto) {
    const [order] = await db.insert(orders).values({
      customerName: dto.customerName,
      item: dto.item,
      quantity: dto.quantity,
      status: "pending"
    }).returning();
    console.log("Order saved into the DB. ID :" + order);

    this.kitchenClient.emit("order_created", {
      orderId: order.id,
      customerName: order.customerName,
      item: order.item,
      quantity: order.quantity
    });
    console.log(`Event emitted to kitchen queue`);
    return {
      success: true,
      orderId: order.id
    };
  }
}
