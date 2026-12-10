import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, Users, MessageCircle, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortellaHeader } from './PortellaHeader';
export const CityNavigation = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return <><PortellaHeader /><nav aria-label="Navegação da cidade" className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-1 px-4 py-4 sm:px-6"><Button variant="ghost" size="sm" className="mr-auto gap-2 text-muted-foreground" onClick={() => navigate('/dashboard')}><ArrowLeft className="h-4 w-4" />Meu início</Button>{[{ label: 'Minha casa', path: '/profile', icon: UserRound }, { label: 'Amigos', path: '/explore', icon: Users }, { label: 'Comunidades', path: '/clubs', icon: Home }, { label: 'Recados', path: '/messages', icon: MessageCircle }].map(({ label, path, icon: Icon }) => <Button key={path} variant={pathname === path ? 'secondary' : 'ghost'} size="sm" className="gap-2 text-xs" onClick={() => navigate(path)}><Icon className="h-4 w-4" /><span className="hidden sm:inline">{label}</span></Button>)}</nav></>;
};
