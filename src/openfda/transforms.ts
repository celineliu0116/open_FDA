/**
 * Data transformations for OpenFDA recall data
 */

import type { OpenFDARecall } from './client.js';

export interface NormalizedRecall {
  id: string;
  classification: string;
  productName: string;
  firmName: string;
  status: string;
  recallInitiationDate: string;
  state: string;
  city: string;
  reasonForRecall: string;
  productQuantity: string;
  distributionPattern: string;
}

export interface RecallStats {
  totalCount: number;
  byClassification: Record<string, number>;
  topFirms: Array<{ firm: string; count: number }>;
  byYear: Record<string, number>;
  byState: Record<string, number>;
}

/**
 * Normalize a single recall record
 */
export function normalizeRecall(recall: OpenFDARecall): NormalizedRecall {
  return {
    id: recall.recall_number,
    classification: recall.classification,
    productName: recall.product_description?.substring(0, 200) || 'Unknown',
    firmName: recall.recalling_firm || 'Unknown',
    status: recall.status,
    recallInitiationDate: formatDate(recall.recall_initiation_date),
    state: recall.state || 'Unknown',
    city: recall.city || 'Unknown',
    reasonForRecall: recall.reason_for_recall || 'Not specified',
    productQuantity: recall.product_quantity || 'Unknown',
    distributionPattern: recall.distribution_pattern || 'Unknown',
  };
}

/**
 * Normalize multiple recall records
 */
export function normalizeRecalls(recalls: OpenFDARecall[]): NormalizedRecall[] {
  return recalls.map(normalizeRecall);
}

/**
 * Format OpenFDA date (YYYYMMDD) to human-readable format
 */
function formatDate(dateStr: string): string {
  if (!dateStr || dateStr.length !== 8) {
    return dateStr || 'Unknown';
  }
  
  const year = dateStr.substring(0, 4);
  const month = dateStr.substring(4, 6);
  const day = dateStr.substring(6, 8);
  
  return `${year}-${month}-${day}`;
}

/**
 * Extract year from OpenFDA date format
 */
export function extractYear(dateStr: string): string {
  if (!dateStr || dateStr.length < 4) {
    return 'Unknown';
  }
  return dateStr.substring(0, 4);
}

/**
 * Build stats from count results
 */
export function buildStatsFromCounts(
  totalCount: number,
  classificationCounts: Array<{ term: string; count: number }>,
  firmCounts: Array<{ term: string; count: number }>,
  yearCounts: Array<{ term: string; count: number }>,
  stateCounts: Array<{ term: string; count: number }>
): RecallStats {
  const byClassification: Record<string, number> = {};
  for (const item of classificationCounts) {
    byClassification[item.term] = item.count;
  }

  const topFirms = firmCounts.slice(0, 10).map((item) => ({
    firm: item.term,
    count: item.count,
  }));

  const byYear: Record<string, number> = {};
  for (const item of yearCounts) {
    // Convert term to string first (API returns numbers for dates)
    const termStr = String(item.term);
    // Extract year from YYYYMMDD format (e.g., "20150903" -> "2015")
    const year = termStr.length >= 4 ? termStr.substring(0, 4) : termStr;
    byYear[year] = (byYear[year] || 0) + item.count;
  }

  const byState: Record<string, number> = {};
  for (const item of stateCounts.slice(0, 10)) {
    byState[item.term] = item.count;
  }

  return {
    totalCount,
    byClassification,
    topFirms,
    byYear,
    byState,
  };
}

