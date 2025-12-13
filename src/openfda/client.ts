/**
 * OpenFDA Drug Enforcement (Recalls) API Client
 * Documentation: https://open.fda.gov/apis/drug/enforcement/
 */

const BASE_URL = 'https://api.fda.gov/drug/enforcement.json';

export interface OpenFDASearchParams {
  search?: string;
  limit?: number;
  skip?: number;
  count?: string;
}

export interface OpenFDARecall {
  recall_number: string;
  classification: string;
  reason_for_recall: string;
  status: string;
  product_description: string;
  recall_initiation_date: string;
  voluntary_mandated: string;
  initial_firm_notification: string;
  distribution_pattern: string;
  recalling_firm: string;
  city: string;
  state: string;
  country: string;
  product_type: string;
  event_id: string;
  termination_date?: string;
  report_date: string;
  code_info: string;
  product_quantity: string;
  center_classification_date: string;
}

export interface OpenFDAResponse {
  meta: {
    disclaimer: string;
    terms: string;
    license: string;
    last_updated: string;
    results: {
      skip: number;
      limit: number;
      total: number;
    };
  };
  results: OpenFDARecall[];
}

export interface OpenFDACountResponse {
  meta: {
    disclaimer: string;
    terms: string;
    license: string;
    last_updated: string;
  };
  results: Array<{
    term: string;
    count: number;
  }>;
}

/**
 * Build search query string for OpenFDA API
 */
function buildSearchQuery(params: {
  query?: string;
  classification?: string;
}): string {
  const conditions: string[] = [];

  if (params.query) {
    conditions.push(params.query);
  }

  if (params.classification) {
    conditions.push(`classification:"${params.classification}"`);
  }

  return conditions.join(' AND ');
}

/**
 * Fetch recalls from OpenFDA API
 */
export async function fetchRecalls(params: {
  query?: string;
  classification?: string;
  limit?: number;
  skip?: number;
}): Promise<OpenFDAResponse> {
  const searchParams = new URLSearchParams();
  
  const searchQuery = buildSearchQuery(params);
  console.log("SEARCH QUERY", searchQuery);
  if (searchQuery) {
    searchParams.set('search', searchQuery);
  }
  
  // Default sort by recall date descending (newest first)
  searchParams.set('sort', 'recall_initiation_date:desc'); 
  
  searchParams.set('limit', String(params.limit));
  
  if (params.skip) {
    searchParams.set('skip', String(params.skip));
  }

  const url = `${BASE_URL}?${searchParams.toString()}`;
  console.log("URL", url);
  
  const response = await fetch(url);
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenFDA API error: ${response.status} - ${errorText}`);
  }
  
  return response.json();
}

/**
 * Fetch count aggregations from OpenFDA API
 */
export async function fetchRecallCounts(
  countField: string,
  search?: string
): Promise<OpenFDACountResponse> {
  const searchParams = new URLSearchParams();
  
  if (search) {
    searchParams.set('search', search);
  }
  
  searchParams.set('count', countField);

  const url = `${BASE_URL}?${searchParams.toString()}`;
  
  const response = await fetch(url);
  
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenFDA API error: ${response.status} - ${errorText}`);
  }
  
  return response.json();
}

/**
 * Fetch total count of recalls
 */
export async function fetchTotalCount(search?: string): Promise<number> {
  const searchParams = new URLSearchParams();
  
  if (search) {
    searchParams.set('search', search);
  }
  
  searchParams.set('limit', '1');

  const url = `${BASE_URL}?${searchParams.toString()}`;
  
  const response = await fetch(url);
  
  if (!response.ok) {
    return 0;
  }
  
  const data: OpenFDAResponse = await response.json();
  return data.meta?.results?.total || 0;
}

