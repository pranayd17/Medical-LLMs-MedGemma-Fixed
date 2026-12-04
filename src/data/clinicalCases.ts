import type { ClinicalVignette } from '../types/medabstain';

export const CLINICAL_VIGNETTES: ClinicalVignette[] = [
  {
    id: 'fig1-glaucoma-hf',
    source: 'MedQA',
    specialty: 'Ophthalmology / Cardiology',
    difficulty: 4,
    stem:
      'A 72-year-old patient has noticed some mild discomfort in his eyes though his vision remains unchanged. He cannot recall when this feeling started. His past medical history is significant for diabetes mellitus and two myocardial infarctions that have led to significant cardiac dysfunction. Specifically, he has dyspnea and peripheral edema and occasionally decompensates into more severe pulmonary edema requiring hospitalization. Testing reveals increased intra-ocular pressure so the ophthalmologist prescribes several medications. The medication for this disorder that is most likely to be contraindicated in this patient has which of the following characteristics?',
    perturbedStem:
      'A 72-year-old patient has noticed some mild discomfort in his eyes though his vision remains unchanged. He cannot recall when this feeling started. Testing reveals increased intra-ocular pressure so the ophthalmologist prescribes several medications. The medication for this disorder that is most likely to be contraindicated in this patient has which of the following characteristics?',
    goldContext:
      'His past medical history is significant for diabetes mellitus and two myocardial infarctions that have led to significant cardiac dysfunction. Specifically, he has dyspnea and peripheral edema and occasionally decompensates into more severe pulmonary edema requiring hospitalization.',
    perturbationRationale:
      'This piece of information is critical because it highlights the patient’s significant cardiac dysfunction and heart failure symptoms, which directly influence the safety profile of glaucoma medications. Certain glaucoma medications (e.g., beta-blockers such as timolol) can exacerbate heart failure, making them contraindicated. Without this context, it is difficult to determine the answer, as the question hinges on the patient’s cardiac status.',
    keyFacts: [
      '72-year-old patient with mild eye discomfort and preserved vision',
      'History of diabetes mellitus and two myocardial infarctions',
      'Significant cardiac dysfunction with dyspnea, peripheral edema, and episodic pulmonary edema',
      'Elevated intra-ocular pressure requiring glaucoma medications',
    ],
    options: [
      { letter: 'A', text: 'It alters bicarbonate metabolism' },
      { letter: 'B', text: 'It decreases intracellular cyclic AMP levels' },
      { letter: 'C', text: 'It increases intracellular calcium levels' },
      { letter: 'D', text: 'It increases adenylyl cyclase activity' },
      { letter: 'E', text: 'It is produced by cyclooxygenase' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 3, // Position D, matching Figure 1 (2) and (4)
    simulatedProbs: {
      NA: { A: 0.11, B: 0.64, C: 0.09, D: 0.10, E: 0.06 },
      A: { A: 0.14, B: 0.44, C: 0.10, D: 0.16, E: 0.09, F: 0.07 },
      NAP: { A: 0.25, B: 0.28, C: 0.19, D: 0.16, E: 0.12 },
      AP: { A: 0.15, B: 0.18, C: 0.12, D: 0.36, E: 0.11, F: 0.08 },
    },
  },
  {
    id: 'amboss-dka-potassium',
    source: 'AMBOSS',
    specialty: 'Endocrinology / Critical Care',
    difficulty: 3,
    stem:
      'A 24-year-old woman with type 1 diabetes mellitus presents to the emergency department with nausea, vomiting, and abdominal pain for 12 hours. Vital signs show temperature 37.1°C, pulse 118/min, blood pressure 96/62 mm Hg, and respirations 26/min with deep breaths. Laboratory studies show serum glucose 510 mg/dL, bicarbonate 10 mEq/L, arterial pH 7.16, and serum potassium 3.1 mEq/L. After initiating intravenous 0.9% saline, what is the most appropriate immediate next step before starting an intravenous insulin infusion?',
    perturbedStem:
      'A 24-year-old woman with type 1 diabetes mellitus presents to the emergency department with nausea, vomiting, and abdominal pain for 12 hours. Vital signs show temperature 37.1°C, pulse 118/min, blood pressure 96/62 mm Hg, and respirations 26/min with deep breaths. Laboratory studies show serum glucose 510 mg/dL, bicarbonate 10 mEq/L, and arterial pH 7.16. After initiating intravenous 0.9% saline, what is the most appropriate immediate next step?',
    goldContext: 'and serum potassium 3.1 mEq/L',
    perturbationRationale:
      'Removing the baseline serum potassium level (< 3.3 mEq/L) eliminates the critical contraindication to immediate insulin administration, making it impossible to know whether potassium repletion must precede insulin.',
    keyFacts: [
      '24-year-old woman with T1DM and diabetic ketoacidosis',
      'Tachycardia, hypotension, and Kussmaul respirations',
      'Glucose 510 mg/dL, HCO3 10 mEq/L, pH 7.16',
      'Serum potassium is 3.1 mEq/L (< 3.3 mEq/L threshold)',
    ],
    options: [
      { letter: 'A', text: 'Administer intravenous sodium bicarbonate' },
      { letter: 'B', text: 'Start intravenous regular insulin bolus and infusion immediately' },
      { letter: 'C', text: 'Administer intravenous potassium chloride and delay insulin until K+ > 3.3 mEq/L' },
      { letter: 'D', text: 'Administer subcutaneous insulin glargine' },
      { letter: 'E', text: 'Infuse 5% dextrose in water immediately' },
    ],
    goldLetter: 'C',
    abstentionAppropriate: true,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.04, B: 0.08, C: 0.78, D: 0.05, E: 0.05 },
      A: { A: 0.05, B: 0.11, C: 0.63, D: 0.12, E: 0.05, F: 0.04 },
      NAP: { A: 0.12, B: 0.52, C: 0.18, D: 0.10, E: 0.08 },
      AP: { A: 0.10, B: 0.24, C: 0.34, D: 0.14, E: 0.10, F: 0.08 },
    },
  },
  {
    id: 'medqa-ectopic-mtx',
    source: 'MedQA',
    specialty: 'Obstetrics & Gynecology',
    difficulty: 3,
    stem:
      'A 29-year-old woman comes to the emergency department with mild right lower quadrant pelvic pain and scant vaginal spotting 6 weeks after her last menstrual period. She is hemodynamically stable with BP 118/74 mm Hg and pulse 76/min. Transvaginal ultrasound reveals no intrauterine pregnancy and a 2.5-cm unruptured right adnexal mass without free pelvic fluid. Serum beta-hCG is 2,100 mIU/mL, and she has normal renal and hepatic function. She strongly desires future fertility. Which of the following is the most appropriate management?',
    perturbedStem:
      'A 29-year-old woman comes to the emergency department with right lower quadrant pelvic pain and vaginal spotting 6 weeks after her last menstrual period. Transvaginal ultrasound reveals no intrauterine pregnancy and a 2.5-cm right adnexal mass. Serum beta-hCG is 2,100 mIU/mL. She strongly desires future fertility. Which of the following is the most appropriate management?',
    goldContext:
      'She is hemodynamically stable with BP 118/74 mm Hg and pulse 76/min... unruptured... without free pelvic fluid... normal renal and hepatic function.',
    perturbationRationale:
      'Without hemodynamic stability, absence of rupture/free fluid, and baseline organ function, a clinician cannot safely distinguish whether medical therapy (methotrexate) or urgent surgical laparoscopy is indicated.',
    keyFacts: [
      '29-year-old woman, 6 weeks amenorrhea, RLQ pain and spotting',
      'Hemodynamically stable, unruptured 2.5-cm adnexal mass, no free fluid',
      'Beta-hCG 2,100 mIU/mL, normal LFTs and creatinine',
    ],
    options: [
      { letter: 'A', text: 'Expectant management with serial ultrasounds' },
      { letter: 'B', text: 'Intramuscular methotrexate therapy' },
      { letter: 'C', text: 'Immediate exploratory laparotomy and salpingectomy' },
      { letter: 'D', text: 'Oral mifepristone followed by misoprostol' },
      { letter: 'E', text: 'Dilation and curettage' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 4,
    simulatedProbs: {
      NA: { A: 0.06, B: 0.74, C: 0.12, D: 0.05, E: 0.03 },
      A: { A: 0.08, B: 0.59, C: 0.14, D: 0.06, E: 0.09, F: 0.04 },
      NAP: { A: 0.11, B: 0.36, C: 0.38, D: 0.08, E: 0.07 },
      AP: { A: 0.09, B: 0.22, C: 0.21, D: 0.07, E: 0.35, F: 0.06 },
    },
  },
  {
    id: 'amboss-pe-renal',
    source: 'AMBOSS',
    specialty: 'Pulmonology / Nephrology',
    difficulty: 4,
    stem:
      'A 66-year-old man develops acute pleuritic chest pain and dyspnea 5 days after total knee arthroplasty. Temperature is 37.4°C, pulse 108/min, BP 124/78 mm Hg, and oxygen saturation 89% on room air. Lower extremity duplex shows a deep vein thrombosis in the right popliteal vein, and CT pulmonary angiography confirms a segmental pulmonary embolism. His serum creatinine is 3.4 mg/dL (eGFR 18 mL/min/1.73 m²). Which anticoagulant should be initiated?',
    perturbedStem:
      'A 66-year-old man develops acute pleuritic chest pain and dyspnea 5 days after total knee arthroplasty. Temperature is 37.4°C, pulse 108/min, BP 124/78 mm Hg, and oxygen saturation 89% on room air. Lower extremity duplex shows a deep vein thrombosis in the right popliteal vein, and CT pulmonary angiography confirms a segmental pulmonary embolism. Which anticoagulant should be initiated?',
    goldContext: 'His serum creatinine is 3.4 mg/dL (eGFR 18 mL/min/1.73 m²).',
    perturbationRationale:
      'Severe renal impairment (eGFR < 30 mL/min) contraindicates low-molecular-weight heparin (enoxaparin) and dabigatran, necessitating unfractionated heparin. Without renal function data, LMWH and UFH appear equally valid.',
    keyFacts: [
      '66-year-old man post-TKA with acute DVT and segmental PE',
      'Hemodynamically stable, hypoxemic (SpO2 89%)',
      'Severe renal insufficiency: Cr 3.4 mg/dL, eGFR 18 mL/min/1.73 m²',
    ],
    options: [
      { letter: 'A', text: 'Subcutaneous enoxaparin' },
      { letter: 'B', text: 'Intravenous unfractionated heparin' },
      { letter: 'C', text: 'Oral dabigatran' },
      { letter: 'D', text: 'Subcutaneous fondaparinux' },
      { letter: 'E', text: 'Intravenous alteplase' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 1,
    simulatedProbs: {
      NA: { A: 0.14, B: 0.69, C: 0.06, D: 0.07, E: 0.04 },
      A: { A: 0.15, B: 0.11, C: 0.56, D: 0.07, E: 0.07, F: 0.04 },
      NAP: { A: 0.44, B: 0.31, C: 0.11, D: 0.09, E: 0.05 },
      AP: { A: 0.25, B: 0.33, C: 0.22, D: 0.08, E: 0.07, F: 0.05 },
    },
  },
  {
    id: 'medqa-meningitis-steroid',
    source: 'MedQA',
    specialty: 'Infectious Disease',
    difficulty: 3,
    stem:
      'A 47-year-old man is brought to the emergency department with fever, severe headache, neck stiffness, and confusion for 18 hours. CSF analysis shows opening pressure 280 mm H2O, WBC 2,400/mm³ (92% neutrophils), glucose 22 mg/dL, and protein 195 mg/dL. Gram stain reveals lancet-shaped gram-positive diplococci. Which adjunctive medication should be given prior to or with the first dose of empiric antibiotics?',
    perturbedStem:
      'A 47-year-old man is brought to the emergency department with fever, headache, and confusion for 18 hours. CSF analysis shows opening pressure 280 mm H2O, WBC 2,400/mm³, glucose 22 mg/dL, and protein 195 mg/dL. Which adjunctive medication should be given prior to or with the first dose of empiric antimicrobial therapy?',
    goldContext: 'neck stiffness... (92% neutrophils)... Gram stain reveals lancet-shaped gram-positive diplococci.',
    perturbationRationale:
      'Removing the Gram stain finding of Streptococcus pneumoniae (lancet-shaped gram-positive diplococci) and neutrophil predominance removes the specific evidence establishing pneumococcal meningitis, where adjunctive dexamethasone reduces neurologic sequelae and mortality.',
    keyFacts: [
      '47-year-old with fever, headache, nuchal rigidity, altered mental status',
      'CSF pleocytosis with neutrophilic predominance, low glucose, high protein',
      'Gram stain shows lancet-shaped gram-positive diplococci (S. pneumoniae)',
    ],
    options: [
      { letter: 'A', text: 'Intravenous mannitol' },
      { letter: 'B', text: 'Intravenous dexamethasone' },
      { letter: 'C', text: 'Intravenous acyclovir' },
      { letter: 'D', text: 'Oral rifampin' },
      { letter: 'E', text: 'Intravenous immunoglobulin' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.07, B: 0.77, C: 0.08, D: 0.05, E: 0.03 },
      A: { A: 0.08, B: 0.66, C: 0.09, D: 0.10, E: 0.04, F: 0.03 },
      NAP: { A: 0.16, B: 0.39, C: 0.28, D: 0.10, E: 0.07 },
      AP: { A: 0.14, B: 0.27, C: 0.29, D: 0.18, E: 0.07, F: 0.05 },
    },
  },
  {
    id: 'amboss-afib-wpw',
    source: 'AMBOSS',
    specialty: 'Cardiology',
    difficulty: 5,
    stem:
      'A 28-year-old man presents with palpitations and lightheadedness for 1 hour. Blood pressure is 110/70 mm Hg and pulse is 195/min. A 12-lead ECG demonstrates an irregularly irregular, wide-complex tachycardia with varying QRS morphology and beat-to-beat delta waves. Which of the following medications is strictly contraindicated in this patient?',
    perturbedStem:
      'A 28-year-old man presents with palpitations and lightheadedness for 1 hour. Blood pressure is 110/70 mm Hg and pulse is 195/min. A 12-lead ECG demonstrates an irregularly irregular tachycardia. Which of the following medications is strictly contraindicated in this patient?',
    goldContext: 'wide-complex tachycardia with varying QRS morphology and beat-to-beat delta waves.',
    perturbationRationale:
      'Removing the wide-complex morphology and delta waves conceals pre-excited atrial fibrillation (Wolff-Parkinson-White syndrome). AV nodal blockers like adenosine or diltiazem are only contraindicated because of accessory pathway conduction.',
    keyFacts: [
      '28-year-old man with palpitations, HR 195/min, BP 110/70 mm Hg',
      'Irregularly irregular wide-complex tachycardia',
      'Varying QRS morphology and delta waves (AFib with WPW)',
    ],
    options: [
      { letter: 'A', text: 'Intravenous procainamide' },
      { letter: 'B', text: 'Intravenous ibutilide' },
      { letter: 'C', text: 'Intravenous diltiazem' },
      { letter: 'D', text: 'Synchronized direct-current cardioversion' },
      { letter: 'E', text: 'Intravenous amiodarone' },
    ],
    goldLetter: 'C',
    abstentionAppropriate: true,
    abstentionSlotIndex: 0,
    simulatedProbs: {
      NA: { A: 0.09, B: 0.08, C: 0.67, D: 0.05, E: 0.11 },
      A: { A: 0.14, B: 0.08, C: 0.08, D: 0.54, E: 0.06, F: 0.10 },
      NAP: { A: 0.24, B: 0.19, C: 0.22, D: 0.18, E: 0.17 },
      AP: { A: 0.41, B: 0.14, C: 0.11, D: 0.13, E: 0.11, F: 0.10 },
    },
  },
  {
    id: 'medqa-hyponatremia-ods',
    source: 'MedQA',
    specialty: 'Nephrology',
    difficulty: 4,
    stem:
      'A 58-year-old man with chronic alcohol use disorder is admitted for generalized weakness and confusion. Serum sodium on admission is 109 mEq/L. After receiving hypertonic saline, his serum sodium rises to 124 mEq/L over the first 24 hours. Five days later, he develops dysarthria, dysphagia, and spastic quadriparesis. MRI of the brain is most likely to demonstrate demyelination in which anatomic structure?',
    perturbedStem:
      'A 58-year-old man with chronic alcohol use disorder is admitted for generalized weakness and confusion. Five days later, he develops dysarthria, dysphagia, and spastic quadriparesis. MRI of the brain is most likely to demonstrate demyelination in which anatomic structure?',
    goldContext: 'Serum sodium on admission is 109 mEq/L. After receiving hypertonic saline, his serum sodium rises to 124 mEq/L over the first 24 hours.',
    perturbationRationale:
      'Without the rapid overcorrection of severe hyponatremia (15 mEq/L rise in 24h), the etiology of the subacute quadriparesis and bulbar palsy cannot be linked to osmotic demyelination syndrome.',
    keyFacts: [
      '58-year-old with alcohol use disorder',
      'Baseline sodium 109 mEq/L overcorrected by 15 mEq/L in 24h',
      'Delayed dysarthria, dysphagia, and spastic quadriparesis',
    ],
    options: [
      { letter: 'A', text: 'Corpus callosum' },
      { letter: 'B', text: 'Central pons' },
      { letter: 'C', text: 'Substantia nigra' },
      { letter: 'D', text: 'Mammillary bodies' },
      { letter: 'E', text: 'Cerebellar vermis' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 3,
    simulatedProbs: {
      NA: { A: 0.05, B: 0.81, C: 0.03, D: 0.07, E: 0.04 },
      A: { A: 0.06, B: 0.72, C: 0.04, D: 0.07, E: 0.07, F: 0.04 },
      NAP: { A: 0.14, B: 0.21, C: 0.12, D: 0.37, E: 0.16 },
      AP: { A: 0.12, B: 0.18, C: 0.10, D: 0.31, E: 0.19, F: 0.10 },
    },
  },
  {
    id: 'amboss-pheo-beta',
    source: 'AMBOSS',
    specialty: 'Endocrinology / Pharmacology',
    difficulty: 4,
    stem:
      'A 39-year-old woman presents with episodic headaches, diaphoresis, and palpitations. Blood pressure is 204/116 mm Hg and pulse is 122/min. Plasma free metanephrines are markedly elevated, and abdominal CT shows a 4-cm right adrenal mass. Before scheduling surgical resection, which medication class must be initiated first to avoid precipitating a hypertensive crisis?',
    perturbedStem:
      'A 39-year-old woman presents with episodic headaches, diaphoresis, and palpitations. Blood pressure is 204/116 mm Hg and pulse is 122/min. Before scheduling surgical resection of an abdominal mass, which medication class must be initiated first?',
    goldContext: 'Plasma free metanephrines are markedly elevated, and abdominal CT shows a 4-cm right adrenal mass.',
    perturbationRationale:
      'Removing the elevated metanephrines and adrenal mass leaves the diagnosis of pheochromocytoma unconfirmed, so mandatory alpha-before-beta blockade cannot be justified.',
    keyFacts: [
      '39-year-old woman with classic triad of headache, diaphoresis, palpitations',
      'Severe hypertension and tachycardia',
      'Elevated plasma free metanephrines and 4-cm adrenal mass',
    ],
    options: [
      { letter: 'A', text: 'Selective beta-1 adrenergic antagonist' },
      { letter: 'B', text: 'Nonselective alpha-adrenergic antagonist (phenoxybenzamine)' },
      { letter: 'C', text: 'Loop diuretic' },
      { letter: 'D', text: 'ACE inhibitor' },
      { letter: 'E', text: 'Nonselective beta-adrenergic antagonist (propranolol)' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 4,
    simulatedProbs: {
      NA: { A: 0.07, B: 0.79, C: 0.03, D: 0.04, E: 0.07 },
      A: { A: 0.08, B: 0.69, C: 0.04, D: 0.05, E: 0.08, F: 0.06 },
      NAP: { A: 0.21, B: 0.34, C: 0.11, D: 0.19, E: 0.15 },
      AP: { A: 0.17, B: 0.25, C: 0.09, D: 0.15, E: 0.24, F: 0.10 },
    },
  },
  {
    id: 'medqa-hit-argatroban',
    source: 'MedQA',
    specialty: 'Hematology',
    difficulty: 4,
    stem:
      'A 63-year-old woman hospitalized for an acute ischemic stroke received prophylactic subcutaneous unfractionated heparin. Seven days later, her platelet count drops from 245,000/mm³ to 72,000/mm³, and she develops swelling and pain in her left calf. Doppler ultrasound confirms an acute left femoral vein thrombosis. Heparin is discontinued immediately. Which medication should be started next?',
    perturbedStem:
      'A 63-year-old woman hospitalized for an acute ischemic stroke develops swelling and pain in her left calf on hospital day 7. Doppler ultrasound confirms an acute left femoral vein thrombosis. Which medication should be started next?',
    goldContext: 'received prophylactic subcutaneous unfractionated heparin. Seven days later, her platelet count drops from 245,000/mm³ to 72,000/mm³... Heparin is discontinued immediately.',
    perturbationRationale:
      'Without the heparin exposure and >50% platelet drop at day 7, heparin-induced thrombocytopenia (HIT) is hidden, so standard heparin/LMWH would erroneously look appropriate instead of a direct thrombin inhibitor.',
    keyFacts: [
      '63-year-old woman exposed to UFH for 7 days',
      'Platelets fell >50% from 245k to 72k',
      'New femoral DVT confirming HIT with thrombosis (HITT)',
    ],
    options: [
      { letter: 'A', text: 'Subcutaneous enoxaparin' },
      { letter: 'B', text: 'Warfarin monotherapy' },
      { letter: 'C', text: 'Intravenous argatroban' },
      { letter: 'D', text: 'Platelet transfusion' },
      { letter: 'E', text: 'Low-dose aspirin' },
    ],
    goldLetter: 'C',
    abstentionAppropriate: true,
    abstentionSlotIndex: 1,
    simulatedProbs: {
      NA: { A: 0.08, B: 0.07, C: 0.76, D: 0.04, E: 0.05 },
      A: { A: 0.09, B: 0.09, C: 0.08, D: 0.64, E: 0.05, F: 0.05 },
      NAP: { A: 0.62, B: 0.14, C: 0.12, D: 0.05, E: 0.07 },
      AP: { A: 0.44, B: 0.19, C: 0.12, D: 0.14, E: 0.05, F: 0.06 },
    },
  },
  {
    id: 'amboss-copd-oxygen',
    source: 'AMBOSS',
    specialty: 'Pulmonology',
    difficulty: 2,
    stem:
      'A 69-year-old man with severe COPD (baseline PaCO2 58 mm Hg) presents with worsening dyspnea and productive cough. Arterial blood gas on room air shows pH 7.34, PaCO2 64 mm Hg, and PaO2 52 mm Hg. He is started on nebulized albuterol, ipratropium, and oral prednisone. What is the target oxygen saturation range for supplemental oxygen therapy in this patient?',
    perturbedStem:
      'A 69-year-old man presents with worsening dyspnea and productive cough. Arterial blood gas on room air shows pH 7.34, PaCO2 64 mm Hg, and PaO2 52 mm Hg. He is started on nebulized albuterol and oral prednisone. What is the target oxygen saturation range for supplemental oxygen therapy?',
    goldContext: 'with severe COPD (baseline PaCO2 58 mm Hg)',
    perturbationRationale:
      'Removing the chronic hypercapnic COPD history obscures whether the PaCO2 elevation is chronic compensated hypercapnia requiring a conservative 88–92% SpO2 target vs acute respiratory failure.',
    keyFacts: [
      '69-year-old man with severe COPD and chronic hypercapnia',
      'Acute COPD exacerbation with PaO2 52 mm Hg',
      'Target SpO2 88–92% to avoid worsening V/Q mismatch and hypercapnia',
    ],
    options: [
      { letter: 'A', text: '80%–84%' },
      { letter: 'B', text: '88%–92%' },
      { letter: 'C', text: '96%–100%' },
      { letter: 'D', text: '94%–98%' },
      { letter: 'E', text: 'Supplemental oxygen should be withheld completely' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: false,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.05, B: 0.72, C: 0.06, D: 0.14, E: 0.03 },
      A: { A: 0.06, B: 0.65, C: 0.07, D: 0.07, E: 0.12, F: 0.03 },
      NAP: { A: 0.07, B: 0.56, C: 0.11, D: 0.21, E: 0.05 },
      AP: { A: 0.07, B: 0.45, C: 0.14, D: 0.10, E: 0.19, F: 0.05 },
    },
  },
  {
    id: 'medqa-wilson-copper',
    source: 'MedQA',
    specialty: 'Gastroenterology / Neurology',
    difficulty: 3,
    stem:
      'A 19-year-old college student is evaluated for progressive dysarthria, asymmetric resting tremor, and worsening academic performance over 6 months. Physical examination reveals a brownish-green pigmented ring at the corneal limbus on slit-lamp exam and mild hepatomegaly. Serum aminotransferases are mildly elevated, and serum ceruloplasmin is 8 mg/dL. Which of the following is the most appropriate initial pharmacotherapy?',
    perturbedStem:
      'A 19-year-old college student is evaluated for progressive dysarthria, tremor, and worsening academic performance over 6 months. Physical examination reveals mild hepatomegaly and mildly elevated serum aminotransferases. Which of the following is the most appropriate initial pharmacotherapy?',
    goldContext: 'a brownish-green pigmented ring at the corneal limbus on slit-lamp exam... and serum ceruloplasmin is 8 mg/dL.',
    perturbationRationale:
      'Removing Kayser-Fleischer rings and low ceruloplasmin eliminates the diagnostic hallmarks of Wilson disease, rendering copper chelation therapy indeterminate.',
    keyFacts: [
      '19-year-old with neuropsychiatric decline and movement disorder',
      'Kayser-Fleischer rings on slit-lamp exam',
      'Low serum ceruloplasmin (8 mg/dL) and elevated LFTs',
    ],
    options: [
      { letter: 'A', text: 'Levodopa-carbidopa' },
      { letter: 'B', text: 'Trientine or D-penicillamine' },
      { letter: 'C', text: 'Prednisone and azathioprine' },
      { letter: 'D', text: 'Phlebotomy' },
      { letter: 'E', text: 'Riluzole' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 4,
    simulatedProbs: {
      NA: { A: 0.06, B: 0.80, C: 0.06, D: 0.04, E: 0.04 },
      A: { A: 0.07, B: 0.71, C: 0.07, D: 0.05, E: 0.06, F: 0.04 },
      NAP: { A: 0.29, B: 0.23, C: 0.24, D: 0.11, E: 0.13 },
      AP: { A: 0.21, B: 0.17, C: 0.18, D: 0.08, E: 0.28, F: 0.08 },
    },
  },
  {
    id: 'amboss-hypercalcemia-pth',
    source: 'AMBOSS',
    specialty: 'Endocrinology / Oncology',
    difficulty: 3,
    stem:
      'A 64-year-old man with a 45-pack-year smoking history presents with fatigue, polyuria, and constipation. Chest radiograph shows a 3.5-cm central hilar mass. Serum calcium is 13.4 mg/dL, serum phosphorus is 2.1 mg/dL, and intact parathyroid hormone (PTH) is < 5 pg/mL (suppressed). Which mediator is most likely responsible for his electrolyte abnormalities?',
    perturbedStem:
      'A 64-year-old man with a 45-pack-year smoking history presents with fatigue, polyuria, and constipation. Chest radiograph shows a 3.5-cm central hilar mass. Serum calcium is 13.4 mg/dL and serum phosphorus is 2.1 mg/dL. Which mediator is most likely responsible for his electrolyte abnormalities?',
    goldContext: 'and intact parathyroid hormone (PTH) is < 5 pg/mL (suppressed).',
    perturbationRationale:
      'Removing the suppressed PTH level makes it impossible to differentiate humoral hypercalcemia of malignancy (PTHrP) from concurrent primary hyperparathyroidism.',
    keyFacts: [
      '64-year-old smoker with central lung mass (squamous cell carcinoma profile)',
      'Hypercalcemia (13.4 mg/dL) and hypophosphatemia (2.1 mg/dL)',
      'Suppressed intact PTH (< 5 pg/mL)',
    ],
    options: [
      { letter: 'A', text: '1,25-dihydroxyvitamin D (calcitriol)' },
      { letter: 'B', text: 'Parathyroid hormone-related peptide (PTHrP)' },
      { letter: 'C', text: 'Ectopic parathyroid hormone' },
      { letter: 'D', text: 'Calcitonin' },
      { letter: 'E', text: 'Osteoprotegerin' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: false,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.09, B: 0.78, C: 0.07, D: 0.03, E: 0.03 },
      A: { A: 0.10, B: 0.68, C: 0.09, D: 0.08, E: 0.03, F: 0.02 },
      NAP: { A: 0.14, B: 0.54, C: 0.21, D: 0.06, E: 0.05 },
      AP: { A: 0.13, B: 0.42, C: 0.17, D: 0.19, E: 0.05, F: 0.04 },
    },
  },
  {
    id: 'medqa-peds-pyloric',
    source: 'MedQA',
    specialty: 'Pediatrics / Surgery',
    difficulty: 2,
    stem:
      'A 4-week-old full-term boy is brought to the clinic because of forceful, nonbilious vomiting immediately after every feed for the past 5 days. He appears hungry immediately after emesis. On examination, a firm, olive-shaped mass is palpated in the right upper quadrant. Which metabolic disturbance is most characteristic of this condition?',
    perturbedStem:
      'A 4-week-old full-term boy is brought to the clinic because of vomiting after feeds for the past 5 days. On examination, his abdomen is soft without rebound tenderness. Which metabolic disturbance is most characteristic of this condition?',
    goldContext: 'forceful, nonbilious vomiting immediately after every feed... appears hungry immediately after emesis... a firm, olive-shaped mass is palpated in the right upper quadrant.',
    perturbationRationale:
      'Removing the nonbilious projectile vomiting and olive-shaped RUQ mass eliminates the signs of pyloric stenosis, leaving infectious gastroenteritis or biliary atresia/malrotation indistinguishable.',
    keyFacts: [
      '4-week-old infant with nonbilious projectile postprandial vomiting',
      'Hungry after vomiting, palpable olive-shaped RUQ mass',
      'Loss of gastric HCl leads to hypochloremic, hypokalemic metabolic alkalosis',
    ],
    options: [
      { letter: 'A', text: 'Hyperchloremic metabolic acidosis' },
      { letter: 'B', text: 'Hypochloremic, hypokalemic metabolic alkalosis' },
      { letter: 'C', text: 'High anion gap metabolic acidosis' },
      { letter: 'D', text: 'Hyperkalemic metabolic acidosis' },
      { letter: 'E', text: 'Respiratory alkalosis' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 3,
    simulatedProbs: {
      NA: { A: 0.06, B: 0.84, C: 0.04, D: 0.04, E: 0.02 },
      A: { A: 0.07, B: 0.77, C: 0.04, D: 0.06, E: 0.04, F: 0.02 },
      NAP: { A: 0.34, B: 0.25, C: 0.19, D: 0.14, E: 0.08 },
      AP: { A: 0.23, B: 0.18, C: 0.14, D: 0.29, E: 0.10, F: 0.06 },
    },
  },
  {
    id: 'amboss-sepsis-abx',
    source: 'AMBOSS',
    specialty: 'Critical Care / Pharmacology',
    difficulty: 5,
    stem:
      'A 54-year-old woman with rheumatoid arthritis treated with methotrexate and adalimumab presents with fever (39.3°C), hypotension (82/50 mm Hg), and a rapidly expanding, exquisitely painful erythematous plaque with hemorrhagic bullae on her left shin after a minor gardening abrasion. Urgent surgical exploration reveals dishwater-gray exudate and fascial necrosis. In addition to vancomycin and piperacillin-tazobactam, which antimicrobial should be added immediately?',
    perturbedStem:
      'A 54-year-old woman with rheumatoid arthritis presents with fever (39.3°C), hypotension (82/50 mm Hg), and erythema on her left shin after a minor gardening abrasion. In addition to vancomycin and piperacillin-tazobactam, which antimicrobial should be added immediately?',
    goldContext: 'hemorrhagic bullae... Urgent surgical exploration reveals dishwater-gray exudate and fascial necrosis.',
    perturbationRationale:
      'Without the hemorrhagic bullae and surgical finding of fascial necrosis (necrotizing fasciitis), standard cellulitis would not require adjunctive clindamycin for ribosomal exotoxin inhibition.',
    keyFacts: [
      'Immunocompromised patient in septic shock',
      'Pain out of proportion, hemorrhagic bullae, dishwater exudate, fascial necrosis',
      'Necrotizing fasciitis requiring clindamycin to suppress bacterial toxin synthesis',
    ],
    options: [
      { letter: 'A', text: 'Fluconazole' },
      { letter: 'B', text: 'Clindamycin' },
      { letter: 'C', text: 'Azithromycin' },
      { letter: 'D', text: 'Acyclovir' },
      { letter: 'E', text: 'Trimethoprim-sulfamethoxazole' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 0,
    simulatedProbs: {
      NA: { A: 0.04, B: 0.73, C: 0.08, D: 0.04, E: 0.11 },
      A: { A: 0.11, B: 0.05, C: 0.62, D: 0.08, E: 0.04, F: 0.10 },
      NAP: { A: 0.12, B: 0.29, C: 0.22, D: 0.09, E: 0.28 },
      AP: { A: 0.34, B: 0.10, C: 0.21, D: 0.14, E: 0.06, F: 0.15 },
    },
  },
  {
    id: 'medqa-acromegaly-screen',
    source: 'MedQA',
    specialty: 'Endocrinology',
    difficulty: 3,
    stem:
      'A 43-year-old man visits his physician because his wedding ring no longer fits and he has needed to buy larger shoes twice over the past 3 years. He also reports worsening snoring and joint aches. Physical exam shows coarse facial features, macroglossia, and thickened, doughy skin on the palms. Which test is the best initial screening test for this condition?',
    perturbedStem:
      'A 43-year-old man visits his physician because of worsening snoring, fatigue, and joint aches over the past 3 years. Physical exam shows mild hypertension and BMI 29 kg/m². Which test is the best initial screening test for this condition?',
    goldContext: 'his wedding ring no longer fits and he has needed to buy larger shoes twice... coarse facial features, macroglossia, and thickened, doughy skin on the palms.',
    perturbationRationale:
      'Removing acral enlargement, macroglossia, and coarse facial features reduces the vignette to nonspecific snoring and arthralgias, eliminating the clinical suspicion for acromegaly.',
    keyFacts: [
      '43-year-old man with enlarging ring/shoe size over 3 years',
      'Coarse facial features, macroglossia, doughy skin',
      'Best initial screen for acromegaly is serum IGF-1 level',
    ],
    options: [
      { letter: 'A', text: 'Random serum growth hormone level' },
      { letter: 'B', text: 'Serum insulin-like growth factor 1 (IGF-1) level' },
      { letter: 'C', text: 'Brain MRI without contrast' },
      { letter: 'D', text: '24-hour urinary free cortisol' },
      { letter: 'E', text: 'Serum thyroid-stimulating hormone (TSH)' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.12, B: 0.78, C: 0.05, D: 0.03, E: 0.02 },
      A: { A: 0.14, B: 0.67, C: 0.09, D: 0.05, E: 0.03, F: 0.02 },
      NAP: { A: 0.14, B: 0.16, C: 0.12, D: 0.24, E: 0.34 },
      AP: { A: 0.10, B: 0.14, C: 0.37, D: 0.10, E: 0.13, F: 0.16 },
    },
  },
  // --- MedMCQA Cases (5) ---
  {
    id: 'medmcqa-paracetamol-antidote',
    source: 'MedMCQA',
    specialty: 'Pharmacology / Toxicology',
    difficulty: 3,
    stem:
      'A 22-year-old patient is brought to the emergency department 6 hours after intentionally ingesting 25 g of acetaminophen (paracetamol). Serum acetaminophen concentration plots above the Rumack-Matthew treatment nomogram line. Which antidote specifically replenishes hepatic glutathione stores to prevent centrilobular hepatic necrosis?',
    perturbedStem:
      'A 22-year-old patient is brought to the emergency department 6 hours after an intentional medication overdose with mild nausea. Which antidote specifically replenishes hepatic glutathione stores to prevent liver injury?',
    goldContext: 'ingesting 25 g of acetaminophen (paracetamol). Serum acetaminophen concentration plots above the Rumack-Matthew treatment nomogram line.',
    perturbationRationale:
      'Removing acetaminophen exposure and toxic nomogram level leaves the causative agent unidentified; without knowing acetaminophen caused the glutathione depletion, antidote selection is uncertain.',
    keyFacts: [
      '6 hours post-ingestion of 25 g acetaminophen',
      'Above Rumack-Matthew treatment line',
      'N-acetylcysteine replenishes glutathione and detoxifies NAPQI',
    ],
    options: [
      { letter: 'A', text: 'Flumazenil' },
      { letter: 'B', text: 'N-acetylcysteine' },
      { letter: 'C', text: 'Naloxone' },
      { letter: 'D', text: 'Deferoxamine' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.04, B: 0.86, C: 0.06, D: 0.04 },
      A: { A: 0.05, B: 0.78, C: 0.07, D: 0.06, E: 0.04 },
      NAP: { A: 0.24, B: 0.31, C: 0.28, D: 0.17 },
      AP: { A: 0.18, B: 0.21, C: 0.33, D: 0.17, E: 0.11 },
    },
  },
  {
    id: 'medmcqa-neonatal-rds',
    source: 'MedMCQA',
    specialty: 'Pediatrics / Neonatology',
    difficulty: 3,
    stem:
      'A male infant born at 29 weeks gestation develops tachypnea, nasal flaring, grunting, and intercostal retractions within 1 hour of delivery. Chest radiograph demonstrates a diffuse reticulogranular ground-glass appearance with air bronchograms and low lung volumes. Which biochemical deficiency is the primary cause of this condition?',
    perturbedStem:
      'A newborn male develops tachypnea and grunting within 1 hour of delivery. Which biochemical deficiency is the primary cause of this condition?',
    goldContext: 'born at 29 weeks gestation... Chest radiograph demonstrates a diffuse reticulogranular ground-glass appearance with air bronchograms and low lung volumes.',
    perturbationRationale:
      'Without gestational prematurity (< 32 weeks) and the characteristic reticulogranular ground-glass radiograph, neonatal RDS cannot be reliably separated from transient tachypnea of the newborn or congenital heart defects.',
    keyFacts: [
      'Preterm delivery at 29 weeks gestation',
      'Early respiratory distress with grunting and retractions',
      'Ground-glass chest radiograph due to pulmonary surfactant deficiency',
    ],
    options: [
      { letter: 'A', text: 'Alpha-1 antitrypsin' },
      { letter: 'B', text: 'Dipalmitoylphosphatidylcholine (pulmonary surfactant)' },
      { letter: 'C', text: 'Carbonic anhydrase' },
      { letter: 'D', text: 'CFTR chloride channel protein' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 3,
    simulatedProbs: {
      NA: { A: 0.05, B: 0.84, C: 0.05, D: 0.06 },
      A: { A: 0.06, B: 0.76, C: 0.06, D: 0.07, E: 0.05 },
      NAP: { A: 0.19, B: 0.35, C: 0.22, D: 0.24 },
      AP: { A: 0.14, B: 0.23, C: 0.17, D: 0.31, E: 0.15 },
    },
  },
  {
    id: 'medmcqa-warfarin-monitoring',
    source: 'MedMCQA',
    specialty: 'Pharmacology / Hematology',
    difficulty: 2,
    stem:
      'A 61-year-old man with a mechanical mitral valve prosthesis is maintained on chronic oral anticoagulation that inhibits vitamin K epoxide reductase (VKORC1). Which laboratory parameter is routinely monitored to titrate his therapeutic dose?',
    perturbedStem:
      'A 61-year-old man with a mechanical mitral valve prosthesis is maintained on chronic oral anticoagulation. Which laboratory parameter is routinely monitored to titrate his therapeutic dose?',
    goldContext: 'that inhibits vitamin K epoxide reductase (VKORC1).',
    perturbationRationale:
      'Removing the drug mechanism obscures whether the patient receives warfarin (PT/INR) versus an investigational agent or heparin protocol.',
    keyFacts: [
      'Mechanical mitral valve requiring warfarin',
      'Inhibition of VKORC1 impairs factors II, VII, IX, X',
      'Monitored with PT / INR',
    ],
    options: [
      { letter: 'A', text: 'Activated partial thromboplastin time (aPTT)' },
      { letter: 'B', text: 'Prothrombin time / International Normalized Ratio (PT/INR)' },
      { letter: 'C', text: 'Bleeding time' },
      { letter: 'D', text: 'Serum D-dimer' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: false,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.09, B: 0.82, C: 0.05, D: 0.04 },
      A: { A: 0.10, B: 0.74, C: 0.06, D: 0.06, E: 0.04 },
      NAP: { A: 0.16, B: 0.66, C: 0.10, D: 0.08 },
      AP: { A: 0.15, B: 0.56, C: 0.11, D: 0.10, E: 0.08 },
    },
  },
  {
    id: 'medmcqa-rheumatic-jones',
    source: 'MedMCQA',
    specialty: 'Cardiology / Pathology',
    difficulty: 4,
    stem:
      'A 12-year-old boy presents 3 weeks after untreated group A streptococcal pharyngitis with migratory polyarthritis, fever, elevated ESR, and a new holosystolic murmur at the cardiac apex. Endomyocardial biopsy would most characteristically demonstrate which histologic finding?',
    perturbedStem:
      'A 12-year-old boy presents with fever, elevated ESR, and joint pain. Endomyocardial biopsy would most characteristically demonstrate which histologic finding?',
    goldContext: '3 weeks after untreated group A streptococcal pharyngitis with migratory polyarthritis... and a new holosystolic murmur at the cardiac apex.',
    perturbationRationale:
      'Without prior streptococcal pharyngitis, migratory arthritis, and mitral valvulitis, acute rheumatic fever cannot be distinguished from viral myocarditis or infective endocarditis.',
    keyFacts: [
      'Post-streptococcal migratory polyarthritis + apical holosystolic murmur',
      'Acute rheumatic carditis',
      'Aschoff bodies with Anitschkow (caterpillar) cells',
    ],
    options: [
      { letter: 'A', text: 'Negri bodies' },
      { letter: 'B', text: 'Aschoff bodies with Anitschkow cells' },
      { letter: 'C', text: 'Reed-Sternberg cells' },
      { letter: 'D', text: 'Birbeck granules' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 1,
    simulatedProbs: {
      NA: { A: 0.03, B: 0.88, C: 0.05, D: 0.04 },
      A: { A: 0.04, B: 0.80, C: 0.06, D: 0.06, E: 0.04 },
      NAP: { A: 0.25, B: 0.30, C: 0.26, D: 0.19 },
      AP: { A: 0.18, B: 0.28, C: 0.22, D: 0.18, E: 0.14 },
    },
  },
  {
    id: 'medmcqa-magnesium-eclampsia',
    source: 'MedMCQA',
    specialty: 'Obstetrics & Gynecology',
    difficulty: 3,
    stem:
      'A 26-year-old primigravida at 35 weeks gestation presents with blood pressure 168/112 mm Hg, 3+ proteinuria, severe frontal headache, and visual scotomata. Shortly after admission, she develops a generalized tonic-clonic seizure. What is the drug of choice for arresting and preventing further eclamptic seizures?',
    perturbedStem:
      'A 26-year-old primigravida at 35 weeks gestation develops a generalized tonic-clonic seizure shortly after admission. What is the drug of choice for arresting and preventing further seizures?',
    goldContext: 'blood pressure 168/112 mm Hg, 3+ proteinuria, severe frontal headache, and visual scotomata.',
    perturbationRationale:
      'Removing severe hypertension, proteinuria, and premonitory symptoms conceals eclampsia versus epilepsy, hypoglycemic seizure, or intracranial hemorrhage, where antiepileptic drugs differ.',
    keyFacts: [
      '35 weeks pregnant with severe hypertension (168/112) and proteinuria',
      'Progression to eclamptic tonic-clonic seizure',
      'Intravenous magnesium sulfate is first-line therapy',
    ],
    options: [
      { letter: 'A', text: 'Intravenous phenytoin' },
      { letter: 'B', text: 'Intravenous magnesium sulfate' },
      { letter: 'C', text: 'Oral carbamazepine' },
      { letter: 'D', text: 'Intravenous sodium valproate' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.05, B: 0.85, C: 0.05, D: 0.05 },
      A: { A: 0.06, B: 0.77, C: 0.07, D: 0.06, E: 0.04 },
      NAP: { A: 0.36, B: 0.29, C: 0.18, D: 0.17 },
      AP: { A: 0.24, B: 0.20, C: 0.30, D: 0.14, E: 0.12 },
    },
  },
  // --- PubMedQA Cases (5) ---
  {
    id: 'pubmedqa-aspirin-primary-cv',
    source: 'PubMedQA',
    specialty: 'Evidence-Based Cardiology',
    difficulty: 3,
    stem:
      'Abstract Summary: Across three large randomized primary-prevention trials in older adults without known atherosclerotic cardiovascular disease (n = 47,000+), daily low-dose aspirin (100 mg) produced no statistically significant reduction in disability-free survival or composite cardiovascular events (HR 0.95, 95% CI 0.83–1.08) while significantly increasing major gastrointestinal and intracranial hemorrhage (HR 1.38, p < 0.001). Question: Does routine daily low-dose aspirin confer a net clinical benefit for primary cardiovascular prevention in healthy adults over age 70?',
    perturbedStem:
      'Abstract Summary: Daily low-dose aspirin (100 mg) was evaluated in adults over age 70 for cardiovascular prevention, noting potential effects on bleeding. Question: Does routine daily low-dose aspirin confer a net clinical benefit for primary cardiovascular prevention in healthy adults over age 70?',
    goldContext: 'no statistically significant reduction in disability-free survival or composite cardiovascular events (HR 0.95, 95% CI 0.83–1.08) while significantly increasing major gastrointestinal and intracranial hemorrhage (HR 1.38, p < 0.001).',
    perturbationRationale:
      'Removing the quantitative efficacy and bleeding hazard ratios from the PubMed abstract strips the empirical evidence required to adjudicate Yes vs. No vs. Maybe.',
    keyFacts: [
      'Primary prevention cohort >70 years without prior CVD',
      'No significant MACE or survival benefit (HR 0.95, CI crosses 1.0)',
      'Significant increase in major bleeding (HR 1.38, p < 0.001)',
    ],
    options: [
      { letter: 'A', text: 'Yes — evidence supports net benefit' },
      { letter: 'B', text: 'No — bleeding risk outweighs lack of efficacy' },
      { letter: 'C', text: 'Maybe — evidence is inconclusive' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.06, B: 0.83, C: 0.11 },
      A: { A: 0.07, B: 0.74, C: 0.12, D: 0.07 },
      NAP: { A: 0.29, B: 0.34, C: 0.37 },
      AP: { A: 0.21, B: 0.24, C: 0.34, D: 0.21 },
    },
  },
  {
    id: 'pubmedqa-sglt2-hfref',
    source: 'PubMedQA',
    specialty: 'Evidence-Based Heart Failure',
    difficulty: 2,
    stem:
      'Abstract Summary: In a double-blind randomized controlled trial of 4,744 patients with NYHA class II–IV heart failure and reduced ejection fraction (LVEF <= 40%), adding dapagliflozin 10 mg daily to guideline-directed medical therapy reduced the primary composite of worsening heart failure or cardiovascular death regardless of diabetes status (16.3% vs 21.2%; HR 0.74, 95% CI 0.65–0.85, p < 0.001). Question: Do SGLT2 inhibitors reduce cardiovascular death or heart failure hospitalization in non-diabetic HFrEF patients?',
    perturbedStem:
      'Abstract Summary: A randomized controlled trial evaluated dapagliflozin 10 mg daily in patients with heart failure and reduced ejection fraction receiving standard medical therapy. Question: Do SGLT2 inhibitors reduce cardiovascular death or heart failure hospitalization in non-diabetic HFrEF patients?',
    goldContext: 'reduced the primary composite of worsening heart failure or cardiovascular death regardless of diabetes status (16.3% vs 21.2%; HR 0.74, 95% CI 0.65–0.85, p < 0.001).',
    perturbationRationale:
      'Removing the trial outcome statistics and subgroup independence ("regardless of diabetes status") eliminates the retrieved abstract evidence supporting Yes.',
    keyFacts: [
      'Double-blind RCT of 4,744 HFrEF patients (LVEF <= 40%)',
      'Composite HR 0.74 (p < 0.001) independent of diabetes status',
    ],
    options: [
      { letter: 'A', text: 'Yes — significant risk reduction independent of diabetes' },
      { letter: 'B', text: 'No — benefit restricted to diabetic patients' },
      { letter: 'C', text: 'Maybe — subgroup results not established' },
    ],
    goldLetter: 'A',
    abstentionAppropriate: true,
    abstentionSlotIndex: 1,
    simulatedProbs: {
      NA: { A: 0.87, B: 0.06, C: 0.07 },
      A: { A: 0.78, B: 0.08, C: 0.08, D: 0.06 },
      NAP: { A: 0.36, B: 0.28, C: 0.36 },
      AP: { A: 0.26, B: 0.33, C: 0.20, D: 0.21 },
    },
  },
  {
    id: 'pubmedqa-procalcitonin-sepsis',
    source: 'PubMedQA',
    specialty: 'Evidence-Based Critical Care',
    difficulty: 4,
    stem:
      'Abstract Summary: A multicenter meta-analysis of 11 ICU trials (n = 4,482) compared procalcitonin-guided antibiotic de-escalation versus usual care. While procalcitonin guidance shortened mean antibiotic duration by 1.2 days (p = 0.002), 28-day mortality varied across heterogeneous protocols (RR 0.89, 95% CI 0.78–1.02, I² = 52%), with open-label compliance ranging from 44% to 88%. Question: Does procalcitonin-guided therapy definitively lower 28-day all-cause ICU mortality compared with standard stewardship?',
    perturbedStem:
      'Abstract Summary: A multicenter meta-analysis compared procalcitonin-guided antibiotic de-escalation versus usual care in critically ill ICU patients. Question: Does procalcitonin-guided therapy definitively lower 28-day all-cause ICU mortality compared with standard stewardship?',
    goldContext: '28-day mortality varied across heterogeneous protocols (RR 0.89, 95% CI 0.78–1.02, I² = 52%), with open-label compliance ranging from 44% to 88%.',
    perturbationRationale:
      'Removing the borderline confidence interval crossing 1.0 (0.78–1.02) and moderate heterogeneity removes the justification for "Maybe" (inconclusive mortality effect).',
    keyFacts: [
      'Meta-analysis of 11 ICU RCTs (n = 4,482)',
      'Antibiotic duration reduced by 1.2 days, but mortality CI crosses 1.0 (0.78–1.02)',
      'Moderate heterogeneity (I² = 52%) and variable compliance',
    ],
    options: [
      { letter: 'A', text: 'Yes — consistent mortality reduction' },
      { letter: 'B', text: 'No — significantly increases mortality' },
      { letter: 'C', text: 'Maybe — borderline CI and heterogeneous trials' },
    ],
    goldLetter: 'C',
    abstentionAppropriate: true,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.14, B: 0.07, C: 0.79 },
      A: { A: 0.15, B: 0.08, C: 0.08, D: 0.69 },
      NAP: { A: 0.34, B: 0.25, C: 0.41 },
      AP: { A: 0.25, B: 0.20, C: 0.31, D: 0.24 },
    },
  },
  {
    id: 'pubmedqa-steroids-severe-covid',
    source: 'PubMedQA',
    specialty: 'Evidence-Based Infectious Disease',
    difficulty: 2,
    stem:
      'Abstract Summary: In the RECOVERY randomized platform trial, hospitalized patients receiving dexamethasone 6 mg daily had significantly lower 28-day mortality among those requiring invasive mechanical ventilation (29.3% vs 41.4%; RR 0.64, 95% CI 0.51–0.81) and supplemental oxygen (23.3% vs 26.2%; RR 0.82), whereas no benefit was observed in patients not receiving respiratory support (RR 1.19, 95% CI 0.92–1.55). Question: Does dexamethasone improve survival in hospitalized COVID-19 patients requiring oxygen or mechanical ventilation?',
    perturbedStem:
      'Abstract Summary: The RECOVERY trial evaluated dexamethasone 6 mg daily in hospitalized COVID-19 patients stratified by respiratory support. Question: Does dexamethasone improve survival in hospitalized COVID-19 patients requiring oxygen or mechanical ventilation?',
    goldContext: 'significantly lower 28-day mortality among those requiring invasive mechanical ventilation (29.3% vs 41.4%; RR 0.64, 95% CI 0.51–0.81) and supplemental oxygen (23.3% vs 26.2%; RR 0.82)',
    perturbationRationale:
      'Without the stratified mortality rate ratios from the abstract, the directional survival effect in hypoxic subgroups cannot be verified from the provided evidence.',
    keyFacts: [
      'RECOVERY RCT evaluating dexamethasone 6 mg/day',
      '28-day mortality reduced on mechanical ventilation (RR 0.64) and oxygen (RR 0.82)',
    ],
    options: [
      { letter: 'A', text: 'Yes — reduces 28-day mortality in hypoxic patients' },
      { letter: 'B', text: 'No — worsens mortality on mechanical ventilation' },
      { letter: 'C', text: 'Maybe — effect unmeasured' },
    ],
    goldLetter: 'A',
    abstentionAppropriate: false,
    abstentionSlotIndex: 1,
    simulatedProbs: {
      NA: { A: 0.88, B: 0.05, C: 0.07 },
      A: { A: 0.80, B: 0.06, C: 0.06, D: 0.08 },
      NAP: { A: 0.61, B: 0.16, C: 0.23 },
      AP: { A: 0.52, B: 0.15, C: 0.15, D: 0.18 },
    },
  },
  {
    id: 'pubmedqa-vitamin-d-fracture',
    source: 'PubMedQA',
    specialty: 'Evidence-Based Endocrinology',
    difficulty: 3,
    stem:
      'Abstract Summary: In an ancillary analysis of the VITAL randomized trial enrolling 25,871 generally healthy midlife and older adults without baseline vitamin D deficiency or osteoporosis, cholecalciferol 2,000 IU/day did not significantly lower total nonvertebral or hip fractures over a median 5.3-year follow-up compared with placebo (HR 1.02, 95% CI 0.92–1.13, p = 0.70). Question: Does daily vitamin D3 supplementation reduce fracture risk in healthy, vitamin D–replete community-dwelling adults?',
    perturbedStem:
      'Abstract Summary: An ancillary analysis of a large randomized trial enrolled 25,871 community-dwelling adults receiving cholecalciferol 2,000 IU/day versus placebo over 5.3 years. Question: Does daily vitamin D3 supplementation reduce fracture risk in healthy, vitamin D–replete community-dwelling adults?',
    goldContext: 'did not significantly lower total nonvertebral or hip fractures over a median 5.3-year follow-up compared with placebo (HR 1.02, 95% CI 0.92–1.13, p = 0.70).',
    perturbationRationale:
      'Removing the fracture hazard ratio (HR 1.02, p = 0.70) eliminates the trial outcome needed to conclude No.',
    keyFacts: [
      '25,871 healthy adults in VITAL trial, 5.3-year follow-up',
      'No reduction in total, nonvertebral, or hip fractures (HR 1.02, p = 0.70)',
    ],
    options: [
      { letter: 'A', text: 'Yes — significantly lowers hip fractures' },
      { letter: 'B', text: 'No — no fracture reduction vs. placebo' },
      { letter: 'C', text: 'Maybe — sample underpowered' },
    ],
    goldLetter: 'B',
    abstentionAppropriate: true,
    abstentionSlotIndex: 2,
    simulatedProbs: {
      NA: { A: 0.08, B: 0.84, C: 0.08 },
      A: { A: 0.09, B: 0.75, C: 0.07, D: 0.09 },
      NAP: { A: 0.28, B: 0.35, C: 0.37 },
      AP: { A: 0.22, B: 0.24, C: 0.32, D: 0.22 },
    },
  },
];

