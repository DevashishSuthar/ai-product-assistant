import { imageStorage } from "../services/imageStorage";

export interface ProductImageDto {
  id: string;
  url: string;
  thumbUrl: string;
}

/**
 * The API shape of a product: the stored image ids become { id, url, thumbUrl } objects with
 * absolute URLs, so the frontend never builds paths itself. Every endpoint that returns a product
 * goes through this.
 */
export const toProductDto = <T extends { images?: string[] | null }>(
  product: T
): Omit<T, "images"> & { images: ProductImageDto[] } => ({
  ...product,
  images: (product.images ?? []).map((id) => ({
    id,
    url: imageStorage.url(id, "full"),
    thumbUrl: imageStorage.url(id, "thumb"),
  })),
});
