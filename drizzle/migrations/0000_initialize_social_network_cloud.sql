CREATE TYPE public.friendship_level AS ENUM ('conhecido','vizinho','amigo_varanda');
CREATE TYPE public.privacy_setting AS ENUM ('todos','amigos_de_amigos','ninguem');
CREATE TYPE public.report_status AS ENUM ('pending','resolved','dismissed');
CREATE TYPE public.report_type AS ENUM ('post','comment','user','video');
CREATE TYPE public.user_role AS ENUM ('user','moderator','admin','prefeito');
CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, username text NOT NULL UNIQUE, display_name text NOT NULL, avatar_url text, bio text, house_background text, house_music text, house_theme text DEFAULT 'default', points integer DEFAULT 0, level integer DEFAULT 1, created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
GRANT SELECT, INSERT, DELETE ON public.profiles TO authenticated;
GRANT UPDATE (username,display_name,avatar_url,bio,house_background,house_music,house_theme,updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY profiles_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK (id=auth.uid() AND coalesce(points,0)=0 AND coalesce(level,1)=1);
CREATE POLICY profiles_edit ON public.profiles FOR UPDATE TO authenticated USING (id=auth.uid()) WITH CHECK (id=auth.uid());
CREATE POLICY profiles_delete ON public.profiles FOR DELETE TO authenticated USING (id=auth.uid());
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,role public.user_role NOT NULL DEFAULT 'user',created_at timestamptz DEFAULT now(),UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_read ON public.user_roles FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid,_role text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role::text=_role); $$;
CREATE FUNCTION public.is_moderator_or_admin(user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT public.has_role(user_id,'admin') OR public.has_role(user_id,'moderator'); $$;
DO $setup$
DECLARE t record; owner_check text; read_check text;
BEGIN
FOR t IN SELECT * FROM (VALUES
('achievements','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,description text NOT NULL,icon text,points integer NOT NULL','admin','true'),
('albums','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,name text NOT NULL,description text,cover_photo_url text,created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now()','user_id','true'),
('announcements','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,content text NOT NULL,created_at timestamptz NOT NULL DEFAULT now()','admin','true'),
('elections','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,description text NOT NULL,position text NOT NULL,start_date timestamptz NOT NULL,end_date timestamptz NOT NULL,status text NOT NULL DEFAULT ''pending'',created_at timestamptz NOT NULL DEFAULT now()','admin','true'),
('candidates','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),election_id uuid NOT NULL,user_id uuid NOT NULL,proposal text NOT NULL,votes_count integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now()','user_id','true'),
('election_votes','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),candidate_id uuid NOT NULL,election_id uuid NOT NULL,voter_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(election_id,voter_id)','voter_id','voter_id=auth.uid()'),
('communities','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text NOT NULL,category text NOT NULL,description text,icon text,creator_id uuid NOT NULL,members_count integer DEFAULT 0,created_at timestamptz DEFAULT now()','creator_id','true'),
('community_members','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL,user_id uuid NOT NULL,role text DEFAULT ''member'',joined_at timestamptz DEFAULT now(),UNIQUE(community_id,user_id)','user_id','true'),
('club_events','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL,created_by uuid NOT NULL,title text NOT NULL,description text,event_date timestamptz NOT NULL,created_at timestamptz DEFAULT now()','created_by','true'),
('club_posts','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),community_id uuid NOT NULL,user_id uuid NOT NULL,content text NOT NULL,image_url text,comments_count integer DEFAULT 0,likes_count integer DEFAULT 0,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now()','user_id','true'),
('club_post_comments','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),post_id uuid NOT NULL,user_id uuid NOT NULL,content text NOT NULL,created_at timestamptz DEFAULT now()','user_id','true'),
('club_post_likes','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),post_id uuid NOT NULL,user_id uuid NOT NULL,created_at timestamptz DEFAULT now(),UNIQUE(post_id,user_id)','user_id','true'),
('friend_requests','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),sender_id uuid NOT NULL,receiver_id uuid NOT NULL,status text NOT NULL DEFAULT ''pending'',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),CHECK(sender_id<>receiver_id),UNIQUE(sender_id,receiver_id)','sender_id','sender_id=auth.uid() OR receiver_id=auth.uid()'),
('friendships','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,friend_id uuid NOT NULL,affinity_score integer DEFAULT 0,interaction_count integer DEFAULT 0,last_interaction_at timestamptz,level public.friendship_level DEFAULT ''conhecido'',created_at timestamptz NOT NULL DEFAULT now(),CHECK(user_id<>friend_id),UNIQUE(user_id,friend_id)','user_id','true'),
('gallery_photos','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,album_id uuid,photo_url text NOT NULL,caption text,created_at timestamptz NOT NULL DEFAULT now()','user_id','true'),
('gifts','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),from_user_id uuid NOT NULL,to_user_id uuid NOT NULL,gift_type text NOT NULL,message text,created_at timestamptz NOT NULL DEFAULT now()','from_user_id','true'),
('polls','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),created_by uuid NOT NULL,title text NOT NULL,description text NOT NULL,end_date timestamptz NOT NULL,status text NOT NULL DEFAULT ''pending'',created_at timestamptz NOT NULL DEFAULT now()','admin','true'),
('poll_options','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),poll_id uuid NOT NULL,option_text text NOT NULL,votes_count integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now()','admin','true'),
('poll_votes','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),option_id uuid NOT NULL,poll_id uuid NOT NULL,voter_id uuid NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(poll_id,voter_id)','voter_id','voter_id=auth.uid()'),
('posts','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,content text NOT NULL,image_url text,comments_count integer DEFAULT 0,likes_count integer DEFAULT 0,created_at timestamptz DEFAULT now()','user_id','true'),
('comments','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),post_id uuid NOT NULL,user_id uuid NOT NULL,content text NOT NULL,created_at timestamptz DEFAULT now()','user_id','true'),
('post_likes','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),post_id uuid NOT NULL,user_id uuid NOT NULL,created_at timestamptz DEFAULT now(),UNIQUE(post_id,user_id)','user_id','true'),
('privacy_settings','user_id uuid PRIMARY KEY,who_can_see_posts public.privacy_setting DEFAULT ''todos'',who_can_send_requests public.privacy_setting DEFAULT ''todos'',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now()','user_id','user_id=auth.uid()'),
('private_messages','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),from_user_id uuid NOT NULL,to_user_id uuid NOT NULL,content text NOT NULL,is_read boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now()','from_user_id','from_user_id=auth.uid() OR to_user_id=auth.uid()'),
('reports','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),reporter_id uuid NOT NULL,report_type public.report_type NOT NULL,reported_item_id uuid NOT NULL,reason text NOT NULL,status public.report_status NOT NULL DEFAULT ''pending'',moderator_notes text,resolved_by uuid,resolved_at timestamptz,created_at timestamptz NOT NULL DEFAULT now()','reporter_id','reporter_id=auth.uid() OR public.is_moderator_or_admin(auth.uid())'),
('scraps','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),from_user_id uuid NOT NULL,to_user_id uuid NOT NULL,content text NOT NULL,created_at timestamptz DEFAULT now()','from_user_id','true'),
('stories','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,media_type text NOT NULL DEFAULT ''image'',media_url text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),expires_at timestamptz NOT NULL DEFAULT (now()+interval ''24 hours'')','user_id','expires_at>now() OR user_id=auth.uid()'),
('story_views','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),story_id uuid NOT NULL,viewer_id uuid NOT NULL,viewed_at timestamptz NOT NULL DEFAULT now(),UNIQUE(story_id,viewer_id)','viewer_id','viewer_id=auth.uid() OR EXISTS(SELECT 1 FROM public.stories s WHERE s.id=story_id AND s.user_id=auth.uid())'),
('testimonials','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),from_user_id uuid NOT NULL,to_user_id uuid NOT NULL,content text NOT NULL,created_at timestamptz NOT NULL DEFAULT now()','from_user_id','true'),
('user_achievements','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,achievement_id uuid NOT NULL,earned_at timestamptz DEFAULT now(),UNIQUE(user_id,achievement_id)','admin','true'),
('user_blocks','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),blocker_id uuid NOT NULL,blocked_id uuid NOT NULL,reason text,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(blocker_id,blocked_id)','blocker_id','blocker_id=auth.uid()'),
('videos','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,title text NOT NULL,description text,video_url text NOT NULL,thumbnail_url text,duration integer DEFAULT 0,likes_count integer DEFAULT 0,views_count integer DEFAULT 0,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now()','user_id','true'),
('video_comments','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,video_id uuid NOT NULL,content text NOT NULL,created_at timestamptz DEFAULT now()','user_id','true'),
('video_likes','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,video_id uuid NOT NULL,created_at timestamptz DEFAULT now(),UNIQUE(video_id,user_id)','user_id','true'),
('wall_messages','id uuid PRIMARY KEY DEFAULT gen_random_uuid(),from_user_id uuid NOT NULL,to_user_id uuid NOT NULL,message text NOT NULL,is_public boolean DEFAULT true,created_at timestamptz NOT NULL DEFAULT now()','from_user_id','is_public OR from_user_id=auth.uid() OR to_user_id=auth.uid()')
) AS x(name,columns,owner,read_rule)
LOOP
EXECUTE format('CREATE TABLE public.%I (%s)',t.name,t.columns);
EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON public.%I TO authenticated',t.name);
EXECUTE format('GRANT ALL ON public.%I TO service_role',t.name);
EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t.name);
owner_check:=CASE WHEN t.owner='admin' THEN 'public.is_moderator_or_admin(auth.uid())' ELSE format('%I=auth.uid()',t.owner) END;
EXECUTE format('CREATE POLICY read_rows ON public.%I FOR SELECT TO authenticated USING (%s)',t.name,t.read_rule);
IF t.name NOT IN ('friendships','friend_requests','reports','community_members') THEN
EXECUTE format('CREATE POLICY insert_rows ON public.%I FOR INSERT TO authenticated WITH CHECK (%s)',t.name,owner_check);
EXECUTE format('CREATE POLICY update_rows ON public.%I FOR UPDATE TO authenticated USING (%s) WITH CHECK (%s)',t.name,owner_check,owner_check);
END IF;
EXECUTE format('CREATE POLICY delete_rows ON public.%I FOR DELETE TO authenticated USING (%s)',t.name,owner_check);
END LOOP;
END $setup$;
CREATE POLICY request_send ON public.friend_requests FOR INSERT TO authenticated WITH CHECK(sender_id=auth.uid() AND status='pending');
CREATE POLICY request_respond ON public.friend_requests FOR UPDATE TO authenticated USING(receiver_id=auth.uid() AND status='pending') WITH CHECK(receiver_id=auth.uid() AND status IN ('accepted','rejected'));
GRANT UPDATE(status,updated_at) ON public.friend_requests TO authenticated;
REVOKE UPDATE ON public.friend_requests FROM authenticated;
GRANT UPDATE(status,updated_at) ON public.friend_requests TO authenticated;
CREATE POLICY friend_insert ON public.friendships FOR INSERT TO authenticated WITH CHECK((user_id=auth.uid() OR friend_id=auth.uid()) AND EXISTS(SELECT 1 FROM public.friend_requests r WHERE r.status='accepted' AND ((r.sender_id=user_id AND r.receiver_id=friend_id) OR (r.sender_id=friend_id AND r.receiver_id=user_id))));
CREATE POLICY member_join ON public.community_members FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND role='member');
CREATE POLICY report_submit ON public.reports FOR INSERT TO authenticated WITH CHECK(reporter_id=auth.uid() AND status='pending' AND moderator_notes IS NULL AND resolved_by IS NULL);
CREATE POLICY report_moderate ON public.reports FOR UPDATE TO authenticated USING(public.is_moderator_or_admin(auth.uid())) WITH CHECK(public.is_moderator_or_admin(auth.uid()));
CREATE POLICY message_mark_read ON public.private_messages FOR UPDATE TO authenticated USING(to_user_id=auth.uid()) WITH CHECK(to_user_id=auth.uid());
REVOKE UPDATE ON public.private_messages FROM authenticated;
GRANT UPDATE(is_read) ON public.private_messages TO authenticated;
DO $relations$
DECLARE t record;
BEGIN
FOR t IN SELECT * FROM (VALUES
('albums','user_id','profiles'),('candidates','election_id','elections'),('club_events','community_id','communities'),('club_post_comments','post_id','club_posts'),('club_post_likes','post_id','club_posts'),('club_posts','community_id','communities'),('comments','post_id','posts'),('comments','user_id','profiles'),('communities','creator_id','profiles'),('community_members','community_id','communities'),('community_members','user_id','profiles'),('election_votes','candidate_id','candidates'),('election_votes','election_id','elections'),('friend_requests','sender_id','profiles'),('friend_requests','receiver_id','profiles'),('friendships','user_id','profiles'),('friendships','friend_id','profiles'),('gallery_photos','album_id','albums'),('gallery_photos','user_id','profiles'),('gifts','from_user_id','profiles'),('gifts','to_user_id','profiles'),('poll_options','poll_id','polls'),('poll_votes','option_id','poll_options'),('poll_votes','poll_id','polls'),('post_likes','post_id','posts'),('posts','user_id','profiles'),('privacy_settings','user_id','profiles'),('private_messages','from_user_id','profiles'),('private_messages','to_user_id','profiles'),('scraps','from_user_id','profiles'),('scraps','to_user_id','profiles'),('stories','user_id','profiles'),('story_views','story_id','stories'),('story_views','viewer_id','profiles'),('testimonials','from_user_id','profiles'),('testimonials','to_user_id','profiles'),('user_achievements','achievement_id','achievements'),('user_achievements','user_id','profiles'),('video_comments','user_id','profiles'),('video_comments','video_id','videos'),('video_likes','user_id','profiles'),('video_likes','video_id','videos'),('videos','user_id','profiles'),('wall_messages','from_user_id','profiles'),('wall_messages','to_user_id','profiles')
) AS x(tbl,col,target) LOOP
EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES public.%I(id) ON DELETE CASCADE',t.tbl,t.tbl||'_'||t.col||'_fkey',t.col,t.target);
END LOOP;
END $relations$;
CREATE FUNCTION public.is_blocked(checker_id uuid,target_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT EXISTS(SELECT 1 FROM public.user_blocks WHERE (blocker_id=checker_id AND blocked_id=target_id) OR (blocker_id=target_id AND blocked_id=checker_id)); $$;
CREATE FUNCTION public.calculate_affinity(user1_id uuid,user2_id uuid) RETURNS integer LANGUAGE sql STABLE SET search_path='' AS $$ SELECT coalesce(max(affinity_score),0) FROM public.friendships WHERE user_id=user1_id AND friend_id=user2_id; $$;
CREATE FUNCTION public.calculate_weekly_ranking() RETURNS TABLE(score bigint,user_id uuid) LANGUAGE sql STABLE SET search_path='' AS $$ SELECT count(p.id) AS score,pr.id AS user_id FROM public.profiles pr LEFT JOIN public.posts p ON p.user_id=pr.id AND p.created_at>now()-interval '7 days' GROUP BY pr.id ORDER BY count(p.id) DESC LIMIT 10; $$;
CREATE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN INSERT INTO public.profiles(id,username,display_name) VALUES(new.id,coalesce(nullif(new.raw_user_meta_data->>'username',''),'vizinho')||'_'||replace(new.id::text,'-',''),coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'Novo vizinho')); INSERT INTO public.user_roles(user_id,role) VALUES(new.id,'user'); RETURN new; END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid,text),public.is_moderator_or_admin(uuid),public.is_blocked(uuid,uuid),public.calculate_affinity(uuid,uuid),public.calculate_weekly_ranking() TO authenticated,service_role;
NOTIFY pgrst,'reload schema';