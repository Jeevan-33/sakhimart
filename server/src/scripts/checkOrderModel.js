import mongoose from 'mongoose';
import Order from '../models/Order.js';

const id = () => new mongoose.Types.ObjectId();

const order = new Order({
  customer: id(),
  address: { fullName: 'Priya', phone: '9876543210', line1: '12 MG Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
  subOrders: [
    { shop: id(), shopName: 'Asha Crafts', items: [{ product: id(), name: 'Jute basket', price: 449, qty: 1 }] },
    { shop: id(), shopName: "Amma's Kitchen", items: [{ product: id(), name: 'Mango pickle', price: 199, qty: 2 }] },
  ],
});

const err = order.validateSync();
try {
  await order.validate();
  console.log('Order model OK');
} catch (err) {
  console.log('FAILED: ' + err.message);
}
console.log('total:', order.total, '(expected 847)');
console.log('sub-order 1 status:', order.subOrders[0].status);
console.log('history entries on sub-order 1:', order.subOrders[0].history.length);