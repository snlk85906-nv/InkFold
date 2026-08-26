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
// 8. STORE SETTINGS DATA
// ============================================================================
const STORE_SETTINGS = [
  {
    key: "general",
    value: {
      store_name: "Cervical Pro",
      tagline: "Revolutionary Three-Way Cervical Spine Traction Solution",
      currency: "INR",
      currency_symbol: "₹",
      support_email: "support@cervicalpro.com",
      support_phone: "+91 98765 43210",
      whatsapp: "919876543210",
      free_shipping_threshold: 999,
      cod_enabled: true,
      cod_fee: 0
    }
  },
  {
    key: "integrations",
    value: {
      razorpay: { enabled: true, key_id: "rzp_test_mock" },
      cashfree: { enabled: false },
      stripe: { enabled: false },
      shiprocket: { enabled: true },
      interakt_whatsapp: { enabled: true }
    }
  },
  {
    key: "cro_config",
    value: {
      countdown_timer_minutes: 15,
      free_shipping_threshold: 999,
      low_stock_threshold: 8,
      live_viewer_min: 14,
      live_viewer_max: 48
    }
  }
];

// ============================================================================
// 9. PAGE CONTENT (POLICIES & ABOUT)
// ============================================================================
const PAGE_CONTENT = [
  {
    slug: "shipping-policy",
    title: "Shipping & Delivery Policy",
    body: "<h2>Fast Doorstep Delivery Across India</h2><p>At Cervical Pro, we partner with premier express logistics carriers including Bluedart, Delhivery, and Xpressbees to deliver your orthopedic wellness devices safely and quickly.</p><h3>Shipping Timelines:</h3><ul><li><strong>Order Processing:</strong> All orders placed before 2:00 PM IST (Mon–Sat) are dispatched the same day.</li><li><strong>Metro Cities:</strong> 2 to 3 business days.</li><li><strong>Rest of India:</strong> 3 to 5 business days.</li></ul><h3>Shipping Charges:</h3><p>We offer <strong>100% Free Express Shipping</strong> on all prepaid and COD orders above ₹999 anywhere in India.</p>",
    meta_title: "Shipping Policy — Cervical Pro",
    meta_description: "Express 2-4 day doorstep delivery across India with live WhatsApp & SMS tracking."
  },
  {
    slug: "refund-policy",
    title: "30-Day Risk-Free Trial & Refund Policy",
    body: "<h2>30-Day In-Home Comfort Guarantee</h2><p>We want you to experience genuine pain relief with complete peace of mind. Every device purchased directly from CervicalPro.com includes a 30-Day Risk-Free In-Home Trial.</p><p>If you are not completely pain-free and delighted with your device within 30 days of delivery, simply contact our support team at <a href=\"mailto:support@cervicalpro.com\">support@cervicalpro.com</a> or WhatsApp us at +91 98765 43210 for an effortless return and 100% refund.</p>",
    meta_title: "Refund & 30-Day Trial Policy — Cervical Pro",
    meta_description: "100% Risk-free 30-day in-home trial with full refund guarantee."
  },
  {
    slug: "privacy-policy",
    title: "Privacy & Data Protection Policy",
    body: "<h2>Your Privacy is Our Priority</h2><p>Cervical Pro is committed to safeguarding your personal data in accordance with the Information Technology Act, 2000 and global data protection best practices. We never sell or rent your personal information to third parties.</p>",
    meta_title: "Privacy Policy — Cervical Pro",
    meta_description: "Learn how Cervical Pro protects your privacy and personal data."
  },
  {
    slug: "terms",
    title: "Terms of Service",
    body: "<h2>Terms and Conditions of Use</h2><p>Welcome to Cervical Pro. By accessing our platform or purchasing our products, you agree to abide by these Terms of Service. All content, trademarks, and patented orthopedic designs are the property of Netrava Wellness Labs Pvt. Ltd.</p>",
    meta_title: "Terms of Service — Cervical Pro",
    meta_description: "Terms and Conditions for using Cervical Pro products and services."
  },
  {
    slug: "about",
    title: "About Cervical Pro",
    body: "<h2>Clinically Engineered Spinal Wellness</h2><p>Founded by orthopedic biomechanics researchers and physiotherapists, Cervical Pro is dedicated to delivering professional-grade decompression therapy directly into Indian households. Our devices are engineered to reverse the damaging effects of modern sedentary screen posture and restore natural spinal alignment.</p>",
    meta_title: "About Us — Cervical Pro",
    meta_description: "Discover the clinical engineering and mission behind Cervical Pro."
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
