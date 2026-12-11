-- ZUNIK V2 demo content. These are public sample/test MP4 assets, not user uploads.
-- Run only on a fresh/demo database. Re-running is safe because IDs are stable.

INSERT OR IGNORE INTO users
  (id, username, email, password_hash, display_name, bio)
VALUES
  ('demo-creator-nature', 'natureframes', 'natureframes@demo.zunik.invalid', 'DEMO_ACCOUNT_NO_LOGIN', 'Nature Frames', 'Small moments from the natural world.'),
  ('demo-creator-travel', 'streetstories', 'streetstories@demo.zunik.invalid', 'DEMO_ACCOUNT_NO_LOGIN', 'Street Stories', 'Places, people, and journeys.'),
  ('demo-creator-food', 'tasteatlas', 'tasteatlas@demo.zunik.invalid', 'DEMO_ACCOUNT_NO_LOGIN', 'Taste Atlas', 'A little inspiration for food lovers.'),
  ('demo-creator-sport', 'playmaker', 'playmaker@demo.zunik.invalid', 'DEMO_ACCOUNT_NO_LOGIN', 'Playmaker', 'Sport highlights and practice clips.'),
  ('demo-creator-music', 'soundwave', 'soundwave@demo.zunik.invalid', 'DEMO_ACCOUNT_NO_LOGIN', 'Soundwave', 'Visuals with a rhythm.');

INSERT OR IGNORE INTO videos
  (id, user_id, caption, category, video_url, duration_seconds, file_size_bytes, status, visibility)
VALUES
  ('demo-video-01', 'demo-creator-nature', 'Big Buck Bunny — open sample video. #nature #animation', 'Nature', 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4', 60, 0, 'published', 'public'),
  ('demo-video-02', 'demo-creator-travel', 'Elephants Dream — open sample film. #travel #creative', 'Travel', 'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4', 60, 0, 'published', 'public'),
  ('demo-video-03', 'demo-creator-food', 'For Bigger Blazes — sample clip. #food #discover', 'Food', 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', 15, 0, 'published', 'public'),
  ('demo-video-04', 'demo-creator-travel', 'For Bigger Escapes — sample clip. #travel #explore', 'Travel', 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4', 15, 0, 'published', 'public'),
  ('demo-video-05', 'demo-creator-nature', 'For Bigger Fun — sample clip. #nature #fun', 'Nature', 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4', 15, 0, 'published', 'public'),
  ('demo-video-06', 'demo-creator-sport', 'For Bigger Joyrides — sample clip. #sports #action', 'Sports', 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4', 15, 0, 'published', 'public'),
  ('demo-video-07', 'demo-creator-sport', 'For Bigger Meltdowns — sample clip. #sports #energy', 'Sports', 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4', 15, 0, 'published', 'public'),
  ('demo-video-08', 'demo-creator-music', 'Sintel — open sample film. #music #cinema', 'Music', 'https://storage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4', 60, 0, 'published', 'public'),
  ('demo-video-09', 'demo-creator-travel', 'Subaru Outback — sample clip. #travel #roadtrip', 'Travel', 'https://storage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4', 15, 0, 'published', 'public'),
  ('demo-video-10', 'demo-creator-nature', 'Tears of Steel — open sample film. #nature #film', 'Nature', 'https://storage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', 60, 0, 'published', 'public');

INSERT OR IGNORE INTO hashtags (tag) VALUES
  ('nature'), ('animation'), ('travel'), ('creative'), ('food'),
  ('discover'), ('explore'), ('fun'), ('sports'), ('action'),
  ('energy'), ('music'), ('cinema'), ('roadtrip'), ('film');

INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-01', id FROM hashtags WHERE tag IN ('nature','animation');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-02', id FROM hashtags WHERE tag IN ('travel','creative');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-03', id FROM hashtags WHERE tag IN ('food','discover');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-04', id FROM hashtags WHERE tag IN ('travel','explore');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-05', id FROM hashtags WHERE tag IN ('nature','fun');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-06', id FROM hashtags WHERE tag IN ('sports','action');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-07', id FROM hashtags WHERE tag IN ('sports','energy');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-08', id FROM hashtags WHERE tag IN ('music','cinema');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-09', id FROM hashtags WHERE tag IN ('travel','roadtrip');
INSERT OR IGNORE INTO video_hashtags (video_id, hashtag_id)
SELECT 'demo-video-10', id FROM hashtags WHERE tag IN ('nature','film');

UPDATE hashtags
SET usage_count = (SELECT COUNT(*) FROM video_hashtags WHERE hashtag_id = hashtags.id);
