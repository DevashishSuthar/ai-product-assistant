import { httpClient } from '../lib/http-client';
import type { 
    Product,
    ProductInput, 
    GenerateAIDescriptionRequest, 
    GenerateAIDescriptionResponse, 
    ProductWithAI
} from '../types/api';

export const productService = {
  // Get all products
  list: () => httpClient.get<Product[]>('/api/products'),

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
