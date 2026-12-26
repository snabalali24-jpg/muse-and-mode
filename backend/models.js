const { Schema, model } = require('mongoose');
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
}, { timestamps: true }));
const Product = model('Product', new Schema({
  title: { type: String, required: true },
  brand: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true, min: 1 },
  stock: { type: Number, required: true, min: 0 },
  image: { type: String, default: '' },
  description: { type: String, default: '' },
  fabric: { type: String, default: '' },
}, { timestamps: true }));
const Cart = model('Cart', new Schema({
  user: { ...ref('User'), unique: true },
  items: [{ _id: false, product: ref('Product'), size: String, qty: { type: Number, min: 1 } }],
}));
const Order = model('Order', new Schema({
  user: ref('User'),
  items: [{ _id: false, product: ref('Product'), title: String, size: String, price: Number, qty: Number }],
  total: Number,
  payment: { type: String, enum: ['COD', 'Advance'], default: 'COD' },
  transactionId: { type: String, default: '' },
  paymentStatus: { type: String, enum: ['Unpaid', 'Paid'], default: 'Unpaid' },
  address: { type: String, required: true },
  idempotencyKey: String,
  status: { type: String, enum: ['Pending', 'Shipped', 'Delivered', 'Cancelled'], default: 'Pending' },
}, { timestamps: true }).index({ user: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }));
const reviewSchema = new Schema({
  product: ref('Product'),
  user: ref('User'),
  name: String,
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, maxlength: 500 },
}, { timestamps: true });
reviewSchema.index({ product: 1, user: 1 }, { unique: true });
const Review = model('Review', reviewSchema);
module.exports = { User, Product, Cart, Order, Review };
