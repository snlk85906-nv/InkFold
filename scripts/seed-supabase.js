/**
 * Cervical Pro — Complete Supabase Data Seeder
 * Run via: node scripts/seed-supabase.js
 */

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read .env file
const envPath = path.resolve(__dirname, "../.env");
let supabaseUrl = process.env.VITE_SUPABASE_URL;
let supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const [k, ...vParts] = trimmed.split("=");
    const key = k.trim();
    const val = vParts.join("=").trim().replace(/^["']|["']$/g, "");
    if (key === "VITE_SUPABASE_URL" && !supabaseUrl) supabaseUrl = val;
    if (key === "VITE_SUPABASE_ANON_KEY" && !supabaseKey) supabaseKey = val;
    if (key === "SUPABASE_SERVICE_ROLE_KEY") supabaseKey = val;
  }
}

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// ============================================================================
// 1. CATEGORIES DATA
// ============================================================================
const CATEGORIES = [
  {
    name: "Cervical Devices",
    slug: "cervical-devices",
    description: "Orthopedic neck stretchers, traction collars, and decompression devices engineered for instant pain relief.",
    image_url: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158",
    sort_order: 1,
    is_active: true,
    meta_title: "Cervical Devices & Neck Traction — Cervical Pro",
    meta_description: "Doctor-recommended cervical decompression devices for natural, drug-free neck pain relief.",
  },
  {
    name: "Lumbar Support",
    slug: "lumbar-support",
    description: "Ergonomic memory foam cushions, air traction belts, and back supports for daily office and home sitting.",
    image_url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600&q=80",
    sort_order: 2,
    is_active: true,
    meta_title: "Lumbar Support & Back Cushions — Cervical Pro",
    meta_description: "Anatomical lumbar support cushions designed to relieve lower back stiffness and sciatica.",
  },
  {
    name: "Massage & Recovery",
    slug: "massage-tools",
    description: "High-torque percussion massage guns, heated neck rollers, and acupressure therapy tools.",
    image_url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=600&q=80",
    sort_order: 3,
    is_active: true,
    meta_title: "Massage & Muscle Recovery Tools — Cervical Pro",
    meta_description: "Deep tissue percussion and thermal rollers for rapid post-workout and daily neck recovery.",
  },
  {
    name: "Ergonomic Pillows",
    slug: "ergonomic-pillows",
    description: "Cooling gel orthopedic memory foam cervical contour pillows for pain-free restorative sleep.",
    image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=600&q=80",
    sort_order: 4,
    is_active: true,
    meta_title: "Orthopedic Cervical Contour Pillows — Cervical Pro",
    meta_description: "Contour pillows engineered to maintain natural cervical spine curvature all night.",
  },
  {
    name: "Posture Correctors",
    slug: "posture-correctors",
    description: "Breathable adjustable clavicle braces and spinal posture trainers for slouch-free living.",
    image_url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&q=80",
    sort_order: 5,
    is_active: true,
    meta_title: "Posture Correctors & Upper Back Braces — Cervical Pro",
    meta_description: "Discreet, comfortable upper back braces that retrain muscle memory and correct slouching.",
  },
];

// ============================================================================
// 2. PRODUCTS DATA
// ============================================================================
const RAW_PRODUCTS = [
  {
    name: "CervicalPro™ Smart Neck Traction Device",
    slug: "cervicalpro-traction-device",
    short_description: "Doctor-recommended three-way cervical spine decompression for instant, long-lasting neck and shoulder pain relief.",
    description: "<p>The <strong>CervicalPro™ Smart Neck Traction Device</strong> is engineered in collaboration with leading orthopedic specialists to safely decompress the cervical vertebrae (C1–C7), expand intervertebral disc spaces, and relieve pinched nerve roots.</p>",
    category_slug: "cervical-devices",
    base_price: 1499.00,
    compare_at_price: 3999.00,
    cost_price: 520.00,
    sku: "CP-TRAC-01",
    barcode: "8901234567890",
    stock_quantity: 48,
    low_stock_threshold: 8,
    weight_grams: 350,
    is_active: true,
    is_featured: true,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["bestseller", "traction", "doctor-choice", "neck", "pain-relief"],
    meta_title: "CervicalPro™ Smart Neck Traction Device — Cervical Pro",
    meta_description: "Doctor-recommended three-way cervical spine decompression for pain-free living.",
    sales_count: 5240,
    avg_rating: 4.9,
    review_count: 1420,
  },
  {
    name: "SpineAlign™ Ergonomic Memory Foam Lumbar Support",
    slug: "spinealign-lumbar-support",
    short_description: "Anatomical lumbar curve cushion engineered for all-day office and driving comfort.",
    description: "<p>Engineered with 100% high-density responsive memory foam, the <strong>SpineAlign™ Lumbar Support Cushion</strong> contours to your lower back curvature (L1–L5), preventing slouching and reducing disc pressure while sitting.</p>",
    category_slug: "lumbar-support",
    base_price: 1299.00,
    compare_at_price: 2499.00,
    cost_price: 450.00,
    sku: "CP-LUMB-02",
    barcode: "8901234567891",
    stock_quantity: 32,
    low_stock_threshold: 10,
    weight_grams: 550,
    is_active: true,
    is_featured: true,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["lumbar", "ergonomic", "office", "back-support", "sciatica"],
    meta_title: "SpineAlign™ Ergonomic Lumbar Support Cushion — Cervical Pro",
    meta_description: "Anatomical lumbar memory foam cushion for pain-free office and car seating.",
    sales_count: 3180,
    avg_rating: 4.8,
    review_count: 890,
  },
  {
    name: "DeepRelief™ Percussion Muscle Massage Gun",
    slug: "deeprelief-massage-gun",
    short_description: "High-torque brushless motor delivering deep tissue relief across 6 customizable speed levels.",
    description: "<p>The <strong>DeepRelief™ Percussion Massage Gun</strong> delivers 3200 RPM of deep tissue vibration to break up stubborn myofascial adhesions, improve lymphatic drainage, and accelerate muscle recovery.</p>",
    category_slug: "massage-tools",
    base_price: 2499.00,
    compare_at_price: 4999.00,
    cost_price: 850.00,
    sku: "CP-MASS-03",
    barcode: "8901234567892",
    stock_quantity: 19,
    low_stock_threshold: 5,
    weight_grams: 780,
    is_active: true,
    is_featured: true,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["massage", "recovery", "bestseller", "percussion", "deep-tissue"],
    meta_title: "DeepRelief™ Percussion Muscle Massage Gun — Cervical Pro",
    meta_description: "Professional deep tissue muscle massage gun with 6 speed heads.",
    sales_count: 2490,
    avg_rating: 4.9,
    review_count: 640,
  },
  {
    name: "TheraCurve™ Orthopedic Cervical Contour Pillow",
    slug: "theracurve-orthopedic-pillow",
    short_description: "Cooling gel memory foam pillow providing optimal spinal alignment in all sleeping positions.",
    description: "<p>The <strong>TheraCurve™ Orthopedic Contour Pillow</strong> features dual-height ergonomic contours (4.7” and 3.9”) crafted to cradle your neck, reduce morning stiffness, and eliminate sleep-induced headaches.</p>",
    category_slug: "ergonomic-pillows",
    base_price: 1899.00,
    compare_at_price: 3499.00,
    cost_price: 680.00,
    sku: "CP-PILL-04",
    barcode: "8901234567893",
    stock_quantity: 26,
    low_stock_threshold: 8,
    weight_grams: 920,
    is_active: true,
    is_featured: true,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["pillow", "sleep", "cervical", "contour", "memory-foam"],
    meta_title: "TheraCurve™ Orthopedic Cervical Contour Pillow — Cervical Pro",
    meta_description: "Memory foam orthopedic contour pillow for deep, pain-free sleep.",
    sales_count: 4120,
    avg_rating: 4.9,
    review_count: 910,
  },
  {
    name: "PosturePro™ Clavicle Support & Posture Corrector",
    slug: "posturepro-posture-corrector",
    short_description: "Breathable, adjustable upper back brace for natural slouch prevention and muscle memory retraining.",
    description: "<p>Wear the <strong>PosturePro™ Corrector</strong> for just 20 to 30 minutes daily to naturally pull back rounded shoulders, align the clavicle, and prevent chronic hunching.</p>",
    category_slug: "posture-correctors",
    base_price: 999.00,
    compare_at_price: 1999.00,
    cost_price: 290.00,
    sku: "CP-POST-05",
    barcode: "8901234567894",
    stock_quantity: 55,
    low_stock_threshold: 12,
    weight_grams: 180,
    is_active: true,
    is_featured: true,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["posture", "brace", "clavicle", "slouching", "upper-back"],
    meta_title: "PosturePro™ Clavicle Support & Posture Corrector — Cervical Pro",
    meta_description: "Adjustable lightweight posture corrector for daily spinal wellness.",
    sales_count: 3890,
    avg_rating: 4.7,
    review_count: 520,
  },
  {
    name: "ThermaRoll™ Heated Vibrating Neck Roller",
    slug: "thermaroll-heated-neck-roller",
    short_description: "Infrared heat combined with dual rotating acupressure rollers.",
    description: "<p>The <strong>ThermaRoll™ Heated Neck Roller</strong> combines 42°C constant thermal therapy with bi-directional shiatsu kneading nodes for fast relief of tight trapezius muscles.</p>",
    category_slug: "massage-tools",
    base_price: 2199.00,
    compare_at_price: 3999.00,
    cost_price: 780.00,
    sku: "CP-ROLL-06",
    barcode: "8901234567895",
    stock_quantity: 14,
    low_stock_threshold: 4,
    weight_grams: 620,
    is_active: true,
    is_featured: false,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["roller", "heat", "acupressure", "neck", "shiatsu"],
    meta_title: "ThermaRoll™ Heated Vibrating Neck Roller — Cervical Pro",
    meta_description: "Thermal infrared acupressure roller for rapid trapezius knot release.",
    sales_count: 1240,
    avg_rating: 4.8,
    review_count: 310,
  },
  {
    name: "InflataCare™ 3-Tube Inflatable Neck Decompression Collar",
    slug: "inflatacare-cervical-collar",
    short_description: "Portable pneumatic cervical air traction stretcher for fast pinch-nerve release.",
    description: "<p>Featuring triple-tier velvet air chambers and a fast-action brass valve pump, the <strong>InflataCare™ Collar</strong> allows customizable traction decompression anywhere at home or during travel.</p>",
    category_slug: "cervical-devices",
    base_price: 1199.00,
    compare_at_price: 2299.00,
    cost_price: 380.00,
    sku: "CP-INFL-07",
    barcode: "8901234567896",
    stock_quantity: 42,
    low_stock_threshold: 10,
    weight_grams: 260,
    is_active: true,
    is_featured: false,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["traction", "inflatable", "cervical", "travel", "collar"],
    meta_title: "InflataCare™ Inflatable Neck Decompression Collar — Cervical Pro",
    meta_description: "Portable 3-tier air traction neck collar for home & travel.",
    sales_count: 1890,
    avg_rating: 4.8,
    review_count: 420,
  },
  {
    name: "LumbarCare™ Air Traction Lower Back Belt",
    slug: "lumbarcare-traction-belt",
    short_description: "Clinical-grade expandable lumbar traction belt providing spinal decompression.",
    description: "<p>The <strong>LumbarCare™ Belt</strong> expands vertically by 7cm under inflation, lifting the upper body weight off the lower spine and relieving pinched spinal nerves.</p>",
    category_slug: "lumbar-support",
    base_price: 2899.00,
    compare_at_price: 4999.00,
    cost_price: 950.00,
    sku: "CP-BELT-08",
    barcode: "8901234567897",
    stock_quantity: 30,
    low_stock_threshold: 6,
    weight_grams: 680,
    is_active: true,
    is_featured: false,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["lumbar", "belt", "traction", "decompression", "lower-back"],
    meta_title: "LumbarCare™ Air Traction Lower Back Belt — Cervical Pro",
    meta_description: "Expandable pneumatic lumbar traction belt for lower back pain relief.",
    sales_count: 220,
    avg_rating: 4.8,
    review_count: 62,
  },
  {
    name: "ZeroGravity™ Wedge Leg Elevation & Footrest",
    slug: "zerogravity-footrest-wedge",
    short_description: "High-density anatomical wedge pillow designed to improve venous circulation and relieve lower spinal strain.",
    description: "<p>The <strong>ZeroGravity™ Wedge Cushion</strong> elevates the legs at an optimal 45° angle to reduce leg swelling, promote venous return, and flatten the lumbar lordosis for profound pelvic relaxation.</p>",
    category_slug: "lumbar-support",
    base_price: 1699.00,
    compare_at_price: 3299.00,
    cost_price: 580.00,
    sku: "CP-WDG-09",
    barcode: "8901234567898",
    stock_quantity: 38,
    low_stock_threshold: 8,
    weight_grams: 850,
    is_active: true,
    is_featured: true,
    is_taxable: true,
    tax_rate: 18.00,
    tags: ["wedge", "elevation", "circulation", "recovery", "footrest"],
    meta_title: "ZeroGravity™ Wedge Leg Elevation Cushion — Cervical Pro",
    meta_description: "Ergonomic leg elevation wedge for circulation and spinal wellness.",
    sales_count: 1450,
    avg_rating: 4.9,
    review_count: 280,
  },
];

// ============================================================================
// 3. PRODUCT IMAGES DATA
// ============================================================================
const RAW_IMAGES = [
  { slug: "cervicalpro-traction-device", url: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow1.jpg?v=1770526158", alt_text: "CervicalPro Smart Neck Traction Device Front", sort_order: 1, is_primary: true },
  { slug: "cervicalpro-traction-device", url: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159", alt_text: "CervicalPro Side Angle", sort_order: 2, is_primary: false },
  { slug: "cervicalpro-traction-device", url: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80", alt_text: "Clinical Demonstration", sort_order: 3, is_primary: false },
  { slug: "spinealign-lumbar-support", url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80", alt_text: "SpineAlign Cushion", sort_order: 1, is_primary: true },
  { slug: "deeprelief-massage-gun", url: "https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=800&q=80", alt_text: "DeepRelief Gun Set", sort_order: 1, is_primary: true },
  { slug: "theracurve-orthopedic-pillow", url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80", alt_text: "TheraCurve Pillow", sort_order: 1, is_primary: true },
  { slug: "posturepro-posture-corrector", url: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800&q=80", alt_text: "PosturePro Brace", sort_order: 1, is_primary: true },
  { slug: "thermaroll-heated-neck-roller", url: "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=80", alt_text: "ThermaRoll Roller", sort_order: 1, is_primary: true },
  { slug: "inflatacare-cervical-collar", url: "https://cdn.shopify.com/s/files/1/0983/4705/7433/files/CervicalProNeckTractionPillow2.jpg?v=1770526159", alt_text: "InflataCare Collar", sort_order: 1, is_primary: true },
  { slug: "lumbarcare-traction-belt", url: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80", alt_text: "LumbarCare Belt", sort_order: 1, is_primary: true },
  { slug: "zerogravity-footrest-wedge", url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800&q=80", alt_text: "ZeroGravity Wedge", sort_order: 1, is_primary: true }
];

// ============================================================================
// 4. BUNDLES DATA
// ============================================================================
const RAW_BUNDLES = [
  { slug: "cervicalpro-traction-device", name: "1x Standard Pack", quantity: 1, price: 1499.00, compare_at_price: 3999.00, badge: null, discount_code: null, is_default: false, sort_order: 1 },
  { slug: "cervicalpro-traction-device", name: "2x Family Care Double Pack", quantity: 2, price: 2499.00, compare_at_price: 7998.00, badge: "Most Popular", discount_code: "DOUBLE", is_default: true, sort_order: 2 },
  { slug: "cervicalpro-traction-device", name: "3x Ultimate Spine Care Pack", quantity: 3, price: 3499.00, compare_at_price: 11997.00, badge: "Best Value", discount_code: "ULTIMATE", is_default: false, sort_order: 3 },
  { slug: "spinealign-lumbar-support", name: "1x Single Cushion", quantity: 1, price: 1299.00, compare_at_price: 2499.00, badge: null, discount_code: null, is_default: true, sort_order: 1 },
  { slug: "spinealign-lumbar-support", name: "2x Home & Car Bundle", quantity: 2, price: 2199.00, compare_at_price: 4998.00, badge: "Save Extra ₹400", discount_code: "LUMBAR2", is_default: false, sort_order: 2 },
  { slug: "zerogravity-footrest-wedge", name: "1x Single Wedge", quantity: 1, price: 1699.00, compare_at_price: 3299.00, badge: null, discount_code: null, is_default: true, sort_order: 1 },
  { slug: "zerogravity-footrest-wedge", name: "2x Couples Recovery Pack", quantity: 2, price: 2999.00, compare_at_price: 6598.00, badge: "Best Value", discount_code: "WEDGE2", is_default: false, sort_order: 2 }
];

// ============================================================================
// 5. PRODUCT FAQS DATA
// ============================================================================
const RAW_FAQS = [
  { slug: "cervicalpro-traction-device", question: "How often and how long should I use CervicalPro™ each day?", answer: "We recommend using the device for 10 to 15 minutes per session, once or twice daily. Start with gentle pressure during the first 3 days to allow your neck muscles and cervical ligaments to adjust.", sort_order: 1 },
  { slug: "cervicalpro-traction-device", question: "How does pneumatic cervical traction relieve nerve compression?", answer: "By gently elevating the head upwards, pneumatic air traction creates vertical expansion between the C1–C7 vertebrae. This reduces pressure on the intervertebral discs, allows herniated or bulging disc material to retract, and relieves impinged nerve roots.", sort_order: 2 },
  { slug: "cervicalpro-traction-device", question: "Is this device suitable for travel and office use?", answer: "Yes! The device is lightweight (350g) and completely portable. It deflates flat in seconds, making it effortless to pack in your bag or backpack for use during flights, train journeys, or office breaks.", sort_order: 3 },
  { slug: "cervicalpro-traction-device", question: "What if I am not satisfied with my results?", answer: "Every Cervical Pro product is protected by our 30-Day Risk-Free In-Home Trial and a 1-Year Full Replacement Guarantee. If you are not completely delighted and pain-free, contact our customer support for a prompt refund.", sort_order: 4 },
  { slug: "spinealign-lumbar-support", question: "Does this lumbar cushion fit on all office chairs and car seats?", answer: "Yes. SpineAlign features dual adjustable elastic quick-snap buckle straps that secure firmly around any standard office chair, gaming chair, recliner, or car seat.", sort_order: 1 },
  { slug: "zerogravity-footrest-wedge", question: "What angle of elevation does the ZeroGravity Wedge provide?", answer: "The wedge provides an anatomically engineered 45° angle of elevation that relieves venous blood pooling in the calves while taking pressure off the lower lumbar spine.", sort_order: 1 }
];

// ============================================================================
// 6. REVIEWS DATA
// ============================================================================
const RAW_REVIEWS = [
  {
    slug: "cervicalpro-traction-device",
    rating: 5,
    title: "Life-changing relief after 3 years of neck pain & radiculopathy",
    body: "I spend 9+ hours a day on my laptop as a software engineer and developed severe cervical spondylosis with tingling down my right arm. Just 15 minutes with this device every evening relieved the radiating numbness in my fingers. Absolutely worth every rupee!",
    images: ["https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=400&q=80"],
    is_verified: true,
    is_approved: true,
    helpful_count: 84,
    reviewer_name: "Dr. Rajesh Sharma",
    reviewer_location: "Mumbai, MH",
    created_at: new Date(Date.now() - 3 * 86400000).toISOString()
  },
  {
    slug: "cervicalpro-traction-device",
    rating: 5,
    title: "Better than my monthly physical therapy visits",
    body: "The traction is smooth and customizable. My physiotherapist recommended clinical cervical traction and this home device gives the exact same decompressive release without paying ₹1200 per session.",
    images: [],
    is_verified: true,
    is_approved: true,
    helpful_count: 42,
    reviewer_name: "Priya Nair",
    reviewer_location: "Bengaluru, KA",
    created_at: new Date(Date.now() - 7 * 86400000).toISOString()
  },
  {
    slug: "cervicalpro-traction-device",
    rating: 5,
    title: "Exceptional build quality and super comfortable velour skin",
    body: "Soft breathable velour finish, doesn't pinch your throat or irritate sensitive skin. Ordered the 2-pack so my spouse could have one as well. Delivered in 2 days to Delhi.",
    images: [],
    is_verified: true,
    is_approved: true,
    helpful_count: 29,
    reviewer_name: "Amitabh Sen",
    reviewer_location: "New Delhi, DL",
    created_at: new Date(Date.now() - 12 * 86400000).toISOString()
  },
  {
    slug: "spinealign-lumbar-support",
    rating: 5,
    title: "Eliminated my lower back stiffness during 8-hour desk shifts",
    body: "The memory foam density is perfect—firm enough to hold the lower lumbar curve without flattening out. Highly recommended for work-from-home setups.",
    images: [],
    is_verified: true,
    is_approved: true,
    helpful_count: 31,
    reviewer_name: "Vikram Malhotra",
    reviewer_location: "Gurugram, HR",
    created_at: new Date(Date.now() - 5 * 86400000).toISOString()
  },
  {
    slug: "zerogravity-footrest-wedge",
    rating: 5,
    title: "Great leg wedge for varicose veins and lower back decompression",
    body: "I rest my legs on this wedge every evening for 20 minutes while reading. Noticeable reduction in calf swelling and my lower back feels completely unweighted.",
    images: [],
    is_verified: true,
    is_approved: true,
    helpful_count: 15,
    reviewer_name: "Ananya Roy",
    reviewer_location: "Kolkata, WB",
    created_at: new Date(Date.now() - 4 * 86400000).toISOString()
  }
];

// ============================================================================
// 7. COUPONS DATA
// ============================================================================
const COUPONS = [
  { code: "WELCOME10", type: "percentage", value: 10.00, min_order_amount: 999.00, max_uses: 1000, used_count: 142, is_active: true, applies_to: "all" },
  { code: "FLAT300", type: "fixed_amount", value: 300.00, min_order_amount: 2499.00, max_uses: 500, used_count: 88, is_active: true, applies_to: "all" },
  { code: "TRACTION20", type: "percentage", value: 20.00, min_order_amount: 1499.00, max_uses: 500, used_count: 65, is_active: true, applies_to: "all" },
  { code: "FREESHIP", type: "fixed_amount", value: 99.00, min_order_amount: 499.00, max_uses: 2000, used_count: 310, is_active: true, applies_to: "all" },
  { code: "DOUBLE", type: "fixed_amount", value: 499.00, min_order_amount: 2499.00, max_uses: 500, used_count: 120, is_active: true, applies_to: "all" },
  { code: "ULTIMATE", type: "fixed_amount", value: 999.00, min_order_amount: 3499.00, max_uses: 500, used_count: 74, is_active: true, applies_to: "all" }
];

// ============================================================================
// 8. STORE SETTINGS DATA (PRD Master Seed)
// ============================================================================
const STORE_SETTINGS = [
  {
    key: "store_info",
    value: {
      store_name: "Cervical Pro",
      tagline: "Orthopedic Tech",
      legal_name: "CervicalPro Healthcare Pvt. Ltd.",
      contact_email: "support@cervicalpro.in",
      support_email: "help@cervicalpro.in",
      contact_phone: "+91-9876543210",
      whatsapp_number: "919876543210",
      whatsapp_prefilled_message: "Hi! I need help with my order",
      address: {
        line1: "123 Health Street",
        line2: "Medical District",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400001",
        country: "India"
      },
      social_links: {
        instagram: "https://instagram.com/cervicalpro",
        facebook: "https://facebook.com/cervicalpro",
        twitter: "https://twitter.com/cervicalpro",
        youtube: "https://youtube.com/@cervicalpro",
        linkedin: "",
        pinterest: ""
      },
      business_hours: "Mon-Sat, 9 AM - 7 PM IST",
      currency: "INR",
      currency_symbol: "₹",
      locale: "en-IN"
    }
  },
  {
    key: "theme_config",
    value: {
      colors: {
        primary: "#00b67a",
        primary_hover: "#009a67",
        primary_dark: "#008a5c",
        primary_light: "#e6f7f0",
        primary_50: "#e6f7f0",
        primary_100: "#ccefe1",
        primary_500: "#00b67a",
        primary_600: "#009a67",
        primary_700: "#008a5c",
        primary_800: "#006b47",
        primary_900: "#004d33",
        secondary: "#22c55e",
        secondary_hover: "#16a34a",
        accent: "#f59e0b",
        accent_hover: "#d97706",
        danger: "#ef4444",
        danger_hover: "#dc2626",
        success: "#22c55e",
        warning: "#f59e0b",
        info: "#3b82f6",
        text_primary: "#0f172a",
        text_secondary: "#64748b",
        text_muted: "#94a3b8",
        text_inverse: "#ffffff",
        bg_primary: "#ffffff",
        bg_secondary: "#f8fafc",
        bg_tertiary: "#f1f5f9",
        bg_dark: "#020617",
        bg_dark_secondary: "#0f172a",
        border_default: "#e2e8f0",
        border_light: "#f1f5f9",
        border_focus: "#00b67a",
        gradient_hero_from: "#020617",
        gradient_hero_via: "#0f172a",
        gradient_hero_to: "#064e3b",
        rating_star: "#fbbf24",
        discount_badge: "#ef4444",
        free_shipping_bar: "#00b67a"
      },
      border_radius: {
        none: "0px",
        sm: "4px",
        md: "8px",
        lg: "12px",
        xl: "16px",
        "2xl": "24px",
        full: "9999px",
        button: "12px",
        card: "16px",
        badge: "9999px",
        input: "8px"
      },
      shadows: {
        sm: "0 1px 2px rgba(0,0,0,0.05)",
        md: "0 4px 6px rgba(0,0,0,0.07)",
        lg: "0 10px 15px rgba(0,0,0,0.1)",
        xl: "0 20px 25px rgba(0,0,0,0.12)",
        card: "0 1px 3px rgba(0,0,0,0.06)",
        card_hover: "0 20px 60px rgba(0,0,0,0.12)",
        button: "0 4px 14px rgba(0,182,122,0.4)",
        header: "0 1px 3px rgba(0,0,0,0.05)",
        dropdown: "0 10px 40px rgba(0,0,0,0.12)"
      },
      transitions: {
        default: "all 0.2s ease",
        slow: "all 0.4s ease",
        bounce: "all 0.3s cubic-bezier(0.68,-0.55,0.265,1.55)"
      }
    }
  },
  {
    key: "typography_config",
    value: {
      font_families: {
        heading: "Montserrat",
        body: "Inter",
        accent: "Inter",
        monospace: "JetBrains Mono"
      },
      google_fonts_import: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@600;700;800&display=swap",
      font_sizes: {
        h1: "48px", "h2": "36px", "h3": "30px", "h4": "24px", "h5": "20px", "h6": "18px",
        body_lg: "18px", "body": "16px", "body_sm": "14px",
        caption: "12px", "tiny": "10px", "overline": "11px",
        price_large: "32px", "price_medium": "24px", "price_small": "18px",
        button_lg: "16px", "button_md": "14px", "button_sm": "12px",
        badge: "11px", "nav_link": "14px", "footer_text": "14px"
      },
      font_weights: {
        heading_primary: 800, "heading_secondary": 700, "heading_tertiary": 600,
        body_regular: 400, "body_medium": 500, "body_semibold": 600, "body_bold": 700,
        button: 600, "badge": 700, "price": 700, "nav_link": 500
      },
      line_heights: {
        heading: "1.2", "body": "1.6", "tight": "1.3", "relaxed": "1.75"
      },
      letter_spacing: {
        heading: "-0.02em", "body": "0", "overline": "0.15em",
        button: "0.02em", "badge": "0.05em", "logo_tagline": "0.2em"
      },
      text_transform: {
        overline: "uppercase", "badge": "uppercase", "button": "none", "nav_link": "none"
      }
    }
  },
  {
    key: "brand_assets",
    value: {
      logo: {
        primary_url: "",
        white_url: "",
        dark_url: "",
        icon_only_url: "",
        width: 160,
        height: 40,
        alt_text: "Cervical Pro - Orthopedic Tech"
      },
      favicon: {
        svg_url: "",
        ico_url: "",
        png_192_url: "",
        png_512_url: "",
        apple_touch_url: ""
      },
      og_default_image: "",
      loading_spinner: {
        type: "default",
        custom_url: "",
        color: ""
      },
      watermark: {
        enabled: false,
        image_url: "",
        opacity: 0.1,
        position: "bottom-right"
      }
    }
  },
  {
    key: "homepage_config",
    value: {
      announcements: {
        enabled: true,
        rotation_interval_ms: 5000,
        items: [
          {
            id: "ann-1",
            text: "⚡ Flash Sale: Flat 10% OFF with code WELCOME10 | Free Express Shipping Across India",
            link: "/products",
            icon: "zap",
            bg_color: "",
            text_color: "",
            enabled: true,
            order: 1
          },
          {
            id: "ann-2",
            text: "🛡️ 30-Day Risk-Free Trial & Doctor Recommended Cervical Traction",
            link: "/about",
            icon: "shield-check",
            bg_color: "",
            text_color: "",
            enabled: true,
            order: 2
          }
        ],
        bar_style: {
          bg_gradient_from: "#059669",
          bg_gradient_to: "#0f766e",
          text_color: "#ffffff",
          height: "40px",
          font_size: "13px",
          dismissible: true,
          dismiss_duration_hours: 24
        }
      },
      hero: {
        layout: "split",
        headline: "Doctor-Engineered Cervical Traction & Decompression",
        headline_highlight_text: "Cervical Traction",
        subheadline: "Relieve pinched nerves, neck stiffness, and disc compression in just 15 minutes a day at home.",
        primary_cta: {
          text: "Explore Medical Devices",
          link: "/products",
          style: "solid"
        },
        secondary_cta: {
          text: "How It Works",
          link: "/about",
          style: "outline"
        },
        background_image_url: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1200&q=80",
        background_video_url: "",
        overlay_opacity: 0.3,
        trust_indicators: [
          { icon: "check-circle", text: "Physician Approved" },
          { icon: "shield-check", text: "1-Year Warranty" },
          { icon: "truck", text: "Free Pan-India Delivery" }
        ],
        badge_text: "⚡ Limited Time Offer"
      },
      spotlight_product: {
        enabled: true,
        product_id: "",
        section_title: "Clinically Proven Cervical Relief",
        section_subtitle: "Experience therapeutic grade neck decompression at home",
        show_countdown: true,
        countdown_end_date: "2026-12-31T23:59:59.000Z",
        show_bundle_selector: true,
        bundles: []
      },
      sections_order: ["hero", "trust_bar", "spotlight", "categories", "reels", "testimonials", "faq"],
      trust_bar: {
        enabled: true,
        items: [
          { icon: "truck", title: "Free Express Shipping", subtitle: "On all orders over ₹999" },
          { icon: "shield-check", title: "Clinical Guarantee", subtitle: "Doctor tested & certified" },
          { icon: "rotate-ccw", title: "30-Day Easy Returns", subtitle: "100% money-back policy" },
          { icon: "check-circle-2", title: "Secure Payments", subtitle: "UPI, Cards, NetBanking, COD" }
        ]
      },
      testimonials: {
        enabled: true,
        section_title: "Loved by 50,000+ Relieved Customers",
        section_subtitle: "See how Cervical Pro changed their daily spinal health",
        items: []
      },
      faq: {
        enabled: true,
        section_title: "Frequently Asked Questions",
        section_subtitle: "Everything you need to know about cervical traction",
        items: []
      }
    }
  },
  {
    key: "seo_defaults",
    value: {
      title_template: "{page_title} | {store_name}",
      default_title: "Cervical Pro — Premium Orthopedic Devices for Neck Pain Relief",
      default_description: "Shop clinically-tested cervical traction devices, posture correctors & therapeutic massage tools. Doctor-recommended. Free shipping on orders above ₹999.",
      default_keywords: ["cervical traction", "neck pain relief", "posture corrector", "cervical pillow", "orthopedic devices"],
      og_defaults: {
        site_name: "Cervical Pro",
        type: "website",
        image: "",
        image_width: 1200,
        image_height: 630,
        locale: "en_IN"
      },
      twitter: {
        card_type: "summary_large_image",
        site_handle: "@cervicalpro",
        creator_handle: ""
      },
      robots: {
        index: true,
        follow: true,
        additional: "max-image-preview:large"
      },
      structured_data: {
        organization: {
          name: "CervicalPro Healthcare Pvt. Ltd.",
          url: "https://cervicalpro.in",
          logo: "",
          contact_type: "customer service",
          telephone: "+91-9876543210",
          area_served: "IN"
        },
        breadcrumb_enabled: true,
        product_schema_enabled: true,
        faq_schema_enabled: true,
        local_business: {
          enabled: false,
          type: "MedicalBusiness",
          price_range: "₹₹"
        }
      },
      canonical_base_url: "https://cervicalpro.in"
    }
  },
  {
    key: "navigation_config",
    value: {
      header: {
        layout: "standard",
        sticky: true,
        transparent_on_hero: false,
        show_search: true,
        show_wishlist: false,
        show_cart_count: true,
        main_nav: [
          { id: "home", label: "Home", link: "/", type: "link", children: [], highlight: false, order: 1 },
          { id: "shop", label: "Shop All", link: "/products", type: "link", children: [], highlight: false, order: 2 },
          { id: "about", label: "About Us", link: "/about", type: "link", children: [], highlight: false, order: 3 },
          { id: "contact", label: "Contact", link: "/contact", type: "link", children: [], highlight: false, order: 4 },
          { id: "track", label: "Track Order", link: "/track", type: "link", children: [], highlight: true, order: 5 }
        ],
        top_bar: { enabled: false, left_text: "", right_links: [] }
      },
      footer: {
        layout: "4-column",
        show_newsletter: true,
        newsletter_title: "Stay Updated",
        newsletter_subtitle: "Get exclusive deals, health tips & new product launches",
        newsletter_placeholder: "Enter your email",
        newsletter_button_text: "Subscribe",
        columns: [
          {
            title: "Quick Links",
            links: [
              { label: "Home", url: "/", is_external: false },
              { label: "Shop All", url: "/products", is_external: false },
              { label: "About Us", url: "/about", is_external: false }
            ]
          },
          {
            title: "Customer Care",
            links: [
              { label: "Contact Us", url: "/contact", is_external: false },
              { label: "Shipping Policy", url: "/shipping-policy", is_external: false },
              { label: "Refund Policy", url: "/refund-policy", is_external: false }
            ]
          },
          {
            title: "Legal",
            links: [
              { label: "Privacy Policy", url: "/privacy-policy", is_external: false },
              { label: "Terms of Service", url: "/terms", is_external: false }
            ]
          }
        ],
        bottom_bar: {
          copyright_text: "© {year} {store_name}. All rights reserved.",
          show_payment_icons: true,
          payment_methods: ["visa", "mastercard", "upi", "cod", "rupay"],
          additional_links: []
        },
        trust_badges: {
          enabled: true,
          items: [
            { icon: "shield-check", text: "Secure Payments" },
            { icon: "truck", text: "Pan-India Delivery" },
            { icon: "headphones", text: "24/7 Support" }
          ]
        }
      },
      mobile_drawer: {
        show_search: true,
        show_account: true,
        show_categories_expanded: true,
        custom_links: []
      }
    }
  },
  {
    key: "integrations",
    value: {
      google_analytics: { enabled: false, measurement_id: "", send_page_views: true, ecommerce_tracking: true, debug_mode: false },
      google_search_console: { enabled: false, verification_token: "" },
      google_tag_manager: { enabled: false, container_id: "" },
      meta_pixel: { enabled: false, pixel_id: "", track_page_views: true, ecommerce_tracking: true },
      razorpay: { enabled: true, key_id: "rzp_test_mock", key_secret_ref: "", webhook_secret_ref: "", test_mode: true },
      shiprocket: { enabled: true, email: "", password_ref: "", channel_id: "" },
      custom_scripts: { head_scripts: "", body_start_scripts: "", body_end_scripts: "" },
      webhooks: []
    }
  },
  {
    key: "cro_config",
    value: {
      countdown_timer: {
        enabled: true,
        end_date: "2026-12-31T23:59:59.000Z",
        title: "⚡ Flash Sale Ends In:",
        expired_text: "Sale has ended! Check back soon.",
        style: "minimal",
        position: "both"
      },
      live_viewers: {
        enabled: true,
        min_count: 12,
        max_count: 48,
        update_interval_ms: 5000,
        text_template: "{count} people viewing this right now",
        icon: "eye"
      },
      stock_urgency: {
        enabled: true,
        low_stock_threshold: 10,
        text_template: "Only {count} left in stock — order soon!",
        show_progress_bar: true,
        bar_color: ""
      },
      exit_intent_popup: {
        enabled: true,
        trigger_delay_ms: 3000,
        title: "Wait! Here's 10% off your first order",
        subtitle: "Don't miss this exclusive offer",
        coupon_code: "WELCOME10",
        discount_text: "10% OFF",
        cta_text: "Claim My Discount",
        cta_link: "/products",
        image_url: "",
        show_once_per_session: true,
        cookie_duration_days: 7
      },
      social_proof_toast: {
        enabled: false,
        interval_ms: 8000,
        display_duration_ms: 5000,
        messages: [],
        randomize: true
      },
      free_shipping_bar: {
        enabled: true,
        threshold: 999,
        below_text: "Add ₹{remaining} more for FREE shipping!",
        above_text: "🎉 You've unlocked FREE shipping!",
        bar_color: "",
        position: "cart"
      },
      trust_badges: {
        enabled: true,
        items: [
          { icon: "shield-check", title: "100% Authentic", subtitle: "Clinically tested products" },
          { icon: "truck", title: "Free Shipping", subtitle: "On orders above ₹999" },
          { icon: "rotate-ccw", title: "Easy Returns", subtitle: "30-day return policy" },
          { icon: "lock", title: "Secure Payments", subtitle: "256-bit SSL encryption" }
        ],
        position: "both"
      },
      whatsapp_float: {
        enabled: true,
        position: "bottom-right",
        size: "md",
        pulse_animation: true,
        tooltip_text: "Chat with us on WhatsApp",
        show_after_scroll_percent: 20
      }
    }
  },
  {
    key: "shipping_config",
    value: {
      free_shipping_threshold: 999,
      default_shipping_charge: 79,
      express_shipping_charge: 149,
      zones: [
        { name: "Metro", states: ["Maharashtra", "Delhi", "Karnataka", "Tamil Nadu", "Telangana"], standard_days: "2-4", express_days: "1-2", charge_override: null },
        { name: "Tier 2", states: ["Gujarat", "Rajasthan", "Madhya Pradesh", "Punjab", "Haryana"], standard_days: "3-5", express_days: "2-3", charge_override: null },
        { name: "Remote", states: ["Jammu & Kashmir", "Ladakh", "Northeast"], standard_days: "5-8", express_days: "3-5", charge_override: 149 }
      ],
      display: {
        show_estimated_delivery: true,
        show_shipping_calculator: false,
        pincode_check_enabled: true,
        delivery_text_template: "Estimated delivery by {date}"
      }
    }
  },
  {
    key: "checkout_config",
    value: {
      guest_checkout_enabled: true,
      cod_enabled: true,
      cod_fee: 49,
      cod_fee_label: "COD Convenience Fee",
      online_discount_enabled: true,
      online_discount_amount: 49,
      online_discount_label: "Online Payment Discount",
      order_notes_enabled: true,
      gift_wrap_enabled: false,
      gift_wrap_fee: 49,
      min_order_amount: 0,
      max_order_amount: 100000,
      terms_checkbox_text: "I agree to the Terms of Service and Privacy Policy",
      terms_link: "/terms",
      success_page: {
        title: "Order Confirmed! 🎉",
        message: "Thank you for your order. You will receive a confirmation email shortly.",
        show_confetti: true,
        show_order_tracking: true,
        cross_sell_enabled: true
      }
    }
  },
  {
    key: "tax_config",
    value: {
      gst_enabled: true,
      gst_rate: 18,
      prices_include_tax: true,
      show_tax_on_product: true,
      tax_label: "GST (18%)",
      hsn_code_default: "9019"
    }
  },
  {
    key: "email_templates",
    value: {
      order_confirmation: {
        subject: "Order Confirmed — #{order_id}",
        header_text: "Thank you for your order!",
        footer_text: "If you have any questions, reply to this email.",
        show_logo: true,
        primary_color: "#00b67a"
      },
      shipping_notification: {
        subject: "Your order #{order_id} has shipped!",
        header_text: "Great news — your order is on its way!"
      },
      abandoned_cart: {
        enabled: false,
        delay_hours: 24,
        subject: "You left something behind...",
        body_text: "Your cart is waiting for you. Complete your purchase now!",
        coupon_code: ""
      }
    }
  },
  {
    key: "localization_config",
    value: {
      default_language: "en",
      supported_languages: ["en"],
      date_format: "DD MMM YYYY",
      time_format: "12h",
      timezone: "Asia/Kolkata",
      labels: {
        add_to_cart: "Add to Cart",
        buy_now: "Buy Now",
        out_of_stock: "Out of Stock",
        sale_badge: "Sale",
        new_badge: "New",
        bestseller_badge: "Bestseller",
        free_shipping_badge: "Free Shipping",
        search_placeholder: "Search for products...",
        empty_cart: "Your cart is empty",
        continue_shopping: "Continue Shopping",
        proceed_checkout: "Proceed to Checkout",
        order_summary: "Order Summary",
        cart_title: "Shopping Cart",
        cart_subtotal: "Subtotal",
        cart_shipping: "Shipping",
        cart_tax: "GST (18%)",
        cart_total: "Total"
      }
    }
  }
];

// ============================================================================
// 9. PAGE CONTENT (POLICIES & ABOUT)
// ============================================================================
const PAGE_CONTENT = [
  {
    slug: "shipping-policy",
    title: "Shipping & Express Delivery Policy",
    body: `<div class="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-emerald-50/80 border border-emerald-100 p-5 text-center mb-8 shadow-2xs">
  <div class="space-y-1">
    <span class="font-heading text-base font-extrabold text-emerald-950 block">FREE Shipping</span>
    <span class="text-xs text-emerald-800">On all orders above ₹999</span>
  </div>
  <div class="space-y-1 sm:border-x sm:border-emerald-200/80">
    <span class="font-heading text-base font-extrabold text-emerald-950 block">24–48 Hours</span>
    <span class="text-xs text-emerald-800">Fast order dispatch window</span>
  </div>
  <div class="space-y-1">
    <span class="font-heading text-base font-extrabold text-emerald-950 block">Live Courier Tracking</span>
    <span class="text-xs text-emerald-800">Instant SMS & Email updates</span>
  </div>
</div>

<h2>1. Order Processing & Dispatch Timelines</h2>
<p>All confirmed orders placed on <strong>CervicalPro.com</strong> are carefully inspected, hygienically sealed, and dispatched from our primary fulfillment center in Mumbai within <strong>24 to 48 business hours</strong> (excluding Sundays and national holidays).</p>
<p>Orders received before 12:00 PM IST on weekdays are typically processed and handed over to our courier partners on the same day for expedited transit.</p>

<h2>2. Shipping Rates & Thresholds</h2>
<ul>
  <li><strong>Free Express Shipping:</strong> Available on all orders with a net subtotal of <strong>₹999 or higher</strong> across all serviceable PIN codes in India.</li>
  <li><strong>Standard Flat Rate:</strong> A nominal shipping fee of <strong>₹99</strong> is applicable on orders under ₹999 to cover courier handling.</li>
</ul>

<h2>3. Estimated Delivery Times by Region</h2>
<div class="overflow-x-auto my-4">
  <table class="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
    <thead class="bg-slate-100/80 text-slate-900 font-bold">
      <tr>
        <th class="p-3">Destination Region</th>
        <th class="p-3">Estimated Transit Window</th>
        <th class="p-3">Delivery Partner</th>
      </tr>
    </thead>
    <tbody class="divide-y divide-slate-100">
      <tr>
        <td class="p-3 font-semibold text-slate-800">Metro Cities (Mumbai, Delhi-NCR, Bangalore, etc.)</td>
        <td class="p-3">2 to 3 Business Days</td>
        <td class="p-3">BlueDart / Delhivery Air</td>
      </tr>
      <tr>
        <td class="p-3 font-semibold text-slate-800">Tier 2 & Tier 3 Cities / Urban Centers</td>
        <td class="p-3">3 to 5 Business Days</td>
        <td class="p-3">Shiprocket / Delhivery Surface</td>
      </tr>
      <tr>
        <td class="p-3 font-semibold text-slate-800">North-East, J&K, Remote PIN Codes</td>
        <td class="p-3">5 to 7 Business Days</td>
        <td class="p-3">India Post Speed Post / DTDC</td>
      </tr>
    </tbody>
  </table>
</div>

<h2>4. Live Tracking & Courier Updates</h2>
<p>As soon as your shipment is scanned by the courier partner, an automated confirmation message containing your tracking link and AWB number will be sent via SMS and Email. You can also view live status updates at any time on our Track Order portal.</p>

<h2>5. Damaged or Tampered Shipments</h2>
<p>If you receive a package that appears visibly damaged or opened, please take photos immediately and refuse delivery or notify our support team within 24 hours at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a>. We will immediately dispatch a priority replacement without delay.</p>`,
    meta_title: "Shipping Policy | Fast Delivery Across India",
    meta_description: "Free shipping and express delivery details for all Cervical Pro orders."
  },
  {
    slug: "refund-policy",
    title: "30-Day Money Back & Return Policy",
    body: `<div class="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-6 flex flex-col sm:flex-row items-center gap-4 text-emerald-950 mb-8 shadow-2xs">
  <div>
    <h3 class="font-heading text-base font-extrabold m-0">The 30-Day Risk-Free Comfort Guarantee</h3>
    <p class="text-xs text-emerald-800 mt-1 leading-relaxed m-0">
      We stand firmly behind the efficacy of our cervical traction and posture devices. Try your product daily for up to 30 days. If you do not experience noticeable spine decompression and pain relief, return it for a 100% refund.
    </p>
  </div>
</div>

<h2>1. Return Eligibility Criteria</h2>
<p>To be eligible for our 30-day money-back guarantee, the return request must meet the following guidelines:</p>
<ul>
  <li>The return request must be initiated within <strong>30 calendar days</strong> from the date of confirmed delivery.</li>
  <li>The product must be in functional condition with all original accessories, carrying bags, hand pumps, and documentation included.</li>
  <li>Proof of purchase (Order Number or registered mobile number) must be provided.</li>
</ul>

<h2>2. Step-by-Step Return Process</h2>
<ol>
  <li><strong>Initiate Request:</strong> Email us at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a> or WhatsApp us at <a href="https://wa.me/919876543210">+91 98765 43210</a> with your Order ID (e.g. <code>ORD-729415</code>) and reason for return.</li>
  <li><strong>Doorstep Pickup:</strong> Our team will arrange a reverse courier pickup from your delivery address via Delhivery or BlueDart at zero additional cost to you.</li>
  <li><strong>Inspection & Approval:</strong> Once received at our central warehouse, our technical team inspects the returned item within 24–48 hours.</li>
  <li><strong>Refund Issuance:</strong> Your full refund will be processed back to your original payment method within <strong>5 to 7 business days</strong>.</li>
</ol>

<h2>3. Cash on Delivery (COD) Refunds</h2>
<p>For orders paid via Cash on Delivery, our support team will provide a secure bank account or UPI link where your refund will be deposited directly via NEFT/IMPS upon receipt of the returned product.</p>

<h2>4. Replacements for Manufacturing Defects</h2>
<p>All Cervical Pro products come with a <strong>1-Year Manufacturing Defect Warranty</strong>. If your inflation pump, air valve, or seams experience any defect within 1 year, we will immediately send a brand-new replacement unit at no cost.</p>`,
    meta_title: "30-Day Money Back Guarantee & Return Policy | Cervical Pro",
    meta_description: "Understand Cervical Pro's 30-day risk-free home trial, hassle-free returns, and full refund policy for all orthopedic wellness devices."
  },
  {
    slug: "privacy-policy",
    title: "Privacy & Data Protection Policy",
    body: `<p>At <strong>Cervical Pro</strong> (operated by Netrava Wellness Labs Pvt. Ltd.), we take your personal data privacy seriously. This Privacy Policy outlines how we collect, process, and safeguard your personal details when you browse or make purchases on our platform.</p>

<h2>1. Information We Collect</h2>
<ul>
  <li><strong>Contact Details:</strong> Full name, email address, mobile phone number, and delivery address provided during checkout or account registration.</li>
  <li><strong>Order Information:</strong> Products purchased, quantities, pricing, invoice records, and shipping tracking updates.</li>
  <li><strong>Payment Security:</strong> Payment information is processed through RBI-compliant, PCI-DSS Level 1 certified gateways (Razorpay). We never store raw debit/credit card numbers or UPI PINs on our servers.</li>
  <li><strong>Device & Browsing Data:</strong> IP addresses, browser types, and anonymized user behavior for site optimization and security monitoring.</li>
</ul>

<h2>2. How We Use Your Information</h2>
<ul>
  <li>To fulfill, pack, and deliver your orthopedic orders via courier partners.</li>
  <li>To send real-time SMS, WhatsApp, and email order tracking notifications.</li>
  <li>To process refunds, warranty replacements, and customer support inquiries.</li>
  <li>To prevent fraud and maintain the technical security of our storefront.</li>
</ul>

<h2>3. Data Sharing & Third-Party Partners</h2>
<p>We do not sell, rent, or trade your personal data with third-party advertisers. We only share required delivery details with trusted logistics partners (e.g. BlueDart, Delhivery) strictly to facilitate doorstep package delivery.</p>

<h2>4. Data Rights & Grievance Redressal</h2>
<p>In accordance with the Digital Personal Data Protection (DPDP) Act of India, you hold the right to request access, correction, or deletion of your personal data stored on our servers. To exercise your rights, contact our Data Grievance Officer at <a href="mailto:support@cervicalpro.com">support@cervicalpro.com</a>.</p>`,
    meta_title: "Privacy & Data Protection Policy | Cervical Pro",
    meta_description: "Read how Cervical Pro protects your personal information, encrypts checkout transactions, and respects customer privacy."
  },
  {
    slug: "terms",
    title: "Terms & Conditions of Service",
    body: `<p>Welcome to <strong>Cervical Pro</strong>. By accessing our website, creating an account, or placing an order, you agree to be bound by the following Terms & Conditions.</p>

<div class="rounded-2xl bg-amber-50/90 border border-amber-200/80 p-5 space-y-2 text-amber-950 my-6 shadow-2xs">
  <div class="flex items-center gap-2 font-bold text-amber-900">
    <span>Important Orthopedic & Wellness Disclaimer</span>
  </div>
  <p class="text-xs text-amber-900/90 leading-relaxed m-0">
    Cervical Pro products are supportive physical wellness devices designed for at-home cervical traction, muscle relaxation, and posture alignment. They are not intended to diagnose, cure, or substitute professional medical treatment or surgery. If you have active cervical spine fractures, recent spinal surgery, or severe acute trauma, please consult your orthopedic physician before use.
  </p>
</div>

<h2>1. Product Pricing & Taxes</h2>
<p>All product prices listed on the storefront are denominated in <strong>Indian Rupees (INR)</strong> and are inclusive of all statutory Central and State Goods & Services Tax (GST). We reserve the right to modify promotional pricing or discount codes at any time without prior notice.</p>

<h2>2. Order Acceptance & Right of Cancellation</h2>
<p>Receipt of an order confirmation number does not constitute a legal contract of sale until the product is dispatched from our fulfillment facility. In the rare event of inventory inaccuracy or courier non-serviceability, we reserve the right to cancel the order and issue an immediate 100% refund.</p>

<h2>3. Intellectual Property Rights</h2>
<p>All logos, product photography, trademarks, descriptive copy, and graphic assets displayed on this website are the proprietary property of <strong>Netrava Wellness Labs Pvt. Ltd.</strong> Unauthorized reproduction or distribution is strictly prohibited.</p>

<h2>4. Limitation of Liability</h2>
<p>To the maximum extent permitted by applicable law, Cervical Pro shall not be liable for any indirect, incidental, or consequential damages resulting from the improper or non-prescribed use of its orthopedic traction devices.</p>`,
    meta_title: "Terms & Conditions of Service | Cervical Pro",
    meta_description: "Read Cervical Pro's terms of service, medical wellness disclaimers, pricing policies, and customer service conditions."
  },
  {
    slug: "about",
    title: "About Cervical Pro",
    body: `<h2>Re-engineering Spinal Decompression for Modern Living</h2>
<p>Founded by orthopedic biomechanics researchers and physiotherapists, Cervical Pro is dedicated to delivering clinical-grade cervical traction and spinal decompression therapy directly into Indian households.</p>

<h3>Origin Story: The Modern Postural Epidemic</h3>
<p>In an era dominated by hours of forward-head desk posture and smartphone scrolling, cervical spine compression has reached epidemic levels across India. Traditional physiotherapy clinics offer effective traction machines, but regular clinic visits are time-consuming and expensive.</p>
<p>Cervical Pro was born out of biomedical collaboration with practicing physical therapists. Our mission was to miniaturize clinical cervical decompression mechanics into safe, ergonomic, and durable home-use devices that anyone can operate in 15 minutes a day.</p>

<h3>Clinical Decompression Principles</h3>
<p>Every Cervical Pro product undergoes rigorous structural stress testing and pressure distribution mapping to ensure it cradles the occiput and restores the natural 20–40 degree lordotic curve safely.</p>

<h3>Our Core Clinical Commitments</h3>
<ul>
  <li><strong>Physician-Vetted:</strong> We develop ergonomic angles alongside orthopedic physical therapists to guarantee anatomic safety.</li>
  <li><strong>Risk-Free Trial:</strong> Test your device for 30 full days at home. If your neck does not feel substantially better, get a 100% refund.</li>
  <li><strong>Direct Specialist Support:</strong> Reach real ergonomic product specialists anytime via WhatsApp or email for sizing and setup guidance.</li>
  <li><strong>Medical-Grade Materials:</strong> Breathable bamboo velvet covers, puncture-resistant TPU bladders, and heavy-duty brass inflation valves.</li>
</ul>`,
    meta_title: "About Us | Cervical Pro Orthopedic Care",
    meta_description: "Learn about Cervical Pro's clinical mission and orthopedic neck traction innovations."
  }
];

// ============================================================================
// MAIN SEED RUNNER
// ============================================================================
async function seed() {
  console.log("🌱 Starting Complete Supabase Database Seeding...");

  // 1. Categories
  console.log("👉 1/9 Seeding Categories...");
  const { error: catErr } = await supabase.from("categories").upsert(CATEGORIES, { onConflict: "slug" });
  if (catErr) console.warn("Categories Warning:", catErr.message);
  else console.log(`✅ ${CATEGORIES.length} Categories seeded.`);

  // Fetch category map
  const { data: dbCats } = await supabase.from("categories").select("id, slug");
  const catMap = (dbCats || []).reduce((acc, c) => { acc[c.slug] = c.id; return acc; }, {});

  // 2. Products
  console.log("👉 2/9 Seeding Products...");
  const productsPayload = RAW_PRODUCTS.map((p) => {
    const { category_slug, ...rest } = p;
    return { ...rest, category_id: catMap[category_slug] || null };
  });
  const { error: prodErr } = await supabase.from("products").upsert(productsPayload, { onConflict: "slug" });
  if (prodErr) console.warn("Products Warning:", prodErr.message);
  else console.log(`✅ ${productsPayload.length} Products seeded.`);

  // Fetch product map
  const { data: dbProds } = await supabase.from("products").select("id, slug");
  const prodMap = (dbProds || []).reduce((acc, p) => { acc[p.slug] = p.id; return acc; }, {});

  // 3. Product Images
  console.log("👉 3/9 Seeding Product Images...");
  const imagesPayload = RAW_IMAGES.map((img) => ({
    product_id: prodMap[img.slug],
    url: img.url,
    alt_text: img.alt_text,
    sort_order: img.sort_order,
    is_primary: img.is_primary,
  })).filter((img) => Boolean(img.product_id));
  if (imagesPayload.length > 0) {
    const { error: imgErr } = await supabase.from("product_images").insert(imagesPayload);
    if (imgErr) console.warn("Images Note:", imgErr.message);
    else console.log(`✅ ${imagesPayload.length} Product Images seeded.`);
  }

  // 4. Bundles
  console.log("👉 4/9 Seeding Bundle Configurations...");
  const bundlesPayload = RAW_BUNDLES.map((b) => ({
    product_id: prodMap[b.slug],
    name: b.name,
    quantity: b.quantity,
    price: b.price,
    compare_at_price: b.compare_at_price,
    badge: b.badge,
    discount_code: b.discount_code,
    is_default: b.is_default,
    sort_order: b.sort_order,
    is_active: true,
  })).filter((b) => Boolean(b.product_id));
  if (bundlesPayload.length > 0) {
    const { error: bndErr } = await supabase.from("bundle_configs").insert(bundlesPayload);
    if (bndErr) console.warn("Bundles Note:", bndErr.message);
    else console.log(`✅ ${bundlesPayload.length} Bundle Configurations seeded.`);
  }

  // 5. Product FAQs
  console.log("👉 5/9 Seeding Product FAQs...");
  const faqsPayload = RAW_FAQS.map((f) => ({
    product_id: prodMap[f.slug],
    question: f.question,
    answer: f.answer,
    sort_order: f.sort_order,
  })).filter((f) => Boolean(f.product_id));
  if (faqsPayload.length > 0) {
    const { error: faqErr } = await supabase.from("product_faqs").insert(faqsPayload);
    if (faqErr) console.warn("FAQs Note:", faqErr.message);
    else console.log(`✅ ${faqsPayload.length} FAQs seeded.`);
  }

  // 6. Reviews
  console.log("👉 6/9 Seeding Reviews...");
  const reviewsPayload = RAW_REVIEWS.map((r) => ({
    product_id: prodMap[r.slug],
    rating: r.rating,
    title: r.title,
    body: r.body,
    images: r.images,
    is_verified: r.is_verified,
    is_approved: true,
    helpful_count: r.helpful_count,
    reviewer_name: r.reviewer_name,
    reviewer_location: r.reviewer_location,
    created_at: r.created_at,
  })).filter((r) => Boolean(r.product_id));
  if (reviewsPayload.length > 0) {
    const { error: revErr } = await supabase.from("reviews").insert(reviewsPayload);
    if (revErr) console.warn("Reviews Note:", revErr.message);
    else console.log(`✅ ${reviewsPayload.length} Reviews seeded.`);
  }

  // 7. Coupons
  console.log("👉 7/9 Seeding Coupons...");
  const { error: cpnErr } = await supabase.from("coupons").upsert(COUPONS, { onConflict: "code" });
  if (cpnErr) console.warn("Coupons Warning:", cpnErr.message);
  else console.log(`✅ ${COUPONS.length} Coupons seeded.`);

  // 8. Store Settings
  console.log("👉 8/9 Seeding Store Settings...");
  const { error: setErr } = await supabase.from("store_settings").upsert(STORE_SETTINGS, { onConflict: "key" });
  if (setErr) console.warn("Settings Warning:", setErr.message);
  else console.log(`✅ ${STORE_SETTINGS.length} Store Settings seeded.`);

  // 9. Page Content
  console.log("👉 9/9 Seeding Page Content...");
  const { error: pageErr } = await supabase.from("page_content").upsert(PAGE_CONTENT, { onConflict: "slug" });
  if (pageErr) console.warn("Pages Warning:", pageErr.message);
  else console.log(`✅ ${PAGE_CONTENT.length} Policy/Legal Pages seeded.`);

  console.log("\n🎉 ALL 9 SUPABASE TABLES HAVE BEEN FULLY SEEDED SUCCESSFULLY!");
}

seed().catch((err) => {
  console.error("❌ Seeding Error:", err);
});
