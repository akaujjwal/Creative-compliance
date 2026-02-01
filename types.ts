export enum CheckStatus {
  PASS = 'PASS',
  FAIL = 'FAIL',
  PARTIAL = 'PARTIAL'
}

export enum Verdict {
  ACCEPT = 'ACCEPT',
  REVISE = 'REVISE',
  REJECT = 'REJECT'
}

export interface AtomicCheck {
  requirement: string;
  status: CheckStatus;
  severity: 'CRITICAL' | 'MINOR';
  observation: string;
  category: 'BRAND_RULE' | 'INSTRUCTION' | 'STRATEGY' | 'REFERENCE' | 'CONSTRAINT';
  fix?: string; // specific executable instruction for correction
}

export interface BrandFile {
  id: string;
  name: string;
  mimeType: string;
  content: string; // Base64 (for PDF) or Plain Text
  isText: boolean;
}

export interface ComplianceResult {
  briefFidelityScore: number;
  verdict: Verdict;
  summary: string;
  checks: AtomicCheck[];
  scores: {
    brandCompliance: number;
    briefCompliance: number;
    executionQuality: number;
  };
}

export interface FileData {
  file: File;
  preview: string;
  base64: string;
}