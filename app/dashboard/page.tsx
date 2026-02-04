'use client'

/**
 * Human Agent Dashboard
 * Review disputes and finalize verdicts with AI assistance
 */

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  CreditCard,
  ArrowLeft,
  Loader2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  User,
  Calendar,
  DollarSign,
  Filter,
  TrendingUp,
} from 'lucide-react'
import type { Dispute, VerdictGenerationResponse } from '@/types'

const VERDICT_GENERATION_AGENT_ID = '69834d7c32d937ea1638a139'

// Mock disputes data with various states
const mockDisputes: Dispute[] = [
  {
    id: 'dispute_001',
    customer_name: 'John Smith',
    card_last_four: '4242',
    transaction: {
      id: 'txn_001',
      merchant: 'Amazon',
      amount: 299.99,
      date: '2026-01-15',
      description: 'Electronics purchase',
      status: 'disputed',
    },
    dispute_details: {
      transaction_id: 'txn_001',
      category: 'Fraud',
      description: 'I did not make this purchase. The delivery address is not mine.',
      customer_name: 'John Smith',
      card_last_four: '4242',
    },
    status: 'Pending Review',
    created_at: '2026-01-20T10:30:00Z',
    updated_at: '2026-01-20T10:30:00Z',
  },
  {
    id: 'dispute_002',
    customer_name: 'Sarah Johnson',
    card_last_four: '5555',
    transaction: {
      id: 'txn_002',
      merchant: 'Best Buy',
      amount: 149.99,
      date: '2026-01-18',
      description: 'Headphones purchase',
      status: 'disputed',
    },
    dispute_details: {
      transaction_id: 'txn_002',
      category: 'Duplicate',
      description: 'I was charged twice for the same item.',
      customer_name: 'Sarah Johnson',
      card_last_four: '5555',
    },
    status: 'Pending Review',
    created_at: '2026-01-22T14:15:00Z',
    updated_at: '2026-01-22T14:15:00Z',
  },
  {
    id: 'dispute_003',
    customer_name: 'Michael Chen',
    card_last_four: '9876',
    transaction: {
      id: 'txn_003',
      merchant: 'Netflix',
      amount: 15.99,
      date: '2026-01-10',
      description: 'Monthly subscription',
      status: 'disputed',
    },
    dispute_details: {
      transaction_id: 'txn_003',
      category: 'Other',
      description: 'I cancelled my subscription but was still charged.',
      customer_name: 'Michael Chen',
      card_last_four: '9876',
    },
    status: 'Pending Review',
    created_at: '2026-01-25T09:00:00Z',
    updated_at: '2026-01-25T09:00:00Z',
  },
]

export default function Dashboard() {
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [selectedDispute, setSelectedDispute] = useState<Dispute | null>(null)
  const [loadingVerdict, setLoadingVerdict] = useState(false)
  const [aiVerdict, setAiVerdict] = useState<VerdictGenerationResponse | null>(null)
  const [humanNotes, setHumanNotes] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Load disputes from localStorage and merge with mock data
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('disputes')
      const storedDisputes = stored ? JSON.parse(stored) : []
      setDisputes([...mockDisputes, ...storedDisputes])
    } else {
      setDisputes(mockDisputes)
    }
  }, [])

  // Generate AI verdict when a dispute is selected
  const generateAIVerdict = async (dispute: Dispute) => {
    setLoadingVerdict(true)
    setAiVerdict(null)

    const message = `Analyze this dispute: Customer ${dispute.customer_name} reports ${dispute.dispute_details.category} charge from ${dispute.transaction.merchant} for $${dispute.transaction.amount} on ${dispute.transaction.date}. Customer claims: "${dispute.dispute_details.description}". Category: ${dispute.dispute_details.category}.`

    try {
      const result = await callAIAgent(message, VERDICT_GENERATION_AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const verdict = result.response.result as VerdictGenerationResponse
        setAiVerdict(verdict)

        // Update dispute with AI verdict
        const updatedDisputes = disputes.map((d) =>
          d.id === dispute.id
            ? {
                ...d,
                ai_verdict: verdict,
                status: verdict.decision === 'Approve' ? 'AI Approved' : verdict.decision === 'Deny' ? 'AI Denied' : 'Needs Review',
                updated_at: new Date().toISOString(),
              }
            : d
        )
        setDisputes(updatedDisputes)
        setSelectedDispute(updatedDisputes.find((d) => d.id === dispute.id) || null)
      }
    } catch (error) {
      console.error('Error generating verdict:', error)
    } finally {
      setLoadingVerdict(false)
    }
  }

  const handleSelectDispute = (dispute: Dispute) => {
    setSelectedDispute(dispute)
    setHumanNotes('')

    // Auto-generate AI verdict if not already present
    if (!dispute.ai_verdict) {
      generateAIVerdict(dispute)
    } else {
      setAiVerdict(dispute.ai_verdict)
    }
  }

  const handleApproveAIVerdict = () => {
    if (!selectedDispute || !aiVerdict) return

    const updatedDisputes = disputes.map((d) =>
      d.id === selectedDispute.id
        ? {
            ...d,
            status: 'Finalized',
            human_verdict: {
              decision: aiVerdict.decision,
              notes: humanNotes || 'Approved AI recommendation',
              reviewer_name: 'Agent',
              reviewed_at: new Date().toISOString(),
            },
            updated_at: new Date().toISOString(),
          }
        : d
    )
    setDisputes(updatedDisputes)
    setSelectedDispute(null)
    setAiVerdict(null)
    setHumanNotes('')
  }

  const handleOverrideVerdict = (decision: 'Approve' | 'Deny') => {
    if (!selectedDispute || !humanNotes.trim()) {
      alert('Please provide notes for your override decision')
      return
    }

    const updatedDisputes = disputes.map((d) =>
      d.id === selectedDispute.id
        ? {
            ...d,
            status: 'Finalized',
            human_verdict: {
              decision,
              notes: humanNotes,
              reviewer_name: 'Agent',
              reviewed_at: new Date().toISOString(),
            },
            updated_at: new Date().toISOString(),
          }
        : d
    )
    setDisputes(updatedDisputes)
    setSelectedDispute(null)
    setAiVerdict(null)
    setHumanNotes('')
  }

  // Filter disputes
  const filteredDisputes = disputes.filter((dispute) => {
    const matchesStatus = filterStatus === 'all' || dispute.status === filterStatus
    const matchesSearch =
      searchQuery === '' ||
      dispute.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dispute.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dispute.transaction.merchant.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesStatus && matchesSearch
  })

  const getStatusBadge = (status: string) => {
    const badges = {
      'Pending Review': { color: 'bg-yellow-500', icon: Clock },
      'AI Approved': { color: 'bg-green-600', icon: CheckCircle },
      'AI Denied': { color: 'bg-red-600', icon: XCircle },
      'Needs Review': { color: 'bg-yellow-500', icon: AlertTriangle },
      'Human Reviewed': { color: 'bg-blue-600', icon: User },
      'Finalized': { color: 'bg-gray-600', icon: CheckCircle },
    }
    const badge = badges[status as keyof typeof badges] || badges['Pending Review']
    const Icon = badge.icon
    return (
      <span className={`${badge.color} text-white px-2 py-1 rounded-full text-xs uppercase flex items-center gap-1`}>
        <Icon className="w-3 h-3" />
        {status}
      </span>
    )
  }

  const getDecisionColor = (decision: string) => {
    if (decision === 'Approve') return 'text-green-600'
    if (decision === 'Deny') return 'text-red-600'
    return 'text-yellow-600'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-[#1a365d] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <CreditCard className="w-6 h-6" />
              <h1 className="text-xl font-bold">Agent Dashboard</h1>
            </div>
            <Link href="/">
              <Button variant="outline" className="bg-white text-[#1a365d] hover:bg-gray-100">
                <ArrowLeft className="w-4 h-4 mr-2" /> Customer Portal
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Disputes</p>
                  <p className="text-2xl font-bold">{disputes.length}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-[#1a365d]" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending Review</p>
                  <p className="text-2xl font-bold">{disputes.filter((d) => d.status === 'Pending Review').length}</p>
                </div>
                <Clock className="w-8 h-8 text-yellow-500" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">AI Approved</p>
                  <p className="text-2xl font-bold">{disputes.filter((d) => d.status === 'AI Approved').length}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Finalized</p>
                  <p className="text-2xl font-bold">{disputes.filter((d) => d.status === 'Finalized').length}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-gray-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Dispute Queue */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Filter className="w-5 h-5" />
                  Dispute Queue
                </CardTitle>
                <CardDescription>
                  <Input
                    placeholder="Search disputes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="mb-2"
                  />
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="all">All Status</option>
                    <option value="Pending Review">Pending Review</option>
                    <option value="AI Approved">AI Approved</option>
                    <option value="AI Denied">AI Denied</option>
                    <option value="Needs Review">Needs Review</option>
                    <option value="Finalized">Finalized</option>
                  </select>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
                {filteredDisputes.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-8">No disputes found</p>
                ) : (
                  filteredDisputes.map((dispute) => (
                    <Card
                      key={dispute.id}
                      className={`cursor-pointer hover:shadow-md transition-shadow ${
                        selectedDispute?.id === dispute.id ? 'border-2 border-[#1a365d]' : ''
                      }`}
                      onClick={() => handleSelectDispute(dispute)}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-sm">{dispute.customer_name}</p>
                            <p className="text-xs text-gray-500">Card: ****{dispute.card_last_four}</p>
                          </div>
                          <p className="font-bold text-sm">${dispute.transaction.amount.toFixed(2)}</p>
                        </div>
                        <p className="text-xs text-gray-600 mb-2">{dispute.transaction.merchant}</p>
                        <div className="flex items-center justify-between">
                          {getStatusBadge(dispute.status)}
                          <p className="text-xs text-gray-400">
                            {new Date(dispute.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Center: Dispute Detail */}
          <div className="lg:col-span-2">
            {!selectedDispute ? (
              <Card className="h-full flex items-center justify-center">
                <CardContent className="text-center py-16">
                  <AlertTriangle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">Select a dispute from the queue to view details</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {/* Dispute Details */}
                <Card>
                  <CardHeader>
                    <CardTitle>Dispute Details</CardTitle>
                    <CardDescription>Case ID: {selectedDispute.id}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-start gap-2">
                        <User className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500">Customer</p>
                          <p className="font-semibold">{selectedDispute.customer_name}</p>
                          <p className="text-sm text-gray-600">Card: ****{selectedDispute.card_last_four}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <DollarSign className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500">Transaction</p>
                          <p className="font-semibold">${selectedDispute.transaction.amount.toFixed(2)}</p>
                          <p className="text-sm text-gray-600">{selectedDispute.transaction.merchant}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500">Transaction Date</p>
                          <p className="font-semibold">{selectedDispute.transaction.date}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-5 h-5 text-gray-400 mt-0.5" />
                        <div>
                          <p className="text-xs text-gray-500">Category</p>
                          <p className="font-semibold">{selectedDispute.dispute_details.category}</p>
                        </div>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Customer Description</p>
                      <p className="text-sm bg-gray-50 p-3 rounded-md">{selectedDispute.dispute_details.description}</p>
                    </div>
                  </CardContent>
                </Card>

                {/* AI Verdict */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>AI Verdict Analysis</span>
                      {loadingVerdict && <Loader2 className="w-5 h-5 animate-spin" />}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {loadingVerdict ? (
                      <div className="text-center py-8">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-[#1a365d]" />
                        <p className="text-sm text-gray-600">Generating AI verdict...</p>
                      </div>
                    ) : aiVerdict ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Decision</p>
                            <p className={`text-2xl font-bold ${getDecisionColor(aiVerdict.decision)}`}>
                              {aiVerdict.decision}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-600">Confidence</p>
                            <p className="text-2xl font-bold text-[#1a365d]">{aiVerdict.confidence_score}%</p>
                          </div>
                        </div>

                        <div>
                          <p className="text-sm font-semibold mb-2">Analysis Summary</p>
                          <p className="text-sm bg-gray-50 p-3 rounded-md">{aiVerdict.analysis_summary}</p>
                        </div>

                        <div>
                          <p className="text-sm font-semibold mb-2">Reasoning</p>
                          <ul className="space-y-1">
                            {aiVerdict.reasoning.map((reason, idx) => (
                              <li key={idx} className="text-sm flex items-start gap-2">
                                <span className="text-[#1a365d] mt-1">•</span>
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {aiVerdict.risk_indicators.length > 0 && (
                          <div>
                            <p className="text-sm font-semibold mb-2 text-red-600">Risk Indicators</p>
                            <ul className="space-y-1">
                              {aiVerdict.risk_indicators.map((indicator, idx) => (
                                <li key={idx} className="text-sm flex items-start gap-2">
                                  <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5" />
                                  <span>{indicator}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {aiVerdict.recommended_actions.length > 0 && (
                          <div>
                            <p className="text-sm font-semibold mb-2">Recommended Actions</p>
                            <ul className="space-y-1">
                              {aiVerdict.recommended_actions.map((action, idx) => (
                                <li key={idx} className="text-sm flex items-start gap-2">
                                  <CheckCircle className="w-4 h-4 text-green-600 mt-0.5" />
                                  <span>{action}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 text-center py-8">No AI verdict available</p>
                    )}
                  </CardContent>
                </Card>

                {/* Human Verdict Panel */}
                {aiVerdict && selectedDispute.status !== 'Finalized' && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Human Review</CardTitle>
                      <CardDescription>Approve AI verdict or provide your own decision</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <label className="text-sm font-semibold mb-2 block">Reviewer Notes</label>
                        <Textarea
                          value={humanNotes}
                          onChange={(e) => setHumanNotes(e.target.value)}
                          placeholder="Add any notes or reasoning for your decision..."
                          rows={4}
                          className="w-full"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={handleApproveAIVerdict}
                          className="flex-1 bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Approve AI Verdict
                        </Button>
                        <Button
                          onClick={() => handleOverrideVerdict('Approve')}
                          variant="outline"
                          className="flex-1 border-green-600 text-green-600 hover:bg-green-50"
                        >
                          Override: Approve
                        </Button>
                        <Button
                          onClick={() => handleOverrideVerdict('Deny')}
                          variant="outline"
                          className="flex-1 border-red-600 text-red-600 hover:bg-red-50"
                        >
                          Override: Deny
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Human Verdict Display */}
                {selectedDispute.human_verdict && (
                  <Card className="border-2 border-gray-600">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-gray-600" />
                        Final Human Verdict
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Decision:</span>
                          <span className={`font-bold ${getDecisionColor(selectedDispute.human_verdict.decision)}`}>
                            {selectedDispute.human_verdict.decision}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Reviewer:</span>
                          <span className="font-semibold">{selectedDispute.human_verdict.reviewer_name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Reviewed:</span>
                          <span className="text-sm">
                            {new Date(selectedDispute.human_verdict.reviewed_at).toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Notes:</p>
                          <p className="text-sm bg-gray-50 p-3 rounded-md">{selectedDispute.human_verdict.notes}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
