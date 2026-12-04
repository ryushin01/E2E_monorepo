import { ingredientOf } from "@eversync/data";
import { useAppState } from "@eversync/data/react";
import {
  expiryLabel,
  expiryStatus,
  formatAmount,
  localToday,
  sortByExpiry,
} from "@eversync/domain";
import { dataTable, ExpiryBadge, PageHeading, TableScroll, usePageTitle } from "@eversync/ui";

import { ReceiveLotForm } from "./receive-lot-form";

const STORAGE_LABEL = { chilled: "냉장", frozen: "냉동", ambient: "실온" } as const;

export function InventoryPage() {
  usePageTitle("창고 재고", "유통사 어드민");
  const state = useAppState();
  const today = localToday();
  const lots = sortByExpiry(state.warehouse);

  return (
    <div css={{ display: "grid", gap: 40 }}>
      <PageHeading
        eyebrow="Warehouse"
        title="창고 재고"
        lead="먼저 만료되는 묶음이 위에 옵니다. 피킹은 이 순서대로 할당됩니다."
        size="md"
      />
      <ReceiveLotForm />
      {lots.length === 0 ? (
        <p role="status">창고 재고가 없습니다. 위에서 입고를 등록하세요.</p>
      ) : (
        <TableScroll label="창고 재고 표">
          <table css={dataTable}>
            <caption>창고 재고 {lots.length}묶음 · 유통기한 순</caption>
            <thead>
              <tr>
                <th scope="col">위치</th>
                <th scope="col">품목</th>
                <th scope="col">보관</th>
                <th scope="col" className="num">
                  수량
                </th>
                <th scope="col">유통기한</th>
              </tr>
            </thead>
            <tbody>
              {lots.map((lot) => {
                const ingredient = ingredientOf(state, lot.ingredientId);
                return (
                  <tr key={lot.id}>
                    <td>{lot.location}</td>
                    <th scope="row">{ingredient?.name ?? lot.ingredientId}</th>
                    <td>{ingredient ? STORAGE_LABEL[ingredient.storage] : "—"}</td>
                    <td className="num">
                      {lot.packs}팩
                      {ingredient
                        ? ` · ${formatAmount(lot.packs * ingredient.packSize, ingredient.unit)}`
                        : ""}
                    </td>
                    <td>
                      <ExpiryBadge status={expiryStatus(lot.expiresOn, today)}>
                        {lot.expiresOn} · {expiryLabel(lot.expiresOn, today)}
                      </ExpiryBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableScroll>
      )}
    </div>
  );
}
