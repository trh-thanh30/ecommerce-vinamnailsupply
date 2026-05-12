CREATE TABLE "storefront_setting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "home_best_sellers_limit" INTEGER NOT NULL DEFAULT 20,
    "home_latest_products_limit" INTEGER NOT NULL DEFAULT 20,
    "header_category_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "footer_config" JSONB NOT NULL DEFAULT '{"brand_description":"Elevating the nail industry with premium supplies and artistic innovation. Discover the standard of professional beauty.","explore_title":"Explore","explore_links":[{"label":"Contact Us","href":"/contact"},{"label":"Shipping & Returns","href":"/shipping"},{"label":"Terms & Conditions","href":"/terms"},{"label":"Privacy Policy","href":"/privacy"},{"label":"Cookie Policy","href":"/cookies"},{"label":"FAQs","href":"/faqs"}],"information_title":"Information","address":"Regent Street, Liverpool, United Kingdom, L3 7BN","phone":"+44 7727 630150","email":"vinamsupply@gmail.com","business_hours":["Mon - Fri: 9am - 6pm","Sat: 10am - 4pm"],"newsletter_title":"Newsletter","newsletter_description":"Join our exclusive list for the latest trends and professional offers.","copyright_name":"Nail Supplies","copyright_note":"Made for the nail industry.","social_links":[{"platform":"instagram","href":"#"},{"platform":"facebook","href":"#"},{"platform":"twitter","href":"#"},{"platform":"youtube","href":"#"}]}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "storefront_setting_pkey" PRIMARY KEY ("id")
);
