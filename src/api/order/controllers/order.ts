/**
 * order controller
 */

import { factories } from "@strapi/strapi";

interface CheckoutItem {
  productId: string;
  quantity: number;
}

interface CheckoutBody {
  items: CheckoutItem[];
  address: Record<string, any>;
  userId: string;
  customer: {
    name: string;
    phone: string;
    email: string;
  };
}

export default factories.createCoreController(
  "api::order.order",
  ({ strapi }) => ({
    async checkout(ctx) {
      try {
        const body = ctx.request.body as CheckoutBody;
        const { items, address, customer, userId } = body;

        let itemsTotal = 0;
        const shippingCost = 200;
        const orderItems = [];

        if (!items || items.length === 0) {
          return ctx.badRequest("Cart is empty");
        }

        if (!customer?.name || !customer?.phone || !customer?.email) {
          return ctx.badRequest("Customer information is required");
        }

        const productIds = items.map((item) => item.productId);
        const products = await strapi.db
          .query("api::product.product")
          .findMany({
            where: {
              id: {
                $in: productIds,
              },
            },
            populate: ["cover"],
          });

        // 2. Calculate total from DB
        for (const orderItem of items) {
          const product = products.find(
            (item) => item.id === orderItem.productId
          );
          if (!product)
            return ctx.badRequest(`Product not found: ${orderItem.productId}`);
          if (product.stock < orderItem.quantity)
            return ctx.badRequest(`Not enough stock for ${product.title}`);
          if (orderItem.quantity <= 0)
            return ctx.badRequest(`Invalid quantity for ${product.title}`);

          if (!product) {
            return ctx.badRequest(`Product not found: ${orderItem.productId}`);
          }

          const price = product.price;
          const discountPercentage = product.discountPercentage || 0;
          const discountAmount = price * (discountPercentage / 100);
          const finalPrice = (price - discountAmount) * orderItem.quantity;

          itemsTotal += finalPrice;

          orderItems.push({
            price,
            productId: product.id,
            title: product.title,
            discountPercentage,
            quantity: orderItem.quantity,
            total: finalPrice,
            cover: (product as any)?.cover,
          });
        }

        // 4. Create Order
        const order = await strapi.entityService.create("api::order.order", {
          data: {
            shippingCost,
            address,
            userId: userId,
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
            total: itemsTotal + shippingCost,
            orderStatus: "pending",
            items: orderItems,
          },
        });

        ctx.send({
          orderId: order.id,
        });
      } catch (error) {
        console.log(error);
        ctx.internalServerError("Checkout failed");
      }
    },
  })
);
