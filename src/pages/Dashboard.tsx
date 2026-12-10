import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, UserRound, Users, MessageCircle, Images, Heart, Compass, Music, Building2, Shield, ArrowUpRight, Sun, Sparkles, Menu } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { Button } from '@/components/ui/button';
import { PortellaHeader } from '@/components/PortellaHeader';
import { SocialAvatar } from '@/components/SocialAvatar';
import { SocialPanels } from '@/components/SocialPanels';
import Feed from './Feed';
import PreviewFeed from '@/components/PreviewFeed';

const Dashboard = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Tables<'profiles'> | null>(null);
  const [friendsCount, setFriendsCount] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  useEffect(() => {
    if (!user) { setProfile(null); return; }
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle().then(({ data }) => setProfile(data));
    supabase.from('friendships').select('*', { count: 'exact', head: true }).eq('user_id', user.id).then(({ count }) => setFriendsCount(count || 0));
  }, [user]);
  const go = (path: string) => navigate(user ? path : '/auth');
  const nav = [{ icon: Home, label: 'Meu início', path: '/dashboard' }, { icon: UserRound, label: 'Minha casa', path: '/profile' }, { icon: Users, label: 'Meus amigos', path: '/explore' }, { icon: MessageCircle, label: 'Recados', path: '/messages' }, { icon: Compass, label: 'Comunidades', path: '/clubs' }, { icon: Images, label: 'Minhas fotos', path: '/profile?tab=photos' }, { icon: Heart, label: 'Depoimentos', path: '/profile?tab=testimonials' }];
  return <div className="min-h-screen">
    <PortellaHeader />
    <div className="portella-layout">
      <aside className="portella-left min-w-0">
        <section className="social-panel mb-5 px-4 pb-4 pt-5 text-center">
          <div className="mx-auto mb-3 w-fit"><SocialAvatar name={profile?.display_name || 'Você'} src={profile?.avatar_url} className="h-[76px] w-[76px] ring-4 ring-secondary" /></div>
          <h2 className="truncate text-base font-bold">{profile?.display_name || 'Sua casa no Portella'}</h2>
          <p className="social-caption mt-1">{profile ? `@${profile.username}` : 'Chegue mais. A casa é sua.'}</p>
          {user ? <div className="mt-4 grid grid-cols-2 border-t pt-3"><div><strong className="block text-primary">{friendsCount}</strong><span className="social-caption">amigos</span></div><div className="border-l"><strong className="block text-primary">{profile?.points || 0}</strong><span className="social-caption">pontos</span></div></div> : <Button variant="outline" size="sm" className="mt-4 w-full gap-2 text-xs text-primary" onClick={() => navigate('/auth?mode=signup')}>Criar minha casa <ArrowUpRight className="h-3 w-3" /></Button>}
        </section>
        <nav aria-label="Seu Portella" className="space-y-1">{nav.map(({ icon: Icon, label, path }) => <Button key={label} variant="ghost" className="sidebar-link" data-active={path === '/dashboard'} onClick={() => path === '/dashboard' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : go(path)}><Icon className="h-[18px] w-[18px]" />{label}{label === 'Meu início' && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}</Button>)}</nav>
        <div className="my-5 border-t" /><p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Pela vizinhança</p>
        {[{ icon: Music, label: 'Cinema & música', path: '/cinema' }, { icon: Building2, label: 'Prefeitura', path: '/city-hall' }, { icon: Shield, label: 'Cuidar da comunidade', path: '/moderation' }].map(({ icon: Icon, label, path }) => <Button key={path} variant="ghost" className="sidebar-link text-xs" onClick={() => go(path)}><Icon className="h-4 w-4" />{label}</Button>)}
        <div className="mt-7 px-3"><div className="flex items-center gap-2 text-primary"><Sun className="h-5 w-5" /><span className="text-xs font-semibold">De coração nordestino.</span></div><p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">Um cantinho para ser você,<br />e encontrar os seus.</p></div>
      </aside>
      <main className="min-w-0">
        <div className="mb-5 flex items-center justify-between"><div><div className="mb-1 flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary" /><span className="text-[10px] font-bold uppercase tracking-[0.13em] text-primary">Seu ponto de encontro</span></div><h1 className="text-[25px] font-bold">Meu início<span className="text-accent">.</span></h1></div><span className="hidden items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-[10px] text-muted-foreground sm:flex"><Sun className="h-3.5 w-3.5 text-sunshine" />Que bom ter você aqui</span><Button variant="ghost" size="icon" aria-label="Abrir navegação" className="sm:hidden" onClick={() => setMobileMenu(!mobileMenu)}><Menu className="h-5 w-5" /></Button></div>
        {mobileMenu && <nav className="social-panel mb-4 grid grid-cols-2 p-2">{nav.map(({ label, path }) => <Button key={label} variant="ghost" size="sm" onClick={() => go(path)}>{label}</Button>)}</nav>}
        <section className="welcome-banner mb-6 flex min-h-[112px] items-center justify-between px-6 py-5">
          <div className="relative z-10"><h2 className="mb-1 text-lg font-bold text-primary">Oxe, {profile ? `${profile.display_name.split(' ')[0]}!` : 'que bom te ver!'}</h2><p className="max-w-[310px] text-xs leading-relaxed text-secondary-foreground">A saudade virou encontro.<br />Sua turma, suas histórias. Do seu jeito.</p></div><div className="welcome-stamp hidden shrink-0 sm:block"><Sun className="h-[78px] w-[78px]" strokeWidth={1.3} /></div><Sparkles className="absolute right-5 top-4 h-4 w-4 text-primary/30" />
        </section>
        {loading ? <div className="social-panel flex h-40 items-center justify-center text-sm text-muted-foreground">Abrindo sua praça...</div> : user ? <Feed /> : <PreviewFeed />}
      </main>
      <SocialPanels userId={user?.id} />
    </div>
    <nav aria-label="Navegação no celular" className="fixed bottom-0 left-0 right-0 z-40 flex justify-around border-t bg-card py-2 sm:hidden">{nav.slice(0, 5).map(({ icon: Icon, label, path }) => <Button variant="ghost" size="icon" key={label} aria-label={label} title={label} className={path === '/dashboard' ? 'text-primary' : 'text-muted-foreground'} onClick={() => path === '/dashboard' ? window.scrollTo({ top: 0, behavior: 'smooth' }) : go(path)}><Icon className="h-5 w-5" /></Button>)}</nav>
  </div>;
};
export default Dashboard;
