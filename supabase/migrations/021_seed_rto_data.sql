-- ============================================================================
-- 021_seed_rto_data.sql
-- Return to Origin (RTO) Control System Seed Data (PRD Section 18)
-- Realistic Indian D2C E-commerce Seed Dataset
-- ============================================================================

-- Ensure pgcrypto extension is available
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. STORE SETTINGS — GLOBAL RTO CONFIGURATION (PRD Section 18.6)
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
-- 2. PINCODE RTO INTELLIGENCE DATA (56 Sample Indian Pincodes)
-- ============================================================================
-- Pincodes categorized by zone, risk level, carrier performance, and real D2C logistics metrics.

INSERT INTO pincode_rto_data (
  pincode, state, city, zone, is_cod_enabled, is_serviceable,
  total_deliveries, rto_count, rto_percentage, avg_delivery_days,
  carrier_performance, risk_level, notes
)
VALUES
  -- ─── 2A. METRO PINCODES (Low RTO 5-10%, COD Enabled, Zone='metro', Risk='low') ─────
  (
    '400001', 'Maharashtra', 'Mumbai', 'metro', true, true,
    420, 28, 6.67, 1.4,
    '{"delhivery": 96, "bluedart": 98, "shiprocket": 94}'::jsonb,
    'low', 'South Mumbai Fort/Colaba hub. High prepaid conversion & instant delivery.'
  ),
  (
    '400050', 'Maharashtra', 'Mumbai', 'metro', true, true,
    380, 24, 6.32, 1.5,
    '{"delhivery": 95, "bluedart": 97, "shiprocket": 93}'::jsonb,
    'low', 'Bandra West residential & commercial zone. Excellent delivery success.'
  ),
  (
    '400076', 'Maharashtra', 'Mumbai', 'metro', true, true,
    310, 19, 6.13, 1.6,
    '{"delhivery": 94, "bluedart": 96, "shiprocket": 92}'::jsonb,
    'low', 'Powai tech corridor and residential societies.'
  ),
  (
    '400053', 'Maharashtra', 'Mumbai', 'metro', true, true,
    290, 22, 7.59, 1.5,
    '{"delhivery": 93, "bluedart": 96, "shiprocket": 91}'::jsonb,
    'low', 'Andheri West high-density urban locality.'
  ),
  (
    '400092', 'Maharashtra', 'Mumbai', 'metro', true, true,
    260, 20, 7.69, 1.7,
    '{"delhivery": 92, "bluedart": 95, "shiprocket": 90}'::jsonb,
    'low', 'Borivali West suburban corridor.'
  ),
  (
    '400013', 'Maharashtra', 'Mumbai', 'metro', true, true,
    340, 21, 6.18, 1.4,
    '{"delhivery": 95, "bluedart": 97, "shiprocket": 93}'::jsonb,
    'low', 'Lower Parel corporate and high-income residential area.'
  ),
  (
    '110001', 'Delhi', 'New Delhi', 'metro', true, true,
    450, 27, 6.00, 1.3,
    '{"delhivery": 96, "bluedart": 97, "shiprocket": 94}'::jsonb,
    'low', 'Connaught Place central commercial district.'
  ),
  (
    '110016', 'Delhi', 'New Delhi', 'metro', true, true,
    360, 23, 6.39, 1.5,
    '{"delhivery": 95, "bluedart": 97, "shiprocket": 93}'::jsonb,
    'low', 'Hauz Khas & Green Park South Delhi hub.'
  ),
  (
    '110024', 'Delhi', 'New Delhi', 'metro', true, true,
    320, 24, 7.50, 1.6,
    '{"delhivery": 94, "bluedart": 96, "shiprocket": 91}'::jsonb,
    'low', 'Lajpat Nagar commercial & residential hub.'
  ),
  (
    '110075', 'Delhi', 'New Delhi', 'metro', true, true,
    390, 28, 7.18, 1.6,
    '{"delhivery": 93, "bluedart": 95, "shiprocket": 91}'::jsonb,
    'low', 'Dwarka residential sub-city with gated societies.'
  ),
  (
    '110085', 'Delhi', 'New Delhi', 'metro', true, true,
    280, 23, 8.21, 1.7,
    '{"delhivery": 91, "bluedart": 94, "shiprocket": 89}'::jsonb,
    'low', 'Rohini North West Delhi sector.'
  ),
  (
    '110092', 'Delhi', 'New Delhi', 'metro', true, true,
    270, 25, 9.26, 1.8,
    '{"delhivery": 90, "bluedart": 93, "shiprocket": 88}'::jsonb,
    'low', 'Laxmi Nagar East Delhi high density area.'
  ),
  (
    '560001', 'Karnataka', 'Bengaluru', 'metro', true, true,
    480, 26, 5.42, 1.3,
    '{"delhivery": 97, "bluedart": 98, "shiprocket": 95}'::jsonb,
    'low', 'MG Road / Central Business District Bengaluru.'
  ),
  (
    '560038', 'Karnataka', 'Bengaluru', 'metro', true, true,
    430, 24, 5.58, 1.4,
    '{"delhivery": 96, "bluedart": 97, "shiprocket": 94}'::jsonb,
    'low', 'Indiranagar premium residential & tech hub.'
  ),
  (
    '560034', 'Karnataka', 'Bengaluru', 'metro', true, true,
    410, 23, 5.61, 1.4,
    '{"delhivery": 96, "bluedart": 97, "shiprocket": 95}'::jsonb,
    'low', 'Koramangala startup and professional hub.'
  ),
  (
    '560066', 'Karnataka', 'Bengaluru', 'metro', true, true,
    460, 31, 6.74, 1.6,
    '{"delhivery": 94, "bluedart": 96, "shiprocket": 92}'::jsonb,
    'low', 'Whitefield IT corridor and tech parks.'
  ),
  (
    '560100', 'Karnataka', 'Bengaluru', 'metro', true, true,
    370, 27, 7.30, 1.6,
    '{"delhivery": 93, "bluedart": 95, "shiprocket": 91}'::jsonb,
    'low', 'Electronic City tech zone.'
  ),
  (
    '600001', 'Tamil Nadu', 'Chennai', 'metro', true, true,
    340, 21, 6.18, 1.5,
    '{"delhivery": 95, "bluedart": 97, "shiprocket": 93}'::jsonb,
    'low', 'George Town North Chennai commercial center.'
  ),
  (
    '600028', 'Tamil Nadu', 'Chennai', 'metro', true, true,
    290, 18, 6.21, 1.6,
    '{"delhivery": 95, "bluedart": 96, "shiprocket": 92}'::jsonb,
    'low', 'RA Puram / Mandaveli residential zone.'
  ),
  (
    '600040', 'Tamil Nadu', 'Chennai', 'metro', true, true,
    310, 22, 7.10, 1.6,
    '{"delhivery": 94, "bluedart": 95, "shiprocket": 91}'::jsonb,
    'low', 'Anna Nagar prime residential sector.'
  ),
  (
    '600096', 'Tamil Nadu', 'Chennai', 'metro', true, true,
    330, 24, 7.27, 1.7,
    '{"delhivery": 93, "bluedart": 95, "shiprocket": 90}'::jsonb,
    'low', 'OMR Thoraipakkam IT expressway.'
  ),
  (
    '500081', 'Telangana', 'Hyderabad', 'metro', true, true,
    410, 24, 5.85, 1.4,
    '{"delhivery": 96, "bluedart": 97, "shiprocket": 94}'::jsonb,
    'low', 'HITEC City & Madhapur tech corridor.'
  ),
  (
    '500034', 'Telangana', 'Hyderabad', 'metro', true, true,
    350, 22, 6.29, 1.5,
    '{"delhivery": 95, "bluedart": 96, "shiprocket": 93}'::jsonb,
    'low', 'Banjara Hills premium locality.'
  ),
  (
    '700001', 'West Bengal', 'Kolkata', 'metro', true, true,
    280, 26, 9.29, 1.8,
    '{"delhivery": 91, "bluedart": 93, "shiprocket": 88}'::jsonb,
    'low', 'BBD Bagh / Central Kolkata business hub.'
  ),
  (
    '700091', 'West Bengal', 'Kolkata', 'metro', true, true,
    310, 25, 8.06, 1.7,
    '{"delhivery": 92, "bluedart": 94, "shiprocket": 90}'::jsonb,
    'low', 'Salt Lake Sector V tech and corporate park.'
  ),
  (
    '380015', 'Gujarat', 'Ahmedabad', 'metro', true, true,
    320, 23, 7.19, 1.6,
    '{"delhivery": 94, "bluedart": 96, "shiprocket": 92}'::jsonb,
    'low', 'Satellite & Bodakdev western commercial hub.'
  ),

  -- ─── 2B. TIER 2 PINCODES (Medium RTO 10-18%, COD Enabled, Zone='tier2', Risk='low'/'medium') ─
  (
    '411001', 'Maharashtra', 'Pune', 'tier2', true, true,
    260, 29, 11.15, 2.1,
    '{"delhivery": 92, "bluedart": 94, "shiprocket": 89}'::jsonb,
    'low', 'Pune Station / Camp central area.'
  ),
  (
    '411057', 'Maharashtra', 'Pune', 'tier2', true, true,
    340, 36, 10.59, 2.0,
    '{"delhivery": 93, "bluedart": 95, "shiprocket": 90}'::jsonb,
    'low', 'Hinjewadi Phase 1 & 2 IT Park corridor.'
  ),
  (
    '411038', 'Maharashtra', 'Pune', 'tier2', true, true,
    240, 28, 11.67, 2.2,
    '{"delhivery": 91, "bluedart": 93, "shiprocket": 88}'::jsonb,
    'low', 'Kothrud residential western corridor.'
  ),
  (
    '302001', 'Rajasthan', 'Jaipur', 'tier2', true, true,
    210, 28, 13.33, 2.4,
    '{"delhivery": 90, "bluedart": 92, "shiprocket": 87}'::jsonb,
    'low', 'MI Road Jaipur city center.'
  ),
  (
    '302017', 'Rajasthan', 'Jaipur', 'tier2', true, true,
    190, 27, 14.21, 2.5,
    '{"delhivery": 89, "bluedart": 91, "shiprocket": 86}'::jsonb,
    'low', 'Malviya Nagar Jaipur south sector.'
  ),
  (
    '226001', 'Uttar Pradesh', 'Lucknow', 'tier2', true, true,
    220, 34, 15.45, 2.6,
    '{"delhivery": 88, "bluedart": 90, "shiprocket": 84}'::jsonb,
    'medium', 'Hazratganj central Lucknow. Moderate RTO due to first-time buyers.'
  ),
  (
    '226010', 'Uttar Pradesh', 'Lucknow', 'tier2', true, true,
    250, 37, 14.80, 2.5,
    '{"delhivery": 89, "bluedart": 91, "shiprocket": 85}'::jsonb,
    'medium', 'Gomti Nagar planned expansion corridor.'
  ),
  (
    '160017', 'Chandigarh', 'Chandigarh', 'tier2', true, true,
    210, 22, 10.48, 2.0,
    '{"delhivery": 93, "bluedart": 95, "shiprocket": 91}'::jsonb,
    'low', 'Sector 17 commercial & administrative center.'
  ),
  (
    '452001', 'Madhya Pradesh', 'Indore', 'tier2', true, true,
    180, 24, 13.33, 2.5,
    '{"delhivery": 89, "bluedart": 91, "shiprocket": 86}'::jsonb,
    'low', 'Rajwada central commercial hub.'
  ),
  (
    '452010', 'Madhya Pradesh', 'Indore', 'tier2', true, true,
    220, 28, 12.73, 2.4,
    '{"delhivery": 90, "bluedart": 92, "shiprocket": 87}'::jsonb,
    'low', 'Vijay Nagar modern residential and commercial sector.'
  ),
  (
    '682001', 'Kerala', 'Kochi', 'tier2', true, true,
    170, 18, 10.59, 2.3,
    '{"delhivery": 92, "bluedart": 94, "shiprocket": 90}'::jsonb,
    'low', 'Fort Kochi heritage and tourism sector.'
  ),
  (
    '682030', 'Kerala', 'Kochi', 'tier2', true, true,
    230, 24, 10.43, 2.2,
    '{"delhivery": 93, "bluedart": 95, "shiprocket": 91}'::jsonb,
    'low', 'Kakkanad InfoPark IT campus hub.'
  ),
  (
    '395007', 'Gujarat', 'Surat', 'tier2', true, true,
    240, 28, 11.67, 2.2,
    '{"delhivery": 91, "bluedart": 93, "shiprocket": 89}'::jsonb,
    'low', 'Vesu premium residential and retail zone.'
  ),
  (
    '641001', 'Tamil Nadu', 'Coimbatore', 'tier2', true, true,
    190, 22, 11.58, 2.3,
    '{"delhivery": 92, "bluedart": 94, "shiprocket": 89}'::jsonb,
    'low', 'Town Hall central industrial hub.'
  ),
  (
    '440001', 'Maharashtra', 'Nagpur', 'tier2', true, true,
    180, 25, 13.89, 2.6,
    '{"delhivery": 89, "bluedart": 91, "shiprocket": 86}'::jsonb,
    'low', 'Sitabuldi central commercial market.'
  ),
  (
    '781001', 'Assam', 'Guwahati', 'tier2', true, true,
    160, 27, 16.88, 3.4,
    '{"delhivery": 82, "bluedart": 86, "shiprocket": 80}'::jsonb,
    'medium', 'Panbazar Northeast transit corridor. Occasional transit delays.'
  ),
  (
    '800001', 'Bihar', 'Patna', 'tier2', true, true,
    190, 34, 17.89, 3.1,
    '{"delhivery": 81, "bluedart": 85, "shiprocket": 78}'::jsonb,
    'medium', 'Fraser Road central Patna. High COD preference with OTP required.'
  ),

  -- ─── 2C. TIER 3 PINCODES (High RTO 20-35%, COD Enabled with Warnings, Zone='tier3', Risk='medium'/'high') ─
  (
    '273001', 'Uttar Pradesh', 'Gorakhpur', 'tier3', true, true,
    110, 35, 31.82, 3.9,
    '{"delhivery": 74, "bluedart": 78, "shiprocket": 70}'::jsonb,
    'high', 'Golghar central market. Frequent address incompleteness and door refusals.'
  ),
  (
    '273004', 'Uttar Pradesh', 'Gorakhpur', 'tier3', true, true,
    85, 27, 31.76, 4.1,
    '{"delhivery": 72, "bluedart": 76, "shiprocket": 68}'::jsonb,
    'high', 'Mohaddipur suburb. Requires mandatory OTP verification before dispatch.'
  ),
  (
    '842001', 'Bihar', 'Muzaffarpur', 'tier3', true, true,
    95, 32, 33.68, 4.2,
    '{"delhivery": 71, "bluedart": 75, "shiprocket": 67}'::jsonb,
    'high', 'Motijheel commercial hub. High doorstep COD rejection rate.'
  ),
  (
    '734001', 'West Bengal', 'Siliguri', 'tier3', true, true,
    120, 31, 25.83, 3.8,
    '{"delhivery": 78, "bluedart": 82, "shiprocket": 74}'::jsonb,
    'high', 'Sevoke Road transit corridor. Foothill weather disruptions.'
  ),
  (
    '250001', 'Uttar Pradesh', 'Meerut', 'tier3', true, true,
    140, 33, 23.57, 3.2,
    '{"delhivery": 80, "bluedart": 83, "shiprocket": 76}'::jsonb,
    'medium', 'Begum Bridge Road. Buyer impulse cancellations on delivery day.'
  ),
  (
    '243001', 'Uttar Pradesh', 'Bareilly', 'tier3', true, true,
    105, 29, 27.62, 3.7,
    '{"delhivery": 76, "bluedart": 80, "shiprocket": 72}'::jsonb,
    'high', 'Civil Lines area. Low customer availability on initial attempt.'
  ),
  (
    '202001', 'Uttar Pradesh', 'Aligarh', 'tier3', true, true,
    90, 24, 26.67, 3.6,
    '{"delhivery": 77, "bluedart": 81, "shiprocket": 73}'::jsonb,
    'high', 'Railway Road commercial area.'
  ),
  (
    '812001', 'Bihar', 'Bhagalpur', 'tier3', true, true,
    80, 25, 31.25, 4.3,
    '{"delhivery": 70, "bluedart": 74, "shiprocket": 66}'::jsonb,
    'high', 'Station Road silk city hub. High COD return rate.'
  ),
  (
    '823001', 'Bihar', 'Gaya', 'tier3', true, true,
    85, 25, 29.41, 4.0,
    '{"delhivery": 72, "bluedart": 76, "shiprocket": 68}'::jsonb,
    'high', 'GB Road historical corridor. Verification required.'
  ),
  (
    '846004', 'Bihar', 'Darbhanga', 'tier3', true, true,
    75, 25, 33.33, 4.4,
    '{"delhivery": 69, "bluedart": 73, "shiprocket": 65}'::jsonb,
    'high', 'Laheriasarai market area. High return propensity.'
  ),
  (
    '713301', 'West Bengal', 'Asansol', 'tier3', true, true,
    115, 26, 22.61, 3.3,
    '{"delhivery": 80, "bluedart": 84, "shiprocket": 77}'::jsonb,
    'medium', 'GT Road industrial and coal corridor.'
  ),
  (
    '124001', 'Haryana', 'Rohtak', 'tier3', true, true,
    130, 28, 21.54, 2.9,
    '{"delhivery": 82, "bluedart": 86, "shiprocket": 79}'::jsonb,
    'medium', 'Model Town Rohtak. Moderate impulse cancellation.'
  ),
  (
    '284001', 'Uttar Pradesh', 'Jhansi', 'tier3', true, true,
    95, 24, 25.26, 3.7,
    '{"delhivery": 77, "bluedart": 81, "shiprocket": 74}'::jsonb,
    'high', 'Sadar Bazar Bundelkhand region.'
  ),

  -- ─── 2D. HIGH-RTO RURAL PINCODES (Very High RTO 35-55%, COD Disabled, Zone='rural', Risk='blocked') ─
  (
    '841201', 'Bihar', 'Siwan', 'rural', false, true,
    48, 20, 41.67, 5.2,
    '{"delhivery": 55, "bluedart": 60, "shiprocket": 52}'::jsonb,
    'blocked', 'Siwan rural belt. COD blocked due to chronic doorstep rejections (>40%).'
  ),
  (
    '841428', 'Bihar', 'Gopalganj', 'rural', false, true,
    35, 16, 45.71, 5.8,
    '{"delhivery": 50, "bluedart": 56, "shiprocket": 48}'::jsonb,
    'blocked', 'Barauli village corridor. Prepaid only mode enforced.'
  ),
  (
    '847211', 'Bihar', 'Madhubani', 'rural', false, true,
    42, 20, 47.62, 5.6,
    '{"delhivery": 52, "bluedart": 58, "shiprocket": 49}'::jsonb,
    'blocked', 'Pandaul block. High non-delivery and phone unreachability.'
  ),
  (
    '851204', 'Bihar', 'Khagaria', 'rural', false, true,
    32, 14, 43.75, 6.0,
    '{"delhivery": 51, "bluedart": 55, "shiprocket": 47}'::jsonb,
    'blocked', 'Mansi rural range. Remote delivery with repeated customer refusal.'
  ),
  (
    '835207', 'Jharkhand', 'Gumla', 'rural', false, true,
    28, 12, 42.86, 5.9,
    '{"delhivery": 53, "bluedart": 57, "shiprocket": 50}'::jsonb,
    'blocked', 'Gumla tribal rural block. COD blocked.'
  ),
  (
    '814101', 'Jharkhand', 'Dumka', 'rural', false, true,
    36, 15, 41.67, 5.4,
    '{"delhivery": 56, "bluedart": 60, "shiprocket": 52}'::jsonb,
    'blocked', 'Santhal Parganas division. Low courier connectivity.'
  ),
  (
    '816107', 'Jharkhand', 'Pakur', 'rural', false, true,
    25, 13, 52.00, 6.4,
    '{"delhivery": 48, "bluedart": 52, "shiprocket": 45}'::jsonb,
    'blocked', 'Pakur interior rural range. 52% historical RTO rate.'
  ),
  (
    '799001', 'Tripura', 'Agartala', 'rural', false, true,
    20, 11, 55.00, 6.8,
    '{"delhivery": 45, "bluedart": 50, "shiprocket": 42}'::jsonb,
    'blocked', 'Agartala remote sectors. Air freight dependency and high returns.'
  ),
  (
    '797001', 'Nagaland', 'Kohima', 'rural', false, true,
    18, 9, 50.00, 7.2,
    '{"delhivery": 44, "bluedart": 48, "shiprocket": 40}'::jsonb,
    'blocked', 'High altitude remote terrain. High transit turnaround time.'
  ),
  (
    '795128', 'Manipur', 'Churachandpur', 'rural', false, true,
    15, 8, 53.33, 7.5,
    '{"delhivery": 42, "bluedart": 46, "shiprocket": 38}'::jsonb,
    'blocked', 'Hill district logistical bottlenecks. Prepaid shipping only.'
  ),
  (
    '796001', 'Mizoram', 'Aizawl', 'rural', false, true,
    22, 10, 45.45, 6.9,
    '{"delhivery": 47, "bluedart": 51, "shiprocket": 44}'::jsonb,
    'blocked', 'Valley range hilly corridor. COD disabled.'
  ),
  (
    '344001', 'Rajasthan', 'Barmer', 'rural', false, true,
    30, 12, 40.00, 5.5,
    '{"delhivery": 54, "bluedart": 58, "shiprocket": 51}'::jsonb,
    'blocked', 'Thar desert border perimeter. High address unavailability.'
  )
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
-- 3. RTO RISK PROFILES (24 Sample Indian Customer Profiles)
-- ============================================================================
INSERT INTO rto_risk_profiles (
  phone, email, risk_score, total_orders, successful_deliveries,
  rto_count, rto_percentage, last_rto_date, phone_age_days,
  is_burner_phone, risk_tier, notes
)
VALUES
  -- ─── 3A. LOW-RISK PROFILES (Returning Customers, 0% RTO, Score 0-25) ─────────────
  (
    '+919820112233', 'rajesh.sharma@mumbaiortho.com', 8, 6, 6,
    0, 0.00, NULL, 340,
    false, 'low', 'Verified doctor & returning VIP customer. Always pays prepaid or instantaneous COD.'
  ),
  (
    '+919845012345', 'priya.nair.blr@gmail.com', 10, 4, 4,
    0, 0.00, NULL, 280,
    false, 'low', 'Software Architect in Bengaluru. 100% delivery record across 4 orders.'
  ),
  (
    '+919811023456', 'amitabh.sen.delhi@outlook.com', 12, 5, 5,
    0, 0.00, NULL, 310,
    false, 'low', 'Loyal Delhi customer. Purchased neck stretcher pack and memory foam pillow.'
  ),
  (
    '+919822034567', 'sunita.deshmukh@pune.ac.in', 14, 3, 3,
    0, 0.00, NULL, 190,
    false, 'low', 'University professor in Pune. Quick WhatsApp response on shipping updates.'
  ),
  (
    '+919840045678', 'karthik.sundaram@tcs.com', 15, 4, 4,
    0, 0.00, NULL, 220,
    false, 'low', 'Chennai tech lead. Prefers UPI prepaid conversion when offered ₹50 discount.'
  ),
  (
    '+919830056789', 'ananya.mukherjee@kolkata.gov.in', 18, 3, 3,
    0, 0.00, NULL, 160,
    false, 'low', 'Government official in Kolkata. Verified delivery address with landmark.'
  ),
  (
    '+919829067890', 'vikram.rathore.jpr@gmail.com', 20, 2, 2,
    0, 0.00, NULL, 120,
    false, 'low', 'Jaipur business owner. Fast confirmation on order placement.'
  ),
  (
    '+919872078901', 'gurpreet.singh.chd@yahoo.com', 22, 3, 3,
    0, 0.00, NULL, 145,
    false, 'low', 'Chandigarh resident. Smooth delivery track record.'
  ),

  -- ─── 3B. MEDIUM-RISK PROFILES (New Customers / Minor RTO, Score 32-48) ────────────
  (
    '+918750123456', 'rohan.mehta.ahd@gmail.com', 35, 2, 2,
    0, 0.00, NULL, 25,
    false, 'medium', 'New customer in Ahmedabad. Phone age <30 days, passed automated OTP.'
  ),
  (
    '+918765234567', 'neha.gupta.lko@yahoo.co.in', 45, 3, 2,
    1, 33.33, NOW() - INTERVAL '45 days', 60,
    false, 'medium', 'Lucknow customer. 1 past RTO due to out-of-town travel during delivery.'
  ),
  (
    '+918790345678', 'suresh.reddy.hyd@gmail.com', 42, 4, 3,
    1, 25.00, NOW() - INTERVAL '60 days', 85,
    false, 'medium', 'Hyderabad buyer. 1 past cancellation, verified via WhatsApp on subsequent order.'
  ),
  (
    '+918700456789', 'divya.patel.surat@outlook.com', 48, 2, 1,
    1, 50.00, NOW() - INTERVAL '20 days', 45,
    false, 'medium', 'Surat buyer. Moderate risk score due to 1 RTO on high-value massage gun.'
  ),
  (
    '+918712567890', 'alok.tiwari.knp@rediffmail.com', 44, 3, 2,
    1, 33.33, NOW() - INTERVAL '35 days', 70,
    false, 'medium', 'Kanpur resident. Requires SMS OTP confirmation before dispatch.'
  ),
  (
    '+918744678901', 'meenakshi.joshi.ddn@gmail.com', 32, 1, 1,
    0, 0.00, NULL, 18,
    false, 'medium', 'Dehradun first-time buyer. Verified phone number, low cart value.'
  ),

  -- ─── 3C. HIGH-RISK PROFILES (Frequent RTO, Address Issues, Score 55-70) ───────────
  (
    '+917612345678', 'vikas.yadav.patna@gmail.com', 65, 5, 2,
    3, 60.00, NOW() - INTERVAL '12 days', 40,
    false, 'high', 'Patna buyer with 3 historical RTOs. Repeated doorstep unavailability.'
  ),
  (
    '+917623456789', 'manjeet.kaur.asr@gmail.com', 58, 4, 2,
    2, 50.00, NOW() - INTERVAL '18 days', 55,
    false, 'high', 'Amritsar customer. 2 RTOs out of 4 orders due to cash unpreparedness.'
  ),
  (
    '+917634567890', 'santosh.paswan.muz@yahoo.com', 68, 3, 1,
    2, 66.67, NOW() - INTERVAL '8 days', 30,
    false, 'high', 'Muzaffarpur buyer. Consistently rejects delivery attempts on COD orders.'
  ),
  (
    '+917645678901', 'arvind.mishra.gkp@gmail.com', 70, 4, 1,
    3, 75.00, NOW() - INTERVAL '5 days', 45,
    false, 'high', 'Gorakhpur customer. High cancellation rate. Partial deposit required.'
  ),
  (
    '+917656789012', 'rahul.barman.slg@outlook.com', 62, 3, 1,
    2, 66.67, NOW() - INTERVAL '15 days', 35,
    false, 'high', 'Siliguri buyer. Incomplete address history and delayed phone responses.'
  ),

  -- ─── 3D. CRITICAL / BURNER PHONE PROFILES (Score 78-95, Burner Phones & Defaulters)
  (
    '+917001998877', 'temp.voip.user1@burnermail.io', 92, 3, 0,
    3, 100.00, NOW() - INTERVAL '2 days', 7,
    true, 'critical', 'Identified temporary disposable VoIP number. 3 consecutive fake orders rejected at doorstep.'
  ),
  (
    '+917002887766', 'bot.spam.orders22@guerrillamail.com', 95, 4, 0,
    4, 100.00, NOW() - INTERVAL '1 day', 5,
    true, 'critical', 'Automated spam bot pattern detected. Unreachable phone number during OTP calls.'
  ),
  (
    '+917003776655', 'reseller.proxy.test@tempinbox.org', 88, 2, 0,
    2, 100.00, NOW() - INTERVAL '4 days', 12,
    true, 'critical', 'Burner SIM card range detected in Siwan border belt. COD strictly blocked.'
  ),
  (
    '+919123499001', 'amit.chouhan.serial@gmail.com', 82, 6, 1,
    5, 83.33, NOW() - INTERVAL '6 days', 90,
    false, 'critical', 'Serial defaulter across multiple courier accounts. Chronic refusal at doorstep.'
  ),
  (
    '+919400011223', 'anil.rawat.refuser@yahoo.com', 85, 5, 1,
    4, 80.00, NOW() - INTERVAL '9 days', 65,
    false, 'critical', 'Customer states "Did not place order" when courier partner reaches gate.'
  )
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
-- 4. PRODUCT RTO SETTINGS (Per SKU Configuration)
-- ============================================================================
-- Dynamically link to existing seed products by slug.

-- 4A. Flagship CervicalPro: cod_enabled=true, risk_tier='low', max_cod_quantity=5
INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT
  id, true, false, 0.00, 5, 'low', false, false, NULL
FROM products
WHERE slug = 'cervicalpro-traction-device'
ON CONFLICT (product_id) DO UPDATE SET
  cod_enabled = EXCLUDED.cod_enabled,
  require_partial_deposit = EXCLUDED.require_partial_deposit,
  partial_deposit_amount = EXCLUDED.partial_deposit_amount,
  max_cod_quantity = EXCLUDED.max_cod_quantity,
  risk_tier = EXCLUDED.risk_tier,
  require_otp = EXCLUDED.require_otp,
  require_manual_approval = EXCLUDED.require_manual_approval,
  prepaid_only_message = EXCLUDED.prepaid_only_message,
  updated_at = NOW();

-- 4B. Massage Gun: cod_enabled=true, risk_tier='medium', require_otp=true (high value)
INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT
  id, true, false, 0.00, 2, 'medium', true, false, NULL
FROM products
WHERE slug = 'deeprelief-massage-gun'
ON CONFLICT (product_id) DO UPDATE SET
  cod_enabled = EXCLUDED.cod_enabled,
  require_partial_deposit = EXCLUDED.require_partial_deposit,
  partial_deposit_amount = EXCLUDED.partial_deposit_amount,
  max_cod_quantity = EXCLUDED.max_cod_quantity,
  risk_tier = EXCLUDED.risk_tier,
  require_otp = EXCLUDED.require_otp,
  require_manual_approval = EXCLUDED.require_manual_approval,
  prepaid_only_message = EXCLUDED.prepaid_only_message,
  updated_at = NOW();

-- 4C. Memory Foam Pillow: cod_enabled=true, require_partial_deposit=true, partial_deposit_amount=99
INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT
  id, true, true, 99.00, 3, 'low', false, false, NULL
FROM products
WHERE slug = 'theracurve-orthopedic-pillow'
ON CONFLICT (product_id) DO UPDATE SET
  cod_enabled = EXCLUDED.cod_enabled,
  require_partial_deposit = EXCLUDED.require_partial_deposit,
  partial_deposit_amount = EXCLUDED.partial_deposit_amount,
  max_cod_quantity = EXCLUDED.max_cod_quantity,
  risk_tier = EXCLUDED.risk_tier,
  require_otp = EXCLUDED.require_otp,
  require_manual_approval = EXCLUDED.require_manual_approval,
  prepaid_only_message = EXCLUDED.prepaid_only_message,
  updated_at = NOW();

-- 4D. PostureFix / Electronic Posture Reminder: cod_enabled=false, prepaid_only_message
INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT
  id, false, false, 0.00, 1, 'high', false, false,
  'This electronic product requires prepaid payment for safe shipping.'
FROM products
WHERE slug IN ('posturepro-posture-corrector', 'posturefix-smart-reminder')
ON CONFLICT (product_id) DO UPDATE SET
  cod_enabled = EXCLUDED.cod_enabled,
  require_partial_deposit = EXCLUDED.require_partial_deposit,
  partial_deposit_amount = EXCLUDED.partial_deposit_amount,
  max_cod_quantity = EXCLUDED.max_cod_quantity,
  risk_tier = EXCLUDED.risk_tier,
  require_otp = EXCLUDED.require_otp,
  require_manual_approval = EXCLUDED.require_manual_approval,
  prepaid_only_message = EXCLUDED.prepaid_only_message,
  updated_at = NOW();

-- 4E. All other products: Default settings (cod_enabled=true, risk_tier='low', max_cod_quantity=5)
INSERT INTO product_rto_settings (
  product_id, cod_enabled, require_partial_deposit, partial_deposit_amount,
  max_cod_quantity, risk_tier, require_otp, require_manual_approval, prepaid_only_message
)
SELECT
  p.id, true, false, 0.00, 5, 'low', false, false, NULL
FROM products p
LEFT JOIN product_rto_settings prs ON prs.product_id = p.id
WHERE prs.id IS NULL
ON CONFLICT (product_id) DO NOTHING;

-- ============================================================================
-- 5. SAMPLE ORDERS FOR RTO VERIFICATION QUEUE & NDR TESTING
-- ============================================================================
-- Seeds 8 realistic orders with risk scores, items, and shipping addresses
-- for immediate interactive testing in Admin Verification Queue and NDR workflows.

INSERT INTO orders (
  order_number, email, phone, status, payment_status, payment_method,
  subtotal, discount_amount, shipping_amount, tax_amount, total,
  currency, shipping_address, carrier, notes, risk_score, risk_tier, created_at
)
VALUES
  (
    'ORD-RTO-101', 'vikas.sharma99@gmail.com', '+919876512345',
    'pending_verification', 'pending', 'cod',
    3499.00, 0.00, 0.00, 0.00, 3499.00,
    'INR',
    '{"full_name": "Vikas Sharma", "address_line1": "Flat 302, Green Valley Apts", "address_line2": "Mairwa Road", "city": "Siwan", "state": "Bihar", "postal_code": "841201", "phone": "+919876512345"}'::jsonb,
    'Delhivery', 'High risk PIN code and late night order', 78, 'critical',
    NOW() - INTERVAL '35 minutes'
  ),
  (
    'ORD-RTO-102', 'deepak.k.patna@yahoo.com', '+919123456780',
    'pending_verification', 'pending', 'cod',
    4797.00, 0.00, 0.00, 0.00, 4797.00,
    'INR',
    '{"full_name": "Deepak Kumar", "address_line1": "Shop 14, Golghar Market", "address_line2": "Near City Hospital", "city": "Gorakhpur", "state": "Uttar Pradesh", "postal_code": "273001", "phone": "+919123456780"}'::jsonb,
    'Shiprocket', 'Bulk quantity order (3x) to high RTO pincode', 68, 'high',
    NOW() - INTERVAL '95 minutes'
  ),
  (
    'ORD-RTO-103', 'anil.rawat.ua@outlook.com', '+919845099881',
    'pending_verification', 'pending', 'cod',
    5499.00, 0.00, 0.00, 0.00, 5499.00,
    'INR',
    '{"full_name": "Anil Rawat", "address_line1": "Sector 4, Quarter 88", "address_line2": "Airport Road", "city": "Agartala", "state": "Tripura", "postal_code": "799001", "phone": "+919845099881"}'::jsonb,
    'Bluedart', 'Blocked PIN code and suspected VoIP phone prefix', 88, 'critical',
    NOW() - INTERVAL '180 minutes'
  ),
  (
    'ORD-RTO-104', 'sunita.yadav92@gmail.com', '+919789011223',
    'pending_verification', 'pending', 'cod',
    1999.00, 0.00, 0.00, 0.00, 1999.00,
    'INR',
    '{"full_name": "Sunita Yadav", "address_line1": "House 42, Fraser Road Lane", "city": "Patna", "state": "Bihar", "postal_code": "800001", "phone": "+919789011223"}'::jsonb,
    'Delhivery', 'Customer past RTO history (33%) and late night placement', 56, 'high',
    NOW() - INTERVAL '240 minutes'
  ),
  (
    'ORD-RTO-105', 'r.verma.lucknow@rediffmail.com', '+919443277889',
    'pending_verification', 'pending', 'cod',
    2499.00, 0.00, 0.00, 0.00, 2499.00,
    'INR',
    '{"full_name": "Rakesh Verma", "address_line1": "Block B, Hazratganj Market", "city": "Lucknow", "state": "Uttar Pradesh", "postal_code": "226001", "phone": "+919443277889"}'::jsonb,
    'Shiprocket', 'Moderate risk score, first time customer', 42, 'medium',
    NOW() - INTERVAL '310 minutes'
  ),
  (
    'ORD-RTO-106', 'tariq.mhd@gmail.com', '+919811122334',
    'pending_verification', 'pending', 'cod',
    3999.00, 0.00, 0.00, 0.00, 3999.00,
    'INR',
    '{"full_name": "Mohammed Tariq", "address_line1": "Panbazar Commercial complex", "city": "Guwahati", "state": "Assam", "postal_code": "781001", "phone": "+919811122334"}'::jsonb,
    'Delhivery', 'Order value > ₹3000 to Tier 2 regional hub', 62, 'high',
    NOW() - INTERVAL '420 minutes'
  ),
  (
    'ORD-RTO-107', 'rajesh.sharma@mumbaiortho.com', '+919820112233',
    'shipped', 'pending', 'cod',
    1499.00, 0.00, 0.00, 0.00, 1499.00,
    'INR',
    '{"full_name": "Dr. Rajesh Sharma", "address_line1": "Flat 801, Sea View Towers", "address_line2": "Worli Sea Face", "city": "Mumbai", "state": "Maharashtra", "postal_code": "400018", "phone": "+919820112233"}'::jsonb,
    'Delhivery', 'Auto-approved low risk order. Out for transit.', 15, 'low',
    NOW() - INTERVAL '1 day'
  ),
  (
    'ORD-RTO-108', 'vikas.yadav.patna@gmail.com', '+917612345678',
    'rto', 'failed', 'cod',
    2499.00, 0.00, 0.00, 0.00, 2499.00,
    'INR',
    '{"full_name": "Vikas Yadav", "address_line1": "Kankarbagh Main Road", "city": "Patna", "state": "Bihar", "postal_code": "800020", "phone": "+917612345678"}'::jsonb,
    'Delhivery', 'Returned to origin after 3 failed delivery attempts', 72, 'critical',
    NOW() - INTERVAL '3 days'
  )
ON CONFLICT (order_number) DO UPDATE SET
  status = EXCLUDED.status,
  risk_score = EXCLUDED.risk_score,
  risk_tier = EXCLUDED.risk_tier,
  shipping_address = EXCLUDED.shipping_address,
  notes = EXCLUDED.notes,
  updated_at = NOW();

-- Seed order_items for the demo orders
INSERT INTO order_items (order_id, product_name, sku, quantity, unit_price, total_price)
SELECT
  o.id,
  'CervicalPro™ Smart Neck Traction Device',
  'CP-TRAC-01',
  1,
  1499.00,
  1499.00
FROM orders o
WHERE o.order_number IN ('ORD-RTO-101', 'ORD-RTO-104', 'ORD-RTO-107')
AND NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = o.id);

INSERT INTO order_items (order_id, product_name, sku, quantity, unit_price, total_price)
SELECT
  o.id,
  'TheraCurve™ Orthopedic Cervical Contour Pillow',
  'CP-PILL-04',
  1,
  1899.00,
  1899.00
FROM orders o
WHERE o.order_number IN ('ORD-RTO-101', 'ORD-RTO-105')
AND NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = o.id AND sku = 'CP-PILL-04');

INSERT INTO order_items (order_id, product_name, sku, quantity, unit_price, total_price)
SELECT
  o.id,
  'PosturePro™ Clavicle Support & Posture Corrector',
  'CP-POST-05',
  3,
  999.00,
  2997.00
FROM orders o
WHERE o.order_number = 'ORD-RTO-102'
AND NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = o.id);

INSERT INTO order_items (order_id, product_name, sku, quantity, unit_price, total_price)
SELECT
  o.id,
  'DeepRelief™ Percussion Muscle Massage Gun',
  'CP-MASS-03',
  1,
  2499.00,
  2499.00
FROM orders o
WHERE o.order_number IN ('ORD-RTO-103', 'ORD-RTO-108')
AND NOT EXISTS (SELECT 1 FROM order_items WHERE order_id = o.id);

-- ============================================================================
-- 6. RTO VERIFICATION LOGS (14 Sample Records)
-- ============================================================================
-- Realistic OTP verification attempts, WhatsApp interactive records, and call logs.

INSERT INTO rto_verifications (
  order_id, phone, verification_type, status, otp_code,
  otp_expires_at, response_data, verified_at, created_at
)
VALUES
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-107' LIMIT 1),
    '+919820112233', 'otp_whatsapp', 'verified', '482910',
    NOW() - INTERVAL '1 day' + INTERVAL '5 minutes',
    '{"gateway": "meta_whatsapp_cloud_api", "delivery_status": "delivered", "read_at": "confirmed"}'::jsonb,
    NOW() - INTERVAL '1 day' + INTERVAL '42 seconds',
    NOW() - INTERVAL '1 day'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-105' LIMIT 1),
    '+919443277889', 'otp_sms', 'sent', '531944',
    NOW() + INTERVAL '4 minutes',
    '{"provider": "msg91", "message_id": "msg91_req_8819204", "attempts": 1}'::jsonb,
    NULL,
    NOW() - INTERVAL '1 minute'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-101' LIMIT 1),
    '+919876512345', 'wa_interactive', 'pending', NULL,
    NOW() + INTERVAL '5 hours',
    '{"template_name": "order_confirm_interactive", "sent_status": "delivered", "buttons": ["Confirm COD Order", "Pay Online & Save ₹50", "Cancel Order"]}'::jsonb,
    NULL,
    NOW() - INTERVAL '35 minutes'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-102' LIMIT 1),
    '+919123456780', 'otp_whatsapp', 'sent', '728190',
    NOW() + INTERVAL '3 minutes',
    '{"provider": "msg91", "channel": "whatsapp", "status": "sent"}'::jsonb,
    NULL,
    NOW() - INTERVAL '2 minutes'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-103' LIMIT 1),
    '+919845099881', 'otp_sms', 'failed', '882194',
    NOW() - INTERVAL '2 hours',
    '{"reason": "max_attempts_exceeded", "attempts": 4, "last_error": "incorrect_otp_entered"}'::jsonb,
    NULL,
    NOW() - INTERVAL '3 hours'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-104' LIMIT 1),
    '+919789011223', 'otp_whatsapp', 'expired', '294811',
    NOW() - INTERVAL '3 hours',
    '{"reason": "timeout_no_response", "auto_escalated_to_queue": true}'::jsonb,
    NULL,
    NOW() - INTERVAL '4 hours'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-106' LIMIT 1),
    '+919811122334', 'manual_call', 'verified', NULL,
    NULL,
    '{"agent": "Support Exec Priya", "call_duration_sec": 78, "notes": "Customer confirmed order intent and verified address landmark near Masjid."}'::jsonb,
    NOW() - INTERVAL '6 hours',
    NOW() - INTERVAL '7 hours'
  ),
  (
    NULL,
    '+919845012345', 'admin_override', 'verified', NULL,
    NULL,
    '{"admin_user": "admin@cervicalpro.com", "reason": "Verified repeat customer with 4 successful deliveries"}'::jsonb,
    NOW() - INTERVAL '12 hours',
    NOW() - INTERVAL '12 hours'
  ),
  (
    NULL,
    '+917645678901', 'wa_interactive', 'cancelled_by_customer', NULL,
    NULL,
    '{"button_clicked": "btn_cancel_order", "reason_code": "ORDERED_BY_MISTAKE", "cancelled_at": "2026-09-02T14:30:00Z"}'::jsonb,
    NULL,
    NOW() - INTERVAL '18 hours'
  ),
  (
    NULL,
    '+918750123456', 'otp_sms', 'verified', '719302',
    NOW() - INTERVAL '2 days' + INTERVAL '5 minutes',
    '{"provider": "msg91", "attempts": 1, "latency_ms": 320}'::jsonb,
    NOW() - INTERVAL '2 days' + INTERVAL '28 seconds',
    NOW() - INTERVAL '2 days'
  ),
  (
    NULL,
    '+919822034567', 'wa_interactive', 'verified', NULL,
    NULL,
    '{"button_clicked": "btn_confirm_cod", "device_type": "Android", "verified_ip": "103.21.124.5"}'::jsonb,
    NOW() - INTERVAL '1 day' + INTERVAL '2 hours',
    NOW() - INTERVAL '1 day' + INTERVAL '3 hours'
  ),
  (
    NULL,
    '+917001998877', 'otp_whatsapp', 'failed', '904123',
    NOW() - INTERVAL '2 days',
    '{"error": "user_phone_unreachable", "carrier_error_code": "UNDELIVERABLE_VOIP"}'::jsonb,
    NULL,
    NOW() - INTERVAL '2 days'
  ),
  (
    NULL,
    '+917002887766', 'wa_interactive', 'failed', NULL,
    NULL,
    '{"error": "phone_not_registered_on_whatsapp", "status_code": 131026}'::jsonb,
    NULL,
    NOW() - INTERVAL '1 day'
  ),
  (
    NULL,
    '+919872078901', 'otp_whatsapp', 'sent', '640192',
    NOW() + INTERVAL '5 minutes',
    '{"whatsapp_message_id": "wamid.HBgMOTE5ODcyMDc4OTAxFQ"}'::jsonb,
    NULL,
    NOW() - INTERVAL '30 seconds'
  );

-- ============================================================================
-- 7. NDR (NON-DELIVERY REPORT) EVENTS (16 Sample Records)
-- ============================================================================
-- Multi-attempt carrier exceptions, reasons, automated actions, and customer feedback.

INSERT INTO ndr_events (
  order_id, shipment_id, awb, carrier, attempt_number,
  ndr_reason, ndr_code, action_taken, customer_response,
  rescheduled_date, created_at
)
VALUES
  -- Order ORD-RTO-108 NDR Sequence (3 attempts -> RTO)
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-108' LIMIT 1),
    'SHP-DEL-9901', 'DLHV-9988220011', 'Delhivery', 1,
    'Customer not available / Phone not answered', 'NDR-01',
    'wa_reschedule_sent', 'Customer requested delivery tomorrow evening after office hours',
    CURRENT_DATE + INTERVAL '1 day',
    NOW() - INTERVAL '3 days'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-108' LIMIT 1),
    'SHP-DEL-9901', 'DLHV-9988220011', 'Delhivery', 2,
    'Door locked / Premises closed', 'NDR-04',
    'sms_and_admin_alert', 'Customer stated on call: out of station till weekend',
    CURRENT_DATE + INTERVAL '2 days',
    NOW() - INTERVAL '2 days'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-108' LIMIT 1),
    'SHP-DEL-9901', 'DLHV-9988220011', 'Delhivery', 3,
    'Customer refused delivery / Changed mind', 'NDR-08',
    'auto_rto', 'Consignee refused to accept parcel at doorstep claiming price is high',
    NULL,
    NOW() - INTERVAL '1 day'
  ),

  -- Order ORD-RTO-101 NDR Events
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-101' LIMIT 1),
    'SHP-DEL-9902', 'DLHV-9988220022', 'Delhivery', 1,
    'Incomplete address / Landmark missing', 'NDR-02',
    'wa_address_update_sent', 'Provided updated landmark: Opposite Shiv Mandir near Mairwa Chowk',
    CURRENT_DATE + INTERVAL '1 day',
    NOW() - INTERVAL '1 day'
  ),

  -- Order ORD-RTO-102 NDR Events
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-102' LIMIT 1),
    'SHP-SR-8801', 'SRCK-8877110033', 'Shiprocket', 1,
    'Cash not ready / Requested UPI payment link', 'NDR-06',
    'upi_qr_link_sent', 'Customer requested Razorpay UPI payment QR on WhatsApp',
    CURRENT_DATE + INTERVAL '1 day',
    NOW() - INTERVAL '2 days'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-102' LIMIT 1),
    'SHP-SR-8801', 'SRCK-8877110033', 'Shiprocket', 2,
    'Customer postponed delivery', 'NDR-03',
    'reschedule_approved', 'Deliver on Saturday between 10 AM to 1 PM',
    CURRENT_DATE + INTERVAL '2 days',
    NOW() - INTERVAL '1 day'
  ),

  -- Order ORD-RTO-103 NDR Events
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-103' LIMIT 1),
    'SHP-BD-7701', 'BLDT-7766009944', 'Bluedart', 1,
    'Wrong address / Pincode mismatch', 'NDR-05',
    'admin_alerted', 'Phone unreachable after 3 IVR automated dial attempts',
    NULL,
    NOW() - INTERVAL '2 days'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-103' LIMIT 1),
    'SHP-BD-7701', 'BLDT-7766009944', 'Bluedart', 2,
    'Consignee refused to accept', 'NDR-08',
    'rto_initiated', 'Recipient claims did not order this product',
    NULL,
    NOW() - INTERVAL '1 day'
  ),

  -- Order ORD-RTO-104 NDR Events
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-104' LIMIT 1),
    'SHP-DEL-9903', 'DLHV-9988220044', 'Delhivery', 1,
    'Restricted entry / Security gate denied access', 'NDR-07',
    'wa_reschedule_sent', 'Leave package with building security guard desk next visit',
    CURRENT_DATE + INTERVAL '1 day',
    NOW() - INTERVAL '1 day'
  ),

  -- Order ORD-RTO-105 NDR Events
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-105' LIMIT 1),
    'SHP-SR-8802', 'SRCK-8877110055', 'Shiprocket', 1,
    'Customer asked for open delivery', 'NDR-09',
    'support_call_initiated', 'Support executive explained standard tamper-proof sealed box policy',
    CURRENT_DATE + INTERVAL '1 day',
    NOW() - INTERVAL '20 hours'
  ),

  -- Order ORD-RTO-106 NDR Events
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-106' LIMIT 1),
    'SHP-DEL-9904', 'DLHV-9988220066', 'Delhivery', 1,
    'Customer not available / Phone switched off', 'NDR-01',
    'wa_reschedule_sent', 'Customer messaged on WhatsApp: deliver tomorrow at 5 PM',
    CURRENT_DATE + INTERVAL '1 day',
    NOW() - INTERVAL '16 hours'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-106' LIMIT 1),
    'SHP-DEL-9904', 'DLHV-9988220066', 'Delhivery', 2,
    'Self pickup requested by customer', 'NDR-11',
    'hub_pickup_scheduled', 'Customer will collect parcel directly from Guwahati regional hub',
    CURRENT_DATE + INTERVAL '1 day',
    NOW() - INTERVAL '4 hours'
  ),

  -- Order ORD-RTO-107 NDR Events (Attempt 1 successful reschedule)
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-107' LIMIT 1),
    'SHP-DEL-9905', 'DLHV-9988220077', 'Delhivery', 1,
    'Customer requested delivery at evening time', 'NDR-03',
    'reschedule_approved', 'Delivering today at 6:30 PM with live WhatsApp tracking link',
    CURRENT_DATE,
    NOW() - INTERVAL '8 hours'
  ),

  -- Additional Multi-Carrier Exceptions
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-102' LIMIT 1),
    'SHP-SR-8803', 'SRCK-8877110088', 'Shiprocket', 3,
    'Doorstep refusal — buyer claims duplicate order placed', 'NDR-10',
    'rto_marked_duplicate', 'Already received duplicate order delivered yesterday',
    NULL,
    NOW() - INTERVAL '6 hours'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-104' LIMIT 1),
    'SHP-DEL-9906', 'DLHV-9988220099', 'Delhivery', 2,
    'Unclaimed at carrier hub after 48h notice', 'NDR-12',
    'auto_rto_executed', 'Automated NDR workflow executed standard return shipment',
    NULL,
    NOW() - INTERVAL '5 hours'
  ),
  (
    (SELECT id FROM orders WHERE order_number = 'ORD-RTO-105' LIMIT 1),
    'SHP-BD-7702', 'BLDT-7766009966', 'Bluedart', 2,
    'Customer requested UPI payment confirmation on doorstep', 'NDR-06',
    'upi_qr_link_sent', 'UPI payment successful. Out for redelivery.',
    CURRENT_DATE + INTERVAL '1 day',
    NOW() - INTERVAL '2 hours'
  );

-- ============================================================================
-- 8. RTO ANALYTICS DAILY (30 Days of Historical Aggregate Data)
-- ============================================================================
-- Generates daily metrics across carriers, products, states, payment methods,
-- and risk tiers with realistic RTO percentages (8% to 24%) and ₹120 cost/shipment.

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
  -- Retrieve product IDs
  SELECT id INTO v_flagship_id FROM products WHERE slug = 'cervicalpro-traction-device' LIMIT 1;
  SELECT id INTO v_pillow_id FROM products WHERE slug = 'theracurve-orthopedic-pillow' LIMIT 1;
  SELECT id INTO v_massage_gun_id FROM products WHERE slug = 'deeprelief-massage-gun' LIMIT 1;

  FOR v_day_offset IN 0..29 LOOP
    v_curr_date := CURRENT_DATE - (v_day_offset || ' days')::INTERVAL;

    -- Dynamic realistic metrics with slight day-to-day variance
    v_delhivery_shipments := 22 + (v_day_offset % 7) * 2;
    v_delhivery_rto := 2 + (v_day_offset % 4);
    
    v_shiprocket_shipments := 14 + (v_day_offset % 5) * 2;
    v_shiprocket_rto := 2 + (v_day_offset % 3);

    v_bluedart_shipments := 8 + (v_day_offset % 3);
    v_bluedart_rto := 0 + (v_day_offset % 2);

    -- 1. Delhivery — Maharashtra — COD — Low Tier
    INSERT INTO rto_analytics_daily (
      date, carrier, product_id, state, payment_method, risk_tier,
      total_shipments, total_delivered, total_rto, rto_percentage, rto_cost_estimated
    )
    VALUES (
      v_curr_date, 'delhivery', v_flagship_id, 'Maharashtra', 'cod', 'low',
      v_delhivery_shipments,
      v_delhivery_shipments - v_delhivery_rto,
      v_delhivery_rto,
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

    -- 2. Shiprocket — Uttar Pradesh — COD — High Tier
    INSERT INTO rto_analytics_daily (
      date, carrier, product_id, state, payment_method, risk_tier,
      total_shipments, total_delivered, total_rto, rto_percentage, rto_cost_estimated
    )
    VALUES (
      v_curr_date, 'shiprocket', v_pillow_id, 'Uttar Pradesh', 'cod', 'high',
      v_shiprocket_shipments,
      v_shiprocket_shipments - v_shiprocket_rto,
      v_shiprocket_rto,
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

    -- 3. Bluedart — Karnataka — Prepaid (Razorpay) — Low Tier
    INSERT INTO rto_analytics_daily (
      date, carrier, product_id, state, payment_method, risk_tier,
      total_shipments, total_delivered, total_rto, rto_percentage, rto_cost_estimated
    )
    VALUES (
      v_curr_date, 'bluedart', v_massage_gun_id, 'Karnataka', 'razorpay', 'low',
      v_bluedart_shipments,
      v_bluedart_shipments - v_bluedart_rto,
      v_bluedart_rto,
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

    -- 4. Delhivery — Bihar — COD — Critical Tier
    INSERT INTO rto_analytics_daily (
      date, carrier, product_id, state, payment_method, risk_tier,
      total_shipments, total_delivered, total_rto, rto_percentage, rto_cost_estimated
    )
    VALUES (
      v_curr_date, 'delhivery', v_flagship_id, 'Bihar', 'cod', 'critical',
      6 + (v_day_offset % 3),
      (6 + (v_day_offset % 3)) - (2 + (v_day_offset % 2)),
      2 + (v_day_offset % 2),
      ROUND(((2 + (v_day_offset % 2))::decimal / NULLIF(6 + (v_day_offset % 3), 0)::decimal) * 100, 2),
      (2 + (v_day_offset % 2)) * 120.00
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
-- SEEDING COMPLETE FOR RTO CONTROL SYSTEM!
-- ============================================================================
