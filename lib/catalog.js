import { supabase } from './supabase';

export async function getCategories() {
  const { data } = await supabase.from('categories').select('*').order('sort');
  return data || [];
}

export async function getProducts() {
  const { data } = await supabase
    .from('products')
    .select('*, categories(name, slug)')
    .order('created_at', { ascending: false });
  return data || [];
}

export async function getRatings() {
  const { data } = await supabase.from('reviews').select('product_id, rating');
  const map = {};
  (data || []).forEach((r) => {
    map[r.product_id] = map[r.product_id] || { sum: 0, count: 0 };
    map[r.product_id].sum += r.rating;
    map[r.product_id].count += 1;
  });
  Object.values(map).forEach((v) => (v.avg = v.sum / v.count));
  return map;
}

export async function getProduct(slug) {
  const { data } = await supabase.from('products').select('*, categories(name, slug)').eq('slug', slug).maybeSingle();
  return data;
}

export async function getReviews(productId) {
  const { data } = await supabase.from('reviews').select('*').eq('product_id', productId).order('created_at', { ascending: false });
  return data || [];
}
