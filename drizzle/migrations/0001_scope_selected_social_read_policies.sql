CREATE FUNCTION public.can_read_social_owner(owner_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT auth.uid() IS NOT NULL AND (owner_id=auth.uid() OR (owner_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=auth.uid() AND b.blocked_id=owner_id) OR (b.blocker_id=owner_id AND b.blocked_id=auth.uid()))));
$$;
REVOKE ALL ON FUNCTION public.can_read_social_owner(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_read_social_owner(uuid) TO authenticated,service_role;
CREATE FUNCTION public.can_read_social_posts(owner_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT public.can_read_social_owner(owner_id) AND (owner_id=auth.uid() OR coalesce((SELECT p.who_can_see_posts FROM public.privacy_settings p WHERE p.user_id=owner_id),'todos'::public.privacy_setting)='todos' OR (
 (SELECT p.who_can_see_posts FROM public.privacy_settings p WHERE p.user_id=owner_id)='amigos_de_amigos' AND (
 EXISTS(SELECT 1 FROM public.friendships f WHERE (f.user_id=auth.uid() AND f.friend_id=owner_id) OR (f.friend_id=auth.uid() AND f.user_id=owner_id)) OR
 EXISTS(SELECT 1 FROM public.friendships a JOIN public.friendships b ON (CASE WHEN a.user_id=auth.uid() THEN a.friend_id ELSE a.user_id END)=(CASE WHEN b.user_id=owner_id THEN b.friend_id ELSE b.user_id END)
 WHERE (a.user_id=auth.uid() OR a.friend_id=auth.uid()) AND (b.user_id=owner_id OR b.friend_id=owner_id)
 AND public.can_read_social_owner(CASE WHEN a.user_id=auth.uid() THEN a.friend_id ELSE a.user_id END))
 )));
$$;
REVOKE ALL ON FUNCTION public.can_read_social_posts(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_read_social_posts(uuid) TO authenticated,service_role;
ALTER POLICY profiles_read ON public.profiles USING (public.can_read_social_owner(id));
ALTER POLICY read_rows ON public.posts USING (public.can_read_social_posts(user_id));
ALTER POLICY read_rows ON public.albums USING (public.can_read_social_owner(user_id));
ALTER POLICY read_rows ON public.gallery_photos USING (public.can_read_social_owner(user_id) AND (album_id IS NULL OR EXISTS(SELECT 1 FROM public.albums a WHERE a.id=gallery_photos.album_id)));
ALTER POLICY read_rows ON public.user_achievements USING (public.can_read_social_owner(user_id));
ALTER POLICY read_rows ON public.friendships USING (public.can_read_social_owner(user_id) AND public.can_read_social_owner(friend_id));
ALTER POLICY read_rows ON public.scraps USING (public.can_read_social_owner(from_user_id) AND public.can_read_social_owner(to_user_id));
ALTER POLICY read_rows ON public.gifts USING (public.can_read_social_owner(from_user_id) AND public.can_read_social_owner(to_user_id));
ALTER POLICY read_rows ON public.testimonials USING (public.can_read_social_owner(from_user_id) AND public.can_read_social_owner(to_user_id));
ALTER POLICY read_rows ON public.comments USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.posts p WHERE p.id=comments.post_id));
ALTER POLICY read_rows ON public.post_likes USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.posts p WHERE p.id=post_likes.post_id));
ALTER POLICY read_rows ON public.community_members USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.communities c WHERE c.id=community_members.community_id AND public.can_read_social_owner(c.creator_id)));
ALTER POLICY read_rows ON public.club_posts USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.communities c WHERE c.id=club_posts.community_id AND public.can_read_social_owner(c.creator_id)));
ALTER POLICY read_rows ON public.club_post_comments USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.club_posts p WHERE p.id=club_post_comments.post_id));
ALTER POLICY read_rows ON public.club_post_likes USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.club_posts p WHERE p.id=club_post_likes.post_id));
ALTER POLICY read_rows ON public.videos USING (public.can_read_social_owner(user_id));
ALTER POLICY read_rows ON public.video_comments USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.videos v WHERE v.id=video_comments.video_id));
ALTER POLICY read_rows ON public.video_likes USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.videos v WHERE v.id=video_likes.video_id));
ALTER TABLE public.elections ADD COLUMN is_published boolean NOT NULL DEFAULT true;
COMMENT ON COLUMN public.elections.is_published IS 'City-visible election publication flag; existing elections remain published. Only existing moderator write policies may change this flag.';
ALTER POLICY read_rows ON public.elections USING (is_published OR public.is_moderator_or_admin(auth.uid()));
ALTER POLICY read_rows ON public.candidates USING (public.can_read_social_owner(user_id) AND EXISTS(SELECT 1 FROM public.elections e WHERE e.id=candidates.election_id));
ALTER POLICY read_rows ON public.polls USING (public.can_read_social_owner(created_by));
ALTER POLICY read_rows ON public.poll_options USING (EXISTS(SELECT 1 FROM public.polls p WHERE p.id=poll_options.poll_id));
NOTIFY pgrst,'reload schema';