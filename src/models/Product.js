const mongoose = require('mongoose');

const priceSchema = new mongoose.Schema({
  platform: {
    type: String,
    enum: ['amazon', 'flipkart', 'meesho'],
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  originalPrice: {
    type: Number,
    min: 0
  },
  discount: String,
  url: {
    type: String,
    trim: true
  },
  image: {
    type: String,
    trim: true
  },
  rating: {
    type: Number,
    min: 0,
    max: 5
  },
  reviews: {
    type: Number,
    min: 0
  },
  availability: {
    type: String,
    default: 'In Stock'
  },
  seller: String,
  shipping: String
});

const productSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Product title is required'],
    trim: true,
    maxlength: [500, 'Title cannot exceed 500 characters']
  },
  prices: [priceSchema],
  lowestPrice: {
    type: Number,
    min: 0
  },
  lowestPricePlatform: {
    type: String,
    enum: ['amazon', 'flipkart', 'meesho']
  },
  category: {
    type: String,
    trim: true
  },
  searchKeyword: {
    type: String,
    required: true,
    trim: true,
    lowercase: true
  },
  description: String,
  specifications: [String],
  images: [String],
  brand: String,
  model: String,
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  cacheExpiry: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
  },
  searchCount: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Indexes for better performance
productSchema.index({ searchKeyword: 'text', title: 'text' });
productSchema.index({ searchKeyword: 1, createdAt: -1 });
productSchema.index({ cacheExpiry: 1 }, { expireAfterSeconds: 0 });
productSchema.index({ lowestPrice: 1 });
productSchema.index({ category: 1 });

// Pre-save middleware to calculate lowest price
productSchema.pre('save', function(next) {
  if (this.prices && this.prices.length > 0) {
    const validPrices = this.prices.filter(p => p.price > 0);
    
    if (validPrices.length > 0) {
      const lowest = validPrices.reduce((min, current) => 
        current.price < min.price ? current : min
      );
      
      this.lowestPrice = lowest.price;
      this.lowestPricePlatform = lowest.platform;
    }
  }
  next();
});

// Method to check if cache is expired
productSchema.methods.isCacheExpired = function() {
  return new Date() > this.cacheExpiry;
};

// Method to update cache expiry
productSchema.methods.refreshCache = function() {
  this.cacheExpiry = new Date(Date.now() + 30 * 60 * 1000);
  this.lastUpdated = new Date();
  this.searchCount += 1;
};

// Static method to find similar products
productSchema.statics.findSimilar = function(title, excludeId = null) {
  const query = {
    $text: { $search: title },
    ...(excludeId && { _id: { $ne: excludeId } })
  };
  
  return this.find(query)
    .sort({ score: { $meta: 'textScore' } })
    .limit(5);
};

module.exports = mongoose.model('Product', productSchema);