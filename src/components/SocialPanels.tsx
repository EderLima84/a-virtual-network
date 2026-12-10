import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Users, ArrowUpRight, Heart, Sparkles, Coffee, Music, Sun, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { SocialAvatar } from './SocialAvatar';
import portrait from '@/assets/portella-portrait.asset.json';
import neighbor from '@/assets/portella-neighbor.asset.json';
import friend from '@/assets/portella-friend.asset.json';

export function SocialPanels({ userId }: { userId?: string }) {
  const navigate = useNavigate();
  const [communities, setCommunities] = useState<Tables<'communities'>[]>([]);
  const [friends, setFriends] = useState<Tables<'profiles'>[]>([]);
  useEffect(() => {
    if (!userId) return;
    supabase.from('communities').select('*').order('members_count', { ascending: false }).limit(3).then(({ data }) => setCommunities(data || []));
    supabase.from('friendships').select('friend_id').eq('user_id', userId).limit(6).then(async ({ data }) => {
      if (!data?.length) return;
      const { data: profiles } = await supabase.from('profiles').select('*').in('id', data.map(item => item.friend_id));
      setFriends(profiles || []);
    });
  }, [userId]);
  const go = (path: string) => navigate(userId ? path : '/auth');
  return <aside className="portella-right min-w-0 space-y-5">
    <section className="social-panel p-5">
      <div className="mb-1 flex items-center justify-between"><h2 className="font-bold">Suas conexões</h2><Users className="h-4 w-4 text-primary" /></div>
      <p className="social-caption mb-4">Gente que faz a vida mais bonita.</p>
      <div className="grid grid-cols-3 gap-x-3 gap-y-4">
        {!userId ? [{ name: 'Mariana', src: portrait.url }, { name: 'Rafael', src: neighbor.url }, { name: 'Camila', src: friend.url }].map(person => <Button key={person.name} variant="ghost" onClick={() => go('/explore')} className="h-auto flex-col gap-2 px-0 py-1"><SocialAvatar name={person.name} src={person.src} className="h-12 w-12" /><span className="text-[11px] font-normal">{person.name}</span></Button>) : friends.map(person => <Link className="flex min-w-0 flex-col items-center gap-2" key={person.id} to={`/profile/${person.id}`}><SocialAvatar name={person.display_name} src={person.avatar_url} className="h-12 w-12" /><span className="w-full truncate text-center text-[11px]">{person.display_name.split(' ')[0]}</span></Link>)}
      </div>
      {userId && !friends.length && <p className="py-3 text-xs text-muted-foreground">Sua turma começa com uma nova amizade.</p>}
      {!userId && <p className="social-caption mt-3 text-center">Perfis ilustrativos</p>}
      <Button variant="ghost" className="mt-4 h-8 w-full gap-2 border-t pt-3 text-xs text-primary" onClick={() => go('/explore')}>Encontrar amigos <ArrowUpRight className="h-3.5 w-3.5" /></Button>
    </section>
    <section className="social-panel p-5">
      <div className="mb-1 flex items-center justify-between"><h2 className="font-bold">Sua próxima comunidade</h2><Sparkles className="h-4 w-4 text-accent" /></div>
      <p className="social-caption mb-4">Sempre tem alguém que nem você.</p>
      <div className="space-y-4">
        {userId ? communities.map((community, i) => <Button key={community.id} variant="ghost" onClick={() => go('/clubs')} className="h-auto w-full justify-start gap-3 p-0 text-left"><span className={`community-tile flex items-center justify-center ${i % 2 ? 'bg-lilac-soft text-lilac' : 'bg-sunshine-soft text-sunshine'}`}><Users className="h-6 w-6" /></span><span className="min-w-0"><span className="block truncate text-xs font-bold">{community.name}</span><span className="social-caption">{community.members_count || 0} membros</span></span></Button>) : [{ name: 'Eu amo um cafezinho', sub: 'Pausa boa, conversa melhor', icon: Coffee, color: 'bg-sunshine-soft text-sunshine' }, { name: 'Meu Nordeste, meu lugar', sub: 'Oxe, que orgulho danado!', icon: Sun, color: 'bg-secondary text-primary' }, { name: 'Só mais uma música', sub: 'A trilha sonora da nossa vida', icon: Music, color: 'bg-lilac-soft text-lilac' }].map(({ name, sub, icon: Icon, color }) => <Button key={name} variant="ghost" className="h-auto w-full justify-start gap-3 p-0 text-left" onClick={() => go('/clubs')}><span className={`community-tile flex items-center justify-center ${color}`}><Icon className="h-6 w-6" /></span><span className="min-w-0"><span className="block text-xs font-bold">{name}</span><span className="social-caption block">{sub}</span></span></Button>)}
      </div>
      {userId && !communities.length && <p className="text-xs text-muted-foreground">Tem espaço para uma comunidade com a sua cara.</p>}
      {!userId && <p className="social-caption mt-3">Inspirações de comunidades</p>}
      <Button variant="ghost" className="mt-4 h-8 w-full gap-2 border-t pt-3 text-xs text-primary" onClick={() => go('/clubs')}>Explorar comunidades <ArrowUpRight className="h-3.5 w-3.5" /></Button>
    </section>
    <section className="rounded-lg border border-accent/10 bg-rose-soft p-5">
      <Heart className="mb-3 h-6 w-6 text-accent" /><h2 className="mb-2 font-bold">Saudade de um depoimento?</h2><p className="text-xs leading-relaxed text-muted-foreground">Tem gente que merece saber o quanto é especial. Deixe um carinho na casa de alguém.</p><Button variant="ghost" className="mt-3 h-8 gap-2 px-0 text-xs text-accent" onClick={() => go('/explore')}>Visitar um amigo <Plus className="h-3 w-3" /></Button>
    </section>
    <footer className="px-1 text-[11px] leading-6 text-muted-foreground"><Link to="/terms" className="hover:text-primary">Termos</Link><span className="mx-2">·</span><Link to="/privacy" className="hover:text-primary">Privacidade</Link><p className="mt-1">© {new Date().getFullYear()} Portella. Feito de gente. <Heart className="inline h-3 w-3 text-accent" /></p></footer>
  </aside>;
}
