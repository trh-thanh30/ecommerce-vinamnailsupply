ALTER TABLE "invoice_setting"
  ALTER COLUMN "brand_name" SET DEFAULT 'Vinam Nails Supply',
  ALTER COLUMN "business_address" SET DEFAULT 'EWM House, Regent Street, Liverpool, England. L3 7BN',
  ALTER COLUMN "contact_email" SET DEFAULT 'admin@vinamnailsupply.co.uk',
  ALTER COLUMN "seller_name" SET DEFAULT 'Vinam Nails Supply';

UPDATE "invoice_setting"
SET "brand_name" = 'Vinam Nails Supply'
WHERE "brand_name" = 'Moonshie Gel & Polish';

UPDATE "invoice_setting"
SET "business_address" = 'EWM House, Regent Street, Liverpool, England. L3 7BN'
WHERE "business_address" = 'Regent Street, Liverpool, United Kingdom, L3 7BN';

UPDATE "invoice_setting"
SET "contact_email" = 'admin@vinamnailsupply.co.uk'
WHERE "contact_email" = 'vinamsupply@gmail.com';

UPDATE "invoice_setting"
SET "seller_name" = 'Vinam Nails Supply'
WHERE "seller_name" = 'Moonshie Gel & Polish';

ALTER TABLE "storefront_setting"
  ALTER COLUMN "footer_config" SET DEFAULT '{"brand_description":"Elevating the nail industry with premium supplies and artistic innovation. Discover the standard of professional beauty.","explore_title":"Explore","explore_links":[{"label":"Contact Us","href":"/contact"},{"label":"Shipping & Returns","href":"/shipping"},{"label":"Terms & Conditions","href":"/terms"},{"label":"Privacy Policy","href":"/privacy"},{"label":"Cookie Policy","href":"/cookies"},{"label":"FAQs","href":"/faqs"}],"information_title":"Information","address":"EWM House, Regent Street, Liverpool, England. L3 7BN","phone":"+44 73 8370 8370","email":"admin@vinamnailsupply.co.uk","business_hours":["Mon - Fri: 9am - 6pm","Sat: 10am - 4pm"],"newsletter_title":"Newsletter","newsletter_description":"Join our exclusive list for the latest trends and professional offers.","copyright_name":"Vinam Nails Supply","copyright_note":"Made for the nail industry.","social_links":[{"platform":"instagram","href":"#"},{"platform":"facebook","href":"#"},{"platform":"twitter","href":"#"},{"platform":"youtube","href":"#"}]}';

UPDATE "storefront_setting"
SET "footer_config" = jsonb_set(
  "footer_config",
  '{address}',
  to_jsonb('EWM House, Regent Street, Liverpool, England. L3 7BN'::text),
  true
)
WHERE "footer_config"->>'address' = 'Regent Street, Liverpool, United Kingdom, L3 7BN';

UPDATE "storefront_setting"
SET "footer_config" = jsonb_set(
  "footer_config",
  '{phone}',
  to_jsonb('+44 73 8370 8370'::text),
  true
)
WHERE "footer_config"->>'phone' = '+44 7727 630150';

UPDATE "storefront_setting"
SET "footer_config" = jsonb_set(
  "footer_config",
  '{email}',
  to_jsonb('admin@vinamnailsupply.co.uk'::text),
  true
)
WHERE "footer_config"->>'email' = 'vinamsupply@gmail.com';

UPDATE "storefront_setting"
SET "footer_config" = jsonb_set(
  "footer_config",
  '{copyright_name}',
  to_jsonb('Vinam Nails Supply'::text),
  true
)
WHERE "footer_config"->>'copyright_name' = 'Nail Supplies';
