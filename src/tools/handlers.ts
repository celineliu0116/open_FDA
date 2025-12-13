/**
 * Tool execution handlers
 */

import { fetchRecalls, fetchRecallCounts, fetchTotalCount } from '../openfda/client.js';
import { normalizeRecalls, buildStatsFromCounts } from '../openfda/transforms.js';
import type { SearchRecallsArgs, GetRecallStatsArgs, ToolName } from './schemas.js';

export interface ToolResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

/**
 * Execute search_recalls tool
 */
export async function executeSearchRecalls(args: SearchRecallsArgs): Promise<ToolResult> {
  try {
    const limit = args.limit || 30; //default to 30 if not provided
    
    const response = await fetchRecalls({
      query: args.query,
      classification: args.classification,
      limit,
    });
    console.log("RESPONSE", response);

    const normalizedRecalls = normalizeRecalls(response.results || []);

    return {
      success: true,
      data: {
        recalls: normalizedRecalls,
        total: response.meta?.results?.total || normalizedRecalls.length,
        returned: normalizedRecalls.length,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Execute get_recall_stats tool
 */
export async function executeGetRecallStats(_args: GetRecallStatsArgs): Promise<ToolResult> {
  try {
    // Fetch all statistics in parallel
    const [
      totalCount,
      classificationData,
      firmData,
      yearData,
      stateData,
    ] = await Promise.all([
      fetchTotalCount(),
      fetchRecallCounts('classification.exact'),
      fetchRecallCounts('recalling_firm.exact'),
      fetchRecallCounts('recall_initiation_date.exact'),
      fetchRecallCounts('state.exact'),
    ]);
    console.log("FIRM DATA", firmData);

    const stats = buildStatsFromCounts(
      totalCount,
      classificationData.results || [],
      firmData.results || [],
      yearData.results || [],
      stateData.results || []
    );

    return {
      success: true,
      data: stats,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Execute a tool by name
 */
export async function executeTool(
  name: ToolName,
  args: Record<string, unknown>
): Promise<ToolResult> {
  switch (name) {
    case 'search_recalls':
      return executeSearchRecalls(args as SearchRecallsArgs);
    case 'get_recall_stats':
      return executeGetRecallStats(args as GetRecallStatsArgs);
    default:
      return {
        success: false,
        error: `Unknown tool: ${name}`,
      };
  }
}

