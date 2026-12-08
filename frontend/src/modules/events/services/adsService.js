import { MOCK_ADS } from '../data/ads';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const adsService = {
  /**
   * Get ad creatives filtered by page type, city, category, and desired size
   */
  async getTargetedAds({ pageType = 'events', city = 'hyderabad', category = 'all', size } = {}) {
    await delay(30);

    let candidates = MOCK_ADS.filter((ad) => {
      // Check size if specified
      if (size && ad.size !== size) {
        return false;
      }

      // Check category targeting
      const matchCategory =
        !category ||
        category === 'all' ||
        ad.targetCategories.includes('all') ||
        ad.targetCategories.includes(category.toLowerCase());

      // Check city targeting
      const matchCity =
        !city ||
        city.toLowerCase() === 'all' ||
        ad.targetCities.includes('all') ||
        ad.targetCities.includes(city.toLowerCase());

      // Check page targeting
      const matchPage =
        !pageType ||
        ad.targetPages.includes('all') ||
        ad.targetPages.includes(pageType.toLowerCase());

      return matchCategory && matchCity && matchPage;
    });

    // Fallback if no specific target match found: return general ads of that size
    if (candidates.length === 0) {
      candidates = size ? MOCK_ADS.filter((ad) => ad.size === size) : MOCK_ADS;
    }

    return candidates;
  },

  async getAdById(id) {
    await delay(20);
    return MOCK_ADS.find((ad) => ad.id === id) || null;
  }
};
