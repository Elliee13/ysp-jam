-- Optional demo seed data.
-- Run this only after schema.sql and rls.sql on a fresh or demo-oriented database.

insert into public.chapters (id, name, location, chapter_head, contact_email, description)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'YSP Manila',
    'Manila',
    'Alyssa Cruz',
    'manila@ysp-demo.org',
    'Metro Manila chapter focused on youth leadership, community outreach, and service projects.'
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'YSP Cebu',
    'Cebu City',
    'Mark Santos',
    'cebu@ysp-demo.org',
    'Cebu chapter supporting volunteer mobilization, civic action, and local chapter development.'
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    'YSP Davao',
    'Davao City',
    'Nina Reyes',
    'davao@ysp-demo.org',
    'Davao chapter working on youth participation, service learning, and community-building activities.'
  )
on conflict (id) do nothing;

insert into public.programs (id, title, description, image_url)
values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Community Service Caravan',
    'A chapter-led outreach program that connects youth volunteers with barangay-based service activities and local partner organizations.',
    null
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Youth Leadership Workshop',
    'A practical training series on leadership, teamwork, communication, and project planning for emerging student leaders.',
    null
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'Campus Volunteer Drive',
    'A recruitment and orientation campaign designed to introduce students to YSP membership and volunteer opportunities.',
    null
  )
on conflict (id) do nothing;

insert into public.chapter_updates (id, chapter_id, title, content)
values
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    '11111111-1111-1111-1111-111111111111',
    'Manila orientation completed',
    'The Manila chapter completed its volunteer orientation and is preparing for its first community service caravan.'
  ),
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    '22222222-2222-2222-2222-222222222222',
    'Cebu school outreach launch',
    'The Cebu chapter launched its campus outreach schedule and opened volunteer signups for partner schools.'
  ),
  (
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    '33333333-3333-3333-3333-333333333333',
    'Davao planning session',
    'The Davao chapter held a planning session for its next leadership workshop and community activity calendar.'
  )
on conflict (id) do nothing;
