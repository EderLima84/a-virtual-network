import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Integration tests use three temporary Cloud Auth users and remove all fixtures.
// SECURITY_TEST_USER_A must match the current lovable auth-session test session.
const connection = process.env.SUPABASE_DB_URL;
const users = ['SECURITY_TEST_USER_A', 'SECURITY_TEST_USER_B', 'SECURITY_TEST_USER_C']
  .map((name) => process.env[name]);
const available = Boolean(connection && users.every((id) => /^[a-f0-9-]{36}$/.test(id ?? '')));
const selected = ['scraps', 'user_achievements', 'post_likes', 'gifts', 'posts',
  'gallery_photos', 'club_post_likes', 'community_members', 'candidates', 'profiles',
  'comments', 'video_likes', 'club_posts', 'video_comments', 'testimonials',
  'poll_options', 'elections', 'friendships', 'club_post_comments', 'albums', 'videos', 'polls'];

function run(sql) {
  if (!connection) throw new Error('Cloud test connection is required');
  const url = new URL(connection);
  const result = spawnSync('psql', ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1'], {
    input: sql, encoding: 'utf8', timeout: 20000,
    env: { ...process.env, PGHOST: url.hostname, PGPORT: url.port || '5432',
      PGDATABASE: url.pathname.slice(1), PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: decodeURIComponent(url.password), PGCONNECT_TIMEOUT: '10' },
  });
  expect(result.status, result.stderr || 'Database test failed').toBe(0);
  return result.stdout.trim().split('\n').filter(Boolean);
}

function fixtures() {
  const [a, b, c] = users;
  const ids = Object.fromEntries(selected.map((table) => [table, randomUUID()]));
  ids.profiles = b;
  const community = randomUUID();
  const achievement = randomUUID();
  const sql = `
    INSERT INTO public.achievements(id,name,description,points) VALUES('${achievement}','Test','Test',0);
    INSERT INTO public.albums(id,user_id,name) VALUES('${ids.albums}','${b}','Test');
    INSERT INTO public.posts(id,user_id,content) VALUES('${ids.posts}','${b}','Security fixture');
    INSERT INTO public.comments(id,user_id,post_id,content) VALUES('${ids.comments}','${b}','${ids.posts}','Test');
    INSERT INTO public.post_likes(id,user_id,post_id) VALUES('${ids.post_likes}','${b}','${ids.posts}');
    INSERT INTO public.gallery_photos(id,user_id,album_id,photo_url) VALUES('${ids.gallery_photos}','${b}','${ids.albums}','test');
    INSERT INTO public.user_achievements(id,user_id,achievement_id) VALUES('${ids.user_achievements}','${b}','${achievement}');
    INSERT INTO public.friendships(id,user_id,friend_id) VALUES('${ids.friendships}','${b}','${c}');
    INSERT INTO public.scraps(id,from_user_id,to_user_id,content) VALUES('${ids.scraps}','${b}','${c}','Test');
    INSERT INTO public.gifts(id,from_user_id,to_user_id,gift_type) VALUES('${ids.gifts}','${b}','${c}','Test');
    INSERT INTO public.testimonials(id,from_user_id,to_user_id,content) VALUES('${ids.testimonials}','${b}','${c}','Test');
    INSERT INTO public.communities(id,creator_id,name,category) VALUES('${community}','${b}','Test','Test');
    INSERT INTO public.community_members(id,user_id,community_id) VALUES('${ids.community_members}','${b}','${community}');
    INSERT INTO public.club_posts(id,user_id,community_id,content) VALUES('${ids.club_posts}','${b}','${community}','Test');
    INSERT INTO public.club_post_comments(id,user_id,post_id,content) VALUES('${ids.club_post_comments}','${b}','${ids.club_posts}','Test');
    INSERT INTO public.club_post_likes(id,user_id,post_id) VALUES('${ids.club_post_likes}','${b}','${ids.club_posts}');
    INSERT INTO public.videos(id,user_id,title,video_url) VALUES('${ids.videos}','${b}','Test','test');
    INSERT INTO public.video_comments(id,user_id,video_id,content) VALUES('${ids.video_comments}','${b}','${ids.videos}','Test');
    INSERT INTO public.video_likes(id,user_id,video_id) VALUES('${ids.video_likes}','${b}','${ids.videos}');
    INSERT INTO public.elections(id,title,description,position,start_date,end_date) VALUES('${ids.elections}','Test','Test','Test',now(),now()+interval '1 day');
    INSERT INTO public.candidates(id,user_id,election_id,proposal) VALUES('${ids.candidates}','${b}','${ids.elections}','Test');
    INSERT INTO public.polls(id,created_by,title,description,end_date) VALUES('${ids.polls}','${b}','Test','Test',now()+interval '1 day');
    INSERT INTO public.poll_options(id,poll_id,option_text) VALUES('${ids.poll_options}','${ids.polls}','Test');
  `;
  return { a, b, c, ids, sql, community, achievement };
}

function readAsVisitor(ids, changes = []) {
  const script = `
import asyncio, json, sys
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True)
  context=await signed_in_context(browser)
  page=await context.new_page()
  await page.goto('http://localhost:8080/dashboard', wait_until='networkidle')
  result=await page.evaluate('''async ({ids,changes}) => {
   const {supabase}=await import('/src/integrations/supabase/client.ts');
   const {data:session}=await supabase.auth.getSession();
   if (!session.session) throw new Error('Test visitor must be signed in');
   for (const change of changes) {
    const query=supabase.from(change.table);
    const result=change.operation==='insert'
      ? await query.insert(change.row)
      : await query.delete().eq('id',change.id);
    if(result.error) throw new Error('Visitor mutation failed for '+change.table);
   }
   const output={};
   for (const [table,id] of Object.entries(ids)) {
    const {data,error}=await supabase.from(table).select('id').eq('id',id);
    if(error) throw new Error('Visitor read failed for '+table);
    output[table]=data.length;
   }
   return output;
  }''', json.loads(sys.stdin.read()))
  print(json.dumps(result))
  await browser.close()
asyncio.run(main())`;
  const result = spawnSync('python3', ['-c', script], {
    input: JSON.stringify({ ids, changes }), encoding: 'utf8', timeout: 60000,
  });
  expect(result.status, result.stderr || 'Signed-in visitor check failed').toBe(0);
  return JSON.parse(result.stdout.trim());
}

describe.skipIf(!available)('Selected Cloud read protections (visitor accounts)', () => {
  const f = fixtures();
  const hiddenElection = randomUUID();
  const hiddenCandidate = randomUUID();
  const ownPost = randomUUID();
  const friendsPost = randomUUID();
  const block = randomUUID();
  const moderatorRole = randomUUID();
  let visible;
  let restricted;

  beforeAll(() => {
    run(`${f.sql}
      INSERT INTO public.posts(id,user_id,content) VALUES('${ownPost}','${f.a}','Security owner fixture');
      INSERT INTO public.elections(id,title,description,position,start_date,end_date,is_published)
        VALUES('${hiddenElection}','Test','Test','Test',now(),now()+interval '1 day',false);
      INSERT INTO public.candidates(id,user_id,election_id,proposal)
        VALUES('${hiddenCandidate}','${f.b}','${hiddenElection}','Test');`);
    visible = readAsVisitor(f.ids);
    restricted = readAsVisitor({ ...f.ids, elections: hiddenElection }, [
      { table: 'user_blocks', operation: 'insert', row: { id: block, blocker_id: f.a, blocked_id: f.b } },
    ]);
    readAsVisitor({}, [{ table: 'user_blocks', operation: 'delete', id: block }]);
  }, 120000);

  afterAll(() => {
    const cleanup = selected.filter((table) => table !== 'profiles').reverse()
      .map((table) => `DELETE FROM public.${table} WHERE id='${f.ids[table]}';`).join('\n');
    // Parent deletions may cascade; every delete still names only fixture IDs.
    // The sandbox may insert fixtures but cannot delete as another visitor.
    // Apply this exact cleanup through the Cloud data-change tool after the run.
    mkdirSync('/tmp/browser/security', { recursive: true });
    writeFileSync('/tmp/browser/security/cleanup.sql', `DELETE FROM public.user_blocks WHERE id='${block}';
      DELETE FROM public.user_roles WHERE id='${moderatorRole}';
      DELETE FROM public.privacy_settings WHERE user_id IN ('${f.a}','${f.b}','${f.c}');
      DELETE FROM public.friendships WHERE user_id='${f.a}' AND friend_id='${f.b}';
      DELETE FROM public.candidates WHERE id='${hiddenCandidate}';
      DELETE FROM public.elections WHERE id='${hiddenElection}';
      DELETE FROM public.posts WHERE id='${ownPost}';
      DELETE FROM public.posts WHERE id='${friendsPost}';
      ${cleanup}
      DELETE FROM public.communities WHERE id='${f.community}';
      DELETE FROM public.achievements WHERE id='${f.achievement}';`);
  });

  for (const table of selected) {
    it(`${table}: public content stays visible, blocked or unpublished content is hidden`, () => {
      expect(visible[table]).toBe(1);
      expect(restricted[table]).toBe(0);
    });
  }

  it('Only the owner can read posts set to Ninguém', () => {
    run(`INSERT INTO public.privacy_settings(user_id,who_can_see_posts) VALUES('${f.b}','ninguem'),('${f.a}','ninguem');`);
    expect(readAsVisitor({ posts: f.ids.posts }).posts).toBe(0);
    expect(readAsVisitor({ posts: ownPost }).posts).toBe(1);
  }, 120000);

  it('Friends of friends can read restricted posts, unrelated users cannot', () => {
    run(`INSERT INTO public.privacy_settings(user_id,who_can_see_posts) VALUES('${f.c}','amigos_de_amigos');
      INSERT INTO public.posts(id,user_id,content) VALUES('${friendsPost}','${f.c}','Security friends fixture');`);
    expect(readAsVisitor({ posts: friendsPost }).posts).toBe(0);
    run(`INSERT INTO public.friendships(user_id,friend_id) VALUES('${f.a}','${f.b}');`);
    expect(readAsVisitor({ posts: friendsPost }).posts).toBe(1);
  }, 120000);

  for (const table of ['comments', 'post_likes']) {
    it(`${table}: private parent posts hide associated interactions`, () => {
      expect(readAsVisitor({ [table]: f.ids[table] })[table]).toBe(0);
    }, 60000);
  }

  it('Unpublished elections hide candidacies but remain visible to moderators', () => {
    expect(readAsVisitor({ candidates: hiddenCandidate, elections: hiddenElection }))
      .toEqual({ candidates: 0, elections: 0 });
    run(`INSERT INTO public.user_roles(id,user_id,role) VALUES('${moderatorRole}','${f.a}','moderator');`);
    expect(readAsVisitor({ elections: hiddenElection }).elections).toBe(1);
  }, 120000);

  it('Unselected permissive policies are unchanged', () => {
    const output = run(`SELECT count(*) FROM pg_policies WHERE schemaname='public'
      AND tablename IN ('achievements','announcements','communities','club_events')
      AND policyname='read_rows' AND cmd='SELECT' AND qual='true';`);
    expect(output).toEqual(['4']);
  });
});