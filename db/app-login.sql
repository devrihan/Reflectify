-- What the website's own database login may do. Run after community.sql, once the role exists:
--   create role reflectify_app login password '...' connection limit 10;
-- It cannot make moderators, edit post text, or change the record of decisions.
revoke all on all tables in schema reflectify from reflectify_app;
grant usage on schema reflectify to reflectify_app;
grant select on all tables in schema reflectify to reflectify_app;
grant insert (key_hash), update (banned_at), delete on reflectify.members to reflectify_app;
grant insert (member_id, topic, body), update (status, reviewed_at), delete on reflectify.posts to reflectify_app;
grant insert, update (kind), delete on reflectify.support to reflectify_app;
grant insert (post_id, member_id, reason) on reflectify.reports to reflectify_app;
grant insert (moderator_id, post_id, decision) on reflectify.decisions to reflectify_app;
grant insert (source), delete on reflectify.joins to reflectify_app;
