// English strings of "order". English is the source of truth: hi.ts and gu.ts in this folder must give every key (their type comes from this file).

const en = {
  placed: 'Order placed',
  number: 'Order #{number}',
  placedAt: 'Placed at {time}',
  viewReceipt: 'View receipt',
  receiptTitle: 'Receipt',
  print: 'Print',
  orderMore: 'Order more',
  myOrders: 'My orders',
  progress: 'Order progress',
  payment: 'Payment',
  missing: "We couldn't find this order",
  missingBody: 'It may belong to another device, or it may have expired.',
  status: {
    pending: 'Placed',
    accepted: 'Accepted',
    preparing: 'Preparing',
    ready: 'Ready',
    completed: 'Served',
    cancelled: 'Cancelled',
  },
  statusText: {
    pending: 'Waiting for the kitchen to confirm',
    accepted: 'The kitchen has your order',
    preparing: 'The cook is making your order',
    ready: 'Your order is ready',
    completed: 'Enjoy your meal',
    cancelled: 'This order was cancelled',
  },
};

export default en;
