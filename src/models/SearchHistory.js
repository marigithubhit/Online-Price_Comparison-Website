const mongoose = require('mongoose');

const searchHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  searchQuery: {
    type: String,
    required: [true, 'Search query is required'],
    trim: true,
    maxlength: [200, 'Search query cannot exceed 200 characters']
  },
  resultsCount: {
    type: Number,
    default: 0,
    min: 0
  },
  searchedAt: {
    type: Date,
    default: Date.now
  },
  filters: {
    platform: String,
    minPrice: Number,
    maxPrice: Number,
    category: String,
    sortBy: String
  },
  clickedProducts: [{
    productId: String,
    platform: String,
    clickedAt: {
      type: Date,
      default: Date.now
    }
  }],
  sessionId: String, // For anonymous tracking
  userAgent: String,
  ipAddress: String
}, {
  timestamps: true
});

// Indexes for better performance
searchHistorySchema.index({ userId: 1, searchedAt: -1 });
searchHistorySchema.index({ searchQuery: 'text' });
searchHistorySchema.index({ sessionId: 1 });
searchHistorySchema.index({ 
  createdAt: 1 
}, { 
  expireAfterSeconds: 365 * 24 * 60 * 60 // Auto-delete after 1 year
});

// Static method to get popular searches
searchHistorySchema.statics.getPopularSearches = function(limit = 10) {
  return this.aggregate([
    {
      $group: {
        _id: '$searchQuery',
        count: { $sum: 1 },
        lastSearched: { $max: '$searchedAt' }
      }
    },
    { $sort: { count: -1, lastSearched: -1 } },
    { $limit: limit },
    {
      $project: {
        query: '$_id',
        count: 1,
        lastSearched: 1,
        _id: 0
      }
    }
  ]);
};

// Static method to get user's recent searches
searchHistorySchema.statics.getUserRecentSearches = function(userId, limit = 20) {
  return this.find({ userId })
    .sort({ searchedAt: -1 })
    .limit(limit)
    .select('searchQuery resultsCount searchedAt filters');
};

// Method to track product click
searchHistorySchema.methods.trackProductClick = function(productId, platform) {
  this.clickedProducts.push({
    productId,
    platform,
    clickedAt: new Date()
  });
  return this.save();
};

module.exports = mongoose.model('SearchHistory', searchHistorySchema);