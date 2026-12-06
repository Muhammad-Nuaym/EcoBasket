/**
 * Eco Score Rubric & Calculation Utility
 *
 * EcoBasket uses a transparent, 100-point scoring system across four pillars:
 * 1. Material Sustainability (0 - 30 pts): Renewability, recycled content, or organic origin.
 * 2. Reusability & Lifespan (0 - 30 pts): Multi-year reuse vs. short-term compostable replacement.
 * 3. Packaging Impact (0 - 20 pts): Plastic-free, minimal, recycled, or home-compostable packaging.
 * 4. Lifecycle & Production (0 - 20 pts): Low-water usage, biodegradability, and repairability/end-of-life.
 *
 * Note: Scores are self-assessed product attributes for educational comparison and do not
 * represent third-party legal certifications.
 */

const ECO_SCORE_RUBRIC = [
  {
    key: 'materialScore',
    label: 'Material Sustainability',
    maxScore: 30,
    description: 'Evaluates whether the primary material is renewable, organic, or recycled.',
  },
  {
    key: 'reusabilityScore',
    label: 'Reusability & Lifespan',
    maxScore: 30,
    description: 'Measures how many times or years the item replaces disposable alternatives.',
  },
  {
    key: 'packagingScore',
    label: 'Packaging Impact',
    maxScore: 20,
    description: 'Assesses reduction or elimination of single-use plastic in shipping and retail packaging.',
  },
  {
    key: 'lifecycleScore',
    label: 'Lifecycle & Production',
    maxScore: 20,
    description: 'Considers biodegradability, recyclability at end of life, and low-resource manufacturing.',
  },
];

const clamp = (value, min, max) => {
  const num = Number(value);
  if (Number.isNaN(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num)));
};

const calculateEcoScore = ({
  materialScore = 0,
  reusabilityScore = 0,
  packagingScore = 0,
  lifecycleScore = 0,
}) => {
  const safeMaterial = clamp(materialScore, 0, 30);
  const safeReusability = clamp(reusabilityScore, 0, 30);
  const safePackaging = clamp(packagingScore, 0, 20);
  const safeLifecycle = clamp(lifecycleScore, 0, 20);

  return {
    materialScore: safeMaterial,
    reusabilityScore: safeReusability,
    packagingScore: safePackaging,
    lifecycleScore: safeLifecycle,
    ecoScore: safeMaterial + safeReusability + safePackaging + safeLifecycle,
  };
};

const getEcoGrade = (score) => {
  if (score >= 85) return 'A+ (Exemplary)';
  if (score >= 70) return 'A (High Impact)';
  if (score >= 55) return 'B (Good)';
  return 'C (Standard)';
};

module.exports = {
  ECO_SCORE_RUBRIC,
  calculateEcoScore,
  getEcoGrade,
};
