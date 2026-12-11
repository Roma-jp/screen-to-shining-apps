import { queryOptions } from '@tanstack/react-query';
export type Money = { amount: string; currencyCode: string };
export type Variant = { id: string; title: string; availableForSale: boolean; price: Money; selectedOptions: { name: string; value: string }[] };
export type Product = { id: string; handle: string; title: string; description: string; productType: string; tags: string[]; priceRange: { minVariantPrice: Money }; images: { edges: { node: { url: string; altText: string | null } }[] }; variants: { edges: { node: Variant }[] }; options: { name: string; values: string[] }[] };
export type ShopifyCart = { id: string; checkoutUrl: string; totalQuantity: number; cost: { subtotalAmount: Money; totalAmount: Money }; lines: { edges: { node: { id: string; quantity: number; merchandise: Variant & { image: {url: string; altText: string | null} | null; product: {id: string; title: string; handle: string} } } }[] } };
const endpoint = 'https://pd3h-um7v77-w9.myshopify.com/api/2026-10/graphql.json';
const token = '01c3ac745224b6127a50465dadc20039'; // Public Storefront token, not an Admin token.
export async function storefrontApiRequest<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
 const response = await fetch(endpoint, { method: 'POST', headers: {'Content-Type':'application/json','X-Shopify-Storefront-Access-Token':token}, body: JSON.stringify({query,variables}) });
 if (response.status === 402) throw new Error('Shopify access requires an active billing plan. Check your Shopify store settings.');
 if (!response.ok) throw new Error('The store is temporarily unavailable. Please try again.');
 const result = await response.json() as { data: T; errors?: {message: string}[] };
 if (result.errors?.length) throw new Error(result.errors.map(e=>e.message).join(', '));
 return result.data;
}
const productFields = `id handle title description productType tags priceRange { minVariantPrice { amount currencyCode } } images(first:5) { edges { node { url altText } } } variants(first:100) { edges { node { id title availableForSale price { amount currencyCode } selectedOptions { name value } } } } options { name values }`;
export const productsOptions = () => queryOptions({queryKey:['products'], staleTime:60_000, queryFn:async()=> (await storefrontApiRequest<{products:{edges:{node:Product}[]}}>(`query { products(first:100,sortKey:CREATED_AT,reverse:true) { edges { node { ${productFields} } } } }`)).products.edges.map(e=>e.node)});
export const productOptions = (handle:string) => queryOptions({queryKey:['product',handle], staleTime:60_000, queryFn:async()=> (await storefrontApiRequest<{product:Product|null}>(`query($handle:String!) { product(handle:$handle) { ${productFields} } }`,{handle})).product});
export const cartFields = `id checkoutUrl totalQuantity cost { subtotalAmount {amount currencyCode} totalAmount {amount currencyCode} } lines(first:100) {edges {node {id quantity merchandise {... on ProductVariant { id title availableForSale price {amount currencyCode} selectedOptions {name value} image {url altText} product {id title handle} } } } } }`;
export function checkoutURL(url:string) { const value = new URL(url); value.searchParams.set('channel','online_store'); return value.toString(); }
export const money = (value:Money) => `${new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(Number(value.amount))} ${value.currencyCode === 'KZT' ? '₸' : value.currencyCode}`;
export type Filters = { q?:string; gender?:string; category?:string; size?:string; color?:string; max?:number; available?:boolean; sort?:string };
export function filterProducts(products:Product[], filters:Filters) {
 const list=products.filter(p=>(!filters.q || `${p.title} ${p.description}`.toLowerCase().includes(filters.q.toLowerCase())) && (!filters.gender || p.tags.includes(filters.gender)) && (!filters.category || p.productType===filters.category) && (!filters.max || Number(p.priceRange.minVariantPrice.amount)<=filters.max) && p.variants.edges.some(({node:v})=>(!filters.available || v.availableForSale) && (!filters.size || v.selectedOptions.some(o=>o.name==='Size'&&o.value===filters.size)) && (!filters.color || v.selectedOptions.some(o=>o.name==='Color'&&o.value===filters.color))));
 if(filters.sort==='price-low') list.sort((a,b)=>Number(a.priceRange.minVariantPrice.amount)-Number(b.priceRange.minVariantPrice.amount));
 if(filters.sort==='price-high') list.sort((a,b)=>Number(b.priceRange.minVariantPrice.amount)-Number(a.priceRange.minVariantPrice.amount));
 return list;
}
