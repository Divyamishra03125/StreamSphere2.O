import React from 'react';

const PROMPTS = [
  'Hii',
  'Recommend Hindi thriller movies',
  'Best Shah Rukh Khan movies',
  'Suggest something like Drishyam',
  'Family-friendly comedy under two hours',
  'Good suspense movies with no horror',
  'Kuch acchi si thriller movie dikhao',
  'Compare Jawan and Pathaan',
];

export default function SuggestedPrompts({ onSelect }) {
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {PROMPTS.map((p) => (
        <button key={p} type="button" className="ss-btn ss-btn-sm" onClick={() => onSelect(p)}>
          {p}
        </button>
      ))}
    </div>
  );
}
