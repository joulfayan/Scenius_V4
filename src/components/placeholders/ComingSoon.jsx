import React from 'react';

export default function ComingSoon({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center text-center h-full p-10 rounded-[var(--radii-card)] bg-[var(--surface-1)] border border-[var(--line)] shadow-[var(--shadow-card)]">
      <Icon className="w-16 h-16 text-[var(--fg-muted)] mb-4" />
      <h3 className="text-xl font-semibold text-[var(--fg)] mb-2">{title}</h3>
      <p className="text-[var(--fg-muted)] mt-2 max-w-sm">{description}</p>
      <p className="text-sm text-[var(--accent-2)] font-medium mt-6">Coming Soon</p>
    </div>
  );
}