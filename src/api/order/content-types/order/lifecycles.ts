export default {
  async beforeUpdate(event) {
    const { params } = event;
    const newStatus = params.data.orderStatus;
    const orderId = params.where.id;
    // check change status
    if (!newStatus) return;
    try {
        console.log(newStatus,orderId);
      const order = await strapi.entityService.findOne(
        "api::order.order",
        orderId,
        {
          populate: ["items"],
        }
      );

      if (newStatus === "delivered") {
        for (const orderItem of (order as any).items) {
          const product = await strapi.entityService.findOne(
            "api::product.product",
            orderItem.productId
          );

          await strapi.entityService.update(
            "api::product.product",
            orderItem.productId,
            {
              data: { stock: product.stock - orderItem.quantity },
            }
          );
        }
      }
    } catch (error) {
      console.log(error);
    }
  },
};
