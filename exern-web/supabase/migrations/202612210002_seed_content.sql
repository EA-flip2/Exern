-- Seed current public site content so the switch looks identical.
-- Idempotent: upserts only; does not truncate live data.

insert into public.site_text (key, group_key, label, value, kind) values
  ('site.name', 'branding', 'Site name', 'Exern Group', 'text'),
  ('site.tagline', 'hero', 'Hero slogan', 'Powering Smart Digital Experiences', 'text'),
  ('site.tagline_highlight', 'hero', 'Hero slogan highlight', 'Smart Digital', 'text'),
  ('site.support', 'branding', 'Support blurb', 'NFC business cards, smart tags and tap-to-connect solutions for the way you work.', 'longtext'),
  ('site.phone', 'contact', 'Phone display', '026 564 6738', 'text'),
  ('site.phone_tel', 'contact', 'Phone tel link', '+233265646738', 'text'),
  ('site.email', 'contact', 'Email', 'support@exerngroup.com', 'text'),
  ('site.location', 'contact', 'Location', 'Ghana', 'text'),
  ('site.whatsapp', 'contact', 'WhatsApp number', '233265646738', 'text'),
  ('site.website', 'contact', 'Website URL', 'https://exerngroup.com/', 'url'),
  ('nav.home', 'header', 'Home label', 'Home', 'text'),
  ('nav.profile', 'header', 'Profile label', 'Profile', 'text'),
  ('cta.explore', 'hero', 'Explore button', 'Explore', 'text'),
  ('cta.enquire', 'contact', 'Enquire button', 'Enquire Now', 'text'),
  ('tabs.products', 'tabs', 'Products tab', 'Our Products', 'text'),
  ('tabs.why', 'tabs', 'Why Exern tab', 'Why Exern', 'text'),
  ('tabs.action', 'tabs', 'See It in Action tab', 'See It in Action', 'text'),
  ('products.cards.title', 'products', 'ExernCards title', 'ExernCards', 'text'),
  ('products.cards.description', 'products', 'ExernCards description', 'Smart NFC cards that share who you are with one tap.', 'longtext'),
  ('products.tags.title', 'products', 'Smart Tags title', 'Smart Exern Tags', 'text'),
  ('products.tags.description', 'products', 'Smart Tags description', 'Tap-to-connect tags for Wi-Fi, social links, payments and more.', 'longtext'),
  ('products.view_all', 'products', 'View all label', 'View all', 'text'),
  ('products.cards.page_title', 'products', 'Cards page title', 'ExernCards', 'text'),
  ('products.tags.page_title', 'products', 'Tags page title', 'Smart Exern Tags', 'text'),
  ('products.note.title', 'products', 'Make It Yours title', 'Make It Yours', 'text'),
  ('products.note.body', 'products', 'Make It Yours body', 'Tell us the finish, the name to print and the links you want behind every tap. Enquire and we will take it from there. There is no checkout on this site.', 'longtext'),
  ('products.note.cta', 'products', 'Make It Yours button', 'Enquire about a custom finish', 'text'),
  ('products.cards.note.body', 'products', 'Cards note', 'Want something unique? You can request custom Exern cards with your own design, colours and finish.', 'longtext'),
  ('products.cards.note.cta', 'products', 'Cards note button', 'Enquire About Custom Cards', 'text'),
  ('products.tags.note.body', 'products', 'Tags note', 'The symbols, colours and shapes of your Exern tags can all be customised to fit your brand or style.', 'longtext'),
  ('products.tags.note.cta', 'products', 'Tags note button', 'Enquire About Custom Tags', 'text'),
  ('products.cards.gold.title', 'products', 'Gold card title', 'Gold ExernCard', 'text'),
  ('products.cards.gold.description', 'products', 'Gold card description', 'A metal NFC card that opens your profile with a single tap.', 'longtext'),
  ('products.cards.navy.title', 'products', 'Navy card title', 'Navy ExernCard', 'text'),
  ('products.cards.navy.description', 'products', 'Navy card description', 'A deep navy card for a sharp, quiet first impression.', 'longtext'),
  ('products.cards.silver.title', 'products', 'Silver card title', 'Silver ExernCard', 'text'),
  ('products.cards.silver.description', 'products', 'Silver card description', 'A brushed silver card that shares who you are, instantly.', 'longtext'),
  ('products.cards.enquire', 'products', 'Card enquire label', 'Enquire', 'text'),
  ('events.title', 'events', 'Events section title', 'Our Events', 'text'),
  ('events.subtitle', 'events', 'Events section subtitle', 'Moments where Exern brought smart connections to life.', 'longtext'),
  ('events.view', 'events', 'View event label', 'View event', 'text'),
  ('faq.title', 'footer', 'FAQ title', 'Frequently Asked Questions', 'text'),
  ('partners.title', 'footer', 'Partners title', 'Our Partners & Sponsors', 'text'),
  ('contact.title', 'footer', 'Connect title', 'Connect with us', 'text'),
  ('profile.title', 'profile', 'Profile page title', 'Profile', 'text'),
  ('profile.body', 'profile', 'Profile page body', 'A public profile page is on the way. Enquire and we will help you set one up.', 'longtext'),
  ('action.title', 'action', 'See It in Action title', 'See It in Action', 'text'),
  ('action.subtitle', 'action', 'See It in Action subtitle', 'Watch how a tap turns into a connection, then follow the three steps.', 'longtext'),
  ('action.video_note', 'action', 'Video placeholder note', 'Video coming soon. Add the file at public/videos/how-to.mp4, then set videoReady to true in lib/site.ts.', 'text'),
  ('action.step1', 'action', 'Step 1', '1. Tap your card on a phone', 'text'),
  ('action.step2', 'action', 'Step 2', '2. Your profile opens instantly', 'text'),
  ('action.step3', 'action', 'Step 3', '3. Save or connect with one touch', 'text'),
  ('legal.rights', 'footer', 'Copyright line', '© 2026 Exern Group. All rights reserved.', 'text')
on conflict (key) do update set
  group_key = excluded.group_key,
  label = excluded.label,
  kind = excluded.kind,
  value = case
    when public.site_text.value is distinct from '' then public.site_text.value
    else excluded.value
  end;

insert into public.site_images (slot_key, group_key, device, storage_path, alt, sort_order) values
  ('hero.background', 'hero', 'desktop', 'hero/desktop-hero-wide.webp', 'Someone sharing an Exern card', 0),
  ('hero.background', 'hero', 'mobile', 'hero/mobile-hero-portrait.webp', 'Someone sharing an Exern card', 0),
  ('products.cards.tile', 'products', 'shared', 'products/shared-card-pocket.jpg', 'A gold ExernCard held against a jacket pocket', 0),
  ('products.tags.tile', 'products', 'desktop', 'products/desktop-tags.jpg', 'Exern smart tags for calls, social links and Wi-Fi', 0),
  ('products.tags.tile', 'products', 'mobile', 'products/mobile-tags-mobile.jpg', 'Exern smart tags for calls, social links and Wi-Fi', 0),
  ('products.cards.gold', 'products', 'shared', 'products/shared-card-gold-flat.jpg', 'Gold ExernCard printed with the name Emmanuel Anyimah', 0),
  ('products.cards.navy', 'products', 'shared', 'products/shared-card-navy.jpg', 'Navy ExernCard printed with the name Edna Osei', 0),
  ('products.cards.silver', 'products', 'shared', 'products/shared-card-silver.jpg', 'Silver ExernCard printed with the name Mr. Muniru Yussif', 0),
  ('products.tags.carousel', 'products', 'shared', 'tags/shared-tags-1.jpg', 'Four Exern tags on a table for a call, Instagram, TikTok and Wi-Fi', 0),
  ('products.tags.carousel', 'products', 'shared', 'tags/shared-tags-2.jpg', 'Two round Ghana Revenue Authority Exern tags on a print bed', 1),
  ('products.tags.carousel', 'products', 'shared', 'tags/shared-tags-3.jpg', 'Two round Mustard Seed Exern tags on a print bed', 2),
  ('why.slide.1', 'why', 'desktop', 'why/desktop-slide-1.webp', 'Why Exern slide background', 0),
  ('why.slide.1', 'why', 'mobile', 'why/mobile-slide-1.webp', 'Why Exern slide background', 0),
  ('why.slide.2', 'why', 'desktop', 'why/desktop-slide-2.webp', 'Why Exern slide background', 0),
  ('why.slide.2', 'why', 'mobile', 'why/mobile-slide-2.webp', 'Why Exern slide background', 0),
  ('why.slide.3', 'why', 'desktop', 'why/desktop-slide-3.webp', 'Why Exern slide background', 0),
  ('why.slide.3', 'why', 'mobile', 'why/mobile-slide-3.webp', 'Why Exern slide background', 0),
  ('why.slide.4', 'why', 'desktop', 'why/desktop-slide-4.webp', 'Why Exern slide background', 0),
  ('why.slide.4', 'why', 'mobile', 'why/mobile-slide-4.webp', 'Why Exern slide background', 0),
  ('branding.logo', 'branding', 'shared', 'branding/shared-logo.png', 'Exern Group', 0),
  ('branding.favicon', 'branding', 'shared', 'branding/shared-favicon.ico', 'Exern Group', 0),
  ('partners.print-planet', 'partners', 'shared', 'partners/shared-print-planet.png', 'Print Planet', 0)
on conflict (slot_key, device, sort_order) do update set
  group_key = excluded.group_key,
  alt = excluded.alt,
  storage_path = case
    when public.site_images.storage_path is distinct from '' then public.site_images.storage_path
    else excluded.storage_path
  end;

insert into public.slides (id, sort_order, headline, highlight_text, body, icon) values
  ('11111111-1111-1111-1111-111111111111', 0, 'Elevate Every First Impression', 'First Impression', 'One tap shares who you are, instantly and professionally.', 'impression'),
  ('22222222-2222-2222-2222-222222222222', 1, 'Your Profile, Always Up to Date', 'Up to Date', 'Manage your professional or personal profile in one place and change it anytime without reprinting.', 'profile'),
  ('33333333-3333-3333-3333-333333333333', 2, 'Cost-Effective by Design', 'Cost-Effective', 'One smart card replaces thousands of paper cards.', 'cost'),
  ('44444444-4444-4444-4444-444444444444', 3, 'Grow Your Network', 'Network', 'Every tap turns a meeting into a lasting connection.', 'network')
on conflict (id) do nothing;

insert into public.events (id, title, date_label, location, summary, description, details, cover_path, sort_order, is_published) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Pentecost Business Fair', '11–12 December 2026', '[Location]', 'Exern bought a table and made sales across the two days.', 'Exern bought a table at the Pentecost Business Fair and made sales between 11 and 12 December 2026.', '[Event details]', 'events/shared-pentecost-business-fair.webp', 0, true),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Eddy Tales Stage Plays', '19 December 2026', '[Location]', 'Exern sponsored the show, then made sales and incredible leads afterwards.', 'Exern was a sponsor of the Eddy Tales stage play. After the show, Exern made sales and incredible leads.', '[Event details]', 'events/shared-eddy-tales-stage-plays.webp', 1, true),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Christmas', '[Date]', '[Location]', '[Short description of the event]', '[Full description of the event]', '[Event details]', 'events/shared-christmas.webp', 2, true)
on conflict (id) do nothing;

insert into public.event_images (event_id, storage_path, sort_order)
select 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'events/shared-christmas.webp', 0
where not exists (
  select 1 from public.event_images
  where event_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' and sort_order = 0
);

insert into public.faqs (question, answer, sort_order, is_published)
select v.question, v.answer, v.sort_order, true
from (values
  ('What is an ExernCard?', 'An ExernCard is a smart NFC business card. One tap shares your contact details, portfolio and payment info with the person in front of you.', 0),
  ('Do I need an app to use it?', 'People receiving your card do not need an Exern app. A phone with NFC reads the card and opens your profile in the browser.', 1),
  ('Does it work on all phones?', 'It works with most modern smartphones that have NFC, including recent iPhones and Android phones. Phones without NFC cannot read the card.', 2),
  ('Can I update my details after purchase?', 'Yes. You manage your professional or personal profile in one place and change it anytime, without reprinting the card.', 3),
  ('How long does an order take?', 'Timing depends on the finish and the quantity. Enquire and we will confirm a delivery window for your order. There is no checkout on this site.', 4),
  ('How do I place an order?', 'Use Enquire Now or message us on WhatsApp. Tell us the card or tag you want and we will take it from there.', 5)
) as v(question, answer, sort_order)
where not exists (select 1 from public.faqs f where f.question = v.question);

insert into public.social_links (platform, url, sort_order, is_visible)
select v.platform, v.url, v.sort_order, v.is_visible
from (values
  ('instagram', 'https://www.instagram.com/exern_group', 0, true),
  ('linkedin', 'https://www.linkedin.com/company/exern-group/', 1, true),
  ('tiktok', 'https://www.tiktok.com/@exerngroup', 2, true),
  ('whatsapp', 'https://wa.me/233265646738', 3, true),
  ('website', 'https://exerngroup.com/', 4, true),
  ('facebook', '', 5, false),
  ('x', '', 6, false)
) as v(platform, url, sort_order, is_visible)
where not exists (select 1 from public.social_links s where s.platform = v.platform);

insert into public.partners (name, url, logo_path, sort_order, is_visible)
select 'Print Planet', 'https://printplanetghana.com/', 'partners/shared-print-planet.png', 0, true
where not exists (select 1 from public.partners p where p.name = 'Print Planet');
