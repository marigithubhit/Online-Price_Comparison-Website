const axios = require('axios');

class SerpApiService {
  constructor() {
    this.apiKey = process.env.SERPAPI_KEY;
    this.baseUrl = 'https://serpapi.com/search';
    
    if (!this.apiKey) {
      console.warn('⚠️  SERPAPI_KEY not found. Search functionality will be limited.');
    }
  }

  async searchAmazon(query, options = {}) {
    if (!this.apiKey) {
      return this.getMockData('amazon', query);
    }

    try {
      const params = {
        engine: 'amazon',
        q: query,
        api_key: this.apiKey,
        amazon_domain: 'amazon.in',
        gl: 'in',
        hl: 'en',
        ...options
      };

      const response = await axios.get(this.baseUrl, { 
        params,
        timeout: 10000 
      });
      
      return this.formatAmazonResults(response.data.organic_results || []);
    } catch (error) {
      console.error('Amazon search error:', error.message);
      return this.getMockData('amazon', query);
    }
  }

  async searchFlipkart(query, options = {}) {
    if (!this.apiKey) {
      return this.getMockData('flipkart', query);
    }

    try {
      const params = {
        engine: 'google',
        q: `site:flipkart.com ${query}`,
        api_key: this.apiKey,
        gl: 'in',
        hl: 'en',
        num: 10,
        ...options
      };

      const response = await axios.get(this.baseUrl, { 
        params,
        timeout: 10000 
      });
      
      return this.formatFlipkartResults(response.data.organic_results || []);
    } catch (error) {
      console.error('Flipkart search error:', error.message);
      return this.getMockData('flipkart', query);
    }
  }

  async searchMeesho(query, options = {}) {
    if (!this.apiKey) {
      return this.getMockData('meesho', query);
    }

    try {
      const params = {
        engine: 'google',
        q: `site:meesho.com ${query}`,
        api_key: this.apiKey,
        gl: 'in',
        hl: 'en',
        num: 10,
        ...options
      };

      const response = await axios.get(this.baseUrl, { 
        params,
        timeout: 10000 
      });
      
      return this.formatMeeshoResults(response.data.organic_results || []);
    } catch (error) {
      console.error('Meesho search error:', error.message);
      return this.getMockData('meesho', query);
    }
  }

formatAmazonResults(results) {
  return results
    .map(item => {
      const price = this.extractPrice(item.price?.current || item.price || '₹0');
      if (price <= 0) return null;

      // Use the actual product URL field from response:
      const productUrl = item.link || item.product_link || '';

      // Optional: Validate URL structure (must contain '/dp/' or '/gp/')
      const isValidAmazonLink = productUrl.includes('/dp/') || productUrl.includes('/gp/');
      if (!isValidAmazonLink) {
        // Optionally fallback to search URL
        return null;  // Or skip product with invalid link
      }

      return {
        platform: 'amazon',
        title: this.cleanTitle(item.title || 'Amazon Product'),
        price,
        originalPrice: this.extractPrice(item.price?.before_discount || ''),
        discount: item.price?.discount,
        url: productUrl,
        image: item.thumbnail || '',
        rating: parseFloat(item.rating) || 0,
        reviews: parseInt(item.reviews_count?.replace(/[^\d]/g, '')) || 0,
        availability: item.availability || 'In Stock',
        seller: 'Amazon'
      };
    })
    .filter(Boolean);
}





formatFlipkartResults(results) {
  return results
    .filter(item => item.link && item.link.includes('/p/'))
    .map(item => {
      const priceMatch = item.snippet?.match(/₹[\d,]+/);
      const price = priceMatch ? this.extractPrices(priceMatch[0]) : 0;
      if (price <= 0) return null;

      return {
        platform: 'flipkart',
        title: this.cleanTitle(item.title || 'Flipkart Product'),
        price,
        originalPrice: 0,
        url: item.link || '',
        image: item.thumbnail || item.rich_snippet?.top?.image || '',
        rating: 0,
        reviews: 0,
        availability: 'Check Availability',
        seller: 'Flipkart'
      };
    })
    .filter(Boolean);
}



formatMeeshoResults(results) {
  return results
    .filter(item => item.link && item.link.includes('/p/'))
    .map(item => {
      const priceMatch = item.snippet?.match(/₹[\d,]+/);
      const price = priceMatch ? this.extractPrices(priceMatch[0]) : 0;
      if (price <= 0) return null;

      return {
        platform: 'meesho',
        title: this.cleanTitle(item.title || 'Meesho Product'),
        price,
        originalPrice: 0,
        url: item.link || '',
        image: item.thumbnail || item.rich_snippet?.top?.image || '',
        rating: 0,
        reviews: 0,
        availability: 'Check Availability',
        seller: 'Meesho'
      };
    })
    .filter(Boolean);
}



  cleanTitle(title) {
    // Remove extra whitespace and clean up title
    return title
      .replace(/\s+/g, ' ')
      .replace(/[|•·]/g, '-')
      .trim()
      .substring(0, 150);
  }

extractPrices(priceString) {
  if (!priceString) return [];

  const cleaned = priceString.toString().replace(/[^\d,₹]/g, '');
  const matches = cleaned.match(/₹[\d,]+/g);

  if (!matches) return [];

  return matches.map(str => parseInt(str.replace(/[₹,]/g, ''), 10));
}



  getMockData(platform, query) {
    // Mock data for testing when API key is not available
    const baseProducts = [
      {
        title: `${query} - Premium Quality`,
        basePrice: Math.floor(Math.random() * 10000) + 1000
      },
      {
        title: `${query} - Best Seller`,
        basePrice: Math.floor(Math.random() * 8000) + 500
      },
      {
        title: `${query} - Latest Model`,
        basePrice: Math.floor(Math.random() * 15000) + 2000
      }
    ];

    return baseProducts.map((product, index) => ({
      platform,
      title: product.title,
      price: product.basePrice + (platform === 'amazon' ? 0 : 
             platform === 'flipkart' ? 100 : -200),
      originalPrice: product.basePrice + 500,
      discount: '10% off',
      url: `https://${platform}.com/product/${index}`,
      image: `https://via.placeholder.com/200x200?text=${platform}`,
      rating: (Math.random() * 2 + 3).toFixed(1),
      reviews: Math.floor(Math.random() * 1000) + 100,
      availability: 'In Stock',
      seller: platform.charAt(0).toUpperCase() + platform.slice(1)
    }));
  }

  async searchAllPlatforms(query, options = {}) {
    console.log(`🔍 Searching for: "${query}" across all platforms`);
    
    try {
      const searchPromises = [
        this.searchAmazon(query, options),
        this.searchFlipkart(query, options),
        this.searchMeesho(query, options)
      ];

      const results = await Promise.allSettled(searchPromises);
      
      const allResults = results.reduce((acc, result) => {
        if (result.status === 'fulfilled' && Array.isArray(result.value)) {
          return acc.concat(result.value);
        }
        return acc;
      }, []);

      console.log(`✅ Found ${allResults.length} products across all platforms`);
      return allResults;
      
    } catch (error) {
      console.error('Error searching all platforms:', error);
      return [];
    }
  }

  // Method to get trending searches (mock implementation)
  getTrendingSearches() {
    return [
      'iPhone 15', 'Samsung Galaxy S24', 'MacBook Air', 
      'Nike Shoes', 'Sony Headphones', 'Canon Camera',
      'iPad Pro', 'Gaming Laptop', 'Smartwatch', 'Bluetooth Speaker'
    ];
  }
}

module.exports = new SerpApiService();