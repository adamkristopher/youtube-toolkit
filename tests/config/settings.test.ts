/**
 * Settings Tests - TDD RED Phase
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('Settings', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  describe('getSettings', () => {
    it('should load YOUTUBE_API_KEY from environment', async () => {
      // Arrange
      process.env.YOUTUBE_API_KEY = 'test-api-key-123';

      // Act
      const { getSettings } = await import('../../src/config/settings.js');
      const settings = getSettings();

      // Assert
      expect(settings.apiKey).toBe('test-api-key-123');
    });

    it('should return default maxResults of 50', async () => {
      // Arrange
      process.env.YOUTUBE_API_KEY = 'test-api-key';

      // Act
      const { getSettings } = await import('../../src/config/settings.js');
      const settings = getSettings();

      // Assert
      expect(settings.defaultMaxResults).toBe(50);
    });

    it('should allow custom maxResults from environment', async () => {
      // Arrange
      process.env.YOUTUBE_API_KEY = 'test-api-key';
      process.env.YOUTUBE_DEFAULT_MAX_RESULTS = '25';

      // Act
      const { getSettings } = await import('../../src/config/settings.js');
      const settings = getSettings();

      // Assert
      expect(settings.defaultMaxResults).toBe(25);
    });

    it('should return resultsDir path', async () => {
      // Arrange
      process.env.YOUTUBE_API_KEY = 'test-api-key';

      // Act
      const { getSettings } = await import('../../src/config/settings.js');
      const settings = getSettings();

      // Assert
      expect(settings.resultsDir).toContain('results');
    });
  });

  describe('validateSettings', () => {
    it('should return valid when API key is present', async () => {
      // Arrange
      process.env.YOUTUBE_API_KEY = 'test-api-key';

      // Act
      const { validateSettings } = await import('../../src/config/settings.js');
      const result = validateSettings();

      // Assert
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should return invalid when API key is missing', async () => {
      // Arrange - set to empty string to override dotenv
      process.env.YOUTUBE_API_KEY = '';

      // Act
      const { validateSettings } = await import('../../src/config/settings.js');
      const result = validateSettings();

      // Assert
      expect(result.valid).toBe(false);
      expect(result.errors).toContain('YOUTUBE_API_KEY is required');
    });
  });
});
