/**
 * OpenAI Function Calling Tool Schemas
 */

import type OpenAI from 'openai';

type ChatCompletionTool = OpenAI.Chat.ChatCompletionTool;

export const TOOL_SCHEMAS: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'search_recalls',
      description: 'Search FDA drug recalls with optional filters. Returns a list of recall records with details like product name, firm name, status, and recall date.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: `
            The complete openFDA search query string. ALL search filters (excluding classification) must be included here.
            This field would be used as part of the search query for the openFDA Drug Enforcement API, 
                so you need to STRICTLY follow the openFDA syntax rules as shown below:


                Query syntax rules:

                - Single field search (note there is a colon : between the field to search, and the term to search for.):
                field:term (Search within a specific field for a term, e.g. product_description:ibuprofen)
                - Multiple conditions:
                field:term+AND+field:term (Search for records that match both terms. e.g. product_description:ibuprofen+AND+state:CA)
                - Multiple conditions with OR:
                field:term+field:term (Search for records that match either term. e.g. product_description:ibuprofen+state:CA)

                Common searchable fields:
                - address_1
                - address_2
                - center_classification_date
                - city
                - code_info
                - country
                - distribution_pattern
                - event_id
                - initial_firm_notification
                - more_code_info
                - openfda
                - product_type
                - product_code
                - product_description
                - product_quantity
                - reason_for_recall
                - recall_initiation_date
                - recall_number
                - recalling_firm
                - report_date
                - state
                - status
                - termination_date
                - voluntary_mandated
                - meta
                `
                },
          classification: {
            type: 'string',
            enum: ['Class I', 'Class II', 'Class III'],
            description: 'Filter by recall classification. Class I is most severe (dangerous/defective), Class II is less severe, Class III is least severe (unlikely to cause harm).',
          },
          limit: {
            type: 'integer',
            description: 'Maximum number of results to return. Minimum is 10, maximum is 50.',
            minimum: 10,
            maximum: 50,
          },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_recall_stats',
      description: 'Get summary statistics about FDA drug recalls including total count, breakdown by classification, top firms with most recalls, recalls by year, and recalls by state.',
      parameters: {
        type: 'object',
        properties: {},
        required: [],
      },
    },
  },
];

export type ToolName = 'search_recalls' | 'get_recall_stats';

export interface SearchRecallsArgs {
  query?: string;
  classification?: 'Class I' | 'Class II' | 'Class III';
  limit?: number;
}

export interface GetRecallStatsArgs {
  // No arguments needed
}

