class AIKeyManager {
  constructor() {
    this.keys = [];
    this.currentIndex = 0;
    this.loadKeys();
  }

  loadKeys() {
    const keysString = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
    if (!keysString || keysString === 'your_key_here') {
      this.keys = [];
      return;
    }
    
    // Split by comma and clean up whitespace
    this.keys = keysString.split(',').map(k => k.trim()).filter(k => k.length > 0);
  }

  getCurrentKey() {
    if (this.keys.length === 0) {
      throw new Error('No Gemini API keys configured. Please add GEMINI_API_KEYS to your .env file.');
    }
    return this.keys[this.currentIndex];
  }

  rotateKey() {
    if (this.keys.length <= 1) {
      console.warn('⚠️ Cannot rotate AI Key: Only 1 key is available.');
      return false;
    }

    this.currentIndex = (this.currentIndex + 1) % this.keys.length;
    console.log(`🔄 Rotated AI Key to index ${this.currentIndex}`);
    return true;
  }

  /**
   * Executes a callback function that uses the API key.
   * If the callback throws a rate limit error (429) or invalid key error (400),
   * it automatically rotates the key and retries the function.
   * @param {Function} aiFunction - Async function that takes an apiKey as an argument.
   * @param {number} maxRetries - Maximum number of keys to try before giving up completely.
   */
  async executeWithFailover(aiFunction, maxRetries = null) {
    if (this.keys.length === 0) {
      throw new Error('No Gemini API keys configured.');
    }

    const retries = maxRetries !== null ? maxRetries : this.keys.length;
    let attempts = 0;

    while (attempts < retries) {
      const apiKey = this.getCurrentKey();
      try {
        // Await the AI execution
        return await aiFunction(apiKey);
      } catch (error) {
        const errMessage = error.message ? error.message.toLowerCase() : '';
        
        // Check if the error is related to quota/rate limiting or an invalid key
        const isQuotaError = errMessage.includes('429') || errMessage.includes('quota') || errMessage.includes('too many requests');
        const isInvalidKeyError = errMessage.includes('400') || errMessage.includes('api_key_invalid') || errMessage.includes('api key not valid');

        if (isQuotaError || isInvalidKeyError) {
          console.warn(`[AI Key Manager] Key at index ${this.currentIndex} failed (${isQuotaError ? 'Quota Exceeded' : 'Invalid Key'}). Rotating...`);
          
          const rotated = this.rotateKey();
          attempts++;

          if (!rotated || attempts >= retries) {
            console.error('[AI Key Manager] Exhausted all available keys or retries.');
            throw new Error('All AI Keys have reached their quota limits or are invalid. Please check your billing or add new keys.');
          }
          
          // Wait 500ms before retrying with the new key to prevent aggressive looping
          await new Promise(resolve => setTimeout(resolve, 500));
        } else {
          // If it's a completely different error (e.g. prompt blocked, parsing error), don't rotate, just throw
          throw error;
        }
      }
    }
  }
}

// Export a singleton instance
module.exports = new AIKeyManager();
