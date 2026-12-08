import React from 'react';
import { Search } from 'lucide-react';

export default function MovieSearch({ value, onChange, placeholder = 'Search title, actor, director, language, or keywords...' }) {
  return (
    <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
      <Search
        size={17}
        color="#94A3B8"
        style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
      />
      <input
        type="search"
        className="ss-input"
        style={{ paddingLeft: 40 }}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Search movies"
      />
    </div>
  );
}
