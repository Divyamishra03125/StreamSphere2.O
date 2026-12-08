import React, { useState } from 'react';
import { Send } from 'lucide-react';

export default function ChatInput({ onSend, disabled }) {
  const [value, setValue] = useState('');

  const submit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    setValue('');
    onSend(trimmed);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      style={{
        display: 'flex',
        gap: 10,
        alignItems: 'flex-end',
        paddingTop: 14,
        borderTop: '1px solid var(--border-subtle)',
      }}
    >
      <textarea
        rows={2}
        className="ss-textarea"
        placeholder="Ask in English, Hindi, or Hinglish... (Enter to send, Shift+Enter for new line)"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        aria-label="Sphere AI prompt"
      />
      <button type="submit" className="ss-btn ss-btn-primary" disabled={disabled || !value.trim()}>
        <Send size={16} /> Send
      </button>
    </form>
  );
}
