/**
 * Utility to extract Shopify Customer ID dynamically when embedded in a Shopify Storefront or Admin.
 */
export function getShopifyCustomerId(): string {
  if (typeof window === 'undefined') return '';

  const win = window as any;

  // 1. Standard Shopify storefront global objects
  if (win.Shopify?.customerId) return String(win.Shopify.customerId);
  if (win.ShopifyAnalytics?.meta?.page?.customerId) return String(win.ShopifyAnalytics.meta.page.customerId);
  if (win.meta?.page?.customerId) return String(win.meta.page.customerId);
  if (win.shopifyCustomerId) return String(win.shopifyCustomerId);
  if (win.__SHOPIFY_CUSTOMER_ID__) return String(win.__SHOPIFY_CUSTOMER_ID__);

  // 2. Query parameters in iframe or page URL (?customer_id=12345 or ?cid=12345 or ?logged_in_customer_id=12345)
  try {
    const params = new URLSearchParams(window.location.search);
    const urlCid = params.get('customer_id') || params.get('cid') || params.get('logged_in_customer_id') || params.get('customer');
    if (urlCid) return urlCid;
  } catch {
    // URL search params fallback
  }

  // 3. Meta tags in Shopify theme DOM
  try {
    const metaCustomer = document.querySelector('meta[name="shopify-customer-id"]') || 
                         document.querySelector('meta[name="customer-id"]') ||
                         document.querySelector('meta[property="shopify:customer_id"]');
    if (metaCustomer) {
      const content = metaCustomer.getAttribute('content');
      if (content) return content;
    }
  } catch {
    // DOM access fallback
  }

  // 4. Session/Local Storage fallback
  try {
    const stored = localStorage.getItem('shopify_customer_id') || 
                   sessionStorage.getItem('shopify_customer_id') ||
                   localStorage.getItem('customer_id');
    if (stored) return stored;
  } catch {
    // storage fallback
  }

  return '';
}
