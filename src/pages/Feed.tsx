import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import "./Feed.css";
import { 
  TrendingUp, 
  Cake, 
  Trophy, 
  Heart, 
  Star, 
  Sparkles, 
  MessageCircle,
  Send,
  Image as ImageIcon,
  Megaphone,
  Share2,
  Loader2,
  X,
  Smile,
  ThumbsUp,
  Flame,
  Sunrise,
  Users
} from "lucide-react";
import { Tables } from "@/integrations/supabase/types";
import { CommentDialog } from "@/components/CommentDialog";
import Stories from "@/components/Stories";
import { PortellaReactions, ReactionType } from "@/components/PortellaReactions";
import { CitizenBadge, BadgeType } from "@/components/CitizenBadge";
import { SocialAvatar } from "@/components/SocialAvatar";
import { Globe, ChevronDown } from "lucide-react";

type Post = Tables<"posts"> & {
  profiles: Tables<"profiles">;
  user_liked?: boolean;
  user_reaction?: ReactionType | null;
  badge?: BadgeType;
};

type Announcement = Tables<"announcements">;

type Ranking = {
  user_id: string;
  score: number;
};

type PresenceState = {
  user_id: string;
  display_name: string;
  username: string;
  presence_ref?: string;
};

// Assign random badges for demo purposes
const getRandomBadge = (): BadgeType => {
  const badges: BadgeType[] = ['poet', 'chronicler', 'humorist', 'star'];
  return badges[Math.floor(Math.random() * badges.length)];
};

const getTimeAgo = (date: string) => {
  const now = new Date();
  const past = new Date(date);
  const diffInMinutes = Math.floor((now.getTime() - past.getTime()) / 60000);
  
  if (diffInMinutes < 1) return "agora";
  if (diffInMinutes < 60) return `há ${diffInMinutes}m`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `há ${diffInHours}h`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return "ontem";
  if (diffInDays < 7) return `há ${diffInDays} dias`;
  
  return past.toLocaleDateString("pt-BR");
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return { text: "Bom dia, Portellanos!", icon: Sunrise, message: "O sol nasceu na Praça Central — compartilhe sua história de hoje." };
  if (hour < 18) return { text: "Boa tarde, Portellanos!", icon: TrendingUp, message: "A cidade está animada — veja o que está acontecendo!" };
  return { text: "Boa noite, Portellanos!", icon: Star, message: "As estrelas brilham na Praça — conte como foi seu dia." };
};

const Feed = () => {
  const { user, loading } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [ranking, setRanking] = useState<Ranking[]>([]);
  const [rankingProfiles, setRankingProfiles] = useState<Record<string, Tables<"profiles">>>({});
  const [onlineUsers, setOnlineUsers] = useState<PresenceState[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostImage, setNewPostImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingRanking, setLoadingRanking] = useState(true);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [commentDialogPostId, setCommentDialogPostId] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [popularFirst, setPopularFirst] = useState(false);

  useEffect(() => {
    if (user) {
      loadPosts();
      loadRanking();
      loadAnnouncements();

      const channel = supabase.channel("praça-central", {
        config: {
          presence: {
            key: user.id,
          },
        },
      });

      channel
        .on("presence", { event: "sync" }, () => {
          const newState = channel.presenceState<PresenceState>();
          const allPresences = Object.values(newState).flat();
          
          // Remove duplicate users (keep only one presence per user_id)
          const uniqueUsers = allPresences.reduce((acc, presence) => {
            if (!acc.find(u => u.user_id === presence.user_id)) {
              acc.push(presence);
            }
            return acc;
          }, [] as PresenceState[]);
          
          setOnlineUsers(uniqueUsers);
        })
        .on("presence", { event: "join" }, ({ key, newPresences }) => {
          console.log("join", key, newPresences);
        })
        .on("presence", { event: "leave" }, ({ key, leftPresences }) => {
          console.log("leave", key, leftPresences);
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            const { data: profile } = await supabase
              .from("profiles")
              .select("display_name, username")
              .eq("id", user.id)
              .single();

            await channel.track({ 
              user_id: user.id, 
              display_name: profile?.display_name,
              username: profile?.username,
            });
          }
        });

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const loadPosts = async () => {
    try {
      const { data: postsData, error } = await supabase
        .from("posts")
        .select(`
          *,
          profiles (*)
        `)
        .order("created_at", { ascending: false })
        .limit(20);

      if (error) throw error;

      // Check if user liked each post
      if (user && postsData) {
        const { data: likesData } = await supabase
          .from("post_likes")
          .select("post_id")
          .eq("user_id", user.id);

        const likedPostIds = new Set(likesData?.map(like => like.post_id) || []);
        
        const postsWithLikes = postsData.map(post => ({
          ...post,
          user_liked: likedPostIds.has(post.id),
        }));

        setPosts(postsWithLikes);
      } else {
        setPosts(postsData || []);
      }
    } catch (error) {
      console.error("Erro ao carregar posts:", error);
      toast.error("Erro ao carregar posts");
    } finally {
      setLoadingPosts(false);
    }
  };

  const loadRanking = async () => {
    try {
      const { data, error } = await supabase.rpc('calculate_weekly_ranking');
      
      if (error) throw error;
      setRanking(data || []);

      // Load profiles for ranking users
      if (data && data.length > 0) {
        const userIds = data.map((r: Ranking) => r.user_id);
        const { data: profiles, error: profilesError } = await supabase
          .from("profiles")
          .select("*")
          .in("id", userIds);

        if (!profilesError && profiles) {
          const profilesMap = profiles.reduce((acc, profile) => {
            acc[profile.id] = profile;
            return acc;
          }, {} as Record<string, Tables<"profiles">>);
          setRankingProfiles(profilesMap);
        }
      }
    } catch (error) {
      console.error("Erro ao carregar ranking:", error);
    } finally {
      setLoadingRanking(false);
    }
  };

  const loadAnnouncements = async () => {
    try {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAnnouncements(data || []);
    } catch (error) {
      console.error("Erro ao carregar anúncios:", error);
      toast.error("Erro ao carregar anúncios");
    } finally {
      setLoadingAnnouncements(false);
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Imagem muito grande. Máximo 5MB.");
        return;
      }
      setNewPostImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setNewPostImage(null);
    setImagePreview(null);
    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  };

  const createPost = async () => {
    if ((!newPostContent.trim() && !newPostImage) || !user) return;

    setSubmitting(true);
    try {
      let imageUrl: string | null = null;

      // Upload image if exists
      if (newPostImage) {
        setUploadingImage(true);
        const fileExt = newPostImage.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        
        const { error: uploadError, data } = await supabase.storage
          .from('post-images')
          .upload(fileName, newPostImage);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('post-images')
          .getPublicUrl(fileName);

        imageUrl = publicUrl;
        setUploadingImage(false);
      }

      const { error } = await supabase
        .from("posts")
        .insert({
          user_id: user.id,
          content: newPostContent.trim() || "",
          image_url: imageUrl,
        });

      if (error) throw error;

      setNewPostContent("");
      setNewPostImage(null);
      setImagePreview(null);
      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
      toast.success("Publicação compartilhada na sua praça!");
      loadPosts();
    } catch (error) {
      console.error("Erro ao criar post:", error);
      toast.error("Erro ao criar post");
    } finally {
      setSubmitting(false);
      setUploadingImage(false);
    }
  };

  const toggleLike = async (postId: string, currentlyLiked: boolean) => {
    if (!user) return;

    try {
      if (currentlyLiked) {
        // Unlike
        const { error } = await supabase
          .from("post_likes")
          .delete()
          .eq("post_id", postId)
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        // Like
        const { error } = await supabase
          .from("post_likes")
          .insert({
            post_id: postId,
            user_id: user.id,
          });

        if (error) throw error;
      }

      // Update local state
      setPosts(posts.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            user_liked: !currentlyLiked,
            likes_count: currentlyLiked 
              ? (post.likes_count || 1) - 1 
              : (post.likes_count || 0) + 1,
          };
        }
        return post;
      }));
    } catch (error) {
      console.error("Erro ao curtir post:", error);
      toast.error("Erro ao curtir post");
    }
  };

  const sharePost = (postId: string) => {
    const url = `${window.location.origin}/dashboard?post=${postId}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copiado para a área de transferência!");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const visiblePosts = popularFirst ? [...posts].sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0)) : posts;

  return (
    <div>
      <section className="mb-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold">Momentos <span className="text-accent">✦</span></h2><span className="social-caption">Um pouquinho de cada dia</span></div>
        <Stories />
      </section>
      <section className="social-panel mb-5 p-4">
        <div className="flex items-start gap-3"><SocialAvatar name={user.user_metadata?.display_name || 'Você'} src={user.user_metadata?.avatar_url} /><Textarea aria-label="Sua publicação" placeholder="O que você quer compartilhar, visse?" value={newPostContent} onChange={e => setNewPostContent(e.target.value)} className="min-h-[76px] flex-1 resize-none border-0 bg-muted text-[13px] shadow-none" /></div>
        {imagePreview && <div className="relative mt-4"><img src={imagePreview} alt="Foto selecionada para publicação" className="max-h-80 w-full rounded-md object-contain" /><Button variant="destructive" size="icon" aria-label="Remover foto" className="absolute right-2 top-2" onClick={removeImage}><X className="h-4 w-4" /></Button></div>}
        <div className="mt-4 flex items-center justify-between border-t pt-3"><input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} /><Button variant="ghost" size="sm" onClick={() => imageInputRef.current?.click()} disabled={uploadingImage} className="gap-2 text-xs text-muted-foreground">{uploadingImage ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4 text-primary" />}Foto</Button><Button size="sm" onClick={createPost} disabled={(!newPostContent.trim() && !newPostImage) || submitting || uploadingImage} className="gap-2 text-xs">{submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}Publicar</Button></div>
      </section>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-bold">Na sua praça</h2><Button variant="ghost" size="sm" className="h-7 gap-2 px-0 text-[11px] font-normal text-muted-foreground" onClick={() => setPopularFirst(!popularFirst)}>{popularFirst ? 'Mais curtidas' : 'Mais recentes'}<ChevronDown className="h-3 w-3" /></Button></div>
      <div className="space-y-5">
        {loadingPosts ? <div className="social-panel p-10 text-center text-muted-foreground"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />Carregando a praça...</div> : !posts.length ? <div className="social-panel px-6 py-12 text-center"><MessageCircle className="mx-auto mb-3 h-8 w-8 text-primary" /><h3 className="mb-2 font-bold">A conversa começa com você.</h3><p className="text-xs text-muted-foreground">Compartilhe uma foto, uma lembrança ou um bom dia.</p></div> : visiblePosts.map(post => (
          <article key={post.id} className="social-panel overflow-hidden">
            <div className="p-5 pb-4"><div className="flex items-center gap-3"><Link to={`/profile/${post.user_id}`}><SocialAvatar name={post.profiles?.display_name || 'Portellano'} src={post.profiles?.avatar_url} /></Link><div className="min-w-0"><Link to={`/profile/${post.user_id}`} className="text-[13px] font-bold hover:text-primary">{post.profiles?.display_name || 'Portellano'}</Link><p className="social-caption mt-0.5 flex items-center gap-1.5">{getTimeAgo(post.created_at || new Date().toISOString())}<span>·</span><Globe className="h-3 w-3" /></p></div></div>{post.content && <p className="mt-4 whitespace-pre-wrap break-words text-[13px] leading-relaxed">{post.content}</p>}</div>
            {post.image_url && <img src={post.image_url} alt="Foto da publicação" className="max-h-[500px] w-full object-contain" />}
            <div className="px-5 py-3"><div className="mb-2 flex justify-between text-[11px] text-muted-foreground"><span className="flex items-center gap-1.5"><Heart className="h-3.5 w-3.5 text-accent" />{post.likes_count || 0} curtidas</span><span>{post.comments_count || 0} comentários</span></div><div className="flex justify-between border-t pt-2"><Button variant="ghost" size="sm" className={`gap-2 px-2 text-xs ${post.user_liked ? 'text-accent' : 'text-muted-foreground'}`} onClick={() => toggleLike(post.id, Boolean(post.user_liked))}><Heart className={`h-4 w-4 ${post.user_liked ? 'fill-current' : ''}`} />Curtir</Button><Button variant="ghost" size="sm" className="gap-2 px-2 text-xs text-muted-foreground" onClick={() => setCommentDialogPostId(post.id)}><MessageCircle className="h-4 w-4" />Comentar</Button><Button variant="ghost" size="sm" className="gap-2 px-2 text-xs text-muted-foreground" onClick={() => sharePost(post.id)}><Share2 className="h-4 w-4" />Compartilhar</Button></div></div>
          </article>
        ))}
      </div>
      <CommentDialog postId={commentDialogPostId || ""} isOpen={Boolean(commentDialogPostId)} onClose={() => { setCommentDialogPostId(null); loadPosts(); }} />
    </div>
  );
};

export default Feed;
