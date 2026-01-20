import { readFileSync, existsSync } from 'fs';
import { dirname, join, extname } from 'path';
import { SourceMapData } from './types';

export class SourceMapReader {
  /**
   * Read source map from a .js.map file adjacent to the .js file
   */
  static readFromMapFile(jsFilePath: string): SourceMapData | null {
    try {
      const mapFilePath = jsFilePath + '.map';
      if (!existsSync(mapFilePath)) {
        return null;
      }

      const mapContent = readFileSync(mapFilePath, 'utf-8');
      return JSON.parse(mapContent) as SourceMapData;
    } catch (error) {
      return null;
    }
  }

  /**
   * Extract source map URL from sourceMappingURL comment at the end of a JS file
   */
  static extractSourceMapUrl(jsContent: string): string | null {
    const lines = jsContent.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (line.startsWith('//# sourceMappingURL=')) {
        return line.substring('//# sourceMappingURL='.length);
      }
    }
    return null;
  }

  /**
   * Read source map from a sourceMappingURL comment
   */
  static readFromSourceMappingUrl(jsFilePath: string, jsContent: string): SourceMapData | null {
    try {
      const sourceMapUrl = this.extractSourceMapUrl(jsContent);
      if (!sourceMapUrl) {
        return null;
      }

      // Handle both relative and absolute URLs
      let mapFilePath: string;
      if (sourceMapUrl.startsWith('/')) {
        // Absolute path
        mapFilePath = sourceMapUrl;
      } else {
        // Relative path
        mapFilePath = join(dirname(jsFilePath), sourceMapUrl);
      }

      if (!existsSync(mapFilePath)) {
        return null;
      }

      const mapContent = readFileSync(mapFilePath, 'utf-8');
      return JSON.parse(mapContent) as SourceMapData;
    } catch (error) {
      return null;
    }
  }

  /**
   * Get source map for a JavaScript file
   * First tries .js.map file, then sourceMappingURL comment
   */
  static getSourceMap(jsFilePath: string, jsContent: string): SourceMapData | null {
    // Try .js.map file first
    let sourceMap = this.readFromMapFile(jsFilePath);

    // If not found, try sourceMappingURL comment
    if (!sourceMap) {
      sourceMap = this.readFromSourceMappingUrl(jsFilePath, jsContent);
    }

    return sourceMap;
  }

  /**
   * Check if a file should be instrumented based on the requirements
   * Include files from src directory (compiled TypeScript), exclude node_modules, dist, and test files
   */
  static shouldInstrument(filePath: string): boolean {
    // Normalize path separators
    const normalizedPath = filePath.replace(/\\/g, '/');

    // Exclude node_modules
    if (normalizedPath.includes('/node_modules/')) {
      return false;
    }

    // Exclude dist directory (but allow demo/dist for testing)
    if (normalizedPath.includes('/dist/') && !normalizedPath.includes('/demo/dist/')) {
      return false;
    }

    // Only include .js files (compiled TypeScript)
    if (extname(filePath) !== '.js') {
      return false;
    }

    // Exclude test files (though they should be in dist anyway)
    if (normalizedPath.includes('.spec.js') || normalizedPath.includes('.test.js')) {
      return false;
    }

    // Only include files that look like they came from src/ or demo/
    return (
      normalizedPath.includes('/src/') ||
      normalizedPath.startsWith('src/') ||
      normalizedPath.includes('/demo/') ||
      normalizedPath.startsWith('demo/')
    );
  }
}
