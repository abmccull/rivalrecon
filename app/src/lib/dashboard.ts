import { format } from 'date-fns';
import { createClient } from '@/lib/supabase/client';
import { createServerClient } from '@/lib/supabase/server';

// Determine if we're in a server component or client component
const isServer = typeof window === 'undefined';

export type Analysis = {
  id: string;
  created_at: string;
  submission_id?: string | null;
  display_name?: string | null;
  improvement_opportunities?: string[] | undefined;
  key_insights?: string[] | undefined;
  top_negatives?: string[] | undefined;
  top_positives?: string[] | undefined;
  word_map?: Record<string, number> | undefined;
  ratings_over_time?: Record<string, number> | undefined;
  ratings_over_time_old?: Record<string, number> | undefined;
  product_features?: Record<string, number> | undefined;
}; 

export interface DashboardSubmission {
  id: string;
  url: string; 
  productTitle: string;
  displayName?: string; 
  brandName: string;
  categoryName: string;
  asin: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refreshing'; 
  submissionDate: string;
  isCompetitor: boolean;
}

export interface DashboardMetrics {
  totalSubmissions: number;
  pendingSubmissions: number;
  completedSubmissions: number;
  totalCompetitorsTracked: number;
  totalReviewsAnalyzed: number;
}

// Raw DB type for submissions (internal use only)
interface RawSubmissionData {
  id: string;
  url: string | null;
  created_at: string | null;
  product_title: string | null;
  brand_name: string | null;
  category_name: string | null;
  asin: string | null;
  status: string | null;
  is_competitor_product: boolean | null;
}


export interface DashboardInsightSnippet {
  id: string; 
  analysisId: string; 
  submissionId: string; 
  date: string; 
  type: 'key' | 'positive' | 'negative' | 'opportunity'; 
  text: string; 
  displayName: string; 
  productName: string; 
}

function isDashboardSubmissionStatus(status: string): boolean {
  return ['pending', 'processing', 'completed', 'failed', 'refreshing'].includes(status);
}


export async function getRecentSubmissions(limit: number = 5): Promise<DashboardSubmission[] | string> {
  try {
    // Use the appropriate client based on environment
    const supabase = isServer ? await createServerClient() : await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      console.error('[getRecentSubmissions] User not authenticated');
      return 'User not authenticated.';
    }
    
    console.log('[getRecentSubmissions] User authenticated:', user.id);

    const { data: submissionsDataRaw } = await supabase
      .from('submissions')
      .select('id, url, created_at, product_title, brand_name, category_name, asin, status, is_competitor_product') 
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    const submissionsData: RawSubmissionData[] = Array.isArray(submissionsDataRaw ?? [])
      ? ((submissionsDataRaw ?? []) as RawSubmissionData[])
      : [];

    const { data: analysesDataRaw } = await supabase
      .from('analyses')
      .select('id, submission_id, display_name')
      .in('submission_id', submissionsData.map(sub => sub.id));
      
    interface AnalysisData {
      id: string;
      submission_id: string | null;
      display_name: string | null;
    }
    const analysesRaw = (analysesDataRaw ?? []) as Array<{
      id?: string;
      submission_id?: string | null;
      display_name?: string | null;
    }>;
    const analysesData: AnalysisData[] = Array.isArray(analysesRaw)
      ? analysesRaw.filter(
          (a): a is AnalysisData =>
            !!a && typeof a === 'object' && 'id' in a && 'submission_id' in a && 'display_name' in a
        ).map((a: { id: string; submission_id?: string | null; display_name?: string | null }) => ({
          id: a.id,
          submission_id: a.submission_id ?? null,
          display_name: a.display_name ?? null,
        }))
      : [];
    
    const displayNameMap: Record<string, string> = {};
    analysesData.forEach(analysis => {
      if (analysis.submission_id && analysis.display_name) {
        displayNameMap[analysis.submission_id] = analysis.display_name ?? '';
      }
    });
    
    const data = submissionsData;

    const formattedSubmissions: DashboardSubmission[] = data.map((submission) => ({
      id: submission.id,
      url: submission.url ?? '', 
      productTitle: submission.product_title ?? 'N/A', 
      displayName: displayNameMap[submission.id] || '', 
      brandName: submission.brand_name ?? 'N/A', 
      categoryName: submission.category_name ?? 'N/A', 
      asin: submission.asin ?? 'N/A', 
      status: isDashboardSubmissionStatus(submission.status ?? '')
        ? (submission.status as DashboardSubmission['status'])
        : 'pending', 
      submissionDate: submission.created_at ? format(new Date(submission.created_at ?? ''), 'PP') : 'No date', 
      isCompetitor: submission.is_competitor_product ?? false, 
    }));

    return formattedSubmissions;
  } catch (err) {
    return `Failed to fetch recent submissions: ${err instanceof Error ? err.message : 'An unexpected error occurred'}`;
  }
}

export async function getMonthlyUsage(): Promise<{ used: number; limit: number; renewalDate: string; isUnlimited?: boolean } | string> {
  try {
    // Use the appropriate client based on environment
    const supabase = isServer ? await createServerClient() : await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      console.error('[getMonthlyUsage] User not authenticated');
      return 'User not authenticated.';
    }
    
    console.log('[getMonthlyUsage] User authenticated:', user.id);
    
    const { count: submissionCount } = await supabase
      .from('submissions')
      .select('*', { count: 'exact', head: true})
      .eq('user_id', user.id);
      
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('*, subscription_plans!inner(*)')
      .eq('user_id', user.id)
      .maybeSingle();
    
    const used = submissionCount || 0;
    let limit = 20; 
    let isUnlimited = false;
    
    let renewalDate;
    
    if (subscription) {
      type SubscriptionPlan = { monthly_limit?: number; is_unlimited?: boolean };
      const plan = subscription.subscription_plans as SubscriptionPlan;
      if (
        plan &&
        typeof plan === 'object' &&
        'monthly_limit' in plan &&
        'is_unlimited' in plan
      ) {
        limit = plan.monthly_limit ?? 20;
        isUnlimited = plan.is_unlimited ?? false;
      }
      
      if (
        subscription.status === 'trialing' &&
        'trial_ends_at' in subscription
      ) {
        try {
          const trialEndDate = new Date(subscription.trial_ends_at as string | number);
          renewalDate = trialEndDate.toISOString().split('T')[0];
        } catch {
        }
      } else if (
        'current_period_end' in subscription
      ) {
        try {
          const periodEndDate = new Date(subscription.current_period_end as string | number);
          renewalDate = periodEndDate.toISOString().split('T')[0];
        } catch {
          const nextMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
          renewalDate = nextMonth.toISOString().split('T')[0];
        }
      } else {
        const nextMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
        renewalDate = nextMonth.toISOString().split('T')[0];
      }
    } else {
      const nextMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
      renewalDate = nextMonth.toISOString().split('T')[0];
    }
    
    return {
      used,
      limit,
      renewalDate: renewalDate || new Date().toISOString().split('T')[0], 
      isUnlimited
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred';
    return `Failed to fetch usage data: ${message}`;
  }
}

export async function getDashboardMetrics(): Promise<DashboardMetrics | string> {
  try {
    // Use the appropriate client based on environment
    const supabase = isServer ? await createServerClient() : await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      console.error('[getDashboardMetrics] User not authenticated');
      return 'User not authenticated.';
    }
    
    console.log('[getDashboardMetrics] User authenticated:', user.id);

    const { data: submissionCountsRaw } = await supabase
      .from('submissions')
      .select('id, status') 
      .eq('user_id', user.id);
    const submissionCounts = (submissionCountsRaw ?? []) as Array<{ id: string; status: string | null }>;

    let totalCompetitorsTracked = 0; // Must remain let for assignment below
    try {
      const { count } = await supabase
        .from('recurring_analyses') 
        .select('*', { count: 'exact', head: true})
        .eq('user_id', user.id);

      if (count !== null) {
        totalCompetitorsTracked = count;
      }
    } catch {
    }

    const totalSubmissions = submissionCounts?.length ?? 0;
    let pendingSubmissions = 0;
    let completedSubmissions = 0;

    if (submissionCounts) {
      submissionCounts.forEach(sub => {
        if (sub.status === 'pending' || sub.status === 'processing') {
          pendingSubmissions++;
        }
        if (sub.status === 'completed') {
          completedSubmissions++;
        }
      });
    }

    const submissionIds = submissionCounts.map(s => s.id);
    let totalReviewsAnalyzed = 0;

    if (submissionIds.length > 0) {
      try {
        const { count } = await supabase
          .from('reviews')
          .select('*', { count: 'exact', head: true })
          .in('submission_id', submissionIds);
        if (count !== null) {
          totalReviewsAnalyzed = count;
        }
      } catch {
      }
    }

    const metricsResult = {
      totalSubmissions: totalSubmissions ?? 0,
      pendingSubmissions: pendingSubmissions ?? 0,
      completedSubmissions: completedSubmissions ?? 0,
      totalCompetitorsTracked,
      totalReviewsAnalyzed,
    };

    return metricsResult;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred';
    return `Failed to fetch dashboard metrics: ${message}`;
  }
}

export async function getRecentInsights(limit: number = 5): Promise<DashboardInsightSnippet[] | string> {
  try {
    // Use the appropriate client based on environment
    const supabase = isServer ? await createServerClient() : await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      console.error('[getRecentInsights] User not authenticated');
      return 'User not authenticated.';
    }
    
    console.log('[getRecentInsights] User authenticated:', user.id);

    // Get user's submissions that are completed
    const { data: submissionsDataRaw } = await supabase
      .from('submissions')
      .select('id, product_title, created_at')
      .eq('user_id', user.id)
      .eq('status', 'completed')
      .order('created_at', { ascending: false });
    const submissionsData = (submissionsDataRaw ?? []) as Array<{
      id: string;
      product_title: string | null;
      created_at: string | null;
    }>;

    if (!submissionsData || submissionsData.length === 0) {
      return []; 
    }
    
    // Get analyses for these submissions
    const submissionIds = submissionsData.map(sub => sub.id);
    const { data: analysesDataRaw } = await supabase
      .from('analyses')
      .select('id, submission_id, display_name, created_at, key_insights, top_positives, top_negatives, improvement_opportunities')
      .in('submission_id', submissionIds)
      .order('created_at', { ascending: false });
    const analysesData = (analysesDataRaw ?? []) as Array<{
      id: string;
      submission_id: string | null;
      display_name: string | null;
      created_at: string | null;
      key_insights: string[] | null;
      top_positives: string[] | null;
      top_negatives: string[] | null;
      improvement_opportunities: string[] | null;
    }>;
      
    if (!analysesData || analysesData.length === 0) {
      return [];
    }

    // Create a map to easily look up product titles
    const productTitleMap: Record<string, string> = {};
    submissionsData.forEach(sub => {
      productTitleMap[sub.id] = sub.product_title || 'Unknown Product';
    });

    const allSnippets: DashboardInsightSnippet[] = [];
    const recentReportsCount = Math.min(analysesData.length, 5);
    const isFewReports = recentReportsCount < 5;
    
    // Track insights per analysis to enforce limit of 2 per analysis (unless few reports)
    const insightsPerAnalysis: Record<string, number> = {};
    const maxInsightsPerReport = isFewReports ? 10 : 2; // Allow more if few reports

    // Process analyses to extract insights
    analysesData.forEach(analysis => {
      if (!analysis.submission_id) return;
      
      const productTitle = productTitleMap[analysis.submission_id] || 'Unknown Product';
      const displayName = analysis.display_name || productTitle;
      const createdAt = analysis.created_at || new Date().toISOString();
      insightsPerAnalysis[analysis.id] = 0;

      // Process key insights
      if (Array.isArray(analysis.key_insights)) {
        analysis.key_insights.forEach((text, idx) => {
          if (insightsPerAnalysis[analysis.id] < maxInsightsPerReport) {
            allSnippets.push({
              id: `key-${analysis.id}-${idx}`,
              analysisId: analysis.id,
              submissionId: analysis.submission_id!,
              date: createdAt,
              type: 'key',
              text,
              displayName,
              productName: productTitle
            });
            insightsPerAnalysis[analysis.id]++;
          }
        });
      }

      // Process positive insights
      if (Array.isArray(analysis.top_positives)) {
        analysis.top_positives.forEach((text, idx) => {
          if (insightsPerAnalysis[analysis.id] < maxInsightsPerReport) {
            allSnippets.push({
              id: `positive-${analysis.id}-${idx}`,
              analysisId: analysis.id,
              submissionId: analysis.submission_id!,
              date: createdAt,
              type: 'positive',
              text,
              displayName,
              productName: productTitle
            });
            insightsPerAnalysis[analysis.id]++;
          }
        });
      }

      // Process negative insights
      if (Array.isArray(analysis.top_negatives)) {
        analysis.top_negatives.forEach((text, idx) => {
          if (insightsPerAnalysis[analysis.id] < maxInsightsPerReport) {
            allSnippets.push({
              id: `negative-${analysis.id}-${idx}`,
              analysisId: analysis.id,
              submissionId: analysis.submission_id!,
              date: createdAt,
              type: 'negative',
              text,
              displayName,
              productName: productTitle
            });
            insightsPerAnalysis[analysis.id]++;
          }
        });
      }

      // Process improvement opportunities
      if (Array.isArray(analysis.improvement_opportunities)) {
        analysis.improvement_opportunities.forEach((text, idx) => {
          if (insightsPerAnalysis[analysis.id] < maxInsightsPerReport) {
            allSnippets.push({
              id: `opportunity-${analysis.id}-${idx}`,
              analysisId: analysis.id,
              submissionId: analysis.submission_id!,
              date: createdAt,
              type: 'opportunity',
              text,
              displayName,
              productName: productTitle
            });
            insightsPerAnalysis[analysis.id]++;
          }
        });
      }
    });

    // Sort and return
    try {
      const sortedSnippets = [...allSnippets].sort((a, b) => {
        try {
          const dateA = new Date(a.date).getTime();
          const dateB = new Date(b.date).getTime();
          return dateB - dateA;
        } catch {
          return 0;
        }
      });
      let finalSnippets = sortedSnippets;
      if (limit > 0 && sortedSnippets.length > limit) {
        finalSnippets = sortedSnippets.slice(0, limit);
      }
      if (finalSnippets.length === 0 && allSnippets.length > 0) {
        finalSnippets = allSnippets;
      }
      return finalSnippets;
    } catch {
      return allSnippets;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred';
    return `Failed to fetch recent insights: ${message}`;
  }
}
