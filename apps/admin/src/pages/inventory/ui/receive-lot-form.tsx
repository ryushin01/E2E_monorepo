import { css } from "@emotion/react";
import { useAppState, useAppStore } from "@eversync/data/react";
import { addDays, localToday } from "@eversync/domain";
import { Button, card, eyebrow, SelectField, StatusMessage, TextField } from "@eversync/ui";
import { type FormEvent, useRef, useState } from "react";

import { type ReceiveLotField, receiveLotFormSchema } from "../model/schema";

const FIELDS: ReceiveLotField[] = ["ingredientId", "packs", "expiresOn", "location"];

/** 창고 입고 등록. 오류는 칸마다 연결하고 첫 오류 칸으로 초점을 옮김 */
export function ReceiveLotForm() {
  const state = useAppState();
  const store = useAppStore();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Partial<Record<ReceiveLotField, string>>>({});
  const [message, setMessage] = useState<{ text: string; tone: "info" | "error" }>({
    text: "",
    tone: "info",
  });

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const parsed = receiveLotFormSchema.safeParse(
      Object.fromEntries(FIELDS.map((key) => [key, data.get(key) ?? ""])),
    );
    if (!parsed.success) {
      const next: Partial<Record<ReceiveLotField, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = FIELDS.find((field) => field === issue.path[0]);
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      setMessage({ text: "", tone: "info" });
      const first = FIELDS.find((field) => next[field]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    const result = store.dispatch({ type: "receiveWarehouseLot", ...parsed.data });
    if (!result.ok) {
      setMessage({ text: result.message, tone: "error" });
      return;
    }
    const name = state.ingredients.find((item) => item.id === parsed.data.ingredientId)?.name ?? "";
    setMessage({
      text: `${name} ${parsed.data.packs}팩을 ${parsed.data.location}에 입고했습니다.`,
      tone: "info",
    });
    formRef.current?.reset();
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="receive-title"
      css={[card, { display: "grid", gap: 18 }]}
    >
      <h2 id="receive-title" css={eyebrow}>
        입고 등록
      </h2>
      <div
        css={css`
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 16px;
        `}
      >
        <SelectField label="식자재" name="ingredientId" defaultValue="" error={errors.ingredientId}>
          <option value="">고르세요</option>
          {state.ingredients.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} ({item.packLabel})
            </option>
          ))}
        </SelectField>
        <TextField
          label="수량(팩)"
          name="packs"
          inputMode="numeric"
          autoComplete="off"
          error={errors.packs}
        />
        <TextField
          label="유통기한"
          name="expiresOn"
          type="date"
          min={localToday()}
          defaultValue={addDays(localToday(), 7)}
          error={errors.expiresOn}
        />
        <TextField
          label="위치"
          name="location"
          hint="예: C-01-1"
          autoComplete="off"
          error={errors.location}
        />
      </div>
      <Button type="submit" variant="solid" css={{ justifySelf: "start" }}>
        입고
      </Button>
      <StatusMessage message={message.text} tone={message.tone} />
    </form>
  );
}
