import { z } from "zod";

/** 창고 입고 폼 입력 검증(폼 값은 모두 문자열로 들어옴) */
export const receiveLotFormSchema = z.object({
  ingredientId: z.string().min(1, "식자재를 고르세요"),
  packs: z.coerce
    .number({ error: "숫자로 입력하세요" })
    .int("정수로 입력하세요")
    .min(1, "1팩 이상 입력하세요")
    .max(999, "999팩 이하로 입력하세요"),
  expiresOn: z.iso.date("유통기한 날짜를 입력하세요"),
  location: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]-\d{2}-\d$/, "C-01-1처럼 구역-열-칸 형식으로 입력하세요"),
});

export type ReceiveLotForm = z.infer<typeof receiveLotFormSchema>;
export type ReceiveLotField = keyof ReceiveLotForm;
