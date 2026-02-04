'use client'

/**
 * Customer Dispute Portal - Main Page
 * Conversational chat interface for customers to raise disputes
 */

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Send, Loader2, AlertCircle, CreditCard, ArrowRight } from 'lucide-react'
import type { ChatMessage, Transaction } from '@/types'

const CUSTOMER_DISPUTE_AGENT_ID = '69834d67983ed3087c5bbaf2'

export default function Home() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'Hello! I\'m here to help you with credit card disputes. How can I assist you today?',
      timestamp: new Date().toISOString(),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [sessionId] = useState(() => `session_${Date.now()}`)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = async () => {
    if (!input.trim() || loading) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date().toISOString(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)
    setError(null)

    try {
      const result = await callAIAgent(input, CUSTOMER_DISPUTE_AGENT_ID, {
        session_id: sessionId,
      })

      if (result.success && result.response.status === 'success') {
        // Parse the actual response structure
        // The agent returns: response.result.text OR response.message
        // Also check for raw_response which might contain structured data
        let messageText = ''
        let agentData: any = {}

        // Try to get message from result.text or response.message
        if (result.response.result?.text) {
          messageText = result.response.result.text
        } else if (result.response.message) {
          messageText = result.response.message
        }

        // Try to parse raw_response for structured data
        if (result.raw_response) {
          try {
            const rawData = typeof result.raw_response === 'string'
              ? JSON.parse(result.raw_response)
              : result.raw_response

            if (rawData.response) {
              // If raw_response contains the actual message
              if (typeof rawData.response === 'string') {
                messageText = rawData.response
              } else if (rawData.response.text) {
                messageText = rawData.response.text
              }
            }

            // Check for module_outputs which might contain transactions or other data
            if (rawData.module_outputs) {
              agentData = rawData.module_outputs
            }
          } catch (e) {
            console.log('Could not parse raw_response:', e)
          }
        }

        // Add assistant message
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: messageText || 'I\'m processing your request...',
          timestamp: new Date().toISOString(),
          metadata: {
            conversation_state: agentData.conversation_state,
            next_action: agentData.next_action,
          },
        }

        setMessages((prev) => [...prev, assistantMessage])

        // Update transactions if provided
        if (agentData.transactions && agentData.transactions.length > 0) {
          setTransactions(agentData.transactions)
        }

        // Check if dispute was submitted
        if (agentData.conversation_state === 'submitted' || agentData.dispute_details) {
          // Store dispute details for dashboard (in real app, this would be saved to database)
          if (typeof window !== 'undefined') {
            const disputes = JSON.parse(localStorage.getItem('disputes') || '[]')
            disputes.push({
              id: `dispute_${Date.now()}`,
              customer_name: agentData.dispute_details?.customer_name || 'Unknown',
              card_last_four: agentData.dispute_details?.card_last_four || '0000',
              transaction: transactions.find(t => t.id === agentData.dispute_details?.transaction_id) || transactions[0],
              dispute_details: agentData.dispute_details,
              status: 'Pending Review',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              conversation_history: messages,
            })
            localStorage.setItem('disputes', JSON.stringify(disputes))
          }
        }
      } else {
        setError(result.error || 'Failed to get response from agent')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleDisputeTransaction = async (transaction: Transaction) => {
    const disputeMessage = `I want to dispute the transaction: ${transaction.merchant} for $${transaction.amount} on ${transaction.date}`
    setInput(disputeMessage)

    // Wait for input to be set, then trigger send
    setTimeout(() => {
      handleSendMessage()
    }, 100)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-[#1a365d] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <CreditCard className="w-6 h-6" />
              <h1 className="text-xl font-bold">Credit Card Dispute System</h1>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" className="bg-white text-[#1a365d] hover:bg-gray-100">
                Agent Dashboard <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-[#1a365d] mb-2">Customer Dispute Portal</h2>
          <p className="text-gray-600">Have an issue with a charge? Chat with us to resolve it.</p>
        </div>

        {/* Chat Container */}
        <Card className="shadow-xl">
          <CardHeader className="bg-[#1a365d] text-white">
            <CardTitle>Dispute Assistant</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {/* Messages Area */}
            <div className="h-[500px] overflow-y-auto p-6 space-y-4 bg-gray-50">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg px-4 py-3 ${
                      message.role === 'user'
                        ? 'bg-[#1a365d] text-white'
                        : 'bg-white text-gray-800 shadow border border-gray-200'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    {message.metadata?.next_action && (
                      <p className="text-xs mt-2 opacity-75 italic">
                        {message.metadata.next_action}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {/* Transaction Cards */}
              {transactions.length > 0 && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-gray-700">Your Recent Transactions:</p>
                  {transactions.map((transaction) => (
                    <Card
                      key={transaction.id}
                      className="border-2 hover:border-[#1a365d] transition-colors cursor-pointer"
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-bold text-gray-800">{transaction.merchant}</h4>
                            <p className="text-sm text-gray-600">{transaction.description}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-lg">${transaction.amount.toFixed(2)}</p>
                            <p className="text-xs text-gray-500">{transaction.date}</p>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleDisputeTransaction(transaction)}
                          variant="outline"
                          size="sm"
                          className="w-full mt-2 border-red-600 text-red-600 hover:bg-red-50"
                        >
                          Dispute This Transaction
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white text-gray-800 shadow border border-gray-200 rounded-lg px-4 py-3">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-2">
                  <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-800">Error</p>
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                  placeholder="Type your message..."
                  disabled={loading}
                  className="flex-1"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!input.trim() || loading}
                  className="bg-[#1a365d] hover:bg-[#2d4a7c]"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Help Text */}
        <div className="mt-6 text-center text-sm text-gray-600">
          <p>Our AI assistant will guide you through the dispute process step by step.</p>
          <p className="mt-1">Need human assistance? Visit the <Link href="/dashboard" className="text-[#1a365d] underline">Agent Dashboard</Link>.</p>
        </div>
      </div>
    </div>
  )
}
