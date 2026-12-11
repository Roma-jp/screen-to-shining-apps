import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
export const getAccount = createServerFn({method:'GET'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const [profile,orders,favorites,role]=await Promise.all([context.supabase.from('profiles').select('*').eq('user_id',context.userId).maybeSingle(),context.supabase.from('orders').select('*').eq('user_id',context.userId).order('created_at',{ascending:false}),context.supabase.from('favorites').select('product_id').eq('user_id',context.userId),context.supabase.rpc('has_role',{_user_id:context.userId,_role:'admin'})]);
 if(profile.error||orders.error||favorites.error||role.error)throw new Error('Could not load your account.');return {profile:profile.data,orders:orders.data??[],favorites:favorites.data??[],admin:role.data===true};
});
export const saveProfile=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({full_name:z.string().max(120),phone:z.string().max(30),city:z.string().max(120),address:z.string().max(500)})).handler(async({data,context})=>{const {error}=await context.supabase.from('profiles').upsert({...data,user_id:context.userId});if(error)throw new Error('Could not save your details.');return {success:true};});
