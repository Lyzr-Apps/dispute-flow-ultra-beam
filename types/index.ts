/**
 * TypeScript Interfaces for Credit Card Dispute Management System
 * Based on actual agent response structures from test_results
 */

// Customer Dispute Agent Response Structure
export interface CustomerDisputeResponse {
  conversation_state: 'greeting' | 'identity_verification' | 'transaction_review' | 'dispute_collection' | 'confirmation' | 'submitted'
  message: string
  transactions: Transaction[]
  dispute_details: DisputeDetails
  next_action: string
}

export interface Transaction {
  id: string
  merchant: string
  amount: number
  date: string
  description: string
  status?: string
  category?: string
}

export interface DisputeDetails {
  transaction_id?: string
  category?: 'Fraud' | 'Duplicate' | 'Unauthorized' | 'Merchandise Not Received' | 'Other'
  description?: string
  customer_name?: string
  card_last_four?: string
}

// Verdict Generation Agent Response Structure
export interface VerdictGenerationResponse {
  decision: 'Approve' | 'Deny' | 'Needs Review'
  confidence_score: number
  reasoning: string[]
  risk_indicators: string[]
  recommended_actions: string[]
  analysis_summary: string
}

// Dispute Model
export interface Dispute {
  id: string
  customer_name: string
  card_last_four: string
  transaction: Transaction
  dispute_details: DisputeDetails
  ai_verdict?: VerdictGenerationResponse
  human_verdict?: HumanVerdict
  status: 'Pending Review' | 'AI Approved' | 'AI Denied' | 'Needs Review' | 'Human Reviewed' | 'Finalized'
  created_at: string
  updated_at: string
  conversation_history?: ChatMessage[]
}

export interface HumanVerdict {
  decision: 'Approve' | 'Deny' | 'Override'
  notes: string
  reviewer_name: string
  reviewed_at: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  metadata?: {
    conversation_state?: string
    next_action?: string
  }
}
