class CacheService {
  constructor() {
    this.cache = new Map();
  }

  /**
   * Get value from cache. If expired, deletes it and returns null.
   */
  get(key) {
    if (!this.cache.has(key)) return null;

    const entry = this.cache.get(key);
    const now = Date.now();

    if (entry.expiresAt && now > entry.expiresAt) {
      this.cache.delete(key);
      console.log(`Cache EXPIRED for key: ${key}`);
      return null;
    }

    return entry.value;
  }

  /**
   * Set value in cache with a TTL (Time To Live) in seconds.
   */
  set(key, value, ttlSeconds = 3600) {
    const expiresAt = ttlSeconds ? Date.now() + (ttlSeconds * 1000) : null;
    this.cache.set(key, {
      value,
      expiresAt
    });
    console.log(`Cache SET for key: ${key} (TTL: ${ttlSeconds}s)`);
    return value;
  }

  /**
   * Delete a key from the cache.
   */
  delete(key) {
    return this.cache.delete(key);
  }

  /**
   * Clear the entire cache.
   */
  clear() {
    this.cache.clear();
    console.log('Cache CLEARED completely.');
  }
}

module.exports = new CacheService();
