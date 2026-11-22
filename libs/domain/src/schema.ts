import { z } from "zod";

/** YYYY-MM-DD 형식의 날짜(시간대 없이 달력 날짜만 다룸) */
export const isoDateSchema = z.iso.date();
export type IsoDate = z.infer<typeof isoDateSchema>;

/** 기준 단위: 무게는 g, 부피는 ml, 낱개는 ea */
export const unitSchema = z.enum(["g", "ml", "ea"]);
export type Unit = z.infer<typeof unitSchema>;

export const storageSchema = z.enum(["chilled", "frozen", "ambient"]);
export type Storage = z.infer<typeof storageSchema>;

export const ingredientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  unit: unitSchema,
  /** 한 팩(발주 단위)에 든 기준 단위 양 */
  packSize: z.number().int().positive(),
  packLabel: z.string().min(1),
  /** 한 팩 공급가(원, 부가세 별도) */
  packPrice: z.number().int().nonnegative(),
  storage: storageSchema,
  /** 입고일부터 유통기한까지 일 수 */
  shelfLifeDays: z.number().int().positive(),
  /** 부가세 과세 품목인지(가공식품 등). 미가공 농·축·수산물은 면세 */
  taxable: z.boolean(),
});
export type Ingredient = z.infer<typeof ingredientSchema>;

export const recipeLineSchema = z.object({
  ingredientId: z.string().min(1),
  /** 메뉴 1개에 드는 기준 단위 양 */
  amount: z.number().positive(),
});
export type RecipeLine = z.infer<typeof recipeLineSchema>;

export const menuSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  recipe: z.array(recipeLineSchema).min(1),
});
export type Menu = z.infer<typeof menuSchema>;

export const storeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  owner: z.string().min(1),
});
export type Store = z.infer<typeof storeSchema>;

/** 매장(점주)이 가진 재고 묶음. 양은 기준 단위 */
export const stockLotSchema = z.object({
  id: z.string().min(1),
  ingredientId: z.string().min(1),
  amount: z.number().nonnegative(),
  expiresOn: isoDateSchema,
  receivedOn: isoDateSchema,
});
export type StockLot = z.infer<typeof stockLotSchema>;

/** 유통사 창고 재고 묶음. 양은 팩 수 */
export const warehouseLotSchema = z.object({
  id: z.string().min(1),
  ingredientId: z.string().min(1),
  packs: z.number().int().nonnegative(),
  expiresOn: isoDateSchema,
  location: z.string().min(1),
});
export type WarehouseLot = z.infer<typeof warehouseLotSchema>;

export const salesPlanEntrySchema = z.object({
  menuId: z.string().min(1),
  quantity: z.number().int().nonnegative().max(9999),
});
export type SalesPlanEntry = z.infer<typeof salesPlanEntrySchema>;

export const orderStatusSchema = z.enum([
  "submitted",
  "picking",
  "picked",
  "shipped",
  "delivered",
  "settled",
  "cancelled",
]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderLineSchema = z.object({
  ingredientId: z.string().min(1),
  packs: z.number().int().positive(),
  /** 발주 시점 공급가를 고정해 둠 */
  packPrice: z.number().int().nonnegative(),
});
export type OrderLine = z.infer<typeof orderLineSchema>;

export const pickLineSchema = z.object({
  id: z.string().min(1),
  ingredientId: z.string().min(1),
  /** 결품이면 null(창고에 없음) */
  lotId: z.string().min(1).nullable(),
  location: z.string(),
  expiresOn: isoDateSchema.nullable(),
  packs: z.number().int().nonnegative(),
  /** 아직 담지 않았으면 null */
  pickedPacks: z.number().int().nonnegative().nullable(),
});
export type PickLine = z.infer<typeof pickLineSchema>;

export const orderEventSchema = z.object({
  status: orderStatusSchema,
  at: z.iso.datetime(),
});

export const orderSchema = z.object({
  id: z.string().min(1),
  storeId: z.string().min(1),
  createdAt: z.iso.datetime(),
  serviceDate: isoDateSchema,
  status: orderStatusSchema,
  lines: z.array(orderLineSchema).min(1),
  picks: z.array(pickLineSchema),
  history: z.array(orderEventSchema),
  settlementId: z.string().nullable(),
});
export type Order = z.infer<typeof orderSchema>;

export const settlementSchema = z.object({
  id: z.string().min(1),
  storeId: z.string().min(1),
  orderIds: z.array(z.string().min(1)).min(1),
  taxableSupply: z.number().int().nonnegative(),
  exemptSupply: z.number().int().nonnegative(),
  vat: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  issuedAt: z.iso.datetime(),
  paidAt: z.iso.datetime().nullable(),
});
export type Settlement = z.infer<typeof settlementSchema>;
