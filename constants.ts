
import { ToolConfig, Package } from './types';

export const TOOLS: ToolConfig[] = [
  {
    id: 'Auditor',
    name: 'GEO Auditor',
    icon: 'fa-magnifying-glass-chart',
    tagline: 'Visibility Intelligence Agent',
    description: 'Deconstruct your content across the three pillars of generative citation: Entity Salience, Fact Density, and Authoritative Anchoring.',
    minTier: 'FREE'
  },
  {
    id: 'FactChecker',
    name: 'GEO Fact Check',
    icon: 'fa-shield-halved',
    tagline: 'Trust-Signal Verifier',
    description: 'Audit your claims for "Fact Density". LLMs prioritize verified data over fluff; our agent identifies vague language that triggers AI skepticism.',
    minTier: 'FREE'
  },
  {
    id: 'ZeroClick',
    name: 'Zero-Click Gen',
    icon: 'fa-bolt',
    tagline: 'Snippet Supremacy Tool',
    description: 'Engineered for Gemini & Perplexity featured snippets. We rewrite your core value proposition into high-probability answer boxes.',
    minTier: 'PRO'
  },
  {
    id: 'Digestibility',
    name: 'LLM Digestibility',
    icon: 'fa-list-check',
    tagline: 'Crawl-Stream Optimizer',
    description: 'Evaluates heading hierarchy and semantic logic flow. If an LLM cannot logically parse your structure, you will never be cited.',
    minTier: 'PRO'
  },
  {
    id: 'Tracer',
    name: 'AI Tracer',
    icon: 'fa-satellite-dish',
    tagline: 'Brand Perception Radar',
    description: 'Predicts how neural models "describe" your entity. Identifies citation gaps where your brand should be appearing but is absent.',
    minTier: 'ENTERPRISE'
  },
  {
    id: 'SemanticStrategist',
    name: 'Semantic Strategist',
    icon: 'fa-diagram-project',
    tagline: 'Topical Authority Builder',
    description: 'Map informational and commercial intents. Cluster keywords into high-authority semantic nodes.',
    minTier: 'PRO'
  },
  {
    id: 'TechnicalSEODeveloper',
    name: 'Schema Architect',
    icon: 'fa-code',
    tagline: 'JSON-LD Entity Anchor',
    description: 'Generate advanced Schema that explicitly defines sameAs links to Wikipedia and Wikidata.',
    minTier: 'PRO'
  },
  {
    id: 'TechnicalAuditor',
    name: 'Technical AI-Auditor',
    icon: 'fa-robot',
    tagline: 'Bot-First Hygiene Audit',
    description: 'Detects JS-heavy elements that block LLM agents. Ensure content is visible to headless crawlers.',
    minTier: 'PRO'
  }
];

export const PACKAGES: Package[] = [
  {
    id: 'plan_free',
    name: 'Starter',
    price: 0,
    credits: 5,
    tier: 'FREE',
    features: ['GEO Auditor Tool', 'GEO Fact-Checker', 'Basic Sentiment Analysis', 'Community Support']
  },
  {
    id: 'plan_pro',
    name: 'Pro Optimizer',
    price: 49,
    credits: 50,
    tier: 'PRO',
    features: ['All Starter Features', 'Zero-Click Generator', 'LLM-Digestibility Audit', 'Semantic Strategist', 'Schema Architect Tool', 'Technical AI-Auditor']
  },
  {
    id: 'plan_enterprise',
    name: 'Enterprise',
    price: 299,
    credits: 1000,
    tier: 'ENTERPRISE',
    features: ['All Pro Features', 'Neural AI Tracer Tool', 'Unlimited History', 'Dedicated Account Manager', 'Custom GEO Training']
  }
];
