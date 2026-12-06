const Subscriber = require('../models/Subscriber');

/**
 * @desc    Subscribe an email address to the EcoBasket sustainability newsletter
 * @route   POST /api/newsletter
 * @access  Public
 */
const subscribeNewsletter = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your email address.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await Subscriber.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'You are already subscribed to EcoBasket updates.',
      });
    }

    await Subscriber.create({ email: normalizedEmail });

    return res.status(201).json({
      success: true,
      message: 'Thank you for subscribing to the EcoBasket newsletter!',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { subscribeNewsletter };
