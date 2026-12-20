import React from 'react';

const AVATAR_PALETTES = [
  { bg: '#143D32', text: '#FAF6F0' },
  { bg: '#C83E3B', text: '#FAF6F0' },
  { bg: '#B97E1F', text: '#FAF6F0' },
  { bg: '#2C497F', text: '#FAF6F0' },
  { bg: '#7A3E65', text: '#FAF6F0' },
  { bg: '#2F6F5E', text: '#FAF6F0' },
  { bg: '#A64B2A', text: '#FAF6F0' },
  { bg: '#4E5D42', text: '#FAF6F0' },
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return h;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface AvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({ name, size = 'md', className = '' }) => {
  const palette = AVATAR_PALETTES[hashName(name) % AVATAR_PALETTES.length];
  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-14 h-14 text-lg'
        : 'w-10 h-10 text-sm';

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-bold shrink-0 shadow-sm ${className}`}
      style={{ backgroundColor: palette.bg, color: palette.text }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
};
