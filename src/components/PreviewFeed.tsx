import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Image, Smile, ArrowRight, Heart, MessageCircle, Share2, Globe, MoreHorizontal, ChevronDown, Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { SocialAvatar } from './SocialAvatar';
import portrait from '@/assets/portella-portrait.asset.json';
import neighbor from '@/assets/portella-neighbor.asset.json';
import friend from '@/assets/portella-friend.asset.json';
import coast from '@/assets/portella-coast.asset.json';

export default function PreviewFeed() {
  const navigate = useNavigate();
  const [moment, setMoment] = useState<string | null>(null);
  const enter = () => navigate('/auth');
  return <>
    <section className="mb-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-bold">Momentos <span className="ml-1 text-accent">✦</span></h2><span className="social-caption">Um pouquinho de cada dia</span></div>
      <div className="flex gap-5 overflow-x-auto pb-1 scrollbar-hide">
        <Button variant="ghost" className="h-auto shrink-0 flex-col gap-2 p-0" onClick={enter}><span className="flex h-[66px] w-[66px] items-center justify-center rounded-full border-2 border-dashed border-primary/25 bg-card"><Plus className="h-6 w-6 text-primary" /></span><span className="text-[11px] font-normal">Seu momento</span></Button>
        {[{ name: 'Mariana', image: portrait.url }, { name: 'Rafael', image: neighbor.url }, { name: 'Camila', image: friend.url }, { name: 'Pelo Brasil', image: coast.url }].map(person => <Button variant="ghost" key={person.name} className="h-auto shrink-0 flex-col gap-2 p-0" onClick={() => setMoment(person.name)}><span className="moment-ring"><SocialAvatar name={person.name} src={person.image} className="h-[56px] w-[56px]" /></span><span className="text-[11px] font-normal">{person.name}</span></Button>)}
      </div>
    </section>
    <section className="social-panel mb-5 p-4"><div className="flex items-center gap-3"><SocialAvatar name="Você" className="h-10 w-10" /><Button variant="ghost" className="h-11 flex-1 justify-start rounded-full bg-muted px-4 text-xs font-normal text-muted-foreground" onClick={enter}>O que você quer compartilhar, visse?</Button></div><div className="mt-4 flex items-center justify-between border-t pt-3"><div className="flex gap-1"><Button variant="ghost" size="sm" className="gap-2 text-xs text-muted-foreground" onClick={enter}><Image className="h-4 w-4 text-primary" />Foto</Button><Button variant="ghost" size="sm" className="gap-2 text-xs text-muted-foreground" onClick={enter}><Smile className="h-4 w-4 text-sunshine" />Sentimento</Button></div><Button size="sm" className="gap-2 text-xs" onClick={enter}>Publicar <ArrowRight className="h-3.5 w-3.5" /></Button></div></section>
    <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-bold">Na sua praça</h2><span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">Prévia da comunidade <ChevronDown className="h-3 w-3" /></span></div>
    <article className="social-panel mb-5 overflow-hidden">
      <div className="p-5 pb-4"><div className="flex items-center gap-3"><SocialAvatar name="Mariana" src={portrait.url} /><div className="min-w-0 flex-1"><h3 className="text-[13px] font-bold">Mariana Oliveira <span className="ml-1 text-xs font-normal text-primary">✦</span></h3><p className="social-caption mt-0.5 flex items-center gap-1.5">Uma história de exemplo <span>·</span><Globe className="h-3 w-3" /></p></div><Button variant="ghost" size="icon" aria-label="Opções da publicação" onClick={enter}><MoreHorizontal className="h-4 w-4 text-muted-foreground" /></Button></div><p className="mt-4 text-[13px] leading-relaxed">Um mar desses, uma brisa boa e uma conversa sem pressa. Tem coisa melhor? 🌊<br /><span className="text-primary">#PeloBrasil #CoisasSimples</span></p></div>
      <img src={coast.url} alt="Ondas do mar encontrando a costa em um dia ensolarado" className="feed-photo" />
      <div className="px-5 py-3"><div className="mb-2 flex items-center gap-2 text-[11px] text-muted-foreground"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-soft text-accent"><Heart className="h-3 w-3 fill-current" /></span>Uma praça cheia de boas histórias</div><div className="flex justify-between border-t pt-2">{[{ icon: Heart, label: 'Curtir' }, { icon: MessageCircle, label: 'Comentar' }, { icon: Share2, label: 'Compartilhar' }].map(({ icon: Icon, label }) => <Button key={label} variant="ghost" size="sm" className="gap-2 px-2 text-xs text-muted-foreground" onClick={enter}><Icon className="h-4 w-4" /><span>{label}</span></Button>)}</div></div>
    </article>
    <article className="social-panel p-5"><div className="flex gap-3"><SocialAvatar name="Rafael" src={neighbor.url} /><div><h3 className="text-[13px] font-bold">Rafael Santos</h3><p className="social-caption mt-0.5">Uma história de exemplo · Comunidades</p></div></div><p className="mb-4 mt-4 text-[13px] leading-relaxed">Saudade de entrar numa comunidade e pensar: “oxe, não sou só eu!” 😄 Qual seria o nome da sua?</p><Button variant="secondary" size="sm" className="gap-2 text-xs" onClick={enter}><MessageCircle className="h-4 w-4" />Bora conversar</Button></article>
    <div className="my-5 flex items-center justify-center gap-2 text-[11px] text-muted-foreground"><Camera className="h-3 w-3" />Publicações e perfis ilustrativos. Entre para ver sua turma.</div>
    <Dialog open={Boolean(moment)} onOpenChange={open => { if (!open) setMoment(null); }}><DialogContent className="max-w-sm overflow-hidden p-0"><div className="p-4"><DialogTitle className="text-sm">{moment} · Momento ilustrativo</DialogTitle></div><img src={coast.url} alt="Momento ilustrativo à beira-mar" className="aspect-[4/5] w-full object-cover" /><div className="p-4"><Button className="w-full" onClick={enter}>Compartilhar meu momento</Button></div></DialogContent></Dialog>
  </>;
}
