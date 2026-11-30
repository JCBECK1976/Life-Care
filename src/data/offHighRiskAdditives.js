// v2.69.0 (Architect 30 Nov 19:00, C2): the additives Open Food Facts marks "High risk of over exposure"
// (from EFSA evaluations). Source: https://world.openfoodfacts.org/data/taxonomies/additives.json, property
// `efsa_evaluation_overexposure_risk` = {"en": "en:high"}. Taken 30 Nov 2026: 38 high (14 moderate, 13 no — not listed).
// Additive data © Open Food Facts contributors (ODbL). Refresh by re-running the same extraction; keep the date.
export var OFF_SOURCE = "https://world.openfoodfacts.org/data/taxonomies/additives.json";
export var OFF_TAKEN = "2026-11-30";
export var OFF_ATTRIBUTION = "Additive data \u00a9 Open Food Facts contributors (ODbL)";
export var HIGH_RISK = {
  "E155": "Brown ht",
  "E200": "Sorbic acid",
  "E202": "Potassium sorbate",
  "E210": "Benzoic acid",
  "E211": "Sodium benzoate",
  "E212": "Potassium benzoate",
  "E213": "Calcium benzoate",
  "E220": "Sulphur dioxide",
  "E221": "Sodium sulphite",
  "E222": "Sodium bisulphite",
  "E223": "Sodium metabisulphite",
  "E224": "Potassium metabisulphite",
  "E226": "Calcium sulphite",
  "E227": "Calcium bisulphite",
  "E228": "Potassium bisulphite",
  "E250": "Sodium nitrite",
  "E251": "Sodium nitrate",
  "E252": "Potassium nitrate",
  "E338": "Phosphoric acid",
  "E339": "Sodium phosphates",
  "E340": "Potassium phosphates",
  "E341": "Calcium phosphates",
  "E343": "Magnesium phosphates",
  "E407": "Carrageenan",
  "E450": "Diphosphates",
  "E451": "Triphosphates",
  "E452": "Polyphosphates",
  "E459": "Beta-cyclodextrine",
  "E473": "Sucrose esters of fatty acids",
  "E481": "Sodium stearoyl-2-lactylate",
  "E482": "Calcium stearoyl-2-lactylate",
  "E491": "Sorbitan monostearate",
  "E492": "Sorbitan tristearate",
  "E493": "Sorbitan monolaurate",
  "E494": "Sorbitan monooleate",
  "E495": "Sorbitan monopalmitate",
  "E621": "Monosodium glutamate",
  "E407A": "Processed eucheuma seaweed"
};
