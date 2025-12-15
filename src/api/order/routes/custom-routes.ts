/**
 * order router
 */

export default {
  routes: [
    {
      method: "POST",
      path: "/orders/checkout",
      handler: "order.checkout",
      config: {
        auth: false,
      },
    },
  ],
};
