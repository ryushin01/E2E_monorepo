import { defineQueries, defineQuery } from "@rocicorp/zero";
import { z } from "zod";

import { zql } from "./schema";

export const queries = defineQueries({
  orders: {
    /** 1단계는 모든 주문. 매장별 제한(권한)은 2단계 */
    all: defineQuery(z.undefined(), () => zql.orders.orderBy("createdAt", "desc")),
  },
  settlements: {
    all: defineQuery(z.undefined(), () => zql.settlements.orderBy("issuedAt", "desc")),
  },
});
