import type { SafetyAlert } from '../shared/clinicalEngine.ts';

export type NavSection =
  | 'dashboard'
  | 'patients'
  | 'anthropometry'
  | 'energy'
  | 'macros'
  | 'clinicalCare'
  | 'specialtyCalcs'
  | 'specialTools'
  | 'sportsPediatrics'
  | 'wellnessPractice'
  | 'dietaryRecall'
  | 'patientHandout'
  | 'clinicOps'
  | 'foods'
  | 'exchanges'
  | 'protocols'
  | 'mealPlans'
  | 'followup'
  | 'labs'
  | 'medications'
  | 'weeklyPlanner'
  | 'education'
  | 'inbody'
  | 'labTools'
  | 'intakeForms'
  | 'outcomes'
  | 'whatsappCenter'
  | 'referrals'
  | 'clinicFinance'
  | 'progressPhotos'
  | 'recallQueue'
  | 'glp1Tracker'
  | 'inventory'
  | 'symptomDiary'
  | 'commissions'
  | 'patientTransfer'
  | 'reverseDiet'
  | 'medSchedule'
  | 'monthlyClosing'
  | 'familyMeals'
  | 'packages'
  | 'fastingPlanner'
  | 'hydrationTracker'
  | 'diningOut'
  | 'travelGuide'
  | 'patientPortal'
  | 'soapNotes'
  | 'labSchedule'
  | 'allergySwapMatrix'
  | 'shiftWorkPlanner'
  | 'sleepStressTracker'
  | 'recipeScaler'
  | 'clinicalTimeline'
  | 'patientGoals'
  | 'workoutFueling'
  | 'medicalCertificates'
  | 'feedbackSurvey'
  | 'userManual'
  | 'reports'
  | 'admin';

export interface SessionUser {
  id: string;
  tenantId: string;
  tenantName: string;
  email: string;
  fullName: string;
  qualifications: string;
  roleId: string;
}

export interface PatientRecord {
  id: string;
  patient_code: string;
  full_name: string;
  gender: 'male' | 'female';
  dob: string;
  age_years: number;
  height_cm: number;
  current_weight_kg: number;
  target_weight_kg: number | null;
  waist_cm: number | null;
  hip_cm: number | null;
  neck_cm: number | null;
  medical_history: string;
  current_diseases: string;
  medications_summary: string;
  food_allergies: string;
  food_intolerances: string;
  dietary_preferences: string;
  activity_level: 'sedentary' | 'light' | 'moderate' | 'very_active' | 'extra_active';
  occupation: string;
  sleep_pattern: string;
  smoking_status: string;
  previous_diets: string;
  is_pregnant: number;
  is_lactating: number;
  is_critically_ill: number;
  has_eating_disorder: number;
  status: 'active' | 'archived';
  next_appointment: string | null;
  bmi: number | null;
  safety_alerts?: SafetyAlert[];
}

export interface FoodItemDto {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  categoryId: string;
  categoryNameEn: string;
  categoryNameAr: string;
  exchangeGroup: 'milk' | 'vegetable' | 'fruit' | 'starch' | 'meat' | 'fat' | 'other';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  saturatedFat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  potassium: number;
  calcium: number;
  iron: number;
  servingSizeG: number;
  servingLabelEn: string;
  servingLabelAr: string;
  ediblePortionPct: number;
  allergens: string[];
  countries: string[];
  budgetTier: 'low' | 'medium' | 'high';
  mealSlots: Array<'breakfast' | 'lunch' | 'dinner' | 'snack'>;
  source: string;
  sourceRef: string;
  updatedAt: string;
  isCustom?: boolean;
}
