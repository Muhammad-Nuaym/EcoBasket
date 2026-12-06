const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Subscriber = require('../models/Subscriber');
const { seedDatabase, sampleProducts } = require('../seed/seedData');

describe('Non-destructive seed script', () => {
  it('inserts missing records without calling deleteMany and skips existing records on re-run', async () => {
    const users = new Map();
    const products = new Map();
    const orders = new Map();
    const subscribers = new Map();

    const originals = {
      connect: mongoose.connect,
      userFindOne: User.findOne,
      userCreate: User.create,
      userDeleteMany: User.deleteMany,
      productFindOne: Product.findOne,
      productCreate: Product.create,
      productDeleteMany: Product.deleteMany,
      orderFindOne: Order.findOne,
      orderCreate: Order.create,
      orderDeleteMany: Order.deleteMany,
      subscriberFindOne: Subscriber.findOne,
      subscriberCreate: Subscriber.create,
      subscriberDeleteMany: Subscriber.deleteMany,
    };

    const originalMongoUri = process.env.MONGO_URI;

    const failIfDeleteCalled = () => {
      throw new Error('deleteMany must never be called during safe seeding');
    };

    try {
      process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/ecobasket';
      mongoose.connect = async () => ({
        connection: { host: 'mock-atlas', name: 'ecobasket' },
      });

      User.deleteMany = failIfDeleteCalled;
      Product.deleteMany = failIfDeleteCalled;
      Order.deleteMany = failIfDeleteCalled;
      Subscriber.deleteMany = failIfDeleteCalled;

      User.findOne = async ({ email }) => users.get(email) || null;
      User.create = async (doc) => {
        const record = { _id: `user-${users.size + 1}`, ...doc };
        users.set(doc.email.toLowerCase(), record);
        return record;
      };

      Product.findOne = async ({ name }) => products.get(name) || null;
      Product.create = async (doc) => {
        const record = { _id: `prod-${products.size + 1}`, ...doc };
        products.set(doc.name, record);
        return record;
      };

      Order.findOne = async ({ orderId }) => orders.get(orderId) || null;
      Order.create = async (doc) => {
        const record = { _id: `order-${orders.size + 1}`, ...doc };
        orders.set(doc.orderId, record);
        return record;
      };

      Subscriber.findOne = async ({ email }) => subscribers.get(email) || null;
      Subscriber.create = async (doc) => {
        const record = { _id: `sub-${subscribers.size + 1}`, ...doc };
        subscribers.set(doc.email, record);
        return record;
      };

      const firstRun = await seedDatabase({ closeConnection: false });
      assert.equal(firstRun.adminCreated, true);
      assert.equal(firstRun.customerCreated, true);
      assert.equal(firstRun.productsCreated, sampleProducts.length);
      assert.equal(firstRun.ordersCreated, 2);
      assert.equal(firstRun.subscriberCreated, true);

      const secondRun = await seedDatabase({ closeConnection: false });
      assert.equal(secondRun.adminCreated, false);
      assert.equal(secondRun.customerCreated, false);
      assert.equal(secondRun.productsCreated, 0);
      assert.equal(secondRun.ordersCreated, 0);
      assert.equal(secondRun.subscriberCreated, false);
    } finally {
      process.env.MONGO_URI = originalMongoUri;
      mongoose.connect = originals.connect;
      User.findOne = originals.userFindOne;
      User.create = originals.userCreate;
      User.deleteMany = originals.userDeleteMany;
      Product.findOne = originals.productFindOne;
      Product.create = originals.productCreate;
      Product.deleteMany = originals.productDeleteMany;
      Order.findOne = originals.orderFindOne;
      Order.create = originals.orderCreate;
      Order.deleteMany = originals.orderDeleteMany;
      Subscriber.findOne = originals.subscriberFindOne;
      Subscriber.create = originals.subscriberCreate;
      Subscriber.deleteMany = originals.subscriberDeleteMany;
    }
  });
});
