export const KIMBALL_TERMS = [
  'fact table',
  'dimension table',
  'star schema',
  'grain',
  'surrogate key',
  'natural key',
  'conformed dimension',
  'conformed fact',
  'bus matrix',
  'enterprise bus',
  'slowly changing dimension',
  'SCD Type 1',
  'SCD Type 2',
  'SCD Type 3',
  'degenerate dimension',
  'junk dimension',
  'role-playing dimension',
  'outrigger dimension',
  'mini-dimension',
  'bridge table',
  'transaction fact table',
  'periodic snapshot',
  'accumulating snapshot',
  'factless fact table',
  'aggregate fact table',
  'OLAP cube',
  'snowflake schema',
  'drill down',
  'drill across',
  'ETL',
  'ODS',
  'operational source system',
  'presentation area',
  'additive',
  'semi-additive',
  'non-additive',
]

export const DESIGN_EXERCISES: import('../types').DesignExercise[] = [
  {
    id: 'ch3-retail-grain',
    chapterNumber: 3,
    title: 'Retail Sales Grain Declaration',
    scenario: `A national grocery chain wants to analyze point-of-sale data. They want to understand
    sales by product, store, and promotion. The POS system captures individual item scans.

    1. What is the appropriate grain for the retail sales fact table?
    2. List the dimensions you would include and justify each.
    3. List at least 5 facts and classify each as additive, semi-additive, or non-additive.
    4. How would you handle the POS transaction number (e.g., receipt #)?`,
    hints: [
      'Think about the most atomic event in a retail transaction',
      'Consider whether you should roll up to the transaction level',
      'Transaction numbers have no corresponding dimension table — what does that make them?',
    ],
  },
  {
    id: 'ch3-product-scd',
    chapterNumber: 3,
    title: 'Product Dimension SCD Strategy',
    scenario: `The grocery chain's product dimension has these attributes: SKU, description, brand,
    category, package size, and unit cost. Over time:
    - Brand names change (e.g., "Nabisco" → "Mondelez")
    - Products are reformulated (same SKU, different recipe)
    - Categories are reorganized periodically

    For each attribute, recommend an SCD type (1, 2, or 3) and explain your reasoning.
    How does your choice affect historical sales analysis?`,
    hints: [
      'Ask: do we need to see what the attribute was AT THE TIME OF THE SALE?',
      'Brand changes may need historical tracking for competitive analysis',
      'Category reorganizations — do we want to re-categorize old sales?',
    ],
  },
  {
    id: 'ch11-telecom-events',
    chapterNumber: 11,
    title: 'Telecommunications Call Event Design',
    scenario: `A telecommunications company wants to analyze call detail records (CDRs).
    Each CDR represents a single call with: calling number, receiving number, call start time,
    call end time, duration (seconds), cost, call type (local/long-distance/international),
    and tower/cell site information.

    Design a dimensional model:
    1. Declare the grain
    2. List dimensions (including any role-playing dimensions)
    3. List facts and their additivity
    4. How would you handle the calling and receiving phone numbers as dimensions?`,
    hints: [
      'Both calling and receiving numbers are from the same "phone" dimension — role-playing!',
      'Duration is additive across all dimensions',
      'Cell site could have geographic hierarchy (tower → region → market)',
    ],
  },
  {
    id: 'ch14-healthcare-encounters',
    chapterNumber: 14,
    title: 'Healthcare Patient Encounter Design',
    scenario: `A hospital system wants to analyze patient encounters (visits). Each encounter
    involves: a patient, a provider (doctor/nurse), a facility, diagnosis codes (ICD-10),
    procedure codes (CPT), admission date, discharge date, and charges.

    Challenges to address:
    1. A single encounter can have multiple diagnoses and procedures — how do you handle this?
    2. Is "length of stay" (discharge - admission) additive?
    3. How do you model the fact that diagnosis codes change with new coding standards?
    4. Design either a transaction-level or accumulating snapshot model — justify your choice.`,
    hints: [
      'Multiple diagnoses per encounter suggests a many-to-many relationship — consider a bridge table',
      'Length of stay is only additive if summing across patients, not meaningfully across time',
      'An accumulating snapshot is great for tracking the lifecycle of an encounter (admit → diagnose → treat → discharge)',
    ],
  },
  {
    id: 'ch17-etl-scd2',
    chapterNumber: 17,
    title: 'ETL SCD Type 2 Processing',
    scenario: `You are building the ETL pipeline for a customer dimension with SCD Type 2 on
    the "address" and "loyalty_tier" attributes. The source system delivers a full snapshot
    every night (no change flags, no timestamps — just current state).

    Describe your ETL process:
    1. How do you detect which rows have changed?
    2. Walk through the steps to process a detected change (expire old, insert new)
    3. How do you ensure the fact table foreign keys still point to the right dimension row?
    4. What is a "durable supernatural key" and why do you need it here?`,
    hints: [
      'Without timestamps, you must compare source vs. current warehouse row column-by-column',
      'The new surrogate key goes in the new row; the fact table already has the correct old key',
      'A durable supernatural key lets you find all history for a single customer across multiple SCD-2 rows',
    ],
  },
]
