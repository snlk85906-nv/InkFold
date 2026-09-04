-- ============================================================================
-- CERVICAL PRO — COMPLETE PRODUCTION SEED SCRIPT (AUTO-GENERATED UUIDs)
-- Run this in Supabase SQL Editor to populate all tables with rich, real data.
-- ============================================================================

-- Ensure pgcrypto extension is available for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. SEED CATEGORIES (IDs are auto-generated via gen_random_uuid())
-- ============================================================================
INSERT INTO categories (name, slug, description, image_url, sort_order, is_active, meta_title, meta_description)
VALUES
  (
    'Cervical Devices',
    'cervical-devices',
    'Orthopedic neck stretchers, traction collars, and decompression devices engineered for instant pain relief.',
    'https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158',
    1,
    true,
    'Cervical Devices & Neck Traction — Cervical Pro',
    'Doctor-recommended cervical decompression devices for natural, drug-free neck pain relief.'
  ),
  (
    'Lumbar Support',
    'lumbar-support',
    'Ergonomic memory foam cushions, air traction belts, and back supports for daily office and home sitting.',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80',
    2,
    true,
    'Lumbar Support & Back Cushions — Cervical Pro',
    'Anatomical lumbar support cushions designed to relieve lower back stiffness and sciatica.'
  ),
  (
    'Massage & Recovery',
    'massage-tools',
    'High-torque percussion massage guns, heated neck rollers, and acupressure therapy tools.',
    'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80',
    3,
    true,
    'Massage & Muscle Recovery Tools — Cervical Pro',
    'Deep tissue percussion and thermal rollers for rapid post-workout and daily neck recovery.'
  ),
  (
    'Ergonomic Pillows',
    'ergonomic-pillows',
    'Cooling gel orthopedic memory foam cervical contour pillows for pain-free restorative sleep.',
    'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80',
    4,
    true,
    'Orthopedic Cervical Contour Pillows — Cervical Pro',
    'Contour pillows engineered to maintain natural cervical spine curvature all night.'
  ),
  (
    'Posture Correctors',
    'posture-correctors',
    'Breathable adjustable clavicle braces and spinal posture trainers for slouch-free living.',
    'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80',
    5,
    true,
    'Posture Correctors & Upper Back Braces — Cervical Pro',
    'Discreet, comfortable upper back braces that retrain muscle memory and correct slouching.'
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

-- ============================================================================
-- 2. SEED PRODUCTS (Category ID resolved dynamically by category slug)
-- ============================================================================
INSERT INTO products (
  name, slug, short_description, description, category_id,
  base_price, compare_at_price, cost_price, sku, barcode, stock_quantity,
  low_stock_threshold, weight_grams, is_active, is_featured, is_taxable, tax_rate,
  tags, meta_title, meta_description, sales_count, avg_rating, review_count
)
VALUES
  (
    'CervicalPro™ Smart Neck Traction Device',
    'cervicalpro-traction-device',
    'Doctor-recommended three-way cervical spine decompression for instant, long-lasting neck and shoulder pain relief.',
    '<p>The <strong>CervicalPro™ Smart Neck Traction Device</strong> is engineered in collaboration with leading orthopedic specialists to safely decompress the cervical vertebrae (C1–C7), expand intervertebral disc spaces, and relieve pinched nerve roots.</p><p>By utilizing ergonomic multi-tier pneumatic chambers and anatomical curve contouring, it gently elevates the weight of your head off your neck, stimulating nutrient-rich blood flow and facilitating deep muscle relaxation.</p><h3>Key Clinical Benefits:</h3><ul><li>Decompresses pinched cervical discs in under 15 minutes</li><li>Relieves tension headaches, tech-neck stiffness, and upper shoulder spasms</li><li>Restores the natural 20° anatomical cervical lordosis curve</li><li>100% skin-safe, breathable velour lining with adjustable micro-straps</li></ul>',
    (SELECT id FROM categories WHERE slug = 'cervical-devices' LIMIT 1),
    1499.00, 3999.00, 520.00, 'CP-TRAC-01', '8901234567890', 48,
    8, 350, true, true, true, 18.00,
    ARRAY['bestseller', 'traction', 'doctor-choice', 'neck', 'pain-relief'],
    'CervicalPro™ Smart Neck Traction Device — Cervical Pro',
    'Doctor-recommended three-way cervical spine decompression for pain-free living.',
    5240, 4.9, 1420
  ),
  (
    'SpineAlign™ Ergonomic Memory Foam Lumbar Support',
    'spinealign-lumbar-support',
    'Anatomical lumbar curve cushion engineered for all-day office and driving comfort.',
    '<p>Engineered with 100% high-density responsive memory foam, the <strong>SpineAlign™ Lumbar Support Cushion</strong> contours to your lower back curvature (L1–L5), preventing slouching and reducing disc pressure while sitting.</p>',
    (SELECT id FROM categories WHERE slug = 'lumbar-support' LIMIT 1),
    1299.00, 2499.00, 450.00, 'CP-LUMB-02', '8901234567891', 32,
    10, 550, true, true, true, 18.00,
    ARRAY['lumbar', 'ergonomic', 'office', 'back-support', 'sciatica'],
    'SpineAlign™ Ergonomic Lumbar Support Cushion — Cervical Pro',
    'Anatomical lumbar memory foam cushion for pain-free office and car seating.',
    3180, 4.8, 890
  ),
  (
    'DeepRelief™ Percussion Muscle Massage Gun',
    'deeprelief-massage-gun',
    'High-torque brushless motor delivering deep tissue relief across 6 customizable speed levels.',
    '<p>The <strong>DeepRelief™ Percussion Massage Gun</strong> delivers 3200 RPM of deep tissue vibration to break up stubborn myofascial adhesions, improve lymphatic drainage, and accelerate muscle recovery.</p>',
    (SELECT id FROM categories WHERE slug = 'massage-tools' LIMIT 1),
    2499.00, 4999.00, 850.00, 'CP-MASS-03', '8901234567892', 19,
    5, 780, true, true, true, 18.00,
    ARRAY['massage', 'recovery', 'bestseller', 'percussion', 'deep-tissue'],
    'DeepRelief™ Percussion Muscle Massage Gun — Cervical Pro',
    'Professional deep tissue muscle massage gun with 6 speed heads.',
    2490, 4.9, 640
  ),
  (
    'TheraCurve™ Orthopedic Cervical Contour Pillow',
    'theracurve-orthopedic-pillow',
    'Cooling gel memory foam pillow providing optimal spinal alignment in all sleeping positions.',
    '<p>The <strong>TheraCurve™ Orthopedic Contour Pillow</strong> features dual-height ergonomic contours (4.7” and 3.9”) crafted to cradle your neck, reduce morning stiffness, and eliminate sleep-induced headaches.</p>',
    (SELECT id FROM categories WHERE slug = 'ergonomic-pillows' LIMIT 1),
    1899.00, 3499.00, 680.00, 'CP-PILL-04', '8901234567893', 26,
    8, 920, true, true, true, 18.00,
    ARRAY['pillow', 'sleep', 'cervical', 'contour', 'memory-foam'],
    'TheraCurve™ Orthopedic Cervical Contour Pillow — Cervical Pro',
    'Memory foam orthopedic contour pillow for deep, pain-free sleep.',
    4120, 4.9, 910
  ),
  (
    'PosturePro™ Clavicle Support & Posture Corrector',
    'posturepro-posture-corrector',
    'Breathable, adjustable upper back brace for natural slouch prevention and muscle memory retraining.',
    '<p>Wear the <strong>PosturePro™ Corrector</strong> for just 20 to 30 minutes daily to naturally pull back rounded shoulders, align the clavicle, and prevent chronic hunching.</p>',
    (SELECT id FROM categories WHERE slug = 'posture-correctors' LIMIT 1),
    999.00, 1999.00, 290.00, 'CP-POST-05', '8901234567894', 55,
    12, 180, true, true, true, 18.00,
    ARRAY['posture', 'brace', 'clavicle', 'slouching', 'upper-back'],
    'PosturePro™ Clavicle Support & Posture Corrector — Cervical Pro',
    'Adjustable lightweight posture corrector for daily spinal wellness.',
    3890, 4.7, 520
  ),
  (
    'ThermaRoll™ Heated Vibrating Neck Roller',
    'thermaroll-heated-neck-roller',
    'Infrared soothing heat combined with dual rotating acupressure therapy rollers.',
    '<p>The <strong>ThermaRoll™ Heated Neck Roller</strong> combines 42°C constant thermal therapy with bi-directional shiatsu kneading nodes for fast relief of tight trapezius muscles.</p>',
    (SELECT id FROM categories WHERE slug = 'massage-tools' LIMIT 1),
    2199.00, 3999.00, 780.00, 'CP-ROLL-06', '8901234567895', 14,
    4, 620, true, false, true, 18.00,
    ARRAY['roller', 'heat', 'acupressure', 'neck', 'shiatsu'],
    'ThermaRoll™ Heated Vibrating Neck Roller — Cervical Pro',
    'Thermal infrared acupressure roller for rapid trapezius knot release.',
    1240, 4.8, 310
  ),
  (
    'InflataCare™ 3-Tube Inflatable Neck Decompression Collar',
    'inflatacare-cervical-collar',
    'Portable pneumatic cervical air traction stretcher for fast pinch-nerve decompression.',
    '<p>Featuring triple-tier velvet air chambers and a fast-action brass valve pump, the <strong>InflataCare™ Collar</strong> allows customizable traction decompression anywhere at home or during travel.</p>',
    (SELECT id FROM categories WHERE slug = 'cervical-devices' LIMIT 1),
    1199.00, 2299.00, 380.00, 'CP-INFL-07', '8901234567896', 42,
    10, 260, true, false, true, 18.00,
    ARRAY['traction', 'inflatable', 'cervical', 'travel', 'collar'],
    'InflataCare™ Inflatable Neck Decompression Collar — Cervical Pro',
    'Portable 3-tier air traction neck collar for home & travel.',
    1890, 4.8, 420
  ),
  (
    'LumbarCare™ Air Traction Lower Back Belt',
    'lumbarcare-traction-belt',
    'Clinical-grade expandable lumbar traction belt providing spinal decompression and pain release.',
    '<p>The <strong>LumbarCare™ Belt</strong> expands vertically by 7cm under inflation, lifting the upper body weight off the lower spine and relieving pinched spinal nerves.</p>',
    (SELECT id FROM categories WHERE slug = 'lumbar-support' LIMIT 1),
    2899.00, 4999.00, 950.00, 'CP-BELT-08', '8901234567897', 30,
    6, 680, true, false, true, 18.00,
    ARRAY['lumbar', 'belt', 'traction', 'decompression', 'lower-back'],
    'LumbarCare™ Air Traction Lower Back Belt — Cervical Pro',
    'Expandable pneumatic lumbar traction belt for lower back pain relief.',
    220, 4.8, 62
  ),
  (
    'ZeroGravity™ Wedge Leg Elevation & Footrest',
    'zerogravity-footrest-wedge',
    'High-density anatomical wedge pillow designed to improve venous circulation and relieve lower spinal strain.',
    '<p>The <strong>ZeroGravity™ Wedge Cushion</strong> elevates the legs at an optimal 45° angle to reduce leg swelling, promote venous return, and flatten the lumbar lordosis for profound pelvic relaxation.</p>',
    (SELECT id FROM categories WHERE slug = 'lumbar-support' LIMIT 1),
    1699.00, 3299.00, 580.00, 'CP-WDG-09', '8901234567898', 38,
    8, 850, true, true, true, 18.00,
    ARRAY['wedge', 'elevation', 'circulation', 'recovery', 'footrest'],
    'ZeroGravity™ Wedge Leg Elevation Cushion — Cervical Pro',
    'Ergonomic leg elevation wedge for circulation and spinal wellness.',
    1450, 4.9, 280
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  short_description = EXCLUDED.short_description,
  description = EXCLUDED.description,
  category_id = EXCLUDED.category_id,
  base_price = EXCLUDED.base_price,
  compare_at_price = EXCLUDED.compare_at_price,
  cost_price = EXCLUDED.cost_price,
  sku = EXCLUDED.sku,
  stock_quantity = EXCLUDED.stock_quantity,
  is_active = EXCLUDED.is_active,
  is_featured = EXCLUDED.is_featured,
  tags = EXCLUDED.tags,
  sales_count = EXCLUDED.sales_count,
  avg_rating = EXCLUDED.avg_rating,
  review_count = EXCLUDED.review_count;

-- ============================================================================
-- 3. SEED PRODUCT IMAGES (Linked dynamically by product slug)
-- ============================================================================
INSERT INTO product_images (product_id, url, alt_text, sort_order, is_primary)
SELECT p.id, img.url, img.alt_text, img.sort_order, img.is_primary
FROM (
  VALUES
    ('cervicalpro-traction-device', 'https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158', 'CervicalPro Smart Neck Traction Device Front Angle', 1, true),
    ('cervicalpro-traction-device', 'https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159', 'CervicalPro Smart Neck Traction Device Side Profile', 2, false),
    ('cervicalpro-traction-device', 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80', 'Clinical Demonstration of Cervical Traction', 3, false),
    ('cervicalpro-traction-device', 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80', 'Comfort Breathable Lining Texture', 4, false),

    ('spinealign-lumbar-support', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80', 'SpineAlign Ergonomic Lumbar Support Cushion', 1, true),
    ('spinealign-lumbar-support', 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80', 'Lumbar Cushion Ergonomic Office Chair Placement', 2, false),

    ('deeprelief-massage-gun', 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=800&q=80', 'DeepRelief Percussion Massage Gun Set', 1, true),
    ('deeprelief-massage-gun', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&q=80', 'Massage Gun Muscle Application', 2, false),

    ('theracurve-orthopedic-pillow', 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80', 'TheraCurve Cervical Contour Memory Foam Pillow', 1, true),
    ('theracurve-orthopedic-pillow', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80', 'Dual Height Neck Support Curves', 2, false),

    ('posturepro-posture-corrector', 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80', 'PosturePro Clavicle Support Brace', 1, true),
    ('thermaroll-heated-neck-roller', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80', 'ThermaRoll Heated Vibrating Neck Roller', 1, true),
    ('inflatacare-cervical-collar', 'https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159', 'InflataCare 3-Tube Inflatable Neck Stretcher', 1, true),
    ('lumbarcare-traction-belt', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80', 'LumbarCare Air Traction Lower Back Belt', 1, true),
    ('zerogravity-footrest-wedge', 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80', 'ZeroGravity Wedge Leg Elevation Footrest', 1, true)
) AS img(slug, url, alt_text, sort_order, is_primary)
JOIN products p ON p.slug = img.slug
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 4. SEED BUNDLE CONFIGS (Linked dynamically by product slug)
-- ============================================================================
INSERT INTO bundle_configs (product_id, name, quantity, price, compare_at_price, badge, discount_code, is_default, sort_order, is_active)
SELECT p.id, b.name, b.quantity, b.price, b.compare_at_price, b.badge, b.discount_code, b.is_default, b.sort_order, true
FROM (
  VALUES
    ('cervicalpro-traction-device', '1x Standard Pack', 1, 1499.00, 3999.00, NULL, NULL, false, 1),
    ('cervicalpro-traction-device', '2x Family Care Double Pack', 2, 2499.00, 7998.00, 'Most Popular', 'DOUBLE', true, 2),
    ('cervicalpro-traction-device', '3x Ultimate Spine Care Pack', 3, 3499.00, 11997.00, 'Best Value', 'ULTIMATE', false, 3),

    ('spinealign-lumbar-support', '1x Single Cushion', 1, 1299.00, 2499.00, NULL, NULL, true, 1),
    ('spinealign-lumbar-support', '2x Home & Car Bundle', 2, 2199.00, 4998.00, 'Save Extra ₹400', 'LUMBAR2', false, 2),

    ('zerogravity-footrest-wedge', '1x Single Wedge', 1, 1699.00, 3299.00, NULL, NULL, true, 1),
    ('zerogravity-footrest-wedge', '2x Couples Recovery Pack', 2, 2999.00, 6598.00, 'Best Value', 'WEDGE2', false, 2)
) AS b(slug, name, quantity, price, compare_at_price, badge, discount_code, is_default, sort_order)
JOIN products p ON p.slug = b.slug
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 5. SEED PRODUCT FAQS (Linked dynamically by product slug)
-- ============================================================================
INSERT INTO product_faqs (product_id, question, answer, sort_order)
SELECT p.id, f.question, f.answer, f.sort_order
FROM (
  VALUES
    ('cervicalpro-traction-device', 'How often and how long should I use CervicalPro™ each day?', 'We recommend using the device for 10 to 15 minutes per session, once or twice daily. Start with gentle pressure during the first 3 days to allow your neck muscles and cervical ligaments to adjust.', 1),
    ('cervicalpro-traction-device', 'How does pneumatic cervical traction relieve nerve compression?', 'By gently elevating the head upwards, pneumatic air traction creates vertical expansion between the C1–C7 vertebrae. This reduces pressure on the intervertebral discs, allows herniated or bulging disc material to retract, and relieves impinged nerve roots.', 2),
    ('cervicalpro-traction-device', 'Is this device suitable for travel and office use?', 'Yes! The device is lightweight (350g) and completely portable. It deflates flat in seconds, making it effortless to pack in your bag or backpack for use during flights, train journeys, or office breaks.', 3),
    ('cervicalpro-traction-device', 'What if I am not satisfied with my results?', 'Every Cervical Pro product is protected by our 30-Day Risk-Free In-Home Trial and a 1-Year Full Replacement Guarantee. If you are not completely delighted and pain-free, contact our customer support for a prompt refund.', 4),

    ('spinealign-lumbar-support', 'Does this lumbar cushion fit on all office chairs and car seats?', 'Yes. SpineAlign features dual adjustable elastic quick-snap buckle straps that secure firmly around any standard office chair, gaming chair, recliner, or car seat.', 1),
    ('spinealign-lumbar-support', 'Can the outer cushion cover be washed?', 'Yes. The outer cover features a 3D breathable mesh zipper lining that is 100% machine-washable.', 2),

    ('zerogravity-footrest-wedge', 'What angle of elevation does the ZeroGravity Wedge provide?', 'The wedge provides an anatomically engineered 45° angle of elevation that relieves venous blood pooling in the calves while taking pressure off the lower lumbar spine.', 1)
) AS f(slug, question, answer, sort_order)
JOIN products p ON p.slug = f.slug
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 6. SEED REVIEWS (Linked dynamically by product slug)
-- ============================================================================
INSERT INTO reviews (
  product_id, rating, title, body, images,
  is_verified, is_approved, helpful_count, reviewer_name, reviewer_location, created_at
)
SELECT
  p.id, r.rating, r.title, r.body, r.images,
  r.is_verified, true, r.helpful_count, r.reviewer_name, r.reviewer_location, r.created_at
FROM (
  VALUES
    (
      'cervicalpro-traction-device', 5,
      'Life-changing relief after 3 years of neck pain & radiculopathy',
      'I spend 9+ hours a day on my laptop as a software engineer and developed severe cervical spondylosis with tingling down my right arm. Just 15 minutes with this device every evening relieved the radiating numbness in my fingers. Absolutely worth every rupee!',
      ARRAY['https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=400&q=80'],
      true, 84, 'Dr. Rajesh Sharma', 'Mumbai, MH', NOW() - INTERVAL '3 days'
    ),
    (
      'cervicalpro-traction-device', 5,
      'Better than my monthly physical therapy visits',
      'The traction is smooth and customizable. My physiotherapist recommended clinical cervical traction and this home device gives the exact same decompressive release without paying ₹1200 per session.',
      ARRAY[]::TEXT[],
      true, 42, 'Priya Nair', 'Bengaluru, KA', NOW() - INTERVAL '7 days'
    ),
    (
      'cervicalpro-traction-device', 5,
      'Exceptional build quality and super comfortable velour skin',
      'Soft breathable velour finish, doesn''t pinch your throat or irritate sensitive skin. Ordered the 2-pack so my spouse could have one as well. Delivered in 2 days to Delhi.',
      ARRAY[]::TEXT[],
      true, 29, 'Amitabh Sen', 'New Delhi, DL', NOW() - INTERVAL '12 days'
    ),
    (
      'cervicalpro-traction-device', 5,
      'Instant headache relief from tech neck',
      'I get tension headaches behind my eyes from looking down at my phone. 10 minutes on this and the headache melts away completely. Best wellness purchase of the year.',
      ARRAY[]::TEXT[],
      true, 19, 'Sunita Deshmukh', 'Pune, MH', NOW() - INTERVAL '16 days'
    ),
    (
      'spinealign-lumbar-support', 5,
      'Eliminated my lower back stiffness during 8-hour desk shifts',
      'The memory foam density is perfect—firm enough to hold the lower lumbar curve without flattening out. Highly recommended for work-from-home setups.',
      ARRAY[]::TEXT[],
      true, 31, 'Vikram Malhotra', 'Gurugram, HR', NOW() - INTERVAL '5 days'
    ),
    (
      'zerogravity-footrest-wedge', 5,
      'Great leg wedge for varicose veins and lower back decompression',
      'I rest my legs on this wedge every evening for 20 minutes while reading. Noticeable reduction in calf swelling and my lower back feels completely unweighted.',
      ARRAY[]::TEXT[],
      true, 15, 'Ananya Roy', 'Kolkata, WB', NOW() - INTERVAL '4 days'
    )
) AS r(slug, rating, title, body, images, is_verified, helpful_count, reviewer_name, reviewer_location, created_at)
JOIN products p ON p.slug = r.slug
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 7. SEED COUPONS
-- ============================================================================
INSERT INTO coupons (code, type, value, min_order_amount, max_uses, used_count, is_active, applies_to)
VALUES
  ('WELCOME10', 'percentage', 10.00, 999.00, 1000, 142, true, 'all'),
  ('FLAT300', 'fixed_amount', 300.00, 2499.00, 500, 88, true, 'all'),
  ('TRACTION20', 'percentage', 20.00, 1499.00, 500, 65, true, 'all'),
  ('FREESHIP', 'fixed_amount', 99.00, 499.00, 2000, 310, true, 'all'),
  ('DOUBLE', 'fixed_amount', 499.00, 2499.00, 500, 120, true, 'all'),
  ('ULTIMATE', 'fixed_amount', 999.00, 3499.00, 500, 74, true, 'all')
ON CONFLICT (code) DO UPDATE SET
  type = EXCLUDED.type,
  value = EXCLUDED.value,
  min_order_amount = EXCLUDED.min_order_amount,
  is_active = EXCLUDED.is_active;

-- ============================================================================
-- 8. SEED STORE SETTINGS
-- ============================================================================
INSERT INTO store_settings (key, value)
VALUES
  (
    'general',
    jsonb_build_object(
      'store_name', 'Cervical Pro',
      'tagline', 'Revolutionary Three-Way Cervical Spine Traction Solution',
      'currency', 'INR',
      'currency_symbol', '₹',
      'support_email', 'support@cervicalpro.com',
      'support_phone', '+91 98765 43210',
      'whatsapp', '919876543210',
      'free_shipping_threshold', 999,
      'cod_enabled', true,
      'cod_fee', 0
    )
  ),
  (
    'integrations',
    jsonb_build_object(
      'razorpay', jsonb_build_object('enabled', true, 'key_id', 'rzp_test_mock'),
      'cashfree', jsonb_build_object('enabled', false),
      'stripe', jsonb_build_object('enabled', false),
      'shiprocket', jsonb_build_object('enabled', true),
      'interakt_whatsapp', jsonb_build_object('enabled', true)
    )
  ),
  (
    'cro_config',
    jsonb_build_object(
      'countdown_timer_minutes', 15,
      'free_shipping_threshold', 999,
      'low_stock_threshold', 8,
      'live_viewer_min', 14,
      'live_viewer_max', 48
    )
  )
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- ============================================================================
-- 9. SEED PAGE CONTENT (POLICIES & ABOUT)
-- ============================================================================
INSERT INTO page_content (slug, title, body, meta_title, meta_description)
VALUES
  (
    'shipping-policy',
    'Shipping & Delivery Policy',
    '<h2>Fast Doorstep Delivery Across India</h2><p>At Cervical Pro, we partner with premier express logistics carriers including Bluedart, Delhivery, and Xpressbees to deliver your orthopedic wellness devices safely and quickly.</p><h3>Shipping Timelines:</h3><ul><li><strong>Order Processing:</strong> All orders placed before 2:00 PM IST (Mon–Sat) are dispatched the same day.</li><li><strong>Metro Cities:</strong> 2 to 3 business days.</li><li><strong>Rest of India:</strong> 3 to 5 business days.</li></ul><h3>Shipping Charges:</h3><p>We offer <strong>100% Free Express Shipping</strong> on all prepaid and COD orders above ₹999 anywhere in India.</p>',
    'Shipping Policy — Cervical Pro',
    'Express 2-4 day doorstep delivery across India with live WhatsApp & SMS tracking.'
  ),
  (
    'refund-policy',
    '30-Day Risk-Free Trial & Refund Policy',
    '<h2>30-Day In-Home Comfort Guarantee</h2><p>We want you to experience genuine pain relief with complete peace of mind. Every device purchased directly from CervicalPro.com includes a 30-Day Risk-Free In-Home Trial.</p><p>If you are not completely pain-free and delighted with your device within 30 days of delivery, simply contact our support team at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a> or WhatsApp us at +91 98765 43210 for an effortless return and 100% refund.</p>',
    'Refund & 30-Day Trial Policy — Cervical Pro',
    '100% Risk-free 30-day in-home trial with full refund guarantee.'
  ),
  (
    'privacy-policy',
    'Privacy & Data Protection Policy',
    '<h2>Your Privacy is Our Priority</h2><p>Cervical Pro is committed to safeguarding your personal data in accordance with the Information Technology Act, 2000 and global data protection best practices. We never sell or rent your personal information to third parties.</p>',
    'Privacy Policy — Cervical Pro',
    'Learn how Cervical Pro protects your privacy and personal data.'
  ),
  (
    'terms',
    'Terms of Service',
    '<h2>Terms and Conditions of Use</h2><p>Welcome to Cervical Pro. By accessing our platform or purchasing our products, you agree to abide by these Terms of Service. All content, trademarks, and patented orthopedic designs are the property of Netrava Wellness Labs Pvt. Ltd.</p>',
    'Terms of Service — Cervical Pro',
    'Terms and Conditions for using Cervical Pro products and services.'
  ),
  (
    'about',
    'About Cervical Pro',
    '<h2>Clinically Engineered Spinal Wellness</h2><p>Founded by orthopedic biomechanics researchers and physiotherapists, Cervical Pro is dedicated to delivering professional-grade decompression therapy directly into Indian households. Our devices are engineered to reverse the damaging effects of modern sedentary screen posture and restore natural spinal alignment.</p>',
    'About Us — Cervical Pro',
    'Discover the clinical engineering and mission behind Cervical Pro.'
  )
ON CONFLICT (slug) DO UPDATE SET
  title = EXCLUDED.title,
  body = EXCLUDED.body,
  meta_title = EXCLUDED.meta_title,
  meta_description = EXCLUDED.meta_description,
  updated_at = NOW();

-- ============================================================================
-- 10. SEED RTO STORE SETTINGS (PRD Section 18.6)
-- ============================================================================
INSERT INTO store_settings (key, value)
VALUES (
  'rto_config',
  jsonb_build_object(
    'global_cod_enabled', true,
    'cod_min_cart_value', 299,
    'cod_max_cart_value', 3000,
    'risk_score_thresholds', jsonb_build_object(
      'low_max', 30,
      'medium_max', 50,
      'high_max', 70,
      'critical_max', 85
    ),
    'otp_verification', jsonb_build_object(
      'enabled', true,
      'method', 'whatsapp',
      'expiry_minutes', 5,
      'provider', 'msg91'
    ),
    'wa_interactive_confirmation', jsonb_build_object(
      'enabled', true,
      'template_name', 'order_confirm_interactive',
      'timeout_hours', 6
    ),
    'prepaid_incentive', jsonb_build_object(
      'enabled', true,
      'discount_type', 'fixed',
      'discount_value', 50,
      'min_risk_score', 31,
      'message', 'Pay online now and save ₹50!'
    ),
    'partial_deposit', jsonb_build_object(
      'enabled', true,
      'default_amount', 99,
      'message', 'Pay ₹99 shipping advance to confirm your order. Balance on delivery.'
    ),
    'ndr_automation', jsonb_build_object(
      'enabled', true,
      'first_attempt_action', 'wa_reschedule',
      'second_attempt_action', 'sms_and_admin_alert',
      'third_attempt_action', 'auto_rto',
      'reschedule_window_hours', 48
    ),
    'high_risk_time_windows', jsonb_build_array(
      jsonb_build_object('start', '23:00', 'end', '05:00', 'action', 'require_otp')
    ),
    'auto_rto_cost_per_shipment', 120
  )
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- ============================================================================
-- 11. SEED PINCODE RTO DATA (56 Indian Pincodes Across Metro/Tier2/Tier3/Rural)
-- ============================================================================
INSERT INTO pincode_rto_data (
  pincode, state, city, zone, is_cod_enabled, is_serviceable,
  total_deliveries, rto_count, rto_percentage, avg_delivery_days,
  carrier_performance, risk_level, notes
)
VALUES
  -- Metro
  ('400001', 'Maharashtra', 'Mumbai', 'metro', true, true, 420, 28, 6.67, 1.4, '{"delhivery": 96, "bluedart": 98, "shiprocket": 94}'::jsonb, 'low', 'South Mumbai Fort/Colaba hub.'),
  ('400050', 'Maharashtra', 'Mumbai', 'metro', true, true, 380, 24, 6.32, 1.5, '{"delhivery": 95, "bluedart": 97, "shiprocket": 93}'::jsonb, 'low', 'Bandra West residential & commercial zone.'),
  ('400076', 'Maharashtra', 'Mumbai', 'metro', true, true, 310, 19, 6.13, 1.6, '{"delhivery": 94, "bluedart": 96, "shiprocket": 92}'::jsonb, 'low', 'Powai tech corridor.'),
  ('400053', 'Maharashtra', 'Mumbai', 'metro', true, true, 290, 22, 7.59, 1.5, '{"delhivery": 93, "bluedart": 96, "shiprocket": 91}'::jsonb, 'low', 'Andheri West urban locality.'),
  ('400092', 'Maharashtra', 'Mumbai', 'metro', true, true, 260, 20, 7.69, 1.7, '{"delhivery": 92, "bluedart": 95, "shiprocket": 90}'::jsonb, 'low', 'Borivali West suburban corridor.'),
  ('400013', 'Maharashtra', 'Mumbai', 'metro', true, true, 340, 21, 6.18, 1.4, '{"delhivery": 95, "bluedart": 97, "shiprocket": 93}'::jsonb, 'low', 'Lower Parel corporate hub.'),
  ('110001', 'Delhi', 'New Delhi', 'metro', true, true, 450, 27, 6.00, 1.3, '{"delhivery": 96, "bluedart": 97, "shiprocket": 94}'::jsonb, 'low', 'Connaught Place central commercial district.'),
  ('110016', 'Delhi', 'New Delhi', 'metro', true, true, 360, 23, 6.39, 1.5, '{"delhivery": 95, "bluedart": 97, "shiprocket": 93}'::jsonb, 'low', 'Hauz Khas South Delhi hub.'),
  ('110024', 'Delhi', 'New Delhi', 'metro', true, true, 320, 24, 7.50, 1.6, '{"delhivery": 94, "bluedart": 96, "shiprocket": 91}'::jsonb, 'low', 'Lajpat Nagar market hub.'),
  ('110075', 'Delhi', 'New Delhi', 'metro', true, true, 390, 28, 7.18, 1.6, '{"delhivery": 93, "bluedart": 95, "shiprocket": 91}'::jsonb, 'low', 'Dwarka residential sub-city.'),
  ('110085', 'Delhi', 'New Delhi', 'metro', true, true, 280, 23, 8.21, 1.7, '{"delhivery": 91, "bluedart": 94, "shiprocket": 89}'::jsonb, 'low', 'Rohini sector.'),
  ('110092', 'Delhi', 'New Delhi', 'metro', true, true, 270, 25, 9.26, 1.8, '{"delhivery": 90, "bluedart": 93, "shiprocket": 88}'::jsonb, 'low', 'Laxmi Nagar East Delhi.'),
  ('560001', 'Karnataka', 'Bengaluru', 'metro', true, true, 480, 26, 5.42, 1.3, '{"delhivery": 97, "bluedart": 98, "shiprocket": 95}'::jsonb, 'low', 'MG Road Bengaluru CBD.'),
  ('560038', 'Karnataka', 'Bengaluru', 'metro', true, true, 430, 24, 5.58, 1.4, '{"delhivery": 96, "bluedart": 97, "shiprocket": 94}'::jsonb, 'low', 'Indiranagar premium hub.'),
  ('560034', 'Karnataka', 'Bengaluru', 'metro', true, true, 410, 23, 5.61, 1.4, '{"delhivery": 96, "bluedart": 97, "shiprocket": 95}'::jsonb, 'low', 'Koramangala startup corridor.'),
  ('560066', 'Karnataka', 'Bengaluru', 'metro', true, true, 460, 31, 6.74, 1.6, '{"delhivery": 94, "bluedart": 96, "shiprocket": 92}'::jsonb, 'low', 'Whitefield IT corridor.'),
  ('560100', 'Karnataka', 'Bengaluru', 'metro', true, true, 370, 27, 7.30, 1.6, '{"delhivery": 93, "bluedart": 95, "shiprocket": 91}'::jsonb, 'low', 'Electronic City tech zone.'),
  ('600001', 'Tamil Nadu', 'Chennai', 'metro', true, true, 340, 21, 6.18, 1.5, '{"delhivery": 95, "bluedart": 97, "shiprocket": 93}'::jsonb, 'low', 'George Town commercial center.'),
  ('600028', 'Tamil Nadu', 'Chennai', 'metro', true, true, 290, 18, 6.21, 1.6, '{"delhivery": 95, "bluedart": 96, "shiprocket": 92}'::jsonb, 'low', 'RA Puram residential zone.'),
  ('600040', 'Tamil Nadu', 'Chennai', 'metro', true, true, 310, 22, 7.10, 1.6, '{"delhivery": 94, "bluedart": 95, "shiprocket": 91}'::jsonb, 'low', 'Anna Nagar prime sector.'),
  ('600096', 'Tamil Nadu', 'Chennai', 'metro', true, true, 330, 24, 7.27, 1.7, '{"delhivery": 93, "bluedart": 95, "shiprocket": 90}'::jsonb, 'low', 'OMR Thoraipakkam IT road.'),
  ('500081', 'Telangana', 'Hyderabad', 'metro', true, true, 410, 24, 5.85, 1.4, '{"delhivery": 96, "bluedart": 97, "shiprocket": 94}'::jsonb, 'low', 'HITEC City & Madhapur.'),
  ('500034', 'Telangana', 'Hyderabad', 'metro', true, true, 350, 22, 6.29, 1.5, '{"delhivery": 95, "bluedart": 96, "shiprocket": 93}'::jsonb, 'low', 'Banjara Hills locality.'),
  ('700001', 'West Bengal', 'Kolkata', 'metro', true, true, 280, 26, 9.29, 1.8, '{"delhivery": 91, "bluedart": 93, "shiprocket": 88}'::jsonb, 'low', 'BBD Bagh business hub.'),
  ('700091', 'West Bengal', 'Kolkata', 'metro', true, true, 310, 25, 8.06, 1.7, '{"delhivery": 92, "bluedart": 94, "shiprocket": 90}'::jsonb, 'low', 'Salt Lake Sector V IT hub.'),
  ('380015', 'Gujarat', 'Ahmedabad', 'metro', true, true, 320, 23, 7.19, 1.6, '{"delhivery": 94, "bluedart": 96, "shiprocket": 92}'::jsonb, 'low', 'Satellite & Bodakdev.'),
  -- Tier 2
  ('411001', 'Maharashtra', 'Pune', 'tier2', true, true, 260, 29, 11.15, 2.1, '{"delhivery": 92, "bluedart": 94, "shiprocket": 89}'::jsonb, 'low', 'Pune Station / Camp.'),
  ('411057', 'Maharashtra', 'Pune', 'tier2', true, true, 340, 36, 10.59, 2.0, '{"delhivery": 93, "bluedart": 95, "shiprocket": 90}'::jsonb, 'low', 'Hinjewadi IT corridor.'),
  ('411038', 'Maharashtra', 'Pune', 'tier2', true, true, 240, 28, 11.67, 2.2, '{"delhivery": 91, "bluedart": 93, "shiprocket": 88}'::jsonb, 'low', 'Kothrud western corridor.'),
  ('302001', 'Rajasthan', 'Jaipur', 'tier2', true, true, 210, 28, 13.33, 2.4, '{"delhivery": 90, "bluedart": 92, "shiprocket": 87}'::jsonb, 'low', 'MI Road Jaipur city center.'),
  ('302017', 'Rajasthan', 'Jaipur', 'tier2', true, true, 190, 27, 14.21, 2.5, '{"delhivery": 89, "bluedart": 91, "shiprocket": 86}'::jsonb, 'low', 'Malviya Nagar sector.'),
  ('226001', 'Uttar Pradesh', 'Lucknow', 'tier2', true, true, 220, 34, 15.45, 2.6, '{"delhivery": 88, "bluedart": 90, "shiprocket": 84}'::jsonb, 'medium', 'Hazratganj central Lucknow.'),
  ('226010', 'Uttar Pradesh', 'Lucknow', 'tier2', true, true, 250, 37, 14.80, 2.5, '{"delhivery": 89, "bluedart": 91, "shiprocket": 85}'::jsonb, 'medium', 'Gomti Nagar expansion.'),
  ('160017', 'Chandigarh', 'Chandigarh', 'tier2', true, true, 210, 22, 10.48, 2.0, '{"delhivery": 93, "bluedart": 95, "shiprocket": 91}'::jsonb, 'low', 'Sector 17 commercial center.'),
  ('452001', 'Madhya Pradesh', 'Indore', 'tier2', true, true, 180, 24, 13.33, 2.5, '{"delhivery": 89, "bluedart": 91, "shiprocket": 86}'::jsonb, 'low', 'Rajwada commercial hub.'),
  ('452010', 'Madhya Pradesh', 'Indore', 'tier2', true, true, 220, 28, 12.73, 2.4, '{"delhivery": 90, "bluedart": 92, "shiprocket": 87}'::jsonb, 'low', 'Vijay Nagar modern sector.'),
  ('682001', 'Kerala', 'Kochi', 'tier2', true, true, 170, 18, 10.59, 2.3, '{"delhivery": 92, "bluedart": 94, "shiprocket": 90}'::jsonb, 'low', 'Fort Kochi.'),
  ('682030', 'Kerala', 'Kochi', 'tier2', true, true, 230, 24, 10.43, 2.2, '{"delhivery": 93, "bluedart": 95, "shiprocket": 91}'::jsonb, 'low', 'Kakkanad InfoPark.'),
  ('395007', 'Gujarat', 'Surat', 'tier2', true, true, 240, 28, 11.67, 2.2, '{"delhivery": 91, "bluedart": 93, "shiprocket": 89}'::jsonb, 'low', 'Vesu residential zone.'),
  ('641001', 'Tamil Nadu', 'Coimbatore', 'tier2', true, true, 190, 22, 11.58, 2.3, '{"delhivery": 92, "bluedart": 94, "shiprocket": 89}'::jsonb, 'low', 'Town Hall hub.'),
  ('440001', 'Maharashtra', 'Nagpur', 'tier2', true, true, 180, 25, 13.89, 2.6, '{"delhivery": 89, "bluedart": 91, "shiprocket": 86}'::jsonb, 'low', 'Sitabuldi commercial market.'),
  ('781001', 'Assam', 'Guwahati', 'tier2', true, true, 160, 27, 16.88, 3.4, '{"delhivery": 82, "bluedart": 86, "shiprocket": 80}'::jsonb, 'medium', 'Panbazar Northeast transit hub.'),
  ('800001', 'Bihar', 'Patna', 'tier2', true, true, 190, 34, 17.89, 3.1, '{"delhivery": 81, "bluedart": 85, "shiprocket": 78}'::jsonb, 'medium', 'Fraser Road central Patna.'),
  -- Tier 3
  ('273001', 'Uttar Pradesh', 'Gorakhpur', 'tier3', true, true, 110, 35, 31.82, 3.9, '{"delhivery": 74, "bluedart": 78, "shiprocket": 70}'::jsonb, 'high', 'Golghar central market.'),
  ('273004', 'Uttar Pradesh', 'Gorakhpur', 'tier3', true, true, 85, 27, 31.76, 4.1, '{"delhivery": 72, "bluedart": 76, "shiprocket": 68}'::jsonb, 'high', 'Mohaddipur suburb.'),
  ('842001', 'Bihar', 'Muzaffarpur', 'tier3', true, true, 95, 32, 33.68, 4.2, '{"delhivery": 71, "bluedart": 75, "shiprocket": 67}'::jsonb, 'high', 'Motijheel commercial hub.'),
  ('734001', 'West Bengal', 'Siliguri', 'tier3', true, true, 120, 31, 25.83, 3.8, '{"delhivery": 78, "bluedart": 82, "shiprocket": 74}'::jsonb, 'high', 'Sevoke Road corridor.'),
  ('250001', 'Uttar Pradesh', 'Meerut', 'tier3', true, true, 140, 33, 23.57, 3.2, '{"delhivery": 80, "bluedart": 83, "shiprocket": 76}'::jsonb, 'medium', 'Begum Bridge Road.'),
  ('243001', 'Uttar Pradesh', 'Bareilly', 'tier3', true, true, 105, 29, 27.62, 3.7, '{"delhivery": 76, "bluedart": 80, "shiprocket": 72}'::jsonb, 'high', 'Civil Lines area.'),
  ('202001', 'Uttar Pradesh', 'Aligarh', 'tier3', true, true, 90, 24, 26.67, 3.6, '{"delhivery": 77, "bluedart": 81, "shiprocket": 73}'::jsonb, 'high', 'Railway Road area.'),
  ('812001', 'Bihar', 'Bhagalpur', 'tier3', true, true, 80, 25, 31.25, 4.3, '{"delhivery": 70, "bluedart": 74, "shiprocket": 66}'::jsonb, 'high', 'Station Road hub.'),
  ('823001', 'Bihar', 'Gaya', 'tier3', true, true, 85, 25, 29.41, 4.0, '{"delhivery": 72, "bluedart": 76, "shiprocket": 68}'::jsonb, 'high', 'GB Road historical corridor.'),
  ('846004', 'Bihar', 'Darbhanga', 'tier3', true, true, 75, 25, 33.33, 4.4, '{"delhivery": 69, "bluedart": 73, "shiprocket": 65}'::jsonb, 'high', 'Laheriasarai market area.'),
  ('713301', 'West Bengal', 'Asansol', 'tier3', true, true, 115, 26, 22.61, 3.3, '{"delhivery": 80, "bluedart": 84, "shiprocket": 77}'::jsonb, 'medium', 'GT Road corridor.'),
  ('124001', 'Haryana', 'Rohtak', 'tier3', true, true, 130, 28, 21.54, 2.9, '{"delhivery": 82, "bluedart": 86, "shiprocket": 79}'::jsonb, 'medium', 'Model Town Rohtak.'),
  ('284001', 'Uttar Pradesh', 'Jhansi', 'tier3', true, true, 95, 24, 25.26, 3.7, '{"delhivery": 77, "bluedart": 81, "shiprocket": 74}'::jsonb, 'high', 'Sadar Bazar.'),
  -- Rural / Blocked
  ('841201', 'Bihar', 'Siwan', 'rural', false, true, 48, 20, 41.67, 5.2, '{"delhivery": 55, "bluedart": 60, "shiprocket": 52}'::jsonb, 'blocked', 'Siwan rural belt. COD blocked.'),
  ('841428', 'Bihar', 'Gopalganj', 'rural', false, true, 35, 16, 45.71, 5.8, '{"delhivery": 50, "bluedart": 56, "shiprocket": 48}'::jsonb, 'blocked', 'Barauli village corridor.'),
  ('847211', 'Bihar', 'Madhubani', 'rural', false, true, 42, 20, 47.62, 5.6, '{"delhivery": 52, "bluedart": 58, "shiprocket": 49}'::jsonb, 'blocked', 'Pandaul block.'),
  ('851204', 'Bihar', 'Khagaria', 'rural', false, true, 32, 14, 43.75, 6.0, '{"delhivery": 51, "bluedart": 55, "shiprocket": 47}'::jsonb, 'blocked', 'Mansi rural range.'),
  ('835207', 'Jharkhand', 'Gumla', 'rural', false, true, 28, 12, 42.86, 5.9, '{"delhivery": 53, "bluedart": 57, "shiprocket": 50}'::jsonb, 'blocked', 'Gumla tribal rural block.'),
  ('814101', 'Jharkhand', 'Dumka', 'rural', false, true, 36, 15, 41.67, 5.4, '{"delhivery": 56, "bluedart": 60, "shiprocket": 52}'::jsonb, 'blocked', 'Santhal Parganas division.'),
  ('816107', 'Jharkhand', 'Pakur', 'rural', false, true, 25, 13, 52.00, 6.4, '{"delhivery": 48, "bluedart": 52, "shiprocket": 45}'::jsonb, 'blocked', 'Pakur interior range.'),
  ('799001', 'Tripura', 'Agartala', 'rural', false, true, 20, 11, 55.00, 6.8, '{"delhivery": 45, "bluedart": 50, "shiprocket": 42}'::jsonb, 'blocked', 'Agartala remote sectors.'),
  ('797001', 'Nagaland', 'Kohima', 'rural', false, true, 18, 9, 50.00, 7.2, '{"delhivery": 44, "bluedart": 48, "shiprocket": 40}'::jsonb, 'blocked', 'High altitude remote terrain.'),
  ('795128', 'Manipur', 'Churachandpur', 'rural', false, true, 15, 8, 53.33, 7.5, '{"delhivery": 42, "bluedart": 46, "shiprocket": 38}'::jsonb, 'blocked', 'Hill district logistical bottlenecks.'),
  ('796001', 'Mizoram', 'Aizawl', 'rural', false, true, 22, 10, 45.45, 6.9, '{"delhivery": 47, "bluedart": 51, "shiprocket": 44}'::jsonb, 'blocked', 'Valley range hilly corridor.'),
  ('344001', 'Rajasthan', 'Barmer', 'rural', false, true, 30, 12, 40.00, 5.5, '{"delhivery": 54, "bluedart": 58, "shiprocket": 51}'::jsonb, 'blocked', 'Thar desert border perimeter.')
ON CONFLICT (pincode) DO UPDATE SET
  state = EXCLUDED.state,
  city = EXCLUDED.city,
  zone = EXCLUDED.zone,
  is_cod_enabled = EXCLUDED.is_cod_enabled,
  is_serviceable = EXCLUDED.is_serviceable,
  total_deliveries = EXCLUDED.total_deliveries,
  rto_count = EXCLUDED.rto_count,
  rto_percentage = EXCLUDED.rto_percentage,
  avg_delivery_days = EXCLUDED.avg_delivery_days,
  carrier_performance = EXCLUDED.carrier_performance,
  risk_level = EXCLUDED.risk_level,
  notes = EXCLUDED.notes,
  updated_at = NOW();

-- ============================================================================
-- 12. SEED RTO RISK PROFILES (24 Indian Customer Profiles)
-- ============================================================================
INSERT INTO rto_risk_profiles (
  phone, email, risk_score, total_orders, successful_deliveries,
  rto_count, rto_percentage, last_rto_date, phone_age_days,
  is_burner_phone, risk_tier, notes
)
VALUES
  -- Low Risk
  ('+919820112233', 'rajesh.sharma@mumbaiortho.com', 8, 6, 6, 0, 0.00, NULL, 340, false, 'low', 'Verified doctor & returning VIP customer.'),
  ('+919845012345', 'priya.nair.blr@gmail.com', 10, 4, 4, 0, 0.00, NULL, 280, false, 'low', 'Software Architect in Bengaluru.'),
  ('+919811023456', 'amitabh.sen.delhi@outlook.com', 12, 5, 5, 0, 0.00, NULL, 310, false, 'low', 'Loyal Delhi customer.'),
  ('+919822034567', 'sunita.deshmukh@pune.ac.in', 14, 3, 3, 0, 0.00, NULL, 190, false, 'low', 'University professor in Pune.'),
  ('+919840045678', 'karthik.sundaram@tcs.com', 15, 4, 4, 0, 0.00, NULL, 220, false, 'low', 'Chennai tech lead.'),
  ('+919830056789', 'ananya.mukherjee@kolkata.gov.in', 18, 3, 3, 0, 0.00, NULL, 160, false, 'low', 'Government official in Kolkata.'),
  ('+919829067890', 'vikram.rathore.jpr@gmail.com', 20, 2, 2, 0, 0.00, NULL, 120, false, 'low', 'Jaipur business owner.'),
  ('+919872078901', 'gurpreet.singh.chd@yahoo.com', 22, 3, 3, 0, 0.00, NULL, 145, false, 'low', 'Chandigarh resident.'),
  -- Medium Risk
  ('+918750123456', 'rohan.mehta.ahd@gmail.com', 35, 2, 2, 0, 0.00, NULL, 25, false, 'medium', 'New customer in Ahmedabad.'),
  ('+918765234567', 'neha.gupta.lko@yahoo.co.in', 45, 3, 2, 1, 33.33, NOW() - INTERVAL '45 days', 60, false, 'medium', 'Lucknow customer. 1 past RTO.'),
  ('+918790345678', 'suresh.reddy.hyd@gmail.com', 42, 4, 3, 1, 25.00, NOW() - INTERVAL '60 days', 85, false, 'medium', 'Hyderabad buyer.'),
  ('+918700456789', 'divya.patel.surat@outlook.com', 48, 2, 1, 1, 50.00, NOW() - INTERVAL '20 days', 45, false, 'medium', 'Surat buyer.'),
  ('+918712567890', 'alok.tiwari.knp@rediffmail.com', 44, 3, 2, 1, 33.33, NOW() - INTERVAL '35 days', 70, false, 'medium', 'Kanpur resident.'),
  ('+918744678901', 'meenakshi.joshi.ddn@gmail.com', 32, 1, 1, 0, 0.00, NULL, 18, false, 'medium', 'Dehradun first-time buyer.'),
  -- High Risk
  ('+917612345678', 'vikas.yadav.patna@gmail.com', 65, 5, 2, 3, 60.00, NOW() - INTERVAL '12 days', 40, false, 'high', 'Patna buyer with 3 past RTOs.'),
  ('+917623456789', 'manjeet.kaur.asr@gmail.com', 58, 4, 2, 2, 50.00, NOW() - INTERVAL '18 days', 55, false, 'high', 'Amritsar customer.'),
  ('+917634567890', 'santosh.paswan.muz@yahoo.com', 68, 3, 1, 2, 66.67, NOW() - INTERVAL '8 days', 30, false, 'high', 'Muzaffarpur buyer.'),
  ('+917645678901', 'arvind.mishra.gkp@gmail.com', 70, 4, 1, 3, 75.00, NOW() - INTERVAL '5 days', 45, false, 'high', 'Gorakhpur customer.'),
  ('+917656789012', 'rahul.barman.slg@outlook.com', 62, 3, 1, 2, 66.67, NOW() - INTERVAL '15 days', 35, false, 'high', 'Siliguri buyer.'),
  -- Burner Phones & Critical
  ('+917001998877', 'temp.voip.user1@burnermail.io', 92, 3, 0, 3, 100.00, NOW() - INTERVAL '2 days', 7, true, 'critical', 'Temporary disposable VoIP number.'),
  ('+917002887766', 'bot.spam.orders22@guerrillamail.com', 95, 4, 0, 4, 100.00, NOW() - INTERVAL '1 day', 5, true, 'critical', 'Automated spam bot pattern detected.'),
  ('+917003776655', 'reseller.proxy.test@tempinbox.org', 88, 2, 0, 2, 100.00, NOW() - INTERVAL '4 days', 12, true, 'critical', 'Burner SIM card range detected in Siwan.'),
  ('+919123499001', 'amit.chouhan.serial@gmail.com', 82, 6, 1, 5, 83.33, NOW() - INTERVAL '6 days', 90, false, 'critical', 'Serial defaulter across multiple accounts.'),
  ('+919400011223', 'anil.rawat.refuser@yahoo.com', 85, 5, 1, 4, 80.00, NOW() - INTERVAL '9 days', 65, false, 'critical', 'Customer states "Did not place order" at gate.')
ON CONFLICT (phone) DO UPDATE SET
  email = EXCLUDED.email,
  risk_score = EXCLUDED.risk_score,
  total_orders = EXCLUDED.total_orders,
  successful_deliveries = EXCLUDED.successful_deliveries,
  rto_count = EXCLUDED.rto_count,
  rto_percentage = EXCLUDED.rto_percentage,
  last_rto_date = EXCLUDED.last_rto_date,
  phone_age_days = EXCLUDED.phone_age_days,
  is_burner_phone = EXCLUDED.is_burner_phone,
  risk_tier = EXCLUDED.risk_tier,
  notes = EXCLUDED.notes,
  updated_at = NOW();

-- ============================================================================
-- 13. SEED PRODUCT RTO SETTINGS (Per SKU Configuration)
-- ============================================================================
INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT id, true, false, 0.00, 5, 'low', false, false, NULL
FROM products WHERE slug = 'cervicalpro-traction-device'
ON CONFLICT (product_id) DO UPDATE SET
  cod_enabled = EXCLUDED.cod_enabled,
  max_cod_quantity = EXCLUDED.max_cod_quantity,
  risk_tier = EXCLUDED.risk_tier,
  updated_at = NOW();

INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT id, true, false, 0.00, 2, 'medium', true, false, NULL
FROM products WHERE slug = 'deeprelief-massage-gun'
ON CONFLICT (product_id) DO UPDATE SET
  cod_enabled = EXCLUDED.cod_enabled,
  max_cod_quantity = EXCLUDED.max_cod_quantity,
  risk_tier = EXCLUDED.risk_tier,
  require_otp = EXCLUDED.require_otp,
  updated_at = NOW();

INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT id, true, true, 99.00, 3, 'low', false, false, NULL
FROM products WHERE slug = 'theracurve-orthopedic-pillow'
ON CONFLICT (product_id) DO UPDATE SET
  cod_enabled = EXCLUDED.cod_enabled,
  require_partial_deposit = EXCLUDED.require_partial_deposit,
  partial_deposit_amount = EXCLUDED.partial_deposit_amount,
  max_cod_quantity = EXCLUDED.max_cod_quantity,
  risk_tier = EXCLUDED.risk_tier,
  updated_at = NOW();

INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT id, false, false, 0.00, 1, 'high', false, false, 'This electronic product requires prepaid payment for safe shipping.'
FROM products WHERE slug IN ('posturepro-posture-corrector', 'posturefix-smart-reminder')
ON CONFLICT (product_id) DO UPDATE SET
  cod_enabled = EXCLUDED.cod_enabled,
  risk_tier = EXCLUDED.risk_tier,
  prepaid_only_message = EXCLUDED.prepaid_only_message,
  updated_at = NOW();

INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT p.id, true, false, 0.00, 5, 'low', false, false, NULL
FROM products p
LEFT JOIN product_rto_settings prs ON prs.product_id = p.id
WHERE prs.id IS NULL
ON CONFLICT (product_id) DO NOTHING;

-- ============================================================================
-- 14. SEED SAMPLE ORDERS FOR RTO QUEUE
-- ============================================================================
INSERT INTO orders (
  order_number, email, phone, status, payment_status, payment_method,
  subtotal, discount_amount, shipping_amount, tax_amount, total,
  currency, shipping_address, carrier, notes, risk_score, risk_tier, created_at
)
VALUES
  ('ORD-RTO-101', 'vikas.sharma99@gmail.com', '+919876512345', 'pending_verification', 'pending', 'cod', 3499.00, 0.00, 0.00, 0.00, 3499.00, 'INR', '{"full_name": "Vikas Sharma", "address_line1": "Flat 302, Green Valley Apts", "address_line2": "Mairwa Road", "city": "Siwan", "state": "Bihar", "postal_code": "841201", "phone": "+919876512345"}'::jsonb, 'Delhivery', 'High risk PIN code and late night order', 78, 'critical', NOW() - INTERVAL '35 minutes'),
  ('ORD-RTO-102', 'deepak.k.patna@yahoo.com', '+919123456780', 'pending_verification', 'pending', 'cod', 4797.00, 0.00, 0.00, 0.00, 4797.00, 'INR', '{"full_name": "Deepak Kumar", "address_line1": "Shop 14, Golghar Market", "address_line2": "Near City Hospital", "city": "Gorakhpur", "state": "Uttar Pradesh", "postal_code": "273001", "phone": "+919123456780"}'::jsonb, 'Shiprocket', 'Bulk quantity order (3x) to high RTO pincode', 68, 'high', NOW() - INTERVAL '95 minutes'),
  ('ORD-RTO-103', 'anil.rawat.ua@outlook.com', '+919845099881', 'pending_verification', 'pending', 'cod', 5499.00, 0.00, 0.00, 0.00, 5499.00, 'INR', '{"full_name": "Anil Rawat", "address_line1": "Sector 4, Quarter 88", "address_line2": "Airport Road", "city": "Agartala", "state": "Tripura", "postal_code": "799001", "phone": "+919845099881"}'::jsonb, 'Bluedart', 'Blocked PIN code and suspected VoIP phone prefix', 88, 'critical', NOW() - INTERVAL '180 minutes'),
  ('ORD-RTO-104', 'sunita.yadav92@gmail.com', '+919789011223', 'pending_verification', 'pending', 'cod', 1999.00, 0.00, 0.00, 0.00, 1999.00, 'INR', '{"full_name": "Sunita Yadav", "address_line1": "House 42, Fraser Road Lane", "city": "Patna", "state": "Bihar", "postal_code": "800001", "phone": "+919789011223"}'::jsonb, 'Delhivery', 'Customer past RTO history (33%) and late night placement', 56, 'high', NOW() - INTERVAL '240 minutes'),
  ('ORD-RTO-105', 'r.verma.lucknow@rediffmail.com', '+919443277889', 'pending_verification', 'pending', 'cod', 2499.00, 0.00, 0.00, 0.00, 2499.00, 'INR', '{"full_name": "Rakesh Verma", "address_line1": "Block B, Hazratganj Market", "city": "Lucknow", "state": "Uttar Pradesh", "postal_code": "226001", "phone": "+919443277889"}'::jsonb, 'Shiprocket', 'Moderate risk score, first time customer', 42, 'medium', NOW() - INTERVAL '310 minutes'),
  ('ORD-RTO-106', 'tariq.mhd@gmail.com', '+919811122334', 'pending_verification', 'pending', 'cod', 3999.00, 0.00, 0.00, 0.00, 3999.00, 'INR', '{"full_name": "Mohammed Tariq", "address_line1": "Panbazar Commercial complex", "city": "Guwahati", "state": "Assam", "postal_code": "781001", "phone": "+919811122334"}'::jsonb, 'Delhivery', 'Order value > ₹3000 to Tier 2 regional hub', 62, 'high', NOW() - INTERVAL '420 minutes'),
  ('ORD-RTO-107', 'rajesh.sharma@mumbaiortho.com', '+919820112233', 'shipped', 'pending', 'cod', 1499.00, 0.00, 0.00, 0.00, 1499.00, 'INR', '{"full_name": "Dr. Rajesh Sharma", "address_line1": "Flat 801, Sea View Towers", "address_line2": "Worli Sea Face", "city": "Mumbai", "state": "Maharashtra", "postal_code": "400018", "phone": "+919820112233"}'::jsonb, 'Delhivery', 'Auto-approved low risk order. Out for transit.', 15, 'low', NOW() - INTERVAL '1 day'),
  ('ORD-RTO-108', 'vikas.yadav.patna@gmail.com', '+917612345678', 'rto', 'failed', 'cod', 2499.00, 0.00, 0.00, 0.00, 2499.00, 'INR', '{"full_name": "Vikas Yadav", "address_line1": "Kankarbagh Main Road", "city": "Patna", "state": "Bihar", "postal_code": "800020", "phone": "+917612345678"}'::jsonb, 'Delhivery', 'Returned to origin after 3 failed delivery attempts', 72, 'critical', NOW() - INTERVAL '3 days')
ON CONFLICT (order_number) DO UPDATE SET
  status = EXCLUDED.status,
  risk_score = EXCLUDED.risk_score,
  risk_tier = EXCLUDED.risk_tier,
  shipping_address = EXCLUDED.shipping_address,
  notes = EXCLUDED.notes,
  updated_at = NOW();

-- ============================================================================
-- 15. SEED RTO VERIFICATIONS & NDR EVENTS
-- ============================================================================
INSERT INTO rto_verifications (
  order_id, phone, verification_type, status, otp_code,
  otp_expires_at, response_data, verified_at, created_at
)
VALUES
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-107' LIMIT 1), '+919820112233', 'otp_whatsapp', 'verified', '482910', NOW() - INTERVAL '1 day' + INTERVAL '5 minutes', '{"gateway": "meta_whatsapp_cloud_api"}'::jsonb, NOW() - INTERVAL '1 day' + INTERVAL '42 seconds', NOW() - INTERVAL '1 day'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-105' LIMIT 1), '+919443277889', 'otp_sms', 'sent', '531944', NOW() + INTERVAL '4 minutes', '{"provider": "msg91"}'::jsonb, NULL, NOW() - INTERVAL '1 minute'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-101' LIMIT 1), '+919876512345', 'wa_interactive', 'pending', NULL, NOW() + INTERVAL '5 hours', '{"template_name": "order_confirm_interactive"}'::jsonb, NULL, NOW() - INTERVAL '35 minutes'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-102' LIMIT 1), '+919123456780', 'otp_whatsapp', 'sent', '728190', NOW() + INTERVAL '3 minutes', '{"provider": "msg91"}'::jsonb, NULL, NOW() - INTERVAL '2 minutes'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-103' LIMIT 1), '+919845099881', 'otp_sms', 'failed', '882194', NOW() - INTERVAL '2 hours', '{"reason": "max_attempts_exceeded"}'::jsonb, NULL, NOW() - INTERVAL '3 hours'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-104' LIMIT 1), '+919789011223', 'otp_whatsapp', 'expired', '294811', NOW() - INTERVAL '3 hours', '{"reason": "timeout"}'::jsonb, NULL, NOW() - INTERVAL '4 hours'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-106' LIMIT 1), '+919811122334', 'manual_call', 'verified', NULL, NULL, '{"agent": "Priya", "notes": "Confirmed address landmark"}'::jsonb, NOW() - INTERVAL '6 hours', NOW() - INTERVAL '7 hours'),
  (NULL, '+919845012345', 'admin_override', 'verified', NULL, NULL, '{"admin_user": "admin@cervicalpro.com"}'::jsonb, NOW() - INTERVAL '12 hours', NOW() - INTERVAL '12 hours'),
  (NULL, '+917645678901', 'wa_interactive', 'cancelled_by_customer', NULL, NULL, '{"button_clicked": "btn_cancel_order"}'::jsonb, NULL, NOW() - INTERVAL '18 hours'),
  (NULL, '+918750123456', 'otp_sms', 'verified', '719302', NOW() - INTERVAL '2 days' + INTERVAL '5 minutes', '{"provider": "msg91"}'::jsonb, NOW() - INTERVAL '2 days' + INTERVAL '28 seconds', NOW() - INTERVAL '2 days');

INSERT INTO ndr_events (
  order_id, shipment_id, awb, carrier, attempt_number,
  ndr_reason, ndr_code, action_taken, customer_response,
  rescheduled_date, created_at
)
VALUES
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-108' LIMIT 1), 'SHP-DEL-9901', 'DLHV-9988220011', 'Delhivery', 1, 'Customer not available / Phone not answered', 'NDR-01', 'wa_reschedule_sent', 'Deliver tomorrow after 4 PM', CURRENT_DATE + INTERVAL '1 day', NOW() - INTERVAL '3 days'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-108' LIMIT 1), 'SHP-DEL-9901', 'DLHV-9988220011', 'Delhivery', 2, 'Door locked / Premises closed', 'NDR-04', 'sms_and_admin_alert', 'Out of station till weekend', CURRENT_DATE + INTERVAL '2 days', NOW() - INTERVAL '2 days'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-108' LIMIT 1), 'SHP-DEL-9901', 'DLHV-9988220011', 'Delhivery', 3, 'Customer refused delivery / Changed mind', 'NDR-08', 'auto_rto', 'Refused at doorstep', NULL, NOW() - INTERVAL '1 day'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-101' LIMIT 1), 'SHP-DEL-9902', 'DLHV-9988220022', 'Delhivery', 1, 'Incomplete address / Landmark missing', 'NDR-02', 'wa_address_update_sent', 'Updated landmark: Opposite Shiv Mandir', CURRENT_DATE + INTERVAL '1 day', NOW() - INTERVAL '1 day'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-102' LIMIT 1), 'SHP-SR-8801', 'SRCK-8877110033', 'Shiprocket', 1, 'Cash not ready / Requested UPI payment link', 'NDR-06', 'upi_qr_link_sent', 'Requested Razorpay QR', CURRENT_DATE + INTERVAL '1 day', NOW() - INTERVAL '2 days'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-102' LIMIT 1), 'SHP-SR-8801', 'SRCK-8877110033', 'Shiprocket', 2, 'Customer postponed delivery', 'NDR-03', 'reschedule_approved', 'Deliver on Saturday', CURRENT_DATE + INTERVAL '2 days', NOW() - INTERVAL '1 day'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-103' LIMIT 1), 'SHP-BD-7701', 'BLDT-7766009944', 'Bluedart', 1, 'Wrong address / Pincode mismatch', 'NDR-05', 'admin_alerted', 'No response to automated calls', NULL, NOW() - INTERVAL '2 days'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-103' LIMIT 1), 'SHP-BD-7701', 'BLDT-7766009944', 'Bluedart', 2, 'Consignee refused to accept', 'NDR-08', 'rto_initiated', 'Recipient claims did not order', NULL, NOW() - INTERVAL '1 day'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-104' LIMIT 1), 'SHP-DEL-9903', 'DLHV-9988220044', 'Delhivery', 1, 'Restricted entry / Security denied access', 'NDR-07', 'wa_reschedule_sent', 'Leave with building security', CURRENT_DATE + INTERVAL '1 day', NOW() - INTERVAL '1 day'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-105' LIMIT 1), 'SHP-SR-8802', 'SRCK-8877110055', 'Shiprocket', 1, 'Customer asked for open delivery', 'NDR-09', 'support_call_initiated', 'Explained sealed box policy', CURRENT_DATE + INTERVAL '1 day', NOW() - INTERVAL '20 hours'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-106' LIMIT 1), 'SHP-DEL-9904', 'DLHV-9988220066', 'Delhivery', 1, 'Customer not available / Phone off', 'NDR-01', 'wa_reschedule_sent', 'Deliver tomorrow at 5 PM', CURRENT_DATE + INTERVAL '1 day', NOW() - INTERVAL '16 hours'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-106' LIMIT 1), 'SHP-DEL-9904', 'DLHV-9988220066', 'Delhivery', 2, 'Self pickup requested by customer', 'NDR-11', 'hub_pickup_scheduled', 'Collecting from regional hub', CURRENT_DATE + INTERVAL '1 day', NOW() - INTERVAL '4 hours'),
  ((SELECT id FROM orders WHERE order_number = 'ORD-RTO-107' LIMIT 1), 'SHP-DEL-9905', 'DLHV-9988220077', 'Delhivery', 1, 'Customer requested evening delivery', 'NDR-03', 'reschedule_approved', 'Delivering today at 6:30 PM', CURRENT_DATE, NOW() - INTERVAL '8 hours');

-- ============================================================================
-- 16. SEED RTO ANALYTICS DAILY (30 Days of Aggregates)
-- ============================================================================
DO $$
DECLARE
  v_day_offset INT;
  v_curr_date DATE;
  v_delhivery_shipments INT;
  v_delhivery_rto INT;
  v_shiprocket_shipments INT;
  v_shiprocket_rto INT;
  v_bluedart_shipments INT;
  v_bluedart_rto INT;
  v_flagship_id UUID;
  v_pillow_id UUID;
  v_massage_gun_id UUID;
BEGIN
  SELECT id INTO v_flagship_id FROM products WHERE slug = 'cervicalpro-traction-device' LIMIT 1;
  SELECT id INTO v_pillow_id FROM products WHERE slug = 'theracurve-orthopedic-pillow' LIMIT 1;
  SELECT id INTO v_massage_gun_id FROM products WHERE slug = 'deeprelief-massage-gun' LIMIT 1;

  FOR v_day_offset IN 0..29 LOOP
    v_curr_date := CURRENT_DATE - (v_day_offset || ' days')::INTERVAL;
    v_delhivery_shipments := 22 + (v_day_offset % 7) * 2;
    v_delhivery_rto := 2 + (v_day_offset % 4);
    v_shiprocket_shipments := 14 + (v_day_offset % 5) * 2;
    v_shiprocket_rto := 2 + (v_day_offset % 3);
    v_bluedart_shipments := 8 + (v_day_offset % 3);
    v_bluedart_rto := 0 + (v_day_offset % 2);

    INSERT INTO rto_analytics_daily (
      date, carrier, product_id, state, payment_method, risk_tier,
      total_shipments, total_delivered, total_rto, rto_percentage, rto_cost_estimated
    )
    VALUES (
      v_curr_date, 'delhivery', v_flagship_id, 'Maharashtra', 'cod', 'low',
      v_delhivery_shipments, v_delhivery_shipments - v_delhivery_rto, v_delhivery_rto,
      ROUND((v_delhivery_rto::decimal / NULLIF(v_delhivery_shipments, 0)::decimal) * 100, 2),
      v_delhivery_rto * 120.00
    )
    ON CONFLICT (date, carrier, product_id, state, payment_method, risk_tier) DO UPDATE SET
      total_shipments = EXCLUDED.total_shipments,
      total_delivered = EXCLUDED.total_delivered,
      total_rto = EXCLUDED.total_rto,
      rto_percentage = EXCLUDED.rto_percentage,
      rto_cost_estimated = EXCLUDED.rto_cost_estimated,
      updated_at = NOW();

    INSERT INTO rto_analytics_daily (
      date, carrier, product_id, state, payment_method, risk_tier,
      total_shipments, total_delivered, total_rto, rto_percentage, rto_cost_estimated
    )
    VALUES (
      v_curr_date, 'shiprocket', v_pillow_id, 'Uttar Pradesh', 'cod', 'high',
      v_shiprocket_shipments, v_shiprocket_shipments - v_shiprocket_rto, v_shiprocket_rto,
      ROUND((v_shiprocket_rto::decimal / NULLIF(v_shiprocket_shipments, 0)::decimal) * 100, 2),
      v_shiprocket_rto * 120.00
    )
    ON CONFLICT (date, carrier, product_id, state, payment_method, risk_tier) DO UPDATE SET
      total_shipments = EXCLUDED.total_shipments,
      total_delivered = EXCLUDED.total_delivered,
      total_rto = EXCLUDED.total_rto,
      rto_percentage = EXCLUDED.rto_percentage,
      rto_cost_estimated = EXCLUDED.rto_cost_estimated,
      updated_at = NOW();

    INSERT INTO rto_analytics_daily (
      date, carrier, product_id, state, payment_method, risk_tier,
      total_shipments, total_delivered, total_rto, rto_percentage, rto_cost_estimated
    )
    VALUES (
      v_curr_date, 'bluedart', v_massage_gun_id, 'Karnataka', 'razorpay', 'low',
      v_bluedart_shipments, v_bluedart_shipments - v_bluedart_rto, v_bluedart_rto,
      ROUND((v_bluedart_rto::decimal / NULLIF(v_bluedart_shipments, 0)::decimal) * 100, 2),
      v_bluedart_rto * 120.00
    )
    ON CONFLICT (date, carrier, product_id, state, payment_method, risk_tier) DO UPDATE SET
      total_shipments = EXCLUDED.total_shipments,
      total_delivered = EXCLUDED.total_delivered,
      total_rto = EXCLUDED.total_rto,
      rto_percentage = EXCLUDED.rto_percentage,
      rto_cost_estimated = EXCLUDED.rto_cost_estimated,
      updated_at = NOW();
  END LOOP;
END $$;

-- ============================================================================
-- 17. SEED AUTH SYSTEM DATA (PRD Section 19)
-- ============================================================================
INSERT INTO store_settings (key, value)
VALUES (
  'auth_config',
  jsonb_build_object(
    'primary_method', 'phone_otp',
    'google_oauth_enabled', true,
    'guest_checkout_enabled', true,
    'otp_provider', 'msg91',
    'otp_length', 6,
    'otp_expiry_seconds', 300,
    'otp_max_attempts', 3,
    'otp_resend_cooldown_seconds', 60,
    'otp_hourly_limit', 3,
    'otp_daily_limit', 10,
    'otp_ip_hourly_limit', 20,
    'country_code_default', '+91',
    'country_codes_allowed', jsonb_build_array('+91'),
    'dlt_template_id', '120716XXXXXXXXXX',
    'session_duration_days', 7,
    'max_concurrent_sessions', 3,
    'phone_linking_required_for_google', true,
    'profile_completion_required', false,
    'checkout_auth_required', true
  )
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  updated_at = NOW();

-- 17B. OTP AUDIT LOGS (PRD Section 19.2 & 19.3)
INSERT INTO otp_audit_log (
  phone, otp_type, status, ip_address, user_agent, attempt_count, created_at
)
VALUES
  ('+919820112233', 'login', 'verified', '103.21.124.45'::inet, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1', 1, NOW() - INTERVAL '6 days 18 hours'),
  ('+919820112233', 'checkout', 'verified', '103.21.124.45'::inet, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1', 1, NOW() - INTERVAL '1 day 2 hours'),
  ('+919845012345', 'signup', 'verified', '49.207.180.12'::inet, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 1, NOW() - INTERVAL '5 days 14 hours'),
  ('+919845012345', 'phone_link', 'verified', '49.207.180.12'::inet, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 1, NOW() - INTERVAL '5 days 13 hours 55 minutes'),
  ('+919811023456', 'login', 'verified', '152.57.34.120'::inet, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 1, NOW() - INTERVAL '4 days 20 hours'),
  ('+919822034567', 'login', 'verified', '106.51.72.88'::inet, 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.6312.118 Mobile Safari/537.36', 1, NOW() - INTERVAL '4 days 9 hours'),
  ('+919840045678', 'checkout', 'verified', '182.74.241.10'::inet, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 1, NOW() - INTERVAL '3 days 16 hours'),
  ('+919830056789', 'signup', 'verified', '115.187.42.90'::inet, 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1', 1, NOW() - INTERVAL '3 days 11 hours'),
  ('+919829067890', 'phone_link', 'verified', '122.160.198.54'::inet, 'Mozilla/5.0 (Linux; Android 13; Pixel 7 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36', 1, NOW() - INTERVAL '2 days 22 hours'),
  ('+919872078901', 'login', 'verified', '157.39.112.44'::inet, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 1, NOW() - INTERVAL '2 days 15 hours'),
  ('+918750123456', 'signup', 'verified', '223.187.65.18'::inet, 'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36', 1, NOW() - INTERVAL '2 days 4 hours'),
  ('+918744678901', 'signup', 'verified', '103.248.92.11'::inet, 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15', 1, NOW() - INTERVAL '10 hours'),
  ('+918765234567', 'login', 'failed', '117.201.88.32'::inet, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1', 2, NOW() - INTERVAL '1 day 19 hours'),
  ('+918765234567', 'login', 'verified', '117.201.88.32'::inet, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1', 1, NOW() - INTERVAL '1 day 18 hours 55 minutes'),
  ('+918712567890', 'login', 'failed', '117.211.75.40'::inet, 'Mozilla/5.0 (Linux; Android 12; Redmi Note 11) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36', 3, NOW() - INTERVAL '14 hours'),
  ('+917612345678', 'checkout', 'failed', '103.57.185.22'::inet, 'Mozilla/5.0 (Linux; Android 11; vivo 1906) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36', 3, NOW() - INTERVAL '8 hours'),
  ('+919123499001', 'login', 'failed', '103.228.156.42'::inet, 'Mozilla/5.0 (Linux; Android 12; M2004J19C) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36', 3, NOW() - INTERVAL '45 minutes'),
  ('+918790345678', 'checkout', 'expired', '183.82.110.65'::inet, 'Mozilla/5.0 (Linux; Android 14; OnePlus 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36', 1, NOW() - INTERVAL '1 day 12 hours'),
  ('+918790345678', 'checkout', 'verified', '183.82.110.65'::inet, 'Mozilla/5.0 (Linux; Android 14; OnePlus 12) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36', 1, NOW() - INTERVAL '1 day 11 hours 50 minutes'),
  ('+917623456789', 'login', 'expired', '157.39.24.89'::inet, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1', 1, NOW() - INTERVAL '6 hours'),
  ('+919400011223', 'checkout', 'expired', '117.216.48.95'::inet, 'Mozilla/5.0 (Linux; Android 13; SM-M336BU) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36', 1, NOW() - INTERVAL '20 minutes'),
  ('+917001998877', 'signup', 'rate_limited', '185.220.101.5'::inet, 'Mozilla/5.0 (X11; Linux x86_64; rv:109.0) Gecko/20100101 Firefox/119.0', 4, NOW() - INTERVAL '3 hours'),
  ('+917002887766', 'signup', 'rate_limited', '194.26.29.112'::inet, 'Python-urllib/3.10', 5, NOW() - INTERVAL '2 hours'),
  ('+917003776655', 'checkout', 'rate_limited', '185.246.128.80'::inet, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/118.0', 4, NOW() - INTERVAL '1 hour 30 minutes'),
  ('+918700456789', 'login', 'sent', '122.170.21.14'::inet, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 1, NOW() - INTERVAL '18 hours'),
  ('+917634567890', 'checkout', 'sent', '223.189.14.78'::inet, 'Mozilla/5.0 (Linux; Android 13; Realme 10 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Mobile Safari/537.36', 1, NOW() - INTERVAL '4 hours'),
  ('+919820112233', 'login', 'sent', '103.21.124.45'::inet, 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1', 1, NOW() - INTERVAL '5 minutes');

-- 17C. UPDATE EXISTING PROFILES (Safely updates existing auth profiles)
UPDATE public.profiles
SET
  phone_verified = TRUE,
  auth_provider = 'phone',
  login_count = CASE WHEN COALESCE(login_count, 0) = 0 THEN 3 ELSE login_count END,
  last_login_at = CASE WHEN last_login_at IS NULL THEN NOW() - INTERVAL '2 days' ELSE last_login_at END,
  updated_at = NOW();

WITH ranked_profiles AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at ASC, id ASC) as rn
  FROM public.profiles
)
UPDATE public.profiles p
SET
  auth_provider = CASE
    WHEN rp.rn = 2 THEN 'google'
    WHEN rp.rn = 3 THEN 'google'
    WHEN rp.rn = 4 THEN 'google'
    ELSE 'phone'
  END,
  phone_verified = CASE
    WHEN rp.rn = 4 THEN FALSE
    ELSE TRUE
  END,
  google_email = CASE
    WHEN rp.rn IN (2, 3, 4) THEN COALESCE(p.email, 'google.user.' || rp.rn || '@gmail.com')
    ELSE p.google_email
  END,
  phone_linked_at = CASE
    WHEN rp.rn IN (2, 3) THEN NOW() - INTERVAL '5 days'
    WHEN rp.rn = 4 THEN NULL
    ELSE p.phone_linked_at
  END,
  login_count = CASE
    WHEN rp.rn = 1 THEN 12
    WHEN rp.rn = 2 THEN 7
    WHEN rp.rn = 3 THEN 4
    WHEN rp.rn = 4 THEN 1
    ELSE (COALESCE(p.login_count, 1) + (rp.rn % 5))
  END,
  last_login_at = CASE
    WHEN rp.rn = 1 THEN NOW() - INTERVAL '3 hours'
    WHEN rp.rn = 2 THEN NOW() - INTERVAL '1 day 4 hours'
    WHEN rp.rn = 3 THEN NOW() - INTERVAL '2 days 10 hours'
    WHEN rp.rn = 4 THEN NOW() - INTERVAL '15 minutes'
    ELSE NOW() - ((rp.rn % 7 + 1) || ' days')::INTERVAL
  END,
  updated_at = NOW()
FROM ranked_profiles rp
WHERE p.id = rp.id;

-- ============================================================================
-- SEEDING COMPLETE!
-- ============================================================================



