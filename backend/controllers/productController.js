const Product = require('../models/Product');
const { PRODUCT_CATEGORIES } = require('../models/Product');
const { ECO_SCORE_RUBRIC, getEcoGrade } = require('../utils/ecoScore');

/**
 * @desc    Get all products with search, category, price, ecoScore filtering and sorting
 * @route   GET /api/products
 * @access  Public
 */
const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      minEcoScore,
      featured,
      inStock,
      sort,
    } = req.query;

    const filter = {};

    // Keyword search across name, description, material, and ecoBadge
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { name: regex },
        { description: regex },
        { material: regex },
        { ecoBadge: regex },
        { category: regex },
      ];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== '') {
        filter.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        filter.price.$lte = Number(maxPrice);
      }
    }

    if (minEcoScore !== undefined && minEcoScore !== '') {
      filter.ecoScore = { $gte: Number(minEcoScore) };
    }

    if (featured === 'true') {
      filter.featured = true;
    }

    if (inStock === 'true') {
      filter.stock = { $gt: 0 };
    }

    // Determine sort order
    let sortOption = { createdAt: -1 };
    switch (sort) {
      case 'price_asc':
        sortOption = { price: 1 };
        break;
      case 'price_desc':
        sortOption = { price: -1 };
        break;
      case 'eco_desc':
        sortOption = { ecoScore: -1 };
        break;
      case 'rating_desc':
        sortOption = { rating: -1 };
        break;
      case 'name_asc':
        sortOption = { name: 1 };
        break;
      default:
        sortOption = { featured: -1, createdAt: -1 };
        break;
    }

    const products = await Product.find(filter).sort(sortOption);

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get distinct categories with product counts
 * @route   GET /api/products/categories
 * @access  Public
 */
const getCategories = async (req, res, next) => {
  try {
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    counts.forEach((entry) => {
      countMap[entry._id] = entry.count;
    });

    const categories = PRODUCT_CATEGORIES.map((name) => ({
      name,
      count: countMap[name] || 0,
    }));

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Compare two or more products side-by-side with Eco Score breakdown
 * @route   GET /api/products/compare?ids=id1,id2,id3
 * @access  Public
 */
const compareProducts = async (req, res, next) => {
  try {
    const { ids } = req.query;

    if (!ids || !ids.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least 2 product IDs using ?ids=id1,id2',
      });
    }

    const idList = ids
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);

    if (idList.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least 2 products to compare.',
      });
    }

    if (idList.length > 4) {
      return res.status(400).json({
        success: false,
        message: 'You can compare up to 4 products at a time.',
      });
    }

    const products = await Product.find({ _id: { $in: idList } });

    if (products.length < 2) {
      return res.status(404).json({
        success: false,
        message: 'Could not find enough matching products to compare.',
      });
    }

    // Preserve the order requested by the client and attach eco grade labels
    const productMap = new Map(products.map((p) => [p._id.toString(), p]));
    const orderedProducts = idList
      .map((id) => productMap.get(id))
      .filter(Boolean)
      .map((product) => ({
        ...product.toObject(),
        ecoGrade: getEcoGrade(product.ecoScore),
      }));

    // Highlight best Eco Score and lowest price among compared products
    const highestEcoScore = Math.max(...orderedProducts.map((p) => p.ecoScore));
    const lowestPrice = Math.min(...orderedProducts.map((p) => p.price));

    return res.status(200).json({
      success: true,
      data: {
        products: orderedProducts,
        highlights: {
          highestEcoScore,
          lowestPrice,
        },
        rubric: ECO_SCORE_RUBRIC,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Return documented Eco Score rubric
 * @route   GET /api/products/eco-rubric
 * @access  Public
 */
const getEcoRubric = (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      totalMaxScore: 100,
      rubric: ECO_SCORE_RUBRIC,
    },
  });
};

/**
 * @desc    Get single product by ID
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        ...product.toObject(),
        ecoGrade: getEcoGrade(product.ecoScore),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new product (Admin only)
 * @route   POST /api/products
 * @access  Private/Admin
 */
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      category,
      image,
      stock,
      rating,
      numReviews,
      featured,
      ecoBadge,
      material,
      reusability,
      packagingType,
      sustainabilityCharacteristics,
      materialScore,
      reusabilityScore,
      packagingScore,
      lifecycleScore,
    } = req.body;

    if (!name || !description || price === undefined || !category || !image || !material || !reusability || !packagingType) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required product and sustainability fields.',
      });
    }

    const characteristicsArray = Array.isArray(sustainabilityCharacteristics)
      ? sustainabilityCharacteristics
      : typeof sustainabilityCharacteristics === 'string'
      ? sustainabilityCharacteristics
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : [];

    const product = await Product.create({
      name,
      description,
      price: Number(price),
      category,
      image,
      stock: Number(stock ?? 0),
      rating: rating !== undefined ? Number(rating) : 4.5,
      numReviews: numReviews !== undefined ? Number(numReviews) : 0,
      featured: Boolean(featured),
      ecoBadge: ecoBadge || 'Eco-Friendly',
      material,
      reusability,
      packagingType,
      sustainabilityCharacteristics: characteristicsArray,
      materialScore: materialScore !== undefined ? Number(materialScore) : 22,
      reusabilityScore: reusabilityScore !== undefined ? Number(reusabilityScore) : 22,
      packagingScore: packagingScore !== undefined ? Number(packagingScore) : 16,
      lifecycleScore: lifecycleScore !== undefined ? Number(lifecycleScore) : 16,
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an existing product (Admin only)
 * @route   PUT /api/products/:id
 * @access  Private/Admin
 */
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const updatableFields = [
      'name',
      'description',
      'price',
      'category',
      'image',
      'stock',
      'rating',
      'numReviews',
      'featured',
      'ecoBadge',
      'material',
      'reusability',
      'packagingType',
      'materialScore',
      'reusabilityScore',
      'packagingScore',
      'lifecycleScore',
    ];

    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    });

    if (req.body.sustainabilityCharacteristics !== undefined) {
      product.sustainabilityCharacteristics = Array.isArray(req.body.sustainabilityCharacteristics)
        ? req.body.sustainabilityCharacteristics
        : typeof req.body.sustainabilityCharacteristics === 'string'
        ? req.body.sustainabilityCharacteristics
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean)
        : [];
    }

    // Calling .save() triggers pre('save') to recompute ecoScore automatically
    const updatedProduct = await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      data: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a product (Admin only)
 * @route   DELETE /api/products/:id
 * @access  Private/Admin
 */
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getCategories,
  compareProducts,
  getEcoRubric,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
