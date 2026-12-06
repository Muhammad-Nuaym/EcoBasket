const crypto = require('crypto');
const Order = require('../models/Order');
const { ORDER_STATUSES, PAYMENT_STATUSES } = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');

/**
 * Generates a unique, human-readable order ID like ECO-2026-A3F9B2
 */
const generateOrderId = () => {
  const year = new Date().getFullYear();
  const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ECO-${year}-${randomCode}`;
};

/**
 * @desc    Place a new Cash on Delivery (COD) order
 * @route   POST /api/orders
 * @access  Private
 */
const createOrder = async (req, res, next) => {
  try {
    const { shippingAddress, paymentMethod, items: bodyItems } = req.body;

    // Enforce Cash on Delivery (COD) as the only accepted payment method
    if (paymentMethod !== undefined && String(paymentMethod).trim().toUpperCase() !== 'COD') {
      return res.status(400).json({
        success: false,
        message: 'Unsupported payment method. Cash on Delivery (COD) is the only supported payment method.',
      });
    }

    // Validate shipping address fields
    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.addressLine ||
      !shippingAddress.city ||
      !shippingAddress.state ||
      !shippingAddress.postalCode
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide complete delivery address details.',
      });
    }

    // Load user's saved cart or fallback to items passed in request body (if any)
    const user = await User.findById(req.user._id).populate('cart.product');

    let sourceItems = [];
    if (user.cart && user.cart.length > 0) {
      sourceItems = user.cart
        .filter((entry) => entry.product)
        .map((entry) => ({
          productId: entry.product._id,
          quantity: entry.quantity,
        }));
    } else if (Array.isArray(bodyItems) && bodyItems.length > 0) {
      sourceItems = bodyItems.map((entry) => ({
        productId: entry.productId || entry.product,
        quantity: Number(entry.quantity || 1),
      }));
    }

    if (sourceItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty. Add sustainable products before checking out.',
      });
    }

    // Verify stock and calculate authoritative server-side prices
    const orderItems = [];
    let subtotal = 0;

    for (const entry of sourceItems) {
      const product = await Product.findById(entry.productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'One of the products in your cart is no longer available.',
        });
      }

      if (!Number.isInteger(entry.quantity) || entry.quantity < 1) {
        return res.status(400).json({
          success: false,
          message: `Invalid quantity for ${product.name}.`,
        });
      }

      if (product.stock < entry.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for ${product.name}. Available: ${product.stock}.`,
        });
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: entry.quantity,
      });

      subtotal += product.price * entry.quantity;
    }

    subtotal = Number(subtotal.toFixed(2));
    // Free carbon-neutral shipping on orders ₹999+, otherwise ₹49
    const shippingCost = subtotal >= 999 ? 0 : 49;
    const totalAmount = Number((subtotal + shippingCost).toFixed(2));

    // Create the COD order with initial status 'Placed' and paymentStatus 'Pending'
    const order = await Order.create({
      orderId: generateOrderId(),
      user: req.user._id,
      items: orderItems,
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        email: (shippingAddress.email || req.user.email || '').trim(),
        phone: shippingAddress.phone.trim(),
        houseNumber: (shippingAddress.houseNumber || '').trim(),
        addressLine: shippingAddress.addressLine.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        postalCode: shippingAddress.postalCode.trim(),
        country: (shippingAddress.country || 'India').trim(),
      },
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      subtotal,
      shippingCost,
      totalAmount,
      status: 'Placed',
      statusHistory: [
        {
          status: 'Placed',
          updatedAt: new Date(),
          note: 'Order placed with Cash on Delivery (COD). Payment pending collection.',
        },
      ],
    });

    // Decrement product stock and clear persisted cart only after order creation succeeds
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity },
      });
    }

    user.cart = [];
    await user.save();

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully with Cash on Delivery (COD).',
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get logged-in customer's previous orders
 * @route   GET /api/orders/my-orders
 * @access  Private
 */
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single order details by Mongo _id or human-readable orderId
 * @route   GET /api/orders/:id
 * @access  Private (Owner or Admin)
 */
const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);

    const order = isObjectId
      ? await Order.findById(id).populate('user', 'name email')
      : await Order.findOne({ orderId: id }).populate('user', 'name email');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    // Only allow owner or admin to view
    const orderOwnerId = order.user._id ? order.user._id.toString() : order.user.toString();
    if (orderOwnerId !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this order.',
      });
    }

    return res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all orders across all customers (Admin only)
 * @route   GET /api/orders
 * @access  Private/Admin
 */
const getAllOrders = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }

    const orders = await Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order fulfillment status (Admin only)
 *          Does not automatically mark COD payment as Paid.
 * @route   PATCH /api/orders/:id/status
 * @access  Private/Admin
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${ORDER_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    order.status = status;
    order.statusHistory.push({
      status,
      updatedAt: new Date(),
      note: note || `Order status updated to ${status} by admin.`,
    });

    await order.save();

    return res.status(200).json({
      success: true,
      message: `Order ${order.orderId} updated to ${status}.`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update COD payment status after cash collection (Admin only)
 * @route   PATCH /api/orders/:id/payment-status
 * @access  Private/Admin
 */
const updateOrderPaymentStatus = async (req, res, next) => {
  try {
    const { paymentStatus, note } = req.body;

    if (!PAYMENT_STATUSES.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: `Invalid payment status. Allowed values: ${PAYMENT_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    order.paymentStatus = paymentStatus;
    order.statusHistory.push({
      status: order.status,
      updatedAt: new Date(),
      note: note || `COD payment status updated to ${paymentStatus} by admin.`,
    });

    await order.save();

    return res.status(200).json({
      success: true,
      message: `Payment status for ${order.orderId} updated to ${paymentStatus}.`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get admin dashboard summary metrics and order statistics
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalProducts,
      totalUsers,
      totalOrders,
      lowStockProducts,
      orderStatusAgg,
      revenueAgg,
      recentOrders,
    ] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments(),
      Order.countDocuments(),
      Product.find({ stock: { $lte: 10 } })
        .select('name category stock price')
        .sort({ stock: 1 })
        .limit(8),
      Order.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
      Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const statusCounts = {
      Placed: 0,
      Confirmed: 0,
      Processing: 0,
      Shipped: 0,
      Delivered: 0,
    };

    orderStatusAgg.forEach((entry) => {
      if (statusCounts[entry._id] !== undefined) {
        statusCounts[entry._id] = entry.count;
      }
    });

    const totalRevenue =
      revenueAgg.length > 0 ? Number(revenueAgg[0].totalRevenue.toFixed(2)) : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalProducts,
        totalUsers,
        totalOrders,
        totalRevenue,
        statusCounts,
        lowStockProducts,
        recentOrders,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  updateOrderPaymentStatus,
  getAdminStats,
};
