import { expect, it } from "vitest";

import { toProductDto } from "../src/utils/productDto";

const ID = "0f8b6a3e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";

it("turns stored image ids into absolute urls and keeps everything else", () => {
  const dto = toProductDto({ id: "p1", name: "Tee", images: [ID] });
  expect(dto.name).toBe("Tee");
  expect(dto.images).toHaveLength(1);
  expect(dto.images[0].id).toBe(ID);
  expect(dto.images[0].url).toMatch(new RegExp(`^https?://.+/uploads/products/${ID}\\.webp$`));
  expect(dto.images[0].thumbUrl).toMatch(new RegExp(`/uploads/products/${ID}-thumb\\.webp$`));
});

it("returns an empty list when a product has no images", () => {
  expect(toProductDto({ images: [] }).images).toEqual([]);
  expect(toProductDto({ images: null }).images).toEqual([]);
  expect(toProductDto({}).images).toEqual([]);
});
