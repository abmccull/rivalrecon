/**
 * Type declarations for the Analysis module.
 * The runtime module is src/lib/analysis.ts.
 */

declare module '@/lib/analysis' {
  export interface Analysis {
    id: string;
    title?: string;
    submission_id?: string;
    display_name?: string;
    product_title?: string;
    product_name?: string;
    brand_name?: string;
    category_name?: string;
    category?: string;
    product_url?: string;
    is_competitor_product?: boolean;
    review_count?: number;
    average_rating?: number;
    overall_rating?: number;
    rating_distribution?: Record<string, number> | string;
    rating_distribution_percentages?: Record<string, number> | string;
    sentiment_score?: number;
    sentiment_positive_score?: number;
    sentiment_negative_score?: number;
    sentiment_neutral_score?: number;
    top_positives?: string[];
    top_negatives?: string[];
    competitive_insights?: string[] | string;
    opportunities?: string[] | string;
    improvement_opportunities?: string[];
    key_insights?: string[];
    key_themes?: string[] | string;
    themes?: string[];
    trending?: string | Record<string, unknown>;
    word_map?: Record<string, number>;
    ratings_over_time?: Record<string, number>;
    ratings_over_time_old?: Record<string, number>;
    product_features?: Record<string, number>;
    category_rank?: number;
    total_in_category?: number;
    competitors?: unknown[];
    created_at?: string;
    updated_at?: string;
    user_id?: string;
    status?: 'pending' | 'processing' | 'completed' | 'failed' | string;
  }
}
