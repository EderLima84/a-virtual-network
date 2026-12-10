import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Home, Users, MessageCircle, Settings, LogOut, Sun, Moon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { NotificationBell } from '@/components/NotificationBell';

export function PortellaHeader() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState('');
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'));
  const links = [{ label: 'Início', path: '/dashboard', icon: Home }, { label: 'Comunidades', path: '/clubs', icon: Users }, { label: 'Recados', path: '/messages', icon: MessageCircle }];
  const go = (path: string) => navigate(user ? path : '/auth');
  return <header className="sticky top-0 z-40 border-b bg-card">
    <div className="mx-auto flex h-[76px] max-w-[1312px] items-center gap-8 px-6 sm:px-8">
      <Link to="/" aria-label="Portella, início" className="portella-wordmark shrink-0">portella<span className="text-accent">.</span></Link>
      <nav aria-label="Navegação principal" className="hidden h-full items-center gap-5 md:flex">
        {links.map(({ label, path, icon: Icon }) => <Button key={path} variant="ghost" onClick={() => go(path)} className={`relative h-full rounded-none px-1 text-[13px] ${location.pathname === path || (path === '/dashboard' && location.pathname === '/') ? 'text-primary after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[3px] after:bg-primary' : 'text-muted-foreground'}`}><Icon className="mr-2 h-4 w-4" />{label}</Button>)}
      </nav>
      <form className="ml-auto hidden w-[240px] items-center gap-2 rounded-md bg-muted px-3 lg:flex" onSubmit={e => { e.preventDefault(); navigate(user ? `/explore?q=${encodeURIComponent(search)}` : '/auth'); }}>
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" /><input aria-label="Pesquisar no Portella" placeholder="Encontre sua turma..." value={search} onChange={e => setSearch(e.target.value)} className="h-9 min-w-0 flex-1 bg-transparent text-xs outline-none" />
      </form>
      <div className="ml-auto flex shrink-0 items-center gap-1 lg:ml-0">
        <Button variant="ghost" size="icon" aria-label={dark ? 'Ativar tema claro' : 'Ativar tema escuro'} title={dark ? 'Tema claro' : 'Tema escuro'} onClick={() => { document.documentElement.classList.toggle('dark', !dark); setDark(!dark); }}>{dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}</Button>
        {user ? <><NotificationBell /><Button variant="ghost" size="icon" aria-label="Privacidade" title="Privacidade" onClick={() => navigate('/privacy-settings')}><Settings className="h-[18px] w-[18px]" /></Button><Button variant="ghost" size="icon" aria-label="Sair" title="Sair" onClick={signOut}><LogOut className="h-[18px] w-[18px]" /></Button></> : <Button size="sm" onClick={() => navigate('/auth')}>Entrar <span className="hidden sm:inline">no Portella</span></Button>}
      </div>
    </div>
  </header>;
}
