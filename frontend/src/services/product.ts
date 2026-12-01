import { httpClient } from '../lib/http-client';
import type { 
    Product,
    ProductInput, 
    GenerateAIDescriptionRequest, 
    GenerateAIDescriptionResponse, 
  ProductWithAI,
  ProductStatus,
  Paginated
} from '../types/api';

export const productService = {
  // Get all products. Storefront/chat pass { status: 'active' } to hide drafts; admin omits it.
  list: (opts?: { status?: ProductStatus }) =>
    httpClient.get<Product[]>(`/api/products${opts?.status ? `?status=${opts.status}` : ''}`),

  // One page of products (newest first) plus totals. The server clamps `page` if it is past the end.
  listPage: (opts: { page: number; limit: number; status?: ProductStatus }) => {
    const qs = new URLSearchParams({ page: String(opts.page), limit: String(opts.limit) })
    if (opts.status) qs.set('status', opts.status)
    return httpClient.get<Paginated<Product>>(`/api/products?${qs}`)
  },

  // Get a specific product by ID
  get: (id: string) => httpClient.get<Product>(`/api/products/${id}`),

  // Create a new product
  create: (data: ProductInput) => httpClient.post<Product>('/api/products', data),

  // Update a product
  update: (id: string, data: Partial<ProductInput>) =>
    httpClient.put<Product>(`/api/products/${id}`, data),

  // Delete a product
  delete: (id: string) =>
    httpClient.delete<{ message: string; product: Product }>(`/api/products/${id}`),

  // Generate AI description for a product
  generateAIDescription: (request: GenerateAIDescriptionRequest) =>
    httpClient.post<GenerateAIDescriptionResponse>('/api/products/ai/generate-description', request),

  // Get product with AI description
  getWithAI: (id: string) =>
    httpClient.get<ProductWithAI>(`/api/products/${id}?includeAI=true`),
};