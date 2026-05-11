import React from 'react';

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <h2 className="text-2xl font-bold font-title text-gray-400 mb-2">{title}</h2>
        <p className="text-gray-500">Cette page est en cours de construction.</p>
      </div>
    </div>
  );
}
