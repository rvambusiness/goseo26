
export type ToolType = 'Auditor' | 'FactChecker' | 'ZeroClick' | 'Digestibility' | 'Tracer' | 'SemanticStrategist' | 'TechnicalSEODeveloper' | 'TechnicalAuditor';
export type UserRole = 'USER' | 'ADMIN';
export type PlanTier = 'FREE' | 'PRO' | 'ENTERPRISE';

export interface KeywordAnalysis {
  keyword: string;
  intent: string;
  cluster: string;
  priority: 'High' | 'Med' | 'Low';
}

export interface Package {
  id: string;
  name: string;
  price: number;
  credits: number;
  features: string[];
  tier: PlanTier;
}

export interface User {
  id: string;
  email: string;
  password?: string; // Only for email auth
  name?: string;
  picture?: string;
  role: UserRole;
  tier: PlanTier;
  packageId?: string;
  credits: number;
  totalAudits: number;
  isVerified: boolean;
  isSuspended: boolean;
  lastLogin?: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  timestamp: string;
  isRead: boolean;
}

export interface AppSettings {
  razorpayKeyId: string;
  paypalClientId: string;
  currency: string;
  companyName: string;
}

export interface GEOAnalysisResult {
  tool: ToolType;
  score?: number;
  primaryEntity?: string;
  analysis: string;
  factDensity?: number;
  claims?: string[];
  vagueLanguage?: string[];
  answerBox?: string;
  structuralSuggestions?: string[];
  sentiment?: 'Positive' | 'Neutral' | 'Negative';
  citationGaps?: string[];
  optimizationSteps: string[];
  keyword_analysis?: KeywordAnalysis[];
  topical_authority_gap?: string;
  recommended_h2_headers?: string[];
  schemaCode?: string;
  implementationGuide?: string;
  technical_health_score?: number;
  critical_blockers?: string[];
  structure_report?: {
    heading_integrity: string;
    metadata_relevance: string;
  };
  fix_it_now?: string;
  timestamp: string;
}

export interface ToolConfig {
  id: ToolType;
  name: string;
  icon: string;
  description: string;
  tagline?: string;
  minTier: PlanTier;
}

export interface AnalysisInput {
  text: string;
  url?: string;
  region?: string;
  mode?: 'URL' | 'Text';
}
