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
-- SEEDING COMPLETE!
-- ============================================================================
