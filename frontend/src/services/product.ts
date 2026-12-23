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

  // Product images. Each call returns the updated product, so the caller can replace its copy.
  uploadImage: (id: string, file: File) => {
    const form = new FormData()
    form.append('image', file)
    return httpClient.upload<Product>(`/api/products/${id}/images`, form)
  },

  deleteImage: (id: string, imageId: string) =>
    httpClient.delete<Product>(`/api/products/${id}/images/${imageId}`),

  // `order` = every image id of the product; the first one becomes the main image
  reorderImages: (id: string, order: string[]) =>
    httpClient.put<Product>(`/api/products/${id}/images/order`, { order }),

  // Generate AI description for a product
  generateAIDescription: (request: GenerateAIDescriptionRequest) =>
    httpClient.post<GenerateAIDescriptionResponse>('/api/products/ai/generate-description', request),

  // Get product with AI description
  getWithAI: (id: string) =>
    httpClient.get<ProductWithAI>(`/api/products/${id}?includeAI=true`),
};