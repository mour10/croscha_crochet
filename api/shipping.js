const { SHIPPING, FREE_SHIPPING_FROM } = require('../lib/shipping');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.status(200).json({ zones: SHIPPING, freeShippingFrom: FREE_SHIPPING_FROM });
};
