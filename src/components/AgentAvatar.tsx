import { useState } from 'react';
import { ASSET_PATHS } from '../lib/assets';
import type { AvatarKey } from '../types';

interface AgentAvatarProps {
  avatarKey: AvatarKey;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-8 h-8 text-xs rounded-lg',
  md: 'w-11 h-11 text-sm rounded-xl',
  lg: 'w-14 h-14 text-base rounded-xl',
};

export function AgentAvatar({ avatarKey, name, size = 'md' }: AgentAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (avatarKey === 'monogram' || failed) {
    return (
      <div
        aria-hidden="true"
        className={`${SIZE_CLASSES[size]} bg-slate-100 border border-slate-200 text-slate-700 font-semibold flex items-center justify-center shrink-0 select-none`}
      >
        {initials || 'AI'}
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} bg-slate-100 border border-slate-200 overflow-hidden shrink-0`}
    >
      <img
        src={ASSET_PATHS[avatarKey]}
        alt={`${name} emblem`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
