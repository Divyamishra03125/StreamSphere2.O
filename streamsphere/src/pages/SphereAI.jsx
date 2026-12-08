import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { History, MessageSquare, PlusCircle, Sparkles, Trash2 } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { useAuth } from '../hooks/useAuth';
import {
  deleteAiConversation,
  fetchAiConversation,
  fetchAiConversations,
  querySphereAI,
} from '../services/aiService';
import { isLiveModeConfigured } from '../services/api';
import SuggestedPrompts from '../components/ai/SuggestedPrompts';
import AIChat from '../components/ai/AIChat';
import TrailerPlayer from '../components/player/TrailerPlayer';

export default function SphereAI() {
  const { allContent } = useMovies();
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const liveMode = isLiveModeConfigured();

  const [messages, setMessages] = useState([]);
  const [sessionToken, setSessionToken] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trailerTarget, setTrailerTarget] = useState(null);

  const ranInitialQueryRef = useRef(false);

  const loadConversations = useCallback(async () => {
    if (!liveMode || !isAuthenticated) return;
    try {
      const list = await fetchAiConversations();
      if (Array.isArray(list)) setConversations(list);
    } catch {
      // Ignore if guest or offline
    }
  }, [liveMode, isAuthenticated]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const handleSend = useCallback(
    async (text) => {
      const trimmed = String(text || '').trim();
      if (!trimmed || loading) return;

      const userMsg = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);

      try {
        const res = await querySphereAI(trimmed, allContent, {
          user,
          sessionToken,
          limit: 8,
        });
        if (res.sessionToken) {
          setSessionToken(res.sessionToken);
        }
        const assistantMsg = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.text,
          engine: res.engine,
          intent: res.intent,
          recommendations: res.recommendations || [],
          suggestedActions: res.suggestedActions || [],
          sourcePrompt: trimmed,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        loadConversations();
      } catch {
        toast.error('Sphere AI could not process your request right now.');
      } finally {
        setLoading(false);
      }
    },
    [allContent, loading, user, sessionToken, loadConversations]
  );

  useEffect(() => {
    const q = searchParams.get('q');
    if (q && !ranInitialQueryRef.current) {
      ranInitialQueryRef.current = true;
      handleSend(q);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, handleSend]);

  const startNewChat = () => {
    setSessionToken(null);
    setMessages([]);
    toast.success('Started a fresh Sphere AI conversation');
  };

  const handleOpenConversation = async (token) => {
    try {
      setLoading(true);
      const conv = await fetchAiConversation(token, allContent);
      if (conv) {
        setSessionToken(conv.sessionToken);
        setMessages(conv.messages || []);
        setShowHistory(false);
      }
    } catch {
      toast.error('Unable to load conversation.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConversation = async (token, e) => {
    e?.stopPropagation();
    try {
      await deleteAiConversation(token);
      setConversations((prev) => prev.filter((c) => c.sessionToken !== token));
      if (sessionToken === token) {
        setSessionToken(null);
        setMessages([]);
      }
      toast.success('Conversation deleted');
    } catch {
      toast.error('Could not delete conversation.');
    }
  };

  return (
    <div className="ss-page ss-container" style={{ display: 'grid', gap: 20 }}>
      <section
        className="ss-glass-panel"
        style={{
          padding: '22px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="ss-pill" style={{ marginBottom: 8 }}>
            <Sparkles size={13} color="var(--accent-cyan)" /> Sphere AI 2.0 · Conversational Discovery
          </span>
          <h1 style={{ margin: '4px 0 6px', fontSize: 'clamp(1.4rem, 2.8vw, 2rem)' }}>
            Ask Sphere AI What to Watch
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', maxWidth: 680 }}>
            Supports natural greetings, Hinglish queries, multi-turn follow-ups, runtime &amp; actor filters,
            spoiler-free verdicts, title comparisons, and regional OTT checks — grounded strictly in our catalogue.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {liveMode && isAuthenticated && conversations.length > 0 && (
            <button
              type="button"
              className="ss-btn ss-btn-secondary ss-btn-sm"
              onClick={() => setShowHistory((v) => !v)}
            >
              <History size={14} /> History ({conversations.length})
            </button>
          )}
          <button type="button" className="ss-btn ss-btn-secondary ss-btn-sm" onClick={startNewChat}>
            <PlusCircle size={14} /> New Chat
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              className="ss-btn ss-btn-ghost ss-btn-sm"
              onClick={() => {
                setMessages([]);
                setSessionToken(null);
              }}
            >
              <Trash2 size={14} /> Clear
            </button>
          )}
        </div>
      </section>

      {showHistory && conversations.length > 0 && (
        <section className="ss-panel" style={{ display: 'grid', gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Saved Conversations</h3>
          <div style={{ display: 'grid', gap: 8 }}>
            {conversations.map((c) => (
              <div
                key={c.sessionToken}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenConversation(c.sessionToken)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleOpenConversation(c.sessionToken);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: c.sessionToken === sessionToken ? 'rgba(124, 58, 237, 0.22)' : 'var(--bg-card)',
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <MessageSquare size={14} color="var(--accent-cyan)" />
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {c.title}
                  </span>
                </span>
                <button
                  type="button"
                  className="ss-btn ss-btn-ghost ss-btn-sm"
                  aria-label="Delete saved conversation"
                  onClick={(e) => handleDeleteConversation(c.sessionToken, e)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {messages.length === 0 && (
        <section style={{ display: 'grid', gap: 10 }}>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Try asking Sphere AI:
          </span>
          <SuggestedPrompts onSelect={handleSend} />
        </section>
      )}

      <AIChat
        messages={messages}
        loading={loading}
        onSend={handleSend}
        onWatchTrailer={setTrailerTarget}
        onRetryPrompt={handleSend}
      />

      <TrailerPlayer movie={trailerTarget} onClose={() => setTrailerTarget(null)} />
    </div>
  );
}
