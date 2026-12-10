interface SocialAvatarProps { name: string; src?: string | null; className?: string }
export function SocialAvatar({ name, src, className = 'h-10 w-10' }: SocialAvatarProps) {
  return src ? <img src={src} alt={name} className={`social-avatar ${className}`} /> : <span aria-label={name} className={`social-avatar ${className}`}>{name.slice(0, 1).toUpperCase() || 'P'}</span>;
}
