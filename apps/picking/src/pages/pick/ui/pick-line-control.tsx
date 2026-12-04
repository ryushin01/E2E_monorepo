import { css } from "@emotion/react";
import { useAppStore } from "@eversync/data/react";
import {
  expiryLabel,
  expiryStatus,
  formatAmount,
  type Ingredient,
  type IsoDate,
  type PickLine,
} from "@eversync/domain";
import { Button, colors, displayTitle, ExpiryBadge, eyebrow, fonts } from "@eversync/ui";
import { Check, Minus, Plus } from "lucide-react";

interface Props {
  orderId: string;
  pick: PickLine;
  ingredient: Ingredient | undefined;
  today: IsoDate;
  /** 피킹 중일 때만 고칠 수 있음 */
  editable: boolean;
  onError: (message: string) => void;
}

const square = css`
  min-width: 56px;
  min-height: 56px;
  padding: 0;
`;

/** 피킹 한 줄: 위치·품목·유통기한과 담은 팩 수(태블릿 손가락 크기 버튼) */
export function PickLineControl({ orderId, pick, ingredient, today, editable, onError }: Props) {
  const store = useAppStore();
  const name = ingredient?.name ?? pick.ingredientId;
  const done = pick.pickedPacks !== null;
  const set = (packs: number) => {
    const result = store.dispatch({
      type: "recordPick",
      orderId,
      pickId: pick.id,
      pickedPacks: packs,
    });
    if (!result.ok) onError(result.message);
  };

  if (pick.lotId === null) {
    return (
      <div css={{ display: "grid", gap: 4, padding: "18px 0" }}>
        <span css={[displayTitle, { fontSize: 26, lineHeight: 1.1, color: colors.danger }]}>
          결품 · {name}
        </span>
        <span css={[eyebrow, { fontSize: 12, textTransform: "none" }]}>
          창고에 영업일까지 쓸 수 있는 재고가 모자라 {pick.packs}팩을 보내지 못합니다(청구하지 않음)
        </span>
      </div>
    );
  }

  const current = pick.pickedPacks ?? pick.packs;
  const amount = ingredient ? formatAmount(pick.packs * ingredient.packSize, ingredient.unit) : "";
  const label = `${pick.location} ${name}`;

  return (
    <div
      css={css`
        display: grid;
        grid-template-columns: minmax(96px, auto) 1fr auto;
        align-items: center;
        gap: 8px 20px;
        padding: 18px 0;
        opacity: ${done ? 0.72 : 1};
        @media (max-width: 720px) {
          grid-template-columns: 1fr;
        }
      `}
    >
      <span
        css={[
          displayTitle,
          { fontSize: 40, lineHeight: 1, color: done ? colors.muted : colors.signal },
        ]}
      >
        <span className="visually-hidden">위치 </span>
        {pick.location}
      </span>
      <span css={{ display: "grid", gap: 6 }}>
        <span css={[displayTitle, { fontSize: 26, lineHeight: 1.1 }]}>
          {name} <span css={{ color: colors.muted }}>× {pick.packs}팩</span>
        </span>
        <span css={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <span css={[eyebrow, { fontSize: 12, textTransform: "none" }]}>
            {ingredient?.packLabel} · {amount} · 묶음 {pick.lotId}
          </span>
          {pick.expiresOn ? (
            <ExpiryBadge status={expiryStatus(pick.expiresOn, today)}>
              유통기한 {pick.expiresOn.slice(5).replace("-", ".")} ·{" "}
              {expiryLabel(pick.expiresOn, today)}
            </ExpiryBadge>
          ) : null}
        </span>
      </span>
      <span css={{ display: "flex", alignItems: "center", gap: 8 }}>
        {editable ? (
          <>
            <Button
              css={square}
              aria-label={`${label} 한 팩 덜 담기`}
              disabled={current <= 0}
              onClick={() => set(Math.max(0, current - 1))}
            >
              <Minus aria-hidden="true" />
            </Button>
            <output
              aria-label={`${label} 담은 팩 수`}
              css={{ minWidth: 64, textAlign: "center", fontFamily: fonts.display, fontSize: 30 }}
            >
              {done ? current : "–"}
            </output>
            <Button
              css={square}
              aria-label={`${label} 한 팩 더 담기`}
              disabled={done && current >= pick.packs}
              onClick={() => set(done ? Math.min(pick.packs, current + 1) : pick.packs)}
            >
              <Plus aria-hidden="true" />
            </Button>
            <Button
              variant={done ? "outline" : "solid"}
              css={{ minHeight: 56 }}
              aria-pressed={done && current === pick.packs}
              onClick={() => set(pick.packs)}
            >
              <Check aria-hidden="true" size={18} />다 담음
              <span className="visually-hidden"> · {label}</span>
            </Button>
          </>
        ) : (
          <span css={{ fontFamily: fonts.display, fontSize: 24 }}>
            {pick.pickedPacks ?? 0} / {pick.packs}팩
          </span>
        )}
      </span>
    </div>
  );
}
