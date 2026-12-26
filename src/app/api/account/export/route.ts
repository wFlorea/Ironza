import { allRows } from '@/lib/data/all-rows'
import { getSession, getToday } from '@/lib/data/session'
import { HEALTH_CONSENT_KEY, PHOTO_CONSENT_KEY } from '@/lib/legal'
import { PROFILE_PICTURE_KEY } from '@/lib/profile-pictures'

/** Everything the app keeps about the signed-in user, as a JSON file to download (Settings → Export my data). */
export async function GET() {
  const [{ user, supabase }, today] = await Promise.all([getSession(), getToday()])
  const [settings, weeklyPlans, customExercises, routines, workouts, food, savedMeals, water, weighIns, productSubmissions, pushDevices, pro, mealScans] = await Promise.all([
    supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('weekly_plans').select('*').eq('user_id', user.id),
    supabase.from('custom_exercises').select('*').eq('user_id', user.id).order('created_at'),
    supabase.from('routine_templates').select('*').eq('user_id', user.id),
    allRows((from, to) =>
      supabase.from('workout_logs').select('*, workout_sets(*), workout_notes(*)').eq('user_id', user.id).order('date').range(from, to)
    ),
    allRows((from, to) => supabase.from('food_entries').select('*').eq('user_id', user.id).order('date').order('id').range(from, to)),
    supabase.from('saved_meals').select('*').eq('user_id', user.id).order('name'),
    allRows((from, to) => supabase.from('water_logs').select('*').eq('user_id', user.id).order('date').range(from, to)),
    supabase.from('weight_logs').select('*').eq('user_id', user.id).order('week_start'),
    supabase.from('product_submissions').select('*').eq('user_id', user.id).order('created_at'),
    // Without the device's encryption keys, which are secrets and of no use to the user.
    supabase.from('push_subscriptions').select('endpoint, time_zone, created_at').eq('user_id', user.id).order('created_at'),
    supabase.from('pro_members').select('created_at').eq('user_id', user.id).maybeSingle(),
    supabase.from('meal_scans').select('created_at, strong_model').eq('user_id', user.id).order('created_at'),
  ])
  const error = [settings, weeklyPlans, customExercises, routines, workouts, food, savedMeals, water, weighIns, productSubmissions, pushDevices, pro, mealScans].find(
    (result) => result.error,
  )?.error
  if (error) {
    console.error('account export:', error.message)
    return Response.json({ error: 'Could not export your data. Please try again.' }, { status: 500 })
  }

  const data = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email ?? null,
      name: user.user_metadata?.name ?? null,
      profilePicture: user.user_metadata?.[PROFILE_PICTURE_KEY] ?? null,
      termsAcceptedAt: user.user_metadata?.terms_accepted_at ?? null,
      termsVersion: user.user_metadata?.terms_version ?? null,
      healthConsentAt: user.user_metadata?.[HEALTH_CONSENT_KEY] ?? null,
      photoScanConsentAt: user.user_metadata?.[PHOTO_CONSENT_KEY] ?? null,
      proSince: pro.data?.created_at ?? null,
    },
    settings: settings.data,
    weeklyPlans: weeklyPlans.data,
    customExercises: customExercises.data,
    routines: routines.data,
    workouts: workouts.data,
    food: food.data,
    savedMeals: savedMeals.data,
    water: water.data,
    weighIns: weighIns.data,
    productSubmissions: productSubmissions.data,
    pushDevices: pushDevices.data,
    mealScans: mealScans.data,
  }
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="ironza-${today}.json"`,
      'Cache-Control': 'no-store',
    },
  })
}
